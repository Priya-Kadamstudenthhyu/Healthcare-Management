# PulseCare Hospital Management System

PulseCare is a full-stack hospital management portfolio project with separate patient, doctor and administrator workspaces. It uses React, FastAPI and SQLAlchemy, with SQLite for local development and MySQL support for deployment.

## Features

- **Patients** can create an account, discover doctors, request available appointments, track visits and view prescriptions.
- **Doctors** can manage availability, review assigned patients and appointments, update visit status and create prescriptions.
- **Administrators** can review platform statistics, appointments and account status.
- **Security** includes password hashing, expiring JWTs, role checks, scoped patient charts, configurable CORS and API security headers.
- **Delivery** includes a Dockerfile for the API, static hosting configuration and GitHub Actions build and security regression tests.

## Local setup

Requirements are Python 3.12 and Node.js 22.12 or newer with npm.

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload
```

The default database is a local SQLite file. The API runs at http://localhost:8000 and development API docs at http://localhost:8000/docs. Tables are created on startup.

For MySQL, create a database and set `DB_TYPE=mysql`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` and `DB_NAME` in `backend/.env`. Use a dedicated database user.

### Frontend

In a second terminal from the repository root

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm start
```

Open http://localhost:3000. The frontend reads `REACT_APP_API_URL` at build time.

### Staff accounts and demo data

Public registration creates patient accounts. A trusted operator can provision staff from the backend shell after configuring the database.

```powershell
python provision_staff.py --role admin --email admin@example.com --name "Hospital Admin"
python provision_staff.py --role doctor --email doctor@example.com --name "Dr. Example" --specialization Cardiology
```

Passwords are prompted securely. Verify staff identities and credentials before provisioning.

For a disposable local demo only, set `ALLOW_DEMO_SEED=true` in the terminal and run `python seed.py`. The seed creates publicly known demo credentials printed in the terminal. Never use it against a shared or production database. Production mode blocks seeding.

## Verification

```powershell
cd backend
python -m pip install "httpx==0.28.1"
python -m unittest discover -s tests -v
```

```powershell
cd frontend
npm ci
npm run build
```

GitHub Actions runs these checks on pushes and pull requests.

## Deployment

### API

Deploy the `backend` directory to a Python hosting service or build its Docker image.

```powershell
docker build -t pulsecare-api ./backend
```

Set the following environment variables in the hosting provider's secret settings.

| Variable | Production value |
| --- | --- |
| `APP_ENV` | `production` |
| `SECRET_KEY` | A unique random secret of at least 32 characters |
| `DB_TYPE` | `mysql` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Managed MySQL connection settings |
| `CORS_ORIGINS` | Exact HTTPS frontend origin, for example `https://your-portal.example` |
| `PORT` | Port assigned by the host, if required |

Alternatively, set `DATABASE_URL` to a MySQL SQLAlchemy connection URL. This takes precedence over individual database settings. URL-encode credentials in URLs. Set `DB_SSL_CA` to the path of your provider's CA certificate to enable MySQL TLS.

Generate a secret with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Keep it in the hosting provider's secret manager. The production API requires a secret and configured CORS origins. API documentation is disabled in production unless `ENABLE_API_DOCS=true`. The `/health` endpoint checks database connectivity.

For a non-container deployment, run `uvicorn app.main:app --host 0.0.0.0 --port <PORT>` from `backend`.

### Web app

Deploy `frontend` as a static site. Set the build command to `npm ci && npm run build` and output directory to `dist`. Set `REACT_APP_API_URL` to the public HTTPS API URL before building. Configure the host to rewrite unknown paths to `/index.html` for React Router. The included `public/_redirects` and `public/_headers` support hosts that use these formats.

### Before handling real patient data

This is a portfolio application and has not been validated for clinical or regulatory use. Before any real deployment, arrange an independent security and privacy review. Implement managed database backups, encryption and access controls, audit logging, rate limiting at the gateway, account verification and recovery, monitoring, and a tested incident response process. Introduce versioned database migrations before changing deployed schemas. Review existing accounts for unauthorized staff roles and rotate any previously exposed secrets or demo credentials. Use synthetic data for public demos.

## Structure

```text
backend/
  app/                 FastAPI routes, models and authentication
  tests/               Security regression tests
  provision_staff.py   Trusted staff account provisioning
  seed.py              Opt-in local demo data
frontend/
  src/                 React pages, components and styles
  public/              Static hosting configuration
.github/workflows/     Continuous integration
```
