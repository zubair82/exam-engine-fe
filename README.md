# ExamSimula: Exam Engine (Frontend)

The frontend of the **ExamSimula** exam engine: a React application where students practise competitive exams (JEE, NEET, SSC, RRB NTPC and more) in a simulated computer-based test (CBT) environment, then review their performance with AI-assisted reports.

> ExamSimula is an independent practice tool and is not affiliated with, endorsed by, or associated with the NTA or any other examining body. Keep product copy free of claims that it reproduces an official exam interface.

## Features

- **CBT exam simulation**: question palette with Answered / Not Answered / Marked for Review / Answered & Marked / Not Visited states, a resizable question/answer split pane, and per-question time tracking.
- **Single select, multiple select and numerical questions**, with subject and section navigation.
- **Exam-specific instructions**: a default instructions screen plus dedicated SSC and RRB NTPC instruction views.
- **Full-screen enforcement and violation tracking**: leaving full screen or switching tabs is counted as a warning and reported to the backend.
- **Autosave, resume and timed submission**: progress is autosaved, sessions can be resumed, and the exam is submitted when the timer runs out (with a grace period).
- **Reports**: score breakdown, subject radar chart, answer key and solutions, and AI-assisted (Gemini) performance analysis served by the backend.
- **Question paper marketplace**: category tabs, paper pricing and Razorpay checkout.
- **Teacher referral links**: `/academy/:slug` and `?ref=` links store the referral and forward to the question papers page.
- **Google sign-in** through the auth service, with `student`, `teacher` and `admin` roles.
- **LaTeX rendering** with KaTeX (`MathText`), including diagrams attached to questions.
- **Light and dark themes**.
- **Legal pages**: terms, privacy, refund policy and contact, rendered from Markdown/JSON in `src/content/`.

## Tech Stack

- **React 19** with **TypeScript**
- **Vite 6**, served through a small **Express** server (`server.ts`) in development and production
- **React Router 7**
- **Tailwind CSS 4** (via `@tailwindcss/vite`)
- **KaTeX** / **react-katex** for math rendering
- **Motion** (`motion/react`) for animations
- **Lucide React** for icons
- **marked** for rendering the Markdown legal pages

## Repository Structure

```
exam-engine-fe/
├── index.html                 # Vite entry HTML
├── server.ts                  # Express server: Vite middleware in dev, serves dist/ in production
├── vite.config.ts             # Vite config (React + Tailwind plugins, port 9000)
├── vercel.json                # SPA rewrites for Vercel
├── tsconfig.json
├── public/ , assets/          # Static assets
└── src/
    ├── main.tsx               # React mount point
    ├── App.tsx                # Routing, session state, exam start/submit/report flows
    ├── index.css              # Tailwind setup, theme tokens, KaTeX overrides, legal prose styles
    ├── types.ts               # Exam, Question, ExamSession and related types
    ├── components/
    │   ├── LandingScreen.tsx          # Public landing page
    │   ├── LoginScreen.tsx            # Google sign-in
    │   ├── DashboardScreen.tsx        # Student dashboard
    │   ├── ExamsListScreen.tsx        # Question paper marketplace and purchases
    │   ├── DefaultBanner.tsx, PromoBanner.tsx   # Marketplace banners
    │   ├── InstructionsScreen.tsx     # Pre-exam instructions (default)
    │   ├── SscInstructionsView.tsx    # SSC-specific instructions
    │   ├── RrbNtpcInstructionsView.tsx # RRB NTPC-specific instructions
    │   ├── ExamScreen.tsx             # The exam itself
    │   ├── ReportScreen.tsx           # Post-exam report, answer key and solutions
    │   ├── MathText.tsx               # LaTeX and diagram rendering
    │   ├── Footer.tsx, Logo.tsx, ThemeToggle.tsx
    ├── pages/
    │   ├── PapersPage.tsx
    │   └── legal/                     # Terms, Privacy, Refund, Contact, Legal hub
    ├── content/                       # terms.md, privacy.md, refund.md, contact.json
    ├── contexts/
    │   ├── AuthContext.tsx            # Current user, token, logout
    │   └── ThemeContext.tsx           # Light/dark theme
    ├── hooks/
    │   └── useRazorpayCheckout.ts     # Razorpay script loading, order creation, payment verification
    ├── services/
    │   ├── examTypesService.ts        # Server-driven exam types (/api/v1/exam-types)
    │   └── razorpayService.ts
    ├── utils/
    │   ├── durationUtils.ts           # Parsing exam durations from paper metadata
    │   ├── markingUtils.ts            # Positive/negative marking resolution
    │   ├── mathFormatters.ts          # LaTeX text clean-up
    │   └── questionEvaluation.ts      # Answer checking and scoring
    └── data/
        ├── examMetadata.ts
        └── focusAreas.ts
```

## Routes

| Path | Screen |
|---|---|
| `/` , `/home` | Landing page |
| `/login` | Sign-in |
| `/dashboard` | Student dashboard |
| `/question-papers` , `/papers` | Question paper marketplace |
| `/academy` , `/academy/:slug` | Teacher referral entry (redirects to question papers) |
| `/instructions/:paperId` | Instructions before an exam |
| `/exam` | Active exam |
| `/report` | Exam report |
| `/terms`, `/privacy`, `/refund-policy`, `/contact`, `/legal` | Legal pages (several aliases exist, see `App.tsx`) |

Unknown paths redirect to `/home`.

## Getting Started

1. **Install dependencies** (Node.js 18+):
   ```bash
   npm install
   ```

2. **Create a `.env` file** in this directory (see [Environment Variables](#environment-variables)). `.env` is git-ignored.

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   This runs `server.ts` with `tsx`, which mounts Vite as middleware. The app is at `http://localhost:9000` (override with `PORT`).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Express + Vite dev server with HMR on port 9000 |
| `npm run build` | Builds the frontend into `dist/` and bundles `server.ts` into `dist/server.cjs` |
| `npm start` | Runs the production server (`node dist/server.cjs`), serving `dist/` with SPA fallback. Set `NODE_ENV=production` |
| `npm run preview` | Vite's static preview of the build |
| `npm run lint` | Type-checks the project (`tsc --noEmit`) |
| `npm run clean` | Removes `dist/` |

## Environment Variables

| Variable | Description | Default / example |
|---|---|---|
| `VITE_EXAM_API_URL` | Exam engine API (Go backend): exams, sessions, reports, purchases, exam types, AI | `http://localhost:8080` |
| `VITE_AUTH_API_URL` | Auth service (Python FastAPI): Google login, `/auth/me`, logout | `http://localhost:5001` |
| `VITE_RAZORPAY_KEY_ID` | Razorpay key ID for the client-side checkout. Required unless the backend returns `key_id` with the order; checkout shows an error if neither is set | `rzp_test_xxxxxxxxxxxx` |
| `PORT` | Port for `server.ts` | `9000` |
| `NODE_ENV` | `production` makes `server.ts` serve `dist/` instead of running Vite | `development` |
| `DISABLE_HMR` | `true` turns off HMR and file watching | unset |

`VITE_*` values are baked into the bundle at build time, so set them before `npm run build` (or in the Vercel project settings).

## Backend Integration

The app needs two backend services:

- **Exam engine** (`VITE_EXAM_API_URL`): `/api/v1/exams`, `/api/v1/exam/...` (session autosave, resume, submit, violation, attempts, banners), `/api/v1/report/...`, `/api/v1/purchases`, `/api/v1/exam-types`, `/api/v1/dashboard/overview`, `/api/v1/ai/...`, `/api/v1/resources/...` and `/api/v1/teacher/referral/...`.
- **Auth service** (`VITE_AUTH_API_URL`): `/api/v1/auth/google/login`, `/api/v1/auth/me`, `/api/v1/auth/logout`.

The auth token is stored in `localStorage` under `auth_token` and sent as a `Bearer` token.

`server.ts` also exposes a sample `/api/v1/exam-types` endpoint, but the app fetches exam types from `VITE_EXAM_API_URL`, and falls back to built-in defaults if that request fails.

## Deployment

The project is set up for **Vercel** as a static SPA: `vercel.json` rewrites every path to `index.html`. On Vercel, `server.ts` does not run.

To self-host instead, run `npm run build`, then `NODE_ENV=production npm start`.

## Notes for Contributors

- **KaTeX overrides in `src/index.css` must stay outside any `@layer`.** KaTeX's stylesheet is unlayered, so any layered rule loses to it. If the overrides are moved into a layer, inline math falls back to `width: min-content` and question text breaks into narrow columns.
- Run `npm run lint` before committing.
