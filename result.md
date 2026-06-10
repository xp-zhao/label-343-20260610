# 龙猫 (LongMao) 知识库 — 保存数据流全链路分析

## 一、应用架构概览

本应用是一个基于 **Electron + React + TypeScript** 的桌面知识库应用，采用经典的三进程架构：

| 进程 | 技术栈 | 职责 |
|------|--------|------|
| **Main 主进程** | Node.js (Electron) | 文件系统读写、窗口管理、IPC 调度 |
| **Preload 预加载脚本** | Electron contextBridge | 安全桥接，暴露受限 API 给渲染进程 |
| **Renderer 渲染进程** | React + Tiptap 编辑器 | UI 渲染、用户交互、编辑内容 |

数据存储位置：用户系统 `Documents/MyKnowledgeBase/` 目录，每个页面为一个 `.html` 文件。

---

## 二、保存流程图

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        Renderer 渲染进程 (Chromium)                      │
│                                                                         │
│  ① 用户在 Tiptap 编辑器中修改内容                                         │
│     │                                                                   │
│     ▼                                                                   │
│  ② Editor.onUpdate 触发                                                  │
│     │  调用 onChange(editor.getHTML())                                    │
│     │  → 得到 HTML 字符串                                                 │
│     ▼                                                                   │
│  ③ App.tsx: debouncedSave(newContent)                                    │
│     │  ├─ setContent(newContent)   ← 更新 React 状态                     │
│     │  └─ 设置 1 秒防抖定时器                                              │
│     ▼                                                                   │
│  ④ (1秒后无新输入) performSave(currentFile, content)                      │
│     │  或：用户点击「保存」按钮 → 直接调用 performSave                      │
│     │  ├─ setIsSaving(true)        ← 显示「保存中」状态                    │
│     │  └─ 调用 window.api.writeFile(filePath, fileContent)                │
│     ▼                                                                   │
└─────┬───────────────────────────────────────────────────────────────────┘
      │  IPC 通信: ipcRenderer.invoke('write-file', path, content)
      │  (异步请求-响应模式, 基于 Electron 的 IPC 机制)
      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Preload 预加载脚本 (隔离环境)                        │
│                                                                         │
│  ⑤ contextBridge 暴露的 api.writeFile 方法                               │
│     │  实际执行: ipcRenderer.invoke('write-file', path, content)          │
│     │  将渲染进程的调用转发为 IPC 消息                                       │
│     ▼                                                                   │
└─────┬───────────────────────────────────────────────────────────────────┘
      │  Electron IPC (内部序列化/反序列化, 跨进程通信)
      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       Main 主进程 (Node.js)                              │
│                                                                         │
│  ⑥ ipcMain.handle('write-file', handler) 接收 IPC 消息                   │
│     │                                                                   │
│     ▼                                                                   │
│  ⑦ 安全校验: validatePath(path)                                          │
│     │  ├─ 获取系统 Documents 目录路径                                     │
│     │  ├─ 拼接知识库根路径: Documents/MyKnowledgeBase                     │
│     │  ├─ 规范化路径 (统一斜杠方向)                                        │
│     │  └─ 检查目标路径是否以知识库根路径为前缀                               │
│     │     ├─ 否 → 抛出异常 "Access denied: Path is outside               │
│     │     │         the knowledge base directory."                        │
│     │     └─ 是 → 继续执行                                                │
│     ▼                                                                   │
│  ⑧ fs.writeFile(path, content, 'utf-8')                                  │
│     │  Node.js 文件系统 API, 将 HTML 内容以 UTF-8 编码写入磁盘             │
│     ▼                                                                   │
│  ⑨ 返回结果: true (成功) 或 抛出异常 (失败)                                │
│                                                                         │
└─────┬───────────────────────────────────────────────────────────────────┘
      │  操作系统文件系统
      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           磁盘 (文件系统)                                 │
│                                                                         │
│  ⑩ 文件写入完成                                                          │
│     路径: ~/Documents/MyKnowledgeBase/<页面名>.html                       │
│     编码: UTF-8                                                          │
│     格式: HTML 字符串                                                     │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘

      ═══════════════════════════════════════════
      结果沿原路返回: Main → IPC → Preload → Renderer
      ═══════════════════════════════════════════

┌─────────────────────────────────────────────────────────────────────────┐
│                     Renderer 渲染进程 (回调处理)                          │
│                                                                         │
│  ⑪ performSave 收到结果                                                  │
│     ├─ 成功 → setIsSaving(false)  ← 显示「已保存」状态                    │
│     └─ 失败 → console.error 输出错误日志                                  │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 三、逐步详解

### 第①步：用户编辑内容

用户在 Tiptap 富文本编辑器中进行编辑操作（输入文字、加粗、插入标题等）。

- 代码位置：[Editor.tsx](src/renderer/src/components/Editor.tsx)
- 编辑器基于 `@tiptap/react`，配置了 StarterKit、Placeholder、TaskList、TaskItem 等扩展

### 第②步：编辑器触发 onChange

当编辑器内容发生变化时，Tiptap 的 `onUpdate` 回调被触发：

```typescript
// Editor.tsx 第169-171行
onUpdate: ({ editor }) => {
  onChange(editor.getHTML())
}
```

`editor.getHTML()` 将编辑器文档模型序列化为 HTML 字符串，传递给父组件的 `onChange` 回调。

### 第③步：防抖保存 (debouncedSave)

`onChange` 实际指向 `App.tsx` 中的 `debouncedSave` 函数：

```typescript
// App.tsx 第162-176行
const debouncedSave = useCallback(
  (newContent: string) => {
    setContent(newContent)          // 立即更新 React 状态
    if (!currentFile) return        // 未打开文件则不保存

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)  // 清除上一次定时器
    }

    saveTimeoutRef.current = setTimeout(() => {
      performSave(currentFile, newContent)  // 1秒后执行保存
    }, 1000)
  },
  [currentFile]
)
```

**防抖机制**：用户连续输入时，每次按键都会重置 1 秒定时器，只有停止输入 1 秒后才真正触发保存，避免频繁写盘。

### 第④步：执行保存 (performSave)

有两种触发方式：
1. **自动保存**：防抖定时器到期后自动调用
2. **手动保存**：用户点击界面右上角的「保存」按钮直接调用

```typescript
// App.tsx 第148-160行
const performSave = async (filePath: string, fileContent: string) => {
  if (!filePath) return
  setIsSaving(true)                          // UI 显示「保存中」
  try {
    await window.api.writeFile(filePath, fileContent)  // 跨进程调用
    await new Promise((resolve) => setTimeout(resolve, 500))  // 500ms延迟防闪烁
  } catch (err) {
    console.error('Failed to save file:', err)
  } finally {
    setIsSaving(false)                       // UI 显示「已保存」
  }
}
```

### 第⑤步：Preload 桥接层

渲染进程无法直接访问 Node.js API，需要通过 Preload 脚本中转：

```typescript
// preload/index.ts 第8行
writeFile: (path: string, content: string) => ipcRenderer.invoke('write-file', path, content)
```

Preload 脚本通过 `contextBridge.exposeInMainWorld('api', api)` 将 `api` 对象安全地注入到渲染进程的 `window` 对象上。渲染进程只能调用被显式暴露的方法，无法直接访问 `ipcRenderer` 或任何 Node.js API。

### 第⑥步：主进程接收 IPC 消息

```typescript
// main/index.ts 第94-104行
ipcMain.handle('write-file', async (_event, path: string, content: string) => {
  console.log('[IPC] write-file:', path)
  try {
    validatePath(path)                        // 安全校验
    await fs.writeFile(path, content, 'utf-8') // 写入磁盘
    return true
  } catch (error) {
    console.error('Error writing file:', error)
    throw error
  }
})
```

### 第⑦步：路径安全校验 (validatePath)

这是整个保存链路中**唯一的安全校验点**：

```typescript
// main/index.ts 第57-65行
const validatePath = (p: string) => {
  const documentsPath = app.getPath('documents')
  const kbPath = join(documentsPath, 'MyKnowledgeBase')
  const normalizedP = p.replace(/[\\/]/g, '/')
  const normalizedKbPath = kbPath.replace(/[\\/]/g, '/')
  if (!normalizedP.startsWith(normalizedKbPath)) {
    throw new Error('Access denied: Path is outside the knowledge base directory.')
  }
}
```

**校验逻辑**：
- 获取系统「文档」目录路径（如 Windows 的 `C:\Users\xxx\Documents`）
- 拼接知识库根路径 `Documents/MyKnowledgeBase`
- 将目标路径和知识库路径都规范化（统一为正斜杠）
- 检查目标路径是否以知识库根路径为前缀
- 如果不是，则拒绝访问，防止**目录遍历攻击**

### 第⑧步：写入磁盘

```typescript
await fs.writeFile(path, content, 'utf-8')
```

使用 Node.js 的 `fs/promises.writeFile`，将 HTML 内容以 UTF-8 编码异步写入文件。文件路径由渲染进程在初始化时通过 `get-documents-path` IPC 获取并拼接而成。

### 第⑨-⑪步：结果返回与 UI 更新

- 写入成功：主进程返回 `true`，渲染进程将 `isSaving` 设为 `false`，界面显示「已保存」
- 写入失败：主进程抛出异常，渲染进程 `catch` 块输出错误日志，`finally` 块仍将 `isSaving` 设为 `false`

---

## 四、进程间通信方式

| 通信环节 | 机制 | 模式 | 说明 |
|---------|------|------|------|
| Renderer → Preload | `window.api` 调用 | 同步函数调用 | 通过 `contextBridge` 注入的全局对象 |
| Preload → Main | `ipcRenderer.invoke` | **异步请求-响应** | 返回 Promise，支持错误传播 |
| Main → Preload | `ipcMain.handle` 返回值 | 异步响应 | `return` 正常结果，`throw` 传播错误 |
| Preload → Renderer | Promise resolve/reject | 异步回调 | `await` 等待结果 |

**关键点**：`invoke/handle` 是 Electron 推荐的 IPC 模式，相比 `send/on` 模式：
- 支持返回值和错误传播
- 自动序列化/反序列化参数
- 更安全，不易出现消息错配

---

## 五、安全校验机制分析

### ✅ 已有的安全措施

| 措施 | 位置 | 说明 |
|------|------|------|
| **Context Isolation** | `BrowserWindow` 配置 | 渲染进程无法直接访问 Node.js API，只能通过 `contextBridge` 暴露的受限接口操作 |
| **路径白名单校验** | `validatePath()` | 防止目录遍历攻击，只允许写入 `Documents/MyKnowledgeBase/` 目录下 |
| **IPC 通道限制** | Preload 脚本 | 只暴露 7 个特定 API（readDir, readFile, writeFile, deleteFile, renameFile, createDir, getDocumentsPath），无法调用其他 IPC 通道 |
| **窗口安全** | `setWindowOpenHandler` | 阻止新窗口打开，外部链接通过系统浏览器打开 |

### ⚠️ 潜在安全风险

| 风险 | 说明 |
|------|------|
| **sandbox: false** | `webPreferences` 中 `sandbox` 设为 `false`，Preload 脚本拥有完整 Node.js 访问权限。如果渲染进程被 XSS 攻击，可能通过原型链污染等方式绕过 `contextBridge` 限制 |
| **无内容校验** | `write-file` 处理器直接将 `content` 写入磁盘，未对 HTML 内容做任何过滤或消毒（sanitization），可能存储恶意脚本 |
| **validatePath 路径规范化不完整** | 仅做了斜杠方向统一，未处理 `..` 路径穿越符号（如 `MyKnowledgeBase/../../etc/passwd`）。虽然 `join()` 会解析 `..`，但如果路径由前端直接构造传入，仍需注意 |
| **无文件大小限制** | 没有对写入内容的大小做限制，理论上可以写入超大文件导致磁盘空间耗尽 |
| **无并发控制** | 多次快速保存可能导致并发写入同一文件，虽然 `fs.writeFile` 是原子操作，但防抖期间的内容可能被覆盖 |

---

## 六、备选路径：浏览器模式 (mockApi)

当应用在普通浏览器中运行（非 Electron 环境）时，`main.tsx` 会调用 `setupMockApi()`：

- 代码位置：[mockApi.ts](src/renderer/src/utils/mockApi.ts)
- `window.api.writeFile` 将内容存入内存对象 `fs`，并持久化到 `localStorage`
- 键名：`longmao_mock_fs`
- **不涉及跨进程通信**，所有操作在同一进程内完成
- **无路径安全校验**，数据仅存储在浏览器本地存储中

---

## 七、完整数据流时序图

```
用户          Renderer进程              Preload脚本            Main进程              磁盘
 │               │                        │                     │                    │
 │  编辑内容      │                        │                     │                    │
 │──────────────>│                        │                     │                    │
 │               │  onUpdate → getHTML()  │                     │                    │
 │               │  debouncedSave(html)   │                     │                    │
 │               │  setContent(html)      │                     │                    │
 │               │  启动1秒防抖定时器       │                     │                    │
 │               │        ...             │                     │                    │
 │               │  (1秒后)               │                     │                    │
 │               │  performSave()         │                     │                    │
 │               │  setIsSaving(true)     │                     │                    │
 │               │                        │                     │                    │
 │               │  window.api.writeFile  │                     │                    │
 │               │───────────────────────>│                     │                    │
 │               │                        │  ipcRenderer.invoke │                    │
 │               │                        │────────────────────>│                    │
 │               │                        │                     │  validatePath()    │
 │               │                        │                     │  ├─ 检查路径前缀    │
 │               │                        │                     │  └─ 通过 ✓         │
 │               │                        │                     │                    │
 │               │                        │                     │  fs.writeFile()    │
 │               │                        │                     │───────────────────>│
 │               │                        │                     │                    │
 │               │                        │                     │  <── 写入完成 ─────│
 │               │                        │                     │                    │
 │               │                        │  <── return true ──│                    │
 │               │                        │                     │                    │
 │               │  <── Promise resolve ──│                     │                    │
 │               │  setIsSaving(false)    │                     │                    │
 │  看到「已保存」│                        │                     │                    │
 │<──────────────│                        │                     │                    │
```
