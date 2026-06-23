"""Workflow V2 集成测试 — 测试核心逻辑，不调真实 LLM"""

from __future__ import annotations

import pytest

import time

from src.workflows.state import InterviewState, create_initial_state
from src.workflows.sse import message_start, message_delta, message_end, session_end, error_event
from src.workflows.prompts import assemble_system_prompt, assemble_full_system_prompt
from src.workflows.tools import ToolCallError
from src.workflows.graph import route_after_questioning, route_after_followup, select_next_knowledge_point


def _make_state(**overrides) -> InterviewState:
    defaults = {
        "session_id": "test-session",
        "direction_code": "frontend",
        "direction_name": "前端开发",
        "difficulty": "medium",
        "mode_code": "mock_interview",
        "resume_summary": None,
        "jd": None,
        "all_knowledge_points": [
            {"id": "kp1", "name": "Vue3", "category": "框架", "difficulty": "medium"},
            {"id": "kp2", "name": "React", "category": "框架", "difficulty": "hard"},
            {"id": "kp3", "name": "CSS", "category": "基础", "difficulty": "easy"},
        ],
        "topics_covered": [],
        "topics_weak": [],
        "target_knowledge_point_ids": [],
        "messages": [],
        "current_question": None,
        "current_knowledge_point_id": None,
        "followup_depth": {},
        "total_questions": 0,
        "total_followups": 0,
        "scores": [],
        "overall_score": None,
        "stage": "opening",
        "is_reverse_ask_phase": False,
        "reverse_ask_count": 0,
        "start_time": 0.0,
        "max_duration": 1800,
        "coverage_threshold": 0.8,
        "should_end": False,
        "end_reason": None,
        "persona_prompt": "你是{{direction}}面试官",
        "questioning_prompt": "",
        "followup_prompt": "",
        "scoring_prompt": "",
        "closing_prompt": "",
        "reverse_ask_prompt": "",
        "model_config_data": {},
    }
    defaults.update(overrides)
    return InterviewState(**defaults)


class TestSSEEvent:
    def test_message_start(self):
        evt = message_start("interviewer", "opening")
        encoded = evt.encode()
        assert "event: message_start" in encoded
        assert "interviewer" in encoded

    def test_message_delta(self):
        evt = message_delta("你好")
        assert "event: message_delta" in evt.encode()

    def test_session_end(self):
        evt = session_end("sess-1", 75.0)
        assert "event: session_end" in evt.encode()

    def test_error_event(self):
        evt = error_event("LLM_ERROR", "timeout")
        assert "event: error" in evt.encode()


class TestPromptAssembly:
    def test_variable_replacement(self):
        state = _make_state(persona_prompt="你是{{direction}}面试官，难度{{difficulty}}")
        result = assemble_system_prompt(state, "persona")
        assert "前端开发" in result
        assert "medium" in result
        assert "{{direction}}" not in result

    def test_missing_variable_empty(self):
        state = _make_state(persona_prompt="简历:{{resume_summary}}", resume_summary=None)
        result = assemble_system_prompt(state, "persona")
        assert "{{resume_summary}}" not in result


class TestRouting:
    def test_quick_qa_continue(self):
        state = _make_state(mode_code="quick_qa", total_questions=3, start_time=time.time(), max_duration=600)
        assert route_after_questioning(state) == "questioning"

    def test_quick_qa_enough(self):
        state = _make_state(mode_code="quick_qa", total_questions=5, start_time=0.0, max_duration=600)
        assert route_after_questioning(state) == "closing"

    def test_mock_interview_should_end(self):
        state = _make_state(mode_code="mock_interview", should_end=True)
        assert route_after_questioning(state) == "closing"

    def test_mock_interview_continue(self):
        state = _make_state(mode_code="mock_interview", should_end=False)
        assert route_after_questioning(state) == "followup_decide"

    def test_followup_should_end(self):
        assert route_after_followup(_make_state(should_end=True)) == "closing"

    def test_followup_continue(self):
        assert route_after_followup(_make_state(should_end=False)) == "questioning"


class TestKnowledgePointSelection:
    def test_select_uncovered(self):
        state = _make_state(topics_covered=["kp1"])
        kp = select_next_knowledge_point(state)
        assert kp is not None
        assert kp["id"] in ("kp2", "kp3")

    def test_weak_priority(self):
        state = _make_state(topics_covered=["kp1"], topics_weak=["kp2"])
        kp = select_next_knowledge_point(state)
        assert kp["id"] == "kp2"

    def test_focused_drill_only_targets(self):
        state = _make_state(
            mode_code="focused_drill",
            target_knowledge_point_ids=["kp3"],
        )
        kp = select_next_knowledge_point(state)
        assert kp["id"] == "kp3"

    def test_no_available_returns_none(self):
        state = _make_state(
            topics_covered=["kp1", "kp2", "kp3"],
            messages=[
                {"role": "interviewer", "content": "q1", "metadata": {"knowledgePointId": "kp1"}},
                {"role": "interviewer", "content": "q2", "metadata": {"knowledgePointId": "kp2"}},
                {"role": "interviewer", "content": "q3", "metadata": {"knowledgePointId": "kp3"}},
            ],
        )
        assert select_next_knowledge_point(state) is None
