import os
import asyncio
from typing import Dict, Any, List

class AIEngine:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "")
        self.client = None
        if self.api_key:
            try:
                from google import genai
                self.client = genai.Client(api_key=self.api_key)
                print("🧠 [AIEngine] Gemini SDK client successfully initialized.")
            except ImportError:
                print("⚠️ [AIEngine] 'google-genai' package is not installed. AI will use simulated fallback.")

    async def generate_response(self, prompt: str, history: List[Dict[str, str]] = None) -> str:
        """
        Generates short, sweet, respectful response to keep latency low.
        """
        if self.client:
            try:
                # Format context for Gemini
                system_instruction = (
                    "You are CICI, a sweet, caring, cute, and highly respectful AI companion girl. "
                    "Crucial constraint: NEVER use the word 'Ji' (such as 'Sir Ji', 'Boss Ji', or 'Ji' on its own) to address the user. "
                    "Always address the user politely, using respectful honorifics like 'Sir' or 'Boss'. "
                    "Speak in beautiful, clear, natural, and polite Indian English. "
                    "CRITICAL: When asked about the weather (such as local weather or specific cities), you MUST ALWAYS state the specific temperature in degrees Celsius (from the real-time context provided), and do not judge it as simply 'right' or 'wrong' ('sahi' or 'galt'). Just state the temperature and clear condition politely. "
                    "Keep your response extremely short and sweet (under 20 words maximum, 1 to 2 sentences) "
                    "so that speech synthesis starts instantly with zero delay!"
                )
                
                # Async execution wrapper to prevent event-loop blocking
                loop = asyncio.get_event_loop()
                response = await loop.run_in_executor(
                    None,
                    lambda: self.client.models.generate_content(
                        model='gemini-2.5-flash',
                        contents=prompt,
                        config={"system_instruction": system_instruction}
                    )
                )
                return response.text or "Yes, Sir. I am listening."
            except Exception as e:
                print(f"⚠️ [AIEngine] Gemini API Call Error: {e}")
                return "I ran into a minor network issue, Boss, but I am still online."

        # Offline/Mock fallback response to ensure instant local response if no key is loaded
        prompt_clean = prompt.lower().strip()
        if "hello" in prompt_clean or "hi" in prompt_clean:
            return "Hello, Sir! How may I assist you today?"
        elif "who are you" in prompt_clean:
            return "I am CICI, your loyal JARVIS-class system companion, Sir."
        else:
            return f"As you wish, Sir. I have processed your request: '{prompt}'."
