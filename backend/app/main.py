from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import engine, Base
from app.routers import auth_router, workspaces_router, documents_router, chat_router

app = FastAPI(title="Multi-Workspace Document Assistant")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://workspace-rag-assistant.vercel.app"],  # tighten to your deployed frontend origin before shipping
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(workspaces_router.router)
app.include_router(documents_router.router)
app.include_router(chat_router.router)


@app.on_event("startup")
def on_startup():
    with engine.connect() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        conn.commit()
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health():
    return {"status": "ok"}
