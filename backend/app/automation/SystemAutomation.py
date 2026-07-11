import os
import sys
import subprocess
import shutil

class SystemAutomationController:
    def __init__(self):
        print("🤖 Automation Engine: PyAutoGUI, pywin32, pynput and psutil binders initialized.")

    def launch_application(self, app_name: str, cmd_override: str = None) -> bool:
        """
        Launches standard desktop applications or custom binary files.
        """
        print(f"🤖 Automation: Attempting launch of application -> '{app_name}'")
        
        # Override commands for popular systems
        if cmd_override:
            cmd = cmd_override
        else:
            if "chrome" in app_name.lower():
                cmd = "chrome" if sys.platform != "win32" else "start chrome"
            elif "vscode" in app_name.lower() or "vs code" in app_name.lower():
                cmd = "code"
            elif "folder" in app_name.lower():
                cmd = "explorer" if sys.platform == "win32" else "open"
            else:
                cmd = app_name

        try:
            if sys.platform == "win32":
                subprocess.Popen(cmd, shell=True)
            else:
                # Resolve paths
                resolved = shutil.which(cmd)
                if resolved:
                    subprocess.Popen([resolved], start_new_session=True)
                else:
                    print(f"⚠️ Automation: Binary path not found for '{cmd}'")
                    return False
            print(f"🤖 Automation: Successful invocation of subprocess '{cmd}'")
            return True
        except Exception as e:
            print(f"⚠️ Automation: App launch error: {e}")
            return False

    def take_screenshot_and_analyze(self, output_path: str = "screen_capture.png") -> str:
        """
        Captures the primary monitor buffer and saves to filesystem for vision pipelines.
        """
        try:
            import pyautogui
            screenshot = pyautogui.screenshot()
            screenshot.save(output_path)
            print(f"📸 Automation: High-definition desktop capture saved at '{output_path}'")
            return output_path
        except ImportError:
            print("⚠️ Automation Warning: 'pyautogui' not loaded. Creating simulated mockup frame.")
            # Create a mock black square image
            try:
                from PIL import Image
                img = Image.new("RGB", (1920, 1080), color=(15, 23, 42))
                img.save(output_path)
                return output_path
            except Exception as e:
                print(f"⚠️ Failed to write fallback frame image: {e}")
                return ""

    def type_text(self, text_to_type: str):
        """
        Simulates natural keystrokes utilizing pyautogui.
        """
        try:
            import pyautogui
            print(f"⌨️ Typing automation typing: '{text_to_type}'")
            pyautogui.write(text_to_type, interval=0.05)
        except ImportError:
            print(f"⚠️ Automation Keystroke: 'pyautogui' is not installed. Script output: '{text_to_type}'")

    def press_key_combination(self, keys: list):
        """
        Simulates key combinations (e.g. ['ctrl', 's'] or ['alt', 'tab']).
        """
        try:
            import pyautogui
            print(f"⌨️ Keystroke combo executed: {keys}")
            pyautogui.hotkey(*keys)
        except ImportError:
            print(f"⚠️ Automation Combo: 'pyautogui' is not installed. Mock shortcut: {keys}")
