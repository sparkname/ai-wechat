"""
MQ发布者 - 向RabbitMQ发送消息
"""
import json
import logging

import aio_pika

from app.config import settings

logger = logging.getLogger(__name__)

_connection: aio_pika.RobustConnection = None
_channel: aio_pika.Channel = None

CHAT_RESPONSE_QUEUE = "chat.response"
PUSH_QUEUE = "push.notification"


async def init_publisher():
    """初始化MQ连接"""
    global _connection, _channel

    _connection = await aio_pika.connect_robust(settings.rabbitmq_url)
    _channel = await _connection.channel()

    # 声明队列
    await _channel.declare_queue(CHAT_RESPONSE_QUEUE, durable=True)
    await _channel.declare_queue(PUSH_QUEUE, durable=True)

    logger.info("MQ publisher initialized")


async def publish_chat_response(data: dict):
    """发送对话回复到Go服务"""
    if not _channel:
        logger.error("MQ channel not initialized")
        return

    message = aio_pika.Message(
        body=json.dumps(data, ensure_ascii=False).encode(),
        delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
        content_type="application/json",
    )
    await _channel.default_exchange.publish(
        message,
        routing_key=CHAT_RESPONSE_QUEUE,
    )


async def publish_push_notification(data: dict):
    """发送推送通知"""
    if not _channel:
        return

    message = aio_pika.Message(
        body=json.dumps(data, ensure_ascii=False).encode(),
        delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
        content_type="application/json",
    )
    await _channel.default_exchange.publish(
        message,
        routing_key=PUSH_QUEUE,
    )
