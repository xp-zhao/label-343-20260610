import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import * as fs from 'fs/promises'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  // FS IPC Handlers
  const validatePath = (p: string) => {
    const documentsPath = app.getPath('documents')
    const kbPath = join(documentsPath, 'MyKnowledgeBase')
    const normalizedP = p.replace(/[\\/]/g, '/')
    const normalizedKbPath = kbPath.replace(/[\\/]/g, '/')
    if (!normalizedP.startsWith(normalizedKbPath)) {
      throw new Error('Access denied: Path is outside the knowledge base directory.')
    }
  }

  ipcMain.handle('read-dir', async (_event, path: string) => {
    console.log('[IPC] read-dir:', path)
    try {
      validatePath(path)
      const entries = await fs.readdir(path, { withFileTypes: true })
      return entries.map((entry) => ({
        name: entry.name,
        isDirectory: entry.isDirectory(),
        path: join(path, entry.name)
      }))
    } catch (error) {
      console.error('Error reading directory:', error)
      throw error
    }
  })

  ipcMain.handle('read-file', async (_event, path: string) => {
    console.log('[IPC] read-file:', path)
    try {
      validatePath(path)
      return await fs.readFile(path, 'utf-8')
    } catch (error) {
      console.error('Error reading file:', error)
      throw error
    }
  })

  ipcMain.handle('write-file', async (_event, path: string, content: string) => {
    console.log('[IPC] write-file:', path)
    try {
      validatePath(path)
      await fs.writeFile(path, content, 'utf-8')
      return true
    } catch (error) {
      console.error('Error writing file:', error)
      throw error
    }
  })

  ipcMain.handle('create-dir', async (_event, path: string) => {
    console.log('[IPC] create-dir:', path)
    try {
      validatePath(path)
      await fs.mkdir(path, { recursive: true })
      return true
    } catch (error) {
      console.error('Error creating directory:', error)
      throw error
    }
  })

  ipcMain.handle('delete-file', async (_event, path: string) => {
    console.log('[IPC] delete-file:', path)
    try {
      validatePath(path)
      await fs.unlink(path)
      return true
    } catch (error) {
      console.error('Error deleting file:', error)
      throw error
    }
  })

  ipcMain.handle('rename-file', async (_event, oldPath: string, newPath: string) => {
    console.log('[IPC] rename-file:', oldPath, '->', newPath)
    try {
      validatePath(oldPath)
      validatePath(newPath)
      await fs.rename(oldPath, newPath)
      return true
    } catch (error) {
      console.error('Error renaming file:', error)
      throw error
    }
  })

  ipcMain.handle('get-documents-path', () => {
    return app.getPath('documents')
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
