from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import get_current_user, get_owned_workspace
from app.models.models import User, Document
from app.schemas import DocumentOut, IngestResult
from app.services.ingestion import ingest_document

router = APIRouter(prefix="/workspaces/{workspace_id}/documents", tags=["documents"])

ALLOWED_EXTENSIONS = (".pdf", ".docx", ".txt", ".md")


@router.get("", response_model=List[DocumentOut])
def list_documents(workspace_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    get_owned_workspace(workspace_id, db, user)  # tenancy check
    return db.query(Document).filter(Document.workspace_id == workspace_id).order_by(Document.created_at).all()


@router.post("", response_model=IngestResult)
async def upload_document(
    workspace_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    get_owned_workspace(workspace_id, db, user)  # tenancy check

    if not file.filename.lower().endswith(ALLOWED_EXTENSIONS):
        raise HTTPException(status_code=400, detail=f"Unsupported file type. Allowed: {ALLOWED_EXTENSIONS}")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Empty file")

    try:
        document, deduplicated = ingest_document(db, workspace_id, file.filename, raw_bytes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return IngestResult(document=document, deduplicated=deduplicated)
