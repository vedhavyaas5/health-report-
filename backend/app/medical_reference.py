"""
Medical Reference Data – seeded into DB on first run
"""

MEDICAL_REFERENCE = [
    {"test_name": "Hemoglobin",        "normal_min": 12.0, "normal_max": 16.0, "unit": "g/dL"},
    {"test_name": "HbA1c",             "normal_min": 4.0,  "normal_max": 5.7,  "unit": "%"},
    {"test_name": "Glucose (Fasting)", "normal_min": 70.0, "normal_max": 100.0,"unit": "mg/dL"},
    {"test_name": "Glucose",           "normal_min": 70.0, "normal_max": 100.0,"unit": "mg/dL"},
    {"test_name": "Cholesterol",       "normal_min": 0.0,  "normal_max": 200.0,"unit": "mg/dL"},
    {"test_name": "Triglycerides",     "normal_min": 0.0,  "normal_max": 150.0,"unit": "mg/dL"},
    {"test_name": "HDL",               "normal_min": 40.0, "normal_max": 80.0, "unit": "mg/dL"},
    {"test_name": "LDL",               "normal_min": 0.0,  "normal_max": 100.0,"unit": "mg/dL"},
    {"test_name": "Vitamin D",         "normal_min": 30.0, "normal_max": 100.0,"unit": "ng/mL"},
    {"test_name": "Vitamin B12",       "normal_min": 200.0,"normal_max": 900.0,"unit": "pg/mL"},
    {"test_name": "Creatinine",        "normal_min": 0.6,  "normal_max": 1.2,  "unit": "mg/dL"},
    {"test_name": "TSH",               "normal_min": 0.5,  "normal_max": 4.5,  "unit": "mIU/L"},
    {"test_name": "WBC",               "normal_min": 4.0,  "normal_max": 11.0, "unit": "10³/µL"},
    {"test_name": "Platelets",         "normal_min": 150.0,"normal_max": 400.0,"unit": "10³/µL"},
    {"test_name": "Uric Acid",         "normal_min": 3.5,  "normal_max": 7.2,  "unit": "mg/dL"},
    {"test_name": "ALT",               "normal_min": 7.0,  "normal_max": 56.0, "unit": "U/L"},
    {"test_name": "AST",               "normal_min": 10.0, "normal_max": 40.0, "unit": "U/L"},
    {"test_name": "Sodium",            "normal_min": 136.0,"normal_max": 145.0,"unit": "mEq/L"},
    {"test_name": "Potassium",         "normal_min": 3.5,  "normal_max": 5.0,  "unit": "mEq/L"},
    {"test_name": "Iron",              "normal_min": 60.0, "normal_max": 170.0,"unit": "µg/dL"},
]


def seed_medical_reference(db):
    """Insert reference data if table is empty."""
    from app.models.models import MedicalReference
    if db.query(MedicalReference).count() == 0:
        for item in MEDICAL_REFERENCE:
            db.add(MedicalReference(**item))
        db.commit()
