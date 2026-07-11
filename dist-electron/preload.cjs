// electron/preload.ts
var import_electron = require("electron");
import_electron.contextBridge.exposeInMainWorld("ciciDesktop", {
  getBackendStatus: () => import_electron.ipcRenderer.invoke("cici:get-backend-status"),
  restartBackend: () => import_electron.ipcRenderer.invoke("cici:restart-backend"),
  setLoginStartup: (enabled) => import_electron.ipcRenderer.invoke("cici:set-login-startup", enabled),
  getLoginStartup: () => import_electron.ipcRenderer.invoke("cici:get-login-startup"),
  onListeningChange: (callback) => {
    const listener = (_event, state) => callback(state);
    import_electron.ipcRenderer.on("cici:listening", listener);
    return () => import_electron.ipcRenderer.removeListener("cici:listening", listener);
  }
});
//# sourceMappingURL=preload.cjs.map
