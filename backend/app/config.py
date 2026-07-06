import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    All secrets come from environment variables ONLY.
    Never hardcode keys here. See .env.example for the full list.
    """
    database_url: str = os.getenv("DATABASE_URL", "")
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    jwt_secret: str = os.getenv("JWT_SECRET", "")
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 days
    discord_webhook_url: str = os.getenv("DISCORD_WEBHOOK_URL", "")

    chat_model: str = os.getenv("CHAT_MODEL", "gemini-2.0-flash")
    embedding_model: str = os.getenv("EMBEDDING_MODEL", "text-embedding-004")
    embedding_dim: int = int(os.getenv("EMBEDDING_DIM", "768"))

    chunk_size: int = 900          # characters, not tokens - simple & predictable
    chunk_overlap: int = 150
    retrieval_top_k: int = 6

    class Config:
        env_file = ".env"


settings = Settings()

if not settings.jwt_secret:
    # Fail loudly at startup rather than silently signing tokens with an empty secret.
    raise RuntimeError(
        "JWT_SECRET is not set. Copy .env.example to .env and fill it in."
    )
