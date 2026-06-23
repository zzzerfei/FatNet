from pydantic import BaseModel


class InterviewPlanRequest(BaseModel):
    direction_code: str
    knowledge_map: list | dict
    scoring_dimensions: list
    resume_data: dict | None = None
    jd_text: str | None = None
    max_rounds: int = 10
    max_probe: int = 3
    model_config_data: dict


class InterviewChatRequest(BaseModel):
    session_id: str
    direction_code: str
    direction_name: str | None = None
    current_round: int
    max_rounds: int = 10
    max_probe: int = 3
    plan: dict | None = None
    messages: list[dict]
    user_message: str
    scoring_dimensions: list | None = None
    model_config_data: dict


class InterviewReportRequest(BaseModel):
    direction_code: str
    direction_name: str | None = None
    scoring_dimensions: list | None = None
    level_rules: dict | None = None
    messages: list[dict]
    model_config_data: dict


class DirectionConfigRequest(BaseModel):
    name: str
    description: str
    jd_text: str | None = None
    model_config_data: dict


# ── Workflow V2 请求模型 ──


class SystemPromptsRequest(BaseModel):
    persona: str = ""
    questioning: str = ""
    followup: str = ""
    scoring: str = ""
    closing: str = ""
    reverse_ask: str = ""


class WorkflowRunRequest(BaseModel):
    session_id: str
    direction_code: str
    direction_name: str
    difficulty: str = "medium"
    mode_code: str = "mock_interview"
    resume_summary: str | None = None
    jd: str | None = None
    knowledge_points: list[dict] = []
    system_prompts: SystemPromptsRequest = SystemPromptsRequest()
    max_duration: int = 1800
    coverage_threshold: float = 0.8
    target_knowledge_point_ids: list[str] = []
    model_config_data: dict
    # M04: 评分规则注入
    scoring_dimensions: list[dict] | None = None
    grade_thresholds: dict | None = None
    pass_score: int = 60
    # M04: 多轮对话支持
    user_message: str | None = None  # 后续轮次传入用户消息
    end_signal: bool = False  # NestJS 通知 AI Service 执行 wrapup 并结束


class WorkflowResumeRequest(BaseModel):
    session_id: str
