import asyncio
import json
import logging
from typing import AsyncGenerator

from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, AIMessage

from src.engine.llm_factory import LLMFactory

logger = logging.getLogger(__name__)


class SimpleEngine:
    async def chat_stream(
        self,
        model_config: dict,
        messages: list[dict],
        prompt_template: str | None = None,
    ) -> AsyncGenerator[str, None]:
        llm = LLMFactory.create(
            provider=model_config["provider"],
            api_key=model_config["api_key"],
            base_url=model_config["base_url"],
            model_name=model_config["model_name"],
        )

        history: list[BaseMessage] = []

        if prompt_template:
            history.append(SystemMessage(content=prompt_template))

        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role == "system":
                history.append(SystemMessage(content=content))
            elif role == "assistant":
                history.append(AIMessage(content=content))
            else:
                history.append(HumanMessage(content=content))

        logger.info("LLM stream started", extra={"model": model_config.get("model_name")})

        STREAM_TIMEOUT = 30  # 首个 chunk 超时（秒），避免无效配置导致无限挂起
        CHUNK_TIMEOUT = 60   # 后续 chunk 间隔超时（秒）

        retries = 1  # 仅重试 1 次，快速失败
        for attempt in range(retries + 1):
            try:
                stream = llm.astream(history)
                first_chunk = True
                usage_metadata = None
                while True:
                    try:
                        timeout = STREAM_TIMEOUT if first_chunk else CHUNK_TIMEOUT
                        chunk = await asyncio.wait_for(stream.__anext__(), timeout=timeout)
                    except StopAsyncIteration:
                        break
                    except asyncio.TimeoutError:
                        raise TimeoutError(
                            "LLM 响应超时，请检查模型配置或网络连接"
                            if first_chunk
                            else "LLM 流式传输中断，请重试"
                        )
                    first_chunk = False

                    # 收集 usage_metadata（通常在最后一个 chunk 中）
                    meta = getattr(chunk, 'usage_metadata', None)
                    if meta:
                        usage_metadata = meta

                    # 主文本内容
                    if chunk.content:
                        yield f"data: {json.dumps({'type': 'text', 'content': chunk.content})}\n\n"

                    # 思考链内容（DeepSeek reasoner 等模型通过 additional_kwargs 传递）
                    additional = getattr(chunk, 'additional_kwargs', None) or {}
                    reasoning = additional.get('reasoning_content') or additional.get('reasoning')
                    if reasoning:
                        yield f"data: {json.dumps({'type': 'reasoning', 'content': reasoning})}\n\n"

                # 流正常结束，发送 usage 事件
                if usage_metadata:
                    yield f"data: {json.dumps({'type': 'usage', 'usage': usage_metadata})}\n\n"
                yield f"data: {json.dumps({'type': 'finish', 'finish_reason': 'stop'})}\n\n"
                return  # success
            except TimeoutError as e:
                if attempt < retries:
                    delay = min(2 ** attempt, 4)
                    logger.warning("LLM stream retry (timeout)", extra={"attempt": attempt + 1, "delay": delay})
                    await asyncio.sleep(delay)
                else:
                    logger.error("LLM stream timeout after retries")
                    yield f"data: {json.dumps({'type': 'error', 'code': 'LLM_TIMEOUT', 'message': str(e)})}\n\n"
                    yield f"data: {json.dumps({'type': 'finish', 'finish_reason': 'error'})}\n\n"
            except Exception as e:
                if attempt < retries:
                    delay = min(2 ** attempt, 4)
                    logger.warning("LLM stream retry", extra={"attempt": attempt + 1, "delay": delay, "error": str(e)})
                    await asyncio.sleep(delay)
                else:
                    logger.error("LLM stream error after retries", extra={"error": str(e)})
                    yield f"data: {json.dumps({'type': 'error', 'code': 'LLM_ERROR', 'message': str(e)})}\n\n"
                    yield f"data: {json.dumps({'type': 'finish', 'finish_reason': 'error'})}\n\n"
        yield "data: [DONE]\n\n"

    async def chat_complete(
        self,
        model_config: dict,
        messages: list[dict],
        prompt_template: str | None = None,
    ) -> str:
        """非流式调用，返回完整文本，适用于 beautify/summary 等场景"""
        import os

        if model_config.get("api_key"):
            provider = model_config["provider"]
            api_key = model_config["api_key"]
            base_url = model_config.get("base_url", "")
            model_name = model_config["model_name"]
        else:
            provider = os.getenv("DEFAULT_LLM_PROVIDER", "openai")
            api_key = os.getenv("DEFAULT_LLM_API_KEY", "")
            base_url = os.getenv("DEFAULT_LLM_BASE_URL", "")
            model_name = os.getenv("DEFAULT_LLM_MODEL", "gpt-3.5-turbo")
            if not api_key:
                raise ValueError("No API key configured for chat_complete")

        llm = LLMFactory.create(
            provider=provider,
            api_key=api_key,
            base_url=base_url,
            model_name=model_name,
            streaming=False,
        )

        history: list[BaseMessage] = []

        if prompt_template:
            history.append(SystemMessage(content=prompt_template))

        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role == "system":
                history.append(SystemMessage(content=content))
            elif role == "assistant":
                history.append(AIMessage(content=content))
            else:
                history.append(HumanMessage(content=content))

        logger.info("LLM complete started", extra={
            "model": model_name,
            "provider": provider,
            "message_count": len(history),
        })

        try:
            result = await llm.ainvoke(history)
            response_content = (result.content or "").strip()
            logger.info("LLM complete response", extra={
                "model": model_name,
                "response_length": len(response_content),
                "response_preview": response_content[:200],
            })
            return response_content
        except Exception as e:
            logger.error("LLM complete error", extra={"error": str(e)})
            raise

    async def generate_title(
        self,
        content: str,
        model_config_data: dict | None = None,
        prompt_template: str | None = None,
    ) -> str:
        import os

        if model_config_data and model_config_data.get("api_key"):
            provider = model_config_data["provider"]
            api_key = model_config_data["api_key"]
            base_url = model_config_data.get("base_url", "")
            model_name = model_config_data["model_name"]
        else:
            provider = os.getenv("DEFAULT_LLM_PROVIDER", "openai")
            api_key = os.getenv("DEFAULT_LLM_API_KEY", "")
            base_url = os.getenv("DEFAULT_LLM_BASE_URL", "")
            model_name = os.getenv("DEFAULT_LLM_MODEL", "gpt-3.5-turbo")
            if not api_key:
                # fallback: 返回截断标题
                return content[:30].replace("\n", " ").strip() or "新对话"

        llm = LLMFactory.create(
            provider=provider,
            api_key=api_key,
            base_url=base_url,
            model_name=model_name,
        )

        system_content = prompt_template or "你是一个简洁的标题生成助手。根据用户的第一条消息，生成一个不超过15个字的简短会话标题。只返回标题文本，不要引号、不要解释、不要前缀。"

        messages = [
            SystemMessage(content=system_content),
            HumanMessage(content=f"请为以下对话生成一个简短标题：{content}"),
        ]

        result = await llm.ainvoke(messages)
        title = (result.content or "").strip().strip('"').strip("'")

        if not title:
            title = content[:15]

        return title[:100]