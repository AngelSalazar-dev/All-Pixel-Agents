import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { AgentManager } from './agent-manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let agentManager;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, '../../renderer/assets/icon.png'),
  });

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../renderer/index.html'));
  }

  agentManager = new AgentManager(mainWindow);

  mainWindow.on('closed', () => {
    mainWindow = null;
    agentManager.cleanup();
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers
ipcMain.handle('create-agent', async (event, config) => {
  return await agentManager.createAgent(config);
});

ipcMain.handle('remove-agent', async (event, agentId) => {
  return await agentManager.removeAgent(agentId);
});

ipcMain.handle('list-agents', async () => {
  return agentManager.listAgents();
});

ipcMain.handle('send-message', async (event, agentId, message) => {
  return await agentManager.sendMessage(agentId, message);
});

ipcMain.handle('get-agent-state', async (event, agentId) => {
  return agentManager.getAgentState(agentId);
});

ipcMain.handle('save-workspace', async (event, workspace) => {
  return agentManager.saveWorkspace(workspace);
});

ipcMain.handle('load-workspace', async () => {
  return agentManager.loadWorkspace();
});
