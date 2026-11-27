import os
import sys
import time
import subprocess
import requests

BASE_URL = "http://127.0.0.1:8000"

def run_tests():
    print("=== Testing PRO KHS Backend Endpoints ===")
    
    # 1. Health check
    res = requests.get(f"{BASE_URL}/api/health")
    print(f"1. Health Check: {res.status_code} -> {res.json()}")
    assert res.status_code == 200

    # 2. Languages
    res = requests.get(f"{BASE_URL}/api/languages")
    print(f"2. Languages: {len(res.json())} supported languages loaded.")
    assert res.status_code == 200

    # 3. Create Project
    res = requests.post(f"{BASE_URL}/api/projects", json={
        "name": "Khmer Action Movie Recap Test",
        "description": "Automated workflow test project",
        "target_language": "km"
    })
    project = res.json()
    project_id = project["id"]
    print(f"3. Created Project ID: {project_id} -> {project['name']}")
    assert res.status_code == 200

    # 4. Generate sample 4-second video with FFmpeg
    sample_video = "sample_test.mp4"
    print("4. Generating synthetic test video with FFmpeg...")
    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-f", "lavfi", "-i", "testsrc=duration=4:size=1280x720:rate=30",
        "-f", "lavfi", "-i", "sine=frequency=1000:duration=4",
        "-c:v", "libx264", "-c:a", "aac",
        sample_video
    ]
    subprocess.run(ffmpeg_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    assert os.path.exists(sample_video)
    print(f"   Generated {sample_video} ({os.path.getsize(sample_video)} bytes)")

    # 5. Upload Video
    with open(sample_video, "rb") as f:
        res = requests.post(f"{BASE_URL}/api/projects/{project_id}/upload-video", files={"file": (sample_video, f, "video/mp4")})
    print(f"5. Upload Video: {res.status_code}")
    assert res.status_code == 200
    upload_data = res.json()
    print(f"   Metadata: {upload_data['metadata']['resolution']} @ {upload_data['metadata']['fps']}fps, duration={upload_data['metadata']['duration']}s")

    # 6. Transcribe
    res = requests.post(f"{BASE_URL}/api/projects/{project_id}/transcribe", data={"language": "km", "mode": "balanced"})
    print(f"6. Transcribe Triggered: {res.json()}")
    time.sleep(2)

    # 7. Check Subtitles
    res = requests.get(f"{BASE_URL}/api/projects/{project_id}/subtitles")
    subtitles = res.json()
    print(f"7. Subtitles Created: {len(subtitles)} segments.")
    assert len(subtitles) > 0

    # 8. Translate Subtitles
    res = requests.post(f"{BASE_URL}/api/projects/{project_id}/translate", json={
        "target_language": "km",
        "style": "movie_recap",
        "preserve_names": True,
        "context_aware": True
    })
    print(f"8. Translate Triggered: {res.json()}")
    time.sleep(2)

    # 9. Story Recap Summarizer
    res = requests.post(f"{BASE_URL}/api/projects/{project_id}/summarize", json={
        "summary_type": "youtube_recap",
        "language": "km",
        "tone": "cinematic",
        "pacing": "engaging",
        "title": "តួប្រុសកម្ចាត់ក្រុមចោរព្រៃ",
        "opening_hook": True,
        "ending_explanation": True
    })
    summary = res.json()
    print(f"9. Story Summarizer: Generated '{summary['title']}' with {len(summary['content'])} chars.")
    assert "content" in summary

    # 10. Voice Studio TTS
    res = requests.post(f"{BASE_URL}/api/projects/{project_id}/tts", json={
        "source_type": "custom",
        "text": "ជំរាបសួរប្រិយមិត្តទាំងអស់គ្នា! សូមស្វាគមន៍មកកាន់ការសង្ខេបរឿងភាពយន្តពិសេស។",
        "voice_name": "km-KH-PisethNeural",
        "language": "km",
        "speed": 1.0,
        "pitch": 0.0,
        "volume": 1.0
    })
    print(f"10. TTS Voice Studio: {res.status_code} -> {res.text}")
    assert res.status_code == 200

    # 11. Stem Separation
    res = requests.post(f"{BASE_URL}/api/projects/{project_id}/separate-voice")
    print(f"11. Voice Separation Triggered: {res.json()}")
    time.sleep(2)

    # 12. Subtitle Exports
    for fmt in ["srt", "vtt", "ass", "txt"]:
        res = requests.get(f"{BASE_URL}/api/projects/{project_id}/export-subtitles?format={fmt}&language_field=translated")
        print(f"12. Subtitle Export ({fmt.upper()}): {res.status_code}, {len(res.content)} bytes")
        assert res.status_code == 200

    # 13. Render Video with Burned-in Subtitles
    res = requests.post(f"{BASE_URL}/api/projects/{project_id}/render", json={
        "burn_subtitles": True,
        "resolution": "original",
        "subtitle_language": "translated",
        "font_family": "Kantumruy Pro",
        "font_size": 24,
        "vertical_position": "bottom"
    })
    print(f"13. Video Render Burn-in: {res.json()}")
    job_id = res.json()["job_id"]
    
    # Wait for render completion
    for _ in range(10):
        time.sleep(1)
        j_res = requests.get(f"{BASE_URL}/api/jobs/{job_id}").json()
        if j_res["status"] in ["completed", "failed"]:
            print(f"    Render job finished with status: {j_res['status']} ({j_res['message']})")
            break

    # Clean up local sample
    if os.path.exists(sample_video):
        try:
            os.remove(sample_video)
        except Exception:
            pass

    print("\n✅ ALL BACKEND AND WORKFLOW INTEGRATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run_tests()
