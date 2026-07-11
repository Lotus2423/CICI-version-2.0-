import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("ciciDesktop", {
  getBackendStatus: () => ipcRenderer.invoke("cici:get-backend-status"),
  restartBackend: () => ipcRenderer.invoke("cici:restart-backend"),
  setLoginStartup: (enabled: boolean) => ipcRenderer.invoke("cici:set-login-startup", enabled),
  getLoginStartup: () => ipcRenderer.invoke("cici:get-login-startup"),
  onListeningChange: (callback: (state: { enabled: boolean }) => void) => {
    const listener = (_event: unknown, state: { enabled: boolean }) => callback(state);
    ipcRenderer.on("cici:listening", listener);
    return () => ipcRenderer.removeListener("cici:listening", listener);
  },
});
