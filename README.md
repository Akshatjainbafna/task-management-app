# Task Management Platform

A full-stack task management system with user authentication, task CRUD, comments, file attachments, and analytics. Built with **React**, **FastAPI**, **SQLite**, and the requested libraries.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Features](#features)
- [1. Setup Instructions](#1-setup-instructions)
- [2. Environment Variables](#2-environment-variables)
- [3. How to Run the Application](#3-how-to-run-the-application)
- [4. Architecture Decisions](#4-architecture-decisions)
- [5. Assumptions Made](#5-assumptions-made)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [License](#license)

---

## Tech Stack

| Layer      | Technologies |
|-----------|--------------|
| **Frontend** | React 18, TypeScript, Vite, Redux (Redux Toolkit), TanStack React Query, React Router, react-hook-form + Zod, ApexCharts (react-apexcharts), react-markdown, DOMPurify |
| **Backend**  | FastAPI, SQLAlchemy 2 (async), SQLite (aiosqlite), JWT (python-jose), bcrypt, Pydantic, SlowAPI (rate limiting), Bleach (sanitization) |
| **Database** | SQLite |
| **Auth**     | JWT (Bearer access token) |
| **DevOps**   | Docker, Docker Compose, Python venv |

---

## Features

- **Auth:** Register, login, get current user (JWT); logout on 401
- **Tasks:** Create, list (filter/search/sort/pagination, “assigned to me”), get by ID, update, soft delete, bulk create, export CSV; infinite scroll
- **Comments:** Add, list, update, delete (Markdown supported; sanitized)
- **Files:** Upload (multiple per task, max 10 MB), list, download, delete; image thumbnails; type/size validation
- **Analytics:** Overview (counts by status/priority), user performance, task trends; theme-aware charts
- **Security:** CORS, rate limiting, input sanitization (Bleach backend, DOMPurify frontend), file type/size limits, strong password rules
- **UI:** Responsive layout, dark/light theme, form validation, drag-and-drop upload, loading/error toasts, empty states, confirmations

---

## 1. Setup Instructions

### Prerequisites

- **Python 3.11+** (for backend)
- **Node.js 18+** (for frontend)
- **Docker & Docker Compose** (optional, for containerized run)

### Option A: Local development (without Docker)

#### Backend

1. Go to the backend directory and create a virtual environment:

   ```bash
   cd backend
   python -m venv venv
   ```

2. Activate the virtual environment:

   - **Windows (PowerShell):** `venv\Scripts\Activate.ps1`  
   - **Windows (CMD):** `venv\Scripts\activate.bat`  
   - **macOS/Linux:** `source venv/bin/activate`

3. Install dependencies and run the server:

   ```bash
   pip install -r requirements.txt
   cp .env.example .env
   # Edit .env if needed (see Environment Variables)
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

   - API base: **http://localhost:8000**
   - Swagger: **http://localhost:8000/docs**

   The SQLite database and tables are created automatically on first request.

#### Frontend

1. From the project root, go to the frontend directory:

   ```bash
   cd frontend
   ```

2. Install dependencies and start the dev server:

   ```bash
   npm install
   npm run dev
   ```

   - App: **http://localhost:5173**
   - Vite proxies `/api` to `http://localhost:8000` by default (see `vite.config.ts`).

### Option B: Docker

1. From the **project root** (where `docker-compose.yml` lives):

   ```bash
   docker-compose up --build
   ```

2. After the build finishes:

   - **Backend:** http://localhost:8000  
     - SQLite DB is stored in a named volume `backend_data` at `/app/data/task_management.db`.
   - **Frontend:** http://localhost:5173  
     - Vite dev server proxies `/api` to the backend using `VITE_API_PROXY=http://backend:8000`.

3. To stop:

   ```bash
   docker-compose down
   ```

   To remove the database volume as well: `docker-compose down -v`.

---

## 2. Environment Variables

### Backend

Configure via a `.env` file in the `backend/` directory (copy from `.env.example`).

| Variable | Description | Default |
|----------|-------------|---------|
| `SECRET_KEY` | JWT signing secret; **must be set in production** | `monday-lite` |
| `DEBUG` | Enable debug mode | `false` |
| `DATABASE_URL` | SQLite connection URL | `sqlite+aiosqlite:///./task_management.db` |
| | **Docker:** use `sqlite+aiosqlite:///./data/task_management.db` (see `docker-compose.yml`) | |
| `UPLOAD_DIR` | Directory for uploaded files (relative to app root) | `uploads` |
| `MAX_FILE_SIZE_MB` | Max upload size in MB | `10` |
| `ALLOWED_EXTENSIONS` | Comma-separated file extensions | `pdf,doc,docx,txt,png,jpg,jpeg,gif` |
| `CORS_ORIGINS` | Comma-separated allowed origins for CORS | `http://localhost:5173,http://localhost:3000` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT token validity in minutes | `10080` (7 days) |
| `RATE_LIMIT` | Global rate limit (e.g. per IP) | `100/minute` |

### Frontend

| Variable | Description | When to set |
|----------|-------------|-------------|
| `VITE_API_PROXY` | Backend URL used by the Vite dev server proxy for `/api` | **Docker:** set to `http://backend:8000` in `docker-compose.yml`. Local: optional; defaults to `http://localhost:8000` in `vite.config.ts`. |

Frontend build-time variables (if any) must be prefixed with `VITE_` to be exposed in the client.

---

## 3. How to Run the Application

### Local run

1. **Start the backend** (from `backend/` with venv activated):
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```
2. **Start the frontend** (from `frontend/`):
   ```bash
   npm run dev
   ```
3. Open **http://localhost:5173** in a browser.
4. Use **Register** to create an account, then **Login**. No seed user is created by default.
5. Use **Dashboard**, **Tasks**, **Analytics**, and **Profile** as needed.

### Docker run

1. From the project root:
   ```bash
   docker-compose up --build
   ```
2. Open **http://localhost:5173**.
3. Register and log in as above.

### First-time usage

- Create a user via **Register** in the UI; then log in with those credentials.
- Optional: run the backend seed script to create sample tasks (from `backend/` with venv activated):
  ```bash
  python seed_tasks.py
  ```
  Requires at least one user to exist.

---

## 4. Architecture Decisions

- **Backend framework:** FastAPI for async support, automatic OpenAPI docs, and Pydantic validation. Async all the way (SQLAlchemy async, aiosqlite) to avoid blocking on I/O.

- **Database:** SQLite with aiosqlite for simplicity and portability. Single DB file per environment; schema with indexes on frequently filtered/sorted columns (e.g. status, priority, created_at). Soft delete for tasks (`deleted_at`) to allow recovery and audit.

- **Auth:** JWT access tokens only (no refresh tokens in scope). Token stored in `localStorage`; sent as `Authorization: Bearer <token>`. Frontend logs out and redirects to login on any 401.

- **State management (frontend):**  
  - **Redux:** Auth state only (user, token).  
  - **TanStack React Query:** All server state (tasks, comments, files, analytics, users). Enables caching, background refetch, and invalidation without duplicating server data in Redux.

- **Forms & validation:** react-hook-form with Zod resolvers on the frontend; Pydantic on the backend. Single source of truth per layer.

- **Security:** CORS restricted to known origins; SlowAPI for rate limiting; Bleach (backend) and DOMPurify (frontend) for sanitizing HTML/Markdown; file type and size checks (backend and frontend); password rules (length, upper/lower/number/special).

- **File storage:** Files stored on disk under `UPLOAD_DIR`; metadata (path, name, content type) in the database. No object storage in scope.

- **API design:** REST-style routes under `/api` (e.g. `/api/tasks`, `/api/auth/login`). List endpoints support query params for filter/sort/pagination; CSV export for tasks.

- **UI/UX:** Responsive layout with mobile-friendly nav and filters; dark/light theme with persisted preference; loading and error states; toasts for errors and success; infinite scroll for task list to limit re-renders and support “load more”.

---

## 5. Assumptions Made

- **Single tenant:** One SQLite database per environment; no multi-tenant or per-user database isolation.

- **File storage:** All uploads stored under `UPLOAD_DIR` on the server; no S3 or other object storage. Upload size and extension limits are enforced on both client and server.

- **Scope limits:** No WebSockets, email, or background job queue. Export is synchronous CSV generation.

- **Export:** CSV export returns all non-deleted tasks for the current user’s context (filtering/scoping as implemented in the export endpoint).

- **Browser support:** Modern browsers with support for the used React and Vite features; `localStorage` and same-origin or configured CORS for API access.

- **Deployment:** README and Docker setup target development and straightforward single-node deployment. Production would typically add HTTPS, a production WSGI/ASGI server, and stricter secrets and CORS.

---

## API Documentation

When the backend is running:

- **Swagger UI:** http://localhost:8000/docs  
- **OpenAPI JSON:** http://localhost:8000/api/openapi.json  

Protected routes require the JWT in the `Authorization: Bearer <token>` header; the frontend adds this after login.

---

## Project Structure

```
task-management-app/
├── backend/
│   ├── app/
│   │   ├── api/routes/   # auth, tasks, comments, files, analytics, users
│   │   ├── core/         # config, security, sanitize
│   │   ├── db/           # database engine, session
│   │   ├── models/       # User, Task, Comment, TaskFile
│   │   └── schemas/      # Pydantic request/response
│   ├── uploads/          # uploaded files (gitignored)
│   ├── requirements.txt
│   ├── .env.example
│   ├── seed_tasks.py     # optional: seed sample tasks
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/          # API clients (auth, tasks, comments, files, analytics, users)
│   │   ├── components/
│   │   ├── contexts/     # Theme, Toast
│   │   ├── hooks/
│   │   ├── lib/          # api.ts, validation, chartTheme
│   │   ├── pages/
│   │   └── store/        # Redux auth slice
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

Images:
<img width="1919" height="864" alt="image" src="https://github.com/user-attachments/assets/3b7d060d-d0ee-41b9-b942-493dcb4d8aaf" />
<img width="1919" height="856" alt="image" src="https://github.com/user-attachments/assets/3edb0102-1e0b-4362-b29b-7385fd4c399c" />
<img width="1919" height="853" alt="image" src="https://github.com/user-attachments/assets/8bc5e0e3-2d6f-4707-86a3-0b2db3bb212c" />
<img width="1919" height="867" alt="image" src="https://github.com/user-attachments/assets/06b04227-6873-404c-bdd6-877c82cf2e46" />
<img width="1919" height="861" alt="image" src="https://github.com/user-attachments/assets/9d2b2ae6-6076-443b-a832-eb658e5f57d4" />
<img width="1919" height="857" alt="image" src="https://github.com/user-attachments/assets/7d32ddf1-6e90-49f6-a8f7-ced309e78cd2" />
<img width="1919" height="856" alt="image" src="https://github.com/user-attachments/assets/93bc0556-9c87-4515-a06e-0ed1eb2ec109" />
<img width="1919" height="862" alt="image" src="https://github.com/user-attachments/assets/dc2e7108-35e2-49bd-a6c4-cb69b81c8473" />
<img width="1915" height="859" alt="image" src="https://github.com/user-attachments/assets/e066d431-1fb6-4d83-95e3-cb862cf2397d" />
<img width="1919" height="859" alt="image" src="https://github.com/user-attachments/assets/6b06f6d0-984f-472c-aa00-fb2d0e01fb69" />
<img width="1919" height="860" alt="image" src="https://github.com/user-attachments/assets/f0ee5e48-34d5-4867-b3d9-196ebd409691" />


---

## License

MIT.
