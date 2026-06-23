"""InterviewState — LangGraph StateGraph 的状态定义

所有字段必须可 JSON 序列化，用于 Checkpointer 持久化。
"""

from __future__ import annotations

from typing import TypedDict


class InterviewState(TypedDict, total=False):
    # ── 基础信息 ──
    session_id: str
    direction_code: str
    direction_name: str
    difficulty: str  # easy | medium | hard
    mode_code: str  # mock_interview | quick_qa | focused_drill
    resume_summary: str | None
    jd: str | None

    # ── 知识点 ──
    all_knowledge_points: list[dict]  # [{id, name, category, difficulty}]
    topics_covered: list[str]  # 已覆盖知识点ID（评分≥3）
    topics_weak: list[str]  # 低分知识点ID（评分≤2）
    target_knowledge_point_ids: list[str]  # 专项突破模式的目标知识点

    # ── 对话 ──
    messages: list[dict]  # [{role, content, metadata}]
    current_question: dict | None
    current_knowledge_point_id: str | None
    followup_depth: dict[str, int]  # 知识点ID→追问次数，≤2
    total_questions: int
    total_followups: int

    # ── 评分 ──
    scores: list[dict]  # [{knowledgePointId, dimension, score, feedback}]
    overall_score: float | None
    scoring_dimensions: list[dict]  # M04: 从 ScoringRule 注入的评分维度
    grade_thresholds: dict  # M04: 等级阈值 {excellent, good, pass, fail}
    pass_score: int  # M04: 及格分数

    # ── 阶段控制 ──
    stage: str  # opening|questioning|followup_decide|closing|wrapup
    is_reverse_ask_phase: bool
    reverse_ask_count: int  # ≤3

    # ── 结束条件 ──
    start_time: float
    max_duration: int  # 秒
    coverage_threshold: float  # 0.0-1.0，默认 0.8
    should_end: bool
    end_reason: str | None  # coverage_reached|time_limit|user_initiated

    # ── 系统提示词 ──
    persona_prompt: str
    questioning_prompt: str
    followup_prompt: str
    scoring_prompt: str
    closing_prompt: str
    reverse_ask_prompt: str

    # ── LLM 配置（运行时注入） ──
    model_config_data: dict


def create_initial_state(
    session_id: str,
    direction_code: str,
    direction_name: str,
    difficulty: str,
    mode_code: str,
    resume_summary: str | None,
    jd: str | None,
    knowledge_points: list[dict],
    system_prompts: dict[str, str],
    max_duration: int,
    coverage_threshold: float,
    model_config_data: dict,
    target_knowledge_point_ids: list[str] | None = None,
    scoring_dimensions: list[dict] | None = None,
    grade_thresholds: dict | None = None,
    pass_score: int = 60,
) -> InterviewState:
    """创建初始 State"""
    import time

    return InterviewState(
        session_id=session_id,
        direction_code=direction_code,
        direction_name=direction_name,
        difficulty=difficulty,
        mode_code=mode_code,
        resume_summary=resume_summary,
        jd=jd,
        all_knowledge_points=knowledge_points,
        topics_covered=[],
        topics_weak=[],
        target_knowledge_point_ids=target_knowledge_point_ids or [],
        messages=[],
        current_question=None,
        current_knowledge_point_id=None,
        followup_depth={},
        total_questions=0,
        total_followups=0,
        scores=[],
        overall_score=None,
        scoring_dimensions=scoring_dimensions or [],
        grade_thresholds=grade_thresholds or {},
        pass_score=pass_score,
        stage="opening",
        is_reverse_ask_phase=False,
        reverse_ask_count=0,
        start_time=time.time(),
        max_duration=max_duration,
        coverage_threshold=coverage_threshold,
        should_end=False,
        end_reason=None,
        persona_prompt=system_prompts.get("persona", ""),
        questioning_prompt=system_prompts.get("questioning", ""),
        followup_prompt=system_prompts.get("followup", ""),
        scoring_prompt=system_prompts.get("scoring", ""),
        closing_prompt=system_prompts.get("closing", ""),
        reverse_ask_prompt=system_prompts.get("reverse_ask", ""),
        model_config_data=model_config_data,
    )
