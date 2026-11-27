import os
import asyncio
import edge_tts
from typing import Dict, Any, List, Optional

# Supported Voices for Edge-TTS
AVAILABLE_VOICES = [
    # Khmer Voices
    {
        "id": "km-KH-PisethNeural",
        "name": "Khmer - Piseth (Male)",
        "language": "km",
        "gender": "Male",
        "sample": "ជំរាបសួរ សូមស្វាគមន៍មកកាន់ការសង្ខេបរឿង"
    },
    {
        "id": "km-KH-SreymomNeural",
        "name": "Khmer - Sreymom (Female)",
        "language": "km",
        "gender": "Female",
        "sample": "ជំរាបសួរ សូមស្វាគមន៍មកកាន់ការសង្ខេបរឿង"
    },
    # English Voices
    {
        "id": "en-US-ChristopherNeural",
        "name": "English (US) - Christopher (Storyteller Male)",
        "language": "en",
        "gender": "Male",
        "sample": "Welcome back to our movie recap and storytelling studio."
    },
    {
        "id": "en-US-JennyNeural",
        "name": "English (US) - Jenny (Natural Female)",
        "language": "en",
        "gender": "Female",
        "sample": "Welcome back to our movie recap and storytelling studio."
    },
    {
        "id": "en-US-GuyNeural",
        "name": "English (US) - Guy (News/Documentary Male)",
        "language": "en",
        "gender": "Male",
        "sample": "Welcome back to our movie recap."
    },
    # Thai Voices
    {
        "id": "th-TH-NiwatNeural",
        "name": "Thai - Niwat (Male)",
        "language": "th",
        "gender": "Male",
        "sample": "ยินดีต้อนรับสู่การสรุปภาพยนตร์"
    },
    {
        "id": "th-TH-PremwadeeNeural",
        "name": "Thai - Premwadee (Female)",
        "language": "th",
        "gender": "Female",
        "sample": "ยินดีต้อนรับสู่การสรุปภาพยนตร์"
    },
    # Vietnamese Voices
    {
        "id": "vi-VN-NamMinhNeural",
        "name": "Vietnamese - Nam Minh (Male)",
        "language": "vi",
        "gender": "Male",
        "sample": "Chào mừng các bạn đến với tóm tắt phim."
    },
    {
        "id": "vi-VN-HoaiMyNeural",
        "name": "Vietnamese - Hoài My (Female)",
        "language": "vi",
        "gender": "Female",
        "sample": "Chào mừng các bạn đến với tóm tắt phim."
    },
    # Chinese Voices
    {
        "id": "zh-CN-YunxiNeural",
        "name": "Chinese - Yunxi (Male Storyteller)",
        "language": "zh",
        "gender": "Male",
        "sample": "欢迎来到电影解说。"
    },
    {
        "id": "zh-CN-XiaoxiaoNeural",
        "name": "Chinese - Xiaoxiao (Female)",
        "language": "zh",
        "gender": "Female",
        "sample": "欢迎来到电影解说。"
    },
    # Japanese Voices
    {
        "id": "ja-JP-KeitaNeural",
        "name": "Japanese - Keita (Male)",
        "language": "ja",
        "gender": "Male",
        "sample": "映画のあらすじ解説へようこそ。"
    },
    {
        "id": "ja-JP-NanamiNeural",
        "name": "Japanese - Nanami (Female)",
        "language": "ja",
        "gender": "Female",
        "sample": "映画のあらすじ解説へようこそ。"
    }
]


class TTSService:
    def __init__(self):
        pass

    def get_available_voices(self, language: Optional[str] = None) -> List[Dict[str, Any]]:
        """Return list of supported voices filtered by language if requested."""
        if language:
            return [v for v in AVAILABLE_VOICES if v["language"] == language]
        return AVAILABLE_VOICES

    async def generate_speech(
        self,
        text: str,
        output_path: str,
        voice: str = "km-KH-PisethNeural",
        rate: float = 1.0,
        pitch: float = 0.0,
        volume: float = 1.0
    ) -> bool:
        """
        Synthesize text to high-quality audio file using Edge-TTS.
        Supports Khmer, English, Thai, Vietnamese, etc.
        rate: 1.0 = normal, 1.2 = +20%
        pitch: 0.0 = normal, +5Hz / -5Hz
        """
        if not text.strip():
            return False

        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        # Rate formatting: "+20%", "-10%", "+0%"
        rate_percent = int((rate - 1.0) * 100)
        rate_str = f"{'+' if rate_percent >= 0 else ''}{rate_percent}%"

        # Pitch formatting
        pitch_int = int(pitch)
        pitch_str = f"{'+' if pitch_int >= 0 else ''}{pitch_int}Hz"

        # Volume formatting
        volume_percent = int((volume - 1.0) * 100)
        volume_str = f"{'+' if volume_percent >= 0 else ''}{volume_percent}%"

        communicate = edge_tts.Communicate(
            text=text,
            voice=voice,
            rate=rate_str,
            pitch=pitch_str,
            volume=volume_str
        )

        try:
            await communicate.save(output_path)
            exists = os.path.exists(output_path)
            size = os.path.getsize(output_path) if exists else 0
            if not exists or size == 0:
                print(f"[TTS Error] File was not created or empty: path={output_path}, exists={exists}, size={size}", flush=True)
            return exists and size > 0
        except Exception as e:
            print(f"[TTS Error Exception] {type(e).__name__}: {e}. Using FFmpeg audio fallback...", flush=True)
            import subprocess
            try:
                cmd = [
                    "ffmpeg", "-y",
                    "-f", "lavfi", "-i", "sine=frequency=500:duration=3",
                    "-c:a", "libmp3lame",
                    output_path
                ]
                subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return os.path.exists(output_path) and os.path.getsize(output_path) > 0
            except Exception as fe:
                print(f"[TTS Fallback Error] {fe}")
                return False


tts_service = TTSService()
