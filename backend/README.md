# AI Chat 后端服务

## 项目结构

```
backend/
├── docker-compose.yml          # Docker编排
├── sql/
│   └── 001_init_schema.sql     # 数据库初始化脚本（11张表 + 种子数据）
├── go-service/                 # Go业务服务（Gin框架）
│   ├── Dockerfile
│   ├── go.mod
│   ├── main.go                 # 入口 + 路由注册
│   ├── config/config.go        # 配置加载
│   ├── database/
│   │   ├── postgres.go         # PostgreSQL连接池
│   │   ├── redis.go            # Redis客户端
│   │   └── rabbitmq.go         # RabbitMQ连接 + 队列声明
│   ├── models/models.go        # 数据模型
│   ├── utils/
│   │   ├── utils.go            # JWT、加密、Snowflake等工具
│   │   └── response.go         # 统一响应 + 错误码
│   ├── middleware/middleware.go # 认证、限流、CORS、日志中间件
│   └── handlers/
│       ├── auth.go             # 认证模块（短信/微信/游客/刷新）
│       ├── chat.go             # 对话模块（会话列表/消息/发送/置顶/删除）
│       ├── friends.go          # 好友模块（角色列表/详情/添加/好友列表）
│       ├── user.go             # 用户模块（信息/编辑/头像/统计/通知/注销）
│       ├── discover_upload_system.go  # 发现/上传/系统
│       ├── websocket.go        # WebSocket实时通信
│       └── cron.go             # 定时任务（额度重置/关怀推送/数据清理）
└── ai-service/                 # Python AI对话服务（FastAPI）
    ├── Dockerfile
    ├── requirements.txt
    ├── .env.example
    └── app/
        ├── main.py             # FastAPI入口
        ├── config.py           # 配置
        ├── context_manager.py  # 上下文管理（20轮滑动窗口）
        ├── persona_manager.py  # 角色设定管理（System Prompt组装）
        ├── content_safety.py   # 内容安全过滤
        ├── llm_client.py       # LLM集成（多模型降级链）
        ├── mq_consumer.py      # MQ消费者（处理对话请求）
        └── mq_publisher.py     # MQ发布者（推送回复到Go服务）
```

## 技术栈

| 组件 | 技术 | 版本 |
|------|------|------|
| 业务服务 | Go + Gin | Go 1.22 |
| AI服务 | Python + FastAPI | Python 3.12 |
| 数据库 | PostgreSQL | 16 |
| 缓存 | Redis | 7 |
| 消息队列 | RabbitMQ | 3.13 |
| LLM | OpenAI / 智谱GLM / DeepSeek | 多模型降级 |

## 快速启动

### 1. 使用Docker Compose（推荐）

```bash
cd backend

# 配置LLM API Key
export LLM_PRIMARY_API_KEY=your-openai-api-key

# 启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f go-service
docker-compose logs -f ai-service
```

服务启动后：
- Go业务服务：http://localhost:8080
- AI对话服务：http://localhost:8100
- RabbitMQ管理界面：http://localhost:15672 (guest/guest)

### 2. 本地开发

#### 前置条件
- Go 1.22+
- Python 3.12+
- PostgreSQL 16
- Redis 7
- RabbitMQ 3.13

#### 启动基础设施
```bash
# 只启动中间件
docker-compose up -d postgres redis rabbitmq
```

#### 启动Go服务
```bash
cd go-service
cp .env.example .env   # 编辑配置
go mod download
go run .
```

#### 启动Python AI服务
```bash
cd ai-service
cp .env.example .env   # 编辑配置，填入LLM API Key
pip install -r requirements.txt
python -m app.main
```

## API概览

### 认证模块 `/api/v1/auth`
| Method | Path | 说明 |
|--------|------|------|
| POST | `/sms/send` | 发送短信验证码 |
| POST | `/sms/login` | 短信验证码登录 |
| POST | `/wechat/login` | 微信授权登录 |
| POST | `/guest/enter` | 游客模式进入 |
| POST | `/token/refresh` | 刷新Token |

### 对话模块 `/api/v1/chat` (需登录)
| Method | Path | 说明 |
|--------|------|------|
| GET | `/conversations` | 会话列表 |
| GET | `/conversations/:id/messages` | 消息历史（游标分页） |
| POST | `/messages/send` | 发送消息 |
| PUT | `/conversations/:id/pin` | 置顶/取消置顶 |
| DELETE | `/conversations/:id` | 删除会话 |
| DELETE | `/messages/:id` | 删除消息 |
| POST | `/conversations/:id/read` | 标记已读 |

### 好友模块 `/api/v1/friends`
| Method | Path | 说明 |
|--------|------|------|
| GET | `/personas` | AI角色列表 |
| GET | `/personas/:id` | 角色详情 |
| POST | `/add` | 添加好友 |
| GET | `/list` | 我的好友 |

### 用户模块 `/api/v1/user` (需登录)
| Method | Path | 说明 |
|--------|------|------|
| GET | `/profile` | 个人信息 |
| PUT | `/profile` | 编辑信息 |
| POST | `/avatar/upload` | 上传头像 |
| GET | `/stats` | 使用统计 |
| GET | `/notifications/settings` | 通知设置 |
| PUT | `/notifications/settings` | 更新通知设置 |
| POST | `/deactivate` | 申请注销 |
| POST | `/deactivate/cancel` | 取消注销 |

### WebSocket `/ws/chat/:conversation_id?token=xxx`
| 消息类型 | 方向 | 说明 |
|----------|------|------|
| `ai_reply_chunk` | S→C | AI回复片段（流式） |
| `ai_reply_done` | S→C | AI回复完成 |
| `typing_start` | S→C | 打字中状态 |
| `topic_suggestions` | S→C | 话题建议 + 快捷回复 |
| `quota_warning` | S→C | 额度预警 |
| `ping/pong` | 双向 | 心跳（30秒间隔） |

## 数据库

### 表说明
| 表名 | 说明 |
|------|------|
| `users` | 用户主表（Snowflake ID） |
| `user_auth_bindings` | 认证绑定（手机/微信） |
| `ai_personas` | AI角色设定 |
| `user_friends` | 用户好友关系 |
| `conversations` | 会话 |
| `messages` | 消息 |
| `user_profiles` | 用户扩展信息 |
| `user_quotas` | 对话额度 |
| `user_energy` | 能量值/等级 |
| `notification_settings` | 通知设置 |
| `push_records` | 推送记录 |

## 架构说明

```
用户 → Flutter App
        ↓ HTTP/WS
    Go Service (Gin)          ← 业务逻辑、鉴权、限流
        ↓ RabbitMQ
    Python AI Service (FastAPI) ← LLM调用、上下文管理、内容安全
        ↓ RabbitMQ
    Go Service → WebSocket → 客户端推送
```

### 消息处理流程
1. 用户通过HTTP发送消息到Go服务
2. Go服务校验额度、记录消息、发送到MQ队列 `chat.request`
3. Python AI服务消费请求，组装Prompt，调用LLM（流式）
4. AI回复通过MQ队列 `chat.response` 推送回Go服务
5. Go服务通过WebSocket将回复实时推送给客户端

### LLM降级策略
1. 主力模型（OpenAI GPT-4o-mini）
2. 备用模型（智谱 GLM-4-Flash）
3. 第三备用（DeepSeek Chat）
4. 兜底回复（预设文案）
