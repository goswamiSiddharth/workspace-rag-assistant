from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import get_current_user, get_owned_workspace
from app.models.models import User, Workspace
from app.schemas import WorkspaceCreate, WorkspaceOut

router = APIRouter(prefix="/workspaces", tags=["workspaces"])


@router.get("", response_model=List[WorkspaceOut])
def list_workspaces(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Workspace).filter(Workspace.user_id == user.id).order_by(Workspace.created_at).all()


@router.post("", response_model=WorkspaceOut)
def create_workspace(payload: WorkspaceCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ws = Workspace(user_id=user.id, name=payload.name)
    db.add(ws)
    db.commit()
    db.refresh(ws)
    return ws


@router.delete("/{workspace_id}")
def delete_workspace(workspace_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ws = get_owned_workspace(workspace_id, db, user)
    db.delete(ws)
    db.commit()
    return {"deleted": True}
