import { useEffect, useState, useCallback, useRef } from 'react'
import Editor from './components/Editor'
import Sidebar from './components/Sidebar'
import Layout from './components/Layout'
import Modal from './components/Modal'
import { normalizePath, joinPath, getBaseName } from './utils/path'

import { FileNode } from './components/Sidebar'

function App() {
  const [documentsPath, setDocumentsPath] = useState<string>('')
  const [fileTree, setFileTree] = useState<FileNode[]>([])
  const [currentFile, setCurrentFile] = useState<string | null>(null)
  const [editingName, setEditingName] = useState<string>('')
  const [content, setContent] = useState<string>(
    '<h1>欢迎</h1><p>请选择左侧页面或创建一个新页面。</p>'
  )
  const [isSaving, setIsSaving] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set())

  const [initError, setInitError] = useState<string | null>(null)
  const [isEditingTitle, setIsEditingTitle] = useState(false)

  // Modal State
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean
    title: string
    message: string
    onConfirm: () => void
    onCancel?: () => void
    type?: 'alert' | 'confirm'
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'alert'
  })

  // Ref for debouncing
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Initialize
  useEffect(() => {
    const init = async () => {
      try {
        // Wait for API to be available (max 5 seconds)
        let retries = 50
        while (!window.api && retries > 0) {
          await new Promise((resolve) => setTimeout(resolve, 100))
          retries--
        }

        if (!window.api) {
          throw new Error('API not initialized. Preload script may have failed (timeout).')
        }

        const docPath = await window.api.getDocumentsPath()
        if (!docPath) {
          throw new Error('Could not get documents path')
        }

        const kbPath = joinPath(docPath, 'MyKnowledgeBase')
        setDocumentsPath(kbPath)

        // Ensure directory exists
        await window.api.createDir(kbPath)

        // Initial refresh
        refreshFiles(kbPath)
      } catch (err) {
        console.error('Failed to initialize:', err)
        setInitError(err instanceof Error ? err.message : String(err))
      }
    }
    init()
  }, [])

  const refreshFiles = async (basePath: string) => {
    if (!basePath) return
    try {
      const buildTree = async (dirPath: string): Promise<FileNode[]> => {
        const entries = await window.api.readDir(dirPath)
        const nodes: FileNode[] = []

        for (const entry of entries) {
          const node: FileNode = {
            name: entry.name,
            path: entry.path,
            isDirectory: entry.isDirectory,
            isOpen: openFolders.has(entry.path)
          }

          if (entry.isDirectory) {
            node.children = await buildTree(entry.path)
          }
          nodes.push(node)
        }

        // Sort: Folders first, then files
        return nodes.sort((a, b) => {
          if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name)
          return a.isDirectory ? -1 : 1
        })
      }

      const tree = await buildTree(basePath)
      setFileTree(tree)
    } catch (err) {
      console.error('Failed to refresh files:', err)
    }
  }

  // Effect to refresh tree when openFolders changes
  useEffect(() => {
    if (documentsPath) {
      refreshFiles(documentsPath)
    }
  }, [openFolders, documentsPath])

  const toggleFolder = (path: string) => {
    setOpenFolders((prev) => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }

  const loadFile = async (filePath: string) => {
    try {
      const content = await window.api.readFile(filePath)
      setCurrentFile(filePath)
      
      // Get filename from path
      const fileName = getBaseName(filePath).replace('.html', '')
      setEditingName(fileName)
      setContent(content)
    } catch (err) {
      console.error('Failed to load file:', err)
    }
  }

  const performSave = async (filePath: string, fileContent: string) => {
    if (!filePath) return
    setIsSaving(true)
    try {
      await window.api.writeFile(filePath, fileContent)
      // Slight delay to prevent flickering if save is too fast
      await new Promise((resolve) => setTimeout(resolve, 500))
    } catch (err) {
      console.error('Failed to save file:', err)
    } finally {
      setIsSaving(false)
    }
  }

  const debouncedSave = useCallback(
    (newContent: string) => {
      setContent(newContent)
      if (!currentFile) return

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }

      saveTimeoutRef.current = setTimeout(() => {
        performSave(currentFile, newContent)
      }, 1000)
    },
    [currentFile]
  )

  const createNewPage = async (parentPath?: string) => {
    const name = `未命名-${Date.now()}`
    const fileName = `${name}.html`
    const initialContent = '<h1>新页面</h1><p>开始写作...</p>'
    const basePath = parentPath || documentsPath

    try {
      const fullPath = joinPath(basePath, fileName)
      await window.api.writeFile(fullPath, initialContent)
      await refreshFiles(documentsPath)
      loadFile(fullPath)
      
      if (parentPath) {
        setOpenFolders(prev => new Set(prev).add(parentPath))
      }
    } catch (err) {
      console.error('Failed to create page:', err)
      setInitError(`创建页面失败: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  const deletePage = async (e: React.MouseEvent, filePath: string) => {
    e.stopPropagation()
    console.log('[App] deletePage triggered for:', filePath)
    const fileName = getBaseName(filePath).replace('.html', '') || '页面'
    
    setModalConfig({
      isOpen: true,
      title: '确认删除',
      message: `你确定要删除 "${fileName}" 吗？此操作不可撤销。`,
      type: 'confirm',
      onCancel: () => {
        console.log('[App] Modal cancel clicked')
        setModalConfig((prev) => ({ ...prev, isOpen: false }))
      },
      onConfirm: async () => {
        console.log('[App] Modal confirm clicked for:', filePath)
        setModalConfig((prev) => ({ ...prev, isOpen: false }))
        try {
          const normalizedPath = normalizePath(filePath)
          await window.api.deleteFile(normalizedPath)
          await refreshFiles(documentsPath)
          if (currentFile && normalizePath(currentFile) === normalizedPath) {
            setCurrentFile(null)
            setContent('<h1>欢迎</h1><p>请选择左侧页面或创建一个新页面。</p>')
          }
        } catch (err) {
          console.error('Failed to delete:', err)
          setInitError(`删除失败: ${err instanceof Error ? err.message : String(err)}`)
        }
      }
    })
  }

  const renamePage = async (newName: string) => {
    if (!currentFile || !newName.trim()) {
      const originalName = getBaseName(currentFile || '').replace('.html', '')
      setEditingName(originalName)
      return
    }

    const currentName = getBaseName(currentFile).replace('.html', '')
    if (newName === currentName) return

    try {
      const normalizedCurrent = normalizePath(currentFile)
      const parts = normalizedCurrent.split('/')
      parts[parts.length - 1] = `${newName}.html`
      const newPath = parts.join('/')
      
      await window.api.renameFile(normalizedCurrent, newPath)
      await refreshFiles(documentsPath)
      setCurrentFile(newPath)
      setEditingName(newName)
    } catch (err) {
      console.error('Failed to rename:', err)
      const originalName = getBaseName(currentFile).replace('.html', '') || ''
      setEditingName(originalName)
      setInitError(`重命名失败: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  const filterTree = (nodes: FileNode[], term: string): FileNode[] => {
    return nodes
      .map(node => {
        if (node.isDirectory && node.children) {
          const filteredChildren = filterTree(node.children, term)
          if (filteredChildren.length > 0 || node.name.toLowerCase().includes(term.toLowerCase())) {
            return { ...node, children: filteredChildren, isOpen: term ? true : node.isOpen }
          }
        } else if (node.name.toLowerCase().includes(term.toLowerCase())) {
          return node
        }
        return null
      })
      .filter((node): node is FileNode => node !== null)
  }

  const filteredTree = searchTerm ? filterTree(fileTree, searchTerm) : fileTree

  const displayTitle = getBaseName(currentFile || '').replace('.html', '')

  return (
    <Layout
      sidebar={
        <div className="flex flex-col h-full bg-indigo-50/10">
          {initError && (
            <div className="m-4 p-4 bg-rose-50 border border-rose-100 rounded-xl animate-fadeIn">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-sm mb-1">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                初始化失败
              </div>
              <p className="text-xs font-medium leading-relaxed text-rose-500">{initError}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-3 w-full py-1.5 bg-rose-600 text-white rounded-lg text-[10px] font-bold hover:bg-rose-700 transition-colors shadow-sm"
              >
                尝试重试
              </button>
            </div>
          )}
          <Sidebar
            fileTree={filteredTree}
            currentFile={currentFile}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            onFileSelect={loadFile}
            onFileDelete={deletePage}
            onCreatePage={createNewPage}
            onToggleFolder={toggleFolder}
          />
        </div>
      }
    >
      {/* Header */}
      <header className="h-14 flex items-center px-8 border-b border-gray-100 bg-white z-20 sticky top-0 justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="font-medium hover:text-indigo-600 cursor-pointer transition-colors">
            知识库
          </span>
          <svg
            className="w-3.5 h-3.5 text-gray-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          {currentFile ? (
            <div className="flex items-center gap-1 group">
              {isEditingTitle ? (
                <input
                  type="text"
                  autoFocus
                  className="font-semibold text-gray-800 bg-white border-b-2 border-indigo-500 focus:outline-none transition-all px-1 min-w-[120px]"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={() => {
                    setTimeout(() => setIsEditingTitle(false), 200)
                    renamePage(editingName)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                    if (e.key === 'Escape') {
                      setIsEditingTitle(false)
                      setEditingName(displayTitle)
                    }
                  }}
                />
              ) : (
                <>
                  <span
                    className="font-semibold text-gray-800 cursor-pointer hover:text-indigo-600 transition-colors px-1"
                    onClick={() => setIsEditingTitle(true)}
                  >
                    {displayTitle}
                  </span>
                  <button
                    onClick={() => setIsEditingTitle(true)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-indigo-500 transition-all"
                  >
                    <svg
                      className="w-3.5 h-3.5 fill-none stroke-current stroke-2"
                      viewBox="0 0 24 24"
                    >
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                  </button>
                </>
              )}
            </div>
          ) : (
            <span className="font-semibold text-gray-400">请选择或创建页面</span>
          )}
        </div>

        <div className="flex items-center gap-4">
          {currentFile && (
            <button
              onClick={() => performSave(currentFile, content)}
              className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition-all shadow-md active:scale-95"
            >
              <svg className="w-3.5 h-3.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                <polyline points="17 21 17 13 7 13 7 21"></polyline>
                <polyline points="7 3 7 8 15 8"></polyline>
              </svg>
              保存
            </button>
          )}
          {isSaving ? (
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-500 bg-indigo-50 px-2.5 py-1 rounded-full animate-fadeIn transition-all">
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></div>
              保存中
            </div>
          ) : (
            <div className="text-xs font-medium text-gray-400 px-2">已保存</div>
          )}
        </div>
      </header>

      {/* Editor Area */}
      <div className="flex-1 overflow-y-auto w-full scrollbar-hide">
        <div className="w-full h-full px-6 py-4 animate-slideUp">
          <Editor content={content} onChange={debouncedSave} />
        </div>
        <div className="h-32"></div>
      </div>
      <Modal {...modalConfig} />
    </Layout>
  )
}

export default App
