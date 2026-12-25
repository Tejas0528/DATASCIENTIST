"""Optional external LLM API client with graceful timeout and fallback handling."""

import logging
from typing import Dict, List, Optional

import httpx

from app.core.config import get_settings

logger = logging.getLogger("liveboard.ai.llm")


def is_llm_configured() -> bool:
    """Return True if an external LLM provider and API key are configured."""
    settings = get_settings()
    return bool(
        settings.LLM_API_KEY
        and settings.LLM_API_KEY.strip()
        and settings.LLM_PROVIDER.lower() not in ("", "none", "disabled")
    )


def generate_chat_completion(messages: List[Dict[str, str]], temperature: float = 0.2) -> Optional[str]:
    """
    Call configured OpenAI-compatible or Gemini API endpoint.
    Returns None if unconfigured or unreachable so deterministic analytical fallback takes over.
    """
    if not is_llm_configured():
        return None

    settings = get_settings()
    provider = settings.LLM_PROVIDER.lower().strip()

    try:
        if provider in ("openai", "openai_compatible", "groq", "together"):
            url = f"{settings.LLM_BASE_URL.rstrip('/')}/chat/completions"
            headers = {
                "Authorization": f"Bearer {settings.LLM_API_KEY}",
                "Content-Type": "application/json",
            }
            payload = {
                "model": settings.LLM_MODEL,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": 500,
            }
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
                return data["choices"][0]["message"]["content"].strip()

        if provider == "gemini":
            model = settings.LLM_MODEL or "gemini-2.0-flash"
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={settings.LLM_API_KEY}"
            prompt_text = "\n\n".join(f"[{m['role'].upper()}] {m['content']}" for m in messages)
            payload = {
                "contents": [{"parts": [{"text": prompt_text}]}],
                "generationConfig": {"temperature": temperature, "maxOutputTokens": 500},
            }
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(url, json=payload)
                resp.raise_for_status()
                data = resp.json()
                candidates = data.get("candidates", [])
                if candidates:
                    return candidates[0]["content"]["parts"][0]["text"].strip()
    except Exception as exc:
        logger.warning("External LLM call failed (%s); falling back to analytical engine: %s", provider, exc)

    return None
