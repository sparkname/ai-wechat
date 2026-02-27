"""
上下文管理器 - 20轮滑动窗口
"""
import json
import logging
from typing import List, Dict, Optional

import redis.asyncio as aioredis

from app.config import settings

logger = logging.getLogger(__name__)

CONTEXT_PREFIX = "ctx:"
CONTEXT_TTL = 86400  # 24小时过期


class ContextManager:
    """管理对话上下文，使用Redis存储20轮滑动窗口"""

    def __init__(self, redis: aioredis.Redis):
        self.redis = redis
        self.max_rounds = settings.MAX_CONTEXT_ROUNDS

    async def get_context(self, conversation_id: str) -> List[Dict]:
        """获取对话上下文"""
        key = f"{CONTEXT_PREFIX}{conversation_id}"
        data = await self.redis.get(key)
        if not data:
            return []
        try:
            messages = json.loads(data)
            return messages[-self.max_rounds * 2:]  # 每轮2条（user+assistant）
        except (json.JSONDecodeError, TypeError):
            return []

    async def append_message(self, conversation_id: str, role: str, content: str):
        """追加消息到上下文"""
        key = f"{CONTEXT_PREFIX}{conversation_id}"
        messages = await self.get_context(conversation_id)

        messages.append({"role": role, "content": content})

        # 滑动窗口：保留最近max_rounds轮
        if len(messages) > self.max_rounds * 2:
            messages = messages[-self.max_rounds * 2:]

        await self.redis.set(key, json.dumps(messages, ensure_ascii=False), ex=CONTEXT_TTL)

    async def clear_context(self, conversation_id: str):
        """清空对话上下文"""
        key = f"{CONTEXT_PREFIX}{conversation_id}"
        await self.redis.delete(key)

    async def get_context_summary(self, conversation_id: str) -> Optional[str]:
        """获取上下文摘要（用于长期记忆）"""
        key = f"ctx_summary:{conversation_id}"
        return await self.redis.get(key)

    async def set_context_summary(self, conversation_id: str, summary: str):
        """设置上下文摘要"""
        key = f"ctx_summary:{conversation_id}"
        await self.redis.set(key, summary, ex=7 * 86400)  # 7天过期
