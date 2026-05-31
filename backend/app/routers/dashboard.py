"""
Dashboard router
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.models import User, Report, TestResult, TrendHistory
from app.schemas.schemas import DashboardOut
from app.auth import get_current_user, require_admin

router = APIRouter()


@router.get("", response_model=DashboardOut)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Patient dashboard stats."""
    total_reports = db.query(Report).filter(Report.user_id == current_user.id).count()

    latest = (
        db.query(Report)
        .filter(Report.user_id == current_user.id, Report.status == "done")
        .order_by(Report.uploaded_at.desc())
        .first()
    )

    abnormal_count = 0
    critical_count = 0

    if latest:
        abnormal_count = sum(1 for t in latest.test_results if t.status != "NORMAL")
        critical_count = sum(1 for t in latest.test_results if t.severity in ("SEVERE", "CRITICAL"))

    # Count tests that are genuinely improving across all history for this user
    # A test is "improving" if its last two recorded values show improvement
    from app.agents.trend_agent import HIGHER_IS_BETTER
    improving_count = 0
    history_by_test: dict = {}
    for row in (
        db.query(TrendHistory)
        .filter(TrendHistory.user_id == current_user.id)
        .order_by(TrendHistory.test_name, TrendHistory.report_date)
        .all()
    ):
        history_by_test.setdefault(row.test_name, []).append(row.value)

    for test_name, values in history_by_test.items():
        if len(values) >= 2:
            prev, curr = values[-2], values[-1]
            if prev == 0:
                continue
            pct = (curr - prev) / abs(prev) * 100
            if abs(pct) < 5:
                continue
            higher_is_better = test_name.lower() in HIGHER_IS_BETTER
            if (higher_is_better and pct > 0) or (not higher_is_better and pct < 0):
                improving_count += 1

    return DashboardOut(
        total_reports=total_reports,
        abnormal_count=abnormal_count,
        critical_count=critical_count,
        improving_count=improving_count,
        latest_report=latest,
    )


@router.get("/admin")
def admin_dashboard(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin-only dashboard stats."""
    total_users = db.query(User).count()
    total_reports = db.query(Report).count()
    processed = db.query(Report).filter(Report.status == "done").count()

    # Most common abnormalities
    common_abnormal = (
        db.query(TestResult.test_name, func.count(TestResult.id).label("count"))
        .filter(TestResult.status != "NORMAL")
        .group_by(TestResult.test_name)
        .order_by(func.count(TestResult.id).desc())
        .limit(10)
        .all()
    )

    return {
        "total_users": total_users,
        "total_reports": total_reports,
        "processed_reports": processed,
        "most_common_abnormalities": [{"test_name": r[0], "count": r[1]} for r in common_abnormal],
    }
