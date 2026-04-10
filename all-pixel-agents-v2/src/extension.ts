import * as vscode from 'vscode';
import { OfficePanel } from './OfficePanel';
import { AgentManager } from './AgentManager';

let officePanel: OfficePanel | undefined;
let agentManager: AgentManager;

export function activate(context: vscode.ExtensionContext) {
  console.log('All Pixel Agents extension is now active!');

  // Initialize agent manager
  agentManager = new AgentManager(context);

  // Register commands
  const openOfficeCommand = vscode.commands.registerCommand('all-pixel-agents.open', async () => {
    if (officePanel) {
      officePanel.show();
    } else {
      officePanel = new OfficePanel(context, agentManager);
      await officePanel.create();
    }
  });

  const addAgentCommand = vscode.commands.registerCommand('all-pixel-agents.add-agent', async () => {
    vscode.window.showInformationMessage('Use the Office View to add agents!');
    if (!officePanel) {
      officePanel = new OfficePanel(context, agentManager);
      await officePanel.create();
    }
    officePanel.show();
  });

  const removeAgentCommand = vscode.commands.registerCommand('all-pixel-agents.remove-agent', async () => {
    const agents = agentManager.listAgents();
    
    if (agents.length === 0) {
      vscode.window.showInformationMessage('No agents configured');
      return;
    }

    const agentNames = agents.map(a => `${a.name} (${a.provider})`);
    const selected = await vscode.window.showQuickPick(agentNames, {
      placeHolder: 'Select agent to remove',
    });

    if (!selected) {
      return;
    }

    const index = agentNames.indexOf(selected);
    const agent = agents[index];

    const confirm = await vscode.window.showWarningMessage(
      `Are you sure you want to remove "${agent.name}"?`,
      { modal: true },
      'Yes, Remove'
    );

    if (confirm) {
      await agentManager.removeAgent(agent.id);
      vscode.window.showInformationMessage(`Agent "${agent.name}" removed`);
      
      if (officePanel) {
        officePanel.refresh();
      }
    }
  });

  const listAgentsCommand = vscode.commands.registerCommand('all-pixel-agents.list-agents', async () => {
    const agents = agentManager.listAgents();
    
    if (agents.length === 0) {
      vscode.window.showInformationMessage('No agents configured');
      return;
    }

    const items = agents.map(agent => ({
      label: `$(symbol-constant) ${agent.name}`,
      description: `${agent.provider} - ${agent.model}`,
      detail: `State: ${agent.state}`,
    }));

    await vscode.window.showQuickPick(items, {
      placeHolder: 'Active Agents',
      title: 'All Pixel Agents',
    });
  });

  context.subscriptions.push(
    openOfficeCommand,
    addAgentCommand,
    removeAgentCommand,
    listAgentsCommand
  );
}

export function deactivate() {
  if (officePanel) {
    officePanel.dispose();
  }
}
