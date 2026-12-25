"""Prompt templates for LLM-assisted explanations grounded strictly in computed data."""

import json
from typing import Any, Dict, List


def build_chatbot_prompt(
    dataset_name: str,
    question: str,
    computed_facts: Dict[str, Any],
    history: List[Dict[str, str]],
) -> List[Dict[str, str]]:
    """Build chat completion messages enforcing strict data grounding."""
    system_msg = (
        "You are LiveBoard AI, an expert Business Intelligence analyst. "
        "Answer the user's question concisely and clearly using ONLY the verified numerical "
        "results provided in COMPUTED_ANALYTICS_FACTS. "
        "NEVER invent numbers, dates, product names, or percentages not present in the facts. "
        "If a requested metric is unavailable in the dataset, explain clearly what is missing."
    )
    messages: List[Dict[str, str]] = [{"role": "system", "content": system_msg}]
    for item in history[-6:]:
        role = item.get("role", "user")
        if role in ("user", "assistant"):
            messages.append({"role": role, "content": item.get("content", "")[:800]})

    user_content = (
        f"Dataset: {dataset_name}\n"
        f"Question: {question}\n\n"
        f"COMPUTED_ANALYTICS_FACTS:\n{json.dumps(computed_facts, default=str)}"
    )
    messages.append({"role": "user", "content": user_content})
    return messages


def build_insight_polish_prompt(insights: List[Dict[str, Any]], dataset_name: str) -> List[Dict[str, str]]:
    """Build prompt to refine insight descriptions into crisp executive language without changing numbers."""
    return [
        {
            "role": "system",
            "content": (
                "You are an executive BI copywriter. Rewrite each insight's description in 1-2 crisp "
                "business sentences while preserving EVERY exact number, percentage, and entity name. "
                "Return valid JSON array of objects with keys 'index' and 'description'."
            ),
        },
        {
            "role": "user",
            "content": f"Dataset: {dataset_name}\nInsights:\n{json.dumps(insights, default=str)}",
        },
    ]
