const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile('index.html');
};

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

const saveFile = async (data, options = {}) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Diyagram Kaydet',
    defaultPath: options.defaultPath || 'diagram.json',
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  if (canceled || !filePath) {
    return { canceled: true };
  }

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  return { canceled: false, filePath };
};

ipcMain.handle('dialog:save', async (_event, data, options) => saveFile(data, options));

ipcMain.handle('dialog:backup', async (_event, data) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return saveFile(data, { defaultPath: `diagram-backup-${timestamp}.json` });
});

ipcMain.handle('dialog:open', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'Diyagram Yukle',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile']
  });
  if (canceled || !filePaths || !filePaths[0]) {
    return { canceled: true };
  }

  const content = fs.readFileSync(filePaths[0], 'utf-8');
  return { canceled: false, filePath: filePaths[0], content };
});
