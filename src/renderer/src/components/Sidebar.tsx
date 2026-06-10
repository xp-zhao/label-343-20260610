import React from 'react'

export interface FileNode {
  name: string
  path: string
  isDirectory: boolean
  children?: FileNode[]
  isOpen?: boolean
}

interface SidebarProps {
  fileTree: FileNode[]
  currentFile: string | null
  searchTerm: string
  onSearchChange: (term: string) => void
  onFileSelect: (file: string) => void
  onFileDelete: (e: React.MouseEvent, path: string) => void
  onCreatePage: (parentPath?: string) => void
  onToggleFolder: (path: string) => void
}

const FileItem: React.FC<{
  node: FileNode
  depth: number
  currentFile: string | null
  onFileSelect: (file: string) => void
  onFileDelete: (e: React.MouseEvent, path: string) => void
  onCreatePage: (parentPath?: string) => void
  onToggleFolder: (path: string) => void
}> = ({ node, depth, currentFile, onFileSelect, onFileDelete, onCreatePage, onToggleFolder }) => {
  const isSelected = currentFile === node.path

  return (
    <div className="flex flex-col">
      <div
        className={`group relative px-2.5 py-1.5 rounded-lg text-sm flex items-center gap-2 transition-all duration-200 cursor-pointer
                  ${isSelected ? 'bg-white text-indigo-600 shadow-sm shadow-indigo-100/50 font-medium' : 'text-gray-500 hover:bg-white/40 hover:text-gray-900'}`}
        style={{ paddingLeft: `${depth * 12 + 10}px` }}
        onClick={() => (node.isDirectory ? onToggleFolder(node.path) : onFileSelect(node.path))}
      >
        <span className={`flex-shrink-0 transition-all duration-300 ${isSelected ? 'text-indigo-500' : 'text-gray-400 group-hover:text-gray-500'}`}>
          {node.isDirectory ? (
            <svg
              className={`w-3.5 h-3.5 fill-none stroke-current stroke-2 transition-transform duration-200 ${node.isOpen ? 'rotate-90' : ''}`}
              viewBox="0 0 24 24"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          ) : (
            <svg className="w-4 h-4 fill-none stroke-current stroke-1.5" viewBox="0 0 24 24">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          )}
        </span>
        
        {node.isDirectory && (
          <span className="flex-shrink-0 text-amber-400/80">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
              <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
            </svg>
          </span>
        )}

        <span className="truncate flex-1 text-[13px]">{node.name.replace('.html', '')}</span>

        <div className="flex items-center opacity-0 group-hover:opacity-100 transition-all">
          {node.isDirectory && (
            <button
              className="p-1 rounded hover:bg-indigo-50 text-gray-400 hover:text-indigo-600 mr-0.5"
              onClick={(e) => {
                e.stopPropagation()
                onCreatePage(node.path)
              }}
              title="在文件夹中新建页面"
            >
              <svg className="w-3.5 h-3.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
          )}
          <button
            className="p-1 rounded hover:bg-rose-100 text-gray-400 hover:text-rose-500"
            onClick={(e) => {
              e.stopPropagation()
              onFileDelete(e, node.path)
            }}
            title="删除"
          >
            <svg className="w-3.5 h-3.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>
      
      {node.isDirectory && node.isOpen && node.children && (
        <div className="flex flex-col">
          {node.children.map((child) => (
            <FileItem
              key={child.path}
              node={child}
              depth={depth + 1}
              currentFile={currentFile}
              onFileSelect={onFileSelect}
              onFileDelete={onFileDelete}
              onCreatePage={onCreatePage}
              onToggleFolder={onToggleFolder}
            />
          ))}
        </div>
      )}
    </div>
  )
}

const Sidebar: React.FC<SidebarProps> = ({
  fileTree,
  currentFile,
  searchTerm,
  onSearchChange,
  onFileSelect,
  onFileDelete,
  onCreatePage,
  onToggleFolder
}) => {
  return (
    <aside className="relative z-10 w-64 h-screen flex flex-col bg-gradient-to-b from-[#F5F7FF] via-[#F8F7FF] to-[#FFF5F7] border-r border-indigo-50/50 shadow-[4px_0_30px_rgba(0,0,0,0.02)]">
      {/* Sidebar Header */}
      <div className="pt-6 px-5 pb-4">
        <div className="flex items-center gap-3 w-full mb-6">
          <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-[0_8px_16px_-4px_rgba(99,102,241,0.3)] transform transition-transform hover:scale-105 duration-300">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white fill-current">
              <path d="M12 2L1 12h3v9h6v-6h4v6h6v-9h3L12 2z" />
            </svg>
          </div>
          <div>
            <div className="font-bold text-base tracking-tight text-gray-900 leading-tight">
              龙猫 (LongMao)
            </div>
            <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest opacity-80">
              知识库
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative group mb-2">
          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
            <svg
              className="w-3.5 h-3.5 text-gray-400 group-focus-within:text-indigo-500 transition-colors"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <input
            type="text"
            className="block w-full pl-8 pr-3 py-1.5 border-none rounded-lg leading-5 bg-white/60 text-gray-900 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-indigo-100 focus:text-gray-900 text-xs transition-all shadow-sm focus:shadow-md"
            placeholder="搜索页面..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      {/* Sidebar Content */}
      <div className="flex-1 overflow-y-auto px-3 space-y-1 pb-4 scrollbar-hide">
        <div className="px-2 mb-2 mt-2 text-[10px] font-bold text-gray-400 uppercase tracking-[0.1em]">
          页面列表
        </div>
        <div className="space-y-0.5">
          {fileTree.map((node) => (
            <FileItem
              key={node.path}
              node={node}
              depth={0}
              currentFile={currentFile}
              onFileSelect={onFileSelect}
              onFileDelete={onFileDelete}
              onCreatePage={onCreatePage}
              onToggleFolder={onToggleFolder}
            />
          ))}
        </div>
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-indigo-50/50 bg-white/30 backdrop-blur-sm">
        <button
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white border border-indigo-100 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-200 rounded-lg transition-all duration-300 shadow-sm hover:shadow"
          onClick={() => onCreatePage()}
        >
          <span className="font-semibold text-xs">新建页面</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
