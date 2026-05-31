"""
Patient Summary Generator
Combines output from all 4 agents into a structured patient summary.
Uses Google Gemini API (google-genai SDK) for the overall narrative.
"""
import json
from typing import List, Dict
from google import genai
from google.genai import types
from app.config import settings

SUMMARY_SYSTEM = """You are a compassionate healthcare communicator creating a patient summary.

Rules:
1. Write in simple, reassuring language
2. Summarize key findings in 3-4 sentences
3. NEVER diagnose any disease
4. NEVER recommend medication or treatment
5. Always end by encouraging the patient to speak with their doctor
6. Be factual but not alarming

Return ONLY a JSON object with an "overall" key containing the summary string."""


def generate_patient_summary(
    tests_with_status: List[Dict],
    trends: List[Dict],
    explanations: Dict[str, str],
) -> Dict:
    """Generate the complete patient summary."""
    abnormal  = [t for t in tests_with_status if t["status"] != "NORMAL"]
    normal    = [t for t in tests_with_status if t["status"] == "NORMAL"]
    critical  = [t for t in tests_with_status if t["severity"] in ("SEVERE", "CRITICAL")]
    improving = [t for t in trends if t.get("trend") == "improving"]
    worsening = [t for t in trends if t.get("trend") == "worsening"]

    overall = _generate_overall(tests_with_status, abnormal, worsening)

    return {
        "overall": overall,
        "abnormal_count": len(abnormal),
        "normal_count": len(normal),
        "critical_count": len(critical),
        "key_findings": [
            f"{t['test_name']}: {t['value']} {t.get('unit', '')} ({t['status']})"
            for t in abnormal[:5]
        ],
        "improving": [t["test_name"] for t in improving],
        "worsening": [t["test_name"] for t in worsening],
        "disclaimer": (
            "This summary is informational only and is not medical advice. "
            "Please consult a qualified healthcare professional for diagnosis and treatment."
        ),
    }


def _generate_overall(
    all_tests: List[Dict],
    abnormal: List[Dict],
    worsening: List[Dict],
) -> str:
    try:
        test_summary = f"{len(all_tests)} tests analyzed. {len(abnormal)} outside normal range."
        if worsening:
            test_summary += (
                f" Worsening trends: {', '.join(t['test_name'] for t in worsening[:3])}."
            )

        prompt = (
            f"{SUMMARY_SYSTEM}\n\n"
            f"Create a patient summary for: {test_summary}"
        )

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.3,
                max_output_tokens=400,
            ),
        )
        text = response.text.strip()

        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip()).get("overall", _fallback_overall(abnormal))

    except Exception as e:
        print(f"[SummaryAgent] Gemini API error: {e}. Using fallback.")
        return _fallback_overall(abnormal)


def _fallback_overall(abnormal: List[Dict]) -> str:
    if not abnormal:
        return (
            "Your lab report looks good overall, with all tested values within the normal range. "
            "Continue with regular health checkups as recommended by your doctor."
        )
    names = ", ".join(t["test_name"] for t in abnormal[:3])
    return (
        f"Your report shows {len(abnormal)} value(s) outside the normal range, "
        f"including {names}. "
        "These findings are worth discussing with your doctor, who can provide "
        "personalized guidance based on your complete health history."
    )
