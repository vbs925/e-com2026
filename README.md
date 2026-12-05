# VOLTIQ (`e-com2026`)

Curated next-generation electronics e-commerce platform built with Next.js 16.5, a dedicated TypeScript REST backend, and **Neon PostgreSQL**.

## Project Structure

```text
e-com2026/
├── frontend/         # Next.js 16.5 App Router storefront (dark-mode VOLTIQ UI)
├── backend/          # Node.js / TypeScript REST API (/api/v1), Neon PostgreSQL repository & tests
├── AGENTS.md         # Blueprint-driven development rules
└── .agents/          # Workspace skill registration
```

## Getting Started

### 1. Frontend

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 2. Backend & Neon PostgreSQL

```bash
cd backend
cp .env.example .env.local
# Paste your Neon DATABASE_URL and DIRECT_DATABASE_URL into backend/.env.local
npm install
npm run db:migrate   # applies backend/src/db/schema.sql to Neon
npm run db:seed      # seeds 4 disciplines, 6 products, initial users & reviews
npm run dev          # starts http://localhost:4000/api/v1 (health: /health)
```

*(If `DATABASE_URL` is left empty locally, the backend falls back to a seeded in-memory store for quick offline development.)*

### 3. Tests & Typecheck

```bash
cd backend
npm run typecheck
npm run build
npm test
```
