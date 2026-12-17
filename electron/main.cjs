const { app, BrowserWindow, Menu } = require('electron')
const path = require('path')
const DEV = process.env.ELECTRON_DEV === '1'
function createWindow () {
  const win = new BrowserWindow({
    width: 1600, height: 960, backgroundColor: '#000000', title: 'Lunar Habitat Platform',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  })
  Menu.setApplicationMenu(null)
  if (DEV) win.loadURL('http://localhost:5173')
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  win.webContents.on('before-input-event', (e, i) => { if (i.key === 'F11' && i.type === 'keyDown') win.setFullScreen(!win.isFullScreen()) })
}
app.whenReady().then(createWindow)
app.on('window-all-closed', () => app.quit())
