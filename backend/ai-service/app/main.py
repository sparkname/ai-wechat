"""
AI对话服务 - FastAPI主入口
"""
import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
import redis.asyncio as aioredis
import psycopg2
from psycopg2.extras import RealDictCursor

from app.config import settings
from app.mq_consumer import start_consumer
from app.mq_publisher import init_publisher

logging.basicConfig(
    level=logging.DEBUG if settings.APP_DEBUG else logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

# 全局资源
redis_client: aioredis.Redis = None
db_pool = None
consumer_task: asyncio.Task = None


def get_db_connection():
    """获取数据库连接"""
    return psycopg2.connect(
        settings.database_url,
        cursor_factory=RealDictCursor,
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    global redis_client, consumer_task

    # 初始化Redis
    redis_client = aioredis.from_url(
        settings.redis_url,
        decode_responses=True,
        max_connections=20,
    )
    app.state.redis = redis_client
    logger.info("Redis connected")

    # 初始化MQ Publisher
    await init_publisher()
    logger.info("RabbitMQ publisher initialized")

    # 启动MQ消费者
    consumer_task = asyncio.create_task(start_consumer())
    logger.info("MQ consumer started")

    yield

    # 清理
    if consumer_task:
        consumer_task.cancel()
    await redis_client.close()
    logger.info("Resources cleaned up")


app = FastAPI(
    title="AI Chat Dialog Service",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-dialog"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.APP_HOST,
        port=settings.APP_PORT,
        reload=settings.APP_DEBUG,
    )
