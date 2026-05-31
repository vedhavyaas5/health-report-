"""
Agent 1 – Report Parser Agent
Extracts structured test data from PDF/image lab reports using
pdfplumber (digital PDFs) and EasyOCR (scanned images).
"""
import re
import json
import pdfplumber
from pathlib import Path
from typing import List, Dict, Optional


# ── Regex patterns for common lab report layouts ───────────────────────────────
# Matches lines like:  Hemoglobin    11.2    g/dL    12.0 - 16.0
RESULT_PATTERN = re.compile(
    r"([A-Za-z][A-Za-z0-9 \(\)/\-\.]+?)\s+"   # test name
    r"([\d]+\.?[\d]*)\s+"                        # value
    r"([a-zA-Z%µ³/]+)?\s*"                       # unit (optional)
    r"([\d]+\.?[\d]*)\s*[-–to]+\s*([\d]+\.?[\d]*)",  # reference range
    re.MULTILINE,
)

# Simpler pattern for lines without explicit reference ranges
SIMPLE_PATTERN = re.compile(
    r"([A-Za-z][A-Za-z0-9 \(\)/\-\.]+?)\s+([\d]+\.?[\d]*)\s+([a-zA-Z%µ³/]+)",
    re.MULTILINE,
)


def extract_from_pdf(filepath: str) -> Dict:
    """Extract text from digital PDF using pdfplumber."""
    full_text = ""
    lab_name = ""
    report_date = ""

    with pdfplumber.open(filepath) as pdf:
        for i, page in enumerate(pdf.pages):
            text = page.extract_text() or ""
            full_text += text + "\n"
            if i == 0:
                # Try to grab lab name (usually first non-empty line)
                lines = [l.strip() for l in text.split("\n") if l.strip()]
                if lines:
                    lab_name = lines[0]

    # Extract date
    date_match = re.search(r"(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2})", full_text)
    if date_match:
        report_date = date_match.group(1)

    return {
        "text": full_text,
        "lab_name": lab_name,
        "report_date": report_date,
    }


def extract_from_image(filepath: str) -> Dict:
    """Extract text from image/scanned report using EasyOCR."""
    try:
        import easyocr
        reader = easyocr.Reader(["en"], gpu=False, verbose=False)
        results = reader.readtext(filepath, detail=0, paragraph=True)
        full_text = "\n".join(results)
    except Exception as e:
        full_text = f"OCR error: {e}"

    date_match = re.search(r"(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})", full_text)
    lines = [l.strip() for l in full_text.split("\n") if l.strip()]

    return {
        "text": full_text,
        "lab_name": lines[0] if lines else "Unknown Lab",
        "report_date": date_match.group(1) if date_match else "",
    }


def parse_tests_from_text(text: str) -> List[Dict]:
    """
    Parse test name, value, unit, and reference range from raw text.
    Returns a list of normalized test dicts.
    """
    tests = []
    seen_names = set()

    # First pass – full pattern with reference range
    for match in RESULT_PATTERN.finditer(text):
        name = match.group(1).strip()
        try:
            value = float(match.group(2))
            ref_min = float(match.group(4))
            ref_max = float(match.group(5))
        except (ValueError, TypeError):
            continue

        unit = (match.group(3) or "").strip()

        if name.lower() in seen_names or len(name) < 2:
            continue
        seen_names.add(name.lower())

        tests.append({
            "test_name": name,
            "value": value,
            "unit": unit,
            "reference_min": ref_min,
            "reference_max": ref_max,
        })

    return tests


def run_parser_agent(filepath: str) -> Dict:
    """
    Main entry point for the Report Parser Agent.
    Returns structured data with metadata and list of parsed tests.
    """
    ext = Path(filepath).suffix.lower()

    if ext == ".pdf":
        extracted = extract_from_pdf(filepath)
    elif ext in [".jpg", ".jpeg", ".png", ".bmp", ".tiff"]:
        extracted = extract_from_image(filepath)
    else:
        return {"error": f"Unsupported file type: {ext}", "tests": []}

    tests = parse_tests_from_text(extracted["text"])

    return {
        "lab_name": extracted["lab_name"],
        "report_date": extracted["report_date"],
        "raw_text": extracted["text"][:2000],  # store first 2000 chars
        "tests": tests,
    }
