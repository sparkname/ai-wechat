"""
LLM集成层 - 支持多模型降级
OpenAI兼容接口 → 智谱GLM → DeepSeek
"""
import asyncio
import logging
from typing import AsyncGenerator, List, Dict, Optional

from openai import AsyncOpenAI

from app.config import settings

logger = logging.getLogger(__name__)


class LLMClient:
    """LLM客户端，支持流式输出和多模型降级"""

    def __init__(self):
        # 主力模型
        self.primary = AsyncOpenAI(
            api_key=settings.LLM_PRIMARY_API_KEY,
            base_url=settings.LLM_PRIMARY_BASE_URL,
        ) if settings.LLM_PRIMARY_API_KEY else None

        # 备用模型（智谱）
        self.fallback = AsyncOpenAI(
            api_key=settings.LLM_FALLBACK_API_KEY,
            base_url=settings.LLM_FALLBACK_BASE_URL,
        ) if settings.LLM_FALLBACK_API_KEY else None

        # 第三备用（DeepSeek）
        self.tertiary = AsyncOpenAI(
            api_key=settings.LLM_TERTIARY_API_KEY,
            base_url=settings.LLM_TERTIARY_BASE_URL,
        ) if settings.LLM_TERTIARY_API_KEY else None

        self._models = [
            (self.primary, settings.LLM_PRIMARY_MODEL, "primary"),
            (self.fallback, settings.LLM_FALLBACK_MODEL, "fallback"),
            (self.tertiary, settings.LLM_TERTIARY_MODEL, "tertiary"),
        ]

    async def chat_stream(
        self,
        system_prompt: str,
        messages: List[Dict],
        temperature: float = None,
        max_tokens: int = None,
    ) -> AsyncGenerator[str, None]:
        """
        流式对话，支持降级
        """
        temperature = temperature or settings.TEMPERATURE
        max_tokens = max_tokens or settings.MAX_TOKENS_PER_REPLY

        full_messages = [{"role": "system", "content": system_prompt}] + messages

        for client, model, name in self._models:
            if client is None:
                continue
            try:
                logger.info(f"Calling LLM [{name}]: model={model}")
                stream = await client.chat.completions.create(
                    model=model,
                    messages=full_messages,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    stream=True,
                )

                async for chunk in stream:
                    if chunk.choices and chunk.choices[0].delta.content:
                        yield chunk.choices[0].delta.content

                logger.info(f"LLM [{name}] completed successfully")
                return  # 成功则不继续降级

            except Exception as e:
                logger.error(f"LLM [{name}] failed: {e}")
                continue

        # 所有模型失败
        logger.error("All LLM models failed!")
        yield "抱歉，我现在有点累了，稍后再聊吧～"

    async def chat(
        self,
        system_prompt: str,
        messages: List[Dict],
        temperature: float = None,
        max_tokens: int = None,
    ) -> str:
        """非流式对话（用于摘要、话题生成等）"""
        temperature = temperature or settings.TEMPERATURE
        max_tokens = max_tokens or settings.MAX_TOKENS_PER_REPLY

        full_messages = [{"role": "system", "content": system_prompt}] + messages

        for client, model, name in self._models:
            if client is None:
                continue
            try:
                response = await client.chat.completions.create(
                    model=model,
                    messages=full_messages,
                    temperature=temperature,
                    max_tokens=max_tokens,
                )
                return response.choices[0].message.content
            except Exception as e:
                logger.error(f"LLM [{name}] failed: {e}")
                continue

        return "抱歉，我现在有点累了，稍后再聊吧～"

    async def generate_topics(
        self,
        persona_name: str,
        persona_personality: str,
        context: List[Dict],
    ) -> Dict:
        """生成话题建议和快捷回复"""
        prompt = f"""你是"{persona_name}"，性格特点：{persona_personality}。
根据以下对话历史，生成3个有趣的话题建议和3个快捷回复选项。

要求：
1. 话题建议要自然、有趣，符合你的性格
2. 快捷回复要简短（不超过15个字），方便用户快速回复
3. 返回JSON格式

输出格式：
{{
    "suggestions": [
        {{"icon": "💡", "text": "话题建议1"}},
        {{"icon": "🎯", "text": "话题建议2"}},
        {{"icon": "🌈", "text": "话题建议3"}}
    ],
    "quick_replies": [
        {{"text": "快捷回复1"}},
        {{"text": "快捷回复2"}},
        {{"text": "快捷回复3"}}
    ]
}}"""

        context_str = ""
        if context:
            last_messages = context[-6:]  # 最近3轮
            for msg in last_messages:
                role = "用户" if msg["role"] == "user" else persona_name
                context_str += f"{role}: {msg['content']}\n"

        messages = [{"role": "user", "content": f"对话历史:\n{context_str}\n请生成话题建议和快捷回复。"}]

        result = await self.chat(
            system_prompt=prompt,
            messages=messages,
            temperature=0.9,
            max_tokens=300,
        )

        # 解析JSON
        import json
        try:
            # 尝试提取JSON
            start = result.find("{")
            end = result.rfind("}") + 1
            if start >= 0 and end > start:
                return json.loads(result[start:end])
        except (json.JSONDecodeError, ValueError):
            pass

        # 默认返回
        return {
            "suggestions": [
                {"icon": "💡", "text": "今天有什么有趣的事吗？"},
                {"icon": "🎯", "text": "最近在追什么剧？"},
                {"icon": "🌈", "text": "周末有什么计划？"},
            ],
            "quick_replies": [
                {"text": "还好啦～"},
                {"text": "想听你说"},
                {"text": "换个话题吧"},
            ],
        }


# 全局实例
llm_client = LLMClient()
