import json
import time

class ArduinoSerialController:
    def __init__(self, port: str = "COM3", baud_rate: int = 115200):
        self.port = port
        self.baud_rate = baud_rate
        self.serial_conn = None
        self.connected = False
        print(f"🦾 Robot Head Control: Initializing serial transceiver on port '{port}' with baud rate {baud_rate}...")

    def connect(self) -> bool:
        """
        Attempts serial link establishment with the Arduino or ESP32 board.
        """
        if self.connected:
            return True
        try:
            import serial
            self.serial_conn = serial.Serial(self.port, self.baud_rate, timeout=1)
            # Give board time to reset upon connection
            time.sleep(2)
            self.connected = True
            print(f"🦾 Robot Head Control: Connection established on '{self.port}'. Link is active.")
            return True
        except ImportError:
            print("⚠️ Robot Warning: 'pyserial' package is not installed. Robot Serial runs on simulated port driver.")
            return False
        except Exception as e:
            print(f"⚠️ Robot Warning: Failed to connect to port {self.port} ({e}). Running on simulation link.")
            return False

    def send_head_pose(self, yaw: int, pitch: int, blink: bool = True, emotion: str = "happy"):
        """
        Transmits the JSON packet to Arduino for physical servo action:
        {
          "head": {
            "yaw": 45,
            "pitch": 15
          },
          "eyes": {
            "blink": true
          },
          "emotion": "happy"
        }
        """
        packet = {
            "head": {
                "yaw": max(-90, min(90, yaw)),
                "pitch": max(-90, min(90, pitch))
            },
            "eyes": {
                "blink": blink
            },
            "emotion": emotion
        }

        json_str = json.dumps(packet)
        print(f"🦾 Robot Head serial packet: {json_str}")

        if self.connected and self.serial_conn:
            try:
                # Add trailing newline for Arduino's ReadStringUntil('\n')
                self.serial_conn.write(f"{json_str}\n".encode())
                print(f"🦾 Packet successfully flushed over COM port serial buffer.")
            except Exception as e:
                print(f"⚠️ Robot Control: Failed to write to serial buffer: {e}")
                self.connected = False
        else:
            print(f"🦾 [Simulation-Mode] Servo servos moved -> Yaw: {yaw}°, Pitch: {pitch}° | Emotion: '{emotion}'")

    def disconnect(self):
        if self.serial_conn and self.connected:
            try:
                self.serial_conn.close()
                self.connected = False
                print("🦾 Robot Control: Closed serial socket successfully.")
            except Exception as e:
                print(f"⚠️ Error closing serial socket: {e}")
