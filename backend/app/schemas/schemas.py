"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime


# ── Auth ───────────────────────────────────────────────────────────────────────
class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6)
    age: Optional[int] = None
    gender: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    age: Optional[int] = None
    gender: Optional[str] = None
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


# ── Reports ────────────────────────────────────────────────────────────────────
class TestResultOut(BaseModel):
    id: int
    test_name: str
    value: Optional[float] = None
    unit: Optional[str] = None
    reference_min: Optional[float] = None
    reference_max: Optional[float] = None
    status: str
    severity: str
    explanation: Optional[str] = None

    model_config = {"from_attributes": True}


class ReportOut(BaseModel):
    id: int
    user_id: int
    filename: str
    original_name: str
    lab_name: Optional[str] = None
    report_date: Optional[str] = None
    uploaded_at: datetime
    status: str
    ai_summary: Optional[str] = None
    test_results: List[TestResultOut] = []

    model_config = {"from_attributes": True}


class TrendPoint(BaseModel):
    report_date: str
    value: float
    report_id: Optional[int] = None


class TrendOut(BaseModel):
    test_name: str
    points: List[TrendPoint]
    trend: str  # improving | worsening | stable
    pct_change: Optional[float] = None


class DoctorQuestionsOut(BaseModel):
    questions: List[str]


class SummaryOut(BaseModel):
    overall: str
    abnormal_count: int
    normal_count: int
    critical_count: int
    key_findings: List[str] = []
    improving: List[str] = []
    worsening: List[str] = []
    disclaimer: str


# ── Dashboard ──────────────────────────────────────────────────────────────────
class DashboardOut(BaseModel):
    total_reports: int
    abnormal_count: int
    critical_count: int
    improving_count: int
    latest_report: Optional[ReportOut] = None
