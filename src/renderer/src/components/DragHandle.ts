import { Extension } from '@tiptap/core'
import { NodeSelection, Plugin, PluginKey } from '@tiptap/pm/state'
import { EditorView } from '@tiptap/pm/view'

export interface DragHandleOptions {
  /**
   * The width of the drag handle.
   * @default 20
   */
  dragHandleWidth: number
}

function absoluteRect(node: Element) {
  const data = node.getBoundingClientRect()
  return {
    top: data.top,
    left: data.left,
    width: data.width,
    height: data.height,
  }
}

function nodeDOMAtCoords(coords: { x: number; y: number }) {
  return document.elementFromPoint(coords.x, coords.y)
}

function nodePosAtDOM(node: Element, view: EditorView) {
  const boundingRect = node.getBoundingClientRect()
  return view.posAtCoords({
    left: boundingRect.left + 1,
    top: boundingRect.top + 1,
  })
}

export const DragHandle = Extension.create<DragHandleOptions>({
  name: 'dragHandle',

  addOptions() {
    return {
      dragHandleWidth: 20,
    }
  },

  addProseMirrorPlugins() {
    let dragHandleElement: HTMLElement | null = null

    return [
      new Plugin({
        key: new PluginKey('dragHandle'),
        view: (view) => {
          dragHandleElement = document.createElement('div')
          dragHandleElement.className = 'tiptap-drag-handle'
          dragHandleElement.style.cssText = `
            display: none;
            width: 20px;
            height: 24px;
            position: fixed;
            z-index: 50;
            cursor: grab;
            background-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg>');
            background-repeat: no-repeat;
            background-position: center;
            opacity: 0.4;
            transition: opacity 0.2s;
          `
          dragHandleElement.addEventListener('mouseenter', () => {
            if (dragHandleElement) dragHandleElement.style.opacity = '1'
          })
          dragHandleElement.addEventListener('mouseleave', () => {
            if (dragHandleElement) dragHandleElement.style.opacity = '0.4'
          })

          dragHandleElement.draggable = true
          dragHandleElement.addEventListener('dragstart', (e) => {
            if (!e.dataTransfer || !dragHandleElement) return
            
            const coords = { x: dragHandleElement.getBoundingClientRect().left + 30, y: dragHandleElement.getBoundingClientRect().top + 10 }
            const node = nodeDOMAtCoords(coords)
            const root = view.dom.parentElement
            
            if (!node || !root || !root.contains(node)) return
            
            const compNode = node.closest('.ProseMirror > *')
            if (!compNode) return
            
            const result = nodePosAtDOM(compNode, view)
            if (!result) return
            
            view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, result.inside > -1 ? result.inside : result.pos)))
            
            const slice = view.state.selection.content()
            const { dom, scrollable: _scrollable } = (view as any).serializeForClipboard(view, slice)
            e.dataTransfer.clearData()
            e.dataTransfer.setData('text/html', dom.innerHTML)
            e.dataTransfer.setData('text/plain', dom.innerText)
            e.dataTransfer.effectAllowed = 'copyMove'
            e.dataTransfer.setDragImage(compNode, 0, 0)
            
            view.dragging = { slice, move: true }
          })

          document.body.appendChild(dragHandleElement)

          return {
            update: (_view) => {
              // Handle view updates if needed
            },
            destroy: () => {
              dragHandleElement?.remove()
              dragHandleElement = null
            },
          }
        },
        props: {
          handleDOMEvents: {
            mousemove: (view, event) => {
              if (!view.editable || !dragHandleElement) return false

              const node = nodeDOMAtCoords({ x: event.clientX + 50, y: event.clientY })
              if (!node) {
                dragHandleElement.style.display = 'none'
                return false
              }

              const compNode = node.closest('.ProseMirror > *')
              if (!compNode) {
                dragHandleElement.style.display = 'none'
                return false
              }

              const rect = absoluteRect(compNode)
              dragHandleElement.style.display = 'block'
              dragHandleElement.style.left = `${rect.left - 25}px`
              dragHandleElement.style.top = `${rect.top + 2}px`

              return false
            },
          },
        },
      }),
    ]
  },
})
