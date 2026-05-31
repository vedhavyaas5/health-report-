"""
Agent 2 – Abnormality Detector Agent
Classifies each test result as LOW / NORMAL / HIGH / CRITICAL
and assigns a severity level.
"""
from typing import List, Dict, Optional


# Severity thresholds (how far outside range as a fraction)
MILD_THRESHOLD = 0.10       # within 10% outside range
MODERATE_THRESHOLD = 0.25   # within 25%
SEVERE_THRESHOLD = 0.50     # within 50%
# Beyond 50% = CRITICAL


def _severity_label(value: float, ref_min: float, ref_max: float, status: str) -> str:
    """Compute severity based on how far outside the reference range the value is."""
    if status == "NORMAL":
        return "NORMAL"

    ref_range = ref_max - ref_min if ref_max > ref_min else 1.0

    if status == "HIGH":
        deviation = (value - ref_max) / ref_range
    else:  # LOW
        deviation = (ref_min - value) / ref_range

    if deviation <= MILD_THRESHOLD:
        return "MILD"
    elif deviation <= MODERATE_THRESHOLD:
        return "MODERATE"
    elif deviation <= SEVERE_THRESHOLD:
        return "SEVERE"
    else:
        return "CRITICAL"


def classify_test(
    value: float,
    ref_min: Optional[float],
    ref_max: Optional[float],
) -> Dict[str, str]:
    """
    Returns {"status": ..., "severity": ...} for a single test.
    """
    if ref_min is None and ref_max is None:
        return {"status": "NORMAL", "severity": "NORMAL"}

    if ref_min is not None and value < ref_min:
        status = "LOW"
    elif ref_max is not None and value > ref_max:
        status = "HIGH"
    else:
        return {"status": "NORMAL", "severity": "NORMAL"}

    # Safety: use 0 as fallback min if not provided
    safe_min = ref_min if ref_min is not None else 0.0
    safe_max = ref_max if ref_max is not None else value * 2

    severity = _severity_label(value, safe_min, safe_max, status)

    # Upgrade to CRITICAL if severity is CRITICAL
    if severity == "CRITICAL":
        status = "CRITICAL"

    return {"status": status, "severity": severity}


def run_abnormality_agent(tests: List[Dict]) -> List[Dict]:
    """
    Takes a list of parsed tests (with value, reference_min, reference_max)
    and returns the same list enriched with status and severity.
    """
    results = []
    for test in tests:
        value = test.get("value")
        ref_min = test.get("reference_min")
        ref_max = test.get("reference_max")

        if value is None:
            classification = {"status": "NORMAL", "severity": "NORMAL"}
        else:
            classification = classify_test(float(value), ref_min, ref_max)

        results.append({**test, **classification})

    return results
