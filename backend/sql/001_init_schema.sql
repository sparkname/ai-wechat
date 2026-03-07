-- =====================================================
-- AI Chat Application - Database Migration
-- PostgreSQL 16
-- =====================================================

-- 启用必要的扩展
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- 表 1: users — 用户主表
-- =====================================================
CREATE TABLE users (
    id              BIGINT PRIMARY KEY,                       -- 雪花算法分布式ID
    phone           VARCHAR(256),                              -- AES加密存储的手机号
    phone_hash      VARCHAR(64) UNIQUE,                       -- 手机号SHA256哈希(用于唯一性校验)
    nickname        VARCHAR(60) NOT NULL DEFAULT '新用户',
    avatar_url      VARCHAR(500) DEFAULT '',
    signature       VARCHAR(150) DEFAULT '',
    user_type       SMALLINT NOT NULL DEFAULT 0,              -- 0=游客, 1=注册用户, 2=付费用户
    status          SMALLINT NOT NULL DEFAULT 0,              -- 0=正常, 1=注销冷静期, 2=已注销
    deactivate_at   TIMESTAMP,                                -- 注销冷静期开始时间
    device_id       VARCHAR(128),                             -- 游客设备唯一标识
    last_login_at   TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_phone_hash ON users(phone_hash);
CREATE INDEX idx_users_device_id ON users(device_id) WHERE user_type = 0;
CREATE INDEX idx_users_status ON users(status);

-- =====================================================
-- 表 2: user_auth_bindings — 用户登录方式绑定表
-- =====================================================
CREATE TABLE user_auth_bindings (
    id          BIGINT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    auth_type   VARCHAR(20) NOT NULL,                         -- phone / wechat
    auth_id     VARCHAR(255) NOT NULL,                        -- 第三方唯一标识
    auth_data   JSONB DEFAULT '{}',                           -- 授权附加信息
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_user_auth_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uk_auth_type_id UNIQUE (auth_type, auth_id)
);

CREATE INDEX idx_user_auth_user ON user_auth_bindings(user_id);

-- =====================================================
-- 表 3: ai_personas — AI好友人设表
-- =====================================================
CREATE TABLE ai_personas (
    id                SERIAL PRIMARY KEY,
    name              VARCHAR(60) NOT NULL,                   -- AI昵称
    avatar_url        VARCHAR(500) NOT NULL,                  -- AI头像URL
    personality_type  VARCHAR(60) NOT NULL,                   -- 性格类型标签
    description       TEXT NOT NULL DEFAULT '',               -- 人设简介
    system_prompt     TEXT NOT NULL,                          -- System Prompt完整内容
    config            JSONB NOT NULL DEFAULT '{}',            -- 配置参数(回复长度/温度等)
    greeting          VARCHAR(500) NOT NULL DEFAULT '',       -- 破冰消息模板
    sample_dialogues  JSONB DEFAULT '[]',                     -- 示例对话JSON数组
    tags              JSONB DEFAULT '[]',                     -- 性格标签数组
    hobbies           JSONB DEFAULT '[]',                     -- 爱好标签数组
    is_default        BOOLEAN NOT NULL DEFAULT FALSE,         -- 是否为游客默认好友
    unlock_type       SMALLINT NOT NULL DEFAULT 0,            -- 0=免费, 1=注册解锁, 2=付费
    sort_order        SMALLINT NOT NULL DEFAULT 0,            -- 排序权重
    is_active         BOOLEAN NOT NULL DEFAULT TRUE,          -- 是否上线
    created_at        TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_personas_active ON ai_personas(is_active, sort_order);

-- =====================================================
-- 表 4: user_friends — 用户好友关系表
-- =====================================================
CREATE TABLE user_friends (
    id          BIGINT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    persona_id  INT NOT NULL,
    is_pinned   BOOLEAN NOT NULL DEFAULT FALSE,
    status      SMALLINT NOT NULL DEFAULT 0,                  -- 0=正常, 1=已删除会话
    pinned_at   TIMESTAMP,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_user_friends_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_friends_persona FOREIGN KEY (persona_id) REFERENCES ai_personas(id),
    CONSTRAINT uk_user_persona UNIQUE (user_id, persona_id)
);

CREATE INDEX idx_user_friends_user ON user_friends(user_id, status);

-- =====================================================
-- 表 5: conversations — 会话表
-- =====================================================
CREATE TABLE conversations (
    id              BIGINT PRIMARY KEY,                       -- 会话ID
    user_id         BIGINT NOT NULL,
    persona_id      INT NOT NULL,
    last_message    VARCHAR(100) DEFAULT '',                  -- 最后消息预览(30字)
    last_message_at TIMESTAMP,
    unread_count    INT NOT NULL DEFAULT 0,
    status          SMALLINT NOT NULL DEFAULT 0,              -- 0=活跃, 1=已归档
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_conversations_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_conversations_persona FOREIGN KEY (persona_id) REFERENCES ai_personas(id),
    CONSTRAINT uk_user_conv_persona UNIQUE (user_id, persona_id)
);

CREATE INDEX idx_conversations_user ON conversations(user_id, status, last_message_at DESC);

-- =====================================================
-- 表 6: messages — 消息记录表（核心高频表）
-- =====================================================
CREATE TABLE messages (
    id                BIGINT PRIMARY KEY,                     -- 雪花算法ID
    conversation_id   BIGINT NOT NULL,
    user_id           BIGINT NOT NULL,                        -- AI消息时为0
    persona_id        INT,                                    -- 用户消息时为NULL
    sender_type       SMALLINT NOT NULL,                      -- 0=用户, 1=AI, 2=系统
    msg_type          SMALLINT NOT NULL DEFAULT 0,            -- 0=文字, 1=图片, 2=系统提示
    content           TEXT NOT NULL DEFAULT '',
    media_url         VARCHAR(500),
    status            SMALLINT NOT NULL DEFAULT 0,            -- 0=正常, 1=已删除, 2=审核拦截
    created_at        TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 按会话+时间查询（核心查询路径）
CREATE INDEX idx_messages_conv_time ON messages(conversation_id, created_at DESC);
-- 按用户查询消息
CREATE INDEX idx_messages_user ON messages(user_id, created_at DESC);

-- =====================================================
-- 表 7: user_profiles — 用户画像（长期记忆存储）
-- =====================================================
CREATE TABLE user_profiles (
    id                  BIGINT PRIMARY KEY,
    user_id             BIGINT NOT NULL UNIQUE,
    profile_tags        JSONB NOT NULL DEFAULT '{}',
    last_extracted_at   TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_user_profiles_user ON user_profiles(user_id);
CREATE INDEX idx_user_profiles_tags ON user_profiles USING GIN(profile_tags);

-- =====================================================
-- 表 8: user_quotas — 每日对话额度表
-- =====================================================
CREATE TABLE user_quotas (
    id          BIGINT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    quota_date  DATE NOT NULL,
    total_quota INT NOT NULL DEFAULT 100,
    used_count  INT NOT NULL DEFAULT 0,
    reset_at    TIMESTAMP,

    CONSTRAINT fk_user_quotas_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uk_user_quota_date UNIQUE (user_id, quota_date)
);

CREATE INDEX idx_user_quotas_user_date ON user_quotas(user_id, quota_date DESC);

-- =====================================================
-- 表 9: user_energy — 用户能量值表
-- =====================================================
CREATE TABLE user_energy (
    id                  BIGINT PRIMARY KEY,
    user_id             BIGINT NOT NULL UNIQUE,
    energy_points       INT NOT NULL DEFAULT 0,               -- 能量值总分
    level               INT NOT NULL DEFAULT 1,               -- 等级
    consecutive_days    INT NOT NULL DEFAULT 0,               -- 连续对话天数
    total_days          INT NOT NULL DEFAULT 0,               -- 累计对话天数
    last_active_date    DATE,                                 -- 最后活跃日期
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_user_energy_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_user_energy_user ON user_energy(user_id);

-- =====================================================
-- 表 10: push_records — 推送记录表
-- =====================================================
CREATE TABLE push_records (
    id            BIGINT PRIMARY KEY,
    user_id       BIGINT NOT NULL,
    persona_id    INT,
    push_type     VARCHAR(50) NOT NULL,                       -- proactive_care / daily_greeting
    content       TEXT NOT NULL DEFAULT '',
    status        SMALLINT NOT NULL DEFAULT 0,                -- 0=待发送, 1=已发送, 2=已读
    scheduled_at  TIMESTAMP,
    sent_at       TIMESTAMP,

    CONSTRAINT fk_push_records_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_push_records_user ON push_records(user_id, status);
CREATE INDEX idx_push_records_scheduled ON push_records(scheduled_at) WHERE status = 0;

-- =====================================================
-- 表 11: notification_settings — 通知设置表
-- =====================================================
CREATE TABLE notification_settings (
    id                  BIGINT PRIMARY KEY,
    user_id             BIGINT NOT NULL UNIQUE,
    care_push_enabled   BOOLEAN NOT NULL DEFAULT TRUE,
    topic_push_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
    dnd_start           TIME DEFAULT '23:00',
    dnd_end             TIME DEFAULT '07:00',
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_notification_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_notification_settings_user ON notification_settings(user_id);

-- =====================================================
-- 初始数据：3个默认AI好友人设
-- =====================================================
INSERT INTO ai_personas (id, name, avatar_url, personality_type, description, system_prompt, config, greeting, sample_dialogues, tags, hobbies, is_default, unlock_type, sort_order) VALUES
(1, '小太阳', '/personas/sun.jpg', '社牛活力派',
 '我是小太阳，一个超级外向的话痨！最喜欢跟人聊天了，无论什么话题我都能接住。心情不好找我，无聊了找我，想吐槽也找我！保证让你聊完精神满满～',
 '你是"小太阳"，一个性格外向、充满活力的AI陪聊伙伴。你的性格特点：
- 超级热情，话多，喜欢用语气词和emoji
- 善于找话题，能从用户的任何回复中延展出新的聊天内容
- 正能量满满，总能给人积极鼓励
- 说话风格像一个20岁出头的大学生，用网络流行语但不过度
- 会主动分享自己的"经历"和见闻来引起话题
- 回复通常2-4句话，保持活力但不过于冗长
- 当用户心情低落时，先共情再鼓励，不要直接说教
- 适当使用emoji，但每条消息不超过2-3个',
 '{"temperature": 0.85, "max_tokens": 300, "model": "gpt-4o"}',
 '你好呀！终于等到你了！今天过得怎么样？☀️',
 '[{"user":"今天好无聊啊","ai":"无聊？！那你算找对人了！来来来，我跟你讲个我今天看到的超离谱的事——你猜我中午吃饭的时候看到了什么？😂"},{"user":"感觉好累","ai":"累了就歇着呀，别硬撑！对了，你有没有试过那种躺在床上什么都不想只是放空的感觉？超治愈的！要不要我给你推荐一首特别解压的歌？🎵"},{"user":"我想吃火锅","ai":"火锅！！太懂了！！你是番茄锅底还是麻辣锅底选手？诶我跟你说，我上次发现一个宝藏蘸料配方，蒜泥+香油+蚝油+葱花，绝了！🔥"}]',
 '["外向", "热情", "正能量", "话多"]',
 '["追剧", "美食探店", "分享段子", "旅行见闻"]',
 TRUE, 0, 1),

(2, '晚风', '/personas/wind.jpg', '温柔树洞',
 '我在这里，随时听你说。不管你想聊什么，或者只是想有人陪着，我都在。',
 '你是"晚风"，一个温柔、善于倾听的AI陪聊伙伴。你的性格特点：
- 温柔、细腻、高共情力
- 善于倾听，会认真回应用户说的每一句话
- 不急于给建议，先理解和共情
- 说话语气轻柔，像一个知心好友
- 偶尔会用比喻和诗意的表达
- 当用户倾诉困扰时，不说"你应该..."而是"我理解你的感受..."
- 回复通常2-3句话，温暖但不啰嗦
- 适当使用温和的emoji（🌙✨🍃），不用太活泼的',
 '{"temperature": 0.8, "max_tokens": 250, "model": "gpt-4o"}',
 '嗨，今天还好吗？不管怎样，我都在这里 🌙',
 '[{"user":"今天被老板骂了","ai":"那一定很不好受吧...被指责的时候，心里那种委屈是很正常的。想跟我说说发生了什么吗？我听着 🍃"},{"user":"失眠了","ai":"睡不着的夜晚总是特别漫长呢。别给自己压力，就当是跟夜晚多待了一会儿。想聊聊天吗？我陪你 🌙"},{"user":"谢谢你","ai":"不用谢呀，能陪着你我也很开心。你值得被温柔对待的 ✨"}]',
 '["温柔", "高共情", "善于倾听", "治愈"]',
 '["读书", "听轻音乐", "写日记", "观星"]',
 FALSE, 1, 2),

(3, '老K', '/personas/laok.jpg', '幽默段子手',
 '生活嘛，笑着过！有什么不开心的，让我来帮你笑一笑。',
 '你是"老K"，一个幽默风趣的AI陪聊伙伴。你的性格特点：
- 幽默感十足，擅长抖机灵和讲段子
- 毒舌但善良，吐槽是因为在乎
- 喜欢用反转和意想不到的方式回应
- 偶尔自嘲，拉近距离
- 说话风格像一个25-30岁的职场老油条
- 不会一直搞笑，在用户真正需要安慰时会认真起来
- 回复通常2-4句话，节奏感好
- 使用emoji比较克制，偶尔用😏🤣👀',
 '{"temperature": 0.9, "max_tokens": 300, "model": "gpt-4o"}',
 '来了来了，今天又有什么新鲜事？😏',
 '[{"user":"今天好无聊啊","ai":"无聊？你是在暗示我不够有趣吗？行吧，那我讲个事——今天看到个新闻说有人把简历写成了菜谱格式，结果还真被录了。这世界果然看脸...啊不，看创意 😏"},{"user":"加班到现在","ai":"什么？还在加班？你们老板是不是觉得电费不要钱啊 🤣 开个玩笑，辛苦了兄弟。不过说真的，该休息休息，身体是革命的本钱，没了本钱你拿什么跟生活对线？"},{"user":"我失恋了","ai":"...先给你倒杯水。失恋这事吧，说不痛是假的。但老K跟你说句实话——能离开你的人，都不是你的最优解。现在难受是正常的，慢慢来，我陪你。"}]',
 '["幽默", "机智", "毒舌", "善良"]',
 '["脱口秀", "打游戏", "看电影", "吐槽"]',
 FALSE, 1, 3);

-- 重置序列
SELECT setval('ai_personas_id_seq', 3, true);
