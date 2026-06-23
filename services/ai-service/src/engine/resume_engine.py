import json
import logging
import re

from langchain_core.messages import HumanMessage, SystemMessage

from src.engine.llm_factory import LLMFactory, LLM_LONG_TASK_TIMEOUT
from src.schemas.resume import (
    ResumeData,
    ResumeAnalyzeResponse,
    OptimizeItemResponse,
)

logger = logging.getLogger(__name__)

# ── 默认 LLM 配置（从环境变量读取，可被请求中的 model_config_data 覆盖） ──

def _resolve_model_config(model_config_data: dict[str, object] | None = None) -> dict[str, str]:
    """解析 LLM 配置。优先使用请求传入的 model_config_data，否则报错。"""
    if model_config_data:
        config = model_config_data
        if not config.get("api_key"):
            raise ValueError("model_config_data 中缺少 api_key")
        logger.info("Using model_config_data from request", extra={
            "provider": config.get("provider"),
            "model_name": config.get("model_name"),
        })
        return config  # type: ignore[return-value]

    raise ValueError(
        "未传入 model_config_data，请在请求中提供模型配置（provider, api_key, base_url, model_name）"
    )


# ── 提示词模板 ──

PARSE_SYSTEM_PROMPT = """你是一个专业的简历结构化解析助手。你的任务是将用户提供的简历文本转换为严格的 JSON 结构。

输入说明：
- 输入文本为 Markdown 格式，由 PDF 结构化提取工具生成
- 标题层级（# / ## / ###）对应简历的 section 边界，如"## 工作经历"表示工作经历 section 开始
- Markdown 表格（| col1 | col2 |）对应结构化数据，如技能表格、教育信息表格
- Markdown 列表项（- xxx）对应要点/亮点，应直接映射为 highlights 数组元素
- 多栏布局已按阅读顺序排列，请按顺序提取

输出要求：
1. 必须输出合法 JSON，不要包含 markdown 代码块标记
2. JSON 结构必须包含以下字段：
   - basic_info: { name, title, phone, email, city, github, blog, summary, wechat, intention }（缺失字段填 null）
     - summary: 自我评价/个人简介
     - wechat: 微信号
     - intention: 求职意向/目标岗位
   - work_experiences: [{ company, position, start_date, end_date, description, highlights }]
   - educations: [{ school, major, degree, start_date, end_date, gpa }]
   - skills: [{ level, items }]  level 只能是：精通/熟悉/了解
   - projects: [{ name, role, start_date, end_date, description, tech_stack, highlights }]
   - certifications: [{ name, issuer, date }]
   - custom_sections: [{ title, items }]
3. 日期格式统一为 YYYY-MM，如 "2023-06"；如果是"至今"，用 null
   - 中文日期格式也需转换：如"2023年6月"→"2023-06"，"2023.06"→"2023-06"
4. highlights 必须是字符串数组，每条是一个要点
   - Markdown 列表项（- xxx）应直接提取为 highlights 元素
5. certifications 和 custom_sections 可以为空数组
6. 不要编造信息，只提取简历中明确存在的内容
7. work_experiences 和 projects 的 description 要保留原始描述，highlights 提取关键要点"""

ANALYZE_SYSTEM_PROMPT = """你是一个专业的简历审查专家。你需要对简历进行逐条审查，给出评分和优化建议。

审查维度：
1. 完整性：是否缺少关键信息（如联系方式、教育背景等）
2. 准确性：描述是否具体、是否有量化数据
3. 量化程度：工作成果是否有数字支撑（提升X%、减少X小时等）
4. 关键词匹配：是否包含该方向的核心技术关键词
5. 格式规范：日期格式、描述风格是否统一

severity 判定标准：
- error：缺失关键信息（如无联系方式、无教育背景）
- warning：可优化项（如描述模糊、缺少量化数据）
- success：该项无问题

suggestion 要求：
- 必须具体：不要说"优化描述"，要说"将'负责前端开发'改为'使用 Vue3 + TypeScript 重构核心模块，页面加载速度提升 40%'"
- 给出具体的改写建议

输出要求：
1. 必须输出合法 JSON，不要包含 markdown 代码块标记
2. JSON 结构：
{
  "overall_score": 0-100的整数,
  "overall_comment": "总体评价",
  "item_analyses": [
    {
      "section": "basic_info|work_experiences|educations|skills|projects",
      "index": 数组中的索引（basic_info固定为0）,
      "severity": "error|warning|success",
      "problems": ["具体问题描述"],
      "suggestion": "具体优化建议"
    }
  ],
  "suggestions": [
    {
      "priority": "high|medium|low",
      "title": "建议标题",
      "description": "建议描述"
    }
  ]
}
3. 逐条审查每个 section 的每一条内容
4. suggestions 按优先级排序（high 在前）
5. overall_score 综合考虑所有维度"""

ANALYZE_WITH_DIRECTION_PROMPT = """\n\n额外要求：用户指定了面试方向为"{direction_code}"，请按该方向的技术栈要求审查简历，重点关注：
1. 是否包含该方向的核心技术关键词
2. 项目经历是否体现了该方向的能力
3. 技能评级是否与该方向的岗位要求匹配"""

OPTIMIZE_SYSTEM_PROMPT = """你是一个专业的简历优化助手。你需要根据问题描述，优化简历中的某一条内容。

优化原则：
1. 使用 STAR 法则重写描述（Situation-Task-Action-Result）
2. 尽可能量化成果（提升X%、减少X小时、服务X万用户等）
3. 只优化有问题的部分，保留原始结构不变
4. 保持字段结构一致，只修改内容值
5. 如果指定了方向，使用该方向的技术关键词

输出要求：
1. 必须输出合法 JSON，不要包含 markdown 代码块标记
2. JSON 结构：
{
  "optimized_content": { 与原始内容相同的字段结构，但内容已优化 },
  "explanation": "说明改了什么、为什么这样改"
}
3. optimized_content 必须保持与 original_content 相同的字段名
4. explanation 要具体说明每处修改的原因"""


class ResumeEngine:
    async def parse_resume(self, text: str, model_config_data: dict[str, object] | None = None) -> ResumeData:
        """将简历文本解析为结构化数据"""
        model_config = _resolve_model_config(model_config_data)

        llm = LLMFactory.create(
            provider=model_config["provider"],
            api_key=model_config["api_key"],
            base_url=model_config["base_url"],
            model_name=model_config["model_name"],
            streaming=False,
            timeout=LLM_LONG_TASK_TIMEOUT,
        )
        logger.info("LLM created for parse", extra={
            "provider": model_config["provider"],
            "model": model_config["model_name"],
            "timeout": LLM_LONG_TASK_TIMEOUT,
            "llm_request_timeout": getattr(llm, 'request_timeout', 'N/A'),
        })

        messages = [
            SystemMessage(content=PARSE_SYSTEM_PROMPT),
            HumanMessage(content=f"请将以下简历文本解析为结构化 JSON：\n\n{text}"),
        ]

        logger.info("Resume parse started", extra={"text_length": len(text)})

        try:
            result = await llm.ainvoke(messages)
            content = (result.content or "").strip()
            # 去除可能的 markdown 代码块标记
            content = re.sub(r"^```(?:json)?\s*", "", content)
            content = re.sub(r"\s*```\s*$", "", content)
            data = json.loads(content)
            resume_data = ResumeData.model_validate(data)
            # 将 tech_stack 列表转为逗号分隔字符串
            for proj in resume_data.projects:
                if isinstance(proj.tech_stack, list):
                    proj.tech_stack = ", ".join(proj.tech_stack)
            logger.info("Resume parse success", extra={
                "work_count": len(resume_data.work_experiences),
                "edu_count": len(resume_data.educations),
                "project_count": len(resume_data.projects),
            })
            return resume_data
        except json.JSONDecodeError as e:
            logger.error("Resume parse JSON decode error", extra={"error": str(e)})
            raise ValueError(f"AI 解析结果格式异常: {str(e)}")
        except Exception as e:
            logger.error("Resume parse error", extra={"error": str(e)})
            raise

    async def analyze_resume(
        self,
        resume_data: dict[str, object],
        direction_code: str | None = None,
        model_config_data: dict[str, object] | None = None,
    ) -> ResumeAnalyzeResponse:
        """分析简历，返回评分和建议"""
        model_config = _resolve_model_config(model_config_data)

        llm = LLMFactory.create(
            provider=model_config["provider"],
            api_key=model_config["api_key"],
            base_url=model_config["base_url"],
            model_name=model_config["model_name"],
            streaming=False,
            timeout=LLM_LONG_TASK_TIMEOUT,
        )
        logger.info("LLM created for analyze", extra={
            "provider": model_config["provider"],
            "model": model_config["model_name"],
            "timeout": LLM_LONG_TASK_TIMEOUT,
            "llm_request_timeout": getattr(llm, 'request_timeout', 'N/A'),
        })

        system_prompt = ANALYZE_SYSTEM_PROMPT
        if direction_code:
            system_prompt += ANALYZE_WITH_DIRECTION_PROMPT.format(direction_code=direction_code)

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"请分析以下简历数据：\n\n{json.dumps(resume_data, ensure_ascii=False, indent=2)}"),
        ]

        logger.info("Resume analyze started", extra={"direction_code": direction_code})

        try:
            result = await llm.ainvoke(messages)
            content = (result.content or "").strip()
            content = re.sub(r"^```(?:json)?\s*", "", content)
            content = re.sub(r"\s*```\s*$", "", content)
            data = json.loads(content)
            response = ResumeAnalyzeResponse.model_validate(data)
            logger.info("Resume analyze success", extra={
                "score": response.overall_score,
                "item_count": len(response.item_analyses),
                "suggestion_count": len(response.suggestions),
            })
            return response
        except json.JSONDecodeError as e:
            logger.error("Resume analyze JSON decode error", extra={"error": str(e)})
            raise ValueError(f"AI 分析结果格式异常: {str(e)}")
        except Exception as e:
            logger.error("Resume analyze error", extra={"error": str(e)})
            raise

    async def optimize_item(
        self,
        section: str,
        original_content: dict[str, object],
        problem: str,
        direction_code: str | None = None,
        model_config_data: dict[str, object] | None = None,
    ) -> OptimizeItemResponse:
        """优化简历中的某一条内容"""
        model_config = _resolve_model_config(model_config_data)

        llm = LLMFactory.create(
            provider=model_config["provider"],
            api_key=model_config["api_key"],
            base_url=model_config["base_url"],
            model_name=model_config["model_name"],
            streaming=False,
            timeout=LLM_LONG_TASK_TIMEOUT,
        )

        direction_hint = ""
        if direction_code:
            direction_hint = f"\n\n面试方向为 {direction_code}，请在优化时使用该方向的技术关键词。"

        messages = [
            SystemMessage(content=OPTIMIZE_SYSTEM_PROMPT + direction_hint),
            HumanMessage(content=(
                f"请优化简历 {section} 部分的以下内容：\n\n"
                f"原始内容：{json.dumps(original_content, ensure_ascii=False, indent=2)}\n\n"
                f"问题描述：{problem}"
            )),
        ]

        logger.info("Resume optimize item started", extra={
            "section": section,
            "direction_code": direction_code,
        })

        try:
            result = await llm.ainvoke(messages)
            content = (result.content or "").strip()
            content = re.sub(r"^```(?:json)?\s*", "", content)
            content = re.sub(r"\s*```\s*$", "", content)
            data = json.loads(content)
            response = OptimizeItemResponse.model_validate(data)
            logger.info("Resume optimize item success", extra={"section": section})
            return response
        except json.JSONDecodeError as e:
            logger.error("Resume optimize item JSON decode error", extra={"error": str(e)})
            raise ValueError(f"AI 优化结果格式异常: {str(e)}")
        except Exception as e:
            logger.error("Resume optimize item error", extra={"error": str(e)})
            raise
