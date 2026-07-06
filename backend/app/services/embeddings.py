from typing import List

from google import genai
from tenacity import retry, stop_after_attempt, wait_exponential

from app.config import settings

_client = genai.Client(api_key=settings.gemini_api_key)


@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=1, max=8))
def _embed_batch(texts: List[str], task_type: str) -> List[List[float]]:
    result = _client.models.embed_content(
        model=settings.embedding_model,
        contents=texts,
        config={"task_type": task_type, "output_dimensionality": settings.embedding_dim},
    )
    return [e.values for e in result.embeddings]


def embed_texts(texts: List[str], task_type: str = "RETRIEVAL_DOCUMENT") -> List[List[float]]:
    if not texts:
        return []
    BATCH_SIZE = 100
    all_embeddings = []
    for i in range(0, len(texts), BATCH_SIZE):
        batch = texts[i:i + BATCH_SIZE]
        all_embeddings.extend(_embed_batch(batch, task_type))
    return all_embeddings


def embed_query(text: str) -> List[float]:
    vecs = embed_texts([text], task_type="RETRIEVAL_QUERY")
    return vecs[0]