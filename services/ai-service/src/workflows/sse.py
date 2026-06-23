"""SSE 事件封装 — 对齐架构设计的 SSE 协议

事件类型:
  message_start  — 面试官开始说话
  message_delta  — 流式增量文本
  message_end    — 一条完整消息结束
  scoring        — 每题维度评分结果（M04）
  wrapup         — 面试结束汇总数据（M04），供 NestJS 持久化
  session_end    — 会话结束（兼容旧格式）
  done           — SSE 流结束信号
  error          — 错误

格式: event: {type}\\ndata: {json}\\n\\n
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class SSEEvent:
    """SSE 事件，不可变"""

    event: str
    data: dict[str, Any]

    def encode(self) -> str:
        return f"event: {self.event}\ndata: {json.dumps(self.data, ensure_ascii=False)}\n\n"


def message_start(role: str, msg_type: str) -> SSEEvent:
    """面试官开始说话"""
    return SSEEvent("message_start", {"role": role, "metadata": {"type": msg_type}})


def message_delta(content: str) -> SSEEvent:
    """流式增量文本"""
    return SSEEvent("message_delta", {"content": content})


def message_end(full_content: str, metadata: dict[str, Any] | None = None) -> SSEEvent:
    """一条完整消息结束"""
    return SSEEvent("message_end", {"fullContent": full_content, "metadata": metadata or {}})


def scoring_event(
    knowledge_point_id: str | None,
    dimension_scores: list[dict],
) -> SSEEvent:
    """每题维度评分结果（M04）

    dimension_scores: [{dimension, score, feedback}, ...]
    """
    return SSEEvent("scoring", {
        "knowledgePointId": knowledge_point_id,
        "scores": dimension_scores,
    })


def wrapup_event(
    scores: list[dict],
    overall_score: float,
    topics_covered: list[str],
    topics_weak: list[str],
    end_reason: str,
) -> SSEEvent:
    """面试结束汇总数据（M04）

    NestJS 收到此事件后调用 wrapupSession() 持久化。
    """
    return SSEEvent("wrapup", {
        "scores": scores,
        "overallScore": overall_score,
        "topicsCovered": topics_covered,
        "topicsWeak": topics_weak,
        "endReason": end_reason,
    })


def session_end(
    session_id: str,
    score: float,
    scores: list[dict] | None = None,
    topics_covered: list[str] | None = None,
    topics_weak: list[str] | None = None,
    end_reason: str | None = None,
) -> SSEEvent:
    """面试会话结束 — 兼容旧格式"""
    data: dict[str, Any] = {"sessionId": session_id, "overallScore": score}
    if scores is not None:
        data["scores"] = scores
    if topics_covered is not None:
        data["topicsCovered"] = topics_covered
    if topics_weak is not None:
        data["topicsWeak"] = topics_weak
    if end_reason is not None:
        data["endReason"] = end_reason
    return SSEEvent("session_end", data)


def done_event() -> SSEEvent:
    """SSE 流结束信号"""
    return SSEEvent("done", {})


def error_event(code: str, message: str) -> SSEEvent:
    """错误事件"""
    return SSEEvent("error", {"code": code, "message": message})
