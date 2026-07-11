from __future__ import annotations

import os
import glob
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

from .base import BaseAgent
from ..events import AgentResult, Event


class DesktopAgent(BaseAgent):
    event_types = ("desktop.open",)

    _apps = {
        "chrome": "chrome.exe",
        "edge": "msedge.exe",
        "firefox": "firefox.exe",
        "vs code": "Code.exe",
        "vscode": "Code.exe",
        "code": "Code.exe",
        "spotify": "Spotify.exe",
        "discord": "Discord.exe",
        "notepad": "notepad.exe",
        "paint": "mspaint.exe",
        "calculator": "calc.exe",
        "cmd": "cmd.exe",
        "powershell": "powershell.exe",
        "task manager": "taskmgr.exe",
        "settings": "ms-settings:",
        "control panel": "control.exe",
        "explorer": "explorer.exe",
    }

    # Common Windows install paths to search
    _search_paths = [
        r"C:\Program Files",
        r"C:\Program Files (x86)",
        os.path.expanduser(r"~\AppData\Local"),
        os.path.expanduser(r"~\AppData\Roaming"),
        r"C:\Windows\System32",
    ]

    # Specific app paths for common apps
    _app_paths = {
        "chrome.exe": [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            os.path.expanduser(r"~\AppData\Local\Google\Chrome\Application\chrome.exe"),
        ],
        "msedge.exe": [
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        ],
        "Code.exe": [
            r"C:\Program Files\Microsoft VS Code\Code.exe",
            r"C:\Program Files (x86)\Microsoft VS Code\Code.exe",
            os.path.expanduser(r"~\AppData\Local\Programs\Microsoft VS Code\Code.exe"),
        ],
        "Spotify.exe": [
            os.path.expanduser(r"~\AppData\Roaming\Spotify\Spotify.exe"),
            r"C:\Program Files\WindowsApps\SpotifyAB.SpotifyMusic_*\Spotify.exe",
        ],
        "Discord.exe": [
            os.path.expanduser(r"~\AppData\Local\Discord\app-*\Discord.exe"),
            os.path.expanduser(r"~\AppData\Roaming\Discord\Discord.exe"),
        ],
    }

    def __init__(self) -> None:
        super().__init__("desktop")
        self._home = Path.home()
        self._folders = {
            "downloads": self._home / "Downloads",
            "desktop": self._home / "Desktop",
            "documents": self._home / "Documents",
            "pictures": self._home / "Pictures",
            "music": self._home / "Music",
            "videos": self._home / "Videos",
        }
        self._app_cache: dict[str, str | None] = {}

    def _find_app(self, app_name: str) -> str | None:
        """Find application executable using Windows 'where' command or common paths."""
        if app_name in self._app_cache:
            return self._app_cache[app_name]

        # Check specific known paths first
        if app_name in self._app_paths:
            for path in self._app_paths[app_name]:
                if "*" in path:
                    # Glob pattern
                    import glob
                    matches = glob.glob(path)
                    if matches:
                        self._app_cache[app_name] = matches[0]
                        return matches[0]
                elif os.path.exists(path):
                    self._app_cache[app_name] = path
                    return path

        # Try Windows 'where' command first
        try:
            result = subprocess.run(
                ["where", app_name], capture_output=True, text=True, timeout=5
            )
            if result.returncode == 0 and result.stdout.strip():
                path = result.stdout.strip().split("\n")[0]
                self._app_cache[app_name] = path
                return path
        except Exception:
            pass

        # Try shutil.which
        path = shutil.which(app_name)
        if path:
            self._app_cache[app_name] = path
            return path

        # Search common paths
        for base_path in self._search_paths:
            for root, dirs, files in os.walk(base_path):
                if app_name.lower() in [f.lower() for f in files]:
                    full_path = os.path.join(root, app_name)
                    self._app_cache[app_name] = full_path
                    return full_path

        self._app_cache[app_name] = None
        return None

    async def handle(self, event: Event) -> AgentResult:
        target = str(event.payload.get("target", "")).strip().lower()
        if not target:
            return AgentResult(False, "Desktop target is empty.")

        # Check folders first
        folder = self._folders.get(target)
        if folder:
            self._open_path(folder)
            return AgentResult(
                True,
                f"Opening your {target} folder.",
                data={"target_type": "folder", "resolved_target": str(folder)},
            )

        # Check known apps
        app_key = target.replace(" ", "").replace("-", "")
        app_exe = self._apps.get(app_key) or self._apps.get(target)

        if not app_exe:
            # Try partial match
            for key, exe in self._apps.items():
                if key in target or target in key:
                    app_exe = exe
                    break

        if not app_exe:
            return AgentResult(
                False,
                f"I could not find {target} locally.",
                data={"trigger_self_learning": True},
            )

        # Handle special URIs (ms-settings:, etc.)
        if app_exe.endswith(":"):
            try:
                subprocess.Popen(["cmd", "/c", "start", "", app_exe], shell=False)
                return AgentResult(
                    True,
                    f"Opening {target}.",
                    data={"target_type": "system", "resolved_target": app_exe},
                )
            except Exception as e:
                return AgentResult(False, f"Failed to open {target}: {e}")

        # Find and launch executable
        full_path = self._find_app(app_exe)
        if full_path:
            try:
                subprocess.Popen([full_path], shell=False)
                return AgentResult(
                    True,
                    f"Launching {target}.",
                    data={"target_type": "application", "resolved_target": full_path},
                )
            except Exception as e:
                return AgentResult(False, f"Failed to launch {target}: {e}")

        # Fallback: try with shell
        try:
            subprocess.Popen([app_exe], shell=True)
            return AgentResult(
                True,
                f"Launching {target}.",
                data={"target_type": "application", "resolved_target": app_exe},
            )
        except Exception as e:
            return AgentResult(False, f"Could not launch {target}: {e}")

    def _open_path(self, path: Path) -> None:
        if sys.platform == "win32":
            os.startfile(path)
        elif sys.platform == "darwin":
            subprocess.Popen(["open", str(path)])
        else:
            subprocess.Popen(["xdg-open", str(path)])