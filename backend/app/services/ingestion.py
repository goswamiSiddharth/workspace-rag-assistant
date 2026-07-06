from sqlalchemy.orm import Session

from app.models.models import Document, Chunk
from app.services.chunking import extract_text, chunk_text, hash_content
from app.services.embeddings import embed_texts


def ingest_document(db: Session, workspace_id: str, filename: str, raw_bytes: bytes):
    """
    Returns (document, deduplicated: bool).
    Idempotent: the (workspace_id, content_hash) unique constraint means
    re-uploading the exact same file into the same workspace is a no-op -
    we detect it up front and skip re-chunking/re-embedding entirely.
    """
    text = extract_text(filename, raw_bytes)
    content_hash = hash_content(text)

    existing = (
        db.query(Document)
        .filter(Document.workspace_id == workspace_id, Document.content_hash == content_hash)
        .first()
    )
    if existing:
        return existing, True

    chunks = chunk_text(text)
    if not chunks:
        raise ValueError("No extractable text found in this document")

    embeddings = embed_texts(chunks, task_type="RETRIEVAL_DOCUMENT")

    document = Document(
        workspace_id=workspace_id,
        filename=filename,
        content_hash=content_hash,
        num_chunks=len(chunks),
    )
    db.add(document)
    db.flush()  # get document.id

    for idx, (chunk_str, vec) in enumerate(zip(chunks, embeddings)):
        db.add(Chunk(
            workspace_id=workspace_id,
            document_id=document.id,
            chunk_index=idx,
            content=chunk_str,
            embedding=vec,
        ))

    db.commit()
    db.refresh(document)
    return document, False
