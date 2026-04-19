# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

CafeCito — internal catalog management app for an artisanal café. No authentication. Interface entirely in Spanish.

## Running the app

**Backend** (port 8000, run from repo root):
```bash
source backend/.venv/bin/activate
uvicorn backend.main:app --reload --port 8000
```

**Frontend** (port 5173):
```bash
cd frontend
npm run dev
```

The frontend proxies `/api/*` to `localhost:8000`.

## Stack

- Backend: FastAPI + SQLAlchemy + SQLite (`cafecito.db` created in `backend/` on first run)
- Frontend: React 19 + Vite 8 + Tailwind CSS v4 (via `@tailwindcss/vite` plugin)
- Pydantic v2 schemas

## Tailwind v4 notes

Tailwind v4 does not use a `tailwind.config.js`. Colors are defined as CSS custom properties in `frontend/src/index.css` under `@theme`. Use `bg-cafe-cream`, `text-cafe-dark`, etc.

## Seed data

Runs automatically on FastAPI startup via `@app.on_event("startup")`. Idempotent — skips if categories already exist. Edit `backend/seed.py` to change initial data.

## Key constraints

- All UI text must be in Spanish
- Deleting a category with associated products returns HTTP 400; frontend shows error in confirmation dialog
- No external database server required
