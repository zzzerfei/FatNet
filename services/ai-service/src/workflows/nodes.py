"""5 阶段节点实现 — opening / questioning / followup_decide / closing / wrapup

M04 维度评分: _local_score_answer 按 scoring_dimensions 逐维度评分，
每条回答产生多条 score 记录。wrapup_node 使用维度加权计算 overallScore。
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
import time

from langchain_core.messages import HumanMessage, SystemMessage

from src.engine.llm_factory import LLMFactory
from src.workflows.graph import select_next_knowledge_point
from src.workflows.prompts import assemble_system_prompt
from src.workflows.state import InterviewState

logger = logging.getLogger(__name__)


def _create_llm(state: InterviewState, streaming: bool = True):
    """从 State 中的 model_config_data 创建 LLM 实例"""
    config = state.get("model_config_data", {})
    if not config or not config.get("api_key"):
        raise ValueError("没有可用的 AI 模型配置")
    return LLMFactory.create(
        provider=config["provider"],
        api_key=config["api_key"],
        base_url=config.get("base_url", ""),
        model_name=config["model_name"],
        streaming=streaming,
    )


async def _stream_llm(
    llm,
    messages: list,
) -> str:
    """流式调用 LLM，返回完整响应文本"""
    full_content = ""
    async for chunk in llm.astream(messages):
        if chunk.content:
            full_content += chunk.content
    return full_content


# ════════════════════════════════════════════════════════════════
# Opening
# ════════════════════════════════════════════════════════════════


async def opening_node(state: InterviewState) -> dict:
    """生成面试开场白 + 第 1 个问题"""
    llm = _create_llm(state, streaming=True)
    system = assemble_system_prompt(state, "persona")
    mode = state.get("mode_code", "mock_interview")

    if mode == "quick_qa":
        user_msg = "请简短地说'准备好了吗？我们开始吧'，然后直接出第1道题。"
    elif mode == "focused_drill":
        target_names = [
            kp["name"]
            for kp in state.get("all_knowledge_points", [])
            if kp["id"] in state.get("target_knowledge_point_ids", [])
        ]
        user_msg = f"请直入主题，说明我们将专项练习以下知识点：{', '.join(target_names)}，然后出第1道题。"
    else:
        user_msg = "请做自我介绍，说明面试流程，然后出第1道题。"

    next_kp = select_next_knowledge_point(state)
    if next_kp:
        user_msg += f"\n\n请出关于「{next_kp['name']}」({next_kp['category']}) 的题目，难度 {state.get('difficulty', 'medium')}。"

    full_content = await _stream_llm(
        llm,
        [SystemMessage(content=system), HumanMessage(content=user_msg)],
    )

    return {
        "stage": "questioning",
        "messages": [
            {
                "role": "interviewer",
                "content": full_content,
                "metadata": {
                    "type": "opening",
                    "knowledgePointId": next_kp["id"] if next_kp else None,
                },
            }
        ],
        "current_knowledge_point_id": next_kp["id"] if next_kp else None,
        "current_question": {"knowledge_point": next_kp, "content": full_content} if next_kp else None,
        "total_questions": 1 if next_kp else 0,
    }


# ════════════════════════════════════════════════════════════════
# Questioning
# ════════════════════════════════════════════════════════════════


async def questioning_node(state: InterviewState) -> dict:
    """出下一道题"""
    llm = _create_llm(state, streaming=True)
    next_kp = select_next_knowledge_point(state)

    if not next_kp:
        return {"should_end": True, "end_reason": "coverage_reached"}

    system = assemble_system_prompt(state, "questioning")
    covered_names = [
        kp["name"]
        for kp in state.get("all_knowledge_points", [])
        if kp["id"] in state.get("topics_covered", [])
    ]
    user_parts = [
        f"已覆盖知识点: {', '.join(covered_names) if covered_names else '无'}",
        f"请出关于「{next_kp['name']}」({next_kp['category']}) 的题目，难度 {state.get('difficulty', 'medium')}。",
        "只问一个问题，等待候选人回答。",
    ]

    if state.get("resume_summary"):
        user_parts.append(f"\n候选人简历摘要: {state['resume_summary']}\n请结合简历内容出题。")

    full_content = await _stream_llm(
        llm,
        [SystemMessage(content=system), HumanMessage(content="\n".join(user_parts))],
    )

    return {
        "current_knowledge_point_id": next_kp["id"],
        "current_question": {"knowledge_point": next_kp, "content": full_content},
        "messages": [
            {
                "role": "interviewer",
                "content": full_content,
                "metadata": {"type": "question", "knowledgePointId": next_kp["id"]},
            }
        ],
        "total_questions": state.get("total_questions", 0) + 1,
    }


# ════════════════════════════════════════════════════════════════
# Followup_decide
# ════════════════════════════════════════════════════════════════


async def followup_decide_node(state: InterviewState) -> dict:
    """评估用户回答 → 本地 LLM 逐维度评分 → 决定是否追问

    M04: 评分在 AI Service 内部完成（纯计算），不再调用 NestJS Tool API。
    评分数据累积在 State.scores 中，面试结束后通过 wrapup 一次性提交给 NestJS。
    维度评分: _local_score_answer 返回多条 score 记录（每维度一条）。
    """
    candidate_messages = [m for m in state.get("messages", []) if m.get("role") == "candidate"]
    if not candidate_messages:
        return {}

    last_answer = candidate_messages[-1]["content"]
    current_question = state.get("current_question", {})
    question_content = current_question.get("content", "") if current_question else ""
    kp_id = state.get("current_knowledge_point_id")

    # 1. 本地 LLM 逐维度评分（返回多条 score 记录）
    dimension_scores = await _local_score_answer(
        state, question_content, last_answer, kp_id
    )

    # 计算该题平均分（用于追问决策）
    score_value = round(sum(s["score"] for s in dimension_scores) / len(dimension_scores)) if dimension_scores else 3

    # 2. 更新覆盖/薄弱
    new_covered = list(state.get("topics_covered", []))
    new_weak = list(state.get("topics_weak", []))

    if kp_id:
        if score_value >= 3:
            if kp_id not in new_covered:
                new_covered.append(kp_id)
            if kp_id in new_weak:
                new_weak.remove(kp_id)
        else:
            if kp_id not in new_weak:
                new_weak.append(kp_id)

    # 3. 检查完成条件
    all_kps = state.get("all_knowledge_points", [])
    coverage = len(new_covered) / len(all_kps) if all_kps else 0
    elapsed = time.time() - state.get("start_time", time.time())
    max_duration = state.get("max_duration", 1800)

    should_end = coverage >= state.get("coverage_threshold", 0.8) or elapsed >= max_duration
    end_reason = None
    if should_end:
        end_reason = "coverage_reached" if coverage >= state.get("coverage_threshold", 0.8) else "time_limit"

    # 4. 追问决策
    should_followup = False
    followup_content = None

    if not should_end and score_value <= 2 and kp_id:
        depth = state.get("followup_depth", {}).get(kp_id, 0)
        total_q = state.get("total_questions", 1)
        total_f = state.get("total_followups", 0)
        if depth < 2 and total_f < 0.4 * total_q:
            should_followup = True
            llm = _create_llm(state, streaming=True)
            system = assemble_system_prompt(state, "followup")
            user_msg = (
                f"候选人回答: {last_answer}\n"
                f"评分: {score_value}/5\n"
                f"请针对这个回答进行追问，深入考察理解深度。只问一个追问。"
            )
            followup_content = await _stream_llm(
                llm,
                [SystemMessage(content=system), HumanMessage(content=user_msg)],
            )

    updates: dict = {
        "scores": state.get("scores", []) + dimension_scores,
        "topics_covered": new_covered,
        "topics_weak": new_weak,
        "should_end": should_end,
        "end_reason": end_reason,
    }

    if should_followup and followup_content:
        new_depth = dict(state.get("followup_depth", {}))
        new_depth[kp_id] = state.get("followup_depth", {}).get(kp_id, 0) + 1
        updates["followup_depth"] = new_depth
        updates["total_followups"] = state.get("total_followups", 0) + 1
        updates["messages"] = [
            {
                "role": "interviewer",
                "content": followup_content,
                "metadata": {"type": "followup", "knowledgePointId": kp_id},
            }
        ]
        updates["current_question"] = {"content": followup_content, "knowledge_point": {"id": kp_id}}

    return updates


def _parse_score_response(content: str) -> tuple[int, str]:
    """解析 LLM 评分输出，容错处理

    优先解析 JSON → 提取数字 → 默认 3 分
    返回 (score, feedback)，score 为 1-5 整数。
    """
    # 1. 尝试 JSON 解析
    try:
        result = json.loads(content)
        score = max(1, min(5, int(result.get("score", 3))))
        feedback = str(result.get("feedback", ""))
        return score, feedback
    except (json.JSONDecodeError, ValueError, AttributeError):
        pass

    # 2. 尝试提取 1-5 数字
    numbers = re.findall(r"[1-5]", content)
    if numbers:
        return int(numbers[0]), content[:100]

    # 3. 默认 3 分
    return 3, content[:100]


async def _score_single_dimension(
    llm,
    system_msg: str,
    question: str,
    answer: str,
    dimension: dict,
) -> tuple[str, int, str]:
    """对单个维度评分，返回 (dimension_name, score, feedback)"""
    dim_name = dimension.get("name", "overall")
    dim_weight = dimension.get("weight", 0)
    descriptions = dimension.get("descriptions", {})

    desc_text = ""
    if descriptions:
        desc_text = "\n".join(
            f"  {k}分: {v}" for k, v in descriptions.items()
        )

    user_msg = (
        f"面试问题: {question}\n"
        f"候选人回答: {answer}\n\n"
        f"请仅从「{dim_name}」维度评分（权重: {dim_weight}）。\n"
    )
    if desc_text:
        user_msg += f"评分标准:\n{desc_text}\n\n"
    user_msg += '只返回JSON: {"score": 1-5整数, "feedback": "简短评语"}'

    try:
        response = await llm.ainvoke(
            [SystemMessage(content=system_msg), HumanMessage(content=user_msg)]
        )
        raw = response.content if hasattr(response, "content") else str(response)
        score, feedback = _parse_score_response(raw)
        return dim_name, score, feedback
    except Exception as e:
        logger.warning(
            "Dimension scoring failed, using heuristic",
            extra={"dimension": dim_name, "error": str(e)},
        )
        return dim_name, _heuristic_score(answer), ""


async def _local_score_answer(
    state: InterviewState,
    question: str,
    answer: str,
    knowledge_point_id: str | None,
) -> list[dict]:
    """本地 LLM 逐维度评分（M04: 纯计算，不调 API）

    遍历 scoring_dimensions，对每个维度独立调用 LLM 评分。
    返回多条 score 记录: [{knowledgePointId, dimension, score, feedback}, ...]
    无维度时返回 overall 单一评分。
    """
    dimensions = state.get("scoring_dimensions", [])

    # 无维度时返回 overall 单一评分
    if not dimensions:
        return [{
            "knowledgePointId": knowledge_point_id,
            "dimension": "overall",
            "score": _heuristic_score(answer),
            "feedback": "",
        }]

    scoring_prompt = state.get("scoring_prompt", "") or "你是一位专业的面试评分官。"

    try:
        llm = _create_llm(state, streaming=False)

        # 并行评分所有维度
        tasks = [
            _score_single_dimension(llm, scoring_prompt, question, answer, d)
            for d in dimensions
            if isinstance(d, dict)
        ]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        scores: list[dict] = []
        for i, result in enumerate(results):
            if isinstance(result, Exception):
                dim_name = dimensions[i].get("name", "unknown") if i < len(dimensions) else "unknown"
                logger.warning(
                    "Dimension scoring exception",
                    extra={"dimension": dim_name, "error": str(result)},
                )
                scores.append({
                    "knowledgePointId": knowledge_point_id,
                    "dimension": dim_name,
                    "score": _heuristic_score(answer),
                    "feedback": "",
                })
            else:
                dim_name, score, feedback = result
                scores.append({
                    "knowledgePointId": knowledge_point_id,
                    "dimension": dim_name,
                    "score": score,
                    "feedback": feedback,
                })

        return scores

    except Exception as e:
        logger.warning("Local scoring failed, using heuristic for all dimensions", extra={"error": str(e)})
        return [
            {
                "knowledgePointId": knowledge_point_id,
                "dimension": d.get("name", "unknown"),
                "score": _heuristic_score(answer),
                "feedback": "",
            }
            for d in dimensions
            if isinstance(d, dict)
        ]


def _heuristic_score(answer: str) -> int:
    """简单启发式评分（兜底方案）"""
    length = len(answer.strip())
    if length < 20:
        return 1
    if length < 50:
        return 2
    if length < 100:
        return 3
    if length < 200:
        return 4
    return 3


# ════════════════════════════════════════════════════════════════
# Closing
# ════════════════════════════════════════════════════════════════


async def closing_node(state: InterviewState) -> dict:
    """反问环节 + 结束语"""
    llm = _create_llm(state, streaming=True)
    mode = state.get("mode_code", "mock_interview")
    messages_to_add: list[dict] = []

    # 模拟面试: 反问环节
    if mode == "mock_interview" and not state.get("is_reverse_ask_phase", False):
        system = assemble_system_prompt(state, "reverse_ask")
        user_msg = "面试提问环节已结束，请询问候选人是否有问题想问你。"
        reverse_ask_content = await _stream_llm(
            llm,
            [SystemMessage(content=system), HumanMessage(content=user_msg)],
        )
        messages_to_add.append(
            {
                "role": "interviewer",
                "content": reverse_ask_content,
                "metadata": {"type": "reverse_ask"},
            }
        )
        return {
            "is_reverse_ask_phase": True,
            "reverse_ask_count": 1,
            "messages": messages_to_add,
        }

    # 结束语
    system = assemble_system_prompt(state, "closing")
    user_msg = "请给出面试结束语，感谢候选人的参与，简要说明后续流程。"
    closing_content = await _stream_llm(
        llm,
        [SystemMessage(content=system), HumanMessage(content=user_msg)],
    )
    messages_to_add.append(
        {
            "role": "interviewer",
            "content": closing_content,
            "metadata": {"type": "transition"},
        }
    )

    return {
        "stage": "wrapup",
        "messages": messages_to_add,
    }


# ════════════════════════════════════════════════════════════════
# Wrapup
# ════════════════════════════════════════════════════════════════


def _calculate_weighted_overall_score(
    scores: list[dict],
    dimensions: list[dict],
) -> float:
    """维度加权计算 overallScore

    有维度时: overallScore = Σ(维度平均分 × 维度权重) × 20
    无维度时: overallScore = avg(all scores) × 20（简单平均）
    """
    if not scores:
        return 0.0

    if not dimensions:
        # 无维度配置，简单平均
        total = sum(s.get("score", 0) for s in scores)
        return round(total / len(scores) * 20, 1)

    # 按维度计算平均分
    dim_scores: dict[str, list[int]] = {}
    for s in scores:
        dim = s.get("dimension", "overall")
        dim_scores.setdefault(dim, []).append(s.get("score", 0))

    weighted_sum = 0.0
    for d in dimensions:
        if not isinstance(d, dict):
            continue
        dim_name = d.get("name", "")
        weight = d.get("weight", 0)
        if dim_name in dim_scores:
            avg = sum(dim_scores[dim_name]) / len(dim_scores[dim_name])
            weighted_sum += avg * weight

    return round(weighted_sum * 20, 1)


async def wrapup_node(state: InterviewState) -> dict:
    """最终汇总：维度加权计算总分 + 识别薄弱点

    M04: 不再调用 NestJS API 更新追踪。评分数据累积在 State 中，
    由 NestJS 的 wrapupSession 端点一次性持久化。
    """
    scores = state.get("scores", [])
    dimensions = state.get("scoring_dimensions", [])

    overall_score = _calculate_weighted_overall_score(scores, dimensions)

    return {
        "overall_score": overall_score,
        "stage": "wrapup",
    }
