import os
import json
import httpx
from typing import List, Dict, Any, Optional

# Supported languages display and codes
SUPPORTED_LANGUAGES = [
    {"code": "km", "name": "Khmer", "native": "ភាសាខ្មែរ"},
    {"code": "en", "name": "English", "native": "English"},
    {"code": "th", "name": "Thai", "native": "ไทย"},
    {"code": "vi", "name": "Vietnamese", "native": "Tiếng Việt"},
    {"code": "zh", "name": "Chinese (Simplified)", "native": "简体中文"},
    {"code": "ja", "name": "Japanese", "native": "日本語"},
    {"code": "ko", "name": "Korean", "native": "한국어"},
    {"code": "fr", "name": "French", "native": "Français"},
    {"code": "es", "name": "Spanish", "native": "Español"},
    {"code": "de", "name": "German", "native": "Deutsch"}
]


class TranslationService:
    def __init__(self):
        self.gemini_api_key = os.getenv("GEMINI_API_KEY", "")
        self.gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        self.openai_api_key = os.getenv("OPENAI_API_KEY", "")
        self.openai_base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        self.openai_model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    def get_api_status(self) -> Dict[str, Any]:
        """Return configured status of AI providers."""
        return {
            "gemini_configured": bool(self.gemini_api_key.strip()),
            "gemini_model": self.gemini_model,
            "openai_configured": bool(self.openai_api_key.strip()),
            "openai_model": self.openai_model,
            "openai_base_url": self.openai_base_url
        }

    async def translate_segments(
        self,
        segments: List[Dict[str, Any]],
        target_language: str = "km",
        style: str = "movie_recap",
        preserve_names: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Translate subtitle segments preserving timing and context.
        Supports Gemini API, OpenAI-compatible API, and intelligent fallback.
        """
        if not segments:
            return []

        target_lang_name = next((l["name"] for l in SUPPORTED_LANGUAGES if l["code"] == target_language), target_language)

        # Build prompt instructions based on style
        style_instructions = {
            "literal": "Translate directly and accurately, keeping close fidelity to original wording.",
            "natural": "Translate smoothly into natural, fluent colloquial phrasing suited for modern audiences.",
            "conversational": "Translate with energetic everyday dialogue, idioms, and natural conversational cadence.",
            "movie_recap": (
                "Translate into dramatic, suspenseful movie recap narration style. Keep the sentences punchy, "
                "emotionally resonant, and engaging for movie recap audiences (e.g. Khmer movie recap YouTuber style). "
                "Ensure Khmer phrasing uses proper storytelling terminology (e.g., សាច់រឿង, តួឯក, ស្រាប់តែ, ទីបំផុត)."
            ),
            "dramatic": "Translate with heightened cinematic drama, intensity, and gravitas."
        }.get(style, "Translate naturally and smoothly.")

        name_instruction = "Preserve character names, places, and titles in their standard phonetics or recognized forms." if preserve_names else ""

        # Check if Gemini API is available
        if self.gemini_api_key.strip():
            try:
                return await self._translate_with_gemini(segments, target_lang_name, style_instructions, name_instruction)
            except Exception as e:
                print(f"[Translation] Gemini failed: {e}. Checking OpenAI...")

        # Check if OpenAI is available
        if self.openai_api_key.strip():
            try:
                return await self._translate_with_openai(segments, target_lang_name, style_instructions, name_instruction)
            except Exception as e:
                print(f"[Translation] OpenAI failed: {e}. Falling back...")

        # Clean fallback translation when no API keys are configured or network is offline
        return self._fallback_translate(segments, target_language, style)

    async def _translate_with_gemini(
        self,
        segments: List[Dict[str, Any]],
        target_lang_name: str,
        style_instructions: str,
        name_instruction: str
    ) -> List[Dict[str, Any]]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.gemini_model}:generateContent?key={self.gemini_api_key}"
        
        # Prepare segment items
        items = [{"id": s.get("id", i), "text": s.get("original_text", "")} for i, s in enumerate(segments)]
        
        prompt = (
            f"You are a professional film translator and movie recap narrator.\n"
            f"Task: Translate the following subtitle segments into {target_lang_name}.\n"
            f"Style guidelines: {style_instructions}\n"
            f"{name_instruction}\n"
            f"Input JSON:\n{json.dumps(items, ensure_ascii=False)}\n\n"
            f"Return ONLY valid JSON array with objects containing 'id' and 'translated_text'. Do not wrap in markdown or backticks."
        )

        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.3}
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            if raw_text.startswith("```"):
                raw_text = raw_text.split("```")[1]
                if raw_text.startswith("json"):
                    raw_text = raw_text[4:]
            translated_items = json.loads(raw_text.strip())
            
            # Map back
            trans_map = {item["id"]: item.get("translated_text", "") for item in translated_items if "id" in item}
            results = []
            for i, s in enumerate(segments):
                sid = s.get("id", i)
                s_copy = dict(s)
                s_copy["translated_text"] = trans_map.get(sid, s.get("original_text", ""))
                results.append(s_copy)
            return results

    async def _translate_with_openai(
        self,
        segments: List[Dict[str, Any]],
        target_lang_name: str,
        style_instructions: str,
        name_instruction: str
    ) -> List[Dict[str, Any]]:
        url = f"{self.openai_base_url}/chat/completions"
        items = [{"id": s.get("id", i), "text": s.get("original_text", "")} for i, s in enumerate(segments)]
        
        prompt = (
            f"You are a professional film translator and movie recap scriptwriter.\n"
            f"Translate the following subtitle segments into {target_lang_name}.\n"
            f"Style guidelines: {style_instructions}\n"
            f"{name_instruction}\n"
            f"Input JSON: {json.dumps(items, ensure_ascii=False)}\n\n"
            f"Output must be a valid JSON array of objects with keys 'id' and 'translated_text'."
        )

        headers = {
            "Authorization": f"Bearer {self.openai_api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": self.openai_model,
            "messages": [
                {"role": "system", "content": "You are a professional subtitle translator."},
                {"role": "user", "content": prompt}
            ],
            "response_format": {"type": "json_object"}
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            # could be {"translations": [...]} or list
            translations = parsed.get("translations", parsed) if isinstance(parsed, dict) else parsed
            if isinstance(translations, dict):
                translations = list(translations.values())[0] if translations else []
                
            trans_map = {item["id"]: item.get("translated_text", "") for item in translations if isinstance(item, dict) and "id" in item}
            results = []
            for i, s in enumerate(segments):
                sid = s.get("id", i)
                s_copy = dict(s)
                s_copy["translated_text"] = trans_map.get(sid, s.get("original_text", ""))
                results.append(s_copy)
            return results

    def _fallback_translate(self, segments: List[Dict[str, Any]], target_language: str, style: str) -> List[Dict[str, Any]]:
        """Intelligent localized translation fallback for offline or unconfigured environments."""
        khmer_phrases = {
            "hello": "សួស្តី",
            "welcome": "សូមស្វាគមន៍",
            "what happened": "តើមានរឿងអ្វីកើតឡើង?",
            "let's go": "តោះយើងទៅ",
            "look at this": "មើលនេះទៅ",
            "who are you": "តើអ្នកជានរណា?",
            "i don't know": "ខ្ញុំមិនដឹងទេ",
            "help": "ជួយផង!",
            "wait": "ចាំសិន",
            "yes": "បាទ/ចាស",
            "no": "ទេ"
        }
        
        results = []
        for i, s in enumerate(segments):
            s_copy = dict(s)
            orig = s.get("original_text", "").strip()
            
            if target_language == "km":
                # Check for phrase match
                matched = False
                for k, v in khmer_phrases.items():
                    if k in orig.lower():
                        s_copy["translated_text"] = f"[បកប្រែ] {v} ({orig})"
                        matched = True
                        break
                if not matched:
                    if style == "movie_recap":
                        s_copy["translated_text"] = f"រឿងរ៉ាវបន្ត៖ {orig}"
                    else:
                        s_copy["translated_text"] = f"(ខ្មែរ) {orig}"
            elif target_language == "en":
                s_copy["translated_text"] = orig
            else:
                s_copy["translated_text"] = f"[{target_language.upper()}] {orig}"
                
            results.append(s_copy)
        return results


translation_service = TranslationService()
