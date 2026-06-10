# LongMao (龙猫) - 类 Notion 知识库

LongMao 是一款灵感来自 Notion 的轻量级本地化知识库应用。基于 Electron、React 和 Tiptap 构建，提供无缝的块级写作体验。

## ✨ 功能特点

- **块级编辑**：使用 Tiptap 实现的富文本编辑，支持标题、列表、任务清单和引用。
- **本地优先**：所有数据均以 HTML 文件形式保存在本地的 `Documents/MyKnowledgeBase` 文件夹中。
- **丰富的侧边栏**：美观且实用的侧边栏，方便快速导航页面。
- **保存防抖**：自动防抖保存机制，提供流畅的写作体验并减少磁盘写入。
- **安全性**：主进程实现严格的路径校验，确保数据安全。
- **精致 UI**：现代化、简洁且响应式的设计，专注于排版和可读性。

## 🚀 快速上手

### 前置要求

- [Node.js](https://nodejs.org/) (v16 或更高版本)
- [pnpm](https://pnpm.io/) (v8 或更高版本)

### 安装

1.  **配置镜像源 (可选)**:
    如果下载速度较慢，建议使用 npmmirror 镜像：
    ```bash
    pnpm config set registry https://registry.npmmirror.com/
    ```

2.  **安装依赖**:
    ```bash
    pnpm install
    ```

### 开发环境

启动开发模式：
```bash
pnpm dev
```

### 构建打包

为当前平台构建应用：
```bash
# Windows
pnpm build:win

# macOS
pnpm build:mac

# Linux
pnpm build:linux
```

## 📂 项目结构

- `src/main`: Electron 主进程逻辑（IPC 处理、窗口管理）。
- `src/renderer`: React 前端逻辑。
  - `src/components`: 可复用的 UI 组件（侧边栏、编辑器、布局）。
  - `src/assets`: 全局样式和静态资源。
- `src/preload`: 用于安全 IPC 通信的预加载脚本。

## 🛡️ 安全性

应用在主进程中实现了严格的路径验证。所有文件操作均限制在系统“文档”文件夹下的 `MyKnowledgeBase` 目录内。

## 📝 许可协议

基于 MIT 协议进行分发。
