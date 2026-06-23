"""StateGraph 构建 — 5 阶段面试流程 + 条件路由

opening → questioning → followup_decide → closing → wrapup
              │              │
              └── 条件路由 ──┘  (根据 mode_code 分支)
"""

from __future__ import annotations

import os
import random
import time

from langgraph.graph import END, StateGraph

from src.workflows.state import InterviewState


def build_interview_graph() -> StateGraph:
    """构建面试 StateGraph"""
    graph = StateGraph(InterviewState)

    from src.workflows.nodes import (
        closing_node,
        followup_decide_node,
        opening_node,
        questioning_node,
        wrapup_node,
    )

    graph.add_node("opening", opening_node)
    graph.add_node("questioning", questioning_node)
    graph.add_node("followup_decide", followup_decide_node)
    graph.add_node("closing", closing_node)
    graph.add_node("wrapup", wrapup_node)

    graph.set_entry_point("opening")

    graph.add_conditional_edges("opening", _after_opening)
    graph.add_conditional_edges("questioning", route_after_questioning)
    graph.add_conditional_edges("followup_decide", route_after_followup)
    graph.add_conditional_edges("closing", _after_closing)
    graph.add_edge("wrapup", END)

    return graph


def _after_opening(state: InterviewState) -> str:
    return "questioning"


def _after_closing(state: InterviewState) -> str:
    return "wrapup"


def route_after_questioning(state: InterviewState) -> str:
    """用户回答后路由

    - quick_qa: 超时或≥5题→closing，否则→questioning
    - 其他: should_end→closing，否则→followup_decide
    """
    mode = state.get("mode_code", "mock_interview")

    if mode == "quick_qa":
        elapsed = time.time() - state.get("start_time", time.time())
        max_duration = state.get("max_duration", 600)
        total_questions = state.get("total_questions", 0)
        if elapsed >= max_duration or total_questions >= 5:
            return "closing"
        return "questioning"

    if state.get("should_end", False):
        return "closing"
    return "followup_decide"


def route_after_followup(state: InterviewState) -> str:
    """追问决策后路由"""
    if state.get("should_end", False):
        return "closing"
    return "questioning"


def select_next_knowledge_point(state: InterviewState) -> dict | None:
    """选择下一个要考察的知识点

    优先级: weak未问过 > 未覆盖未问过 > 随机未问过
    专项突破: 只从 target_knowledge_point_ids 中选
    """
    all_kps: list[dict] = state.get("all_knowledge_points", [])
    covered: list[str] = state.get("topics_covered", [])
    weak: list[str] = state.get("topics_weak", [])
    target_ids: list[str] = state.get("target_knowledge_point_ids", [])
    mode: str = state.get("mode_code", "mock_interview")

    # 已问过的知识点
    asked_ids: set[str] = set()
    for msg in state.get("messages", []):
        if msg.get("role") == "interviewer":
            meta = msg.get("metadata", {})
            if isinstance(meta, dict) and meta.get("knowledgePointId"):
                asked_ids.add(meta["knowledgePointId"])

    # 专项突破: 只从目标中选
    pool = all_kps
    if mode == "focused_drill" and target_ids:
        pool = [kp for kp in all_kps if kp["id"] in target_ids]

    # 优先 weak 项
    weak_unasked = [kp for kp in pool if kp["id"] in weak and kp["id"] not in asked_ids]
    if weak_unasked:
        return weak_unasked[0]

    # 其次未覆盖
    uncovered = [kp for kp in pool if kp["id"] not in covered and kp["id"] not in asked_ids]
    if uncovered:
        return random.choice(uncovered) if mode == "quick_qa" else uncovered[0]

    # 所有已覆盖，随机选未问过的
    remaining = [kp for kp in pool if kp["id"] not in asked_ids]
    if remaining:
        return random.choice(remaining)

    return None


def get_checkpointer():
    """获取 PostgreSQL Checkpointer（延迟初始化）"""
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        return None
    from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
    return AsyncPostgresSaver.from_conn_string(database_url)
