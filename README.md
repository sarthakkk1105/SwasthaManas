# Swastha Manas

**AI-assisted mental wellness and counselling platform for higher-education students**

Swastha Manas connects students with wellbeing support through an AI companion, self-assessment questionnaires, counsellor appointments, private messaging, video consultations and a peer-support community. The application brings these services together in a responsive web interface with English/Hindi support in selected views and a dedicated role-protected counsellor portal.

![React](https://img.shields.io/badge/React-18-087EA4?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?logo=firebase&logoColor=black)
![Gemini](https://img.shields.io/badge/Google-Gemini-6046C4?logo=googlegemini&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-Video-167D7F)
![Docker](https://img.shields.io/badge/Docker-Container-2496ED?logo=docker&logoColor=white)

[Overview](#project-overview) · [Features](#key-features) · [Architecture](#system-architecture) · [Setup](#getting-started) · [Security](#security-and-privacy) · [Testing](#testing-and-cicd)

## Project overview

Students may face academic pressure, social challenges or difficulty accessing timely wellbeing resources. Swastha Manas is designed as an accessible starting point for seeking support: students can reflect on their wellbeing, discover resources, request professional appointments and join a supportive community from one interface.

The project demonstrates full-stack application development, cloud-backed authentication and persistence, generative AI integration, real-time communication, client-side machine learning, role-based authorization and deployment automation.

**Scope:** This is a software prototype for wellbeing support, not a clinically validated diagnostic tool, a substitute for licensed professionals or an emergency response service.

## Key features

### Student experience

- **AI support companion:** conversational assistance through Google's Gemini API via a server-side Express proxy, with request validation and a crisis-language response path.
- **Wellbeing check-ins:** PHQ-9, GAD-7 and GHQ-12 questionnaire-inspired flows with scoring and session-history functionality.
- **Counselling appointments:** select a service, preferred date and time, validate details and submit a booking request to Firestore.
- **Video consultations:** create or join a room using WebRTC and Firestore-based signaling.
- **Private messaging:** authenticated student/counsellor conversation views with Firestore real-time listeners.
- **Peer-support forum:** post, reply, like and browse categorized discussions. Optional anonymous display names hide the name in the interface, not the underlying user identifier.
- **Toxicity detection:** a pretrained TensorFlow.js text classifier checks forum posts and replies before publishing.
- **Resource hub:** wellbeing content and self-help resources, with an English/Hindi interface in selected pages.

### Counsellor experience

- Role-protected counsellor workspace for authorized counsellors and admins.
- Live appointment list with status updates (pending, confirmed, completed, cancelled and rescheduled).
- Student communication and video-room access.
- Dashboard, student records, analytics and resource-management views; several of these screens currently use demonstration data.
- Invite-code-based onboarding requests with manual privileged-role assignment.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, Lucide React |
| Backend | Node.js, Express 5, REST APIs |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore, real-time snapshots, security rules |
| Generative AI | Google Gemini via `@google/generative-ai` |
| ML moderation | TensorFlow.js, pretrained toxicity classifier |
| Real-time media | WebRTC, SDP/ICE, STUN, Firestore signaling |
| Visualizations | Recharts |
| DevOps | Docker, GitHub Actions, Vercel configuration |
| Testing | Node.js test runner, TypeScript checks |

## System architecture

![Layered view of the Swastha Manas SPA, Firebase Authentication, Firestore, Express Gemini proxy and WebRTC media](docs/diagrams/system-architecture.svg)

Swastha Manas uses a React single-page application with two role-specific experiences. Instead of routing all operations through a traditional backend, it uses Firebase directly for authentication and permitted database operations, and Express for the AI and invite-verification endpoints.

| Component | Responsibility |
| --- | --- |
| React SPA | User experience, page state, role guards, form validation and AI interaction |
| Firebase Auth | Email/password sign-up, sign-in, verification and password reset |
| Cloud Firestore | Persist users, sessions, bookings, forum posts, messages and call signaling |
| Express API | Validate requests, rate-limit traffic, verify invite codes and proxy AI requests |
| Gemini | Generate contextual wellbeing-support replies |
| WebRTC | Carry live audio/video between participating browsers |

> The diagrams in this README use compact, vertical SVG layouts rather than wide architecture graphs. They scale to the available width on GitHub mobile and remain sharp when opened or zoomed.

## Application workflows

### 1. AI companion and safety flow

![AI chat pipeline with Express validation, crisis-language branch and Gemini API response](docs/diagrams/ai-chat-flow.svg)

1. The student sends a message from the chat interface.
2. The frontend calls `POST /api/chat` with the message, conversation history and language.
3. Express rate-limits requests, validates the payload and checks for crisis-related wording.
4. When crisis wording is detected, the server returns a predefined supportive response and resources without an AI model call.
5. Otherwise, the server sends the sanitized conversation to Gemini using a server-only API key.
6. The response is returned to the React interface. For authenticated users, the application also has Firestore-backed chat history and questionnaire-session storage.

The client-side assessment flows are intended for reflection and screening support, not clinical diagnosis. Keyword detection is not a guarantee that every crisis will be identified.

### 2. Appointment booking and video consultation

![Student booking, Firestore pending appointment, counsellor status changes, room signaling and WebRTC consultation](docs/diagrams/booking-video-flow.svg)

- The student signs in, selects a service, date and time, and submits validated contact details.
- The booking page creates a document in `booking_slot` with status `pending`.
- The counsellor appointment page subscribes to Firestore updates and allows authorized status changes.
- A video call can be initiated or joined using the shared room ID.
- The browsers exchange session descriptions (SDP) and ICE candidates through Firestore; WebRTC establishes the media connection.

Firestore is the signaling channel, not a video streaming server. The current configuration uses STUN; TURN relay support would improve connectivity on restrictive networks.

### 3. Community moderation

![Forum moderation with signed-in author, text validation, toxicity classifier, review-or-publish decision and Firestore updates](docs/diagrams/forum-moderation-flow.svg)

The forum validates and clamps input length, then lazy-loads a pretrained TensorFlow.js toxicity classifier with a 0.90 threshold. A flagged post or reply is rejected with a request to revise it; permitted content is saved in Firestore and delivered to the live feed.

**Implementation note:** the current moderation check runs in the browser and allows publication if the model fails to load or classify. Server-enforced moderation and human review would be necessary for stronger production safeguards.

## Firestore data architecture

Cloud Firestore uses collections and documents rather than relational tables. The major collections and subcollections defined by the current rules are:

| Collection / path | Purpose |
| --- | --- |
| `users/{uid}` | Email, identity and application role |
| `users/{uid}/chats/{id}` | User-specific chatbot messages |
| `sessions/{id}` | Assessment type, score and session information |
| `booking_slot/{id}` | Student booking request and appointment status |
| `messages/{conversationId}/chat/{id}` | Conversation messages |
| `calls/{callId}` | WebRTC offer/answer and room metadata |
| `calls/{callId}/offerCandidates/{id}` | Caller ICE candidates |
| `calls/{callId}/answerCandidates/{id}` | Callee ICE candidates |
| `forumPosts/{id}` | Community post, category and engagement counts |
| `forumPosts/{id}/likes/{uid}` | Per-user likes |
| `forumPosts/{id}/replies/{id}` | Discussion replies |
| `counsellor_requests/{uid}` | Pending professional onboarding request |
| `contact_messages/{id}` | Contact form submissions |

Related documents use Firebase user IDs, booking/conversation IDs and room IDs. Firestore rules define read/write conditions; `firestore.indexes.json` specifies composite indexes for common queries.

## Backend API

The active Vite application uses the Express server in `server/index.js`.

| Method & endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Service health and configuration status |
| `POST /api/chat` | Validated, rate-limited AI companion request |
| `POST /api/counsellor/verify-invite` | Verify the server-configured onboarding invite code |

Firebase SDK calls handle most database operations directly from the client. The `app/` directory contains earlier Next.js-style routes; it is not the active Vite/Express runtime. Avoid treating those routes as deployed Express endpoints.

## Security and privacy

The current source implements several safeguards:

- **Managed credentials:** Firebase Authentication handles email/password authentication; application profile documents do not store plaintext user passwords.
- **Role-based access:** public registration assigns `student`; counsellor/admin privileges must be granted through trusted administrative action.
- **Firestore authorization:** supplied rules enforce ownership checks, role checks, student-only client role creation and deny unmatched paths.
- **Secret separation:** Gemini API calls and counsellor invite verification occur server-side. The Gemini key and invite code must never use the `VITE_` prefix.
- **API protection:** CORS allowlist, HTTP security headers, an incoming JSON-body limit, in-memory request limits, payload checks, timeouts, and structured logging/redaction.
- **Content safety:** a crisis-keyword handling path and a client-side toxicity classifier reduce some risks.

These safeguards are not a security certification. The deployed Firebase project must actually enforce the supplied rules. Forum reads are public, some Firestore update and WebRTC-signaling permissions are broad, and the AI API is rate-limited rather than protected by authenticated Firebase ID-token verification. Before using real personal or wellbeing data, tighten participant/assignment permissions, enforce moderation and secure onboarding on the server, and review data sharing with the AI provider, consent, retention and deletion.

## Project structure

```text
SwasthaManas/
├── src/
│   ├── components/       # Shared UI, chat and video
│   ├── contexts/         # Firebase auth and user role
│   ├── pages/            # Student-facing features
│   ├── lib/              # WebRTC configuration
│   ├── utils/            # Validation and toxicity
│   ├── firebase.ts       # Firebase client
│   └── App.tsx           # SPA and access guards
├── counsellorportal/
│   ├── components/       # Counsellor UI
│   ├── pages/            # Portal screens
│   └── services/         # Mock data for demo views
├── server/
│   ├── index.js          # Express API
│   └── validation.js     # API safeguards
├── shared/               # Shared utilities
├── app/                  # Legacy Next-style files
├── tests/                # Backend validation tests
├── docs/diagrams/        # Mobile-friendly SVGs
├── .github/workflows/    # CI pipeline
├── firestore.rules
├── firestore.indexes.json
├── .env.example
├── Dockerfile
└── package.json
```

## Getting started

### Prerequisites

- Node.js 20.19+ (or a supported newer LTS version) and npm.
- A Firebase project with Cloud Firestore and Email/Password Authentication enabled.
- A Gemini API key for AI support.
- Camera and microphone permissions for consultation calls.

### 1. Clone and install

```bash
git clone https://github.com/sarthakkk1105/SwasthaManas.git
cd SwasthaManas
npm ci
```

### 2. Configure the environment

Copy the provided template:

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Replace the example values with those for your own Firebase project and Gemini account:

```dotenv
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

GEMINI_API_KEY=your_server_only_key
GEMINI_MODEL=gemini-2.0-flash
GEMINI_TIMEOUT_MS=20000

COUNSELLOR_INVITE_CODE=your_new_random_secret
API_PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

Use a Gemini model available to your account if the configured model is unavailable. Generate a fresh random invite secret; do not reuse a value published in source control. Never commit `.env.local` or real server credentials.

### 3. Configure Firebase

1. Create or select a Firebase project.
2. Add a web app and copy its client configuration into the `VITE_FIREBASE_*` variables.
3. Enable Email/Password in Firebase Authentication and create a Cloud Firestore database.
4. Apply `firestore.rules` and the indexes in `firestore.indexes.json` to that project. If using the Firebase CLI, first initialize Firestore configuration for the correct project, selecting the included rules and indexes before deploying:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

Public sign-up creates a student account. For testing the counsellor experience, create an account and grant its `users/{uid}.role` the value `counsellor` from the Firebase Console or Admin SDK as an authorized project administrator. Never let public clients grant themselves privileged roles.

### 4. Start both services

**Terminal 1 — Express API:**

```bash
npm run server
```

**Terminal 2 — Vite frontend:**

```bash
npm run dev
```

- Application: http://localhost:5173
- API health: http://localhost:3001/api/health

Vite proxies `/api` requests to Express on port 3001 during development.

## Testing and CI/CD

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

The included unit tests cover request/payload validation, message length limits, history normalization, crisis-keyword detection, rate limiting, secret redaction, invite-code comparison and onboarding validation.

The GitHub Actions workflow is configured to trigger on pushes and pull requests targeting `main`. It installs dependencies, runs TypeScript checks and unit tests, builds the frontend, and performs a high-severity dependency audit. Check the [Actions tab](https://github.com/sarthakkk1105/SwasthaManas/actions) for live workflow results.

## Production deployment

### Single Node service

Build the frontend with the correct Firebase web configuration in the environment, then start the Express service to serve both the built SPA and API.

```bash
npm run build
npm run start
```

Set `NODE_ENV=production` and the production API environment variables in the host.

### Docker / split hosting

- The included multi-stage `Dockerfile` builds with Node 20 Alpine, installs production dependencies and starts Express as a non-root user on port 3001.
- **Build-time configuration:** Vite embeds its Firebase web identifiers at build time. The current Dockerfile does not declare Firebase build arguments and `.dockerignore` excludes local env files. Configure and pass the public Firebase build variables into the builder stage before building a deployable image; pass server-only secrets at runtime, not as build arguments.
- `vercel.json` provides SPA rewrites and security headers for frontend hosting. For split hosting, deploy the Express backend separately and configure frontend `/api/*` forwarding to it, along with the backend CORS allowlist.
- Deploy Firestore rules and indexes, use HTTPS, set authorized domains and test camera/microphone access before exposure.

## Current limitations and future scope

| Current state | Recommended next step |
| --- | --- |
| Some counsellor portal pages rely on mock services | Connect dashboards, student profiles and analytics to authorized real data |
| Legacy routes and some collection paths differ | Consolidate old routes and align chatbot booking writes with `booking_slot` and rules |
| Client-side moderation can fail open | Add authoritative server-side filtering and human review |
| WebRTC uses STUN only | Add TURN, participant-specific room access and connection recovery |
| Basic in-memory API rate limits | Add shared rate limiting, token verification and abuse monitoring |
| Wellbeing questionnaire and AI support prototype | Validate with qualified professionals, accessibility tests and privacy review |
| Validation unit tests | Add Firestore emulator, integration and browser end-to-end tests |

## Developer

**Sarthak Dehankar**  
Computer Engineering · Full-stack development, AI integration and cloud technologies

GitHub: [@sarthakkk1105](https://github.com/sarthakkk1105)

---

Swastha Manas demonstrates how a modern web application can combine managed cloud services, AI-assisted support, real-time workflows and role-aware experiences to make student wellbeing resources easier to access.
