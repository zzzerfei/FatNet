"""面试 AI API — Workflow V2 端点 + 兼容旧端点"""

from __future__ import annotations

import logging
import os

from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.responses import StreamingResponse

from src.schemas.interview import (
    DirectionConfigRequest,
    InterviewChatRequest,
    InterviewPlanRequest,
    InterviewReportRequest,
    WorkflowRunRequest,
)
from src.engine.interview_engine import InterviewEngine
from src.workflows.graph import build_interview_graph, get_checkpointer
from src.workflows.sse import (
    done_event,
    error_event,
    message_delta,
    message_end,
    message_start,
    scoring_event,
    session_end,
    wrapup_event,
)
from src.workflows.state import create_initial_state

logger = logging.getLogger(__name__)

SERVICE_TOKEN = os.getenv("SERVICE_TOKEN", "dev-service-token-change-me")

router = APIRouter(prefix="/ai/interview", tags=["interview"])


async def verify_service_token(authorization: str = Header(None)):
    expected = f"Bearer {SERVICE_TOKEN}"
    if not authorization or authorization != expected:
        raise HTTPException(status_code=401, detail="Invalid service token")


# ════════════════════════════════════════════════════════════════
# Workflow V2 端点
# ════════════════════════════════════════════════════════════════


@router.post("/workflow/run")
async def run_workflow(
    body: WorkflowRunRequest,
    _token: None = Depends(verify_service_token),
):
    """启动/继续 InterviewWorkflow，返回 SSE 流

    - 首轮：body.user_message 为 None，创建新 Workflow
    - 后续轮次：body.user_message 非空，通过 Checkpointer 恢复并注入用户消息
    - 结束信号：body.end_signal=True，强制执行 wrapup
    """
    graph = build_interview_graph()
    checkpointer = get_checkpointer()
    compiled = graph.compile(checkpointer=checkpointer)

    config = {"configurable": {"thread_id": body.session_id}}

    # 判断是首轮还是后续轮次
    is_resume = body.user_message is not None or body.end_signal

    if is_resume and checkpointer:
        # 后续轮次：从 Checkpointer 恢复
        state_snapshot = await compiled.aget_state(config)
        if not state_snapshot or not state_snapshot.values:
            raise HTTPException(
                status_code=404,
                detail={"code": "NOT_FOUND", "message": f"Session {body.session_id} not found"},
            )
        input_state = None  # astream(None, ...) 会从 checkpoint 恢复

        # 注入用户消息到 state
        if body.user_message:
            current_messages = list(state_snapshot.values.get("messages", []))
            current_messages.append({
                "role": "candidate",
                "content": body.user_message,
            })
            await compiled.aupdate_state(config, {"messages": current_messages}, as_node="questioning")

        # end_signal: 强制结束
        if body.end_signal:
            await compiled.aupdate_state(config, {
                "should_end": True,
                "end_reason": "user_ended",
            }, as_node="followup_decide")
    else:
        # 首轮：创建初始 state
        input_state = create_initial_state(
            session_id=body.session_id,
            direction_code=body.direction_code,
            direction_name=body.direction_name,
            difficulty=body.difficulty,
            mode_code=body.mode_code,
            resume_summary=body.resume_summary,
            jd=body.jd,
            knowledge_points=body.knowledge_points,
            system_prompts=body.system_prompts.model_dump(),
            max_duration=body.max_duration,
            coverage_threshold=body.coverage_threshold,
            model_config_data=body.model_config_data,
            target_knowledge_point_ids=body.target_knowledge_point_ids,
            scoring_dimensions=body.scoring_dimensions,
            grade_thresholds=body.grade_thresholds,
            pass_score=body.pass_score,
        )

    async def sse_generator():
        try:
            final_state = None
            prev_scores_count = 0

            async for output in compiled.astream(
                input_state,
                config=config,
                stream_mode="updates",
            ):
                for node_name, state_update in output.items():
                    if isinstance(state_update, dict):
                        messages = state_update.get("messages", [])
                        for msg in messages:
                            if isinstance(msg, dict) and msg.get("role") == "interviewer":
                                metadata = msg.get("metadata", {})
                                msg_type = metadata.get("type", "question")
                                yield message_start("interviewer", msg_type).encode()
                                yield message_delta(msg["content"]).encode()
                                yield message_end(msg["content"], metadata).encode()

                        # M04: 每题评分后发送 scoring 事件
                        new_scores = state_update.get("scores", [])
                        if new_scores and node_name == "followup_decide":
                            fresh_scores = new_scores[prev_scores_count:]
                            kp_id = state_update.get("current_knowledge_point_id")
                            yield scoring_event(kp_id, fresh_scores).encode()
                            prev_scores_count = len(new_scores)

                        # 保存最终 state 用于 wrapup
                        if state_update:
                            final_state = state_update

            # M04: wrapup 事件 — 包含完整评分数据供 NestJS 持久化
            overall_score = 0.0
            scores = []
            topics_covered = []
            topics_weak = []
            end_reason = "coverage_reached"
            if final_state and isinstance(final_state, dict):
                overall_score = final_state.get("overall_score", 0.0)
                scores = final_state.get("scores", [])
                topics_covered = final_state.get("topics_covered", [])
                topics_weak = final_state.get("topics_weak", [])
                end_reason = final_state.get("end_reason", "coverage_reached")

            yield wrapup_event(
                scores=scores,
                overall_score=overall_score,
                topics_covered=topics_covered,
                topics_weak=topics_weak,
                end_reason=end_reason,
            ).encode()

            # SSE 流结束信号
            yield done_event().encode()
        except Exception as e:
            logger.error("Workflow execution failed", extra={"error": str(e)}, exc_info=True)
            yield error_event("WORKFLOW_ERROR", str(e)).encode()

    return StreamingResponse(
        sse_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )


@router.post("/workflow/{session_id}/resume")
async def resume_workflow(
    session_id: str,
    _token: None = Depends(verify_service_token),
):
    """从 Checkpointer 恢复中断的 Workflow"""
    checkpointer = get_checkpointer()

    if not checkpointer:
        raise HTTPException(
            status_code=501,
            detail={"code": "NOT_CONFIGURED", "message": "Checkpointer 未配置"},
        )

    graph = build_interview_graph()
    compiled = graph.compile(checkpointer=checkpointer)
    config = {"configurable": {"thread_id": session_id}}

    state_snapshot = await compiled.aget_state(config)
    if not state_snapshot or not state_snapshot.values:
        raise HTTPException(
            status_code=404,
            detail={"code": "NOT_FOUND", "message": f"Session {session_id} not found"},
        )

    async def sse_generator():
        try:
            async for output in compiled.astream(None, config=config, stream_mode="updates"):
                for node_name, state_update in output.items():
                    if isinstance(state_update, dict):
                        messages = state_update.get("messages", [])
                        for msg in messages:
                            if isinstance(msg, dict) and msg.get("role") == "interviewer":
                                metadata = msg.get("metadata", {})
                                msg_type = metadata.get("type", "question")
                                yield message_start("interviewer", msg_type).encode()
                                yield message_delta(msg["content"]).encode()
                                yield message_end(msg["content"], metadata).encode()
            yield session_end(session_id, 0.0).encode()
        except Exception as e:
            logger.error("Workflow resume failed", extra={"error": str(e)}, exc_info=True)
            yield error_event("WORKFLOW_ERROR", str(e)).encode()

    return StreamingResponse(
        sse_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )


# ════════════════════════════════════════════════════════════════
# 兼容旧端点（deprecated）
# ════════════════════════════════════════════════════════════════


@router.post("/plan", deprecated=True)
async def generate_plan(
    body: InterviewPlanRequest,
    _token: None = Depends(verify_service_token),
):
    """[Deprecated] 请使用 /workflow/run"""
    engine = InterviewEngine()
    try:
        return await engine.generate_plan(
            direction_code=body.direction_code,
            knowledge_map=body.knowledge_map,
            scoring_dimensions=body.scoring_dimensions,
            resume_data=body.resume_data,
            jd_text=body.jd_text,
            max_rounds=body.max_rounds,
            max_probe=body.max_probe,
            model_config_data=body.model_config_data,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail={"code": "VALIDATION_ERROR", "message": str(e)})
    except Exception as e:
        logger.error("Plan generation failed", extra={"error": str(e)})
        raise HTTPException(status_code=500, detail={"code": "LLM_ERROR", "message": f"面试计划生成失败: {str(e)}"})


@router.post("/chat", deprecated=True)
async def interview_chat(
    body: InterviewChatRequest,
    _token: None = Depends(verify_service_token),
):
    """[Deprecated] 请使用 /workflow/run"""
    engine = InterviewEngine()
    return StreamingResponse(
        engine.chat_stream(
            session_id=body.session_id,
            direction_code=body.direction_code,
            direction_name=body.direction_name,
            current_round=body.current_round,
            max_rounds=body.max_rounds,
            max_probe=body.max_probe,
            plan=body.plan,
            messages=body.messages,
            user_message=body.user_message,
            scoring_dimensions=body.scoring_dimensions,
            model_config_data=body.model_config_data,
        ),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )


@router.post("/report", deprecated=True)
async def generate_report(
    body: InterviewReportRequest,
    _token: None = Depends(verify_service_token),
):
    """[Deprecated] 请使用 /workflow/run"""
    engine = InterviewEngine()
    try:
        return await engine.generate_report(
            direction_code=body.direction_code,
            direction_name=body.direction_name,
            scoring_dimensions=body.scoring_dimensions,
            level_rules=body.level_rules,
            messages=body.messages,
            model_config_data=body.model_config_data,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail={"code": "VALIDATION_ERROR", "message": str(e)})
    except Exception as e:
        logger.error("Report generation failed", extra={"error": str(e)})
        raise HTTPException(status_code=500, detail={"code": "LLM_ERROR", "message": f"面试报告生成失败: {str(e)}"})


@router.post("/direction/generate")
async def generate_direction_config(
    body: DirectionConfigRequest,
    _token: None = Depends(verify_service_token),
):
    """方向配置生成（保留）"""
    engine = InterviewEngine()
    try:
        return await engine.generate_direction_config(
            name=body.name,
            description=body.description,
            jd_text=body.jd_text,
            model_config_data=body.model_config_data,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail={"code": "VALIDATION_ERROR", "message": str(e)})
    except Exception as e:
        logger.error("Direction config generation failed", extra={"error": str(e)})
        raise HTTPException(status_code=500, detail={"code": "LLM_ERROR", "message": f"方向配置生成失败: {str(e)}"})
