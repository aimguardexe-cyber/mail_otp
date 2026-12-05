# mail_otp — Web Control Panel

A minimal, responsive 2D flat web dashboard built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **shadcn/ui** to manage `mail_otp` email worker jobs via the backend REST API.

## Features

- **Real-Time Job Monitoring**: Auto-refreshes every 3 seconds with live KPI cards (`Total Emails`, `Running Workers`, `Combined Uptime`).
- **Per-Email Controls**: Add new email jobs, toggle `isrunning` (`true`/`false`), reset uptime, or remove jobs with confirmation.
- **Bulk Actions**: Start or stop all workers in one click.
- **Search, Filter & Pagination**: Filter by email or status (`All`, `Running`, `Stopped`) with 10 jobs per page.
- **Responsive 2D Flat UI**: Clean desktop table and dedicated mobile card layout with light/dark theme support.

## Tech Stack

- React 19 + TypeScript
- Vite 8 + Tailwind CSS v4
- shadcn/ui (`base-nova`) + Lucide Icons

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables (optional for local dev proxy, required for standalone build/preview):

   ```bash
   cp .env.example .env
   ```

   Update `VITE_API_URL` in `.env`:

   ```env
   VITE_API_URL=http://127.0.0.1:8000
   ```

## Scripts

- **Development server** (proxies `/api` to `http://127.0.0.1:8000`):

  ```bash
  npm run dev
  ```

- **Typecheck & Lint**:

  ```bash
  npm run typecheck
  npm run lint
  ```

- **Production build & preview**:

  ```bash
  npm run build
  npm run preview
  ```

## Expected Backend API Endpoints

- `POST /api/auth/login` — Authenticate with `{ username, password }` -> returns `{ token, expires_in, user }`
- `GET /api/auth/verify` — Validate `Authorization: Bearer <token>` and return user role/expiry
- `GET /api/jobs` — List email jobs (all for `developer`, own jobs only for `user`)
- `POST /api/jobs` — Start a new 16-day job (`{ email, isrunning: true }`)
- `PATCH /api/jobs/:email` — Update `isrunning`, `uptime`, or `reset_uptime` (scoped by owner)
- `POST /api/jobs/bulk-status` — Bulk update `isrunning` (scoped by owner)
- `DELETE /api/jobs/:email` — Delete a job (scoped by owner)
- `GET /api/users` — List client user accounts (`developer` only)
- `POST /api/users` — Create user with `{ username, password, expires_at }` (`developer` only)
- `PATCH /api/users/:username` — Update user expiry, password, or active status (`developer` only)
- `DELETE /api/users/:username` — Delete user and their jobs (`developer` only)

---

Built by [@dlrpushpa](https://t.me/DLRPUSHPA)
