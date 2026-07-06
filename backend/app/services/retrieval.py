from typing import List
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.models.models import Chunk, Document
from app.services.embeddings import embed_query
from app.config import settings


@dataclass
class RetrievedChunk:
    document_name: str
    chunk_index: int
    content: str
    similarity: float


def retrieve(db: Session, workspace_id: str, query: str, top_k: int = None) -> List[RetrievedChunk]:
    """
    THE isolation boundary for this whole app.

    The workspace_id filter is part of the SQL WHERE clause that runs
    alongside the vector distance ORDER BY - it is not applied after
    fetching rows. Postgres never even considers another workspace's
    vectors when computing nearest neighbors here, so there is no code
    path where workspace B's chunks can be scored, returned, or cited
    for a workspace A query.
    """
    top_k = top_k or settings.retrieval_top_k
    query_vec = embed_query(query)

    distance = Chunk.embedding.cosine_distance(query_vec)
    rows = (
        db.query(Chunk, Document.filename, distance.label("distance"))
        .join(Document, Chunk.document_id == Document.id)
        .filter(Chunk.workspace_id == workspace_id)  # <-- isolation, inside the query
        .order_by(distance)
        .limit(top_k)
        .all()
    )

    results = []
    for chunk, filename, dist in rows:
        similarity = 1 - float(dist)  # cosine_distance -> similarity
        results.append(
            RetrievedChunk(
                document_name=filename,
                chunk_index=chunk.chunk_index,
                content=chunk.content,
                similarity=round(similarity, 4),
            )
        )
    return results
