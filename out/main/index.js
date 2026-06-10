"use strict";
const electron = require("electron");
const path = require("path");
const utils = require("@electron-toolkit/utils");
const fs = require("fs/promises");
function _interopNamespaceDefault(e) {
  const n = Object.create(null, { [Symbol.toStringTag]: { value: "Module" } });
  if (e) {
    for (const k in e) {
      if (k !== "default") {
        const d = Object.getOwnPropertyDescriptor(e, k);
        Object.defineProperty(n, k, d.get ? d : {
          enumerable: true,
          get: () => e[k]
        });
      }
    }
  }
  n.default = e;
  return Object.freeze(n);
}
const fs__namespace = /* @__PURE__ */ _interopNamespaceDefault(fs);
const icon = path.join(__dirname, "../../resources/icon.png");
function createWindow() {
  const mainWindow = new electron.BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...process.platform === "linux" ? { icon } : {},
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      sandbox: false
    }
  });
  mainWindow.on("ready-to-show", () => {
    mainWindow.show();
  });
  mainWindow.webContents.setWindowOpenHandler((details) => {
    electron.shell.openExternal(details.url);
    return { action: "deny" };
  });
  if (utils.is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }
}
electron.app.whenReady().then(() => {
  utils.electronApp.setAppUserModelId("com.electron");
  electron.app.on("browser-window-created", (_, window) => {
    utils.optimizer.watchWindowShortcuts(window);
  });
  electron.ipcMain.on("ping", () => console.log("pong"));
  const validatePath = (p) => {
    const documentsPath = electron.app.getPath("documents");
    const kbPath = path.join(documentsPath, "MyKnowledgeBase");
    const normalizedP = p.replace(/[\\/]/g, "/");
    const normalizedKbPath = kbPath.replace(/[\\/]/g, "/");
    if (!normalizedP.startsWith(normalizedKbPath)) {
      throw new Error("Access denied: Path is outside the knowledge base directory.");
    }
  };
  electron.ipcMain.handle("read-dir", async (_event, path$1) => {
    console.log("[IPC] read-dir:", path$1);
    try {
      validatePath(path$1);
      const entries = await fs__namespace.readdir(path$1, { withFileTypes: true });
      return entries.map((entry) => ({
        name: entry.name,
        isDirectory: entry.isDirectory(),
        path: path.join(path$1, entry.name)
      }));
    } catch (error) {
      console.error("Error reading directory:", error);
      throw error;
    }
  });
  electron.ipcMain.handle("read-file", async (_event, path2) => {
    console.log("[IPC] read-file:", path2);
    try {
      validatePath(path2);
      return await fs__namespace.readFile(path2, "utf-8");
    } catch (error) {
      console.error("Error reading file:", error);
      throw error;
    }
  });
  electron.ipcMain.handle("write-file", async (_event, path2, content) => {
    console.log("[IPC] write-file:", path2);
    try {
      validatePath(path2);
      await fs__namespace.writeFile(path2, content, "utf-8");
      return true;
    } catch (error) {
      console.error("Error writing file:", error);
      throw error;
    }
  });
  electron.ipcMain.handle("create-dir", async (_event, path2) => {
    console.log("[IPC] create-dir:", path2);
    try {
      validatePath(path2);
      await fs__namespace.mkdir(path2, { recursive: true });
      return true;
    } catch (error) {
      console.error("Error creating directory:", error);
      throw error;
    }
  });
  electron.ipcMain.handle("delete-file", async (_event, path2) => {
    console.log("[IPC] delete-file:", path2);
    try {
      validatePath(path2);
      await fs__namespace.unlink(path2);
      return true;
    } catch (error) {
      console.error("Error deleting file:", error);
      throw error;
    }
  });
  electron.ipcMain.handle("rename-file", async (_event, oldPath, newPath) => {
    console.log("[IPC] rename-file:", oldPath, "->", newPath);
    try {
      validatePath(oldPath);
      validatePath(newPath);
      await fs__namespace.rename(oldPath, newPath);
      return true;
    } catch (error) {
      console.error("Error renaming file:", error);
      throw error;
    }
  });
  electron.ipcMain.handle("get-documents-path", () => {
    return electron.app.getPath("documents");
  });
  createWindow();
  electron.app.on("activate", function() {
    if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});
