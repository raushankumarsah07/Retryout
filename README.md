<p align="center">
  <img src="assets/brand/logo.png" width="96" alt="Retryout logo" />
</p>

<h1 align="center">Retryout</h1>

<p align="center"><strong>Fail. Retry. Crack it.</strong></p>

<p align="center">
  Placement-prep platform for engineering students built on <em>retry culture</em>:
  every failure is data, every retry makes you stronger. LeetCode-style DSA practice,
  quantitative aptitude, a community that celebrates comebacks, and an AI tutor —
  all gamified around persistence, not just correct answers.
</p>

<p align="center">
  <img src="docs/screenshots/landing.png" width="720" alt="Retryout landing page" />
</p>

---

## ✨ Features

| Area | What it does |
|---|---|
| **DSA Practice** | 22 original problems (arrays → graphs → DP) with per-language starter code, hints, editorial solutions, hidden test cases, Monaco editor, Run vs Submit, attempt counter, per-test verdicts and confetti on Accepted. |
| **Aptitude** | 45 original quant questions. Practice mode + timed tests (10/20 questions) with a final score report and per-topic analysis. |
| **Retry Queue** | Any failed problem returns after **1, 3, then 7 days** (spaced repetition). Solving after failing grows your **Resilience Score**. |
| **Gamification** | XP, levels, daily streaks, daily challenge, badges (Comeback Kid, Never Give Up, Phoenix…), animated rings, activity heatmap, leaderboards (weekly + all-time). |
| **Community** | Discussions, replies, up/down votes, shared solutions, and **Retry Stories** celebrating persistence. |
| **Retry Buddy** | Floating AI tutor on every page. Sees the current problem, your code and failed attempts. Gives hints first, never spoils unless asked. Streams responses. |
| **Admin Panel** | Role-based CRUD for DSA problems (signature, test cases, starter code per language) and aptitude questions. |
| **Auth** | Email/password (JWT in httpOnly cookie + bcrypt) and optional Google login. Dark/light theme, ⌘K command palette, fully responsive. |

## 🎨 Design

Retryout is styled as a *developer-meets-playful* dark-first experience:

- **Brand:** the supplied circular-R logo everywhere (navbar, favicon, auth pages, footer), "Retryout" wordmark in Space Grotesk with a purple→cyan gradient.
- **Palette:** deep navy `#0B0F19`, glassmorphism cards (`backdrop-blur`, 1px borders), electric purple `#7C5CFF`, neon green `#00E5A8`, amber streaks, pink-red errors — all as CSS variables with a full light mode.
- **Type:** Space Grotesk (headings), Inter (UI), JetBrains Mono (code/numbers).
- **Motion:** Framer Motion page transitions, hover-lift cards, 3D-tilt feature cards, animated sun/moon theme switch, typing-effect hero ("Failed?" → "Retry." → tagline), floating code snippets that flip *Wrong Answer → Accepted*, animated counters, skeleton loaders, confetti bursts and shake-on-failure verdicts, a spinning Retry button.
- **Signature moments:** the Retry Queue with 1/3/7-day spaced-repetition labels, Resilience Score ring, GitHub-style activity heatmap, Failure Insights chart, ⌘K command palette, and the Retry Buddy chat panel that streams responses with typing dots.
- **Responsive + accessible:** mobile-first grids, stacked coding page on small screens, focus rings, aria labels, `prefers-reduced-motion` respected.

## 🛠 Tech stack

- **Frontend:** React 19 + Vite, React Router 7, Tailwind CSS 4, Framer Motion, Monaco Editor, Recharts, react-hot-toast, canvas-confetti
- **Backend:** Node.js + Express 5, Mongoose (MongoDB), JWT + bcryptjs, Passport-free Google OAuth (ID-token verify), Zod validation, Helmet, CORS, express-rate-limit
- **Code execution:** [Judge0 CE](https://judge0.com) (free public instance — **user code never runs on our server**)
- **AI tutor:** Anthropic Claude or Google Gemini (called only from the backend; an offline hint engine works with no key)

## 🚀 Quick start (local, ~10 minutes)

You need **Node.js 20+** and **MongoDB** (local or Atlas — see below).

```bash
# 1. Clone and install everything
git clone <your-repo> Retryout && cd Retryout
npm run install:all

# 2. Configure the API
cp server/.env.example server/.env
#    open server/.env and set JWT_SECRET (any long random string)

# 3. Seed the database (22 problems, 45 aptitude Qs, demo users, community posts)
npm run seed

# 4. Run API + web app together
npm run dev
```

Open **http://localhost:5173**. The API runs on `http://localhost:5050`.

### Demo accounts (created by the seed)

| Role | Email | Password |
|---|---|---|
| Student (rich demo data) | `demo@retryout.dev` | `Demo@12345` |
| Admin | `admin@retryout.dev` | `Admin@12345` |
| Other demo students | `aarav@retryout.dev`, `meera@retryout.dev`, … | `Demo@12345` |

> Change `ADMIN_PASSWORD` in `server/.env` before deploying anywhere public.
> The login page shows a **"Use demo account"** button outside production.

## 🔑 Optional keys (each feature degrades gracefully without them)

Everything works locally with **zero API keys**. Add keys only for the features you want live:

| Feature | Where to get it | Env vars |
|---|---|---|
| **Judge0 via RapidAPI** (higher quotas) | [rapidapi.com](https://rapidapi.com) → Judge0 CE → pay-per-use (~$0.0017/run) | `JUDGE_PROVIDER=judge0-rapidapi`, `JUDGE0_RAPIDAPI_KEY`, `JUDGE0_RAPIDAPI_HOST` |
| **Self-hosted Judge0** (free, unlimited) | your own Judge0 server or local Docker — see below | `JUDGE_PROVIDER=judge0-custom`, `JUDGE0_URL`, `JUDGE0_AUTH_TOKEN` |
| **Retry Buddy (Claude)** | [console.anthropic.com](https://console.anthropic.com) API key | `ANTHROPIC_API_KEY` |
| **Retry Buddy (Gemini)** | [aistudio.google.com](https://aistudio.google.com) API key | `GEMINI_API_KEY` |
| **Google login** | [console.cloud.google.com](https://console.cloud.google.com) → OAuth client (Web) → authorized origin = your client URL | `GOOGLE_CLIENT_ID` (button hides when empty) |
| **MongoDB Atlas** | [mongodb.com/atlas](https://mongodb.com/atlas) free M0 cluster | `MONGODB_URI=mongodb+srv://user:pass@cluster…/retryout` |

With no AI key, Retry Buddy still answers using a built-in offline hint engine.

### Self-hosted Judge0 with Docker (free code judging)

The public `ce.judge0.com` instance is free but occasionally goes down. You can run your own Judge0 CE locally — free and unlimited:

```bash
git clone https://github.com/judge0/judge0.git && cd judge0
# set REDIS_PASSWORD and POSTGRES_PASSWORD in judge0.conf to random strings
# on Apple Silicon also set (Rosetta needs the headroom):
#   MEMORY_LIMIT=8388608
#   MAX_MEMORY_LIMIT=16777216
#   ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=true
#   ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=true
docker compose up -d        # API on http://localhost:2358
```

Then in `server/.env`:

```
JUDGE_PROVIDER=judge0-custom
JUDGE0_URL=http://localhost:2358
# Judge0 CE language ids (they differ from the public instance defaults):
JUDGE0_LANG_CPP=54
JUDGE0_LANG_JAVA=62
JUDGE0_LANG_PYTHON=71
JUDGE0_LANG_JAVASCRIPT=63
```

## 🗄 Database

Mongoose models: `User`, `Problem`, `AptitudeQuestion`, `AptitudeAttempt`, `AptitudeTest`, `Submission`, `Comment`, `ChatSession`, `Draft`, `ProblemProgress`, `Activity`. Indexes on slugs, topics, users and timestamps; hidden test cases are never sent to the client.

```bash
npm run seed        # full reseed of the retryout DB (idempotent-ish; wipes seeded content)
npm test            # API tests against retryout_test (auto-wiped)
npm run verify:problems   # re-runs every seed problem's reference solution
npm run build       # production build of the client → client/dist
```

## ☁️ Deploy (free tier)

Recommended layout: **Vercel** (frontend) + **Render** (API) + **MongoDB Atlas** (DB).

1. **Atlas:** create a free M0 cluster → Database Access (user/password) → Network Access (allow `0.0.0.0/0` for Render) → copy the `mongodb+srv://` URI into `MONGODB_URI`.
2. **Render:** New → Web Service → connect repo → root directory `server` → build `npm install`, start `npm start`. Set env vars from `server/.env.example` (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-app.vercel.app`, `COOKIE_SAMESITE=lax`).
3. **Vercel:** import repo → root directory `client` → build `npm run build`, output `dist`. A ready-made `client/vercel.json` already rewrites `/api/*` to your backend (replace `REPLACE-WITH-RENDER-URL` with your Render URL) and falls back to `index.html` for client-side routes — so the auth cookie stays first-party (Safari blocks third-party cookies). Leave `VITE_API_URL` empty.

4. Run `npm run seed` once against the Atlas URI (locally with `MONGODB_URI` pointed at Atlas).

## 🎬 Demo script for judges (≈5 min)

1. **Landing** — typewriter "Failed? → Retry.", live counters, floating Wrong Answer → Accepted snippets.
2. **Log in as `demo@retryout.dev`** → Dashboard: daily challenge, Retry Queue, Resilience ring, failure-insights chart, heatmap.
3. **Practice → open a problem** → Monaco editor, pick Python, **Run** (sample tests), deliberately submit a wrong answer → verdict shake + "Not yet. Every retry gets you closer." + Retry button. Then ask **Retry Buddy → "Why did I fail?"**.
4. **Aptitude → timed test** → answer a few, submit, show the score report + per-topic chart.
5. **Community** → open a Retry Story, upvote, reply.
6. **Leaderboard** → weekly board with the demo students.
7. **Admin** (`admin@retryout.dev`) → create/edit a problem or aptitude question live.
8. Toggle **dark/light mode**, open **⌘K**, resize to mobile width.

## 📁 Structure

```
client/   React app (src/pages, src/components, src/context, src/lib)
server/   Express API (src/routes, src/controllers, src/models, src/services, src/seed, tests/)
scripts/  Brand-asset generator
assets/   Logo source
```

## 🧪 Tests

`npm test` runs 25 API tests (auth, problems, submissions with a fake judge, admin CRUD, aptitude tests, community) against `retryout_test`. No real code execution or AI calls happen in tests.

---

<p align="center"><sub>Built with 💜 for students who refuse to quit. Fail. Retry. Crack it.</sub></p>
