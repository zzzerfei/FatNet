"""Tool 回调 — AI Service 内部纯计算，不再调用 NestJS Tool 端点

M04 变更：
- score_answer: 改为本地 LLM 评分（nodes.py 中 _local_score_answer）
- check_completion: 改为本地逻辑判断（nodes.py 中 followup_decide_node）
- update_tracking: 改为 NestJS wrapupSession 统一处理

此文件保留仅为兼容性，所有 Tool 调用已迁移至 nodes.py 内部。
"""

from __future__ import annotations

import logging

logger = logging.getLogger(__name__)


class ToolCallError(Exception):
    """Tool 调用失败（非降级场景）"""

    def __init__(self, tool_name: str, detail: str) -> None:
        self.tool_name = tool_name
        self.detail = detail
        super().__init__(f"Tool '{tool_name}' call failed: {detail}")
