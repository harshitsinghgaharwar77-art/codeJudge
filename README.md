# CodeJudge — Distributed Online Coding Judge

A full-stack Online Coding Judge engineered for asynchronous, sandboxed C++ code execution, live programming contests, and role-based problem management.

Built with **Node.js**, **Express**, **MongoDB (Mongoose)**, **Redis + Bull**, **Docker**, and **React + Vite**.

---

## Architecture

```mermaid
flowchart LR
    UI["React + Vite Frontend<br/>(:5173)"] -->|/api proxy| API["API Service<br/>Express + JWT (:5001)"]
    API --> MONGO[("MongoDB<br/>Submissions, Users,<br/>Questions, Contests")]
    API -->|Enqueue Job| REDIS[("Redis / Bull Queue<br/>code-execution")]
    REDIS -->|Process Job| WORKER["Execution Worker<br/>Node.js"]
    WORKER -->|Read input/solution<br/>Update verdicts & scores| MONGO
    WORKER -->|docker run --rm<br/>--network none| SANDBOX["GCC Sandbox Container<br/>256MB RAM · 0.5 CPU · 5s"]
```

### Key Components
- **`api-service/`** — Express REST API handling Google OAuth 2.0 + JWT authentication, role-based access control (`user` / `admin`), Multer test-file uploads (`input_file` and `solution_file`), submission creation, and Bull queue dispatch.
- **`execution-worker/`** — Decoupled queue consumer that fetches question test cases, compiles and executes user code inside an ephemeral `cpp-judge-sandbox` Docker container (`--network none --memory="256m" --cpus="0.5"`, `timeout 5s`, outer `10s` kill), judges verdicts, updates user solved history, and scores live contests.
- **`frontend/`** — Dark-themed React + Vite SPA with problem browsing, split-pane C++ code editor, real-time submission verdict polling, contest countdowns, live leaderboards, and a full Admin Console.
- **`codes/` & `uploads/`** — Shared storage for submitted `.cpp` source files (with temp `.out`/`.txt` cleanup after each run) and admin-uploaded problem test/solution files.

---

## Features

- **Sandboxed Code Execution**: Ephemeral GCC Docker containers with zero network access, strict memory/CPU quotas, and automatic artifact cleanup.
- **Automated Verdict Engine**:
  - `Accepted` — normalized trimmed output matches expected `solutionFile`.
  - `Wrong Answer` — program succeeded, output mismatch.
  - `Time Limit Exceeded` — inner `5s` or outer `10s` timeout reached.
  - `Compilation Error` — `g++` failed to compile the submission.
  - `Runtime Error` — non-zero exit status, crash, or resource limit kill.
- **Authentication & Authorization**: Google OAuth 2.0 login for both users and admins, issuing 7-day JWTs with `authenticate` and `requireAdmin` middleware guards.
- **User Experience**: Problem search & difficulty filtering, solved tracking, split-pane code editor with Tab indentation, asynchronous verdict polling, submission history, and profile stats.
- **Live Contests**: Timed contests (`upcoming`, `live`, `ended`), countdown timers, atomic duplicate-safe joining, contest-scoped submissions, deduplicated scoring (first `Accepted` per question per contest), and live leaderboards.
- **Admin Console**: Create/delete questions with uploaded `input_file` and `solution_file` test cases, schedule/edit contests, attach questions to contests, and inspect participant scores.

---

## Project Structure

```text
Code-Judge/
├── api-service/          # Express API, Mongoose models, OAuth, Multer, Bull producer
├── execution-worker/     # Bull consumer, GCC sandbox Dockerfile & worker Dockerfile
├── frontend/             # React + Vite SPA (proxies /api -> localhost:5001)
├── codes/                # Submitted C++ source files (gitignored via codes/*)
├── uploads/              # Admin test input & expected output files (gitignored)
├── docker-compose.yml    # MongoDB, Redis, api-service, and execution-worker stack
└── README.md
```

---

## API Overview

| Group | Base Path | Key Endpoints |
|---|---|---|
| Legacy Runner | `/api` | `POST /submit`, `GET /status/:id` |
| User Auth | `/api/user/auth` | `GET /google`, `GET /google/callback` |
| User Profile | `/api/user/profile` | `GET /`, `GET /solved` |
| Questions | `/api/user/questions` | `GET /`, `GET /:id` *(never exposes file paths)* |
| Contests | `/api/user/contest` | `GET /`, `GET /active`, `GET /:id/active`, `GET /:id/leaderboard`, `POST /:id/join` |
| Submissions | `/api/user/submission` | `POST /`, `GET /`, `GET /:id` |
| Admin Auth | `/api/admin/auth` | `GET /google`, `GET /google/callback` |
| Admin Profile | `/api/admin/profile` | `GET /`, `PUT /` |
| Admin Questions | `/api/admin/question` | `POST /` *(multipart)*, `GET /`, `DELETE /:id` |
| Admin Contests | `/api/admin/contest` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `POST /:id/questions` |

---

## Quick Start

### Prerequisites
- Node.js 20+ (developed on Node v24)
- Docker Desktop / Docker Engine
- Google OAuth 2.0 credentials (optional for local JWT testing)

### 1. Build the C++ Sandbox Image
```bash
docker build -t cpp-judge-sandbox execution-worker
```

### 2. Configure Environment Variables
Update `api-service/.env` (and `execution-worker/.env` if running locally):
- `PORT=5001`
- `MONGO_URI=mongodb://127.0.0.1:27017/codejudge`
- `REDIS_HOST=127.0.0.1`
- `REDIS_PORT=6379`
- `JWT_SECRET=<your-secret>`
- `GOOGLE_CLIENT_ID=<your-google-client-id>`
- `GOOGLE_CLIENT_SECRET=<your-google-client-secret>`
- `GOOGLE_REDIRECT_URI=http://localhost:5001/api/user/auth/google/callback`
- `GOOGLE_ADMIN_REDIRECT_URI=http://localhost:5001/api/admin/auth/google/callback` *(optional)*

### 3. Run Locally (Recommended for Development)
Start MongoDB and Redis via Docker Compose:
```bash
docker compose up -d mongodb redis
```

In separate terminals, start the three services:
```bash
# Terminal 1 — API Service
cd api-service && npm install && node server.js

# Terminal 2 — Execution Worker
cd execution-worker && npm install && node worker.js

# Terminal 3 — Frontend
cd frontend && npm install && npm run dev
```

Open `http://localhost:5173`. Vite proxies all `/api` requests to `http://localhost:5001`.

### 4. Run Full Stack with Docker Compose
```bash
docker compose up --build
```

> **Docker-in-Docker note**: When `execution-worker` runs inside a container with `/var/run/docker.sock` mounted, `executeCpp.js` passes its bind-mount directory path (`/app/codes`) directly to the host Docker daemon. For local sandbox execution via Compose without changing host paths, run `mongodb`, `redis`, and `api-service` in Compose and run `node execution-worker/worker.js` on the host (or align the container mount path with the host's absolute `codes/` path).

---

## Security Highlights
- Submitted code runs with `--network none`, `--memory="256m"`, `--cpus="0.5"`, and hard timeouts.
- Source filenames are validated against `[a-zA-Z0-9._-]+` before invoking shell commands.
- User-facing question and solved-problem endpoints explicitly exclude `inputFile` and `solutionFile` paths.
- Admin routes enforce both JWT verification (`authenticate`) and role checks (`requireAdmin`).
- Contest scoring and user `solvedQuestions` updates are deduplicated against repeat `Accepted` submissions.
