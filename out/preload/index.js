"use strict";
const electron = require("electron");
const preload = require("@electron-toolkit/preload");
const api = {
  readDir: (path) => electron.ipcRenderer.invoke("read-dir", path),
  readFile: (path) => electron.ipcRenderer.invoke("read-file", path),
  writeFile: (path, content) => electron.ipcRenderer.invoke("write-file", path, content),
  deleteFile: (path) => electron.ipcRenderer.invoke("delete-file", path),
  renameFile: (oldPath, newPath) => electron.ipcRenderer.invoke("rename-file", oldPath, newPath),
  createDir: (path) => electron.ipcRenderer.invoke("create-dir", path),
  getDocumentsPath: () => electron.ipcRenderer.invoke("get-documents-path")
};
if (process.contextIsolated) {
  try {
    console.log("[Preload] Exposing APIs via contextBridge");
    electron.contextBridge.exposeInMainWorld("electron", preload.electronAPI);
    electron.contextBridge.exposeInMainWorld("api", api);
  } catch (error) {
    console.error("[Preload] Failed to expose APIs:", error);
  }
} else {
  console.log("[Preload] Exposing APIs via window object");
  window.electron = preload.electronAPI;
  window.api = api;
}
