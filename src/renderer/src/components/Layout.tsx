import React from 'react'

interface LayoutProps {
  sidebar: React.ReactNode
  children: React.ReactNode
}

const Layout: React.FC<LayoutProps> = ({ sidebar, children }) => {
  return (
    <div className="flex h-screen bg-[#FBFBFC] text-[#1A1A1E] font-sans antialiased overflow-hidden selection:bg-indigo-100 selection:text-indigo-900">
      {sidebar}
      <main className="relative z-10 flex-1 h-screen flex flex-col bg-white overflow-hidden">
        {children}
      </main>
    </div>
  )
}

export default Layout
