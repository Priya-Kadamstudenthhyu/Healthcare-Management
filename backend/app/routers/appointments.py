from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/appointments", tags=["Appointments"])


def _to_out(a: models.Appointment) -> schemas.AppointmentOut:
    return schemas.AppointmentOut(
        id=a.id,
        patient_id=a.patient_id,
        doctor_id=a.doctor_id,
        patient_name=a.patient.user.full_name if a.patient else None,
        doctor_name=a.doctor.user.full_name if a.doctor else None,
        appointment_date=a.appointment_date,
        appointment_time=a.appointment_time,
        reason=a.reason,
        status=a.status,
        doctor_notes=a.doctor_notes,
        created_at=a.created_at,
    )


@router.post("", response_model=schemas.AppointmentOut, status_code=201)
def request_appointment(
    payload: schemas.AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.patient)),
):
    patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
    doctor = db.query(models.Doctor).filter(models.Doctor.id == payload.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    appt = models.Appointment(
        patient_id=patient.id,
        doctor_id=payload.doctor_id,
        appointment_date=payload.appointment_date,
        appointment_time=payload.appointment_time,
        reason=payload.reason,
        status=models.AppointmentStatus.pending,
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return _to_out(appt)


@router.get("/me", response_model=List[schemas.AppointmentOut])
def my_appointments(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Returns the caller's own appointments — patient or doctor view."""
    q = db.query(models.Appointment).options(
        joinedload(models.Appointment.patient).joinedload(models.Patient.user),
        joinedload(models.Appointment.doctor).joinedload(models.Doctor.user),
    )
    if current_user.role == models.RoleEnum.patient:
        patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
        q = q.filter(models.Appointment.patient_id == patient.id)
    elif current_user.role == models.RoleEnum.doctor:
        doctor = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
        q = q.filter(models.Appointment.doctor_id == doctor.id)
    # admin sees all
    appts = q.order_by(models.Appointment.appointment_date.desc()).all()
    return [_to_out(a) for a in appts]


@router.get("", response_model=List[schemas.AppointmentOut])
def all_appointments(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_roles(models.RoleEnum.admin)),
):
    appts = (
        db.query(models.Appointment)
        .options(
            joinedload(models.Appointment.patient).joinedload(models.Patient.user),
            joinedload(models.Appointment.doctor).joinedload(models.Doctor.user),
        )
        .order_by(models.Appointment.appointment_date.desc())
        .all()
    )
    return [_to_out(a) for a in appts]


@router.patch("/{appointment_id}/status", response_model=schemas.AppointmentOut)
def update_appointment_status(
    appointment_id: int,
    payload: schemas.AppointmentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        auth.require_roles(models.RoleEnum.doctor, models.RoleEnum.admin)
    ),
):
    """Doctors approve/reject/complete requests for their own appointments; admins can override any."""
    appt = db.query(models.Appointment).filter(models.Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if current_user.role == models.RoleEnum.doctor:
        doctor = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
        if appt.doctor_id != doctor.id:
            raise HTTPException(status_code=403, detail="Not your appointment")

    appt.status = payload.status
    if payload.appointment_date is not None:
        appt.appointment_date = payload.appointment_date
    if payload.appointment_time is not None:
        appt.appointment_time = payload.appointment_time
    if payload.doctor_notes is not None:
        appt.doctor_notes = payload.doctor_notes

    db.commit()
    db.refresh(appt)
    return _to_out(appt)


@router.delete("/{appointment_id}", status_code=204)
def cancel_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Patients can cancel their own pending appointment; admins can cancel any."""
    appt = db.query(models.Appointment).filter(models.Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if current_user.role == models.RoleEnum.patient:
        patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
        if appt.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Not your appointment")

    appt.status = models.AppointmentStatus.cancelled
    db.commit()
    return None
