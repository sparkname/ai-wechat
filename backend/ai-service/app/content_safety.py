"""
内容安全过滤器
"""
import logging
import re
from typing import Tuple

from app.config import settings

logger = logging.getLogger(__name__)

# 敏感词列表（基础版本，生产需接入专业API）
SENSITIVE_PATTERNS = [
    # 政治敏感
    r"(政治|政府|领导人|游行|示威|暴动|革命)",
    # 色情暴力
    r"(色情|裸体|性行为|自杀|自残|杀人|暴力)",
    # 违法违规
    r"(毒品|赌博|洗钱|诈骗|传销)",
    # 个人隐私
    r"(身份证号|银行卡号|信用卡|密码)",
]

# 预编译正则
COMPILED_PATTERNS = [re.compile(p, re.IGNORECASE) for p in SENSITIVE_PATTERNS]


class ContentSafetyFilter:
    """内容安全过滤器"""

    def __init__(self):
        self.enabled = settings.CONTENT_SAFETY_ENABLED

    async def check_input(self, text: str) -> Tuple[bool, str]:
        """
        检查用户输入是否安全
        Returns: (is_safe, reason)
        """
        if not self.enabled:
            return True, ""

        # 基础规则过滤
        for pattern in COMPILED_PATTERNS:
            match = pattern.search(text)
            if match:
                logger.warning(f"Content safety: input blocked, matched pattern: {match.group()}")
                return False, "输入内容包含敏感信息，请修改后重试"

        # TODO: 接入阿里云内容安全API / 百度内容审核API
        # if settings.CONTENT_SAFETY_API_KEY:
        #     result = await self._call_safety_api(text)
        #     if not result['safe']:
        #         return False, result['reason']

        return True, ""

    async def check_output(self, text: str) -> Tuple[bool, str]:
        """
        检查AI输出是否安全
        Returns: (is_safe, filtered_text)
        """
        if not self.enabled:
            return True, text

        filtered_text = text

        # 基础过滤：替换敏感内容
        for pattern in COMPILED_PATTERNS:
            filtered_text = pattern.sub("***", filtered_text)

        # 检查是否有个人信息泄露
        # 手机号
        filtered_text = re.sub(r"1[3-9]\d{9}", "***", filtered_text)
        # 身份证号
        filtered_text = re.sub(r"\d{17}[\dXx]", "***", filtered_text)
        # 邮箱
        filtered_text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "***", filtered_text)

        is_modified = filtered_text != text
        if is_modified:
            logger.warning("Content safety: output filtered")

        return True, filtered_text

    async def _call_safety_api(self, text: str) -> dict:
        """调用外部内容安全API（预留接口）"""
        # TODO: 实现外部API调用
        return {"safe": True, "reason": ""}


# 全局实例
safety_filter = ContentSafetyFilter()
