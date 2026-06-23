"""维度评分逻辑测试 — 测试 _local_score_answer 逐维度评分 + 加权 overallScore"""

from __future__ import annotations

import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from src.workflows.state import InterviewState
from src.workflows.nodes import _local_score_answer, _heuristic_score, _parse_score_response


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
        ],
        "topics_covered": [],
        "topics_weak": [],
        "target_knowledge_point_ids": [],
        "messages": [],
        "current_question": None,
        "current_knowledge_point_id": "kp1",
        "followup_depth": {},
        "total_questions": 1,
        "total_followups": 0,
        "scores": [],
        "overall_score": None,
        "scoring_dimensions": [
            {"name": "专业知识", "weight": 0.25, "descriptions": {"1": "完全不懂", "3": "基本理解", "5": "深入掌握"}},
            {"name": "项目经验", "weight": 0.20, "descriptions": {"1": "无经验", "3": "有一定经验", "5": "经验丰富"}},
            {"name": "沟通表达", "weight": 0.20, "descriptions": {"1": "表达混乱", "3": "基本清晰", "5": "表达优秀"}},
            {"name": "逻辑思维", "weight": 0.20, "descriptions": {"1": "逻辑混乱", "3": "逻辑基本清晰", "5": "逻辑严密"}},
            {"name": "临场应变", "weight": 0.15, "descriptions": {"1": "无法应对", "3": "基本应对", "5": "应变出色"}},
        ],
        "grade_thresholds": {"excellent": 90, "good": 75, "pass": 60, "fail": 0},
        "pass_score": 60,
        "stage": "questioning",
        "is_reverse_ask_phase": False,
        "reverse_ask_count": 0,
        "start_time": 0.0,
        "max_duration": 1800,
        "coverage_threshold": 0.8,
        "should_end": False,
        "end_reason": None,
        "persona_prompt": "",
        "questioning_prompt": "",
        "followup_prompt": "",
        "scoring_prompt": "你是一位专业的面试评分官。",
        "closing_prompt": "",
        "reverse_ask_prompt": "",
        "model_config_data": {
            "provider": "openai",
            "api_key": "sk-test",
            "model_name": "gpt-4o-mini",
        },
    }
    defaults.update(overrides)
    return InterviewState(**defaults)


class TestParseScoreResponse:
    """测试 LLM 评分输出解析容错"""

    def test_valid_json(self):
        result = _parse_score_response('{"score": 4, "feedback": "理解深入"}')
        assert result == (4, "理解深入")

    def test_valid_json_score_clamped(self):
        result = _parse_score_response('{"score": 7, "feedback": "太好了"}')
        assert result == (5, "太好了")

    def test_valid_json_score_clamped_low(self):
        result = _parse_score_response('{"score": 0, "feedback": "太差"}')
        assert result == (1, "太差")

    def test_invalid_json_extracts_number(self):
        result = _parse_score_response("这个回答评4分，理解比较到位")
        assert result == (4, "这个回答评4分，理解比较到位")

    def test_invalid_json_no_number(self):
        result = _parse_score_response("回答一般般")
        assert result == (3, "回答一般般")

    def test_empty_string(self):
        result = _parse_score_response("")
        assert result == (3, "")


class TestHeuristicScore:
    """测试启发式评分兜底"""

    def test_very_short(self):
        assert _heuristic_score("ok") == 1

    def test_short(self):
        assert _heuristic_score("a" * 30) == 2

    def test_medium(self):
        assert _heuristic_score("a" * 80) == 3

    def test_long(self):
        assert _heuristic_score("a" * 150) == 4

    def test_very_long_drops_to_3(self):
        assert _heuristic_score("a" * 300) == 3


class TestLocalScoreAnswerDimensionScoring:
    """测试按维度逐项评分"""

    @pytest.mark.anyio
    async def test_no_dimensions_returns_overall(self):
        """没有评分维度时返回 overall 单一评分"""
        state = _make_state(scoring_dimensions=[])
        with patch("src.workflows.nodes._create_llm"):
            result = await _local_score_answer(state, "什么是Vue3?", "Vue3是一个框架", "kp1")
        assert len(result) == 1
        assert result[0]["dimension"] == "overall"
        assert result[0]["knowledgePointId"] == "kp1"

    @pytest.mark.anyio
    async def test_five_dimensions_returns_five_scores(self):
        """5 个维度返回 5 条评分记录"""
        state = _make_state()

        mock_llm = AsyncMock()
        mock_response = MagicMock()
        mock_response.content = '{"score": 4, "feedback": "理解较好"}'
        mock_llm.ainvoke.return_value = mock_response

        with patch("src.workflows.nodes._create_llm", return_value=mock_llm):
            result = await _local_score_answer(state, "什么是Vue3?", "Vue3是渐进式框架", "kp1")

        assert len(result) == 5
        dimensions = [r["dimension"] for r in result]
        assert "专业知识" in dimensions
        assert "项目经验" in dimensions
        assert "沟通表达" in dimensions
        assert "逻辑思维" in dimensions
        assert "临场应变" in dimensions
        for r in result:
            assert r["knowledgePointId"] == "kp1"
            assert 1 <= r["score"] <= 5

    @pytest.mark.anyio
    async def test_llm_failure_falls_back_to_heuristic(self):
        """LLM 调用失败时回退到启发式评分"""
        state = _make_state()

        mock_llm = AsyncMock()
        mock_llm.ainvoke.side_effect = Exception("LLM timeout")

        with patch("src.workflows.nodes._create_llm", return_value=mock_llm):
            result = await _local_score_answer(state, "什么是Vue3?", "短回答", "kp1")

        assert len(result) == 5
        for r in result:
            assert r["score"] >= 1
            assert r["feedback"] == ""

    @pytest.mark.anyio
    async def test_parallel_llm_calls(self):
        """维度评分并行调用 LLM（验证 ainvoke 被调用 5 次）"""
        state = _make_state()

        mock_llm = AsyncMock()
        mock_response = MagicMock()
        mock_response.content = '{"score": 3, "feedback": "一般"}'
        mock_llm.ainvoke.return_value = mock_response

        with patch("src.workflows.nodes._create_llm", return_value=mock_llm):
            result = await _local_score_answer(state, "Q", "A", "kp1")

        assert mock_llm.ainvoke.call_count == 5
        assert len(result) == 5


class TestWeightedOverallScore:
    """测试维度加权 overallScore 计算"""

    def test_weighted_calculation(self):
        """5 维度加权计算总分"""
        from src.workflows.nodes import _calculate_weighted_overall_score

        scores = [
            {"knowledgePointId": "kp1", "dimension": "专业知识", "score": 4, "feedback": ""},
            {"knowledgePointId": "kp1", "dimension": "项目经验", "score": 3, "feedback": ""},
            {"knowledgePointId": "kp1", "dimension": "沟通表达", "score": 5, "feedback": ""},
            {"knowledgePointId": "kp1", "dimension": "逻辑思维", "score": 4, "feedback": ""},
            {"knowledgePointId": "kp1", "dimension": "临场应变", "score": 3, "feedback": ""},
        ]
        dimensions = [
            {"name": "专业知识", "weight": 0.25},
            {"name": "项目经验", "weight": 0.20},
            {"name": "沟通表达", "weight": 0.20},
            {"name": "逻辑思维", "weight": 0.20},
            {"name": "临场应变", "weight": 0.15},
        ]
        result = _calculate_weighted_overall_score(scores, dimensions)
        # (4*0.25 + 3*0.20 + 5*0.20 + 4*0.20 + 3*0.15) * 20
        # = (1.0 + 0.6 + 1.0 + 0.8 + 0.45) * 20
        # = 3.85 * 20 = 77.0
        assert result == 77.0

    def test_no_dimensions_simple_average(self):
        """无维度时使用简单平均"""
        from src.workflows.nodes import _calculate_weighted_overall_score

        scores = [
            {"knowledgePointId": "kp1", "dimension": "overall", "score": 4, "feedback": ""},
            {"knowledgePointId": "kp2", "dimension": "overall", "score": 3, "feedback": ""},
        ]
        result = _calculate_weighted_overall_score(scores, [])
        # (4+3)/2 * 20 = 70.0
        assert result == 70.0

    def test_empty_scores(self):
        """无评分记录时返回 0"""
        from src.workflows.nodes import _calculate_weighted_overall_score

        result = _calculate_weighted_overall_score([], [])
        assert result == 0.0
