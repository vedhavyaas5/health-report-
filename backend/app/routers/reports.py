"""
Reports router – upload, list, detail, summary, trends, doctor questions, chat
"""
import os
import uuid
import json
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Report, TestResult, TrendHistory, MedicalReference
from app.schemas.schemas import ReportOut, SummaryOut, TrendOut, DoctorQuestionsOut, TrendPoint
from app.auth import get_current_user
from app.config import settings

from app.agents.parser_agent import run_parser_agent
from app.agents.abnormality_agent import run_abnormality_agent
from app.agents.explainer_agent import run_explainer_agent
from app.agents.trend_agent import run_trend_agent, generate_doctor_questions
from app.agents.summary_agent import generate_patient_summary

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}


def _allowed(filename: str) -> bool:
    return Path(filename).suffix.lower() in ALLOWED_EXTENSIONS


def _get_reference(db: Session, test_name: str):
    """Look up reference range from DB, case-insensitive partial match."""
    return db.query(MedicalReference).filter(
        MedicalReference.test_name.ilike(f"%{test_name}%")
    ).first()


def _process_report(report_id: int, filepath: str, db_url: str):
    """
    Background task: runs all 4 AI agents and stores results.
    Uses its own DB session to avoid threading issues.
    """
    from app.database import SessionLocal
    db = SessionLocal()
    try:
        report = db.query(Report).filter(Report.id == report_id).first()
        if not report:
            return

        # ── Agent 1: Parse ─────────────────────────────────────────────────────
        parsed = run_parser_agent(filepath)
        report.lab_name = parsed.get("lab_name", "")
        report.report_date = parsed.get("report_date", "")
        db.commit()

        raw_tests = parsed.get("tests", [])

        # Enrich with DB reference ranges where parser didn't find them
        for t in raw_tests:
            if t.get("reference_min") is None or t.get("reference_max") is None:
                ref = _get_reference(db, t["test_name"])
                if ref:
                    t["reference_min"] = t.get("reference_min") or ref.normal_min
                    t["reference_max"] = t.get("reference_max") or ref.normal_max
                    if not t.get("unit"):
                        t["unit"] = ref.unit

        # ── Agent 2: Abnormality Detection ─────────────────────────────────────
        classified = run_abnormality_agent(raw_tests)
        abnormal = [t for t in classified if t["status"] != "NORMAL"]

        # ── Agent 3: Explanation ───────────────────────────────────────────────
        explanations = run_explainer_agent(abnormal)

        # ── Agent 4: Trends ────────────────────────────────────────────────────
        trends = run_trend_agent(
            user_id=report.user_id,
            current_tests=classified,
            report_date=report.report_date or "",
            report_id=report.id,
            db=db,
        )

        # ── Summary ────────────────────────────────────────────────────────────
        summary = generate_patient_summary(classified, trends, explanations)

        # ── Store TestResults ──────────────────────────────────────────────────
        for t in classified:
            db.add(TestResult(
                report_id=report.id,
                test_name=t["test_name"],
                value=t.get("value"),
                unit=t.get("unit"),
                reference_min=t.get("reference_min"),
                reference_max=t.get("reference_max"),
                status=t["status"],
                severity=t["severity"],
                explanation=explanations.get(t["test_name"]),
            ))

        report.ai_summary = json.dumps(summary)
        report.status = "done"
        db.commit()

    except Exception as e:
        try:
            report = db.query(Report).filter(Report.id == report_id).first()
            if report:
                report.status = "error"
                report.ai_summary = json.dumps({"error": str(e)})
                db.commit()
        except Exception:
            pass
        print(f"[ProcessReport] Error for report {report_id}: {e}")
    finally:
        db.close()


# ── Endpoints ──────────────────────────────────────────────────────────────────

@router.post("/upload", response_model=ReportOut, status_code=201)
async def upload_report(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upload a lab report (PDF/JPG/PNG). Processing runs in background."""
    if not _allowed(file.filename):
        raise HTTPException(status_code=400, detail="File type not allowed. Use PDF, JPG, or PNG.")

    content = await file.read()
    if len(content) > settings.max_file_size:
        raise HTTPException(status_code=413, detail="File too large. Max 20 MB.")

    # Save to disk
    ext = Path(file.filename).suffix.lower()
    unique_name = f"{uuid.uuid4().hex}{ext}"
    save_path = os.path.join(settings.UPLOAD_DIR, unique_name)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    with open(save_path, "wb") as f:
        f.write(content)

    # Create DB record
    report = Report(
        user_id=current_user.id,
        filename=unique_name,
        original_name=file.filename,
        status="processing",
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    # Kick off background processing with its own DB session
    background_tasks.add_task(_process_report, report.id, save_path, settings.DATABASE_URL)

    return report


@router.get("", response_model=List[ReportOut])
def list_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Report)
        .filter(Report.user_id == current_user.id)
        .order_by(Report.uploaded_at.desc())
        .all()
    )


@router.get("/{report_id}", response_model=ReportOut)
def get_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(
        Report.id == report_id, Report.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.get("/{report_id}/summary", response_model=SummaryOut)
def get_summary(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(
        Report.id == report_id, Report.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.status == "processing":
        raise HTTPException(status_code=202, detail="Report is still being processed")
    if not report.ai_summary:
        raise HTTPException(status_code=404, detail="Summary not available")

    summary_data = json.loads(report.ai_summary)
    if "error" in summary_data:
        raise HTTPException(status_code=500, detail=f"Processing error: {summary_data['error']}")
    return summary_data


@router.get("/{report_id}/trends", response_model=List[TrendOut])
def get_trends(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(
        Report.id == report_id, Report.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    results = []
    for tr in report.test_results:
        history = (
            db.query(TrendHistory)
            .filter(
                TrendHistory.user_id == current_user.id,
                TrendHistory.test_name == tr.test_name
            )
            .order_by(TrendHistory.report_date)
            .all()
        )
        points = [
            TrendPoint(report_date=h.report_date, value=h.value, report_id=h.report_id)
            for h in history
        ]

        if len(points) >= 2:
            prev = points[-2].value
            curr = points[-1].value
            pct = round((curr - prev) / abs(prev) * 100, 1) if prev != 0 else 0
            trend = "stable" if abs(pct) < 5 else ("worsening" if pct > 0 else "improving")
        else:
            pct = None
            trend = "stable"

        results.append(TrendOut(
            test_name=tr.test_name,
            points=points,
            trend=trend,
            pct_change=pct,
        ))

    return results


@router.get("/{report_id}/doctor-questions", response_model=DoctorQuestionsOut)
def get_doctor_questions(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(
        Report.id == report_id, Report.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    abnormal = [
        {
            "test_name": tr.test_name,
            "value": tr.value,
            "unit": tr.unit,
            "status": tr.status,
            "severity": tr.severity,
        }
        for tr in report.test_results if tr.status != "NORMAL"
    ]

    history_tests = (
        db.query(TrendHistory)
        .filter(TrendHistory.user_id == current_user.id)
        .all()
    )
    trend_dict = {}
    for h in history_tests:
        trend_dict.setdefault(h.test_name, []).append(h.value)

    trends = [
        {
            "test_name": k,
            "trend": "worsening" if len(v) > 1 and v[-1] > v[0] else "stable",
        }
        for k, v in trend_dict.items()
    ]

    questions = generate_doctor_questions(abnormal, trends)
    return DoctorQuestionsOut(questions=questions)


# ── Chat endpoint ──────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    reply: str

@router.post("/{report_id}/chat", response_model=ChatResponse)
def chat_with_report(
    report_id: int,
    body: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Ask a plain-language question about a specific report. Powered by Gemini."""
    report = db.query(Report).filter(
        Report.id == report_id, Report.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.status != "done":
        raise HTTPException(status_code=400, detail="Report is not yet processed")

    # Build context from test results
    results_text = "\n".join(
        f"- {tr.test_name}: {tr.value} {tr.unit or ''} [{tr.status}]"
        + (f" (ref: {tr.reference_min}–{tr.reference_max})" if tr.reference_min is not None else "")
        for tr in report.test_results
    )

    system_prompt = """You are a helpful, compassionate health assistant explaining lab results to a patient.

Rules:
- Answer ONLY based on the provided lab results
- Use simple, non-technical language
- NEVER diagnose any disease or condition
- NEVER recommend specific medications or treatments
- Always encourage consulting a doctor for medical advice
- Keep answers concise (2-4 sentences)
- Be reassuring but honest"""

    user_prompt = f"""Lab Report Results:
{results_text}

Patient's question: {body.message}"""

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=f"{system_prompt}\n\n{user_prompt}",
            config=types.GenerateContentConfig(
                temperature=0.4,
                max_output_tokens=300,
            ),
        )
        reply = response.text.strip()
    except Exception as e:
        reply = (
            "I'm sorry, I couldn't generate a response right now. "
            "Please review your results with your doctor for personalized guidance."
        )
        print(f"[ChatAgent] Gemini error: {e}")

    return ChatResponse(reply=reply)


@router.delete("/{report_id}", status_code=204)
def delete_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(
        Report.id == report_id, Report.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    filepath = os.path.join(settings.UPLOAD_DIR, report.filename)
    if os.path.exists(filepath):
        os.remove(filepath)

    db.query(TrendHistory).filter(TrendHistory.report_id == report_id).delete()
    db.delete(report)
    db.commit()
