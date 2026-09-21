from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=schemas.Token, status_code=status.HTTP_201_CREATED)
def register(payload: schemas.UserRegister, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = models.User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=auth.hash_password(payload.password),
        role=payload.role,
        phone=payload.phone,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Create the matching role-specific profile row
    if payload.role == models.RoleEnum.doctor:
        profile = models.Doctor(
            user_id=user.id,
            specialization=payload.specialization or "General Physician",
            qualification=payload.qualification,
        )
        db.add(profile)
    elif payload.role == models.RoleEnum.patient:
        profile = models.Patient(user_id=user.id)
        db.add(profile)
    # admin role needs no extra profile table
    db.commit()

    token = auth.create_access_token({"sub": str(user.id), "role": user.role.value})
    return schemas.Token(
        access_token=token, role=user.role, user_id=user.id, full_name=user.full_name
    )


@router.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")
    if not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    token = auth.create_access_token({"sub": str(user.id), "role": user.role.value})
    return schemas.Token(
        access_token=token, role=user.role, user_id=user.id, full_name=user.full_name
    )


@router.get("/me", response_model=schemas.UserOut)
def get_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user
