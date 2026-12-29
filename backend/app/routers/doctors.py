from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/doctors", tags=["Doctors"])


def _to_doctor_out(doc: models.Doctor) -> schemas.DoctorOut:
    return schemas.DoctorOut(
        id=doc.id,
        user_id=doc.user_id,
        full_name=doc.user.full_name,
        email=doc.user.email,
        phone=doc.user.phone,
        specialization=doc.specialization,
        qualification=doc.qualification,
        experience_years=doc.experience_years,
        consultation_fee=doc.consultation_fee,
        bio=doc.bio,
    )


@router.get("", response_model=List[schemas.DoctorOut])
def list_doctors(
    specialization: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Doctor discovery — any authenticated user (typically patients) can browse."""
    query = db.query(models.Doctor).join(models.Doctor.user).filter(models.User.is_active == True).options(joinedload(models.Doctor.user))
    if specialization:
        query = query.filter(models.Doctor.specialization.ilike(f"%{specialization}%"))
    return [_to_doctor_out(d) for d in query.all()]


@router.get("/me", response_model=schemas.DoctorOut)
def get_my_doctor_profile(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.doctor)),
):
    doc = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    return _to_doctor_out(doc)


@router.put("/me", response_model=schemas.DoctorOut)
def update_my_doctor_profile(
    payload: schemas.DoctorProfileUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.doctor)),
):
    doc = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    data = payload.dict(exclude_unset=True)
    if "phone" in data:
        current_user.phone = data.pop("phone")
    for field, value in data.items():
        setattr(doc, field, value)

    db.commit()
    db.refresh(doc)
    return _to_doctor_out(doc)


@router.get("/{doctor_id}", response_model=schemas.DoctorOut)
def get_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    doc = db.query(models.Doctor).filter(models.Doctor.id == doctor_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return _to_doctor_out(doc)


# ---------- Availability ----------

@router.post("/me/availability", response_model=schemas.AvailabilityOut, status_code=201)
def add_availability(
    payload: schemas.AvailabilityCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.doctor)),
):
    doc = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    if payload.end_time <= payload.start_time or payload.day_of_week not in (
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    ):
        raise HTTPException(status_code=400, detail="Choose a valid day and time range")
    slot = models.DoctorAvailability(doctor_id=doc.id, **payload.dict())
    db.add(slot)
    db.commit()
    db.refresh(slot)
    return slot


@router.get("/me/availability", response_model=List[schemas.AvailabilityOut])
def list_my_availability(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.doctor)),
):
    doc = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
    return doc.availability_slots


@router.delete("/me/availability/{slot_id}", status_code=204)
def delete_availability(
    slot_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.doctor)),
):
    doc = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
    slot = (
        db.query(models.DoctorAvailability)
        .filter(
            models.DoctorAvailability.id == slot_id,
            models.DoctorAvailability.doctor_id == doc.id,
        )
        .first()
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Availability slot not found")
    db.delete(slot)
    db.commit()
    return None


@router.get("/{doctor_id}/availability", response_model=List[schemas.AvailabilityOut])
def list_doctor_availability(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Patients use this to see when a doctor is open before booking."""
    slots = (
        db.query(models.DoctorAvailability)
        .filter(
            models.DoctorAvailability.doctor_id == doctor_id,
            models.DoctorAvailability.is_active == True,  # noqa: E712
        )
        .all()
    )
    return slots
