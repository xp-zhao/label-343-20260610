import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import React, { useEffect } from 'react'

import { Editor as TiptapEditor } from '@tiptap/react'

const MenuBar: React.FC<{ editor: TiptapEditor | null }> = ({ editor }) => {
  if (!editor) {
    return null
  }

  return (
    <div className="sticky top-0 z-10 flex items-center gap-1 mb-4 p-2 bg-white/80 backdrop-blur-sm border-b border-gray-100 transition-all rounded-t-xl">
      <button
        onClick={() => editor.chain().focus().toggleBold().run()}
        disabled={!editor.can().chain().focus().toggleBold().run()}
        className={`p-2 rounded-lg text-sm font-medium transition-colors ${editor.isActive('bold') ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
        title="粗体"
      >
        加粗
      </button>
      <button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        disabled={!editor.can().chain().focus().toggleItalic().run()}
        className={`p-2 rounded-lg text-sm font-medium italic transition-colors ${editor.isActive('italic') ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
        title="斜体"
      >
        斜体
      </button>
      <div className="w-[1px] h-6 bg-gray-200 mx-1"></div>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={`p-2 rounded-lg text-sm font-bold transition-colors ${editor.isActive('heading', { level: 1 }) ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
        title="一级标题"
      >
        H1
      </button>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={`p-2 rounded-lg text-sm font-bold transition-colors ${editor.isActive('heading', { level: 2 }) ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
        title="二级标题"
      >
        H2
      </button>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        className={`p-2 rounded-lg text-sm font-bold transition-colors ${editor.isActive('heading', { level: 3 }) ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
        title="三级标题"
      >
        H3
      </button>
      <div className="w-[1px] h-6 bg-gray-200 mx-1"></div>
      <button
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`p-2 rounded-lg text-sm font-medium transition-colors ${editor.isActive('bulletList') ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
        title="无序列表"
      >
        列表
      </button>
      <button
        onClick={() => editor.chain().focus().toggleTaskList().run()}
        className={`p-2 rounded-lg text-sm font-medium transition-colors ${editor.isActive('taskList') ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
        title="任务列表"
      >
        任务
      </button>
      <button
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={`p-2 rounded-lg text-sm font-medium transition-colors ${editor.isActive('blockquote') ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
        title="引用"
      >
        引用
      </button>
    </div>
  )
}

interface EditorProps {
  content: string
  onChange: (content: string) => void
  editable?: boolean
}

import { Commands, getSuggestionItems } from './Commands'
import { ReactRenderer } from '@tiptap/react'
import tippy from 'tippy.js'
import { CommandList } from './CommandList'
import { DragHandle } from './DragHandle'

const Editor: React.FC<EditorProps> = ({ content, onChange, editable = true }) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3]
        }
      }),
      Placeholder.configure({
        placeholder: '输入 / 获取更多功能，或者直接开始写作...'
      }),
      TaskList,
      TaskItem.configure({
        nested: true
      }),
      DragHandle,
      Commands.configure({
        suggestion: {
          items: getSuggestionItems,
          render: () => {
            let component: ReactRenderer
            let popup: any

            return {
              onStart: (props: any) => {
                component = new ReactRenderer(CommandList, {
                  props,
                  editor: props.editor,
                })

                if (!props.clientRect) {
                  return
                }

                popup = tippy('body', {
                  getReferenceClientRect: props.clientRect,
                  appendTo: () => document.body,
                  content: component.element,
                  showOnCreate: true,
                  interactive: true,
                  trigger: 'manual',
                  placement: 'bottom-start',
                })
              },

              onUpdate(props: any) {
                component.updateProps(props)

                if (!props.clientRect) {
                  return
                }

                popup[0].setProps({
                  getReferenceClientRect: props.clientRect,
                })
              },

              onKeyDown(props: { event: KeyboardEvent }) {
                if (props.event.key === 'Escape') {
                  popup[0].hide()
                  return true
                }
                return (component.ref as any)?.onKeyDown(props)
              },

              onExit() {
                popup[0].destroy()
                component.destroy()
              }
            }
          }
        }
      })
    ],
    content: content,
    editable: editable,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class:
          'prose prose-zinc max-w-none focus:outline-none min-h-[600px] selection:bg-indigo-500/10 selection:text-indigo-600'
      }
    }
  })

  // Update content when it changes externally
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content)
    }
  }, [content, editor])

  if (!editor) {
    return null
  }

  return (
    <div className="editor-wrapper w-full border border-gray-50 rounded-xl shadow-sm bg-white overflow-hidden">
      {editable && <MenuBar editor={editor} />}
      <div className="px-16 py-10 relative">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}

export default Editor
