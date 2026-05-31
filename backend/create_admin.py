"""
Helper script to create an admin user.
Run from the backend directory:
    python create_admin.py
"""
import sys
import os

# Make sure we can import the app
sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal, engine, Base
from app.models.models import User
from app.auth import hash_password
from app.medical_reference import seed_medical_reference

Base.metadata.create_all(bind=engine)

def create_admin():
    print("\n=== HealthLens AI — Create Admin User ===\n")
    name  = input("Admin name:     ").strip() or "Admin"
    email = input("Admin email:    ").strip()
    pw    = input("Admin password: ").strip()

    if not email or not pw:
        print("[ERROR] Email and password are required.")
        return

    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            print(f"[ERROR] A user with email '{email}' already exists.")
            return

        admin = User(
            name=name,
            email=email,
            password_hash=hash_password(pw),
            role="admin",
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)

        seed_medical_reference(db)

        print(f"\n[OK] Admin '{name}' ({email}) created with ID={admin.id}")
        print("     Medical reference data seeded.")
        print("     You can now login at http://localhost:5173/login\n")
    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
