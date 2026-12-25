"""Provision a verified staff account from a trusted server shell."""
import argparse
from getpass import getpass

from pydantic import TypeAdapter, EmailStr
from sqlalchemy.exc import IntegrityError

from app import auth, models
from app.database import SessionLocal


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--role", choices=["doctor", "admin"], required=True)
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--specialization", default="General Physician")
    args = parser.parse_args()
    email = str(TypeAdapter(EmailStr).validate_python(args.email)).lower()
    password = getpass("Password (at least 8 characters): ")
    if len(password) < 8 or len(password) > 128 or password != getpass("Confirm password: "):
        parser.error("Passwords must match and contain 8–128 characters")
    if not 2 <= len(args.name.strip()) <= 150:
        parser.error("Name must contain 2–150 characters")
    db = SessionLocal()
    try:
        user = models.User(full_name=args.name.strip(), email=email,
                           hashed_password=auth.hash_password(password),
                           role=models.RoleEnum(args.role), is_active=True)
        db.add(user)
        db.flush()
        if args.role == "doctor":
            db.add(models.Doctor(user_id=user.id, specialization=args.specialization))
        db.commit()
        print("Staff account created.")
    except IntegrityError:
        db.rollback()
        parser.error("Account already exists or could not be created")
    finally:
        db.close()


if __name__ == "__main__":
    main()
