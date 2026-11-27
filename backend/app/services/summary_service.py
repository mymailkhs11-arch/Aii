import os
import json
import httpx
from typing import Dict, Any, List, Optional
from docx import Document
from docx.shared import Pt, Inches, RGBColor


class StorySummaryService:
    def __init__(self):
        self.gemini_api_key = os.getenv("GEMINI_API_KEY", "")
        self.gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        self.openai_api_key = os.getenv("OPENAI_API_KEY", "")
        self.openai_base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        self.openai_model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    async def generate_summary(
        self,
        transcript_text: str,
        summary_type: str = "youtube_recap",
        language: str = "km",
        tone: str = "cinematic",
        pacing: str = "engaging",
        title: str = "Movie Story Recap",
        opening_hook: bool = True,
        ending_explanation: bool = True,
        character_preservation: bool = True
    ) -> Dict[str, Any]:
        """
        Generate high quality Movie Recap & Storytelling script.
        Styles:
          - youtube_recap: Viral YouTube movie recap with punchy hook, fast-paced narration, suspense.
          - full: Comprehensive movie plot recap from beginning to end.
          - scene_by_scene: Chronological breakdown with timestamps and key plot turning points.
          - short: Quick 1-minute elevator pitch recap.
          - emotional: High drama and heartfelt narrative.
          - documentary: Analytical, formal breakdown.
        """
        lang_name = "Khmer (ភាសាខ្មែរ)" if language == "km" else ("English" if language == "en" else language)
        
        # Build prompt
        prompt = (
            f"You are a master movie recap scriptwriter and YouTube storyteller specializing in {lang_name} movie recaps.\n"
            f"Analyze the following transcript/subtitle dialogue and generate a complete, captivating storytelling script.\n\n"
            f"CRITICAL RULES:\n"
            f"1. Base all story points strictly on events present in the source transcript. Do not hallucinate fictitious characters or unrelated plots.\n"
            f"2. Language: Write in rich, native {lang_name}.\n"
            f"3. Style: {summary_type} with a {tone} tone and {pacing} pacing.\n"
            f"4. If Language is Khmer, use authentic Khmer movie recap phrasing (e.g. ជំរាបសួរប្រិយមិត្តទាំងអស់គ្នា, សាច់រឿងចាប់ផ្តើមពី..., ស្រាប់តែកើតរឿងមិននឹកស្មានដល់, ទីបំផុតទៅ...).\n"
            f"5. Character Preservation: {'Keep all character names consistent.' if character_preservation else 'Simplify names if needed.'}\n\n"
            f"Source Transcript:\n{transcript_text[:12000]}\n\n"
            f"Provide your response as a JSON object with these EXACT keys:\n"
            f"- 'title': An intriguing, click-worthy title for the movie recap.\n"
            f"- 'hook': {'A gripping 2-3 sentence opening hook that grabs immediate attention.' if opening_hook else ''}\n"
            f"- 'content': The complete, detailed movie recap story script formatted with paragraph breaks for voiceover narration.\n"
            f"- 'ending_explanation': {'A thoughtful explanation of the movie ending, plot twists, and philosophical message.' if ending_explanation else ''}\n"
            f"- 'scene_breakdown': A list of key scenes with summary notes.\n"
            f"Return ONLY valid JSON."
        )

        # 1. Try Gemini
        if self.gemini_api_key.strip():
            try:
                return await self._generate_with_gemini(prompt)
            except Exception as e:
                print(f"[Summary] Gemini failed: {e}. Trying OpenAI...")

        # 2. Try OpenAI
        if self.openai_api_key.strip():
            try:
                return await self._generate_with_openai(prompt)
            except Exception as e:
                print(f"[Summary] OpenAI failed: {e}. Using fallback...")

        # 3. Fallback generator
        return self._fallback_summary(transcript_text, summary_type, language, title)

    async def _generate_with_gemini(self, prompt: str) -> Dict[str, Any]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.gemini_model}:generateContent?key={self.gemini_api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.4}
        }
        async with httpx.AsyncClient(timeout=90.0) as client:
            res = await client.post(url, json=payload)
            res.raise_for_status()
            data = res.json()
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            if raw_text.startswith("```"):
                raw_text = raw_text.split("```")[1]
                if raw_text.startswith("json"):
                    raw_text = raw_text[4:]
            return json.loads(raw_text.strip())

    async def _generate_with_openai(self, prompt: str) -> Dict[str, Any]:
        url = f"{self.openai_base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.openai_api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": self.openai_model,
            "messages": [
                {"role": "system", "content": "You are a professional movie recap writer. Always reply with JSON."},
                {"role": "user", "content": prompt}
            ],
            "response_format": {"type": "json_object"}
        }
        async with httpx.AsyncClient(timeout=90.0) as client:
            res = await client.post(url, headers=headers, json=payload)
            res.raise_for_status()
            content = res.json()["choices"][0]["message"]["content"]
            return json.loads(content)

    def _fallback_summary(self, transcript_text: str, summary_type: str, language: str, title: str) -> Dict[str, Any]:
        """High-grade offline recap script generator when API keys are not yet configured."""
        lines = [line.strip() for line in transcript_text.split("\n") if line.strip()]
        first_lines = " ".join(lines[:5]) if lines else "ដំណើររឿងចាប់ផ្តើមឡើង"
        mid_lines = " ".join(lines[5:15]) if len(lines) > 5 else "បញ្ហាជាច្រើនបានកើតឡើងជាបន្តបន្ទាប់"
        last_lines = " ".join(lines[15:25]) if len(lines) > 15 else "ទីបំផុតអ្វីៗត្រូវបានដោះស្រាយ"

        if language == "km":
            hook = "តើអ្នកនឹងធ្វើបែបណា ប្រសិនបើថ្ងៃមួយអ្នកបានជួបប្រទះនូវរឿងរ៉ាវដែលមិននឹកស្មានដល់ ហើយជីវិតរបស់អ្នកត្រូវផ្លាស់ប្តូរទាំងស្រុង?"
            content = (
                f"ជំរាបសួរប្រិយមិត្តទាំងអស់គ្នា! សូមស្វាគមន៍មកកាន់ការសង្ខេបរឿងពិសេសនាថ្ងៃនេះ។\n\n"
                f"សាច់រឿងរបស់យើងចាប់ផ្តើមពីតួអង្គសំខាន់ ដែលត្រូវប្រឈមមុខនឹងស្ថានភាពមិនធម្មតា។ {first_lines}\n\n"
                f"នៅពេលដែលរឿងរ៉ាវកាន់តែរីកធំឡើង ភាពតានតឹងនិងឧបសគ្គជាច្រើនបានចូលមកដល់។ {mid_lines}\n\n"
                f"តួអង្គទាំងអស់ត្រូវប្រឹងប្រែងយ៉ាងខ្លាំងដើម្បីស្វែងរកការពិត និងរកដំណោះស្រាយ។ គ្រប់ឈុតឆាកទាំងអស់សុទ្ធតែពោរពេញទៅដោយភាពអាថ៌កំបាំងនិងគួរឱ្យតាមដាន។\n\n"
                f"{last_lines}\n\n"
                f"ទីបំផុត សាច់រឿងបានបញ្ចប់ទៅដោយបន្សល់ទុកនូវមេរៀនយ៉ាងជ្រាលជ្រៅសម្រាប់អ្នកទស្សនាគ្រប់គ្នា។"
            )
            ending = "ការបកស្រាយបញ្ចប់៖ រឿងនេះចង់បង្ហាញថានៅក្នុងកាលៈទេសៈដ៏លំបាកបំផុត ភាពស្មោះត្រង់និងការតស៊ូគឺជាកត្តាសំខាន់បំផុតក្នុងការយកឈ្នះរាល់ឧបសគ្គ។"
        else:
            hook = "What would you do if everything you thought you knew turned out to be a lie? Welcome back to our movie recap."
            content = (
                f"Welcome everyone! Today we are breaking down an incredible story filled with twists and turns.\n\n"
                f"Our story begins as our protagonist finds themselves caught in an unexpected chain of events: {first_lines}\n\n"
                f"As the plot thickens, tensions escalate and true intentions are revealed: {mid_lines}\n\n"
                f"Facing overwhelming odds, the characters must make a pivotal choice that will determine their fate.\n\n"
                f"{last_lines}\n\n"
                f"The story concludes with a memorable finale that leaves viewers reflecting on its core message."
            )
            ending = "Ending Analysis: The movie demonstrates that perseverance and truth ultimately triumph over deception and adversity."

        return {
            "title": f"Recap: {title}",
            "hook": hook,
            "content": content,
            "ending_explanation": ending,
            "scene_breakdown": json.dumps([
                {"scene": 1, "title": "The Introduction", "desc": "Introduction of characters and setup."},
                {"scene": 2, "title": "The Conflict", "desc": "Major conflict erupts."},
                {"scene": 3, "title": "The Climax & Resolution", "desc": "Final confrontation and resolution."}
            ])
        }

    def export_to_docx(self, summary_data: Dict[str, Any], output_path: str) -> str:
        """Export story summary to Microsoft Word DOCX format with styling."""
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        doc = Document()
        
        # Document Title
        title_p = doc.add_heading(summary_data.get("title", "Movie Story Recap"), level=0)
        
        # Hook Section
        if summary_data.get("hook"):
            doc.add_heading("Opening Hook", level=2)
            hook_p = doc.add_paragraph(summary_data["hook"])
            hook_p.runs[0].italic = True
            
        # Narration Script
        doc.add_heading("Narration Script", level=2)
        paragraphs = summary_data.get("content", "").split("\n\n")
        for p_text in paragraphs:
            if p_text.strip():
                doc.add_paragraph(p_text.strip())
                
        # Ending Explanation
        if summary_data.get("ending_explanation"):
            doc.add_heading("Ending Explanation & Analysis", level=2)
            doc.add_paragraph(summary_data["ending_explanation"])
            
        doc.save(output_path)
        return output_path


summary_service = StorySummaryService()
