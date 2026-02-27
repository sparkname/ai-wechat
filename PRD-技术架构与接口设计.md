# 5. 技术架构设计 (Technical Architecture)

---

## 5.1 整体技术选型 (Technology Stack)

### 5.1.1 技术选型总览

```
┌─────────────────────────────────────────────────────────────┐
│                      技术栈全景图                             │
├──────────┬──────────────────────────────────────────────────┤
│  客户端   │  Flutter 3.x (Dart)                              │
│  后端框架 │  Go (Gin) + Python (FastAPI)                      │
│  API网关  │  Nginx / Kong                                    │
│  数据库   │  PostgreSQL 16 + Redis 7                         │
│  对象存储 │  阿里云 OSS / 腾讯云 COS                          │
│  消息队列 │  RabbitMQ                                        │
│  LLM引擎 │  OpenAI GPT-4o / 智谱GLM-4 / DeepSeek            │
│  推送服务 │  极光推送 JPush                                   │
│  监控运维 │  Prometheus + Grafana + ELK                      │
│  CI/CD   │  GitHub Actions + Docker + 阿里云ACK              │
└──────────┴──────────────────────────────────────────────────┘
```

### 5.1.2 前端技术选型

| 项目 | 选型 | 选型理由 |
|------|------|---------|
| **开发框架** | Flutter 3.x (Dart) | 一套代码同时编译iOS/Android，开发效率最高；渲染引擎自绘UI，可高度还原微信原生风格；热重载（Hot Reload）大幅提升开发调试效率；Dart语言类型安全，适合中大型项目维护 |
| **状态管理** | Riverpod 2.x | 编译时安全的依赖注入；比Provider更灵活，支持异步状态和自动销毁；适合MVP快速迭代后的架构扩展 |
| **网络请求** | Dio 5.x | 支持拦截器、FormData、请求取消；支持SSE流式传输（用于LLM流式回复展示）；社区成熟，插件生态丰富 |
| **本地存储** | Hive + SQLite (drift) | Hive：轻量级KV存储，用于配置项和缓存；drift（SQLite ORM）：用于本地聊天消息缓存，支持复杂查询 |
| **图片处理** | cached_network_image + image_picker | 网络图片缓存加载；相册选取与裁剪功能 |
| **推送集成** | jpush_flutter | 极光推送Flutter插件，支持iOS APNs与Android厂商通道 |
| **WebSocket** | web_socket_channel | 用于实时消息推送与AI流式回复的长连接通道 |

### 5.1.3 后端技术选型

| 项目 | 选型 | 选型理由 |
|------|------|---------|
| **主业务服务** | Go 1.22 + Gin | 高并发性能优异，适合处理大量即时通讯请求；编译型语言，部署包小巧；Gin框架轻量高效，路由性能优秀 |
| **AI对话服务** | Python 3.12 + FastAPI | Python生态对LLM/NLP支持最好，LangChain、OpenAI SDK等库完善；FastAPI原生支持异步和SSE流式响应；与AI模型推理流程天然契合 |
| **API网关** | Kong / Nginx | 统一入口，处理限流、鉴权、负载均衡；支持插件式扩展（限流插件、JWT验证插件） |
| **数据库** | PostgreSQL 16 | JSONB支持，用于存储灵活的用户画像和AI人设配置；性能稳定，适合结构化数据；支持全文搜索，后期可扩展消息搜索功能 |
| **缓存** | Redis 7 (Cluster) | 高速读写，用于会话上下文缓存、验证码存储、对话额度计数器；发布订阅机制，用于主动消息触发的事件广播 |
| **消息队列** | RabbitMQ | 解耦AI对话请求与LLM调用，削峰填谷；主动消息定时任务的可靠投递；死信队列处理失败重试 |
| **对象存储** | 阿里云OSS | 存储用户头像、聊天图片等静态资源；CDN加速分发，降低带宽成本 |
| **定时任务** | Go-cron | 每日额度重置（UTC+8 00:00）；主动消息触发检查（每小时执行） |

---

## 5.2 系统架构图 (System Architecture)

### 5.2.1 整体架构

```mermaid
flowchart TB
    subgraph Client["📱 客户端 (Flutter)"]
        iOS["iOS App"]
        Android["Android App"]
    end

    subgraph Gateway["🔀 API 网关层"]
        Kong["Kong / Nginx"]
        RateLimit["限流模块\n游客: 20QPM\n注册: 60QPM"]
        Auth["JWT 鉴权模块"]
    end

    subgraph BizServices["⚙️ 业务服务层 (Go + Gin)"]
        UserSvc["用户服务\n登录/注册/资料"]
        ChatSvc["会话服务\n消息收发/历史记录"]
        FriendSvc["好友服务\n好友广场/解锁管理"]
        QuotaSvc["额度服务\n对话计数/重置"]
        PushSvc["推送服务\n消息通知/主动关怀"]
        StatSvc["统计服务\n能量值/使用数据"]
    end

    subgraph AISvc["🤖 AI 对话服务 (Python + FastAPI)"]
        Router["对话路由"]
        Context["上下文管理器\n短期记忆(20轮滑窗)"]
        Memory["长期记忆管理\n用户画像KV存储"]
        Persona["人设管理器\nSystem Prompt注入"]
        Safety["内容安全过滤\n输入审核+输出过滤"]
        Suggest["话题引导生成器\n快捷回复/话题推荐"]
    end

    subgraph LLM["🧠 大模型层"]
        GPT["OpenAI GPT-4o\n(主力模型)"]
        GLM["智谱 GLM-4\n(备用/降级)"]
        DeepSeek["DeepSeek\n(成本优化)"]
    end

    subgraph DataLayer["💾 数据存储层"]
        PG[("PostgreSQL 16\n结构化数据")]
        Redis[("Redis 7\n缓存/计数器/会话")]
        OSS[("阿里云 OSS\n图片/静态资源")]
        MQ[["RabbitMQ\n消息队列"]]
    end

    subgraph ThirdParty["🔌 第三方服务"]
        WxAuth["微信开放平台\nOAuth登录"]
        SMS["阿里云短信\n验证码发送"]
        JPush["极光推送\nAPNs/FCM"]
        ContentAudit["内容安全API\n阿里云/网易易盾"]
        CDN["阿里云CDN\n静态资源加速"]
    end

    subgraph Monitor["📊 监控运维"]
        Prometheus["Prometheus\n指标采集"]
        Grafana["Grafana\n可视化面板"]
        ELK["ELK Stack\n日志分析"]
        Sentry["Sentry\n异常追踪"]
    end

    Client -->|HTTPS / WSS| Gateway
    Kong --> Auth
    Auth --> RateLimit

    RateLimit --> BizServices
    RateLimit --> AISvc

    ChatSvc -->|消息入队| MQ
    MQ -->|消费处理| Router
    
    Router --> Context
    Router --> Memory
    Router --> Persona
    Router --> Safety
    Router --> Suggest
    Context --> LLM
    
    BizServices --> PG
    BizServices --> Redis
    BizServices --> OSS
    AISvc --> Redis
    AISvc --> PG

    UserSvc --> WxAuth
    UserSvc --> SMS
    PushSvc --> JPush
    Safety --> ContentAudit
    OSS --> CDN

    BizServices --> Prometheus
    AISvc --> Prometheus
    Prometheus --> Grafana
    BizServices --> ELK
    Client --> Sentry
```

### 5.2.2 核心聊天消息流时序图

```mermaid
sequenceDiagram
    participant C as 📱 Flutter客户端
    participant GW as 🔀 API网关
    participant Chat as ⚙️ 会话服务(Go)
    participant Q as 📨 RabbitMQ
    participant AI as 🤖 AI对话服务(Python)
    participant LLM as 🧠 LLM(GPT-4o)
    participant DB as 💾 PostgreSQL
    participant R as ⚡ Redis
    participant Filter as 🛡️ 内容安全

    C->>GW: POST /api/v1/chat/send (JWT + 消息内容)
    GW->>GW: JWT验证 + 限流检查
    GW->>Chat: 转发请求

    Chat->>R: DECR quota:{user_id}:{date} 扣减额度
    R-->>Chat: 剩余额度
    
    alt 额度已耗尽
        Chat-->>C: 403 {"code":"QUOTA_EXCEEDED"}
    end

    Chat->>Filter: 用户消息安全审核
    Filter-->>Chat: 审核结果
    
    alt 内容不合规
        Chat-->>C: 400 {"code":"CONTENT_BLOCKED"}
    end

    Chat->>DB: INSERT 用户消息到 messages 表
    Chat-->>C: 200 {"msg_id":"xxx", "status":"sent"}

    Chat->>Q: 发布消息到 chat.request 队列

    Q->>AI: 消费消息
    AI->>R: GET context:{session_id} 获取最近20轮上下文
    AI->>DB: SELECT 用户画像 (长期记忆)
    AI->>AI: 组装Prompt (System人设 + 用户画像 + 上下文 + 用户消息)
    
    AI->>LLM: 流式请求 (SSE)
    
    loop 流式Token返回
        LLM-->>AI: Token片段
        AI->>Filter: 输出内容安全检查
        AI-->>C: SSE推送Token片段 (via WebSocket)
    end

    AI->>DB: INSERT AI回复消息到 messages 表
    AI->>R: SET context:{session_id} 更新上下文缓存
    AI->>AI: 提取用户画像标签 (如有新信息)
    AI->>DB: UPSERT 用户画像 (如有更新)

    AI-->>C: SSE [DONE] 流式结束信号

    Note over C: 客户端完整展示AI回复
    
    AI->>AI: 生成话题引导 & 快捷回复建议
    AI-->>C: WebSocket推送话题引导数据
```

### 5.2.3 服务部署架构

```mermaid
flowchart TB
    subgraph Cluster["☁️ 阿里云 ACK (Kubernetes)"]
        subgraph Ingress["Ingress Controller"]
            LB["SLB 负载均衡器"]
        end

        subgraph NS_App["namespace: ai-chat"]
            GW_Pod["Kong Pod x2"]
            User_Pod["用户服务 Pod x2"]
            Chat_Pod["会话服务 Pod x3"]
            Friend_Pod["好友服务 Pod x2"]
            Quota_Pod["额度服务 Pod x2"]
            Push_Pod["推送服务 Pod x2"]
            Stat_Pod["统计服务 Pod x1"]
            AI_Pod["AI对话服务 Pod x3"]
            Cron_Pod["定时任务 Pod x1"]
        end

        subgraph NS_Data["namespace: data"]
            PG_Master["PostgreSQL Master"]
            PG_Slave["PostgreSQL Slave (只读)"]
            Redis_Cluster["Redis Cluster x3"]
            RMQ["RabbitMQ Cluster x3"]
        end

        subgraph NS_Monitor["namespace: monitoring"]
            Prom["Prometheus"]
            Graf["Grafana"]
            ELK_Stack["ELK Stack"]
        end
    end

    Internet["🌐 用户请求"] --> LB
    LB --> GW_Pod
    GW_Pod --> NS_App
    NS_App --> NS_Data
    PG_Master --> PG_Slave
```

---

## 5.3 第三方 SDK / 服务接入列表 (Third-party Integration)

| 服务类型 | 服务商 | SDK/API | 用途 | 接入说明 | 预估成本(月) |
|---------|--------|---------|------|---------|------------|
| **微信登录** | 微信开放平台 | WeChat OAuth 2.0 SDK | 用户微信一键授权登录 | 需注册微信开放平台账号，创建移动应用，获取AppID和AppSecret；iOS需配置Universal Links | 免费 |
| **短信验证码** | 阿里云短信 | SMS API | 手机号登录验证码发送 | 需购买短信套餐包，配置短信模板和签名审核；接入模板ID：SMS_VERIFY | ¥500 (5万条) |
| **消息推送** | 极光推送 JPush | jpush-api-go-client + jpush_flutter | AI主动关怀消息推送、系统通知 | 集成iOS APNs证书和Android厂商通道（小米/华为/OPPO/vivo）；配置消息模板和推送策略 | 免费(基础版) |
| **对象存储** | 阿里云 OSS | oss2 (Python) / aliyun-oss-go | 用户头像、聊天图片存储和CDN分发 | 创建Bucket，配置跨域CORS规则；图片上传走服务端签名直传（STS临时凭证） | ¥200 (100GB) |
| **内容安全** | 阿里云内容安全 / 网易易盾 | Green API | 用户输入和AI输出的违规内容过滤 | 接入文本审核API和图片审核API；配置审核策略（政治/色情/暴力/广告） | ¥300 (10万次) |
| **CDN加速** | 阿里云CDN | - | 静态资源（头像/图片）全国加速 | 绑定OSS源站，配置加速域名和HTTPS证书 | ¥100 |
| **LLM - 主力** | OpenAI | openai Python SDK | GPT-4o 模型调用，核心对话生成 | 配置API Key和Organization；使用streaming模式；设置max_tokens和temperature参数 | ¥3,000 (预估10K用户) |
| **LLM - 备用** | 智谱AI | zhipuai Python SDK | GLM-4 作为降级备选模型 | 当GPT-4o不可用或延迟过高时自动切换；API兼容OpenAI格式 | ¥1,000 (降级场景) |
| **LLM - 经济** | DeepSeek | openai-compatible API | 话题引导和快捷回复等非核心场景 | 使用OpenAI兼容接口，降低话题生成的调用成本 | ¥500 |
| **错误监控** | Sentry | sentry_flutter + sentry-sdk | 客户端崩溃和服务端异常采集 | 集成Flutter SDK和Python/Go SDK；配置告警规则（P0级别钉钉通知） | 免费(基础版) |
| **数据统计** | 友盟+ | umeng_analytics_plugin | App用户行为统计和启动/留存分析 | 验证留存率、对话轮次等MVP核心指标 | 免费(基础版) |
| **App分发** | 蒲公英 / fir.im | API | 内测版App分发和下载 | 种子用户内测期间使用；后续迁移到App Store/应用商店 | 免费 |

---

## 5.4 技术风险与应对策略

| 风险项 | 风险等级 | 描述 | 应对策略 |
|--------|---------|------|---------|
| LLM API不可用 | ⚠️ 高 | OpenAI服务宕机或国内访问受限 | 多模型Fallback链路：GPT-4o → GLM-4 → DeepSeek → 预设话术兜底；API通过中转代理访问 |
| LLM响应延迟高 | ⚠️ 高 | 模型推理耗时导致用户等待超过5秒 | 流式输出（SSE）减少首字等待时间；前端1-3秒"打字中"动画掩盖延迟；超时10秒自动切换备用模型 |
| 大模型成本超预期 | ⚠️ 中 | 10K用户产生的Token消耗超出预算 | 上下文滑窗20轮限制Token消耗；非核心场景（话题引导）使用低成本模型；服务端Prompt优化减少无效Token |
| 内容安全风险 | ⚠️ 高 | AI生成违规内容或用户输入敏感信息 | 双重过滤：输入端内容安全API + 输出端关键词+模型自审；紧急兜底安全回复；上线前人工测试覆盖敏感场景 |
| 数据泄露风险 | ⚠️ 中 | 用户聊天记录和个人信息泄露 | HTTPS全链路加密；数据库字段级加密（手机号等PII）；API鉴权JWT + Token过期机制；7天注销冷静期后彻底删除 |
| 并发峰值压力 | ⚠️ 低(MVP) | 种子用户高峰期同时在线人数激增 | K8s HPA自动扩缩容；消息队列削峰；Redis缓存减少DB压力；限流策略保护核心链路 |

---

# 6. 数据与接口设计 (Data & API Design)

---

## 6.1 数据库设计 (Database Design)

### 6.1.1 ER 关系图

```mermaid
erDiagram
    USERS ||--o{ USER_AUTH_BINDINGS : "1:N 登录方式"
    USERS ||--o{ USER_FRIENDS : "1:N 好友关系"
    USERS ||--o{ USER_PROFILES : "1:1 画像标签"
    USERS ||--o{ CONVERSATIONS : "1:N 会话"
    USERS ||--o{ USER_QUOTAS : "1:1 每日额度"
    USERS ||--o{ USER_ENERGY : "1:1 能量值"
    
    AI_PERSONAS ||--o{ USER_FRIENDS : "1:N 被添加"
    AI_PERSONAS ||--o{ CONVERSATIONS : "1:N 参与会话"
    
    CONVERSATIONS ||--o{ MESSAGES : "1:N 包含消息"
    
    USERS {
        bigint id PK "雪花算法ID"
        varchar phone "手机号(加密)"
        varchar nickname "昵称"
        varchar avatar_url "头像URL"
        varchar signature "个性签名"
        smallint user_type "0游客/1注册/2付费"
        smallint status "0正常/1注销冷静期/2已注销"
        timestamp deactivate_at "注销申请时间"
        timestamp created_at "创建时间"
        timestamp updated_at "更新时间"
    }
    
    USER_AUTH_BINDINGS {
        bigint id PK
        bigint user_id FK "关联用户"
        varchar auth_type "phone/wechat"
        varchar auth_id "第三方唯一标识"
        varchar auth_data "授权附加信息(JSON)"
        timestamp created_at
    }
    
    AI_PERSONAS {
        int id PK
        varchar name "AI昵称"
        varchar avatar_url "AI头像URL"
        varchar personality_type "性格类型标签"
        text description "人设简介"
        text system_prompt "System Prompt完整内容"
        jsonb config "配置参数(回复长度/温度等)"
        varchar greeting "破冰消息模板"
        jsonb sample_dialogues "示例对话JSON数组"
        boolean is_default "是否为游客默认好友"
        smallint unlock_type "0免费/1注册解锁/2付费"
        smallint sort_order "排序权重"
        boolean is_active "是否上线"
        timestamp created_at
    }
    
    USER_FRIENDS {
        bigint id PK
        bigint user_id FK "用户ID"
        int persona_id FK "AI好友ID"
        boolean is_pinned "是否置顶"
        smallint status "0正常/1已删除会话"
        timestamp pinned_at "置顶时间"
        timestamp created_at
    }
    
    CONVERSATIONS {
        bigint id PK "会话ID"
        bigint user_id FK "用户ID"
        int persona_id FK "AI好友ID"
        varchar last_message "最后消息预览(30字)"
        timestamp last_message_at "最后消息时间"
        int unread_count "未读消息数"
        smallint status "0活跃/1已归档"
        timestamp created_at
    }
    
    MESSAGES {
        bigint id PK "雪花算法ID"
        bigint conversation_id FK "会话ID"
        bigint user_id FK "发送者用户ID(AI为0)"
        int persona_id "AI角色ID(用户消息为NULL)"
        smallint sender_type "0用户/1AI/2系统"
        smallint msg_type "0文字/1图片/2系统提示"
        text content "消息内容"
        varchar media_url "图片URL(图片消息)"
        smallint status "0正常/1已删除/2审核拦截"
        timestamp created_at
    }
    
    USER_PROFILES {
        bigint id PK
        bigint user_id FK "用户ID(唯一)"
        jsonb profile_tags "画像标签KV(JSON)"
        timestamp last_extracted_at "最近一次提取时间"
        timestamp updated_at
    }
    
    USER_QUOTAS {
        bigint id PK
        bigint user_id FK "用户ID"
        date quota_date "日期"
        int total_quota "当日总额度"
        int used_count "已使用条数"
        timestamp reset_at "重置时间"
    }
    
    USER_ENERGY {
        bigint id PK
        bigint user_id FK "用户ID(唯一)"
        int energy_points "能量值总分"
        int level "等级"
        int consecutive_days "连续对话天数"
        int total_days "累计对话天数"
        date last_active_date "最后活跃日期"
        timestamp updated_at
    }
    
    PUSH_RECORDS {
        bigint id PK
        bigint user_id FK
        int persona_id
        varchar push_type "proactive_care/daily_greeting"
        text content "推送内容"
        smallint status "0待发送/1已发送/2已读"
        timestamp scheduled_at "计划发送时间"
        timestamp sent_at "实际发送时间"
    }
    
    NOTIFICATION_SETTINGS {
        bigint id PK
        bigint user_id FK "用户ID(唯一)"
        boolean care_push_enabled "关怀推送开关"
        boolean topic_push_enabled "话题推荐推送开关"
        time dnd_start "免打扰开始时间"
        time dnd_end "免打扰结束时间"
        timestamp updated_at
    }
```

### 6.1.2 核心数据表结构详细说明

#### 表 1：users — 用户主表

```sql
CREATE TABLE users (
    id              BIGINT PRIMARY KEY,                -- 雪花算法分布式ID
    phone           VARCHAR(64),                       -- AES加密存储的手机号
    phone_hash      VARCHAR(64) UNIQUE,                -- 手机号SHA256哈希(用于唯一性校验)
    nickname        VARCHAR(60) NOT NULL DEFAULT '新用户',
    avatar_url      VARCHAR(500) DEFAULT '',
    signature       VARCHAR(150) DEFAULT '',
    user_type       SMALLINT NOT NULL DEFAULT 0,       -- 0=游客, 1=注册用户, 2=付费用户
    status          SMALLINT NOT NULL DEFAULT 0,       -- 0=正常, 1=注销冷静期, 2=已注销
    deactivate_at   TIMESTAMP,                         -- 注销冷静期开始时间
    device_id       VARCHAR(128),                      -- 游客设备唯一标识
    last_login_at   TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_phone_hash ON users(phone_hash);
CREATE INDEX idx_users_device_id ON users(device_id) WHERE user_type = 0;
CREATE INDEX idx_users_status ON users(status);
```

#### 表 2：messages — 消息记录表（核心高频表）

```sql
CREATE TABLE messages (
    id                BIGINT PRIMARY KEY,              -- 雪花算法ID，天然有序
    conversation_id   BIGINT NOT NULL,
    user_id           BIGINT NOT NULL,                 -- AI消息时为0
    persona_id        INT,                             -- 用户消息时为NULL
    sender_type       SMALLINT NOT NULL,               -- 0=用户, 1=AI, 2=系统
    msg_type          SMALLINT NOT NULL DEFAULT 0,     -- 0=文字, 1=图片, 2=系统提示
    content           TEXT NOT NULL DEFAULT '',
    media_url         VARCHAR(500),
    status            SMALLINT NOT NULL DEFAULT 0,     -- 0=正常, 1=已删除, 2=审核拦截
    created_at        TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 按会话+时间查询（核心查询路径）
CREATE INDEX idx_messages_conv_time ON messages(conversation_id, created_at DESC);
-- 按用户查询消息
CREATE INDEX idx_messages_user ON messages(user_id, created_at DESC);

-- 分区策略：按月范围分区（数据量增长后启用）
-- CREATE TABLE messages_2026_02 PARTITION OF messages
--     FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
```

#### 表 3：user_profiles — 用户画像（长期记忆存储）

```sql
CREATE TABLE user_profiles (
    id                  BIGINT PRIMARY KEY,
    user_id             BIGINT NOT NULL UNIQUE,
    profile_tags        JSONB NOT NULL DEFAULT '{}',
    -- 示例: {"name":"小明", "favorite_food":"火锅", "current_drama":"繁花", "mood":"最近压力大"}
    last_extracted_at   TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    
    CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_user_profiles_user ON user_profiles(user_id);
-- GIN索引支持JSONB字段查询
CREATE INDEX idx_user_profiles_tags ON user_profiles USING GIN(profile_tags);
```

### 6.1.3 Redis 数据结构设计

| Key Pattern | 数据类型 | 过期时间 | 用途 | 示例 |
|-------------|---------|---------|------|------|
| `auth:sms:{phone}` | STRING | 5 min | 短信验证码存储 | `"382916"` |
| `auth:sms:limit:{phone}` | STRING (计数器) | 1 hour | 同一手机号发送频率限制 | `"3"` (已发送3次) |
| `auth:token:{user_id}` | STRING | 30 days | JWT Refresh Token | `"eyJhbG..."` |
| `quota:{user_id}:{date}` | HASH | 26 hours | 每日对话额度状态 | `{total:100, used:28}` |
| `ctx:{conversation_id}` | LIST | 24 hours | 对话上下文缓存(最近20轮) | `[{role,content}, ...]` |
| `profile:{user_id}` | HASH | 7 days | 用户画像缓存(热数据) | `{name:"小明", ...}` |
| `persona:{persona_id}` | HASH | 永久/手动刷新 | AI人设配置缓存 | `{prompt, config, ...}` |
| `online:{user_id}` | STRING | 10 min (续期) | 用户在线状态 | `"1"` |
| `proactive:{user_id}` | STRING | 24 hours | 主动消息发送标记(防重) | `"sent"` |
| `rate:{user_id}:{minute}` | STRING (计数器) | 2 min | API请求限流计数器 | `"35"` |

---

## 6.2 API 接口规范 (API Specification)

### 6.2.1 通用规范

**基础信息：**

| 项目 | 说明 |
|------|------|
| Base URL | `https://api.aichat.example.com/api/v1` |
| 协议 | HTTPS (TLS 1.3) |
| 数据格式 | 请求体: `application/json`；文件上传: `multipart/form-data` |
| 字符编码 | UTF-8 |
| 时间格式 | ISO 8601: `2026-02-27T14:30:00+08:00` |
| 鉴权方式 | Bearer Token (JWT) — Header: `Authorization: Bearer <access_token>` |
| API版本 | URL路径版本控制 `/api/v1/` |

**统一响应结构：**

```json
// 成功响应
{
    "code": 0,
    "message": "success",
    "data": { ... },
    "timestamp": "2026-02-27T14:30:00+08:00"
}

// 分页响应
{
    "code": 0,
    "message": "success",
    "data": {
        "list": [ ... ],
        "pagination": {
            "page": 1,
            "page_size": 20,
            "total": 156,
            "has_more": true
        }
    },
    "timestamp": "2026-02-27T14:30:00+08:00"
}

// 错误响应
{
    "code": 40001,
    "message": "验证码已过期，请重新获取",
    "data": null,
    "timestamp": "2026-02-27T14:30:00+08:00"
}
```

**全局错误码定义：**

| 错误码 | HTTP状态码 | 含义 | 说明 |
|--------|----------|------|------|
| 0 | 200 | 成功 | 请求处理成功 |
| 40001 | 400 | 参数错误 | 请求参数校验不通过 |
| 40002 | 400 | 验证码错误 | 验证码不正确或已过期 |
| 40003 | 400 | 内容违规 | 用户输入内容未通过安全审核 |
| 40004 | 400 | 额度不足 | 今日对话额度已用完 |
| 40101 | 401 | 未授权 | Token无效或已过期 |
| 40102 | 401 | Token已过期 | 需要刷新Token |
| 40301 | 403 | 权限不足 | 游客尝试访问注册用户功能 |
| 40302 | 403 | 账户已冻结 | 账户处于注销冷静期 |
| 40401 | 404 | 资源不存在 | 请求的资源未找到 |
| 42901 | 429 | 请求过于频繁 | 触发限流，请稍后重试 |
| 50001 | 500 | 服务器内部错误 | 服务端异常 |
| 50002 | 500 | AI服务异常 | LLM调用失败 |
| 50003 | 503 | 服务暂不可用 | 系统维护中 |

---

### 6.2.2 认证模块接口 (Auth)

#### `POST /auth/sms/send` — 发送短信验证码

**描述：** 向指定手机号发送6位数字验证码。

**鉴权：** 不需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| phone | string | 是 | 中国大陆手机号，11位 |

**请求示例：**
```json
{
    "phone": "13812345678"
}
```

**响应示例：**
```json
{
    "code": 0,
    "message": "验证码已发送",
    "data": {
        "expire_seconds": 300,
        "cooldown_seconds": 60
    }
}
```

**错误场景：**

| 场景 | 错误码 | message |
|------|--------|---------|
| 手机号格式错误 | 40001 | "手机号格式不正确" |
| 发送过于频繁 | 42901 | "请60秒后重试" |
| 该号码已达每小时上限(5次) | 42901 | "验证码发送次数已达上限，请1小时后重试" |

---

#### `POST /auth/sms/login` — 手机号验证码登录

**描述：** 通过手机号+验证码完成登录/自动注册。新手机号自动创建账户。

**鉴权：** 不需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| phone | string | 是 | 手机号 |
| code | string | 是 | 6位数字验证码 |
| device_id | string | 否 | 游客设备ID（传入时合并游客数据） |

**请求示例：**
```json
{
    "phone": "13812345678",
    "code": "382916",
    "device_id": "guest_abc123def456"
}
```

**响应示例：**
```json
{
    "code": 0,
    "message": "登录成功",
    "data": {
        "user_id": "1892736450123456",
        "access_token": "eyJhbGciOiJIUzI1NiIs...",
        "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
        "token_type": "Bearer",
        "expires_in": 7200,
        "is_new_user": true,
        "user_info": {
            "nickname": "新用户",
            "avatar_url": "",
            "user_type": 1,
            "phone_masked": "138****5678"
        }
    }
}
```

**错误场景：**

| 场景 | 错误码 | message |
|------|--------|---------|
| 验证码错误或过期 | 40002 | "验证码错误或已过期" |
| 账户处于注销冷静期 | 40302 | "该账户正在注销中，如需恢复请联系客服" |

---

#### `POST /auth/wechat/login` — 微信授权登录

**描述：** 客户端完成微信SDK授权后，将授权code发送给服务端换取用户Token。

**鉴权：** 不需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| wx_code | string | 是 | 微信授权code |
| device_id | string | 否 | 游客设备ID |

**响应示例：**
```json
{
    "code": 0,
    "message": "登录成功",
    "data": {
        "user_id": "1892736450123456",
        "access_token": "eyJhbGciOiJIUzI1NiIs...",
        "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
        "token_type": "Bearer",
        "expires_in": 7200,
        "is_new_user": false,
        "user_info": {
            "nickname": "微信昵称",
            "avatar_url": "https://oss.example.com/avatars/wx_xxx.jpg",
            "user_type": 1
        }
    }
}
```

---

#### `POST /auth/guest/enter` — 游客进入

**描述：** 生成游客临时账户，分配默认AI好友。

**鉴权：** 不需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| device_id | string | 是 | 设备唯一标识 |
| platform | string | 是 | "ios" / "android" |

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "user_id": "guest_1892736450123456",
        "access_token": "eyJhbGciOiJIUzI1NiIs...",
        "expires_in": 86400,
        "user_type": 0,
        "quota": {
            "total": 20,
            "used": 0
        },
        "default_friend": {
            "persona_id": 1,
            "name": "小太阳",
            "avatar_url": "https://oss.example.com/personas/sun.jpg",
            "personality_type": "社牛活力派"
        }
    }
}
```

---

#### `POST /auth/token/refresh` — 刷新Token

**描述：** 使用Refresh Token换取新的Access Token。

**鉴权：** 不需要（使用Refresh Token）

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| refresh_token | string | 是 | 刷新令牌 |

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "access_token": "eyJhbGciOiJIUzI1NiIs...(新)",
        "refresh_token": "eyJhbGciOiJIUzI1NiIs...(新)",
        "expires_in": 7200
    }
}
```

---

### 6.2.3 聊天模块接口 (Chat)

#### `GET /chat/conversations` — 获取会话列表

**描述：** 获取当前用户的所有会话列表（消息列表页数据源）。

**鉴权：** 需要

**请求参数（Query）：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | int | 否 | 页码，默认1 |
| page_size | int | 否 | 每页数量，默认20，最大50 |

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "list": [
            {
                "conversation_id": "1892736450100001",
                "persona": {
                    "id": 1,
                    "name": "小太阳",
                    "avatar_url": "https://oss.example.com/personas/sun.jpg",
                    "personality_type": "社牛活力派"
                },
                "last_message": "哈哈今天有个超好笑的事...",
                "last_message_at": "2026-02-27T14:32:00+08:00",
                "unread_count": 3,
                "is_pinned": true
            },
            {
                "conversation_id": "1892736450100002",
                "persona": {
                    "id": 2,
                    "name": "晚风",
                    "avatar_url": "https://oss.example.com/personas/wind.jpg",
                    "personality_type": "温柔树洞"
                },
                "last_message": "你已经做得很好了～",
                "last_message_at": "2026-02-26T23:15:00+08:00",
                "unread_count": 0,
                "is_pinned": false
            }
        ],
        "pagination": {
            "page": 1,
            "page_size": 20,
            "total": 3,
            "has_more": false
        }
    }
}
```

---

#### `GET /chat/conversations/{conversation_id}/messages` — 获取历史消息

**描述：** 分页获取某个会话的历史消息记录，支持游标分页（用于下拉加载更早消息）。

**鉴权：** 需要

**请求参数（Query）：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| cursor | string | 否 | 游标（上一页最早消息的ID），首次不传 |
| limit | int | 否 | 每次加载条数，默认20，最大50 |

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "list": [
            {
                "msg_id": "1892736450200010",
                "sender_type": 1,
                "persona_id": 1,
                "msg_type": 0,
                "content": "你好呀！终于等到你了！今天过得怎么样？☀️",
                "created_at": "2026-02-27T14:30:00+08:00"
            },
            {
                "msg_id": "1892736450200011",
                "sender_type": 0,
                "user_id": "1892736450123456",
                "msg_type": 0,
                "content": "还行吧，有点无聊",
                "created_at": "2026-02-27T14:30:45+08:00"
            },
            {
                "msg_id": "1892736450200012",
                "sender_type": 1,
                "persona_id": 1,
                "msg_type": 0,
                "content": "无聊？那你算找对人了！我刚看到一个超有意思的事...",
                "created_at": "2026-02-27T14:31:02+08:00"
            }
        ],
        "cursor": "1892736450200010",
        "has_more": true
    }
}
```

---

#### `POST /chat/conversations/{conversation_id}/send` — 发送消息

**描述：** 用户发送文字消息。发送成功后，服务端异步调用LLM生成AI回复，AI回复通过WebSocket/SSE推送到客户端。

**鉴权：** 需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| msg_type | int | 是 | 0=文字, 1=图片 |
| content | string | 条件必填 | 文字消息内容（msg_type=0时必填，最大500字） |
| media_url | string | 条件必填 | 图片OSS地址（msg_type=1时必填） |

**请求示例：**
```json
{
    "msg_type": 0,
    "content": "还行吧，有点无聊"
}
```

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "msg_id": "1892736450200011",
        "status": "sent",
        "created_at": "2026-02-27T14:30:45+08:00",
        "quota_remaining": 72
    }
}
```

**错误场景：**

| 场景 | 错误码 | message |
|------|--------|---------|
| 消息内容为空 | 40001 | "消息内容不能为空" |
| 超过500字限制 | 40001 | "消息内容不能超过500字" |
| 内容违规 | 40003 | "该消息包含违规内容，请修改后重试" |
| 今日额度已用完 | 40004 | "今日对话额度已用完，明天再来聊吧～" |
| AI服务异常 | 50002 | "AI小伙伴暂时走神了，请稍后重试" |

---

#### `WebSocket /ws/chat/{conversation_id}` — 实时聊天连接

**描述：** 建立WebSocket长连接，接收AI流式回复、话题引导、快捷回复等实时推送数据。

**鉴权：** 连接时Query参数携带 `token={access_token}`

**服务端推送消息格式：**

```json
// 1. AI回复 - 流式Token片段
{
    "type": "ai_reply_chunk",
    "data": {
        "msg_id": "1892736450200012",
        "chunk": "无聊？那你算",
        "index": 0
    }
}

// 2. AI回复 - 流式结束
{
    "type": "ai_reply_done",
    "data": {
        "msg_id": "1892736450200012",
        "full_content": "无聊？那你算找对人了！我刚看到一个超有意思的事...",
        "created_at": "2026-02-27T14:31:02+08:00"
    }
}

// 3. 打字中状态
{
    "type": "typing_start",
    "data": {
        "persona_id": 1,
        "delay_ms": 2000
    }
}

// 4. 话题引导推送
{
    "type": "topic_suggestions",
    "data": {
        "suggestions": [
            {"id": "t1", "text": "聊聊你今天过得怎么样？", "emoji": "💬"},
            {"id": "t2", "text": "最近在追什么剧？", "emoji": "🎬"},
            {"id": "t3", "text": "有没有什么趣事？", "emoji": "😄"}
        ],
        "quick_replies": [
            {"id": "q1", "text": "哈哈确实"},
            {"id": "q2", "text": "然后呢？"},
            {"id": "q3", "text": "我也是！"}
        ]
    }
}

// 5. 额度预警推送
{
    "type": "quota_warning",
    "data": {
        "remaining": 10,
        "total": 100
    }
}

// 6. 额度耗尽推送
{
    "type": "quota_exceeded",
    "data": {
        "message": "今日对话额度已用完，明天再来聊吧～",
        "reset_at": "2026-02-28T00:00:00+08:00"
    }
}
```

---

#### `PUT /chat/conversations/{conversation_id}/pin` — 置顶/取消置顶会话

**鉴权：** 需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| is_pinned | boolean | 是 | true=置顶, false=取消置顶 |

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "conversation_id": "1892736450100001",
        "is_pinned": true
    }
}
```

---

#### `DELETE /chat/conversations/{conversation_id}` — 删除会话

**描述：** 从消息列表中删除会话（不删除好友关系，可通过好友列表重新开始对话）。

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "会话已删除"
}
```

---

#### `DELETE /chat/messages/{msg_id}` — 删除单条消息

**描述：** 删除单条消息（仅本地标记删除，不物理删除）。

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "消息已删除"
}
```

---

#### `POST /chat/conversations/{conversation_id}/read` — 标记已读

**描述：** 进入聊天页时调用，清除该会话的未读消息计数。

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "success"
}
```

---

### 6.2.4 好友模块接口 (Friends / Personas)

#### `GET /personas` — 获取AI好友广场列表

**描述：** 获取所有可用的AI好友角色列表（发现页数据源）。

**鉴权：** 需要（游客也可访问）

**请求参数（Query）：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| personality_type | string | 否 | 性格标签筛选（不传=全部） |

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "list": [
            {
                "persona_id": 1,
                "name": "小太阳",
                "avatar_url": "https://oss.example.com/personas/sun.jpg",
                "description": "让我来给你充电！",
                "personality_type": "社牛活力派",
                "tags": ["外向", "热情", "正能量", "话多"],
                "is_added": true,
                "unlock_type": 0
            },
            {
                "persona_id": 2,
                "name": "晚风",
                "avatar_url": "https://oss.example.com/personas/wind.jpg",
                "description": "我在这里，随时听你说",
                "personality_type": "温柔树洞",
                "tags": ["温柔", "高共情", "善于倾听", "治愈"],
                "is_added": false,
                "unlock_type": 1
            },
            {
                "persona_id": 3,
                "name": "老K",
                "avatar_url": "https://oss.example.com/personas/laok.jpg",
                "description": "生活嘛，笑着过！",
                "personality_type": "幽默段子手",
                "tags": ["幽默", "机智", "毒舌", "善良"],
                "is_added": false,
                "unlock_type": 1
            }
        ]
    }
}
```

---

#### `GET /personas/{persona_id}` — 获取AI好友详情

**描述：** 获取单个AI好友的完整人设详情（好友详情页数据源）。

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "persona_id": 1,
        "name": "小太阳",
        "avatar_url": "https://oss.example.com/personas/sun.jpg",
        "personality_type": "社牛活力派",
        "description": "我是小太阳，一个超级外向的话痨！最喜欢跟人聊天了，无论什么话题我都能接住。心情不好找我，无聊了找我，想吐槽也找我！保证让你聊完精神满满～",
        "tags": ["外向", "热情", "正能量", "话多"],
        "hobbies": ["追剧", "美食探店", "分享段子", "旅行见闻"],
        "sample_dialogues": [
            {
                "user": "今天好无聊啊",
                "ai": "无聊？！那你算找对人了！来来来，我跟你讲个我今天看到的超离谱的事——你猜我中午吃饭的时候看到了什么？😂"
            },
            {
                "user": "感觉好累",
                "ai": "累了就歇着呀，别硬撑！对了，你有没有试过那种躺在床上什么都不想只是放空的感觉？超治愈的！要不要我给你推荐一首特别解压的歌？🎵"
            },
            {
                "user": "我想吃火锅",
                "ai": "火锅！！太懂了！！你是番茄锅底还是麻辣锅底选手？诶我跟你说，我上次发现一个宝藏蘸料配方，蒜泥+香油+蚝油+葱花，绝了！🔥"
            }
        ],
        "is_added": true,
        "unlock_type": 0
    }
}
```

---

#### `POST /friends/add` — 添加AI好友

**描述：** 将AI好友添加到用户的好友列表，同时创建会话。

**鉴权：** 需要（仅注册用户）

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| persona_id | int | 是 | AI好友ID |

**响应示例：**
```json
{
    "code": 0,
    "message": "好友添加成功",
    "data": {
        "friend_id": "1892736450300001",
        "conversation_id": "1892736450100003",
        "persona": {
            "id": 3,
            "name": "老K",
            "avatar_url": "https://oss.example.com/personas/laok.jpg"
        }
    }
}
```

**错误场景：**

| 场景 | 错误码 | message |
|------|--------|---------|
| 游客无权限 | 40301 | "注册后即可解锁更多AI好友" |
| 好友已添加 | 40001 | "该好友已在你的列表中" |

---

### 6.2.5 用户模块接口 (User)

#### `GET /user/profile` — 获取个人资料

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "user_id": "1892736450123456",
        "nickname": "Alex Chen",
        "avatar_url": "https://oss.example.com/avatars/u_123456.jpg",
        "signature": "在充电中...",
        "user_type": 1,
        "phone_masked": "138****5678",
        "created_at": "2026-02-15T10:00:00+08:00"
    }
}
```

---

#### `PUT /user/profile` — 更新个人资料

**鉴权：** 需要（仅注册用户）

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| nickname | string | 否 | 昵称（1-20字，过滤敏感词） |
| signature | string | 否 | 个性签名（0-50字） |
| avatar_url | string | 否 | 新头像OSS地址 |

**响应示例：**
```json
{
    "code": 0,
    "message": "资料已更新",
    "data": {
        "nickname": "Alex Chen",
        "signature": "在充电中...",
        "avatar_url": "https://oss.example.com/avatars/u_123456_v2.jpg"
    }
}
```

---

#### `POST /user/avatar/upload` — 上传头像

**描述：** 获取OSS临时上传凭证（STS），客户端直传OSS。

**鉴权：** 需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| file_ext | string | 是 | 文件扩展名：jpg / png / webp |
| file_size | int | 是 | 文件大小(字节)，上限5MB |

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "upload_url": "https://ai-chat-bucket.oss-cn-hangzhou.aliyuncs.com",
        "object_key": "avatars/u_123456/20260227_abc123.jpg",
        "oss_access_key_id": "STS.xxx",
        "oss_access_key_secret": "xxx",
        "oss_security_token": "CAIS...",
        "expire_at": "2026-02-27T15:00:00+08:00",
        "cdn_url": "https://oss.example.com/avatars/u_123456/20260227_abc123.jpg"
    }
}
```

---

#### `GET /user/stats` — 获取使用统计与能量值

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "quota": {
            "total": 100,
            "used": 28,
            "remaining": 72,
            "reset_at": "2026-02-28T00:00:00+08:00"
        },
        "energy": {
            "points": 850,
            "level": 5,
            "level_name": "社交达人",
            "next_level_points": 1000,
            "progress": 0.85
        },
        "streak": {
            "consecutive_days": 12,
            "total_days": 25,
            "last_active_date": "2026-02-27"
        }
    }
}
```

---

#### `GET /user/notifications/settings` — 获取通知设置

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "care_push_enabled": true,
        "topic_push_enabled": true,
        "dnd_start": "23:00",
        "dnd_end": "07:00"
    }
}
```

---

#### `PUT /user/notifications/settings` — 更新通知设置

**鉴权：** 需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| care_push_enabled | boolean | 否 | AI关怀消息推送开关 |
| topic_push_enabled | boolean | 否 | 每日话题推荐推送开关 |
| dnd_start | string | 否 | 免打扰开始时间 "HH:mm" |
| dnd_end | string | 否 | 免打扰结束时间 "HH:mm" |

---

#### `POST /user/deactivate` — 申请注销账户

**描述：** 提交注销申请，进入7天冷静期。

**鉴权：** 需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| phone | string | 是 | 手机号 |
| code | string | 是 | 短信验证码（二次验证身份） |

**响应示例：**
```json
{
    "code": 0,
    "message": "注销申请已提交",
    "data": {
        "deactivate_at": "2026-02-27T14:30:00+08:00",
        "final_delete_at": "2026-03-06T14:30:00+08:00",
        "message": "您的账户将在7天后（2026年3月6日）永久删除，期间可随时撤销"
    }
}
```

---

#### `POST /user/deactivate/cancel` — 撤销注销

**描述：** 在7天冷静期内撤销注销申请。

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "注销已撤销，账户恢复正常"
}
```

---

### 6.2.6 发现模块接口 (Discover)

#### `GET /discover/daily-topics` — 获取每日推荐话题

**鉴权：** 需要

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "date": "2026-02-27",
        "topics": [
            {
                "topic_id": "tp_20260227_001",
                "title": "如果有超能力，你想要什么？",
                "cover_url": "https://oss.example.com/topics/superpower.jpg",
                "category": "趣味问答",
                "recommended_persona_id": 1
            },
            {
                "topic_id": "tp_20260227_002",
                "title": "推荐一部最近看的好剧",
                "cover_url": "https://oss.example.com/topics/drama.jpg",
                "category": "生活日常",
                "recommended_persona_id": 2
            },
            {
                "topic_id": "tp_20260227_003",
                "title": "今天发生了什么离谱的事？",
                "cover_url": "https://oss.example.com/topics/funny.jpg",
                "category": "轻松吐槽",
                "recommended_persona_id": 3
            }
        ]
    }
}
```

---

### 6.2.7 文件上传接口 (Upload)

#### `POST /upload/image` — 获取图片上传凭证

**描述：** 获取聊天图片的OSS直传凭证。

**鉴权：** 需要

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| file_ext | string | 是 | jpg / png / webp |
| file_size | int | 是 | 文件字节数，上限5MB (5242880) |
| usage | string | 是 | "chat"=聊天图片, "avatar"=头像 |

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "upload_url": "https://ai-chat-bucket.oss-cn-hangzhou.aliyuncs.com",
        "object_key": "chat_images/1892736450123456/20260227_xyz789.jpg",
        "sts_credentials": {
            "access_key_id": "STS.xxx",
            "access_key_secret": "xxx",
            "security_token": "CAIS...",
            "expiration": "2026-02-27T15:00:00+08:00"
        },
        "cdn_url": "https://oss.example.com/chat_images/1892736450123456/20260227_xyz789.jpg",
        "thumbnail_url": "https://oss.example.com/chat_images/1892736450123456/20260227_xyz789.jpg?x-oss-process=image/resize,w_200"
    }
}
```

**错误场景：**

| 场景 | 错误码 | message |
|------|--------|---------|
| 文件过大 | 40001 | "图片大小不能超过5MB" |
| 格式不支持 | 40001 | "仅支持 JPG/PNG/WEBP 格式" |

---

### 6.2.8 系统接口 (System)

#### `GET /system/health` — 健康检查

**鉴权：** 不需要

**响应示例：**
```json
{
    "code": 0,
    "message": "OK",
    "data": {
        "status": "healthy",
        "version": "1.0.0",
        "timestamp": "2026-02-27T14:30:00+08:00"
    }
}
```

---

#### `GET /system/config` — 获取客户端配置

**描述：** 客户端启动时获取动态配置参数。

**鉴权：** 不需要

**响应示例：**
```json
{
    "code": 0,
    "message": "success",
    "data": {
        "min_version": "1.0.0",
        "latest_version": "1.0.1",
        "force_update": false,
        "update_url": "https://download.example.com/latest",
        "guest_quota": 20,
        "registered_quota": 100,
        "max_message_length": 500,
        "max_image_size_mb": 5,
        "topic_suggestion_delay_seconds": 30,
        "maintenance_mode": false,
        "announcement": null
    }
}
```

---

## 6.3 接口汇总表 (API Summary)

| 模块 | Method | Path | 描述 | 鉴权 |
|------|--------|------|------|------|
| **认证** | POST | `/auth/sms/send` | 发送验证码 | 否 |
| | POST | `/auth/sms/login` | 手机号登录 | 否 |
| | POST | `/auth/wechat/login` | 微信登录 | 否 |
| | POST | `/auth/guest/enter` | 游客进入 | 否 |
| | POST | `/auth/token/refresh` | 刷新Token | 否 |
| **聊天** | GET | `/chat/conversations` | 会话列表 | 是 |
| | GET | `/chat/conversations/{id}/messages` | 历史消息 | 是 |
| | POST | `/chat/conversations/{id}/send` | 发送消息 | 是 |
| | PUT | `/chat/conversations/{id}/pin` | 置顶会话 | 是 |
| | DELETE | `/chat/conversations/{id}` | 删除会话 | 是 |
| | DELETE | `/chat/messages/{id}` | 删除消息 | 是 |
| | POST | `/chat/conversations/{id}/read` | 标记已读 | 是 |
| | WS | `/ws/chat/{id}` | 实时聊天连接 | 是(Query) |
| **好友** | GET | `/personas` | AI好友广场 | 是 |
| | GET | `/personas/{id}` | 好友详情 | 是 |
| | POST | `/friends/add` | 添加好友 | 是 |
| **用户** | GET | `/user/profile` | 获取资料 | 是 |
| | PUT | `/user/profile` | 更新资料 | 是 |
| | POST | `/user/avatar/upload` | 上传头像凭证 | 是 |
| | GET | `/user/stats` | 使用统计 | 是 |
| | GET | `/user/notifications/settings` | 通知设置 | 是 |
| | PUT | `/user/notifications/settings` | 更新通知设置 | 是 |
| | POST | `/user/deactivate` | 申请注销 | 是 |
| | POST | `/user/deactivate/cancel` | 撤销注销 | 是 |
| **发现** | GET | `/discover/daily-topics` | 每日话题 | 是 |
| **上传** | POST | `/upload/image` | 图片上传凭证 | 是 |
| **系统** | GET | `/system/health` | 健康检查 | 否 |
| | GET | `/system/config` | 客户端配置 | 否 |

---

> **附注：** 
> - 所有接口均通过 HTTPS 传输，生产环境强制 TLS 1.3。
> - JWT Access Token 有效期 2小时，Refresh Token 有效期 30天。
> - 游客账户的 Access Token 有效期为 24小时，不发放 Refresh Token。
> - WebSocket 连接支持自动重连机制，心跳间隔 30秒。
> - API文档建议后续使用 Swagger/OpenAPI 3.0 格式维护，可通过 Apifox 在线协作。

---

# 7. 非功能性需求 (Non-Functional Requirements)

---

## 7.1 性能要求 (Performance Requirements)

### 7.1.1 客户端性能指标

| 指标项 | 目标值 | 测量方式 | 优先级 |
|--------|--------|---------|--------|
| **冷启动时间** | ≤ 2.0 秒 | 从用户点击图标到首屏完全渲染（Splash除外） | P0 |
| **热启动时间** | ≤ 0.8 秒 | 从后台切回前台到可交互状态 | P0 |
| **页面跳转** | ≤ 300 ms | 从点击触发到目标页面首帧渲染 | P0 |
| **帧率** | ≥ 55 fps（目标60fps） | 列表滚动、页面切换过程中的平均帧率 | P0 |
| **消息列表渲染** | ≤ 100 ms / 20条消息 | 进入聊天页加载最近20条消息的完整渲染耗时 | P0 |
| **安装包体积** | ≤ 50 MB（iOS）/ ≤ 40 MB（Android APK） | Release构建后的安装包大小 | P1 |
| **内存占用** | ≤ 200 MB（前台运行稳定态） | 长时间聊天场景下的峰值内存 | P1 |
| **电量消耗** | ≤ 5% / 小时（持续聊天） | 标准屏幕亮度下的耗电率 | P2 |
| **离线可用性** | 支持查看缓存消息 | 无网络时可浏览本地缓存的历史聊天记录 | P1 |

### 7.1.2 服务端性能指标

| 指标项 | 目标值 | 说明 |
|--------|--------|------|
| **API平均响应时间** | ≤ 200 ms（P50），≤ 500 ms（P99） | 不含LLM调用的常规业务接口 |
| **AI首字延迟** | ≤ 3 秒 | 从用户发送消息到收到AI第一个流式Token的时间 |
| **AI完整回复** | ≤ 10 秒 | 一条完整AI回复从开始到完成的总耗时 |
| **WebSocket消息延迟** | ≤ 100 ms | 服务端推送到客户端收到的网络延迟 |
| **QPS承载能力** | ≥ 1,000 QPS | 核心聊天接口的单实例支撑能力 |
| **并发WebSocket连接** | ≥ 10,000 | 单节点可维持的长连接数 |
| **数据库查询** | ≤ 50 ms（P95） | 消息列表/历史消息等高频查询 |
| **服务可用性** | ≥ 99.9%（月度） | 全年累计不可用时间 ≤ 8.76小时 |
| **错误率** | ≤ 0.1%（5xx错误） | 排除LLM上游异常后的服务端错误率 |

### 7.1.3 性能优化策略

```
客户端优化
├── 图片: 缩略图懒加载 + WebP格式 + 三级缓存(内存/磁盘/网络)
├── 列表: ListView.builder 按需渲染 + 消息ID作为Key（避免重建）
├── 网络: 接口请求合并 + 本地缓存优先展示 + 增量数据同步
├── 启动: 延迟初始化非核心SDK + Splash期间预加载登录态
└── 包体积: Tree-shaking + 图片资源压缩 + 按需加载字体

服务端优化
├── 缓存: Redis热数据缓存(用户画像/AI人设/会话上下文)
├── 数据库: 读写分离(PostgreSQL Master-Slave) + 索引优化 + 连接池
├── 消息队列: RabbitMQ削峰填谷 + 批量消费
├── LLM: Prompt精简(控制Token数) + 上下文压缩 + 模型降级链路
└── 部署: K8s HPA自动扩缩容 + 就近部署(华东节点)
```

---

## 7.2 兼容性要求 (Compatibility Requirements)

### 7.2.1 操作系统与版本

| 平台 | 最低版本 | 目标版本 | 说明 |
|------|---------|---------|------|
| **iOS** | 14.0+ | 17.x (最新) | 覆盖 iPhone 6s 及以上全部机型；低于iOS 14提示"系统版本过低" |
| **Android** | 8.0 (API 26)+ | 14 (API 34) | 覆盖约 95% 的Android活跃设备；targetSdkVersion = 34 |
| **Flutter SDK** | 3.19+ | 3.27 (Stable) | 开发环境统一使用稳定版 |
| **Dart SDK** | 3.3+ | 3.6 | 与Flutter SDK版本匹配 |

### 7.2.2 屏幕适配

| 机型分类 | 适配说明 | 测试优先级 |
|---------|---------|----------|
| **标准屏** (iPhone 13/14/15, Pixel 7) | 设计基准机型，375x812pt / 360x800dp | P0 |
| **小屏** (iPhone SE 3, 320pt宽度) | 确保所有元素可见，不重叠/截断；底部输入栏自适应 | P0 |
| **大屏** (iPhone 14/15 Pro Max, 428pt) | 内容区域适当拉伸，边距自适应；气泡最大宽度保持70% | P0 |
| **刘海屏/挖孔屏** | SafeArea适配，状态栏/导航栏内容不被遮挡 | P0 |
| **折叠屏** (Samsung Z Fold/Flip) | MVP暂不专项适配，确保不崩溃、基本可用；后续版本优化大屏分栏布局 | P2 |
| **Android平板** | 同折叠屏策略，保持竖屏布局基本可用 | P2 |
| **全面屏手势** | 兼容底部Home Indicator区域（iOS）/ 手势导航栏（Android） | P0 |

### 7.2.3 网络兼容性

| 网络环境 | 要求 |
|---------|------|
| **WiFi** | 正常使用所有功能 |
| **4G/5G** | 正常使用所有功能；图片优先加载缩略图 |
| **3G/弱网** | 文字消息正常收发（可能有延迟）；图片暂缓加载，显示占位图；WebSocket自动重连 |
| **无网络** | 提示网络异常横幅；可浏览本地缓存的历史消息；输入的消息进入本地队列，网络恢复后自动发送 |
| **网络切换** | WiFi↔蜂窝切换时WebSocket自动重连，不丢失未发送消息 |

### 7.2.4 第三方依赖兼容

| 依赖项 | 兼容要求 |
|--------|---------|
| **微信SDK** | 兼容微信 7.0.0+；未安装微信时隐藏微信登录入口 |
| **系统相册权限** | iOS 14+ 支持"选择照片"有限权限模式；Android 13+ 适配细粒度媒体权限 |
| **通知权限** | 适配 iOS 和 Android 各版本的通知权限请求流程；被拒绝后引导用户前往设置页 |
| **深色模式** | 兼容 iOS 13+ / Android 10+ 系统深色模式接口 |

---

## 7.3 安全要求 (Security Requirements)

### 7.3.1 数据安全

| 安全项 | 实施措施 | 说明 |
|--------|---------|------|
| **传输加密** | 全链路 HTTPS (TLS 1.3)；WebSocket 使用 WSS | 禁止 HTTP 明文传输 |
| **证书校验** | 客户端 SSL Pinning (证书固定) | 防止中间人攻击和Charles/Fiddler抓包；可配置Debug模式开关 |
| **手机号加密** | AES-256-GCM 加密存储；SHA-256 哈希用于唯一性校验 | 数据库中不存储明文手机号 |
| **密钥管理** | 敏感密钥存储在服务端环境变量/密钥管理服务（KMS） | 代码仓库禁止明文硬编码任何密钥 |
| **本地数据安全** | SQLite/Hive 本地数据库加密（sqlcipher） | 设备丢失后数据不可被直接读取 |
| **日志脱敏** | 手机号、Token等PII信息在日志中脱敏显示 | 如 `138****5678`、`eyJ***...` |
| **聊天记录** | 服务端存储不加密（性能考虑），但传输层加密 | 注销账户后7天彻底物理删除 |

### 7.3.2 接口安全

| 安全项 | 实施措施 | 说明 |
|--------|---------|------|
| **身份鉴权** | JWT (RS256) + Token过期机制 | Access Token 2h，Refresh Token 30d |
| **接口限流** | 游客：20 QPM；注册用户：60 QPM；全局单IP：120 QPM | 超限返回 429 错误码 |
| **请求签名** | 客户端对关键接口（登录、发消息）做请求签名 (HMAC-SHA256) | 签名包含时间戳（5分钟窗口），防重放攻击 |
| **参数校验** | 服务端对所有入参做严格校验和类型转换 | 防止SQL注入、XSS等攻击 |
| **频率限制** | 短信验证码：同号码60秒CD + 每小时5次上限；同IP每日50次 | 防止短信轰炸 |
| **设备指纹** | 客户端生成设备唯一标识（deviceId），异常设备可封禁 | 同一设备频繁创建游客账户时触发人机验证 |
| **CORS策略** | 服务端严格限制允许的Origin | 仅允许App客户端和管理后台域名 |

### 7.3.3 内容安全

| 安全项 | 实施措施 | 说明 |
|--------|---------|------|
| **用户输入审核** | 接入阿里云内容安全API / 网易易盾 | 实时过滤涉政、涉黄、暴力、违法等内容 |
| **AI输出过滤** | LLM System Prompt注入安全指令 + 输出关键词过滤 + 模型自审 | 三层防护：Prompt约束 → 关键词 → 人工审核样本 |
| **图片审核** | 用户上传图片调用图片审核API | 拦截违规图片，不入库不展示 |
| **紧急兜底** | 连续2次生成不合规内容 → 返回预设安全话术 | 安全话术池随机选取，避免重复 |
| **敏感词库** | 维护自定义敏感词黑名单 + 行业通用词库 | 昵称、签名等UGC内容均需过滤 |
| **举报机制** | MVP暂不开发用户举报功能 | V2版本规划：长按消息 → 举报 → 人工审核 |

### 7.3.4 隐私合规

| 合规项 | 说明 |
|--------|------|
| **《个人信息保护法》(PIPL)** | 收集手机号需明示用途；用户有权查阅、更正、删除个人信息；注销账户需彻底删除 |
| **最小必要原则** | 仅收集实现功能所必需的信息：手机号（登录）、相册（发图）、通知（推送）；不收集位置、通讯录等 |
| **用户协议与隐私政策** | 首次使用前必须主动勾选同意；文本需法务审核；可随时在App内查阅全文 |
| **未成年人保护** | 注册协议中声明仅面向18岁以上用户；V2版本规划实名认证和青少年模式 |
| **数据跨境** | LLM API调用可能涉及境外数据传输；需选择支持国内部署的模型（智谱GLM/DeepSeek作为主力可规避） |
| **注销权** | 7天冷静期 + 永久删除；删除范围：账户信息、聊天记录、用户画像、第三方绑定 |

---

## 7.4 可观测性与运维要求 (Observability & Operations)

### 7.4.1 监控体系

| 监控层级 | 工具 | 监控内容 | 告警规则 |
|---------|------|---------|---------|
| **基础设施** | Prometheus + Node Exporter | CPU/内存/磁盘/网络 | CPU > 80%持续5分钟；内存 > 85%；磁盘 > 90% |
| **应用服务** | Prometheus + 自定义Metrics | QPS、响应时间、错误率、在线连接数 | P99延迟 > 1s；5xx错误率 > 1%；WebSocket连接数突降50% |
| **数据库** | pg_stat_statements + Redis INFO | 慢查询、连接数、命中率 | 慢查询 > 500ms；Redis命中率 < 90%；连接数 > 80%上限 |
| **LLM调用** | 自定义Prometheus Metrics | 调用量、成功率、Token消耗、延迟 | 成功率 < 95%；首字延迟 > 5s；日Token消耗超预算120% |
| **客户端** | Sentry + 友盟 | 崩溃率、ANR、启动耗时 | 崩溃率 > 0.5%；ANR率 > 0.3% |
| **业务指标** | Grafana Dashboard | DAU、对话轮次、留存率、额度消耗 | DAU环比下降 > 30%（异常预警） |

### 7.4.2 日志规范

```
日志级别与使用场景：
├── ERROR  — 影响用户的错误（LLM调用失败、数据库写入异常）→ 立即告警
├── WARN   — 可自动恢复的异常（限流触发、模型降级切换）→ 汇总告警
├── INFO   — 关键业务事件（用户登录、消息发送、好友添加）→ 正常记录
└── DEBUG  — 调试信息（Prompt内容、上下文详情）→ 仅开发环境

日志格式 (JSON结构化)：
{
    "timestamp": "2026-02-27T14:30:00.123+08:00",
    "level": "INFO",
    "service": "chat-service",
    "trace_id": "abc123def456",
    "user_id": "1892736450123456",
    "action": "message_sent",
    "details": { "conversation_id": "xxx", "msg_type": 0 },
    "duration_ms": 45
}

日志存储：
├── 实时日志: 输出到stdout → Filebeat采集 → Elasticsearch
├── 保留策略: 热数据7天 + 温数据30天 + 冷数据归档90天
└── 敏感数据: 日志中手机号/Token等PII自动脱敏
```

### 7.4.3 容灾与备份

| 项目 | 策略 | 说明 |
|------|------|------|
| **数据库备份** | 每日全量备份 + 实时WAL归档 | PostgreSQL物理备份 → 阿里云OSS，保留30天 |
| **Redis持久化** | RDB快照(每小时) + AOF日志 | 重启后自动恢复；关键数据同时写入PostgreSQL |
| **服务高可用** | 每个核心服务 ≥ 2个Pod副本 | AI对话服务 3副本，确保LLM请求不排队 |
| **故障转移** | K8s自动重启 + 健康检查探针 | liveness + readiness probe，30秒检测间隔 |
| **灾备恢复** | RTO ≤ 30分钟，RPO ≤ 5分钟 | 恢复时间目标 / 可容忍数据丢失时间 |
| **LLM故障降级** | GPT-4o → GLM-4 → DeepSeek → 预设话术 | 自动Fallback，用户无感知；降级后发告警 |

---

## 7.5 可扩展性要求 (Scalability)

| 维度 | 当前设计(MVP) | 扩展方向(V2+) |
|------|-------------|-------------|
| **用户规模** | 10,000 种子用户 | 通过K8s HPA水平扩容，数据库读写分离+分库分表支撑至100万+ |
| **AI好友数量** | 3个预设人设 | AI_PERSONAS表支持动态新增；后续开放用户自定义人设（付费功能） |
| **消息存储** | 单表 + 索引 | Messages表按月分区；超大规模时迁移至TiDB或分库 |
| **LLM模型** | 对话路由支持多模型 | 新增模型只需配置，无需修改业务代码；支持本地部署开源模型降本 |
| **多语言** | 仅支持中文 | 国际化i18n框架预留；AI Prompt支持多语言切换 |
| **多端支持** | iOS + Android (Flutter) | Flutter Web→H5版本；后续可考虑桌面端（macOS/Windows） |

---

# 8. 项目规划与里程碑 (Project Planning & Milestones)

---

## 8.1 团队配置 (Team Structure)

| 角色 | 人数 | 职责 |
|------|------|------|
| **产品经理** | 1人 | 需求管理、优先级排序、验收标准制定、数据指标跟踪 |
| **UI设计师** | 1人 | 高保真视觉设计、切图标注、交互动效设计 |
| **Flutter开发** | 2人 | 客户端开发（1人主聊天模块，1人主用户/发现模块） |
| **Go后端开发** | 1人 | 业务服务层（用户/会话/好友/额度/推送） |
| **Python AI开发** | 1人 | AI对话服务（LLM对接/Prompt工程/上下文管理/内容安全） |
| **测试工程师** | 1人 | 功能测试、兼容性测试、性能测试、安全测试 |
| **合计** | **7人** | |

---

## 8.2 项目总排期 — 甘特图 (Gantt Chart)

> 总工期：**12周**（2026年3月2日 — 2026年5月22日）

```mermaid
gantt
    title AI陪聊伴侣App MVP 项目排期
    dateFormat  YYYY-MM-DD
    axisFormat  %m/%d

    section 📋 需求与设计
    PRD需求评审与确认              :done, req1, 2026-03-02, 3d
    UI视觉设计(核心页面)           :des1, 2026-03-05, 8d
    UI视觉设计(次要页面+标注)      :des2, after des1, 5d
    设计评审与修改                  :des3, after des2, 2d

    section ⚙️ 后端开发
    基础架构搭建(项目骨架/CI/CD)   :be1, 2026-03-05, 5d
    用户服务(登录注册/鉴权)        :be2, after be1, 5d
    会话与消息服务                  :be3, after be2, 7d
    AI对话服务(LLM对接/Prompt)     :be4, 2026-03-10, 10d
    好友与发现模块                  :be5, after be3, 4d
    额度/统计/推送服务              :be6, after be5, 5d
    内容安全与过滤                  :be7, after be4, 4d
    WebSocket实时通信               :be8, after be3, 5d
    后端联调与自测                  :be9, after be8, 5d

    section 📱 客户端开发
    Flutter项目搭建与基础组件       :fe1, 2026-03-10, 5d
    登录注册模块                    :fe2, after fe1, 5d
    消息列表页                      :fe3, after fe2, 4d
    聊天会话页(核心)               :fe4, after fe3, 8d
    AI流式回复与打字动画            :fe5, after fe4, 4d
    话题引导与快捷回复              :fe6, after fe5, 3d
    发现页与好友广场                :fe7, after fe3, 5d
    我的页面与设置                  :fe8, after fe7, 4d
    深色模式适配                    :fe9, after fe8, 3d
    离线缓存与弱网处理              :fe10, after fe6, 3d

    section 🔗 联调测试
    前后端接口联调                  :qa1, 2026-04-20, 7d
    功能测试(全流程)               :qa2, after qa1, 7d
    兼容性测试(多机型)             :qa3, after qa1, 5d
    性能测试与优化                  :qa4, after qa2, 4d
    安全测试(渗透/抓包)            :qa5, after qa2, 3d
    Bug修复与回归                  :qa6, after qa4, 5d

    section 🚀 上线发布
    内测版分发(种子用户)            :rel1, 2026-05-11, 5d
    内测反馈收集与修复              :rel2, after rel1, 4d
    App Store / 应用商店提审        :rel3, after rel2, 3d
    正式上线 v1.0                   :milestone, rel4, 2026-05-22, 1d
```

---

## 8.3 分阶段里程碑与交付物 (Milestones & Deliverables)

### 阶段一：需求与设计（第1-3周）

| 里程碑 | 日期 | 交付物 | 验收标准 |
|--------|------|--------|---------|
| **M1: 需求冻结** | 2026-03-04 | ① PRD终稿（含功能列表/流程图/交互说明）<br>② 技术方案评审通过文档 | 产品/技术/设计三方签字确认；需求变更需走变更审批流程 |
| **M2: 设计完成** | 2026-03-19 | ① Figma高保真UI设计稿（全部页面 + 深色模式）<br>② 设计标注文件（Zeplin/Figma Inspect）<br>③ 切图资源包（@1x/@2x/@3x + SVG图标）<br>④ 交互动效说明文档 | 设计还原度对标微信视觉体验；所有状态（正常/空/错误/加载）均有设计稿覆盖 |

### 阶段二：核心开发（第2-8周）

| 里程碑 | 日期 | 交付物 | 验收标准 |
|--------|------|--------|---------|
| **M3: 基础架构就绪** | 2026-03-14 | ① 后端项目骨架（Go + Python微服务）<br>② CI/CD流水线（GitHub Actions → Docker → ACK）<br>③ 开发/测试环境部署完成<br>④ Flutter项目骨架 + 路由/状态管理/网络层封装 | 代码可编译运行；CI流水线可自动构建Docker镜像；Flutter可运行空壳App |
| **M4: 登录注册闭环** | 2026-03-24 | ① 手机号验证码登录 全链路（前+后）<br>② 微信登录 全链路<br>③ 游客进入流程<br>④ JWT鉴权中间件 | 前端可完成 游客→注册→登录→进入首页 全流程；Token刷新机制正常 |
| **M5: 核心聊天闭环** | 2026-04-10 | ① 消息列表页（含未读角标/置顶/左滑）<br>② 聊天页文字消息收发<br>③ AI流式回复 + 打字中动画<br>④ 话题引导 + 快捷回复<br>⑤ 对话额度管理<br>⑥ 内容安全过滤 | 用户可与AI好友完成 ≥15轮 连贯对话；流式输出体验流畅；额度预警和耗尽机制正常 |
| **M6: 功能完整** | 2026-04-18 | ① 发现页 + AI好友广场 + 好友详情<br>② 好友添加/解锁流程<br>③ 我的页面 + 个人资料编辑<br>④ 使用统计 + 能量值<br>⑤ 推送通知（主动关怀消息）<br>⑥ 深色模式<br>⑦ 图片消息发送 | 全部P0+P1功能可正常使用；各模块间跳转流畅无异常 |

### 阶段三：联调测试（第9-11周）

| 里程碑 | 日期 | 交付物 | 验收标准 |
|--------|------|--------|---------|
| **M7: 联调完成** | 2026-04-25 | ① 前后端全接口联调通过记录<br>② 接口自动化测试脚本（Postman Collection / pytest） | 28个API接口 + WebSocket通信 全部联调通过；无阻塞性Bug |
| **M8: 测试通过** | 2026-05-09 | ① 功能测试报告（覆盖全部用例）<br>② 兼容性测试报告（≥10款主流机型）<br>③ 性能测试报告（冷启动/帧率/API延迟）<br>④ 安全测试报告（渗透测试结果）<br>⑤ Bug列表及修复记录 | P0/P1 Bug全部修复；P2 Bug修复率 ≥ 90%；性能指标达标；无安全高危漏洞 |

### 阶段四：上线发布（第11-12周）

| 里程碑 | 日期 | 交付物 | 验收标准 |
|--------|------|--------|---------|
| **M9: 内测发布** | 2026-05-11 | ① 蒲公英/fir.im 内测版安装包（iOS + Android）<br>② 内测用户招募说明<br>③ 反馈收集表单 | 邀请50-100名种子用户参与内测；收集核心体验反馈 |
| **M10: 正式上线 🚀** | 2026-05-22 | ① App Store / 各Android应用商店上架版本<br>② 线上监控面板（Grafana Dashboard）就绪<br>③ 运营数据埋点验证通过<br>④ 应急预案文档（含Hotfix流程/回滚方案/LLM降级开关）<br>⑤ 用户协议与隐私政策上线版 | 通过App Store审核；各监控告警正常触发；DAU/留存/对话轮次等指标可追踪 |

---

## 8.4 测试计划摘要 (Test Plan Summary)

### 8.4.1 测试范围与用例分布

| 测试类型 | 覆盖范围 | 预估用例数 | 说明 |
|---------|---------|-----------|------|
| **功能测试** | 全部P0+P1功能点 | ~200条 | 按功能模块逐项验证（登录/聊天/发现/我的） |
| **边界测试** | 输入边界/状态转换 | ~60条 | 500字上限/空输入/特殊字符/emoji/超长昵称等 |
| **兼容性测试** | ≥10款主流机型 | ~50条 | iOS(3款) + Android(7款)，含不同分辨率和系统版本 |
| **弱网测试** | 3G/断网/切换网络 | ~20条 | 消息发送排队/重连/缓存展示 |
| **性能测试** | 启动/帧率/内存/API | ~30条 | 使用Flutter DevTools + Prometheus验证指标 |
| **安全测试** | 接口/传输/存储 | ~30条 | 抓包验证HTTPS/JWT伪造/SQL注入/频率限制 |
| **回归测试** | Bug修复后验证 | 动态增长 | 每轮修复后执行回归 |
| **合计** | | **~390条** | |

### 8.4.2 重点测试机型清单

| 平台 | 机型 | 系统版本 | 重点验证 |
|------|------|---------|---------|
| iOS | iPhone SE 3 | iOS 16 | 小屏适配 |
| iOS | iPhone 14 | iOS 17 | 基准机型 |
| iOS | iPhone 15 Pro Max | iOS 17 | 大屏 + 灵动岛 |
| Android | Pixel 7 | Android 14 | 原生系统基准 |
| Android | 小米 14 | MIUI 15 | 国产主流 + 推送通道 |
| Android | 华为 Mate 60 | HarmonyOS 4 | 华为生态适配 |
| Android | OPPO Find X7 | ColorOS 14 | OPPO推送通道 |
| Android | vivo X100 | OriginOS 4 | vivo推送通道 |
| Android | Samsung S24 | One UI 6 | 海外机型 |
| Android | Redmi Note 12 | MIUI 14 | 中低端机型性能验证 |

---

## 8.5 风险与应急预案 (Risk Contingency)

| 风险 | 概率 | 影响 | 应对措施 | 负责人 |
|------|------|------|---------|--------|
| UI设计延期（深色模式/多状态） | 中 | 客户端开发阻塞 | 深色模式降为P2，上线后迭代补齐；优先完成核心5页面设计 | 设计师 |
| LLM Prompt调优耗时超预期 | 高 | AI回复质量不达标 | 第3周开始并行调优；预备3套不同策略的Prompt模板A/B测试 | AI开发 |
| App Store审核被拒 | 中 | 上线延期3-7天 | 提前研究审核指南（隐私/AI声明）；准备申诉材料；预留5天缓冲 | 产品经理 |
| 种子用户内测反馈重大体验问题 | 中 | 需紧急修复 | 预留4天内测修复窗口；建立快速响应群组（反馈→定位→修复→验证 ≤24h） | 全团队 |
| 关键人员离场/请假 | 低 | 对应模块进度停滞 | 核心模块（聊天）两人交叉code review，确保知识不单点；文档化所有技术方案 | 技术负责人 |
| LLM API成本超预算 | 中 | 运营成本压力 | Token用量每日监控；超预算自动切换低成本模型；每日对话额度可动态下调 | 后端开发 |

---

## 8.6 上线后运营计划 (Post-Launch Plan)

### 8.6.1 第一阶段：冷启动期 (上线后1-4周)

| 事项 | 说明 |
|------|------|
| **种子用户获取** | 目标首批10,000用户；渠道：小红书/豆瓣/即刻等垂直社区投放"社恐避风港"主题内容 |
| **数据监控** | 每日跟踪：DAU、次日留存、7日留存、平均对话轮次、额度消耗率、LLM成本/用户 |
| **快速迭代** | 每周一次小版本发布（Hotfix）；根据用户反馈优先修复Top 3体验问题 |
| **AI调优** | 基于真实对话数据持续优化Prompt；关注"冷场率"指标（用户未回复超过60秒的比例） |

### 8.6.2 核心验证指标 (Success Criteria)

| 指标 | 目标值 | 验证时间窗口 | 说明 |
|------|--------|-------------|------|
| **平均对话轮次** | ≥ 15轮/次 | 上线后2周 | 证明AI能有效引导对话，用户愿意聊下去 |
| **次日留存率** | ≥ 35% | 上线后2周 | 社交类App的及格线 |
| **7日留存率** | ≥ 15% | 上线后4周 | 验证产品的中期粘性 |
| **日均使用时长** | ≥ 8分钟 | 上线后2周 | 证明用户获得了足够的"陪伴感" |
| **崩溃率** | ≤ 0.5% | 持续监控 | 技术质量底线 |

---

> **附注：** 以上排期基于7人团队全职投入的理想估算。如遇国家法定假日、需求变更、技术攻坚等情况，项目经理需及时调整里程碑节点并同步至全团队。建议使用飞书/Notion进行每日站会和周进度同步。
