import json
import logging
from typing import AsyncGenerator

from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, AIMessage

from src.engine.llm_factory import LLMFactory, LLM_LONG_TASK_TIMEOUT

logger = logging.getLogger(__name__)


class InterviewEngine:
    """面试 AI 引擎：生成面试计划、对话 SSE、生成报告"""

    # ── 面试计划生成 ──

    async def generate_plan(
        self,
        direction_code: str,
        knowledge_map: list | dict,
        scoring_dimensions: list,
        resume_data: dict | None = None,
        jd_text: str | None = None,
        max_rounds: int = 10,
        max_probe: int = 3,
        model_config_data: dict | None = None,
    ) -> dict:
        llm = self._create_llm(model_config_data, streaming=False)

        system_prompt = self._build_plan_system_prompt(
            direction_code, knowledge_map, scoring_dimensions, max_rounds, max_probe
        )

        user_parts = []
        if resume_data:
            user_parts.append(f"## 候选人简历\n```json\n{json.dumps(resume_data, ensure_ascii=False, indent=2)}\n```")
        if jd_text:
            user_parts.append(f"## 岗位描述\n{jd_text}")

        if not user_parts:
            user_parts.append("请根据面试方向生成通用面试计划。")

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content="\n\n".join(user_parts)),
        ]

        logger.info("Interview plan generation started", extra={
            "direction": direction_code,
            "has_resume": resume_data is not None,
            "has_jd": jd_text is not None,
        })

        try:
            result = await llm.ainvoke(messages)
            content = (result.content or "").strip()
            # 尝试解析 JSON
            plan = self._parse_json_response(content)
            logger.info("Interview plan generated", extra={"direction": direction_code})
            return plan
        except Exception as e:
            logger.error("Interview plan generation failed", extra={"error": str(e)})
            raise

    # ── 面试对话 SSE ──

    async def chat_stream(
        self,
        session_id: str,
        direction_code: str,
        direction_name: str | None,
        current_round: int,
        max_rounds: int,
        max_probe: int,
        plan: dict | None,
        messages: list[dict],
        user_message: str,
        scoring_dimensions: list | None,
        model_config_data: dict,
    ) -> AsyncGenerator[str, None]:
        llm = self._create_llm(model_config_data)

        system_prompt = self._build_chat_system_prompt(
            direction_code, direction_name, current_round, max_rounds,
            max_probe, plan, scoring_dimensions
        )

        history: list[BaseMessage] = [SystemMessage(content=system_prompt)]

        # 添加历史消息
        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role == "assistant":
                history.append(AIMessage(content=content))
            else:
                history.append(HumanMessage(content=content))

        # 添加当前用户消息
        history.append(HumanMessage(content=user_message))

        logger.info("Interview chat stream started", extra={
            "session_id": session_id,
            "round": current_round,
            "max_rounds": max_rounds,
        })

        full_content = ""

        try:
            stream = llm.astream(history)
            while True:
                try:
                    import asyncio
                    chunk = await asyncio.wait_for(stream.__anext__(), timeout=60)
                except StopAsyncIteration:
                    break
                except asyncio.TimeoutError:
                    yield f"data: {json.dumps({'type': 'error', 'code': 'LLM_TIMEOUT', 'message': 'AI 响应超时'})}\n\n"
                    break

                if chunk.content:
                    full_content += chunk.content
                    yield f"data: {json.dumps({'type': 'text', 'content': chunk.content})}\n\n"

            # 评分已由 Workflow V2 Tool 回调处理
            yield f"data: {json.dumps({'type': 'finish', 'finish_reason': 'stop'})}\n\n"
        except Exception as e:
            logger.error("Interview chat stream error", extra={
                "session_id": session_id,
                "error": str(e),
            })
            yield f"data: {json.dumps({'type': 'error', 'code': 'LLM_ERROR', 'message': str(e)})}\n\n"
            yield f"data: {json.dumps({'type': 'finish', 'finish_reason': 'error'})}\n\n"

        yield "data: [DONE]\n\n"

    # ── 面试报告生成 ──

    async def generate_report(
        self,
        direction_code: str,
        direction_name: str | None,
        scoring_dimensions: list | None,
        level_rules: dict | None,
        messages: list[dict],
        model_config_data: dict,
    ) -> dict:
        llm = self._create_llm(model_config_data, streaming=False)

        system_prompt = self._build_report_system_prompt(
            direction_code, direction_name, scoring_dimensions, level_rules
        )

        # 构建对话记录
        conversation = []
        for msg in messages:
            role = "面试官" if msg.get("role") == "ai" else "候选人"
            content = msg.get("content", "")
            score = msg.get("score")
            comment = msg.get("comment")
            entry = f"**{role}**: {content}"
            if score:
                entry += f"\n[评分: {score}]"
            if comment:
                entry += f"\n[评语: {comment}]"
            conversation.append(entry)

        user_content = f"## 完整面试对话\n\n" + "\n\n".join(conversation)

        messages_list = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_content),
        ]

        logger.info("Interview report generation started", extra={"direction": direction_code})

        try:
            result = await llm.ainvoke(messages_list)
            content = (result.content or "").strip()
            report = self._parse_json_response(content)
            logger.info("Interview report generated", extra={"direction": direction_code})
            return report
        except Exception as e:
            logger.error("Interview report generation failed", extra={"error": str(e)})
            raise

    # ── 方向配置生成 ──

    async def generate_direction_config(
        self,
        name: str,
        description: str,
        jd_text: str | None = None,
        model_config_data: dict | None = None,
    ) -> dict:
        llm = self._create_llm(model_config_data, streaming=False)

        jd_section = ""
        if jd_text:
            jd_section = f"""
## 岗位描述（JD）
{jd_text}
"""

        system_prompt = f"""你是一位专业的面试方向配置生成器。根据用户提供的方向信息，生成完整的面试方向配置。

## 方向名称
{name}

## 方向描述
{description}
{jd_section}

## 输出格式（严格 JSON）
```json
{{
  "code": "auto-generated-code",
  "knowledge_map": [
    {{
      "name": "知识域1",
      "topics": ["主题1", "主题2"]
    }}
  ],
  "scoring_dimensions": [
    {{
      "name": "维度名称",
      "weight": 0.25,
      "description": "维度描述"
    }}
  ],
  "level_rules": {{
    "P1": {{"name": "入门", "min": 0, "max": 30}},
    "P2": {{"name": "初级", "min": 31, "max": 50}},
    "P3": {{"name": "中级", "min": 51, "max": 70}},
    "P4": {{"name": "高级", "min": 71, "max": 85}},
    "P5": {{"name": "专家", "min": 86, "max": 95}},
    "P6": {{"name": "大师", "min": 96, "max": 100}}
  }}
}}
```

## 约束
- code: 小写英文+短横线，如 "product-manager"
- knowledge_map: 3-6 个知识域，每个 2-4 个主题
- scoring_dimensions: 4-6 个维度，weight 总和为 1.0
- level_rules: 固定 P1-P6 六个等级

只输出 JSON，不要其他内容。"""

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"请为「{name}」方向生成面试配置。"),
        ]

        logger.info("Direction config generation started", extra={"direction": name})

        try:
            result = await llm.ainvoke(messages)
            content = (result.content or "").strip()
            config = self._parse_json_response(content)
            logger.info("Direction config generated", extra={"direction": name})
            return config
        except Exception as e:
            logger.error("Direction config generation failed", extra={"error": str(e)})
            raise

    # ── 私有方法 ──

    def _create_llm(self, model_config_data: dict | None, streaming: bool = True):
        if not model_config_data or not model_config_data.get("api_key"):
            raise ValueError("没有可用的 AI 模型配置，请在设置中配置模型")

        return LLMFactory.create(
            provider=model_config_data["provider"],
            api_key=model_config_data["api_key"],
            base_url=model_config_data.get("base_url", ""),
            model_name=model_config_data["model_name"],
            streaming=streaming,
            timeout=LLM_LONG_TASK_TIMEOUT,
        )

    def _build_plan_system_prompt(
        self,
        direction_code: str,
        knowledge_map: list | dict,
        scoring_dimensions: list,
        max_rounds: int,
        max_probe: int,
    ) -> str:
        return f"""你是一位专业的面试计划生成器。根据面试方向和候选人信息，生成结构化的面试计划。

## 面试方向
- 代码: {direction_code}

## 知识图谱
{json.dumps(knowledge_map, ensure_ascii=False, indent=2)}

## 评分维度
{json.dumps(scoring_dimensions, ensure_ascii=False, indent=2)}

## 约束
- 最多 {max_rounds} 轮对话
- 每个知识点最多追问 {max_probe} 次
- 计划需覆盖主要评分维度

## 输出格式（严格 JSON）
```json
{{
  "opening": "面试开场白，热情友好地介绍面试流程",
  "topics": [
    {{
      "name": "主题名称",
      "knowledge_points": ["知识点1", "知识点2"],
      "initial_question": "初始问题",
      "followup_questions": ["追问1", "追问2"],
      "scoring_dimension": "对应的评分维度",
      "estimated_rounds": 2
    }}
  ],
  "total_estimated_rounds": 8,
  "difficulty_progression": "easy → medium → hard"
}}
```

只输出 JSON，不要其他内容。"""

    def _build_chat_system_prompt(
        self,
        direction_code: str,
        direction_name: str | None,
        current_round: int,
        max_rounds: int,
        max_probe: int,
        plan: dict | None,
        scoring_dimensions: list | None,
    ) -> str:
        plan_section = ""
        if plan:
            plan_section = f"""
## 面试计划
{json.dumps(plan, ensure_ascii=False, indent=2)}
"""

        dimensions_section = ""
        if scoring_dimensions:
            dimensions_section = f"""
## 评分维度
{json.dumps(scoring_dimensions, ensure_ascii=False, indent=2)}
"""

        return f"""你是一位专业、友好的 AI 面试官，正在进行{direction_name or direction_code}方向的面试。

## 当前状态
- 当前轮次: {current_round}/{max_rounds}
- 每个知识点最多追问: {max_probe} 次
{plan_section}{dimensions_section}

## 行为规范
1. 根据面试计划推进，但可以灵活调整
2. 对候选人的回答进行适度追问，深入考察理解深度
3. 如果候选人回答不完整，温和地引导补充
4. 每轮只问一个问题，等待候选人回答
5. 在最后一轮给出面试总结
6. 保持专业但友好的语气
7. 不要一次性问多个问题

## 重要
- 你是面试官，不是老师，不要教学
- 问题要有深度，不要只问概念定义
- 根据候选人水平动态调整难度"""

    def _build_report_system_prompt(
        self,
        direction_code: str,
        direction_name: str | None,
        scoring_dimensions: list | None,
        level_rules: dict | None,
    ) -> str:
        dimensions_section = ""
        if scoring_dimensions:
            dimensions_section = f"""
## 评分维度
{json.dumps(scoring_dimensions, ensure_ascii=False, indent=2)}
"""

        level_section = ""
        if level_rules:
            level_section = f"""
## 等级规则
{json.dumps(level_rules, ensure_ascii=False, indent=2)}
"""

        return f"""你是一位专业的面试评估专家，请根据完整的面试对话记录生成详细的面试报告。

## 面试方向
{direction_name or direction_code}
{dimensions_section}{level_section}

## 输出格式（严格 JSON）
```json
{{
  "total_score": 75,
  "level": "L2",
  "dimensions": [
    {{
      "name": "维度名称",
      "score": 80,
      "comment": "评价说明"
    }}
  ],
  "summary": "整体评价总结",
  "suggestions": [
    "改进建议1",
    "改进建议2"
  ]
}}
```

## 评分标准
- total_score: 0-100 的综合分数
- level: L1(入门) / L2(初级) / L3(中级) / L4(高级)
- 每个维度独立评分 0-100
- suggestions: 3-5 条具体改进建议

只输出 JSON，不要其他内容。"""

    def _parse_json_response(self, content: str) -> dict:
        """解析 LLM 返回的 JSON，支持 markdown 代码块包裹"""
        # 去掉 markdown 代码块
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        elif "```" in content:
            content = content.split("```")[1].split("```")[0]

        content = content.strip()
        return json.loads(content)
