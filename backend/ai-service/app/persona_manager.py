"""
Persona管理器 - 加载AI角色设定
"""
import json
import logging
from typing import Optional, Dict

import psycopg2
from psycopg2.extras import RealDictCursor
import redis.asyncio as aioredis

from app.config import settings

logger = logging.getLogger(__name__)

PERSONA_CACHE_PREFIX = "persona:"
PERSONA_CACHE_TTL = 3600  # 1小时缓存


class PersonaManager:
    """管理AI角色设定，组装System Prompt"""

    def __init__(self, redis: aioredis.Redis):
        self.redis = redis

    async def get_persona(self, persona_id: int) -> Optional[Dict]:
        """获取角色设定"""
        # 先查Redis缓存
        cache_key = f"{PERSONA_CACHE_PREFIX}{persona_id}"
        cached = await self.redis.get(cache_key)
        if cached:
            return json.loads(cached)

        # 查数据库
        try:
            conn = psycopg2.connect(settings.database_url, cursor_factory=RealDictCursor)
            cur = conn.cursor()
            cur.execute(
                """SELECT id, name, avatar, personality, system_prompt, greeting_message,
                          sample_dialogues, tags, voice_style, response_style
                   FROM ai_personas WHERE id = %s AND status = 0""",
                (persona_id,),
            )
            row = cur.fetchone()
            cur.close()
            conn.close()

            if not row:
                return None

            persona = dict(row)
            # 缓存
            await self.redis.set(
                cache_key,
                json.dumps(persona, ensure_ascii=False, default=str),
                ex=PERSONA_CACHE_TTL,
            )
            return persona
        except Exception as e:
            logger.error(f"Failed to load persona {persona_id}: {e}")
            return None

    def build_system_prompt(self, persona: Dict, user_profile: Optional[Dict] = None) -> str:
        """
        组装System Prompt
        包含：角色设定 + 人格特征 + 回复风格 + 用户偏好
        """
        system_prompt = persona.get("system_prompt", "")

        # 附加回复风格指导
        response_style = persona.get("response_style", {})
        if isinstance(response_style, str):
            try:
                response_style = json.loads(response_style)
            except (json.JSONDecodeError, TypeError):
                response_style = {}

        style_instructions = []
        if response_style.get("emoji_frequency"):
            style_instructions.append(f"表情使用频率: {response_style['emoji_frequency']}")
        if response_style.get("avg_length"):
            style_instructions.append(f"平均回复长度: {response_style['avg_length']}字左右")
        if response_style.get("tone"):
            style_instructions.append(f"语气风格: {response_style['tone']}")

        if style_instructions:
            system_prompt += "\n\n【回复风格要求】\n" + "\n".join(style_instructions)

        # 附加用户信息（如有）
        if user_profile:
            user_info_parts = []
            if user_profile.get("nickname"):
                user_info_parts.append(f"用户昵称: {user_profile['nickname']}")
            if user_profile.get("gender") is not None:
                gender_map = {0: "未知", 1: "男", 2: "女"}
                user_info_parts.append(f"性别: {gender_map.get(user_profile['gender'], '未知')}")
            if user_info_parts:
                system_prompt += "\n\n【当前用户信息】\n" + "\n".join(user_info_parts)

        # 附加示例对话
        sample_dialogues = persona.get("sample_dialogues", "")
        if sample_dialogues:
            if isinstance(sample_dialogues, str):
                system_prompt += f"\n\n【示例对话参考】\n{sample_dialogues}"

        return system_prompt
