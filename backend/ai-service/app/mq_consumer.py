"""
MQ消费者 - 消费chat.request队列，处理AI对话
"""
import asyncio
import json
import logging
import time
from typing import Optional

import aio_pika
import redis.asyncio as aioredis
import psycopg2
from psycopg2.extras import RealDictCursor

from app.config import settings
from app.context_manager import ContextManager
from app.persona_manager import PersonaManager
from app.content_safety import safety_filter
from app.llm_client import llm_client
from app.mq_publisher import publish_chat_response

logger = logging.getLogger(__name__)

CHAT_REQUEST_QUEUE = "chat.request"


async def start_consumer():
    """启动MQ消费者"""
    try:
        connection = await aio_pika.connect_robust(settings.rabbitmq_url)
        channel = await connection.channel()
        await channel.set_qos(prefetch_count=10)

        queue = await channel.declare_queue(CHAT_REQUEST_QUEUE, durable=True)

        # 初始化Redis
        redis = aioredis.from_url(
            settings.redis_url,
            decode_responses=True,
            max_connections=10,
        )

        context_manager = ContextManager(redis)
        persona_manager = PersonaManager(redis)

        logger.info(f"[MQ Consumer] Listening on queue: {CHAT_REQUEST_QUEUE}")

        async with queue.iterator() as queue_iter:
            async for message in queue_iter:
                async with message.process():
                    try:
                        await process_chat_request(
                            message.body,
                            context_manager,
                            persona_manager,
                        )
                    except Exception as e:
                        logger.error(f"[MQ Consumer] Error processing message: {e}", exc_info=True)

    except asyncio.CancelledError:
        logger.info("[MQ Consumer] Consumer cancelled")
    except Exception as e:
        logger.error(f"[MQ Consumer] Fatal error: {e}", exc_info=True)


async def process_chat_request(
    body: bytes,
    context_manager: ContextManager,
    persona_manager: PersonaManager,
):
    """
    处理单条对话请求

    消息格式（由Go服务发送）:
    {
        "user_id": 123456,
        "conversation_id": "789",
        "persona_id": 1,
        "msg_id": "msg_xxx",
        "content": "你好呀",
        "msg_type": 0  // 0=text
    }
    """
    data = json.loads(body)
    user_id = data["user_id"]
    conversation_id = str(data["conversation_id"])
    persona_id = data["persona_id"]
    msg_id = data["msg_id"]
    content = data["content"]

    logger.info(f"[Chat] Processing: user={user_id}, conv={conversation_id}, persona={persona_id}")

    # 1. 内容安全检查（用户输入）
    is_safe, reason = await safety_filter.check_input(content)
    if not is_safe:
        await publish_chat_response({
            "user_id": user_id,
            "conversation_id": conversation_id,
            "msg_id": msg_id,
            "type": "done",
            "content": reason,
        })
        return

    # 2. 获取角色设定
    persona = await persona_manager.get_persona(persona_id)
    if not persona:
        await publish_chat_response({
            "user_id": user_id,
            "conversation_id": conversation_id,
            "msg_id": msg_id,
            "type": "done",
            "content": "哎呀，我迷路了...请稍后再试哦～",
        })
        return

    # 3. 获取用户信息（可选）
    user_profile = await _get_user_profile(user_id, context_manager)

    # 4. 组装System Prompt
    system_prompt = persona_manager.build_system_prompt(persona, user_profile)

    # 5. 获取对话上下文
    context = await context_manager.get_context(conversation_id)

    # 6. 追加用户消息到上下文
    await context_manager.append_message(conversation_id, "user", content)

    # 构建消息列表
    messages = context + [{"role": "user", "content": content}]

    # 7. 发送typing状态
    await publish_chat_response({
        "user_id": user_id,
        "conversation_id": conversation_id,
        "msg_id": msg_id,
        "type": "typing",
        "content": "",
    })

    # 模拟思考延迟（0.5-1.5秒）
    await asyncio.sleep(0.8)

    # 8. 调用LLM流式生成
    full_reply = ""
    chunk_buffer = ""
    chunk_index = 0

    async for token in llm_client.chat_stream(
        system_prompt=system_prompt,
        messages=messages,
    ):
        full_reply += token
        chunk_buffer += token

        # 每积累一定字符数推送一次
        if len(chunk_buffer) >= settings.STREAM_CHUNK_SIZE:
            await publish_chat_response({
                "user_id": user_id,
                "conversation_id": conversation_id,
                "msg_id": msg_id,
                "type": "chunk",
                "content": chunk_buffer,
                "index": chunk_index,
            })
            chunk_buffer = ""
            chunk_index += 1

    # 发送剩余buffer
    if chunk_buffer:
        await publish_chat_response({
            "user_id": user_id,
            "conversation_id": conversation_id,
            "msg_id": msg_id,
            "type": "chunk",
            "content": chunk_buffer,
            "index": chunk_index,
        })

    # 9. 内容安全检查（AI输出）
    _, filtered_reply = await safety_filter.check_output(full_reply)

    # 10. 追加AI回复到上下文
    await context_manager.append_message(conversation_id, "assistant", filtered_reply)

    # 11. 持久化AI回复到数据库
    await _save_ai_message(conversation_id, persona_id, msg_id, filtered_reply)

    # 12. 发送完成信号
    await publish_chat_response({
        "user_id": user_id,
        "conversation_id": conversation_id,
        "msg_id": msg_id,
        "type": "done",
        "content": filtered_reply,
    })

    # 13. 异步生成话题建议
    asyncio.create_task(
        _generate_and_push_suggestions(
            user_id, conversation_id, persona, context + [
                {"role": "user", "content": content},
                {"role": "assistant", "content": filtered_reply},
            ]
        )
    )

    logger.info(f"[Chat] Completed: user={user_id}, reply_len={len(filtered_reply)}")


async def _get_user_profile(user_id: int, context_manager: ContextManager) -> Optional[dict]:
    """获取用户简况"""
    try:
        conn = psycopg2.connect(settings.database_url, cursor_factory=RealDictCursor)
        cur = conn.cursor()
        cur.execute(
            "SELECT u.nickname, up.profile_tags FROM users u LEFT JOIN user_profiles up ON up.user_id = u.id WHERE u.id = %s",
            (user_id,),
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        return dict(row) if row else None
    except Exception as e:
        logger.error(f"Failed to get user profile: {e}")
        return None


async def _save_ai_message(conversation_id: str, persona_id: int, ref_msg_id: str, content: str):
    """保存AI回复到数据库"""
    try:
        conn = psycopg2.connect(settings.database_url, cursor_factory=RealDictCursor)
        cur = conn.cursor()

        # 使用时间戳做简易ID（生产应使用snowflake）
        msg_id = int(time.time() * 1000000)

        cur.execute(
            """INSERT INTO messages (id, conversation_id, user_id, persona_id, sender_type, msg_type, content, created_at)
               VALUES (%s, %s, 0, %s, 1, 0, %s, NOW())""",
            (msg_id, int(conversation_id), persona_id, content),
        )

        # 更新会话最后一条消息
        preview = content[:30] + "..." if len(content) > 30 else content
        cur.execute(
            """UPDATE conversations SET last_message = %s, last_message_at = NOW(), unread_count = unread_count + 1
               WHERE id = %s""",
            (preview, int(conversation_id)),
        )

        conn.commit()
        cur.close()
        conn.close()
    except Exception as e:
        logger.error(f"Failed to save AI message: {e}")


async def _generate_and_push_suggestions(
    user_id: int,
    conversation_id: str,
    persona: dict,
    context: list,
):
    """异步生成话题建议并推送"""
    try:
        result = await llm_client.generate_topics(
            persona_name=persona.get("name", ""),
            persona_personality=persona.get("personality", ""),
            context=context,
        )

        await publish_chat_response({
            "user_id": user_id,
            "conversation_id": conversation_id,
            "msg_id": "",
            "type": "suggestions",
            "content": json.dumps(result, ensure_ascii=False),
        })
    except Exception as e:
        logger.error(f"Failed to generate suggestions: {e}")
