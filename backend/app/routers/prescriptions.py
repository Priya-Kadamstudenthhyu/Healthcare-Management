from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/prescriptions", tags=["Prescriptions"])


def _to_out(p: models.Prescription) -> schemas.PrescriptionOut:
    return schemas.PrescriptionOut(
        id=p.id,
        appointment_id=p.appointment_id,
        doctor_id=p.doctor_id,
        patient_id=p.patient_id,
        doctor_name=p.doctor.user.full_name if p.doctor and p.doctor.user else None,
        patient_name=p.patient.user.full_name if p.patient and p.patient.user else None,
        medications=p.medications,
        notes=p.notes,
        created_at=p.created_at,
    )


@router.post("", response_model=schemas.PrescriptionOut, status_code=201)
def create_prescription(
    payload: schemas.PrescriptionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.doctor)),
):
    doctor = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
    appt = db.query(models.Appointment).filter(models.Appointment.id == payload.appointment_id).first()
    
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.doctor_id != doctor.id:
        raise HTTPException(status_code=403, detail="Not your appointment")

    prescription = models.Prescription(
        appointment_id=payload.appointment_id,
        doctor_id=doctor.id,
        patient_id=appt.patient_id,
        medications=payload.medications,
        notes=payload.notes,
    )
    db.add(prescription)
    db.commit()
    db.refresh(prescription)
    return _to_out(prescription)


@router.get("/me", response_model=List[schemas.PrescriptionOut])
def my_prescriptions(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    q = db.query(models.Prescription).options(
        joinedload(models.Prescription.patient).joinedload(models.Patient.user),
        joinedload(models.Prescription.doctor).joinedload(models.Doctor.user),
    )
    if current_user.role == models.RoleEnum.patient:
        patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
        if patient:
            q = q.filter(models.Prescription.patient_id == patient.id)
        else:
            return []
    elif current_user.role == models.RoleEnum.doctor:
        doctor = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
        if doctor:
            q = q.filter(models.Prescription.doctor_id == doctor.id)
        else:
            return []

    prescriptions = q.order_by(models.Prescription.created_at.desc()).all()
    return [_to_out(p) for p in prescriptions]
