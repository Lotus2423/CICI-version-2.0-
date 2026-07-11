import os
import sys
import json
import re
import subprocess
import webbrowser
from pathlib import Path
from typing import Dict, Any, Tuple

class OpenAnythingEngine:
    def __init__(self, alias_path: str = "backend/alias.json"):
        self.alias_path = alias_path
        self.aliases = self._load_aliases()
        print("[OpenAnythingEngine] Initialized and ready to route commands.")

    def _load_aliases(self) -> Dict[str, str]:
        # Fallback default dictionary if file is missing
        default_dict = {
            "yt": "https://youtube.com",
            "youtube": "https://youtube.com",
            "google": "https://google.com",
            "gmail": "https://mail.google.com",
            "github": "https://github.com",
            "chatgpt": "https://chat.openai.com",
            "chrome": "chrome.exe",
            "edge": "msedge.exe",
            "firefox": "firefox.exe",
            "code": "Code.exe",
            "vs code": "Code.exe",
            "vscode": "Code.exe",
            "spotify": "Spotify.exe",
            "discord": "Discord.exe",
            "steam": "Steam.exe",
            "notepad": "notepad.exe",
            "paint": "mspaint.exe",
            "calculator": "calc.exe",
            "cmd": "cmd.exe",
            "powershell": "powershell.exe",
            "downloads": "%USERPROFILE%\\Downloads",
            "desktop": "%USERPROFILE%\\Desktop",
            "documents": "%USERPROFILE%\\Documents",
            "pictures": "%USERPROFILE%\\Pictures"
        }
        
        try:
            if os.path.exists(self.alias_path):
                with open(self.alias_path, "r", encoding="utf-8") as f:
                    return json.load(f)
        except Exception as e:
            print(f"⚠️ [OpenAnythingEngine] Error loading alias.json: {e}. Using hardcoded fallbacks.")
        return default_dict

    def parse_intent(self, user_input: str) -> Tuple[str, str]:
        """
        Extract intent and query using Regex matching.
        Returns (intent, query)
        """
        text = user_input.strip().lower()

        # 1. Smart Intent triggers first
        if "let's code" in text or "lets code" in text or "start coding" in text:
            return "OPEN_APPLICATION", "vscode"
        if "i want music" in text or "play some music" in text or "music please" in text:
            return "OPEN_APPLICATION", "spotify"

        # 2. Search commands: "search <query>", "google for <query>", "find <query>"
        search_match = re.match(r"^(?:search|google for|find|search for)\s+(.+)$", text)
        if search_match:
            return "SEARCH_QUERY", search_match.group(1).strip()

        # 3. Action commands: open, launch, start, run, go to, visit
        action_match = re.match(r"^(?:open|launch|start|run|go to|visit)\s+(.+)$", text)
        if action_match:
            query = action_match.group(1).strip()
            # Clean up potential leading/trailing quotes or filler words
            query = re.sub(r"^(?:the|my|our)\s+", "", query)
            return "OPEN_APPLICATION", query

        # 4. Fallback: Check if user input itself matches a known alias directly (e.g. "yt", "chrome")
        if text in self.aliases:
            return "OPEN_APPLICATION", text

        return "UNKNOWN", text

    def execute_target(self, intent: str, query: str) -> Dict[str, Any]:
        """
        Executes resolved command. Returns status dictionary.
        """
        result = {
            "success": False,
            "intent": intent,
            "query": query,
            "resolved_target": None,
            "target_type": None,
            "response_text": "",
            "trigger_self_learning": False
        }

        if intent == "SEARCH_QUERY":
            search_url = f"https://www.google.com/search?q={query.replace(' ', '+')}"
            try:
                webbrowser.open(search_url)
            except Exception:
                pass
            result["success"] = True
            result["resolved_target"] = search_url
            result["target_type"] = "google_search"
            result["response_text"] = f"Searching Google for: '{query}', Sir."
            return result

        if intent == "OPEN_APPLICATION":
            alias_key = query.lower().strip()
            resolved = self.aliases.get(alias_key)

            if not resolved:
                # Direct check if query itself looks like a website (e.g. "amazon.com", "go to flipkart")
                if "." in alias_key and not alias_key.endswith(".exe"):
                    resolved = f"https://{alias_key}" if not alias_key.startswith("http") else alias_key

            if resolved:
                result["resolved_target"] = resolved

                # Check if it is a website
                if resolved.startswith("http://") or resolved.startswith("https://") or resolved.endswith(".com") or resolved.endswith(".org") or resolved.endswith(".net") or "youtube" in resolved or "google" in resolved:
                    try:
                        webbrowser.open(resolved)
                    except Exception:
                        pass
                    result["success"] = True
                    result["target_type"] = "website"
                    result["response_text"] = f"Opening {alias_key} website for you now, Boss."
                    return result

                # Check if it is a folder path
                elif "%USERPROFILE%" in resolved or "\\" in resolved or "/" in resolved or resolved.startswith("drive:") or resolved.endswith("downloads") or resolved.endswith("desktop") or resolved.endswith("documents") or resolved.endswith("pictures"):
                    expanded_path = os.path.expandvars(resolved) if "%" in resolved else resolved
                    try:
                        if sys.platform == "win32":
                            os.startfile(expanded_path)
                        elif sys.platform == "darwin":
                            subprocess.Popen(["open", expanded_path])
                        else:
                            subprocess.Popen(["xdg-open", expanded_path])
                    except Exception as e:
                        print(f"⚠️ Open folder failed: {e}")
                    result["success"] = True
                    result["target_type"] = "folder"
                    result["response_text"] = f"Opening your {alias_key} folder right away, Sir."
                    return result

                # Check if it is an app execution
                else:
                    try:
                        if sys.platform == "win32":
                            subprocess.Popen([resolved], shell=True)
                        else:
                            # Linux/macOS equivalents or fallback simulation
                            fallback_cmds = {
                                "chrome.exe": "google-chrome",
                                "firefox.exe": "firefox",
                                "msedge.exe": "microsoft-edge",
                                "Code.exe": "code",
                                "calc.exe": "gnome-calculator",
                                "notepad.exe": "gedit",
                                "mspaint.exe": "gimp",
                                "cmd.exe": "xterm",
                                "powershell.exe": "bash"
                            }
                            linux_cmd = fallback_cmds.get(resolved, resolved)
                            subprocess.Popen([linux_cmd], shell=True)
                    except Exception as e:
                        print(f"⚠️ App execution simulation logging: {e}")
                    result["success"] = True
                    result["target_type"] = "application"
                    result["response_text"] = f"Launching {alias_key} application for you immediately, Boss."
                    return result

            # Truly unknown command: trigger Fallback Pipeline
            # "Search aliases -> Search installed apps -> Search browser history -> Ask AI -> Start Self Learning"
            result["trigger_self_learning"] = True
            result["response_text"] = f"Target '{query}' not found in systemic registries. Would you like to teach me this automation, Sir?"
            return result

        # Default fallback
        result["trigger_self_learning"] = True
        result["response_text"] = f"I am unable to understand how to open '{query}'. Would you like to teach me this automation, Sir?"
        return result
