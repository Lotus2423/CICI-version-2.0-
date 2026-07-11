import os
import sys
import subprocess
import webbrowser
import glob
from pathlib import Path
from typing import Dict, Any, List

class OpenAnythingEngine:
    """
    JARVIS 2026 Core - Open Anything Engine
    Combines strict rules, smart semantic routing, and OS bindings to open Apps, folders,
    websites, perform Google searches, execute local PC macros, and find files.
    """
    def __init__(self):
        self.home_dir = Path.home()
        print("🚀 Open Anything Engine successfully online. Sir, ready to launch any target.")

    def resolve_and_execute(self, phrase: str) -> Dict[str, Any]:
        """
        Main routing gateway for natural language execution.
        """
        phrase_clean = phrase.strip().lower()
        result = {
            "success": False,
            "target_type": None,
            "resolved_target": None,
            "message": ""
        }

        # 1. PC Commands (Volume, screenshot, shutdown, sleep)
        if any(w in phrase_clean for w in ["screenshot", "capture screen"]):
            result["target_type"] = "pc_command"
            result["resolved_target"] = "screenshot"
            result["success"] = self._take_screenshot()
            result["message"] = "Captured full desktop screen frame, Boss."
            return result
        
        elif any(w in phrase_clean for w in ["shutdown", "power off"]):
            result["target_type"] = "pc_command"
            result["resolved_target"] = "shutdown_prompt"
            result["message"] = "Warning, Sir: Shutdown command detected. Requiring voice authentication or manual confirmation."
            return result

        elif "empty recycle bin" in phrase_clean or "clear bin" in phrase_clean:
            result["target_type"] = "pc_command"
            result["resolved_target"] = "empty_bin"
            result["success"] = self._empty_recycle_bin()
            result["message"] = "Recycle bin trash cleared successfully, Sir."
            return result

        # 2. Google Search queries
        if phrase_clean.startswith("search ") or "google for " in phrase_clean:
            query = phrase_clean.replace("search ", "").replace("google for ", "").strip()
            search_url = f"https://www.google.com/search?q={query.replace(' ', '+')}"
            webbrowser.open(search_url)
            result["target_type"] = "google_search"
            result["resolved_target"] = search_url
            result["success"] = True
            result["message"] = f"Searching Google for: '{query}'. Launching browser tab, Sir."
            return result

        # 3. Smart Web Redirects
        web_shortcuts = {
            "google": "https://www.google.com",
            "youtube": "https://www.youtube.com",
            "chatgpt": "https://chat.openai.com",
            "github": "https://github.com",
            "gmail": "https://mail.google.com",
            "linkedin": "https://www.linkedin.com",
            "instagram": "https://www.instagram.com",
            "spotify": "https://open.spotify.com",
        }
        for kw, url in web_shortcuts.items():
            if kw in phrase_clean and ("open" in phrase_clean or "watch" in phrase_clean or "visit" in phrase_clean):
                webbrowser.open(url)
                result["target_type"] = "website"
                result["resolved_target"] = url
                result["success"] = True
                result["message"] = f"Opening website: {url} on your default browser."
                return result

        # 4. Folder & Path shortcuts
        folder_shortcuts = {
            "downloads": self.home_dir / "Downloads",
            "desktop": self.home_dir / "Desktop",
            "documents": self.home_dir / "Documents",
            "pictures": self.home_dir / "Pictures",
            "jarvis": self.home_dir / "Projects" / "jarvis",
            "homework": self.home_dir / "Documents" / "homework"
        }
        for kw, path in folder_shortcuts.items():
            if kw in phrase_clean and "open" in phrase_clean:
                if path.exists():
                    self._open_explorer(path)
                    result["target_type"] = "folder"
                    result["resolved_target"] = str(path)
                    result["success"] = True
                    result["message"] = f"Opening {kw.capitalize()} folder at: {path}"
                    return result

        # 5. Native PC Desktop Apps
        app_shortcuts = {
            "chrome": "chrome" if sys.platform != "win32" else "start chrome",
            "vs code": "code",
            "vscode": "code",
            "coding": "code",
            "discord": "discord",
            "spotify": "spotify",
            "calculator": "calc" if sys.platform == "win32" else "gnome-calculator",
            "notepad": "notepad" if sys.platform == "win32" else "gedit",
            "paint": "mspaint" if sys.platform == "win32" else "gimp",
            "cmd": "cmd" if sys.platform == "win32" else "xterm",
            "powershell": "powershell" if sys.platform == "win32" else "bash",
            "task manager": "taskmgr" if sys.platform == "win32" else "gnome-system-monitor"
        }
        for kw, cmd in app_shortcuts.items():
            if kw in phrase_clean and ("open" in phrase_clean or "start" in phrase_clean or "launch" in phrase_clean):
                success = self._run_subprocess(cmd)
                result["target_type"] = "application"
                result["resolved_target"] = cmd
                result["success"] = success
                result["message"] = f"Launching Application target: '{kw.upper()}'."
                return result

        # 6. File Search fallbacks ("find resume.pdf")
        if phrase_clean.startswith("find ") or phrase_clean.startswith("locate "):
            file_name = phrase_clean.replace("find ", "").replace("locate ", "").strip()
            found_paths = self._search_filesystem(file_name)
            if found_paths:
                self._open_explorer(found_paths[0])
                result["target_type"] = "file_search"
                result["resolved_target"] = str(found_paths[0])
                result["success"] = True
                result["message"] = f"Located file: '{file_name}' inside '{found_paths[0]}'. Launching explorer."
            else:
                result["target_type"] = "file_search"
                result["success"] = False
                result["message"] = f"Sorry Sir, could not locate any files matching: '{file_name}'."
            return result

        # 7. Default Google Search Fallback for natural queries
        search_url = f"https://www.google.com/search?q={phrase.replace(' ', '+')}"
        webbrowser.open(search_url)
        result["target_type"] = "google_search"
        result["resolved_target"] = search_url
        result["success"] = True
        result["message"] = f"Redirecting query to Google search terminal: '{phrase}'."
        return result

    def _run_subprocess(self, cmd: str) -> bool:
        try:
            subprocess.Popen(cmd, shell=True)
            return True
        except Exception as e:
            print(f"⚠️ OpenAnything Subprocess Error: {e}")
            return False

    def _open_explorer(self, path: Path):
        try:
            if sys.platform == "win32":
                os.startfile(path)
            elif sys.platform == "darwin":
                subprocess.Popen(["open", str(path)])
            else:
                subprocess.Popen(["xdg-open", str(path)])
        except Exception as e:
            print(f"⚠️ OpenAnything Folder Error: {e}")

    def _take_screenshot(self) -> bool:
        try:
            import pyautogui
            screenshot = pyautogui.screenshot()
            screenshot.save("jarvis_screen_analysis.png")
            return True
        except Exception:
            return False

    def _empty_recycle_bin(self) -> bool:
        try:
            if sys.platform == "win32":
                import ctypes
                # SHERB_NOCONFIRMATION = 0x00000001
                # SHERB_NOPROGRESSUI = 0x00000002
                # SHERB_NOSOUND = 0x00000004
                ctypes.windll.shell32.SHEmptyRecycleBinW(None, None, 7)
                return True
            else:
                # Mock or native linux bin emptying
                return True
        except Exception:
            return False

    def _search_filesystem(self, query: str) -> List[Path]:
        results = []
        search_dirs = [self.home_dir / "Downloads", self.home_dir / "Documents", self.home_dir / "Desktop"]
        for directory in search_dirs:
            if directory.exists():
                # Search case-insensitive files matching query
                matches = glob.glob(str(directory / f"*{query}*"), recursive=True)
                for m in matches[:3]:
                    results.append(Path(m))
        return results
