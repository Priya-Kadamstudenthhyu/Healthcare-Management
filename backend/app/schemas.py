from datetime import date, time, datetime
from typing import Optional, List

from pydantic import BaseModel, Field, EmailStr, field_validator

from .models import RoleEnum, AppointmentStatus


def validate_local_minutes(value):
    if value is not None and (value.tzinfo is not None or value.second or value.microsecond):
        raise ValueError("Use local time in whole minutes")
    return value


# ---------- Auth ----------

class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: RoleEnum
    phone: Optional[str] = Field(default=None, max_length=20)
    # doctor-only optional fields at signup
    specialization: Optional[str] = None
    qualification: Optional[str] = None


class UserLogin(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: RoleEnum
    user_id: int
    full_name: str


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: RoleEnum
    phone: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True


# ---------- Doctor ----------

class DoctorProfileUpdate(BaseModel):
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: Optional[int] = None
    consultation_fee: Optional[int] = None
    bio: Optional[str] = None
    phone: Optional[str] = None


class DoctorOut(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    specialization: str
    qualification: Optional[str] = None
    experience_years: int
    consultation_fee: int
    bio: Optional[str] = None

    class Config:
        from_attributes = True


class AvailabilityCreate(BaseModel):
    day_of_week: str
    start_time: time
    end_time: time

    _local_times = field_validator("start_time", "end_time")(validate_local_minutes)


class AvailabilityOut(BaseModel):
    id: int
    day_of_week: str
    start_time: time
    end_time: time
    is_active: bool

    class Config:
        from_attributes = True


# ---------- Patient ----------

class PatientProfileUpdate(BaseModel):
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    blood_group: Optional[str] = None
    medical_history: Optional[str] = None
    phone: Optional[str] = None


class PatientOut(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    blood_group: Optional[str] = None
    medical_history: Optional[str] = None

    class Config:
        from_attributes = True


# ---------- Appointment ----------

class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: date
    appointment_time: time
    reason: Optional[str] = Field(default=None, max_length=255)

    _local_time = field_validator("appointment_time")(validate_local_minutes)


class AppointmentStatusUpdate(BaseModel):
    status: AppointmentStatus
    doctor_notes: Optional[str] = None
    appointment_date: Optional[date] = None
    appointment_time: Optional[time] = None

    _local_time = field_validator("appointment_time")(validate_local_minutes)


class AppointmentOut(BaseModel):
    id: int
    patient_id: int
    doctor_id: int
    patient_name: Optional[str] = None
    doctor_name: Optional[str] = None
    appointment_date: date
    appointment_time: time
    reason: Optional[str] = None
    status: AppointmentStatus
    doctor_notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Admin ----------

class DashboardStats(BaseModel):
    total_patients: int
    total_doctors: int
    total_appointments: int
    pending_appointments: int
    approved_appointments: int
    rejected_appointments: int


# ---------- Prescription ----------

class PrescriptionCreate(BaseModel):
    appointment_id: int
    medications: str
    notes: Optional[str] = None


class PrescriptionOut(BaseModel):
    id: int
    appointment_id: int
    doctor_id: int
    patient_id: int
    doctor_name: Optional[str] = None
    patient_name: Optional[str] = None
    medications: str
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
