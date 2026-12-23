const { app, BrowserWindow, Menu, shell } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const isDev = !app.isPackaged
let mainWindow = null

function setupMenu() {
  if (isDev) {
    Menu.setApplicationMenu(null)
    return
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: 'toDoList',
      submenu: [
        { label: '关于', role: 'about' },
        { type: 'separator' },
        { label: '退出', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() },
      ],
    },
    {
      label: '视图',
      submenu: [
        { label: '重新加载', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { label: '开发者工具', accelerator: 'F12', role: 'toggleDevTools' },
        { label: '全屏', accelerator: 'F11', role: 'togglefullscreen' },
      ],
    },
  ]))
}

async function startEmbeddedBackend() {
  if (!isDev) {
    process.env.NODE_ENV = 'production'
    process.env.DB_PATH = path.join(app.getPath('userData'), 'todolist.db')
    process.env.TODOLIST_DIST = path.join(__dirname, '..', 'dist')
  }
  const appEntry = path.join(__dirname, '..', 'server', 'src', 'app.js')
  const { startServer } = await import(pathToFileURL(appEntry).href)
  const port = isDev ? 3001 : 0
  const server = await startServer(port)
  return server.address().port
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'toDoList 任务清单',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.once('ready-to-show', () => mainWindow.show())
  mainWindow.webContents.setWindowOpenHandler(({ url: target }) => {
    shell.openExternal(target)
    return { action: 'deny' }
  })
  mainWindow.loadURL(url)
  mainWindow.on('closed', () => { mainWindow = null })
}

app.whenReady().then(async () => {
  setupMenu()
  const port = await startEmbeddedBackend()
  createWindow(isDev ? 'http://localhost:5173' : `http://localhost:${port}`)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    startEmbeddedBackend().then((port) => {
      createWindow(isDev ? 'http://localhost:5173' : `http://localhost:${port}`)
    })
  }
})
