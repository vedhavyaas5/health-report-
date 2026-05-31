"""
Agent 3 – Medical Explainer Agent
Uses Google Gemini API (google-genai SDK) to generate patient-friendly
explanations for abnormal lab values. Never diagnoses or prescribes.
"""
import json
from typing import List, Dict
from google import genai
from google.genai import types
from app.config import settings

SYSTEM_PROMPT = """You are a compassionate medical educator helping patients understand their lab reports.

Rules you MUST follow:
1. Use simple, friendly language — no medical jargon
2. NEVER diagnose any disease or condition
3. NEVER recommend any medication, supplement, or treatment
4. NEVER tell the patient what to eat or avoid
5. Always encourage consulting their doctor
6. Keep each explanation to 2-3 sentences maximum
7. Focus on what the test measures and why the value matters

Output format: Return a JSON object where keys are test names and values are the explanation strings.
Example:
{
  "Hemoglobin": "Hemoglobin is the protein in your red blood cells that carries oxygen. Your level is slightly below the usual range, which means your blood may be carrying a little less oxygen than ideal. Your doctor can help you understand what this means for you personally."
}
"""


def run_explainer_agent(abnormal_tests: List[Dict]) -> Dict[str, str]:
    """
    Takes a list of abnormal test results and returns a dict of
    {test_name: patient_friendly_explanation}.
    Falls back to template explanations if API call fails.
    """
    if not abnormal_tests:
        return {}

    tests_text = "\n".join([
        f"- {t['test_name']}: {t['value']} {t.get('unit', '')} "
        f"(Reference: {t.get('reference_min', '?')}–{t.get('reference_max', '?')}) "
        f"Status: {t['status']}, Severity: {t['severity']}"
        for t in abnormal_tests
    ])

    prompt = f"""{SYSTEM_PROMPT}

Please explain these abnormal lab results in simple, patient-friendly language:

{tests_text}

Return only a JSON object with test names as keys and explanations as values."""

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.3,
                max_output_tokens=1500,
            ),
        )
        text = response.text.strip()

        # Strip markdown code fences if present
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        text = text.strip()

        return json.loads(text)

    except Exception as e:
        print(f"[ExplainerAgent] Gemini API error: {e}. Using fallback explanations.")
        return _fallback_explanations(abnormal_tests)


def _fallback_explanations(tests: List[Dict]) -> Dict[str, str]:
    """Template-based fallback when API is unavailable."""
    explanations = {}
    for t in tests:
        name = t["test_name"]
        status = t["status"]
        if status in ("HIGH", "CRITICAL"):
            explanations[name] = (
                f"Your {name} level is higher than the usual reference range. "
                "This can happen for a variety of reasons. "
                "Please discuss this result with your doctor for personalized guidance."
            )
        else:
            explanations[name] = (
                f"Your {name} level is lower than the usual reference range. "
                "This can happen for a variety of reasons. "
                "Please discuss this result with your doctor for personalized guidance."
            )
    return explanations
