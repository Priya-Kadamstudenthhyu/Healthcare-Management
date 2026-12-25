from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/patients", tags=["Patients"])


def _to_patient_out(p: models.Patient) -> schemas.PatientOut:
    return schemas.PatientOut(
        id=p.id,
        user_id=p.user_id,
        full_name=p.user.full_name,
        email=p.user.email,
        phone=p.user.phone,
        date_of_birth=p.date_of_birth,
        gender=p.gender,
        address=p.address,
        blood_group=p.blood_group,
        medical_history=p.medical_history,
    )


@router.get("/me", response_model=schemas.PatientOut)
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.patient)),
):
    patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")
    return _to_patient_out(patient)


@router.put("/me", response_model=schemas.PatientOut)
def update_my_profile(
    payload: schemas.PatientProfileUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.patient)),
):
    patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    data = payload.dict(exclude_unset=True)
    if "phone" in data:
        current_user.phone = data.pop("phone")
    for field, value in data.items():
        setattr(patient, field, value)

    db.commit()
    db.refresh(patient)
    return _to_patient_out(patient)


@router.get("", response_model=List[schemas.PatientOut])
def list_patients(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        auth.require_roles(models.RoleEnum.admin, models.RoleEnum.doctor)
    ),
):
    """Doctors can access charts only for patients assigned to them."""
    query = db.query(models.Patient)
    if current_user.role == models.RoleEnum.doctor:
        doctor = current_user.doctor_profile
        if not doctor:
            return []
        query = query.filter(models.Patient.appointments.any(models.Appointment.doctor_id == doctor.id))
    return [_to_patient_out(p) for p in query.all()]
