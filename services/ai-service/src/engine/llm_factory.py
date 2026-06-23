from langchain_openai import ChatOpenAI
from langchain_core.language_models import BaseChatModel

# LLM 请求超时（秒）：连接 + 首个 token 的总超时
LLM_REQUEST_TIMEOUT = 60
# 简历解析/分析等长耗时任务的超时
LLM_LONG_TASK_TIMEOUT = 300


class LLMFactory:
    """LLM 工厂：根据 provider 创建对应的 LangChain ChatModel 实例。

    支持的 provider:
      - openai / deepseek / qwen / moonshot / zhipu 等 OpenAI 兼容协议
      - anthropic: Anthropic 原生 API（支持 reasoning_content）
      - google: Google Gemini 原生 API
    """

    @staticmethod
    def create(
        provider: str,
        api_key: str,
        base_url: str,
        model_name: str,
        streaming: bool = True,
        timeout: int | None = None,
    ) -> BaseChatModel:
        provider_lower = provider.lower()
        effective_timeout = timeout or LLM_REQUEST_TIMEOUT

        # Anthropic 原生 API — 支持 reasoning/thinking 输出
        if provider_lower == "anthropic":
            try:
                from langchain_anthropic import ChatAnthropic
            except ImportError:
                raise ImportError(
                    "langchain-anthropic is required for Anthropic provider. "
                    "Install with: pip install langchain-anthropic"
                )
            return ChatAnthropic(
                api_key=api_key,
                model=model_name,
                streaming=streaming,
                temperature=0.7,
                timeout=effective_timeout,
                # 启用 extended thinking 以获取 reasoning 输出
                **({"thinking": {"type": "enabled", "budget_tokens": 10000}} if "claude" in model_name.lower() else {}),
            )

        # Google Gemini 原生 API
        if provider_lower in ("google", "gemini"):
            try:
                from langchain_google_genai import ChatGoogleGenerativeAI
            except ImportError:
                raise ImportError(
                    "langchain-google-genai is required for Google provider. "
                    "Install with: pip install langchain-google-genai"
                )
            return ChatGoogleGenerativeAI(
                google_api_key=api_key,
                model=model_name,
                streaming=streaming,
                temperature=0.7,
            )

        # 默认：OpenAI 兼容协议（openai / deepseek / qwen / moonshot / zhipu 等）
        import httpx
        return ChatOpenAI(
            api_key=api_key,
            base_url=base_url or None,
            model=model_name,
            streaming=streaming,
            temperature=0.7,
            request_timeout=effective_timeout,
            http_async_client=httpx.AsyncClient(
                timeout=httpx.Timeout(effective_timeout, connect=10.0),
            ),
        )
