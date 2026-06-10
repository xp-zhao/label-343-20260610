import React from 'react'

interface ModalProps {
  isOpen: boolean
  title: string
  message: string
  onConfirm: () => void
  onCancel?: () => void
  type?: 'alert' | 'confirm'
}

const Modal: React.FC<ModalProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  type = 'alert'
}) => {
  console.log('[Modal] Render, isOpen:', isOpen, 'type:', type)
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-gray-900/40 backdrop-blur-[2px] animate-fadeIn"
        onClick={type === 'confirm' ? onCancel : onConfirm}
      />
      <div className="relative w-full max-w-sm border bg-white border-indigo-50/50 rounded-2xl shadow-2xl p-6 animate-slideUp">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl ${type === 'confirm' ? 'bg-amber-100 text-amber-600' : 'bg-indigo-100 text-indigo-600'}`}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {type === 'confirm' ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                )}
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 leading-tight">{title}</h3>
          </div>

          <p className="text-sm font-medium leading-relaxed text-gray-500">{message}</p>

          <div className="flex gap-3 mt-2">
            {type === 'confirm' && (
              <button
                onClick={onCancel}
                className="flex-1 px-4 py-2.5 bg-gray-50 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-100 transition-all active:scale-95"
              >
                取消
              </button>
            )}
            <button
              onClick={onConfirm}
              className={`flex-1 px-4 py-2.5 rounded-xl font-bold text-sm text-white shadow-md active:scale-95 transition-all ${
                type === 'confirm'
                  ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
              }`}
            >
              确定
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Modal
