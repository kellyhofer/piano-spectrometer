const { app, BrowserWindow, session, Menu, shell, desktopCapturer, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Plain-text settings live in Documents\Piano Spectrometer
const baseDir = () => path.join(app.getPath('documents'), 'Piano Spectrometer');
const presetDir = () => path.join(baseDir(), 'Presets');
const ensureDirs = () => { fs.mkdirSync(presetDir(), { recursive: true }); };
const safeName = n => String(n || 'Preset').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Preset';
let win = null;

function registerIpc() {
  ipcMain.handle('ps:readSettings', () => { try { return fs.readFileSync(path.join(baseDir(), 'settings.json'), 'utf8'); } catch (e) { return null; } });
  ipcMain.handle('ps:writeSettings', (e, text) => { ensureDirs(); const f = path.join(baseDir(), 'settings.json'); fs.writeFileSync(f + '.tmp', text, 'utf8'); fs.renameSync(f + '.tmp', f); return true; });
  ipcMain.handle('ps:listPresets', () => {
    ensureDirs();
    return fs.readdirSync(presetDir()).filter(f => f.toLowerCase().endsWith('.json'))
      .map(f => ({ name: f.slice(0, -5), mtime: fs.statSync(path.join(presetDir(), f)).mtimeMs }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  ipcMain.handle('ps:readPreset', (e, name) => fs.readFileSync(path.join(presetDir(), safeName(name) + '.json'), 'utf8'));
  ipcMain.handle('ps:writePreset', (e, name, text) => { ensureDirs(); const n = safeName(name); fs.writeFileSync(path.join(presetDir(), n + '.json'), text, 'utf8'); return n; });
  ipcMain.handle('ps:deletePreset', (e, name) => { try { fs.unlinkSync(path.join(presetDir(), safeName(name) + '.json')); } catch (err) {} return true; });
  ipcMain.handle('ps:openFolder', () => { ensureDirs(); return shell.openPath(presetDir()); });
  ipcMain.handle('ps:exportFile', async (e, name, text) => {
    ensureDirs();
    const r = await dialog.showSaveDialog(win, { title: 'Export setup', defaultPath: path.join(app.getPath('documents'), safeName(name) + '.json'), filters: [{ name: 'Piano Spectrometer setup', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null; fs.writeFileSync(r.filePath, text, 'utf8'); return r.filePath;
  });
  ipcMain.handle('ps:importFile', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Import setup', properties: ['openFile'], filters: [{ name: 'Piano Spectrometer setup', extensions: ['json', 'txt'] }] });
    if (r.canceled || !r.filePaths.length) return null; return fs.readFileSync(r.filePaths[0], 'utf8');
  });
}

function createWindow() {
  const ses = session.defaultSession;
  const allowed = ['media', 'display-capture', 'speaker-selection', 'clipboard-sanitized-write'];
  ses.setPermissionRequestHandler((wc, permission, cb) => cb(allowed.includes(permission)));
  ses.setPermissionCheckHandler((wc, permission) => allowed.includes(permission));
  // "Windows sound" source: capture system audio (loopback) without a picker
  ses.setDisplayMediaRequestHandler((request, callback) => {
    desktopCapturer.getSources({ types: ['screen'] })
      .then(sources => callback({ video: sources[0], audio: 'loopback' }))
      .catch(() => callback({}));
  });

  win = new BrowserWindow({
    width: 1500, height: 950, minWidth: 640, minHeight: 520, show: false,
    backgroundColor: '#07070b', title: 'Piano Spectrometer', autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.key === 'F12') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}
app.whenReady().then(() => { registerIpc(); createWindow(); });
app.on('window-all-closed', () => app.quit());
