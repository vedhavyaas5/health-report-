"""
SQLAlchemy ORM Models
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from app.database import Base


class UserRole(str, enum.Enum):
    patient = "patient"
    admin = "admin"


class TestStatus(str, enum.Enum):
    NORMAL = "NORMAL"
    HIGH = "HIGH"
    LOW = "LOW"
    CRITICAL = "CRITICAL"


class TestSeverity(str, enum.Enum):
    NORMAL = "NORMAL"
    MILD = "MILD"
    MODERATE = "MODERATE"
    SEVERE = "SEVERE"
    CRITICAL = "CRITICAL"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    age = Column(Integer, nullable=True)
    gender = Column(String(20), nullable=True)
    role = Column(String(20), default="patient")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    reports = relationship("Report", back_populates="user", cascade="all, delete")
    trend_history = relationship("TrendHistory", back_populates="user", cascade="all, delete")


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String(255), nullable=False)          # stored UUID name
    original_name = Column(String(255), nullable=False)     # original upload name
    lab_name = Column(String(200), nullable=True)
    report_date = Column(String(50), nullable=True)
    status = Column(String(50), default="processing")       # processing, done, error
    ai_summary = Column(Text, nullable=True)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="reports")
    test_results = relationship("TestResult", back_populates="report", cascade="all, delete")


class TestResult(Base):
    __tablename__ = "test_results"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False)
    test_name = Column(String(200), nullable=False)
    value = Column(Float, nullable=False)
    unit = Column(String(50), nullable=True)
    reference_min = Column(Float, nullable=True)
    reference_max = Column(Float, nullable=True)
    status = Column(String(20), default="NORMAL")   # NORMAL, HIGH, LOW, CRITICAL
    severity = Column(String(20), default="NORMAL")  # NORMAL, MILD, MODERATE, SEVERE, CRITICAL
    explanation = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    report = relationship("Report", back_populates="test_results")


class TrendHistory(Base):
    __tablename__ = "trend_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    test_name = Column(String(200), nullable=False)
    value = Column(Float, nullable=False)
    unit = Column(String(50), nullable=True)
    report_date = Column(String(50), nullable=False)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="trend_history")


class MedicalReference(Base):
    __tablename__ = "medical_reference"

    id = Column(Integer, primary_key=True, index=True)
    test_name = Column(String(200), unique=True, nullable=False)
    normal_min = Column(Float, nullable=True)
    normal_max = Column(Float, nullable=True)
    unit = Column(String(50), nullable=True)
    description = Column(Text, nullable=True)
    severity_mild_threshold = Column(Float, nullable=True)    # % deviation for MILD
    severity_moderate_threshold = Column(Float, nullable=True) # % deviation for MODERATE
    severity_severe_threshold = Column(Float, nullable=True)   # % deviation for SEVERE
