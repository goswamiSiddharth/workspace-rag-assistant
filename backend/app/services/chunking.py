import hashlib
import io
from typing import List

from pypdf import PdfReader
from docx import Document as DocxDocument

from app.config import settings


def extract_text(filename: str, raw_bytes: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(raw_bytes))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    if lower.endswith(".docx"):
        doc = DocxDocument(io.BytesIO(raw_bytes))
        return "\n".join(p.text for p in doc.paragraphs)
    # Fallback: treat as plain text (.txt, .md, etc.)
    return raw_bytes.decode("utf-8", errors="ignore")


def hash_content(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def chunk_text(text: str) -> List[str]:
    """
    Simple sliding-window character chunker with overlap.
    Chosen over token-based/semantic chunking for predictability and zero
    extra dependencies - good enough for the doc sizes this assistant handles.
    Splits on paragraph boundaries where possible so chunks don't cut mid-sentence.
    """
    size = settings.chunk_size
    overlap = settings.chunk_overlap
    text = text.strip()
    if not text:
        return []

    paragraphs = [p for p in text.split("\n") if p.strip()]
    chunks: List[str] = []
    current = ""

    for para in paragraphs:
        if len(current) + len(para) + 1 <= size:
            current = f"{current}\n{para}" if current else para
        else:
            if current:
                chunks.append(current.strip())
            # If a single paragraph is itself too big, hard-split it.
            if len(para) > size:
                start = 0
                while start < len(para):
                    chunks.append(para[start:start + size].strip())
                    start += size - overlap
                current = ""
            else:
                current = para

    if current:
        chunks.append(current.strip())

    # Apply overlap between adjacent chunks for better retrieval continuity.
    if overlap > 0 and len(chunks) > 1:
        overlapped = [chunks[0]]
        for i in range(1, len(chunks)):
            tail = chunks[i - 1][-overlap:]
            overlapped.append((tail + "\n" + chunks[i]).strip())
        return overlapped

    return chunks
