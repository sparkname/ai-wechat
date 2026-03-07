# AI 陪聊伴侣 — 项目启动文档

> 一款仿微信风格的 AI 社交应用，支持与多个 AI 角色聊天、朋友圈、看一看文章、话题广场等功能。

## 目录

- [项目结构](#项目结构)
- [技术栈总览](#技术栈总览)
- [环境准备](#环境准备)
- [快速启动（推荐）](#快速启动推荐)
- [前端启动](#前端启动)
- [本地开发模式](#本地开发模式)
- [环境变量说明](#环境变量说明)
- [数据库迁移](#数据库迁移)
- [服务端口一览](#服务端口一览)
- [常用命令](#常用命令)
- [架构说明](#架构说明)

---

## 项目结构

```
ai-wechat/
├── README.md                    # 本文档
├── frontend/                    # 前端（纯 HTML/JS/CSS，无需构建）
│   ├── index.html               # 入口页面
│   ├── css/
│   │   └── app.css              # 自定义样式 + 动画
│   └── js/
│       ├── app.js               # 路由注册 + 应用初始化
│       ├── pages.js             # 所有页面逻辑（SPA）
│       ├── api.js               # API 请求封装层
│       └── store.js             # 全局状态 + Router
├── backend/
│   ├── docker-compose.yml       # 一键启动所有后端服务
│   ├── sql/
│   │   ├── 001_init_schema.sql  # 初始化表结构 + 种子数据
│   │   └── 002_articles_topics_system.sql  # 文章/话题/系统通知表
│   ├── go-service/              # Go 业务服务（Gin）
│   └── ai-service/              # Python AI 对话服务（FastAPI）
└── stitch/                      # UI 原型参考（静态 HTML）
```

---

## 技术栈总览

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | Vanilla JS + Tailwind CSS | SPA，Hash 路由，无需打包 |
| 业务服务 | Go 1.22 + Gin | REST API + WebSocket |
| AI 服务 | Python 3.12 + FastAPI | LLM 调用 + 上下文管理 |
| 数据库 | PostgreSQL 16 | 主数据存储 |
| 缓存 | Redis 7 | 会话缓存、限流 |
| 消息队列 | RabbitMQ 3.13 | Go ↔ Python 异步通信 |
| 部署 | Docker + Docker Compose | 容器化一键启动 |

---

## 环境准备

### 必须安装

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) 4.0+（包含 Docker Compose）

### 可选（本地开发才需要）

- Go 1.22+
- Python 3.12+
- Node.js（仅用于语法检查，非必须）

### 验证 Docker 安装

```bash
docker -v          # Docker version 24.x.x
docker compose version  # Docker Compose version v2.x.x
```

---

## 快速启动（推荐）

### 第一步：配置 LLM API Key

后端 AI 服务需要至少一个 LLM API Key。编辑环境变量或直接在启动命令中传入：

**Windows PowerShell：**
```powershell
$env:LLM_PRIMARY_API_KEY = "sk-你的APIKey"
# 可选：指定模型和 BaseURL（默认使用 OpenAI gpt-4o-mini）
$env:LLM_PRIMARY_BASE_URL = "https://api.openai.com/v1"
$env:LLM_PRIMARY_MODEL = "gpt-4o-mini"
```

**macOS / Linux：**
```bash
export LLM_PRIMARY_API_KEY="sk-你的APIKey"
```

> **支持国内模型**：将 `LLM_PRIMARY_BASE_URL` 改为智谱/DeepSeek 等兼容 OpenAI 协议的地址即可。例如：
> ```
> LLM_PRIMARY_BASE_URL=https://open.bigmodel.cn/api/paas/v4
> LLM_PRIMARY_MODEL=glm-4-flash
> ```

### 第二步：启动所有后端服务

```bash
cd backend
docker compose up -d
```

首次启动会拉取镜像并编译，约需 2-5 分钟。后续启动只需几秒。

### 第三步：执行数据库迁移（仅首次）

初始化表（`001_init_schema.sql`）由 Docker 自动执行。  
文章/话题/系统通知表需手动执行一次：

```bash
# Windows PowerShell
docker cp backend/sql/002_articles_topics_system.sql ai-chat-postgres:/tmp/002.sql
docker exec ai-chat-postgres psql -U postgres -d ai_chat -f /tmp/002.sql

# macOS / Linux
docker cp backend/sql/002_articles_topics_system.sql ai-chat-postgres:/tmp/002.sql
docker exec ai-chat-postgres psql -U postgres -d ai_chat -f /tmp/002.sql
```

### 第四步：启动前端

前端是纯静态文件，无需任何构建，直接用浏览器打开即可：

```
frontend/index.html  →  直接双击，或用 Live Server 插件打开
```

**推荐使用 VS Code Live Server**（避免 CORS 问题）：
1. 安装 VS Code 扩展 [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer)
2. 右键 `frontend/index.html` → **Open with Live Server**
3. 浏览器自动打开 `http://127.0.0.1:5500/frontend/index.html`

---

## 前端启动

前端无需 Node.js，无需 `npm install`，无需打包。

| 方式 | 命令/操作 | 访问地址 |
|------|-----------|----------|
| 直接打开 | 双击 `frontend/index.html` | `file://...` |
| VS Code Live Server | 右键 → Open with Live Server | `http://127.0.0.1:5500/frontend/` |
| Python 临时服务器 | `python -m http.server 5500 --directory frontend` | `http://localhost:5500` |
| Node 临时服务器 | `npx serve frontend -p 5500` | `http://localhost:5500` |

> ⚠️ 直接用 `file://` 打开可能导致部分浏览器的 fetch 请求被 CORS 拦截，推荐使用 Live Server。

---

## 本地开发模式

仅启动数据库等中间件，代码运行在本机（方便调试）。

### 启动基础设施

```bash
cd backend
docker compose up -d postgres redis rabbitmq
```

### 启动 Go 服务

```bash
cd backend/go-service
go mod download
go run .
# 默认监听 8080 端口
```

### 启动 Python AI 服务

```bash
cd backend/ai-service
pip install -r requirements.txt
# 设置环境变量
export LLM_PRIMARY_API_KEY="sk-你的APIKey"
python -m app.main
# 默认监听 8100 端口
```

---

## 环境变量说明

所有变量均可通过 `docker-compose.yml` 的 `environment` 节点覆盖，或在宿主机设置后由 Docker 读取。

### Go 服务关键变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `SERVER_PORT` | `8080` | 服务监听端口 |
| `SERVER_MODE` | `release` | `debug` / `release` |
| `DB_HOST` | `postgres` | PostgreSQL 地址 |
| `DB_NAME` | `ai_chat` | 数据库名 |
| `DB_USER` | `postgres` | 数据库用户 |
| `DB_PASSWORD` | `postgres` | 数据库密码 |
| `REDIS_ADDR` | `redis:6379` | Redis 地址 |
| `RABBITMQ_URL` | `amqp://guest:guest@rabbitmq:5672/` | RabbitMQ 连接串 |
| `JWT_SECRET` | `your-jwt-secret-change-in-production` | **生产环境必须修改** |

### Python AI 服务关键变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `LLM_PRIMARY_API_KEY` | *(必填)* | 主 LLM API Key |
| `LLM_PRIMARY_BASE_URL` | `https://api.openai.com/v1` | API BaseURL |
| `LLM_PRIMARY_MODEL` | `gpt-4o-mini` | 主模型名 |
| `LLM_FALLBACK_API_KEY` | *(可选)* | 备用模型 Key（智谱等） |
| `LLM_FALLBACK_BASE_URL` | `https://open.bigmodel.cn/api/paas/v4` | 备用模型地址 |
| `LLM_FALLBACK_MODEL` | `glm-4-flash` | 备用模型名 |

---

## 数据库迁移

| 脚本 | 执行时机 | 说明 |
|------|----------|------|
| `sql/001_init_schema.sql` | Docker 首次启动自动执行 | 用户、消息、角色等 11 张核心表 |
| `sql/002_articles_topics_system.sql` | 首次启动后手动执行一次 | 文章、话题、关注、系统通知 5 张表 |

**手动执行 002 迁移：**

```bash
docker cp backend/sql/002_articles_topics_system.sql ai-chat-postgres:/tmp/002.sql
docker exec ai-chat-postgres psql -U postgres -d ai_chat -f /tmp/002.sql
```

**查看所有表：**

```bash
docker exec ai-chat-postgres psql -U postgres -d ai_chat -c "\dt"
```

**完整表清单（共 16 张）：**

| 表名 | 说明 |
|------|------|
| `users` | 用户主表 |
| `user_auth_bindings` | 认证绑定（手机/微信） |
| `user_profiles` | 用户扩展信息 |
| `user_quotas` | 对话额度 |
| `user_energy` | 能量值/等级 |
| `notification_settings` | 通知设置 |
| `push_records` | 推送记录 |
| `ai_personas` | AI 角色设定 |
| `user_friends` | 用户好友关系 |
| `conversations` | 会话 |
| `messages` | 消息记录 |
| `articles` | 看一看文章 |
| `article_likes` | 文章点赞 |
| `user_follows` | 用户关注关系 |
| `user_topics` | 话题 |
| `system_notifications` | 系统通知 |

---

## 服务端口一览

| 服务 | 端口 | 说明 |
|------|------|------|
| Go 业务服务 | `8080` | REST API + WebSocket |
| Python AI 服务 | `8100` | FastAPI（内部服务，不对前端暴露） |
| PostgreSQL | `5432` | 数据库 |
| Redis | `6379` | 缓存 |
| RabbitMQ AMQP | `5672` | 消息队列 |
| RabbitMQ 管理界面 | `15672` | 账号/密码：`guest` / `guest` |

**API 根路径：** `http://localhost:8080/api/v1`  
**WebSocket：** `ws://localhost:8080/ws/chat/:conversation_id?token=xxx`

---

## 常用命令

### 查看服务状态

```bash
docker compose -f backend/docker-compose.yml ps
```

### 查看实时日志

```bash
# 查看全部服务
docker compose -f backend/docker-compose.yml logs -f

# 只看 Go 服务
docker logs -f ai-chat-go

# 只看 AI 服务
docker logs -f ai-chat-ai
```

### 重启某个服务

```bash
docker compose -f backend/docker-compose.yml restart go-service
docker compose -f backend/docker-compose.yml restart ai-service
```

### 代码修改后重新构建

```bash
cd backend
# 重建并重启 Go 服务
docker compose up -d --build go-service

# 重建并重启 AI 服务
docker compose up -d --build ai-service
```

### 停止所有服务

```bash
cd backend
docker compose down
```

### 停止并清除数据（慎用）

```bash
cd backend
docker compose down -v   # 删除所有 volume，数据库数据将被清空
```

### 直接连接数据库

```bash
docker exec -it ai-chat-postgres psql -U postgres -d ai_chat
```

### 刷新 Redis 缓存

```bash
docker exec -it ai-chat-redis redis-cli FLUSHALL
```

---

## 架构说明

```
浏览器 (frontend/index.html)
    │
    ├─ HTTP REST ──────────► Go Service :8080
    │                              │
    └─ WebSocket ─────────────────┤
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
               PostgreSQL                      Redis
                (数据持久化)                  (缓存/限流)
                    │
              RabbitMQ :5672
                    │
            Python AI Service :8100
                    │
                LLM API (OpenAI / 智谱 / DeepSeek)
```

### 消息处理流程

```
1. 用户发消息 → POST /api/v1/chat/messages/send
2. Go 服务校验额度 → 写入 messages 表 → 推送至 MQ 队列 chat.request
3. Python 服务消费请求 → 组装 Prompt → 调用 LLM（流式）
4. AI 回复通过 MQ 队列 chat.response 推回 Go 服务
5. Go 服务通过 WebSocket 实时推送给客户端（ai_reply_chunk 事件）
```

### LLM 降级策略

```
主力模型 (LLM_PRIMARY_*)  →  备用模型 (LLM_FALLBACK_*)  →  兜底文案
```

---

## 常见问题

**Q：启动后前端提示「网络请求失败」？**  
A：确认后端容器已全部启动（`docker compose ps`），且 `api.js` 中的 `API_BASE` 指向 `http://localhost:8080/api/v1`。

**Q：AI 不回复消息？**  
A：检查 `LLM_PRIMARY_API_KEY` 是否正确设置，查看 AI 服务日志：`docker logs ai-chat-ai`。

**Q：002 迁移报错「表已存在」？**  
A：执行前先检查表是否存在：`docker exec ai-chat-postgres psql -U postgres -d ai_chat -c "\dt articles"`，已存在则无需再执行。

**Q：端口 8080 被占用？**  
A：修改 `docker-compose.yml` 中 `go-service` 的 `ports` 为 `"8081:8080"`，并同步修改 `frontend/js/api.js` 中的 `API_BASE`。

**Q：Windows 下 PowerShell 执行 SQL 出现乱码？**  
A：使用 `docker cp` 将文件复制进容器再执行，避免 PowerShell 管道的编码问题（参见「数据库迁移」章节）。
