from typing import Dict, Any, Callable
import httpx
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.orm import Session

from app.config import settings
from app.models.models import Task


# ---- Argument schemas (validated BEFORE anything runs) ----
class SaveTaskArgs(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=2000)


class SendNotificationArgs(BaseModel):
    message: str = Field(min_length=1, max_length=1000)


# ---- Gemini function-calling declarations ----
TOOL_DECLARATIONS = [
    {
        "name": "save_task",
        "description": "Save a task/to-do into the current workspace so the user can track it later.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "title": {"type": "STRING", "description": "Short task title"},
                "description": {"type": "STRING", "description": "Optional extra detail"},
            },
            "required": ["title"],
        },
    },
    {
        "name": "send_notification",
        "description": "Send a short summary message to the workspace's Discord channel.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "message": {"type": "STRING", "description": "The summary text to send"},
            },
            "required": ["message"],
        },
    },
]

_SCHEMAS = {
    "save_task": SaveTaskArgs,
    "send_notification": SendNotificationArgs,
}


def _exec_save_task(db: Session, workspace_id: str, args: SaveTaskArgs) -> Dict[str, Any]:
    task = Task(workspace_id=workspace_id, title=args.title, description=args.description)
    db.add(task)
    db.commit()
    db.refresh(task)
    return {"task_id": task.id, "title": task.title}


def _exec_send_notification(db: Session, workspace_id: str, args: SendNotificationArgs) -> Dict[str, Any]:
    if not settings.discord_webhook_url:
        return {"sent": False, "reason": "No DISCORD_WEBHOOK_URL configured"}
    resp = httpx.post(settings.discord_webhook_url, json={"content": args.message}, timeout=10)
    return {"sent": resp.status_code in (200, 204), "status_code": resp.status_code}


_EXECUTORS: Dict[str, Callable] = {
    "save_task": _exec_save_task,
    "send_notification": _exec_send_notification,
}


class ToolExecutionResult(BaseModel):
    tool_name: str
    arguments: Dict[str, Any]
    result: Dict[str, Any]
    status: str  # "success" | "error"


def run_tool(db: Session, workspace_id: str, tool_name: str, raw_args: Dict[str, Any]) -> ToolExecutionResult:
    """
    Safe execution path: unknown tool name -> error, not a crash.
    Malformed/missing args -> caught by pydantic validation -> error, not a crash.
    Nothing here ever executes with unvalidated input.
    """
    schema = _SCHEMAS.get(tool_name)
    if schema is None:
        return ToolExecutionResult(
            tool_name=tool_name, arguments=raw_args, result={"error": f"Unknown tool '{tool_name}'"}, status="error"
        )

    try:
        args = schema(**raw_args)
    except ValidationError as e:
        return ToolExecutionResult(
            tool_name=tool_name, arguments=raw_args, result={"error": f"Invalid arguments: {e}"}, status="error"
        )

    try:
        result = _EXECUTORS[tool_name](db, workspace_id, args)
        return ToolExecutionResult(
            tool_name=tool_name, arguments=args.model_dump(), result=result, status="success"
        )
    except Exception as e:
        return ToolExecutionResult(
            tool_name=tool_name, arguments=args.model_dump(), result={"error": str(e)}, status="error"
        )
