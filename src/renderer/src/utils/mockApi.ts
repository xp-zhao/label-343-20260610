import { normalizePath } from './path'

export const setupMockApi = (): void => {
  if (window.api) return // Already initialized via Electron preload

  console.warn('Running in web browser mode. Simulating file system with localStorage.')

  const LS_KEY = 'longmao_mock_fs'

  // Data structure: path -> content (string for file, null for dir)
  let fs: Record<string, string | null> = {
    '/mock_docs/MyKnowledgeBase/👋 欢迎来到龙猫 (浏览器演示版).html':
      '<h1>欢迎来到龙猫 (Web 演示版)</h1><p>这是一个完全在浏览器中运行的模拟环境。</p><p>所有文件系统的更改都会保存在浏览器的 localStorage 中。</p><ul><li>✅ 您可以新建、重命名、删除页面。</li><li>✅ 数据的更改会实时保存。</li><li>⚠️ 注意：由于在浏览器中，文件并不会真正保存在您的电脑磁盘中，仅作预览和测试使用。请使用 Electron (桌面客户端) 以获得完整体验。</li></ul>',
    '/mock_docs/MyKnowledgeBase': null
  }

  try {
    const stored = localStorage.getItem(LS_KEY)
    if (stored) fs = JSON.parse(stored)
  } catch (e) {
    console.error('Failed to parse mock fs:', e)
  }

  const saveFs = () => {
    localStorage.setItem(LS_KEY, JSON.stringify(fs))
  }

  window.api = {
    getDocumentsPath: async (): Promise<string> => '/mock_docs',
    createDir: async (path: string): Promise<boolean> => {
      const normalizedPath = normalizePath(path)
      if (!(normalizedPath in fs)) {
        fs[normalizedPath] = null
        saveFs()
      }
      return true
    },
    readDir: async (path: string) => {
      const normalizedPath = normalizePath(path)
      const entries: { name: string; path: string; isDirectory: boolean }[] = []

      for (const [key, value] of Object.entries(fs)) {
        if (key.startsWith(normalizedPath + '/') && key !== normalizedPath) {
          const relative = key.substring(normalizedPath.length + 1)
          const parts = relative.split('/')
          if (parts.length === 1) {
            // Immediate child
            entries.push({
              name: parts[0],
              path: key,
              isDirectory: value === null
            })
          }
        }
      }
      return entries
    },
    readFile: async (path: string) => {
      const content = fs[normalizePath(path)]
      if (content === null || content === undefined) {
        throw new Error('File not found')
      }
      return content
    },
    writeFile: async (path: string, content: string) => {
      fs[normalizePath(path)] = content
      saveFs()
      return true
    },
    deleteFile: async (path: string) => {
      const normalizedPath = normalizePath(path)
      delete fs[normalizedPath]
      // Also delete children if dir
      for (const key of Object.keys(fs)) {
        if (key.startsWith(normalizedPath + '/')) {
          delete fs[key]
        }
      }
      saveFs()
      return true
    },
    renameFile: async (oldPath: string, newPath: string) => {
      const normalizedOld = normalizePath(oldPath)
      const normalizedNew = normalizePath(newPath)
      if (!(normalizedOld in fs)) throw new Error('File not found')

      fs[normalizedNew] = fs[normalizedOld]
      delete fs[normalizedOld]

      // Handle dir children
      for (const key of Object.keys(fs)) {
        if (key.startsWith(normalizedOld + '/')) {
          const newChildPath = normalizedNew + key.substring(normalizedOld.length)
          fs[newChildPath] = fs[key]
          delete fs[key]
        }
      }

      saveFs()
      return true
    }
  }
}
