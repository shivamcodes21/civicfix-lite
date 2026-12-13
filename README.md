# CivicFix Lite – Smart City Complaint Management System

CivicFix Lite is a full-stack web application built as a practical capstone project for the **IBM DevOps and Software Engineering Professional Certificate**. It enables citizens to report local municipal issues with photo evidence and interactive Pune map coordinates, while municipal administrators manage complaints, update statuses, track trends on live analytics dashboards, and notify citizens in real time through database-backed alerts.

---

## 1. Project Introduction

Urban municipalities receive daily grievances regarding potholes, garbage accumulation, non-functional streetlights, water leaks, and clogged drainage. CivicFix Lite provides a clean, responsive, role-based platform connecting citizens and municipal administrators from initial submission to final resolution.

## 2. Problem Statement

Traditional complaint channels (phone hotlines, paper forms, or fragmented social media posts) lack structured location coordinates, photographic proof, transparent status timelines, and real-time analytics. Citizens remain unaware of progress, and administrators struggle to prioritize or track resolution rates across city localities.

## 3. Project Objectives

- Provide an intuitive Citizen Portal to submit complaints with photographs, camera capture, and interactive map pins.
- Equip administrators with a centralized Complaint Management console and Leaflet/OpenStreetMap geographic visualization.
- Deliver live database-backed analytics (status distribution, category breakdown, monthly trends, and resolution percentage) using Recharts.
- Ensure transparent Complaint Tracking and database-backed Notifications on every status transition.
- Demonstrate end-to-end IBM DevOps practices: modular Git structure, automated Pytest & Vitest suites, Docker containerization, Docker Compose orchestration, and GitHub Actions CI/CD.

## 4. Features (Four Core Modules)

1. **Module 1 – Citizen Portal**: Citizen registration/login, dashboard summary, validated complaint submission form (`CF-XXX` auto-ID), device upload + camera capture, image preview/remove/replace, interactive Leaflet Pune map click/drag + browser geolocation.
2. **Module 2 – Complaint Management with Interactive Map**: Admin search by ID/title, filter by category and status, view citizen details & uploaded photograph, update status (`Pending`, `In Progress`, `Resolved`, `Rejected`) with administrative remarks, and interactive OpenStreetMap with color-coded markers (Red: Pending, Orange: In Progress, Green: Resolved, Grey: Rejected).
3. **Module 3 – Admin Dashboard & Analytics**: Live KPI cards (Total, Pending, In Progress, Resolved, Rejected, Resolution %), Recharts Category Distribution bar chart, Status Distribution donut chart, Monthly Trends line chart, Recent Complaints, Recent Status Updates, and Date/Category/Status filters.
4. **Module 4 – Complaint Tracking & Notifications**: Citizen tracking page with search by complaint ID, photo & location viewer, status update timeline, administrative remarks, plus in-app notification bell with unread count, mark-as-read, mark-all-read, and direct complaint navigation.

## 5. Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios, Lucide React, Recharts, Leaflet (OpenStreetMap)
- **Backend**: Python 3.12, Flask, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-CORS, bcrypt, Pillow, Gunicorn
- **Database**: SQLite
- **Testing**: Pytest (backend), Vitest + React Testing Library (frontend)
- **DevOps**: Git, GitHub, Docker, Docker Compose, GitHub Actions

## 6. System Architecture

```text
[React + Vite SPA / Nginx (:3000 or :5173)]
                 │
         REST API (/api/*, JWT)
                 │
[Flask REST API + Gunicorn (:5000)]
       ├── Auth & RBAC Middleware (JWT + bcrypt)
       ├── Complaints, Status History & Uploads (/api/uploads/*)
       ├── Dashboard Analytics Queries
       └── SQLite Database (backend/instance/civicfix_lite.db)
```

## 7. Database Structure

SQLite relational schema defined via SQLAlchemy (`backend/app/models/`):

| Table | Key Columns |
| :--- | :--- |
| `users` | `id`, `name`, `email` (unique), `password_hash`, `role` (`citizen`/`admin`), `created_at` |
| `complaints` | `id`, `complaint_number` (`CF-001`), `user_id` (FK), `title`, `description`, `category`, `photo_path`, `latitude`, `longitude`, `location_name`, `status`, `created_at`, `updated_at` |
| `complaint_updates` | `id`, `complaint_id` (FK), `previous_status`, `new_status`, `admin_remarks`, `updated_at` |
| `notifications` | `id`, `user_id` (FK), `complaint_id` (FK), `message`, `read_status`, `created_at` |

## 8. Installation Instructions

### Prerequisites
- Python 3.11+ (tested with Python 3.12 / 3.14)
- Node.js 20+ and npm
- Docker Desktop (for container execution)

### Setup
1. Copy `.env.example` to `.env` if customizing ports or secrets.
2. Install backend dependencies:
   ```powershell
   cd backend
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
3. Install frontend dependencies:
   ```powershell
   cd ..\frontend
   npm install
   ```

## 9. Local Execution Instructions (Windows / VS Code)

**Terminal 1 – Start Backend API (port 5000):**
```powershell
cd backend
.venv\Scripts\python.exe run.py
```
On first launch, SQLite tables are created automatically and 16 Pune demonstration complaints are seeded idempotently.

**Terminal 2 – Start Frontend Dev Server (port 5173):**
```powershell
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

**Optional Manual Seed / Reset Scripts:**
```powershell
python scripts/seed_demo.py
python scripts/reset_demo.py
```

## 10. Docker Execution Instructions

Run the entire full-stack application with one command from the project root:

```bash
docker compose up --build
```

- **Frontend (Nginx)**: `http://localhost:3000`
- **Backend API**: `http://localhost:5000/api/health`
- Persistent Docker volumes (`sqlite_data`, `uploads_data`, `logs_data`) retain SQLite records, uploaded complaint photos, and logs across restarts.

## 11. Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@civicfix.in` | `Admin@123` |
| **Citizen (Primary)** | `ananya.kulkarni@civicfix.in` | `Citizen@123` |
| **Citizen 2** | `rohan.joshi@civicfix.in` | `Citizen@123` |
| **Citizen 3** | `meera.patil@civicfix.in` | `Citizen@123` |

The login screen also includes one-click **Quick Demo Credentials** buttons for fast classroom demonstrations.

## 12. API Documentation

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new citizen account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current logged-in user profile |
| `POST` | `/api/complaints` | Citizen / Admin | Submit complaint with optional photo upload |
| `GET` | `/api/complaints` | Admin | List all complaints with search & filters |
| `GET` | `/api/complaints/my` | Citizen / Admin | List only the current user's complaints |
| `GET` | `/api/complaints/:id` | Owner / Admin | Get complaint details and status history |
| `PUT` | `/api/complaints/:id/status` | Admin | Update status, save remarks & trigger notification |
| `GET` | `/api/complaints/:id/history` | Owner / Admin | Get complaint status update timeline |
| `GET` | `/api/notifications` | Authenticated | List user's notifications and unread count |
| `PUT` | `/api/notifications/:id/read` | Owner | Mark a single notification as read |
| `PUT` | `/api/notifications/read-all` | Authenticated | Mark all notifications as read |
| `GET` | `/api/dashboard/stats` | Admin | KPI totals, status distribution, recent items |
| `GET` | `/api/dashboard/category-stats` | Admin | Complaint counts grouped by category |
| `GET` | `/api/dashboard/monthly-stats` | Admin | Monthly reported vs resolved trends |
| `GET` | `/api/uploads/:filename` | Public | Serve validated uploaded complaint photos |
| `GET` | `/api/health` | Public | Health check & SQLite connectivity verification |

## 13. Testing Commands

**Backend (Pytest):**
```powershell
cd backend
pytest -v
```

**Frontend (Vitest + React Testing Library):**
```powershell
cd frontend
npm test
```

**Production Build Verification:**
```powershell
cd frontend
npm run build
```

## 14. CI/CD Workflow Explanation

Defined in `.github/workflows/ci.yml`, triggered automatically on every push and pull request to `main` and `develop`:
1. **`backend-tests`**: Installs Python 3.12 & `backend/requirements.txt`, then runs `pytest -v`.
2. **`frontend-tests-and-build`**: Installs Node.js 22 & frontend npm packages, executes `npm test` (Vitest), and verifies `npm run build` (`tsc -b && vite build`).

## 15. Security Features

- **Password Hashing**: `bcrypt` salted hashing; plaintext passwords are never stored.
- **JWT Authentication**: Signed bearer tokens via `Flask-JWT-Extended` with expiration checks.
- **Role-Based Authorization**: `@role_required("admin")` and ownership enforcement on backend routes (`403 Forbidden` for unauthorized citizen attempts).
- **Secure Image Uploads**: Extension whitelist (`.png`, `.jpg`, `.jpeg`, `.webp`), MIME validation, 5 MB payload cap, Pillow image decoding verification, and UUID filenames.
- **SQL Injection Protection**: Parameterized queries via SQLAlchemy ORM.
- **CORS & Secrets Management**: Configurable `CORS_ORIGINS` and `.env.example` template with `.env` excluded in `.gitignore`.

## 16. Real-World Applications

- Municipal corporation grievance portals (e.g., PMC Care / Smart Cities Mission)
- Campus or township facility maintenance reporting
- Public utility fault tracking (roads, lighting, water supply, sanitation)

## 17. IBM DevOps Course Concepts Demonstrated

See [IBM_COURSE_MAPPING.md](./IBM_COURSE_MAPPING.md) for a detailed file-by-file mapping of IBM DevOps and Software Engineering Professional Certificate concepts implemented in this repository.
