# Code Judge

Full-stack Online C++ Code Judge built with **Node.js (Express)**, **MongoDB (Mongoose)**, **Redis + Bull**, **g++**, **Docker Compose**, and a **React + Vite** frontend.

Based on the architecture and features of [`rkt0209/Code-Judge`](https://github.com/rkt0209/Code-Judge), with known bugs cleaned up so the backend, worker, Docker setup, and frontend work smoothly together.

## Features

- Remote C++ code compilation and execution via `g++` in a separate Bull worker process
- Redis-backed `submissions` queue + `retry-submissions` queue (for transient system errors)
- Verdicts: `PENDING`, `ACCEPTED`, `WRONG ANSWER`, `COMPILATION ERROR`, `TIME LIMIT EXCEEDED`, `IN_RETRY`, `FAILED_RETRY`
- Google OAuth 2.0 authentication with separate User and Admin roles + JWT authorization
- Problem browsing with difficulty filters, search, Markdown problem statements, and submission history
- Contests module: create/edit/delete contests, register/join, timed problem solving, and live leaderboard
- Admin dashboard: create problems (Markdown statement + input/expected output files) and manage contests

## Project Structure

```
.
├── app.js                 # Express API server (port 5000)
├── worker.js              # Bull queue worker (C++ compile/run/judge + retry queue)
├── config/                # JWT, Google OAuth, and Multer upload config
├── controllers/           # User & admin controllers
├── db/                    # MongoDB connection helper
├── middlewares/           # Auth, validation, async handler, error handler
├── models/                # User, Admin, Question, Submission, Contest schemas
├── routes/                # Express routers (/api/user/*, /api/admin/*)
├── utils/                 # Queue helpers, ErrorResponse, executeCpp helper
├── uploads/               # Uploaded problem/submission files (gitignored)
├── processing/            # Temporary compile/run scratch dir (gitignored)
├── Dockerfile             # Node 18 + g++ container image
├── docker-compose.yml     # mongo, redis, api, and worker services
├── .env.example           # Backend environment variable template
└── frontend/              # React 18 + Vite 5 UI (port 3030)
```

## Prerequisites

- **Docker Desktop** (recommended for running MongoDB, Redis, API, and Worker together)
- **Node.js v18+** and **npm** (for running the React/Vite frontend)
- **g++**, **MongoDB**, and **Redis** (only required if running backend/worker outside Docker)

## Setup

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the root directory and fill in your credentials:

```bash
cp .env.example .env
```

Required Google OAuth redirect URIs to configure in Google Cloud Console:
- User: `http://localhost:5000/api/user/auth/redirect`
- Admin: `http://localhost:5000/api/admin/auth/redirect`

Optional frontend override:

```bash
cp frontend/.env.example frontend/.env
```

### 2. Start Backend Services (Docker Compose)

```bash
docker compose up --build
```

This starts:
- `judge_mongo` on `localhost:27017`
- `judge_redis` on `localhost:6379`
- `judge_api` on `http://localhost:5000`
- `judge_worker` (processes `submissions` and `retry-submissions` queues)

#### Alternative: Run Backend & Worker Locally (without Docker)

Ensure MongoDB and Redis are running locally, then:

```bash
npm install
# Terminal 1
npm run dev
# Terminal 2
npm run worker
```

### 3. Start the Frontend (Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3030`.

## Key API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/user/auth` | None | Start Google OAuth login (user) |
| `GET` | `/api/admin/auth` | None | Start Google OAuth login (admin) |
| `GET` | `/api/user/questions` | None | List all questions |
| `GET` | `/api/user/questions/:question_id` | None | Get question details & Markdown |
| `POST` | `/api/user/submission` | User JWT | Submit a `.cpp` file (blocking verdict) |
| `GET` | `/api/user/submission/history` | User JWT | Get user submission history |
| `GET` | `/api/user/contest` | None | List all contests |
| `GET` | `/api/user/contest/:contest_id` | Optional JWT | Get contest details |
| `POST` | `/api/user/contest/:contest_id/join` | User JWT | Join/register for a contest |
| `POST` | `/api/user/contest/submit` | User JWT | Submit solution in a contest (async) |
| `GET` | `/api/user/contest/:contest_id/leaderboard` | None | View contest leaderboard |
| `POST` | `/api/admin/question/create` | Admin JWT | Create a question (alias: `/api/admin/questions/create`) |
| `GET` | `/api/admin/profile/my` | Admin JWT | Get logged-in admin profile |
| `GET/POST/PATCH/DELETE` | `/api/admin/contest/*` | Admin JWT | Manage contests |

## Queue Modes

By default, `POST /api/user/submission` waits for the worker (`await job.finished()`) and returns the verdict immediately. To switch regular submissions to non-blocking mode, swap in the commented demo handler in `controllers/user/submission.js`. Contest submissions (`POST /api/user/contest/submit`) already run asynchronously and the UI polls submission history for the final verdict.

## Notes on Fixes Over the Original Repo

- Removed missing `lodash` dependency from `errorHandler.js` and `validateRequestBody.js`, and fixed crash cases on `ValidationError` and `MongoServerError`.
- Standardized on `MONGO_URI` (with `MONGO_URL` fallback) across `app.js`, `worker.js`, `.env.example`, and `docker-compose.yml`.
- Moved `/api/admin/questions` mounting after `cors()` and `express.json()` in `app.js`.
- Made `checkAuthorizationHeaders` return proper `401` responses and added missing validation middleware on protected routes.
- Updated `worker.js` so `TIME LIMIT EXCEEDED` and user runtime errors are not retried, used a consistent temp file prefix per job, ensured cleanup runs in `finally`, and supported macOS/Linux without requiring GNU `timeout` on macOS.
- Added the missing `/contest/:contestId/leaderboard` route and `ContestLeaderboard` page, fixed contest edit timezone/question updates, added `participant_count` on public contest lists, and added safe JSON parsing in `AuthContext`.
- Excluded compiled binaries and sample uploaded files (`processing/a.exe`, leftover `uploads/*`).
