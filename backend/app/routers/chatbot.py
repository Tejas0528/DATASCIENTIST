"""Conversational AI Business Assistant endpoints."""

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.schemas.ai import ChatRequest
from app.services.ai_service import clear_chat_history, get_chat_history, handle_chat_question
from app.utils.response import success_response

router = APIRouter(prefix="/ai/chat", tags=["AI Assistant"])


@router.post("")
def ask_chatbot(payload: ChatRequest, current_user: dict = Depends(get_current_user)):
    """Submit a natural-language business intelligence question for the active dataset."""
    result = handle_chat_question(
        user_id=current_user["id"],
        dataset_id=payload.dataset_id,
        question=payload.question,
        date_range=payload.date_range or "all",
    )
    return success_response(data=result, message="Response generated.")


@router.get("/history")
def chat_history(
    dataset_id: str = Query(...),
    current_user: dict = Depends(get_current_user),
):
    """Retrieve conversation history for a dataset."""
    messages = get_chat_history(current_user["id"], dataset_id)
    return success_response(data=messages, message="Chat history retrieved.")


@router.delete("/history")
def delete_chat_history(
    dataset_id: str = Query(...),
    current_user: dict = Depends(get_current_user),
):
    """Clear conversation history for a dataset."""
    clear_chat_history(current_user["id"], dataset_id)
    return success_response(message="Chat history cleared.")
