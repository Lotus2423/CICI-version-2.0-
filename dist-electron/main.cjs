var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// electron/main.ts
var import_electron = require("electron");
var import_electron_updater = require("electron-updater");
var import_child_process = require("child_process");
var import_fs = __toESM(require("fs"), 1);
var import_path = __toESM(require("path"), 1);
var BACKEND_PORT = Number(process.env.CICI_BACKEND_PORT || "8000");
var BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`;
var DEV_SERVER_URL = process.env.CICI_DEV_SERVER_URL || "http://127.0.0.1:3000";
var mainWindow = null;
var tray = null;
var backendProcess = null;
var isQuitting = false;
function getBackendCwd() {
  return import_electron.app.isPackaged ? import_path.default.join(process.resourcesPath, "app.asar.unpacked") : process.cwd();
}
function getBundledBackendPath() {
  return import_path.default.join(process.resourcesPath, "backend", "cici-backend.exe");
}
function getLogPath() {
  const logDir = import_path.default.join(import_electron.app.getPath("userData"), "logs");
  import_fs.default.mkdirSync(logDir, { recursive: true });
  return import_path.default.join(logDir, "backend.log");
}
function appendBackendLog(message) {
  import_fs.default.appendFile(getLogPath(), message, () => void 0);
}
function createTrayIcon() {
  const pngBase64 = "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAG0lEQVR4AWP4z8Dwn4ECwESJ5lEDRgYAtB8CH2GzJ9QAAAAASUVORK5CYII=";
  return import_electron.nativeImage.createFromDataURL(`data:image/png;base64,${pngBase64}`);
}
function createWindow() {
  mainWindow = new import_electron.BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: "#050816",
    show: false,
    title: "CICI OS",
    webPreferences: {
      preload: import_path.default.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });
  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });
  if (import_electron.app.isPackaged) {
    mainWindow.loadFile(import_path.default.join(import_electron.app.getAppPath(), "dist", "index.html"));
  } else {
    mainWindow.loadURL(DEV_SERVER_URL);
  }
}
function createTray() {
  tray = new import_electron.Tray(createTrayIcon());
  tray.setToolTip("CICI OS");
  const menu = import_electron.Menu.buildFromTemplate([
    { label: "Open CICI", click: () => showMainWindow() },
    { label: "Pause Listening", click: () => mainWindow?.webContents.send("cici:listening", { enabled: false }) },
    { label: "Resume Listening", click: () => mainWindow?.webContents.send("cici:listening", { enabled: true }) },
    { type: "separator" },
    { label: "Restart AI Backend", click: () => restartBackend() },
    { label: "Open Logs", click: () => import_electron.shell.openPath(import_path.default.dirname(getLogPath())) },
    { type: "separator" },
    {
      label: "Exit",
      click: () => {
        isQuitting = true;
        import_electron.app.quit();
      }
    }
  ]);
  tray.setContextMenu(menu);
  tray.on("double-click", () => showMainWindow());
}
function showMainWindow() {
  if (!mainWindow) createWindow();
  mainWindow?.show();
  mainWindow?.focus();
}
function startBackend() {
  if (backendProcess && !backendProcess.killed) return;
  const bundledBackendPath = getBundledBackendPath();
  const hasBundledBackend = import_electron.app.isPackaged && import_fs.default.existsSync(bundledBackendPath);
  const command = hasBundledBackend ? bundledBackendPath : process.env.CICI_PYTHON_PATH || "python";
  const args = hasBundledBackend ? ["--host", "127.0.0.1", "--port", String(BACKEND_PORT)] : ["-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", String(BACKEND_PORT)];
  appendBackendLog(`
[${(/* @__PURE__ */ new Date()).toISOString()}] Starting backend command=${command} cwd=${getBackendCwd()}
`);
  backendProcess = (0, import_child_process.spawn)(command, args, {
    cwd: getBackendCwd(),
    env: { ...process.env, PYTHONUNBUFFERED: "1" },
    windowsHide: true
  });
  backendProcess.stdout.on("data", (chunk) => appendBackendLog(chunk.toString()));
  backendProcess.stderr.on("data", (chunk) => appendBackendLog(chunk.toString()));
  backendProcess.on("exit", (code, signal) => {
    appendBackendLog(`[${(/* @__PURE__ */ new Date()).toISOString()}] Backend exited code=${code} signal=${signal}
`);
    backendProcess = null;
    if (!isQuitting) setTimeout(startBackend, 1500);
  });
}
function stopBackend() {
  if (!backendProcess) return;
  backendProcess.kill();
  backendProcess = null;
}
function restartBackend() {
  stopBackend();
  setTimeout(startBackend, 400);
}
async function getBackendStatus() {
  try {
    const response = await fetch(`${BACKEND_URL}/api/status`);
    return { online: response.ok, status: await response.json() };
  } catch (error) {
    return { online: false, error: error?.message || String(error) };
  }
}
function registerIpc() {
  import_electron.ipcMain.handle("cici:get-backend-status", () => getBackendStatus());
  import_electron.ipcMain.handle("cici:restart-backend", () => {
    restartBackend();
    return { ok: true };
  });
  import_electron.ipcMain.handle("cici:set-login-startup", (_event, enabled) => {
    import_electron.app.setLoginItemSettings({
      openAtLogin: enabled,
      path: process.execPath
    });
    return import_electron.app.getLoginItemSettings();
  });
  import_electron.ipcMain.handle("cici:get-login-startup", () => import_electron.app.getLoginItemSettings());
}
function configureUpdates() {
  if (!import_electron.app.isPackaged) return;
  import_electron_updater.autoUpdater.autoDownload = false;
  import_electron_updater.autoUpdater.on("error", (error) => appendBackendLog(`[updater] ${error.message}
`));
  import_electron_updater.autoUpdater.on("update-available", () => {
    import_electron.dialog.showMessageBox(mainWindow || void 0, {
      type: "info",
      title: "CICI OS Update",
      message: "A new CICI OS update is available.",
      detail: "Download support is configured. Publish provider setup is the next deployment step."
    });
  });
  import_electron_updater.autoUpdater.checkForUpdates().catch(() => void 0);
}
import_electron.app.whenReady().then(() => {
  import_electron.app.setAppUserModelId("com.cicitechnologies.cicios");
  registerIpc();
  startBackend();
  createWindow();
  createTray();
  configureUpdates();
});
import_electron.app.on("activate", () => {
  if (import_electron.BrowserWindow.getAllWindows().length === 0) createWindow();
  showMainWindow();
});
import_electron.app.on("before-quit", () => {
  isQuitting = true;
  stopBackend();
});
//# sourceMappingURL=main.cjs.map
