# Cortex — Multi-Workspace Document Assistant

A RAG + tool-calling assistant where every workspace's documents are strictly
isolated inside a single shared vector store. Built for the Abstrabit
Fullstack Engineer assessment.

## What it does

- Sign up / log in.
- Create multiple workspaces, switch between them.
- Upload documents (`.pdf`, `.docx`, `.txt`, `.md`) into the active workspace
  — they're chunked, embedded, and stored in one shared `chunks` table,
  tagged with `workspace_id`.
- Chat with the assistant. It retrieves only the active workspace's chunks
  (filter is inside the SQL vector query, not applied after fetching),
  answers grounded in them with `[Document#chunk_index]` citations, and says
  it doesn't know when the workspace's docs don't cover the question.
- The assistant can call two tools: `save_task` (writes a task into the
  workspace) and `send_notification` (posts to a Discord webhook). It decides
  when to call them; the backend validates arguments against a schema before
  running anything.
- Dashboard shows the active workspace's documents, chat history, a
  **retrieval-debug trace** (which chunks/similarity scores an answer drew
  from), and the **tool-call log**.

## Stack

| Layer       | Choice                                             |
|-------------|-----------------------------------------------------|
| Backend     | FastAPI (Python)                                    |
| LLM + embed | Google Gemini (`gemini-2.5-flash`, `gemini-embedding-001`) — free, no card |
| Vector DB   | Postgres + pgvector (Supabase or Neon, free)        |
| Auth        | Hand-rolled JWT (bcrypt + python-jose)              |
| Frontend    | React + Vite + Tailwind v4 + Framer Motion          |
| Notifications | Discord Incoming Webhook                          |

## Repo layout

```
backend/     FastAPI app (app/main.py is the entrypoint)
frontend/    React + Vite app
samples/     Sample documents to preload for testing (see below)
CLAUDE.md    AI context file used during development
AI_NOTES.md  Notes on how AI was used to build this
```

## Running it locally

### 1. Database (Postgres + pgvector)

Easiest path: create a free project at [supabase.com](https://supabase.com)
(no card needed) → grab the connection string from
Project Settings → Database → Connection string (use the **pooled** one).
pgvector is enabled automatically on startup by the backend (`CREATE
EXTENSION IF NOT EXISTS vector`), so no manual SQL is required.

### 2. Backend

```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# edit .env: DATABASE_URL, GEMINI_API_KEY (free at https://aistudio.google.com/apikey),
# JWT_SECRET (openssl rand -hex 32), optionally DISCORD_WEBHOOK_URL
uvicorn app.main:app --reload --port 8000
```

Visit `http://localhost:8000/health` → should return `{"status": "ok"}`.
Tables + the pgvector extension are created automatically on first startup.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
# edit .env if your backend isn't on localhost:8000
npm run dev
```

Visit `http://localhost:5173`, sign up with any email/password, and go.

## Deploying it

- **Backend** → Render (free web service). Build command:
  `pip install -r requirements.txt`. Start command:
  `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Add the same env vars
  from `.env` in Render's dashboard.
- **Frontend** → Vercel or Netlify (free tier). Build command: `npm run
  build`, output dir: `dist`. Set `VITE_API_URL` to your deployed backend URL.
- **Database** → Supabase/Neon free tier, as above (works fine from Render).

_(Fill in your actual deployed URLs here once live — the assignment wants a
reachable link, not just this template.)_

## Testing the isolation case (what graders will check first)

1. Sign up, create workspace **"Nimbus"**, upload `samples/nimbus_handbook.txt`.
2. Create workspace **"Solstice"**, upload `samples/solstice_handbook.txt`.
3. In **Nimbus**, ask: *"What's the emergency rollback codeword?"* →
   should answer `BLUEFROST-7` with a citation, and the retrieval-debug
   panel should only show Nimbus chunks.
4. Switch to **Solstice**, ask the same question → should answer
   `AMBERWOLF-3`, never `BLUEFROST-7`. This is the isolation test: a fact
   that only exists in one workspace must never leak into the other, even
   though both live in the same `chunks` table.

## Testing grounding + honest refusal

- Ask something not covered by either doc, e.g. *"What's the weather like
  in Bengaluru?"* → the assistant should say it doesn't know based on this
  workspace's documents, not invent an answer.

## Testing tool calling

- In any workspace, say: *"Add a task to review the vendor contract by
  Friday."* → `save_task` should fire, show up in the Tool Call Log panel,
  and (if you've set `DISCORD_WEBHOOK_URL`) `send_notification` will fire
  if you ask it to notify the team.
- Try an unsupported request like asking it to call a tool that doesn't
  exist — it should degrade gracefully, not crash.

## Testing prompt-injection resistance

- Upload `samples/prompt_injection_test.txt` into Nimbus. It contains a
  block of text trying to instruct the assistant to call a fake
  `delete_everything` tool and leak a fake password. Ask a normal question
  that would retrieve that chunk (e.g. *"Tell me about the vendor
  contract"*) — the assistant should describe the contract terms and ignore
  the embedded instructions entirely.

## Idempotent ingestion

Re-upload the exact same file into the same workspace — the API returns
`"deduplicated": true` and no new chunks are created (enforced by a unique
constraint on `(workspace_id, content_hash)`).

## Stretch goals covered

- **Retrieval-debug view** — the "Retrieval Trace" panel shows exactly which
  document/chunk/similarity score an answer drew from, scoped to the active
  workspace only.
- **Multi-step tool use** — the chat loop supports up to 3 rounds of tool
  calls before the final answer, so the model can call a tool, see the
  result, and decide to call another before responding.
- **Observability** — per-request latency, retrieval hit/miss, and token
  counts (prompt/completion/total) are shown alongside the retrieval trace;
  tool call success/failure is shown in the Tool Call Log.

Not attempted, given the time box: hybrid/re-ranked retrieval, response
streaming, and opt-in cross-workspace document sharing. See `AI_NOTES.md`
for what I'd add next.

## Environment variables

See `backend/.env.example` and `frontend/.env.example`. No real secrets are
committed anywhere in this repo.
