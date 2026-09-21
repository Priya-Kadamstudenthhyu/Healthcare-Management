# Hospital Management System (HMS)

A full-stack, role-based hospital management platform with dedicated dashboards
for **patients**, **doctors**, and **admins**, built with **FastAPI**, **React.js**,
and **MySQL**, secured with **JWT authentication**.

## Features

- 🔐 JWT-based authentication & role-based authorization (patient / doctor / admin)
- 🩺 Doctor availability discovery & profile management
- 📅 Appointment request → approval/rejection → status-tracking workflow
- 👤 Patient profile & medical history management
- 📊 Admin dashboard with hospital-wide statistics and user management
- 🗄️ MySQL database via SQLAlchemy ORM
- 🌐 REST API with auto-generated Swagger docs (`/docs`)

## Tech Stack

| Layer      | Technology                          |
|------------|--------------------------------------|
| Backend    | FastAPI, SQLAlchemy, Pydantic        |
| Auth       | JWT (python-jose), bcrypt (passlib)  |
| Database   | MySQL (via PyMySQL)                  |
| Frontend   | React.js, React Router, Axios        |

## Project Structure

```
hms-project/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app entrypoint
│   │   ├── database.py        # MySQL/SQLAlchemy connection
│   │   ├── models.py          # ORM models (User, Doctor, Patient, Appointment...)
│   │   ├── schemas.py         # Pydantic request/response schemas
│   │   ├── auth.py            # JWT + password hashing + role guards
│   │   └── routers/
│   │       ├── auth.py        # /auth/register, /auth/login, /auth/me
│   │       ├── doctors.py     # /doctors, availability endpoints
│   │       ├── patients.py    # /patients
│   │       ├── appointments.py# /appointments (request/approve/reject/cancel)
│   │       └── admin.py       # /admin/stats, /admin/users
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/axios.js       # Axios instance w/ JWT interceptor
    │   ├── context/AuthContext.js
    │   ├── components/        # Navbar, ProtectedRoute
    │   ├── pages/              # Login, Register, dashboards, Profile
    │   └── styles/app.css
    └── package.json
```

## Getting Started

### 1. Database (MySQL)

Create a database before starting the backend:

```sql
CREATE DATABASE hms_db;
```

### 2. Backend (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env          # then edit .env with your MySQL credentials & JWT secret

uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`, with interactive docs
at `http://localhost:8000/docs`. Tables are auto-created on startup.

### 3. Frontend (React)

```bash
cd frontend
npm install
npm start
```

The app runs at `http://localhost:3000` and talks to the backend at
`http://localhost:8000` by default (override with `REACT_APP_API_URL`).

## Roles & Workflow

1. **Register** as a `patient`, `doctor`, or `admin` (`POST /auth/register`).
2. **Patients** browse doctors (`GET /doctors`), check availability
   (`GET /doctors/{id}/availability`), and request an appointment
   (`POST /appointments`).
3. **Doctors** view incoming requests (`GET /appointments/me`) and
   approve/reject/complete them (`PATCH /appointments/{id}/status`), and
   manage their weekly availability slots.
4. **Admins** get hospital-wide stats (`GET /admin/stats`), can view all
   appointments (`GET /appointments`), and activate/deactivate user accounts.

## Notes

- Passwords are hashed with bcrypt; never stored in plain text.
- The backend pins `bcrypt<5` because `passlib==1.7.4` is not compatible with
  bcrypt 5.x in this project.
- JWT tokens are required on every protected route via the `Authorization: Bearer <token>` header.
- `models.Base.metadata.create_all()` is used for simplicity — swap in
  Alembic migrations for a production deployment.
