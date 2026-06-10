import { Extension } from '@tiptap/core'
import { Suggestion } from '@tiptap/suggestion'

export const Commands = Extension.create({
  name: 'commands',

  addOptions() {
    return {
      suggestion: {
        char: '/',
        command: ({ editor, range, props }: { editor: any, range: any, props: any }) => {
          props.command({ editor, range })
        },
      },
    }
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ]
  },
})

export const getSuggestionItems = ({ query }: { query: string }) => {
  return [
    {
      title: '一级标题',
      command: ({ editor, range }: { editor: any, range: any }) => {
        editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run()
      },
    },
    {
      title: '二级标题',
      command: ({ editor, range }: { editor: any, range: any }) => {
        editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run()
      },
    },
    {
      title: '三级标题',
      command: ({ editor, range }: { editor: any, range: any }) => {
        editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run()
      },
    },
    {
      title: '文本',
      command: ({ editor, range }: { editor: any, range: any }) => {
        editor.chain().focus().deleteRange(range).setNode('paragraph').run()
      },
    },
    {
      title: '任务列表',
      command: ({ editor, range }: { editor: any, range: any }) => {
        editor.chain().focus().deleteRange(range).toggleTaskList().run()
      },
    },
    {
      title: '项目符号列表',
      command: ({ editor, range }: { editor: any, range: any }) => {
        editor.chain().focus().deleteRange(range).toggleBulletList().run()
      },
    },
    {
      title: '引用',
      command: ({ editor, range }: { editor: any, range: any }) => {
        editor.chain().focus().deleteRange(range).toggleBlockquote().run()
      },
    },
  ].filter(item => item.title.toLowerCase().startsWith(query.toLowerCase()))
}
