import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell, Tray } from "electron";
import { autoUpdater } from "electron-updater";
import { spawn, ChildProcessWithoutNullStreams } from "child_process";
import fs from "fs";
import path from "path";

const BACKEND_PORT = Number(process.env.CICI_BACKEND_PORT || "8000");
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`;
const DEV_SERVER_URL = process.env.CICI_DEV_SERVER_URL || "http://127.0.0.1:3000";

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let backendProcess: ChildProcessWithoutNullStreams | null = null;
let isQuitting = false;
let restartAttempt = 0;
const MAX_RESTART_DELAY = 30000;
const HEALTH_CHECK_INTERVAL = 500;
const HEALTH_CHECK_TIMEOUT = 30000;

function getRuntimeRoot(): string {
  return app.isPackaged ? path.dirname(app.getPath("exe")) : process.cwd();
}

function getBackendCwd(): string {
  return app.isPackaged ? path.join(process.resourcesPath, "app.asar.unpacked") : process.cwd();
}

function getBundledBackendPath(): string {
  return path.join(process.resourcesPath, "backend", "cici-backend.exe");
}

function getLogPath(): string {
  const logDir = path.join(app.getPath("userData"), "logs");
  fs.mkdirSync(logDir, { recursive: true });
  return path.join(logDir, "backend.log");
}

function appendBackendLog(message: string): void {
  fs.appendFile(getLogPath(), message, () => undefined);
}

function createTrayIcon() {
  const pngBase64 =
    "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAG0lEQVR4AWP4z8Dwn4ECwESJ5lEDRgYAtB8CH2GzJ9QAAAAASUVORK5CYII=";
  return nativeImage.createFromDataURL(`data:image/png;base64,${pngBase64}`);
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: "#050816",
    show: false,
    title: "CICI OS",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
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

  if (app.isPackaged) {
    mainWindow.loadFile(path.join(app.getAppPath(), "dist", "index.html"));
  } else {
    mainWindow.loadURL(DEV_SERVER_URL);
  }
}

function createTray(): void {
  tray = new Tray(createTrayIcon());
  tray.setToolTip("CICI OS");

  const menu = Menu.buildFromTemplate([
    { label: "Open CICI", click: () => showMainWindow() },
    { label: "Pause Listening", click: () => mainWindow?.webContents.send("cici:listening", { enabled: false }) },
    { label: "Resume Listening", click: () => mainWindow?.webContents.send("cici:listening", { enabled: true }) },
    { type: "separator" },
    { label: "Restart AI Backend", click: () => restartBackend() },
    { label: "Open Logs", click: () => shell.openPath(path.dirname(getLogPath())) },
    { type: "separator" },
    {
      label: "Exit",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(menu);
  tray.on("double-click", () => showMainWindow());
}

function showMainWindow(): void {
  if (!mainWindow) createWindow();
  mainWindow?.show();
  mainWindow?.focus();
}

async function waitForBackendHealthy(timeoutMs: number = HEALTH_CHECK_TIMEOUT): Promise<boolean> {
  const startTime = Date.now();
  while (Date.now() - startTime < timeoutMs) {
    try {
      const response = await fetch(`${BACKEND_URL}/api/status`);
      if (response.ok) {
        const data = await response.json();
        if (data.status === "fully_operational" || data.status === "online") {
          appendBackendLog(`[${new Date().toISOString()}] Backend health check passed\n`);
          return true;
        }
      }
    } catch {
      // Ignore errors during health check
    }
    await new Promise((resolve) => setTimeout(resolve, HEALTH_CHECK_INTERVAL));
  }
  return false;
}

function getRestartDelay(): number {
  const delay = Math.min(1000 * Math.pow(2, restartAttempt), MAX_RESTART_DELAY);
  restartAttempt++;
  return delay;
}

function startBackend(): void {
  if (backendProcess && !backendProcess.killed) return;

  const bundledBackendPath = getBundledBackendPath();
  const hasBundledBackend = app.isPackaged && fs.existsSync(bundledBackendPath);
  const command = hasBundledBackend ? bundledBackendPath : process.env.CICI_PYTHON_PATH || "python";
  const args = hasBundledBackend
    ? ["--host", "127.0.0.1", "--port", String(BACKEND_PORT)]
    : ["-m", "uvicorn", "cici_os.main:app", "--host", "127.0.0.1", "--port", String(BACKEND_PORT)];

  appendBackendLog(`\n[${new Date().toISOString()}] Starting backend command=${command} cwd=${getBackendCwd()}\n`);
  backendProcess = spawn(command, args, {
    cwd: getBackendCwd(),
    env: { ...process.env, PYTHONUNBUFFERED: "1" },
    windowsHide: true,
  });

  backendProcess.stdout.on("data", (chunk) => appendBackendLog(chunk.toString()));
  backendProcess.stderr.on("data", (chunk) => appendBackendLog(chunk.toString()));
  backendProcess.on("exit", (code, signal) => {
    appendBackendLog(`[${new Date().toISOString()}] Backend exited code=${code} signal=${signal}\n`);
    backendProcess = null;
    if (!isQuitting) {
      const delay = getRestartDelay();
      appendBackendLog(`[${new Date().toISOString()}] Restarting backend in ${delay}ms (attempt ${restartAttempt})\n`);
      setTimeout(startBackend, delay);
    }
  });
}

function stopBackend(): void {
  if (!backendProcess) return;
  backendProcess.kill("SIGTERM");
  setTimeout(() => {
    if (backendProcess && !backendProcess.killed) {
      backendProcess.kill("SIGKILL");
    }
  }, 5000);
  backendProcess = null;
}

function restartBackend(): void {
  restartAttempt = 0;
  stopBackend();
  setTimeout(startBackend, 400);
}

async function getBackendStatus() {
  try {
    const response = await fetch(`${BACKEND_URL}/api/status`);
    return { online: response.ok, status: await response.json() };
  } catch (error: any) {
    return { online: false, error: error?.message || String(error) };
  }
}

function registerIpc(): void {
  ipcMain.handle("cici:get-backend-status", () => getBackendStatus());
  ipcMain.handle("cici:restart-backend", () => {
    restartBackend();
    return { ok: true };
  });
  ipcMain.handle("cici:set-login-startup", (_event, enabled: boolean) => {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      path: process.execPath,
    });
    return app.getLoginItemSettings();
  });
  ipcMain.handle("cici:get-login-startup", () => app.getLoginItemSettings());
}

function configureUpdates(): void {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = false;
  autoUpdater.on("error", (error) => appendBackendLog(`[updater] ${error.message}\n`));
  autoUpdater.on("update-available", () => {
    dialog.showMessageBox(mainWindow || undefined, {
      type: "info",
      title: "CICI OS Update",
      message: "A new CICI OS update is available.",
      detail: "Download will start automatically.",
    });
  });
  autoUpdater.checkForUpdates().catch(() => undefined);
}

app.whenReady().then(async () => {
  app.setAppUserModelId("com.cicitechnologies.cicios");
  registerIpc();
  startBackend();

  const healthy = await waitForBackendHealthy();
  if (!healthy) {
    appendBackendLog(`[${new Date().toISOString()}] WARNING: Backend health check timed out, continuing anyway\n`);
  }

  createWindow();
  createTray();
  configureUpdates();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
  showMainWindow();
});

app.on("before-quit", () => {
  isQuitting = true;
  stopBackend();
});