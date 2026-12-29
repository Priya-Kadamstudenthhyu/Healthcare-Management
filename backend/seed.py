import datetime
import os
from app.database import engine, SessionLocal
from app import models, auth

def seed_database():
    print("Creating database tables...")
    models.Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Check if already seeded
        existing_admin = db.query(models.User).filter(models.User.email == "admin@hms.com").first()
        if existing_admin:
            print("Database already seeded. Skipping seed process.")
            return

        print("Seeding Users, Doctors, Patients, Appointments, and Prescriptions...")

        # 1. Create Admin
        admin_user = models.User(
            full_name="Hospital Administrator",
            email="admin@hms.com",
            hashed_password=auth.get_password_hash("admin123"),
            role=models.RoleEnum.admin,
            phone="+1 (555) 019-2831",
            is_active=True
        )
        db.add(admin_user)
        db.flush()

        # 2. Create Doctors
        doctors_data = [
            {
                "name": "Dr. Sarah Jenkins",
                "email": "dr.jenkins@hms.com",
                "specialization": "Cardiology",
                "qualification": "MD, FACC - Harvard Medical School",
                "experience": 12,
                "fee": 150,
                "bio": "Senior Cardiologist specializing in preventive cardiology, heart failure management, and non-invasive imaging."
            },
            {
                "name": "Dr. Marcus Vance",
                "email": "dr.vance@hms.com",
                "specialization": "Pediatrics",
                "qualification": "MD (Pediatrics), DCH",
                "experience": 8,
                "fee": 100,
                "bio": "Compassionate Pediatrician dedicated to newborn care, growth monitoring, adolescent health, and vaccinations."
            },
            {
                "name": "Dr. Elena Rostova",
                "email": "dr.rostova@hms.com",
                "specialization": "Dermatology",
                "qualification": "MD (Dermatology) - Johns Hopkins",
                "experience": 10,
                "fee": 120,
                "bio": "Board-certified Dermatologist focusing on skincare, acne treatment, cosmetic procedures, and allergy management."
            },
            {
                "name": "Dr. Rajesh Kumar",
                "email": "dr.kumar@hms.com",
                "specialization": "General Physician",
                "qualification": "MBBS, MD (Internal Medicine)",
                "experience": 15,
                "fee": 80,
                "bio": "Experienced Primary Care Physician specializing in preventive health checkups, diabetes care, and lifestyle management."
            }
        ]

        doctor_models = []
        days_of_week = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

        for d in doctors_data:
            user = models.User(
                full_name=d["name"],
                email=d["email"],
                hashed_password=auth.get_password_hash("doctor123"),
                role=models.RoleEnum.doctor,
                phone=f"+1 (555) 010-{1000 + len(doctor_models)}",
                is_active=True
            )
            db.add(user)
            db.flush()

            doc_profile = models.Doctor(
                user_id=user.id,
                specialization=d["specialization"],
                qualification=d["qualification"],
                experience_years=d["experience"],
                consultation_fee=d["fee"],
                bio=d["bio"]
            )
            db.add(doc_profile)
            db.flush()
            doctor_models.append(doc_profile)

            # Add availability slots for each doctor
            for day in days_of_week:
                slot1 = models.DoctorAvailability(
                    doctor_id=doc_profile.id,
                    day_of_week=day,
                    start_time=datetime.time(9, 0),
                    end_time=datetime.time(12, 0),
                    is_active=True
                )
                slot2 = models.DoctorAvailability(
                    doctor_id=doc_profile.id,
                    day_of_week=day,
                    start_time=datetime.time(14, 0),
                    end_time=datetime.time(17, 0),
                    is_active=True
                )
                db.add(slot1)
                db.add(slot2)

        # 3. Create Patients
        patients_data = [
            {
                "name": "Alex Rivers",
                "email": "patient.alex@hms.com",
                "dob": datetime.date(1992, 5, 14),
                "gender": "Male",
                "blood_group": "O+",
                "address": "742 Evergreen Terrace, Springfield",
                "history": "Mild seasonal asthma, penicillin allergy."
            },
            {
                "name": "Sophia Chen",
                "email": "patient.sophia@hms.com",
                "dob": datetime.date(1995, 11, 20),
                "gender": "Female",
                "blood_group": "A+",
                "address": "104 Ocean Drive, Miami, FL",
                "history": "No major chronic illnesses. Regular annual checkups."
            },
            {
                "name": "David Miller",
                "email": "patient.david@hms.com",
                "dob": datetime.date(1988, 3, 8),
                "gender": "Male",
                "blood_group": "B+",
                "address": "402 Pine Street, Seattle, WA",
                "history": "Mild hypertension, controlled via diet and exercise."
            }
        ]

        patient_models = []
        for p in patients_data:
            user = models.User(
                full_name=p["name"],
                email=p["email"],
                hashed_password=auth.get_password_hash("patient123"),
                role=models.RoleEnum.patient,
                phone=f"+1 (555) 020-{2000 + len(patient_models)}",
                is_active=True
            )
            db.add(user)
            db.flush()

            pat_profile = models.Patient(
                user_id=user.id,
                date_of_birth=p["dob"],
                gender=p["gender"],
                blood_group=p["blood_group"],
                address=p["address"],
                medical_history=p["history"]
            )
            db.add(pat_profile)
            db.flush()
            patient_models.append(pat_profile)

        today = datetime.date.today()
        tomorrow = today + datetime.timedelta(days=1)
        next_day = today + datetime.timedelta(days=2)
        yesterday = today - datetime.timedelta(days=1)

        # 4. Create Appointments
        app1 = models.Appointment(
            patient_id=patient_models[0].id, # Alex
            doctor_id=doctor_models[0].id,  # Dr. Jenkins (Cardiology)
            appointment_date=tomorrow,
            appointment_time=datetime.time(10, 0),
            reason="Chest tightness after exercise and routine heart evaluation",
            status=models.AppointmentStatus.approved,
            doctor_notes="Patient requested morning slot. Vital check required."
        )

        app2 = models.Appointment(
            patient_id=patient_models[1].id, # Sophia
            doctor_id=doctor_models[2].id,  # Dr. Rostova (Dermatology)
            appointment_date=next_day,
            appointment_time=datetime.time(14, 30),
            reason="Persistent skin rash on forearm",
            status=models.AppointmentStatus.pending
        )

        app3 = models.Appointment(
            patient_id=patient_models[2].id, # David
            doctor_id=doctor_models[3].id,  # Dr. Kumar (General)
            appointment_date=yesterday,
            appointment_time=datetime.time(11, 0),
            reason="Annual wellness physical checkup",
            status=models.AppointmentStatus.completed,
            doctor_notes="Vitals excellent. BP 120/80. Prescribed daily multivitamins."
        )

        db.add_all([app1, app2, app3])
        db.flush()

        # 5. Create Sample Prescription for completed appointment
        presc = models.Prescription(
            appointment_id=app3.id,
            doctor_id=doctor_models[3].id,
            patient_id=patient_models[2].id,
            medications="1. Vitamin D3 2000 IU - 1 Tablet once daily after meal (30 days)\n2. Omega-3 Fish Oil 1000mg - 1 Capsule daily",
            notes="Maintain regular hydration and 30 mins morning walk. Schedule follow-up in 6 months."
        )
        db.add(presc)

        db.commit()
        print("Database seeding completed successfully!")
        print("\n--- Demo Login Credentials ---")
        print("Admin:   admin@hms.com / admin123")
        print("Doctors: dr.jenkins@hms.com / doctor123")
        print("         dr.vance@hms.com / doctor123")
        print("         dr.rostova@hms.com / doctor123")
        print("         dr.kumar@hms.com / doctor123")
        print("Patients: patient.alex@hms.com / patient123")
        print("         patient.sophia@hms.com / patient123")
        print("         patient.david@hms.com / patient123")
        print("--------------------------------")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    if os.getenv("APP_ENV", "development").lower() == "production" or os.getenv("ALLOW_DEMO_SEED") != "true":
        raise SystemExit("Demo seeding requires ALLOW_DEMO_SEED=true in a non-production environment.")
    seed_database()
