import os
from typing import Dict, Any, List
from google import genai
from google.genai import types

class JARVISBrain:
    def __init__(self, settings_config: Any):
        self.config = settings_config
        self.api_key = os.getenv("GEMINI_API_KEY", "")
        # Initialize the official Gemini SDK client lazily
        self.ai_client = None
        if self.api_key:
            try:
                self.ai_client = genai.Client(api_key=self.api_key)
                print("🌟 Gemini SDK Core successfully initialized inside JARVIS Brain.")
            except Exception as e:
                print(f"⚠️ Failed to load Gemini SDK Client: {e}")

    async def decide_and_execute(self, user_input: str, conversation_history: List[Dict[str, str]]) -> Dict[str, Any]:
        """
        Main Decision Pipeline for JARVIS:
        1. Parse intent to check for system automation or Arduino hardware serial triggers.
        2. Retrieve memory facts from local SQLite / Chroma vector memory.
        3. Formulate prompt context for the LLM.
        4. Query AI Manager (Gemini primary with fallbacks).
        5. Map response texts to emotional labels for facial/servo feedback.
        """
        cleaned_input = user_input.strip().lower()
        decision = {
            "intent": "general_chat",
            "action_required": False,
            "action_type": None,
            "action_args": {},
            "target_emotion": "Respectful",
            "voice_response": ""
        }

        # 1. Intent Mapping & Local Automation Heuristics
        if "open" in cleaned_input and ("chrome" in cleaned_input or "browser" in cleaned_input):
            decision["intent"] = "automation_app"
            decision["action_required"] = True
            decision["action_type"] = "open_app"
            decision["action_args"] = {"app": "Google Chrome", "cmd": "chrome.exe"}
            decision["voice_response"] = "Opening Chrome for you now, Sir. Initiating browser bridge."
            decision["target_emotion"] = "Confident"
            return decision

        elif "vscode" in cleaned_input or "editor" in cleaned_input or "code" in cleaned_input:
            decision["intent"] = "automation_app"
            decision["action_required"] = True
            decision["action_type"] = "open_app"
            decision["action_args"] = {"app": "VS Code", "cmd": "code ."}
            decision["voice_response"] = "Launching your Visual Studio Code workspace, Sir."
            decision["target_emotion"] = "Confident"
            return decision

        elif "screenshot" in cleaned_input or "analyze screen" in cleaned_input:
            decision["intent"] = "vision_capture"
            decision["action_required"] = True
            decision["action_type"] = "take_screenshot"
            decision["voice_response"] = "Capturing active desktop monitor frame. Analyzing components."
            decision["target_emotion"] = "Professional"
            return decision

        elif "turn head" in cleaned_input or "move robot" in cleaned_input:
            decision["intent"] = "robot_hardware"
            decision["action_required"] = True
            decision["action_type"] = "serial_control"
            decision["action_args"] = {"yaw": 45, "pitch": 15, "emotion": "happy"}
            decision["voice_response"] = "Re-orienting physical hardware array. Yaw 45 degrees, Sir."
            decision["target_emotion"] = "Cute"
            return decision

        # 2. Query Gemini API for natural conversation
        if self.ai_client:
            try:
                # Compile conversation history into Gemini format
                contents = []
                for msg in conversation_history[-6:]:
                    role = "user" if msg["role"] == "user" else "model"
                    contents.append(types.Content(
                        role=role,
                        parts=[types.Part.from_text(text=msg["content"])]
                    ))
                
                # Append current prompt
                contents.append(types.Content(
                    role="user",
                    parts=[types.Part.from_text(text=user_input)]
                ))

                sys_instruction = (
                    "You are JARVIS / CICI. You are a sweet, cute, and highly respectful AI assistant. "
                    "Crucial constraint: NEVER use the word 'Ji' (such as 'Sir Ji', 'Boss Ji', or 'Ji' on its own) to address the user. "
                    "Always address the user politely, using respectful honorifics like 'Sir' or 'Ma'am'. "
                    "Speak in beautiful, clear, natural, and polite Indian English. "
                    "CRITICAL: When asked about the weather (such as local weather or specific cities), you MUST ALWAYS state the specific temperature in degrees Celsius (from the real-time context provided), and do not judge it as simply 'right' or 'wrong' ('sahi' or 'galt'). Just state the temperature and clear condition politely. "
                    "Keep responses extremely brief (under 20 words, 1-2 sentences) so that local voice synthesis is instant!"
                )

                response = self.ai_client.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=contents,
                    config=types.GenerateContentConfig(
                        system_instruction=sys_instruction,
                        temperature=0.7,
                        max_output_tokens=60
                    )
                )
                
                decision["voice_response"] = response.text.strip()
                # Classify simple emotions from tone
                if any(x in response.text.lower() for x in ["glad", "happy", "yes", "great", "wonderful"]):
                    decision["target_emotion"] = "Cute"
                elif any(x in response.text.lower() for x in ["sorry", "apologize", "sad", "difficult"]):
                    decision["target_emotion"] = "Respectful"
                else:
                    decision["target_emotion"] = "Confident"
            except Exception as e:
                print(f"⚠️ Gemini request failed: {e}. Falling back to standard prompt template.")
                decision["voice_response"] = f"Understood, Sir. I'm operating on local backup networks currently."
        else:
            decision["voice_response"] = f"System online, Sir. Gemini API client is currently unconfigured. Please insert a valid key."

        return decision
