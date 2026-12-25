from typing import List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/appointments", tags=["Appointments"])

def validate_slot(db, doctor_id, day, at, exclude_id=None):
    if datetime.combine(day, at) <= datetime.now():
        raise HTTPException(status_code=400, detail="Choose a future appointment time")
    slots = db.query(models.DoctorAvailability).filter(
        models.DoctorAvailability.doctor_id == doctor_id,
        models.DoctorAvailability.day_of_week == day.strftime("%A"),
        models.DoctorAvailability.is_active == True,
    ).all()
    valid = any(
        slot.start_time <= at < slot.end_time
        and (datetime.combine(day, at) - datetime.combine(day, slot.start_time)).total_seconds() % 1800 == 0
        for slot in slots
    )
    if not valid:
        raise HTTPException(status_code=400, detail="Choose a time within the doctor's availability")
    query = db.query(models.Appointment).filter(
        models.Appointment.doctor_id == doctor_id,
        models.Appointment.appointment_date == day,
        models.Appointment.appointment_time == at,
        models.Appointment.status.in_([models.AppointmentStatus.pending, models.AppointmentStatus.approved, models.AppointmentStatus.rescheduled]),
    )
    if exclude_id is not None:
        query = query.filter(models.Appointment.id != exclude_id)
    if query.first():
        raise HTTPException(status_code=409, detail="This time has already been requested")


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
    doctor = db.query(models.Doctor).filter(models.Doctor.id == payload.doctor_id).with_for_update().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    if not patient or not doctor.user.is_active:
        raise HTTPException(status_code=404, detail="Patient or doctor unavailable")
    validate_slot(db, doctor.id, payload.appointment_date, payload.appointment_time)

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
        if not patient:
            return []
        q = q.filter(models.Appointment.patient_id == patient.id)
    elif current_user.role == models.RoleEnum.doctor:
        doctor = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
        if not doctor:
            return []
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
        if not doctor or appt.doctor_id != doctor.id:
            raise HTTPException(status_code=403, detail="Not your appointment")
        allowed = {
            models.AppointmentStatus.pending: {models.AppointmentStatus.approved, models.AppointmentStatus.rejected, models.AppointmentStatus.rescheduled},
            models.AppointmentStatus.approved: {models.AppointmentStatus.completed, models.AppointmentStatus.rescheduled},
            models.AppointmentStatus.rescheduled: {models.AppointmentStatus.approved, models.AppointmentStatus.completed, models.AppointmentStatus.rescheduled},
        }
        if payload.status not in allowed.get(appt.status, set()):
            raise HTTPException(status_code=409, detail="This status change is not allowed")
    if payload.status == models.AppointmentStatus.rescheduled:
        if payload.appointment_date is None or payload.appointment_time is None:
            raise HTTPException(status_code=400, detail="Provide a new date and time")
        db.query(models.Doctor).filter(models.Doctor.id == appt.doctor_id).with_for_update().first()
        validate_slot(db, appt.doctor_id, payload.appointment_date, payload.appointment_time, exclude_id=appt.id)
    elif payload.appointment_date is not None or payload.appointment_time is not None:
        raise HTTPException(status_code=400, detail="Date and time changes require rescheduling")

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
        if not patient or appt.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Not your appointment")
        if appt.status != models.AppointmentStatus.pending:
            raise HTTPException(status_code=409, detail="Only pending appointments can be cancelled")
    elif current_user.role != models.RoleEnum.admin:
        raise HTTPException(status_code=403, detail="You cannot cancel this appointment")

    appt.status = models.AppointmentStatus.cancelled
    db.commit()
    return None
