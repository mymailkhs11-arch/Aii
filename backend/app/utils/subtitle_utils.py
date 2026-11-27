import math
from typing import List, Dict, Any


def seconds_to_srt_time(seconds: float) -> str:
    """Format seconds into SRT timecode: HH:MM:SS,mmm"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int(round((seconds - int(seconds)) * 1000))
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"


def seconds_to_vtt_time(seconds: float) -> str:
    """Format seconds into WebVTT timecode: HH:MM:SS.mmm"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int(round((seconds - int(seconds)) * 1000))
    return f"{hours:02d}:{minutes:02d}:{secs:02d}.{millis:03d}"


def seconds_to_ass_time(seconds: float) -> str:
    """Format seconds into ASS timecode: H:MM:SS.cc"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    centis = int(round((seconds - int(seconds)) * 100))
    return f"{hours}:{minutes:02d}:{secs:02d}.{centis:02d}"


def export_to_srt(segments: List[Dict[str, Any]], field: str = "translated_text") -> str:
    """Export segments to SRT string format."""
    lines = []
    for i, seg in enumerate(segments):
        start = seconds_to_srt_time(float(seg.get("start_time", 0.0)))
        end = seconds_to_srt_time(float(seg.get("end_time", 1.0)))
        text = seg.get(field) or seg.get("original_text", "")
        lines.append(f"{i + 1}\n{start} --> {end}\n{text.strip()}\n")
    return "\n".join(lines)


def export_to_vtt(segments: List[Dict[str, Any]], field: str = "translated_text") -> str:
    """Export segments to WebVTT string format."""
    lines = ["WEBVTT\n"]
    for i, seg in enumerate(segments):
        start = seconds_to_vtt_time(float(seg.get("start_time", 0.0)))
        end = seconds_to_vtt_time(float(seg.get("end_time", 1.0)))
        text = seg.get(field) or seg.get("original_text", "")
        lines.append(f"{i + 1}\n{start} --> {end}\n{text.strip()}\n")
    return "\n".join(lines)


def export_to_ass(segments: List[Dict[str, Any]], field: str = "translated_text", title: str = "Subtitles") -> str:
    """Export segments to Advanced SubStation Alpha (.ass) format with styling."""
    header = f"""[Script Info]
Title: {title}
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.601
PlayResX: 1920
PlayResY: 1080

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Kantumruy Pro,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,3,2,2,10,10,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for seg in segments:
        start = seconds_to_ass_time(float(seg.get("start_time", 0.0)))
        end = seconds_to_ass_time(float(seg.get("end_time", 1.0)))
        text = seg.get(field) or seg.get("original_text", "")
        # Replace newlines with \N
        ass_text = text.strip().replace("\n", "\\N")
        events.append(f"Dialogue: 0,{start},{end},Default,,0,0,0,,{ass_text}")
    return header + "\n".join(events)


def export_to_txt(segments: List[Dict[str, Any]], field: str = "translated_text") -> str:
    """Export clean text script."""
    lines = []
    for seg in segments:
        text = seg.get(field) or seg.get("original_text", "")
        if text.strip():
            lines.append(text.strip())
    return "\n\n".join(lines)
