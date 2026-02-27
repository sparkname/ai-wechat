from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """应用配置"""
    # 服务
    APP_HOST: str = "0.0.0.0"
    APP_PORT: int = 8100
    APP_ENV: str = "development"
    APP_DEBUG: bool = True

    # PostgreSQL
    DB_HOST: str = "localhost"
    DB_PORT: int = 5432
    DB_NAME: str = "ai_chat"
    DB_USER: str = "postgres"
    DB_PASSWORD: str = "postgres"

    # Redis
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_PASSWORD: str = ""
    REDIS_DB: int = 0

    # RabbitMQ
    RABBITMQ_HOST: str = "localhost"
    RABBITMQ_PORT: int = 5672
    RABBITMQ_USER: str = "guest"
    RABBITMQ_PASSWORD: str = "guest"
    RABBITMQ_VHOST: str = "/"

    # LLM - OpenAI兼容接口（主力模型）
    LLM_PRIMARY_API_KEY: str = ""
    LLM_PRIMARY_BASE_URL: str = "https://api.openai.com/v1"
    LLM_PRIMARY_MODEL: str = "gpt-4o-mini"

    # LLM - 备用模型（智谱）
    LLM_FALLBACK_API_KEY: str = ""
    LLM_FALLBACK_BASE_URL: str = "https://open.bigmodel.cn/api/paas/v4"
    LLM_FALLBACK_MODEL: str = "glm-4-flash"

    # LLM - 第三备用（DeepSeek）
    LLM_TERTIARY_API_KEY: str = ""
    LLM_TERTIARY_BASE_URL: str = "https://api.deepseek.com/v1"
    LLM_TERTIARY_MODEL: str = "deepseek-chat"

    # 内容安全
    CONTENT_SAFETY_ENABLED: bool = True
    CONTENT_SAFETY_API_KEY: Optional[str] = None
    CONTENT_SAFETY_API_URL: Optional[str] = None

    # 对话配置
    MAX_CONTEXT_ROUNDS: int = 20
    MAX_TOKENS_PER_REPLY: int = 500
    TEMPERATURE: float = 0.85
    STREAM_CHUNK_SIZE: int = 5  # 每几个token推送一个chunk

    @property
    def database_url(self) -> str:
        return f"postgresql://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"

    @property
    def redis_url(self) -> str:
        if self.REDIS_PASSWORD:
            return f"redis://:{self.REDIS_PASSWORD}@{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"
        return f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"

    @property
    def rabbitmq_url(self) -> str:
        return f"amqp://{self.RABBITMQ_USER}:{self.RABBITMQ_PASSWORD}@{self.RABBITMQ_HOST}:{self.RABBITMQ_PORT}{self.RABBITMQ_VHOST}"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
