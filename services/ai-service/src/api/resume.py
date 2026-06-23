import logging
import os

from fastapi import APIRouter, Depends, Header, HTTPException

from src.schemas.resume import (
    ResumeParseRequest,
    ResumeData,
    ResumeAnalyzeRequest,
    ResumeAnalyzeResponse,
    OptimizeItemRequest,
    OptimizeItemResponse,
)
from src.engine.resume_engine import ResumeEngine

logger = logging.getLogger(__name__)

SERVICE_TOKEN = os.getenv("SERVICE_TOKEN", "dev-service-token-change-me")

router = APIRouter(prefix="/resume", tags=["resume"])


async def verify_service_token(authorization: str = Header(None)):
    expected = f"Bearer {SERVICE_TOKEN}"
    if not authorization or authorization != expected:
        raise HTTPException(status_code=401, detail="Invalid service token")


def get_resume_engine() -> ResumeEngine:
    return ResumeEngine()


@router.post("/parse", response_model=ResumeData)
async def parse_resume(
    body: ResumeParseRequest,
    engine: ResumeEngine = Depends(get_resume_engine),
    _token: None = Depends(verify_service_token),
):
    """将简历文本解析为结构化数据"""
    logger.info("Parse resume request received", extra={
        "text_length": len(body.text),
        "has_model_config": body.model_config_data is not None,
    })
    try:
        result = await engine.parse_resume(body.text, body.model_config_data)
        logger.info("Parse resume success", extra={
            "work_count": len(result.work_experiences),
            "edu_count": len(result.educations),
            "project_count": len(result.projects),
        })
        return result
    except ValueError as e:
        logger.error("Parse resume value error", extra={"error": str(e)})
        raise HTTPException(
            status_code=502,
            detail={"code": "PARSE_ERROR", "message": str(e)},
        )
    except Exception as e:
        logger.error("Parse resume unexpected error", extra={"error": str(e)}, exc_info=True)
        raise HTTPException(
            status_code=500,
            detail={"code": "INTERNAL_ERROR", "message": "简历解析失败"},
        )


@router.post("/analyze", response_model=ResumeAnalyzeResponse)
async def analyze_resume(
    body: ResumeAnalyzeRequest,
    engine: ResumeEngine = Depends(get_resume_engine),
    _token: None = Depends(verify_service_token),
):
    """分析简历，返回评分和建议"""
    logger.info("Analyze resume request received", extra={
        "direction_code": body.direction_code,
        "has_model_config": body.model_config_data is not None,
        "resume_data_keys": list(body.resume_data.keys()) if body.resume_data else [],
    })
    try:
        result = await engine.analyze_resume(body.resume_data, body.direction_code, body.model_config_data)
        logger.info("Analyze resume success", extra={
            "score": result.overall_score,
            "item_count": len(result.item_analyses),
            "suggestion_count": len(result.suggestions),
        })
        return result
    except ValueError as e:
        logger.error("Analyze resume value error", extra={"error": str(e)})
        raise HTTPException(
            status_code=502,
            detail={"code": "ANALYZE_ERROR", "message": str(e)},
        )
    except Exception as e:
        logger.error("Analyze resume unexpected error", extra={"error": str(e)}, exc_info=True)
        raise HTTPException(
            status_code=500,
            detail={"code": "INTERNAL_ERROR", "message": "简历分析失败"},
        )


@router.post("/optimize-item", response_model=OptimizeItemResponse)
async def optimize_item(
    body: OptimizeItemRequest,
    engine: ResumeEngine = Depends(get_resume_engine),
    _token: None = Depends(verify_service_token),
):
    """优化简历中的某一条内容"""
    try:
        result = await engine.optimize_item(
            body.section, body.original_content, body.problem, body.direction_code, body.model_config_data
        )
        return result
    except ValueError as e:
        raise HTTPException(
            status_code=502,
            detail={"code": "OPTIMIZE_ERROR", "message": str(e)},
        )
    except Exception as e:
        logger.error("Optimize item unexpected error", extra={"error": str(e)})
        raise HTTPException(
            status_code=500,
            detail={"code": "INTERNAL_ERROR", "message": "简历优化失败"},
        )
