"""SSE 事件格式测试 — 验证 scoring / wrapup / done 事件"""

from __future__ import annotations

import json

from src.workflows.sse import (
    SSEEvent,
    done_event,
    error_event,
    message_delta,
    message_end,
    message_start,
    scoring_event,
    session_end,
    wrapup_event,
)


class TestSSEEventEncode:
    """SSEEvent.encode() 格式验证"""

    def test_encode_format(self):
        evt = SSEEvent("test", {"key": "value"})
        encoded = evt.encode()
        assert encoded.startswith("event: test\n")
        assert "data: " in encoded
        assert encoded.endswith("\n\n")

    def test_encode_chinese(self):
        evt = SSEEvent("msg", {"content": "你好世界"})
        encoded = evt.encode()
        assert "你好世界" in encoded  # ensure_ascii=False


class TestScoringEvent:
    """scoring 事件测试"""

    def test_basic_scoring(self):
        evt = scoring_event("kp1", [
            {"dimension": "专业知识", "score": 4, "feedback": "理解较好"},
            {"dimension": "沟通表达", "score": 3, "feedback": "一般"},
        ])
        assert evt.event == "scoring"
        assert evt.data["knowledgePointId"] == "kp1"
        assert len(evt.data["scores"]) == 2
        assert evt.data["scores"][0]["dimension"] == "专业知识"

    def test_none_kp_id(self):
        evt = scoring_event(None, [])
        assert evt.data["knowledgePointId"] is None
        assert evt.data["scores"] == []


class TestWrapupEvent:
    """wrapup 事件测试"""

    def test_basic_wrapup(self):
        evt = wrapup_event(
            scores=[{"knowledgePointId": "kp1", "dimension": "专业知识", "score": 4, "feedback": ""}],
            overall_score=80.0,
            topics_covered=["kp1"],
            topics_weak=[],
            end_reason="coverage_reached",
        )
        assert evt.event == "wrapup"
        assert evt.data["overallScore"] == 80.0
        assert evt.data["scores"][0]["dimension"] == "专业知识"
        assert evt.data["topicsCovered"] == ["kp1"]
        assert evt.data["endReason"] == "coverage_reached"

    def test_wrapup_encode(self):
        evt = wrapup_event(
            scores=[],
            overall_score=60.0,
            topics_covered=[],
            topics_weak=["kp2"],
            end_reason="time_limit",
        )
        encoded = evt.encode()
        parsed = json.loads(encoded.split("data: ", 1)[1].strip())
        assert parsed["overallScore"] == 60.0
        assert parsed["endReason"] == "time_limit"


class TestDoneEvent:
    """done 事件测试"""

    def test_done_event(self):
        evt = done_event()
        assert evt.event == "done"
        assert evt.data == {}

    def test_done_encode(self):
        encoded = done_event().encode()
        assert "event: done" in encoded


class TestExistingEvents:
    """验证已有事件格式不变"""

    def test_message_start(self):
        evt = message_start("interviewer", "question")
        assert evt.event == "message_start"
        assert evt.data["role"] == "interviewer"

    def test_message_delta(self):
        evt = message_delta("hello")
        assert evt.event == "message_delta"
        assert evt.data["content"] == "hello"

    def test_message_end(self):
        evt = message_end("full text", {"type": "question"})
        assert evt.event == "message_end"
        assert evt.data["fullContent"] == "full text"

    def test_session_end(self):
        evt = session_end("s1", 80.0, scores=[], topics_covered=["kp1"])
        assert evt.event == "session_end"
        assert evt.data["sessionId"] == "s1"
        assert evt.data["overallScore"] == 80.0

    def test_error_event(self):
        evt = error_event("ERR", "something broke")
        assert evt.event == "error"
        assert evt.data["code"] == "ERR"
