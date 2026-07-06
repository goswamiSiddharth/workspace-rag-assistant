from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import get_current_user, get_owned_workspace
from app.models.models import User, ChatMessage, ToolCall
from app.schemas import ChatRequest, ChatResponse, ChatMessageOut, ToolCallOut
from app.services.rag_chat import run_chat_turn

router = APIRouter(prefix="/workspaces/{workspace_id}", tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
def chat(
    workspace_id: str,
    payload: ChatRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    get_owned_workspace(workspace_id, db, user)  # tenancy check

    try:
        result = run_chat_turn(db, workspace_id, payload.message)
    except Exception as e:
        # LLM call failed/slow/errored - don't lose the user's message or crash the request.
        db.add(ChatMessage(workspace_id=workspace_id, role="user", content=payload.message))
        db.commit()
        raise HTTPException(status_code=502, detail=f"Assistant is temporarily unavailable: {e}")

    db.add(ChatMessage(workspace_id=workspace_id, role="user", content=payload.message))
    db.add(ChatMessage(
        workspace_id=workspace_id,
        role="assistant",
        content=result["answer"],
        citations=result["citations"],
        debug_retrieval={"chunks": result["debug_retrieval"], "hit": result["retrieval_hit"]},
        latency_ms=result["latency_ms"],
    ))
    for t in result["tool_calls"]:
        db.add(ToolCall(
            workspace_id=workspace_id,
            tool_name=t["tool_name"],
            arguments=t["arguments"],
            result=t["result"],
            status=t["status"],
        ))
    db.commit()

    return ChatResponse(**result)


@router.get("/messages", response_model=List[ChatMessageOut])
def get_messages(workspace_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    get_owned_workspace(workspace_id, db, user)
    return (
        db.query(ChatMessage)
        .filter(ChatMessage.workspace_id == workspace_id)
        .order_by(ChatMessage.created_at)
        .all()
    )


@router.get("/tool-calls", response_model=List[ToolCallOut])
def get_tool_calls(workspace_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    get_owned_workspace(workspace_id, db, user)
    return (
        db.query(ToolCall)
        .filter(ToolCall.workspace_id == workspace_id)
        .order_by(ToolCall.created_at.desc())
        .all()
    )
