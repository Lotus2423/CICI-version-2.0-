from __future__ import annotations

import logging
from typing import Any

from .base import BaseAgent
from ..events import AgentResult, Event


class VisionAgent(BaseAgent):
    """Computer vision agent - camera, face detection, gestures, screen analysis."""

    event_types = (
        "vision.start",
        "vision.stop",
        "vision.capture",
        "vision.analyze",
        "vision.gesture",
        "vision.face",
        "vision.ocr",
        "vision.screen",
    )

    def __init__(self) -> None:
        super().__init__("vision")
        self._camera = None
        self._running = False
        self._face_detector = None
        self._hand_detector = None

    async def initialize(self) -> None:
        """Lazy-load vision dependencies."""
        try:
            import cv2

            # Try importing mediapipe solutions (older API)
            try:
                from mediapipe.python.solutions import face_mesh as mp_face_mesh
                from mediapipe.python.solutions import hands as mp_hands
                self._use_legacy_api = True
            except ImportError:
                # New mediapipe tasks API (0.10+)
                try:
                    from mediapipe.tasks.vision import FaceMesh as mp_face_mesh
                    from mediapipe.tasks.vision import HandLandmarker as mp_hands
                    self._use_legacy_api = False
                except ImportError:
                    raise ImportError("Mediapipe solutions not available")

            self._cv2 = cv2
            self._mp_face = mp_face_mesh
            self._mp_hands = mp_hands

            if self._use_legacy_api:
                self._face_detector = self._mp_face.FaceMesh(
                    max_num_faces=1, refine_landmarks=True, min_detection_confidence=0.5
                )
                self._hand_detector = self._mp_hands.Hands(
                    max_num_hands=2, min_detection_confidence=0.5, min_tracking_confidence=0.5
                )
            else:
                # New API requires model files
                self._face_detector = None
                self._hand_detector = None

            self._logger.info("Vision dependencies loaded (legacy=%s)", self._use_legacy_api)
        except ImportError as e:
            self._logger.warning("Vision dependencies not available: %s", e)
            self._cv2 = None

    async def handle(self, event: Event) -> AgentResult:
        if self._cv2 is None:
            return AgentResult(False, "Vision not available. Install opencv-python and mediapipe.")

        action = event.type.replace("vision.", "")

        if action == "start":
            return await self._start_camera(event)
        elif action == "stop":
            return await self._stop_camera()
        elif action == "capture":
            return await self._capture_frame()
        elif action == "analyze":
            return await self._analyze_frame(event)
        elif action == "gesture":
            return await self._detect_gesture(event)
        elif action == "face":
            return await self._detect_face(event)
        elif action == "ocr":
            return await self._ocr(event)
        elif action == "screen":
            return await self._analyze_screen(event)

        return AgentResult(False, f"Unknown vision action: {action}")

    async def _start_camera(self, event: Event) -> AgentResult:
        if self._running:
            return AgentResult(True, "Camera already running")

        device_id = int(event.payload.get("device", 0))
        self._camera = self._cv2.VideoCapture(device_id)
        if not self._camera.isOpened():
            return AgentResult(False, f"Cannot open camera device {device_id}")

        self._running = True
        self._logger.info("Camera started on device %d", device_id)
        return AgentResult(True, "Camera started", data={"device": device_id})

    async def _stop_camera(self) -> AgentResult:
        if self._camera:
            self._camera.release()
            self._camera = None
        self._running = False
        return AgentResult(True, "Camera stopped")

    async def _capture_frame(self) -> AgentResult:
        if not self._running or not self._camera:
            return AgentResult(False, "Camera not running")

        ret, frame = self._camera.read()
        if not ret:
            return AgentResult(False, "Failed to capture frame")

        # Encode as JPEG
        _, buffer = self._cv2.imencode(".jpg", frame)
        import base64
        frame_b64 = base64.b64encode(buffer).decode()

        return AgentResult(
            True,
            "Frame captured",
            data={"frame": frame_b64, "width": frame.shape[1], "height": frame.shape[0]},
        )

    async def _analyze_frame(self, event: Event) -> AgentResult:
        # Get frame from payload or capture
        frame_data = event.payload.get("frame")
        if frame_data:
            import base64
            import numpy as np
            nparr = np.frombuffer(base64.b64decode(frame_data), np.uint8)
            frame = self._cv2.imdecode(nparr, self._cv2.IMREAD_COLOR)
        else:
            result = await self._capture_frame()
            if not result.success:
                return result
            import base64
            import numpy as np
            nparr = np.frombuffer(base64.b64decode(result.data["frame"]), np.uint8)
            frame = self._cv2.imdecode(nparr, self._cv2.IMREAD_COLOR)

        # Run detections
        rgb = self._cv2.cvtColor(frame, self._cv2.COLOR_BGR2RGB)

        # Face detection
        face_results = self._face_detector.process(rgb) if self._face_detector else None
        faces = len(face_results.multi_face_landmarks) if face_results and face_results.multi_face_landmarks else 0

        # Hand detection
        hand_results = self._hand_detector.process(rgb) if self._hand_detector else None
        hands = len(hand_results.multi_hand_landmarks) if hand_results and hand_results.multi_hand_landmarks else 0

        # Simple gesture detection (wave = hand moving side to side)
        gesture = "none"
        if hands > 0:
            gesture = "wave"  # Simplified

        return AgentResult(
            True,
            f"Analysis: {faces} face(s), {hands} hand(s), gesture: {gesture}",
            data={
                "faces_detected": faces,
                "hands_detected": hands,
                "gesture": gesture,
                "primary_user": "User" if faces > 0 else "Unknown",
            },
        )

    async def _detect_gesture(self, event: Event) -> AgentResult:
        return await self._analyze_frame(event)

    async def _detect_face(self, event: Event) -> AgentResult:
        return await self._analyze_frame(event)

    async def _ocr(self, event: Event) -> AgentResult:
        # Placeholder for OCR (Tesseract)
        return AgentResult(True, "OCR not yet implemented. Install pytesseract.", data={"text": ""})

    async def _analyze_screen(self, event: Event) -> AgentResult:
        # Screen capture and analysis
        try:
            import mss
            with mss.mss() as sct:
                monitor = sct.monitors[1]  # Primary monitor
                screenshot = sct.grab(monitor)
                import numpy as np
                frame = np.array(screenshot)
                frame = self._cv2.cvtColor(frame, self._cv2.COLOR_BGRA2BGR)

                _, buffer = self._cv2.imencode(".jpg", frame)
                import base64
                frame_b64 = base64.b64encode(buffer).decode()

                return AgentResult(
                    True,
                    "Screen captured",
                    data={"frame": frame_b64, "width": monitor["width"], "height": monitor["height"]},
                )
        except ImportError:
            return AgentResult(False, "Screen capture requires 'mss' package")