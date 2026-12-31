# Swastha Manas — Digital Mental Health & Psychological Support Platform

Swastha Manas is a bilingual (English / Hindi), privacy-focused digital mental health platform designed for students in higher education. It provides AI-guided wellbeing check-ins (PHQ-9, GAD-7, GHQ-12), confidential counsellor booking, private messaging, WebRTC video consultations, a moderated peer support forum, a curated resource hub, and a role-protected counsellor portal.

## Architecture

- **Frontend:** React 18, TypeScript, Vite 7, Tailwind CSS 3 (`src/` + `counsellorportal/`)
- **Backend AI Proxy:** Express 5 (`server/index.js`) keeping `GEMINI_API_KEY` strictly server-side with CORS allowlist, security headers, rate limiting, input validation, crisis detection, structured logging, and centralized error handling.
- **Database & Auth:** Firebase Authentication + Cloud Firestore with least-privilege RBAC rules (`firestore.rules`) and composite indexes (`firestore.indexes.json`).
- **Real-time Video:** WebRTC peer-to-peer rooms signaled via Firestore.

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and supply your Firebase project values and server-side Gemini API key:
```bash
cp .env.example .env.local
```
> **Security Note:** Never prefix `GEMINI_API_KEY` with `VITE_`. It must remain server-only. Ensure `.env.local` is never committed to Git.

### 3. Run in Development
Start the backend proxy and Vite dev server in two terminals:

Terminal 1 — Backend API proxy (`http://localhost:3001`):
```bash
npm run server
```

Terminal 2 — Frontend dev server (`http://localhost:5173`):
```bash
npm run dev
```

Vite automatically proxies `/api/*` requests to `http://localhost:3001`.

## Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on port 5173 |
| `npm run server` | Start Express API proxy on port 3001 |
| `npm run build` | Build production frontend bundle into `dist/` |
| `npm run start` | Serve built `dist/` + `/api` in production mode |
| `npm run typecheck` | Run TypeScript compiler check across `src`, `counsellorportal`, and `shared` |
| `npm test` | Run unit tests via Node's built-in test runner |
| `npm run preview` | Preview Vite production build |

## Security & Role Provisioning

- Public sign-up always assigns the least-privileged `student` role.
- **Counsellor / Admin Role Assignment:** Grant `role: "counsellor"` or `role: "admin"` on `users/{uid}` strictly via the Firebase Admin SDK or Firebase Console — never from the client.
- Deploy Firestore rules and indexes before going live:
  ```bash
  firebase deploy --only firestore:rules,firestore:indexes
  ```
- **API Endpoints:**
  - `GET /api/health` — service health and AI configuration status
  - `POST /api/chat` — rate-limited, validated mental health AI companion proxy with automatic crisis helpline detection

## Production Deployment

### Option A: Single Container (Docker)
```bash
docker build -t swastha-manas .
docker run -p 3001:3001 --env-file .env.local -e NODE_ENV=production swastha-manas
```

### Option B: Split Hosting (Vercel + Node host)
Deploy `dist/` with the included `vercel.json` security headers and deploy `server/` separately with `CORS_ORIGIN` set to your frontend origin.
