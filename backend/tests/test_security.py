import unittest
from datetime import date, time, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import auth, models
from app.database import Base, get_db
from app.main import app


class SecurityTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        def override_db():
            db = self.sessions()
            try:
                yield db
            finally:
                db.close()
        app.dependency_overrides[get_db] = override_db
        self.client = TestClient(app)
        db = self.sessions()
        self.users = {}
        for role in models.RoleEnum:
            user = models.User(full_name=role.value.title(), email=f"{role.value}@example.com",
                               hashed_password=auth.hash_password("test-password-123"), role=role)
            db.add(user)
            db.flush()
            self.users[role.value] = user.id
            if role == models.RoleEnum.patient:
                db.add(models.Patient(user_id=user.id, medical_history="Private"))
            if role == models.RoleEnum.doctor:
                db.add(models.Doctor(user_id=user.id))
        db.commit()
        db.close()

    def tearDown(self):
        self.client.close()
        app.dependency_overrides.clear()
        self.engine.dispose()

    def headers(self, role):
        return {"Authorization": "Bearer " + auth.create_access_token({"sub": str(self.users[role])})}

    def test_public_staff_registration_is_forbidden(self):
        for role in ("admin", "doctor"):
            response = self.client.post("/auth/register", json={"full_name": "New User", "email": "new@example.com", "password": "long-password", "role": role})
            self.assertEqual(response.status_code, 403)

    def test_patient_registration_and_login(self):
        response = self.client.post("/auth/register", json={"full_name": "New Patient", "email": "new@example.com", "password": "long-password", "role": "patient"})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.client.post("/auth/login", data={"username": "new@example.com", "password": "long-password"}).status_code, 200)

    def test_doctor_cannot_browse_unassigned_charts(self):
        self.assertEqual(self.client.get("/patients", headers=self.headers("doctor")).json(), [])
        self.assertEqual(len(self.client.get("/patients", headers=self.headers("admin")).json()), 1)
        self.assertEqual(self.client.get("/patients", headers=self.headers("patient")).status_code, 403)

    def test_cancellation_and_booking_permissions(self):
        db = self.sessions()
        patient = db.query(models.Patient).first()
        doctor = db.query(models.Doctor).first()
        day = date.today() + timedelta(days=2)
        db.add(models.DoctorAvailability(doctor_id=doctor.id, day_of_week=day.strftime("%A"), start_time=time(9), end_time=time(12)))
        doctor_id = doctor.id
        db.commit()
        db.close()
        payload = {"doctor_id": doctor_id, "appointment_date": day.isoformat(), "appointment_time": "09:30"}
        response = self.client.post("/appointments", json=payload, headers=self.headers("patient"))
        self.assertEqual(response.status_code, 201, response.text)
        appointment_id = response.json()["id"]
        self.assertEqual(self.client.post("/appointments", json=payload, headers=self.headers("patient")).status_code, 409)
        self.assertEqual(self.client.delete(f"/appointments/{appointment_id}", headers=self.headers("doctor")).status_code, 403)
        self.assertEqual(self.client.delete(f"/appointments/{appointment_id}", headers=self.headers("patient")).status_code, 204)

    def test_invalid_token_and_self_deactivation(self):
        self.assertEqual(self.client.get("/auth/me", headers={"Authorization": "Bearer invalid"}).status_code, 401)
        self.assertEqual(self.client.patch(f"/admin/users/{self.users['admin']}/deactivate", headers=self.headers("admin")).status_code, 400)


if __name__ == "__main__":
    unittest.main()
