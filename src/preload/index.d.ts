import { ElectronAPI } from '@electron-toolkit/preload'

interface IPCApi {
  readDir: (path: string) => Promise<any[]>
  readFile: (path: string) => Promise<string>
  writeFile: (path: string, content: string) => Promise<boolean>
  deleteFile: (path: string) => Promise<boolean>
  renameFile: (oldPath: string, newPath: string) => Promise<boolean>
  createDir: (path: string) => Promise<boolean>
  getDocumentsPath: () => Promise<string>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: IPCApi
  }
}
