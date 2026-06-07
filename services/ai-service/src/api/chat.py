import json
import logging
import os
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from src.engine.simple_engine import SimpleEngine

logger = logging.getLogger(__name__)

SERVICE_TOKEN = os.getenv("SERVICE_TOKEN", "dev-service-token-change-me")

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    model_config_data: dict
    messages: list[dict]
    prompt_template: str | None = None


class GenerateTitleRequest(BaseModel):
    content: str
    model_config_data: dict | None = None
    prompt_template: str | None = None


async def verify_service_token(authorization: str = Header(None)):
    expected = f"Bearer {SERVICE_TOKEN}"
    if not authorization or authorization != expected:
        raise HTTPException(status_code=401, detail="Invalid service token")


@router.post("/stream")
async def chat_stream(
    body: ChatRequest,
    _token: None = Depends(verify_service_token),
):
    engine = SimpleEngine()

    return StreamingResponse(
        engine.chat_stream(
            model_config=body.model_config_data,
            messages=body.messages,
            prompt_template=body.prompt_template,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/complete")
async def chat_complete(
    body: ChatRequest,
    _token: None = Depends(verify_service_token),
):
    engine = SimpleEngine()
    content = await engine.chat_complete(
        model_config=body.model_config_data,
        messages=body.messages,
        prompt_template=body.prompt_template,
    )
    return {"content": content}


@router.post("/generate-title")
async def generate_title(
    body: GenerateTitleRequest,
    _token: None = Depends(verify_service_token),
):
    engine = SimpleEngine()
    title = await engine.generate_title(
        content=body.content,
        model_config_data=body.model_config_data,
        prompt_template=body.prompt_template,
    )
    return {"title": title}