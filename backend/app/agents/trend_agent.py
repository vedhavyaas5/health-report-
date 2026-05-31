"""
Agent 4 – Trend Analyzer Agent
Compares current test results against historical data,
calculates percentage change, and identifies trend direction.
Also generates doctor questions via Google Gemini API (google-genai SDK).
"""
import json
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from google import genai
from google.genai import types

from app.models.models import TrendHistory
from app.config import settings

# Tests where HIGHER is actually BETTER (increasing = improving, not worsening)
HIGHER_IS_BETTER = {"hdl", "vitamin d", "vitamin b12", "hemoglobin", "iron"}

QUESTIONS_SYSTEM = """You are a helpful assistant generating questions a patient should ask their doctor
based on their lab report findings.

Rules:
1. Generate exactly 4-5 specific, actionable questions
2. Base questions on the actual abnormal values provided
3. Never suggest diagnoses or treatments
4. Questions should help the patient have a productive doctor conversation
5. Return ONLY a JSON array of question strings, no other text

Example:
["Why is my HbA1c trending upward over the past 3 reports?",
 "Should I repeat the Vitamin D test after treatment?"]
"""


def calculate_trend(
    test_name: str,
    current_value: float,
    history: List[Dict],
) -> Dict:
    """Calculate trend direction and percentage change."""
    if not history:
        return {"trend": "stable", "pct_change": None}

    previous_value = history[-1]["value"]
    if previous_value == 0:
        return {"trend": "stable", "pct_change": None}

    pct_change = round(
        (current_value - previous_value) / abs(previous_value) * 100, 1
    )

    if abs(pct_change) < 5:
        trend = "stable"
    else:
        higher_is_better = test_name.lower() in HIGHER_IS_BETTER
        if higher_is_better:
            trend = "improving" if pct_change > 0 else "worsening"
        else:
            trend = "worsening" if pct_change > 0 else "improving"

    return {"trend": trend, "pct_change": pct_change}


def run_trend_agent(
    user_id: int,
    current_tests: List[Dict],
    report_date: str,
    report_id: int,
    db: Session,
) -> List[Dict]:
    """
    Fetches historical data for user, calculates trends for each test,
    stores new values in trend_history, and returns enriched test list.
    """
    results = []

    for test in current_tests:
        test_name = test["test_name"]
        value = test.get("value")
        if value is None:
            results.append({**test, "trend": "stable", "pct_change": None, "history": []})
            continue

        # Fetch last 5 history points for this test
        history_rows = (
            db.query(TrendHistory)
            .filter(
                TrendHistory.user_id == user_id,
                TrendHistory.test_name == test_name,
            )
            .order_by(TrendHistory.report_date)
            .limit(5)
            .all()
        )
        history = [{"value": h.value, "report_date": h.report_date} for h in history_rows]

        trend_info = calculate_trend(test_name, value, history)

        # Store current value in history
        db.add(TrendHistory(
            user_id=user_id,
            test_name=test_name,
            value=value,
            report_date=report_date or "unknown",
            report_id=report_id,
        ))

        results.append({**test, **trend_info, "history": history})

    db.commit()
    return results


def generate_doctor_questions(
    abnormal_tests: List[Dict],
    trends: List[Dict],
) -> List[str]:
    """Use Gemini to generate relevant doctor questions."""
    if not abnormal_tests:
        return [
            "Are all my lab values within a healthy range for my age?",
            "When should I schedule my next routine blood test?",
        ]

    worsening = [t for t in trends if t.get("trend") == "worsening"]
    abnormal_names = [t["test_name"] for t in abnormal_tests]

    prompt = (
        f"{QUESTIONS_SYSTEM}\n\n"
        f"Lab report findings for a patient:\n\n"
        f"Abnormal values: {', '.join(abnormal_names)}\n"
        f"Worsening trends: {', '.join([t['test_name'] for t in worsening]) or 'None'}\n\n"
        f"Generate 4-5 specific questions this patient should ask their doctor."
    )

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.3,
                max_output_tokens=600,
            ),
        )
        text = response.text.strip()

        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip())

    except Exception as e:
        print(f"[TrendAgent] Gemini question generation error: {e}")
        return _fallback_questions(abnormal_tests, worsening)


def _fallback_questions(
    abnormal_tests: List[Dict],
    worsening: List[Dict],
) -> List[str]:
    questions = []
    for t in abnormal_tests[:3]:
        if t["status"] in ("HIGH", "CRITICAL"):
            questions.append(
                f"Why is my {t['test_name']} elevated, and what should I do about it?"
            )
        else:
            questions.append(
                f"Why is my {t['test_name']} low, and what does this mean for me?"
            )
    for t in worsening[:2]:
        questions.append(
            f"My {t['test_name']} has been getting worse across reports — should I be concerned?"
        )
    questions.append("Should I repeat any of these tests, and when?")
    return questions[:5]
