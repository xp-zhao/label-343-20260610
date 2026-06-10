import './assets/main.css'

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import 'virtual:windi.css' // Import WindiCSS
import { setupMockApi } from './utils/mockApi'

// Initialize mock API for web browsers
setupMockApi()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
