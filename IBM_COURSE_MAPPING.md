# IBM DevOps and Software Engineering Professional Certificate – Concept Mapping

This document maps the core software engineering and DevOps competencies from the **IBM DevOps and Software Engineering Professional Certificate** directly to their concrete implementations in **CivicFix Lite**.

| Course / Module Concept | How It Is Demonstrated in CivicFix Lite | File / Directory Location |
| :--- | :--- | :--- |
| **Software Engineering & Agile Modularity** | Clean separation between React SPA frontend (`modules/`, `components/`, `context/`, `services/`) and Flask REST API (`models/`, `routes/`, `services/`, `middleware/`, `utils/`). | `frontend/src/`, `backend/app/` |
| **RESTful API Architecture (Flask)** | Structured JSON endpoints for authentication, complaints, status transitions, notifications, file uploads, and live analytics. | `backend/app/routes/*.py` |
| **Relational Database Design (SQLAlchemy + SQLite)** | Normalized 4-table relational schema (`users`, `complaints`, `complaint_updates`, `notifications`) with foreign keys, cascade relationships, and idempotent seeding. | `backend/app/models/*.py`, `backend/app/seed.py` |
| **Application Security & RBAC** | `bcrypt` password hashing, JWT authentication, `@role_required` backend route guards, ownership checks, MIME/Pillow upload validation, and `.gitignore` secret exclusion. | `backend/app/middleware/auth.py`, `backend/app/utils/file_upload.py`, `.env.example`, `.gitignore` |
| **Test-Driven Verification (Pytest & Vitest)** | Automated backend API integration tests (auth, RBAC, uploads, notifications, analytics) and frontend component tests (login, validation, image preview, sidebar RBAC, theme persistence). | `backend/tests/test_api.py`, `frontend/src/test/App.test.tsx` |
| **Containerization (Docker)** | Multi-stage frontend build (Node 22 → Nginx 1.27 Alpine) and Gunicorn-powered Python 3.12 Flask backend image with container `HEALTHCHECK` directives. | `docker/backend.Dockerfile`, `docker/frontend.Dockerfile`, `docker/nginx.conf` |
| **Multi-Container Orchestration (Docker Compose)** | Single-command full-stack deployment (`docker compose up --build`) with health-gated startup and persistent named volumes for SQLite, uploads, and logs. | `docker-compose.yml` |
| **Continuous Integration / CI-CD (GitHub Actions)** | Automated pipeline executing backend `pytest`, frontend `npm test`, and production TypeScript/Vite build on every push and pull request. | `.github/workflows/ci.yml` |
| **Observability, Logging & Health Checks** | Rotating file & console application/error logs (`logs/app.log`, `logs/error.log`), structured JSON error handlers, and `/api/health` endpoint checking SQLite connectivity and upload storage writability. | `backend/app/__init__.py`, `backend/app/routes/health_routes.py` |
| **Version Control & Documentation** | Repository hygiene via `.gitignore`, reproducible setup scripts (`scripts/seed_demo.py`, `scripts/reset_demo.py`), API reference, and presentation walkthrough. | `README.md`, `scripts/` |
