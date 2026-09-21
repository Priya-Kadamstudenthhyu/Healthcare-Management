import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models
from .database import engine
from .routers import auth, doctors, patients, appointments, admin, prescriptions

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Hospital Management System API",
    description="Role-based backend for patients, doctors, and admins.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    # React may choose the next available port when 3000 is busy.
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(doctors.router)
app.include_router(patients.router)
app.include_router(appointments.router)
app.include_router(admin.router)
app.include_router(prescriptions.router)


@app.on_event("startup")
def on_startup():
    # Create tables on startup instead of import so the app can still be imported
    # in environments where the database is not available yet.
    try:
        models.Base.metadata.create_all(bind=engine)
    except Exception:
        logger.exception("Database initialization skipped because the connection failed")


@app.get("/")
def root():
    return {"message": "Hospital Management System API is running"}


@app.get("/health")
def health_check():
    return {"status": "ok"}
