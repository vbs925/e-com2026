# VOLTIQ (`e-com2026`)

Curated next-generation electronics e-commerce platform built with Next.js 16.5 and a dedicated TypeScript REST backend.

## Project Structure

```text
e-com2026/
├── frontend/         # Next.js 16.5 App Router storefront (dark-mode VOLTIQ UI)
├── backend/          # Node.js / TypeScript REST API (/api/v1), PostgreSQL schema & tests
├── AGENTS.md         # Blueprint-driven development rules
└── .agents/          # Workspace skill registration
```

## Getting Started

### Frontend

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Backend

```bash
cd backend
cp .env.example .env.local
npm run dev
```

API runs at [http://localhost:4000/api/v1](http://localhost:4000/api/v1) with health check at [http://localhost:4000/health](http://localhost:4000/health).

Run backend unit & API integration tests:

```bash
cd backend
npm test
```
