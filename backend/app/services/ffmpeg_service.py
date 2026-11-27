import os
import json
import subprocess
import shutil
import math
from typing import Dict, Any, List, Optional


class FFmpegService:
    def __init__(self):
        self.ffmpeg_path = shutil.which("ffmpeg") or "ffmpeg"
        self.ffprobe_path = shutil.which("ffprobe") or "ffprobe"

    def probe_video(self, file_path: str) -> Dict[str, Any]:
        """Inspect video file and return duration, resolution, fps, codecs, and audio tracks."""
        cmd = [
            self.ffprobe_path,
            "-v", "quiet",
            "-print_format", "json",
            "-show_format",
            "-show_streams",
            file_path
        ]
        try:
            result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=True)
            info = json.loads(result.stdout)
            
            format_info = info.get("format", {})
            streams = info.get("streams", [])
            
            video_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
            audio_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)
            
            duration = float(format_info.get("duration", 0.0))
            if duration == 0.0 and video_stream:
                duration = float(video_stream.get("duration", 0.0))
                
            width = int(video_stream.get("width", 0)) if video_stream else 0
            height = int(video_stream.get("height", 0)) if video_stream else 0
            
            # FPS calculation
            fps = 0.0
            if video_stream and "r_frame_rate" in video_stream:
                try:
                    num, den = video_stream["r_frame_rate"].split('/')
                    fps = round(float(num) / float(den), 2)
                except Exception:
                    fps = 24.0
                    
            resolution = f"{width}x{height}"
            if height >= 2160 or width >= 3840:
                resolution = "4K"
            elif height >= 1080 or width >= 1920:
                resolution = "1080p"
            elif height >= 720 or width >= 1280:
                resolution = "720p"
            elif height > 0:
                resolution = f"{height}p"
                
            file_size = int(format_info.get("size", os.path.getsize(file_path) if os.path.exists(file_path) else 0))
            video_codec = video_stream.get("codec_name", "unknown") if video_stream else "none"
            audio_codec = audio_stream.get("codec_name", "unknown") if audio_stream else "none"
            
            return {
                "duration": duration,
                "width": width,
                "height": height,
                "resolution": resolution,
                "fps": fps,
                "file_size": file_size,
                "video_codec": video_codec,
                "audio_codec": audio_codec,
                "has_audio": audio_stream is not None,
                "bitrate": int(format_info.get("bit_rate", 0))
            }
        except Exception as e:
            # Fallback estimation if ffprobe encounters an issue
            return {
                "duration": 0.0,
                "width": 1920,
                "height": 1080,
                "resolution": "1080p",
                "fps": 30.0,
                "file_size": os.path.getsize(file_path) if os.path.exists(file_path) else 0,
                "video_codec": "h264",
                "audio_codec": "aac",
                "has_audio": True,
                "bitrate": 0,
                "error": str(e)
            }

    def extract_audio(self, video_path: str, output_path: str) -> bool:
        """Extract clean 16kHz mono WAV audio track for transcription and waveform generation."""
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        cmd = [
            self.ffmpeg_path,
            "-y",
            "-i", video_path,
            "-vn",
            "-acodec", "pcm_s16le",
            "-ar", "16000",
            "-ac", "1",
            output_path
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        return res.returncode == 0

    def generate_thumbnail(self, video_path: str, output_thumb_path: str, time_offset: float = 1.0) -> bool:
        """Extract a high-quality frame from video for project thumbnail."""
        os.makedirs(os.path.dirname(output_thumb_path), exist_ok=True)
        cmd = [
            self.ffmpeg_path,
            "-y",
            "-ss", str(max(0.5, time_offset)),
            "-i", video_path,
            "-vframes", "1",
            "-q:v", "2",
            output_thumb_path
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        return res.returncode == 0

    def generate_waveform_peaks(self, audio_path: str, num_peaks: int = 200) -> List[float]:
        """Generate normalized amplitude peaks for WaveSurfer.js fast visualization."""
        if not os.path.exists(audio_path):
            return [0.1] * num_peaks
            
        # We can extract raw PCM samples using ffmpeg pipe
        try:
            cmd = [
                self.ffmpeg_path,
                "-i", audio_path,
                "-ac", "1",
                "-filter:a", "aresample=1000",
                "-map", "0:a",
                "-c:a", "pcm_s16le",
                "-f", "s16le",
                "-"
            ]
            process = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
            raw_data, _ = process.communicate()
            
            import struct
            total_samples = len(raw_data) // 2
            if total_samples == 0:
                return [0.1] * num_peaks
                
            samples = struct.unpack(f"<{total_samples}h", raw_data)
            block_size = max(1, total_samples // num_peaks)
            peaks = []
            max_val = 1
            
            for i in range(num_peaks):
                start = i * block_size
                end = min(total_samples, start + block_size)
                segment = samples[start:end]
                if segment:
                    val = max(abs(s) for s in segment)
                    peaks.append(val)
                    if val > max_val:
                        max_val = val
                else:
                    peaks.append(0)
                    
            # Normalize between 0.05 and 1.0
            return [round(max(0.05, p / max_val), 3) for p in peaks]
        except Exception:
            # Deterministic pseudo-waveform fallback if raw read fails
            import random
            return [round(0.2 + 0.6 * math.sin(i * 0.1) ** 2, 2) for i in range(num_peaks)]

    def burn_subtitles_to_video(
        self,
        video_path: str,
        srt_path: str,
        output_video_path: str,
        style: Dict[str, Any]
    ) -> bool:
        """Render video with hardcoded burned-in subtitles with font styling, outline, and positioning."""
        os.makedirs(os.path.dirname(output_video_path), exist_ok=True)
        
        # Clean path for ffmpeg filter syntax (escape colons and backslashes on Windows)
        escaped_srt = srt_path.replace("\\", "/").replace(":", "\\:")
        
        font_size = style.get("font_size", 24)
        font_color = style.get("font_color", "&H00FFFFFF")  # ASS BGR format
        outline_color = style.get("outline_color", "&H00000000")
        outline = style.get("outline_width", 2)
        font_family = style.get("font_family", "Arial")
        alignment = 2  # Bottom centered
        
        if style.get("vertical_position") == "top":
            alignment = 6
        elif style.get("vertical_position") == "middle":
            alignment = 10
            
        force_style = (
            f"FontName={font_family},"
            f"FontSize={font_size},"
            f"PrimaryColour={font_color},"
            f"OutlineColour={outline_color},"
            f"Outline={outline},"
            f"Shadow=1,"
            f"Alignment={alignment}"
        )
        
        # Resolution scaling
        vf_filters = [f"subtitles='{escaped_srt}':force_style='{force_style}'"]
        res_opt = style.get("resolution", "original")
        if res_opt == "720p":
            vf_filters.insert(0, "scale=-2:720")
        elif res_opt == "1080p":
            vf_filters.insert(0, "scale=-2:1080")
        elif res_opt == "4k":
            vf_filters.insert(0, "scale=-2:2160")
            
        filter_str = ",".join(vf_filters)
        
        cmd = [
            self.ffmpeg_path,
            "-y",
            "-i", video_path,
            "-vf", filter_str,
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "22",
            "-c:a", "aac",
            "-b:a", "192k",
            output_video_path
        ]
        
        process = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        return process.returncode == 0


ffmpeg_service = FFmpegService()
