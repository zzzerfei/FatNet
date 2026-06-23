from pydantic import BaseModel, Field


class ResumeParseRequest(BaseModel):
    model_config = {"extra": "forbid"}
    text: str = Field(..., min_length=1, description="简历文本内容")
    model_config_data: dict[str, object] | None = None


class BasicInfo(BaseModel):
    name: str | None = None
    title: str | None = None
    phone: str | None = None
    email: str | None = None
    city: str | None = None
    github: str | None = None
    blog: str | None = None
    summary: str | None = None
    wechat: str | None = None
    intention: str | None = None


class WorkExperience(BaseModel):
    model_config = {"extra": "allow"}
    company: str = ""
    position: str = ""
    start_date: str | None = None
    end_date: str | None = None
    description: str | None = None
    highlights: list[str] = []


class Education(BaseModel):
    model_config = {"extra": "allow"}
    school: str = ""
    major: str = ""
    degree: str = ""
    start_date: str | None = None
    end_date: str | None = None
    gpa: str | None = None


class SkillGroup(BaseModel):
    model_config = {"extra": "allow"}
    level: str = ""
    items: list[str] = []


class Project(BaseModel):
    model_config = {"extra": "allow"}
    name: str = ""
    role: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    description: str | None = None
    tech_stack: str | list[str] | None = None
    highlights: list[str] = []


class Certification(BaseModel):
    model_config = {"extra": "allow"}
    name: str = ""
    issuer: str = ""
    date: str | None = None


class CustomSection(BaseModel):
    model_config = {"extra": "allow"}
    title: str = ""
    items: list[str] = []


class ResumeData(BaseModel):
    basic_info: BasicInfo = Field(default_factory=BasicInfo)
    work_experiences: list[WorkExperience] = []
    educations: list[Education] = []
    skills: list[SkillGroup] = []
    projects: list[Project] = []
    certifications: list[Certification] = []
    custom_sections: list[CustomSection] = []


class ResumeAnalyzeRequest(BaseModel):
    model_config = {"extra": "forbid"}
    resume_data: dict[str, object]
    direction_code: str | None = None
    model_config_data: dict[str, object] | None = None


class ItemAnalysis(BaseModel):
    section: str
    index: int
    severity: str  # 'error' | 'warning' | 'success'
    problems: list[str] = []
    suggestion: str = ""


class Suggestion(BaseModel):
    priority: str  # 'high' | 'medium' | 'low'
    title: str
    description: str


class ResumeAnalyzeResponse(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    overall_comment: str = ""
    item_analyses: list[ItemAnalysis] = []
    suggestions: list[Suggestion] = []


class OptimizeItemRequest(BaseModel):
    model_config = {"extra": "forbid"}
    section: str
    original_content: dict[str, object]
    problem: str
    direction_code: str | None = None
    model_config_data: dict[str, object] | None = None


class OptimizeItemResponse(BaseModel):
    optimized_content: dict[str, object]
    explanation: str = ""
