from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field


# ---- Auth ----
class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---- Workspaces ----
class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class WorkspaceOut(BaseModel):
    id: str
    name: str
    created_at: datetime

    class Config:
        from_attributes = True


# ---- Documents ----
class DocumentOut(BaseModel):
    id: str
    filename: str
    num_chunks: int
    created_at: datetime

    class Config:
        from_attributes = True


class IngestResult(BaseModel):
    document: DocumentOut
    deduplicated: bool  # True if this exact content already existed (no new chunks made)


# ---- Chat ----
class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


class Citation(BaseModel):
    document: str
    chunk_index: int
    snippet: str


class RetrievedChunkDebug(BaseModel):
    document: str
    chunk_index: int
    similarity: float
    preview: str


class ToolCallLogEntry(BaseModel):
    tool_name: str
    arguments: Dict[str, Any]
    result: Dict[str, Any]
    status: str


class ChatResponse(BaseModel):
    answer: str
    citations: List[Citation]
    tool_calls: List[ToolCallLogEntry]
    debug_retrieval: List[RetrievedChunkDebug]
    latency_ms: int
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0

class ChatMessageOut(BaseModel):
    id: str
    role: str
    content: str
    citations: List[Dict[str, Any]]
    created_at: datetime

    class Config:
        from_attributes = True


class ToolCallOut(BaseModel):
    id: str
    tool_name: str
    arguments: Dict[str, Any]
    result: Dict[str, Any]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
