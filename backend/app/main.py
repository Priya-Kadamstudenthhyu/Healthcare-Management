import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models
from .database import engine
from .routers import auth, doctors, patients, appointments, admin, prescriptions
from sqlalchemy import text

logger = logging.getLogger(__name__)
production = os.getenv("APP_ENV", "development").lower() == "production"
docs_enabled = not production or os.getenv("ENABLE_API_DOCS", "false").lower() == "true"

app = FastAPI(
    title="Hospital Management System API",
    description="Role-based backend for patients, doctors, and admins.",
    version="1.0.0",
    docs_url="/docs" if docs_enabled else None,
    redoc_url="/redoc" if docs_enabled else None,
    openapi_url="/openapi.json" if docs_enabled else None,
)

allowed_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if origin.strip()]
if os.getenv("APP_ENV", "development").lower() == "production" and (not allowed_origins or any("*" in origin or "localhost" in origin or "127.0.0.1" in origin for origin in allowed_origins)):
    raise RuntimeError("Set CORS_ORIGINS to the deployed frontend origin in production")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=None if os.getenv("APP_ENV", "development").lower() == "production" else r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Cache-Control"] = "no-store"
    if os.getenv("APP_ENV", "development").lower() == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response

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
        logger.exception("Database initialization failed")
        raise


@app.get("/")
def root():
    return {"message": "Hospital Management System API is running"}


@app.get("/health")
def health_check():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok"}
