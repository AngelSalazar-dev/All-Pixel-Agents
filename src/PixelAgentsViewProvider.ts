import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import type { AgentState } from './types.js';
import {
	launchNewTerminal,
	removeAgent,
	restoreAgents,
	persistAgents,
	sendExistingAgents,
	sendLayout,
	getProjectDirPath,
} from './agentManager.js';
import { loadFurnitureAssets, sendAssetsToWebview, loadFloorTiles, sendFloorTilesToWebview, loadWallTiles, sendWallTilesToWebview, loadCharacterSprites, sendCharacterSpritesToWebview, loadDefaultLayout } from './assetLoader.js';
import { WORKSPACE_KEY_AGENT_SEATS, GLOBAL_KEY_SOUND_ENABLED, WORKSPACE_KEY_OPENCODE_SERVER_PORT } from './constants.js';
import { writeLayoutToFile, readLayoutFromFile, watchLayoutFile } from './layoutPersistence.js';
import type { LayoutWatcher } from './layoutPersistence.js';
import type { RuntimeAdapter } from './runtime/runtimeAdapter.js';
import { OpenCodeRuntimeAdapter } from './runtime/openCodeRuntimeAdapter.js';
import { resetOpenCodeServerTerminal } from './opencodeClient.js';
import { RuntimeController } from './runtime/runtimeController.js';
import { AIProviderFactory } from './shared/ai-providers/factory.js';

export class PixelAgentsViewProvider implements vscode.WebviewViewProvider {
	nextAgentId = { current: 1 };
	nextTerminalIndex = { current: 1 };
	agents = new Map<number, AgentState>();
	aiProviders = new Map<number, any>();
	webviewView: vscode.WebviewView | undefined;

	waitingTimers = new Map<number, ReturnType<typeof setTimeout>>();
	permissionTimers = new Map<number, ReturnType<typeof setTimeout>>();

	activeAgentId = { current: null as number | null };

	// Bundled default layout (loaded from assets/default-layout.json)
	defaultLayout: Record<string, unknown> | null = null;

	// Cross-window layout sync
	layoutWatcher: LayoutWatcher | null = null;
	runtimeEvents: { dispose: () => void } | null = null;
	readonly output = vscode.window.createOutputChannel('Open Pixel Agents');
	runtimeController: RuntimeController | null = null;
	isDisposing = false;

	constructor(
		private readonly context: vscode.ExtensionContext,
		private readonly runtime: RuntimeAdapter = new OpenCodeRuntimeAdapter(),
	) {}

	private get extensionUri(): vscode.Uri {
		return this.context.extensionUri;
	}

	private get webview(): vscode.Webview | undefined {
		return this.webviewView?.webview;
	}

	private persistAgents = (): void => {
		persistAgents(this.agents, this.context);
	};

	private removeAgentSeatMeta(agentId: number): void {
		const agentMeta = this.context.workspaceState.get<Record<string, { palette?: number; seatId?: string }>>(WORKSPACE_KEY_AGENT_SEATS, {});
		if (!(String(agentId) in agentMeta)) {
			return;
		}
		const nextMeta = { ...agentMeta };
		delete nextMeta[String(agentId)];
		void this.context.workspaceState.update(WORKSPACE_KEY_AGENT_SEATS, nextMeta);
	}

	private removeAgentUi(agentId: number, shouldPersist: boolean): void {
		this.removeAgentSeatMeta(agentId);
		removeAgent(
			agentId, this.agents,
			this.waitingTimers, this.permissionTimers,
			this.persistAgents,
			shouldPersist,
		);
		this.runtimeController?.removeAgent(agentId);
		this.webview?.postMessage({ type: 'agentClosed', id: agentId });
	}

	private get controller(): RuntimeController {
		if (!this.runtimeController) {
			this.runtimeController = new RuntimeController(this.runtime, this.agents, () => this.webview);
		}
		return this.runtimeController;
	}

	resolveWebviewView(webviewView: vscode.WebviewView) {
		this.webviewView = webviewView;
		webviewView.webview.options = { enableScripts: true };
		webviewView.webview.html = getWebviewContent(webviewView.webview, this.extensionUri);

		webviewView.webview.onDidReceiveMessage(async (message) => {
			if (message.type === 'openAgentSession') {
				try {
					const agent = await launchNewTerminal(
						this.runtime,
						this.nextAgentId, this.nextTerminalIndex,
						this.agents, this.activeAgentId, this.waitingTimers, this.permissionTimers,
						this.webview, this.persistAgents, message.folderPath as string | undefined, this.output,
					);
					if (agent) {
						this.controller.registerAgent(agent);
						void this.controller.hydrateAll().catch((error) => {
							this.output.appendLine(`[All Pixel Agents] Failed to hydrate agent runtime state: ${String(error)}`);
						});
					}
				} catch (error) {
					this.output.appendLine(`[Open Pixel Agents] Failed to launch OpenCode terminal session: ${String(error)}`);
					void vscode.window.showErrorMessage('Open Pixel Agents: Failed to start OpenCode server. Make sure the OpenCode CLI is installed globally (e.g. npm install -g @opencode/cli).');
				}
			} else if (message.type === 'createAiAgent') {
				const { config } = message;
				const id = this.nextAgentId.current++;
				
				try {
					const aiProvider = AIProviderFactory.create(config.provider, {
						apiKey: config.apiKey,
						model: config.model,
						baseURL: config.baseURL,
						onEvent: (event: any) => {
							this.webview?.postMessage({
								agentId: id,
								...event
							});
						}
					});

					this.aiProviders.set(id, aiProvider);

					// Create a dummy terminal for the agent or integrate with existing logic
					const terminal = vscode.window.createTerminal(`AI Agent: ${config.name}`);

					const agent: AgentState = {
						id,
						name: config.name,
						provider: config.provider,
						model: config.model,
						terminalRef: terminal,
						projectDir: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '',
						activeToolIds: new Set(),
						activeToolStatuses: new Map(),
						activeToolNames: new Map(),
						activeSubagentToolIds: new Map(),
						activeSubagentToolNames: new Map(),
						isWaiting: false,
						permissionSent: false,
						hadToolsInTurn: false,
					};

					this.agents.set(id, agent);
					this.persistAgents();
					this.controller.registerAgent(agent);
					this.webview?.postMessage({ 
						type: 'agentCreated', 
						id, 
						name: agent.name, 
						provider: agent.provider 
					});
					
				} catch (error: any) {
					this.output.appendLine(`[All Pixel Agents] Failed to create AI agent: ${error.message}`);
				}
			} else if (message.type === 'sendChatMessage') {
				const { agentId, message: userMsg } = message;
				const provider = this.aiProviders.get(agentId);
				if (provider) {
					try {
						// Stream the response back to the webview
						(async () => {
							const response = await provider.sendMessage(userMsg);
							this.webview?.postMessage({
								type: 'chatResponse',
								agentId,
								content: response.content
							});
						})();
					} catch (error: any) {
						this.webview?.postMessage({
							type: 'chatError',
							agentId,
							error: error.message
						});
					}
				}
			} else if (message.type === 'focusAgent') {
				const agent = this.agents.get(message.id);
				if (agent) {
					agent.terminalRef.show();
				}
			} else if (message.type === 'closeAgent') {
				const agent = this.agents.get(message.id);
				if (agent) {
					let deleteFailed = false;
					if (agent.sessionId) {
						try {
							await this.runtime.deleteSession(agent.sessionId);
						} catch (error) {
							deleteFailed = true;
							this.output.appendLine(`[Open Pixel Agents] Failed to delete OpenCode session for agent ${agent.id}: ${String(error)}`);
						}
					}
					this.removeAgentUi(agent.id, true);
					agent.terminalRef.dispose();
					if (deleteFailed) {
						void vscode.window.showWarningMessage('Open Pixel Agents: The pixel agent was removed, but deleting the OpenCode session failed or it no longer existed.');
					}
				}
			} else if (message.type === 'saveAgentSeats') {
				// Store seat assignments in a separate key (never touched by persistAgents)
				console.log(`[Open Pixel Agents] saveAgentSeats:`, JSON.stringify(message.seats));
				this.context.workspaceState.update(WORKSPACE_KEY_AGENT_SEATS, message.seats);
			} else if (message.type === 'saveLayout') {
				this.layoutWatcher?.markOwnWrite();
				writeLayoutToFile(message.layout as Record<string, unknown>);
			} else if (message.type === 'setSoundEnabled') {
				this.context.globalState.update(GLOBAL_KEY_SOUND_ENABLED, message.enabled);
			} else if (message.type === 'webviewReady') {
				const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
				const preferredPort = this.context.workspaceState.get<number | undefined>(WORKSPACE_KEY_OPENCODE_SERVER_PORT, undefined);
				const initOpenCode = async () => {
					if (workspaceRoot) {
						try {
							await this.runtime.ensureServer(workspaceRoot, this.output, preferredPort);
							const activePort = this.runtime.getServerPort();
							if (activePort !== null) {
								void this.context.workspaceState.update(WORKSPACE_KEY_OPENCODE_SERVER_PORT, activePort);
							}
							this.startRuntimeEvents();
							await this.controller.hydrateAll().catch((error) => {
								this.output.appendLine(`[Open Pixel Agents] Failed to fetch initial OpenCode session statuses: ${String(error)}`);
							});
						} catch (error) {
							this.output.appendLine(`[Open Pixel Agents] Failed to start OpenCode server: ${String(error)}`);
						}
					}
				};
				// Run OpenCode initialization asynchronously without blocking webview UI
				void initOpenCode();
				await restoreAgents(
					this.runtime,
					this.context,
					this.nextAgentId, this.nextTerminalIndex,
					this.agents, this.waitingTimers, this.permissionTimers,
					this.webview, this.persistAgents, this.output,
				);
				for (const agent of this.agents.values()) {
					this.controller.registerAgent(agent);
				}
				// Send persisted settings to webview
				const soundEnabled = this.context.globalState.get<boolean>(GLOBAL_KEY_SOUND_ENABLED, true);
				this.webview?.postMessage({ type: 'settingsLoaded', soundEnabled });
				const workspaceFolders = vscode.workspace.workspaceFolders;
				if (workspaceFolders && workspaceFolders.length > 1) {
					this.webview?.postMessage({
						type: 'workspaceFolders',
						folders: workspaceFolders.map((folder) => ({
							name: folder.name,
							path: folder.uri.fsPath,
						})),
					});
				}

				// Load assets and layout
				(async () => {
					try {
						const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
						const extensionPath = this.extensionUri.fsPath;
						console.log('[Extension] Initializing office view...');

						// Resolve assetsRoot (priority: bundled dist/assets, dev webview-ui/public/assets, then workspaceRoot)
						let assetsRoot: string | null = null;
						const bundledAssetsDir = path.join(extensionPath, 'dist', 'assets');
						const devAssetsDir = path.join(extensionPath, 'webview-ui', 'public', 'assets');
						
						if (fs.existsSync(bundledAssetsDir)) {
							console.log('[Extension] Using bundled assets at dist/');
							assetsRoot = path.join(extensionPath, 'dist');
						} else if (fs.existsSync(devAssetsDir)) {
							console.log('[Extension] Using dev assets at webview-ui/public');
							assetsRoot = path.join(extensionPath, 'webview-ui', 'public');
						} else if (workspaceRoot && fs.existsSync(path.join(workspaceRoot, 'assets'))) {
							console.log('[Extension] Using workspace root for assets');
							assetsRoot = workspaceRoot;
						} else {
							console.log('[Extension] Fallback to extension root for assets');
							assetsRoot = extensionPath;
						}

						if (assetsRoot) {
							console.log('[Extension] assetsRoot:', assetsRoot);
							// Load bundled default layout as base
							this.defaultLayout = loadDefaultLayout(assetsRoot);

							// Load and send sprites/tiles in parallel
							const [charSprites, floorTiles, wallTiles, furniture] = await Promise.all([
								loadCharacterSprites(assetsRoot),
								loadFloorTiles(assetsRoot),
								loadWallTiles(assetsRoot),
								loadFurnitureAssets(assetsRoot)
							]);

							if (this.webview) {
								if (charSprites.characters.length > 0) sendCharacterSpritesToWebview(this.webview, charSprites);
								if (floorTiles.sprites.length > 0) sendFloorTilesToWebview(this.webview, floorTiles);
								if (wallTiles.sprites.length > 0) sendWallTilesToWebview(this.webview, wallTiles);
								if (furniture.catalog.length > 0) sendAssetsToWebview(this.webview, furniture);
							}
						} else {
							console.log('[Extension] ⚠️  No assetsRoot found, office will use basic defaults');
						}

					} catch (err) {
						console.error('[Extension] ❌ Error during asset loading:', err);
					} finally {
						// ALWAYS send layout signal to stop loading screen
						if (this.webview) {
							console.log('[Extension] Sending layoutLoaded signal');
							sendLayout(this.context, this.webview, this.defaultLayout);
							this.startLayoutWatcher();
						}
					}
				})();
				sendExistingAgents(this.agents, this.context, this.webview);
			} else if (message.type === 'openSessionsFolder') {
				const projectDir = getProjectDirPath();
				if (projectDir && fs.existsSync(projectDir)) {
					vscode.env.openExternal(vscode.Uri.file(projectDir));
				}
			} else if (message.type === 'exportLayout') {
				const layout = readLayoutFromFile();
				if (!layout) {
					vscode.window.showWarningMessage('Open Pixel Agents: No saved layout to export.');
					return;
				}
				const uri = await vscode.window.showSaveDialog({
					filters: { 'JSON Files': ['json'] },
					defaultUri: vscode.Uri.file(path.join(os.homedir(), 'open-pixel-agents-layout.json')),
				});
				if (uri) {
					fs.writeFileSync(uri.fsPath, JSON.stringify(layout, null, 2), 'utf-8');
					vscode.window.showInformationMessage('Open Pixel Agents: Layout exported successfully.');
				}
			} else if (message.type === 'importLayout') {
				const uris = await vscode.window.showOpenDialog({
					filters: { 'JSON Files': ['json'] },
					canSelectMany: false,
				});
				if (!uris || uris.length === 0) {
					return;
				}
				try {
					const raw = fs.readFileSync(uris[0].fsPath, 'utf-8');
					const imported = JSON.parse(raw) as Record<string, unknown>;
					if (imported.version !== 1 || !Array.isArray(imported.tiles)) {
						vscode.window.showErrorMessage('Open Pixel Agents: Invalid layout file.');
						return;
					}
					this.layoutWatcher?.markOwnWrite();
					writeLayoutToFile(imported);
					this.webview?.postMessage({ type: 'layoutLoaded', layout: imported });
					vscode.window.showInformationMessage('Open Pixel Agents: Layout imported successfully.');
				} catch {
					vscode.window.showErrorMessage('Open Pixel Agents: Failed to read or parse layout file.');
				}
			}
		});

		vscode.window.onDidChangeActiveTerminal((terminal) => {
			this.activeAgentId.current = null;
			if (!terminal) {
				return;
			}
			for (const [id, agent] of this.agents) {
				if (agent.terminalRef === terminal) {
					this.activeAgentId.current = id;
					webviewView.webview.postMessage({ type: 'agentSelected', id });
					break;
				}
			}
		});

		vscode.window.onDidCloseTerminal((closed) => {
			const serverClose = resetOpenCodeServerTerminal(closed);
			if (serverClose.wasServerTerminal) {
				const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
				if (workspaceRoot) {
					void (async () => {
						try {
							await this.runtime.ensureServer(workspaceRoot, this.output, serverClose.port ?? undefined);
							const activePort = this.runtime.getServerPort();
							if (activePort !== null) {
								await this.context.workspaceState.update(WORKSPACE_KEY_OPENCODE_SERVER_PORT, activePort);
							}
							this.runtimeEvents?.dispose();
							this.runtimeEvents = null;
							this.startRuntimeEvents();
							await this.controller.hydrateAll().catch((error) => {
								this.output.appendLine(`[Open Pixel Agents] Failed to re-hydrate after OpenCode server restart: ${String(error)}`);
							});
						} catch (error) {
							this.output.appendLine(`[Open Pixel Agents] Failed to restart OpenCode server after terminal close: ${String(error)}`);
						}
					})();
				}
			}
			for (const [id, agent] of this.agents) {
				if (agent.terminalRef === closed) {
					if (this.activeAgentId.current === id) {
						this.activeAgentId.current = null;
					}
					this.removeAgentUi(id, !this.isDisposing);
				}
			}
		});
	}

	private startRuntimeEvents(): void {
		if (this.runtimeEvents) {
			return;
		}
		this.runtimeEvents = this.runtime.subscribeToEvents(
			(event) => {
				this.controller.handleEvent(event);
			},
			(error) => {
				this.output.appendLine(`[Open Pixel Agents] OpenCode event stream error: ${String(error)}`);
			},
		);
	}

	/** Export current saved layout to webview-ui/public/assets/default-layout.json (dev utility) */
	exportDefaultLayout(): void {
		const layout = readLayoutFromFile();
		if (!layout) {
			vscode.window.showWarningMessage('Open Pixel Agents: No saved layout found.');
			return;
		}
		const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
		if (!workspaceRoot) {
			vscode.window.showErrorMessage('Open Pixel Agents: No workspace folder found.');
			return;
		}
		const targetPath = path.join(workspaceRoot, 'webview-ui', 'public', 'assets', 'default-layout.json');
		const json = JSON.stringify(layout, null, 2);
		fs.writeFileSync(targetPath, json, 'utf-8');
		vscode.window.showInformationMessage(`Open Pixel Agents: Default layout exported to ${targetPath}`);
	}

	private startLayoutWatcher(): void {
		if (this.layoutWatcher) {
			return;
		}
		this.layoutWatcher = watchLayoutFile((layout) => {
			console.log('[Open Pixel Agents] External layout change — pushing to webview');
			this.webview?.postMessage({ type: 'layoutLoaded', layout });
		});
	}

		dispose() {
		this.isDisposing = true;
		this.runtimeEvents?.dispose();
		this.runtimeEvents = null;
		this.runtimeController?.dispose();
		this.runtimeController = null;
		this.output.dispose();
		this.layoutWatcher?.dispose();
		this.layoutWatcher = null;
		for (const id of [...this.agents.keys()]) {
			removeAgent(
				id, this.agents,
				this.waitingTimers, this.permissionTimers,
				this.persistAgents,
				false,
			);
		}
	}
}

export function getWebviewContent(webview: vscode.Webview, extensionUri: vscode.Uri): string {
	const distPath = vscode.Uri.joinPath(extensionUri, 'dist', 'webview');
	const indexPath = vscode.Uri.joinPath(distPath, 'index.html').fsPath;

	let html = fs.readFileSync(indexPath, 'utf-8');

	html = html.replace(/(href|src)="\.\/([^"]+)"/g, (_match: string, attr: string, filePath: string) => {
		const fileUri = vscode.Uri.joinPath(distPath, filePath);
		const webviewUri = webview.asWebviewUri(fileUri);
		return `${attr}="${webviewUri}"`;
	});

	return html;
}
