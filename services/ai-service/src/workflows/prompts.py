"""提示词组装 — 6 分类模板拼接 + 变量替换

变量: {{direction}} / {{difficulty}} / {{resume_summary}} / {{jd}} / {{knowledge_points}}
缺失变量替换为空字符串，不报错。
"""

from __future__ import annotations

from src.workflows.state import InterviewState

_VARIABLES: dict[str, callable] = {
    "{{direction}}": lambda s: s.get("direction_name", ""),
    "{{difficulty}}": lambda s: s.get("difficulty", ""),
    "{{resume_summary}}": lambda s: s.get("resume_summary") or "",
    "{{jd}}": lambda s: s.get("jd") or "",
    "{{knowledge_points}}": lambda s: "\n".join(
        f"- {kp['name']}({kp['category']}, {kp['difficulty']})"
        for kp in s.get("all_knowledge_points", [])
    ),
}

_PROMPT_TYPE_MAP: dict[str, str] = {
    "persona": "persona_prompt",
    "questioning": "questioning_prompt",
    "followup": "followup_prompt",
    "scoring": "scoring_prompt",
    "closing": "closing_prompt",
    "reverse_ask": "reverse_ask_prompt",
}


def assemble_system_prompt(state: InterviewState, prompt_type: str) -> str:
    """组装单个类型的系统提示词，执行变量替换"""
    field_name = _PROMPT_TYPE_MAP.get(prompt_type)
    if not field_name:
        return ""
    template = state.get(field_name, "")
    return _replace_variables(template, state)


def assemble_full_system_prompt(state: InterviewState) -> str:
    """拼接 6 分类模板为完整 system prompt"""
    parts: list[str] = []
    for prompt_type in _PROMPT_TYPE_MAP:
        rendered = assemble_system_prompt(state, prompt_type)
        if rendered:
            parts.append(rendered)
    return "\n\n".join(parts)


def _replace_variables(template: str, state: InterviewState) -> str:
    """替换模板中的变量，缺失变量替换为空字符串"""
    result = template
    for var, resolver in _VARIABLES.items():
        try:
            value = resolver(state) or ""
        except (KeyError, TypeError, IndexError):
            value = ""
        result = result.replace(var, str(value))
    return result
