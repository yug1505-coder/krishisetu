# KrishiSetu

KrishiSetu is a full-stack smart crop management, agronomy knowledge search, and crop health diagnostics platform built with React, TypeScript, Tailwind CSS, Express, and PostgreSQL.

## Monorepo Structure

```text
krishisetu/
├── backend/                  # Node.js + Express + TypeScript + PostgreSQL API
│   └── src/
│       ├── config/db.ts      # pg Pool & auto-initialized PostgreSQL schema
│       ├── middleware/auth.ts# JWT Bearer authentication middleware
│       ├── routes/           # auth, crops, knowledge, scans API routes
│       ├── utils/            # textChunker & embeddings (Gemini/OpenAI + fallback)
│       └── server.ts         # Express app & route mounting
├── frontend/                 # React + Vite + TypeScript + Tailwind CSS UI
│   └── src/
│       ├── components/       # AuthPage, Layout, Dashboard, Crops, Knowledge, Scans
│       ├── context/          # AuthContext (/api/auth/me hydration)
│       └── lib/api.ts        # Fetch wrapper with Bearer token injection
├── .env.example              # Environment variable template
└── .gitignore
```

## Database Schema Highlights

Initialized automatically on backend startup via `initDb()` in `backend/src/config/db.ts`:

- `users`: Farmer accounts (`id`, `name`, `email`, `password_hash`, `role`, `created_at`).
- `crops`: Tracked field crops (`id`, `user_id`, `name`, `variety`, `planted_date`, `area_acres`, `status`, `created_at`).
- `documents`: Agronomy knowledge base documents (`id`, `title`, `category`, `content`, `uploaded_by`, `created_at`).
- `document_chunks`: Overlapping text chunks for hybrid RAG search:
  - `search_vector TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', content)) STORED`
  - `idx_document_chunks_search_vector` GIN index on `search_vector`
  - `embedding JSONB` for cosine-similarity semantic scoring
- `scans`: Crop health scans and AI/fallback diagnoses (`id`, `user_id`, `crop_id`, `image_url`, `notes`, `symptoms`, `disease_name`, `confidence`, `severity`, `treatment`, `prevention`, `created_at`).

## Local Setup

### 1. Prerequisites
- Node.js 18+
- PostgreSQL 14+

### 2. Environment Variables
Copy `.env.example` to `backend/.env` (or `.env` in `backend/`) and configure:

```env
PORT=5000
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/krishisetu
GEMINI_API_KEY=
OPENAI_API_KEY=
```

*(If `GEMINI_API_KEY` and `OPENAI_API_KEY` are omitted, embeddings and crop scan diagnostics automatically use deterministic local fallbacks.)*

### 3. Backend
```bash
cd backend
npm install
npm run build
npm run dev
```

### 4. Frontend
```bash
cd frontend
npm install
npm run build
npm run dev
```

Optional frontend env (`frontend/.env`):
```env
VITE_API_URL=http://localhost:5000
```

## API Routes Summary

| Prefix | Endpoints | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/health` | `GET /` | Public | Service health check |
| `/api/auth` | `POST /register`, `POST /login`, `GET /me` | Mixed | User registration, JWT login, profile hydration |
| `/api/crops` | `GET /`, `POST /`, `PUT /:id`, `DELETE /:id` | Bearer JWT | Manage user crops |
| `/api/knowledge` | `GET /documents`, `POST /documents`, `POST /search` | Bearer JWT | Index documents & run hybrid keyword + semantic search |
| `/api/scans` | `GET /`, `POST /`, `DELETE /:id` | Bearer JWT | Run crop health diagnosis & manage scan history |
