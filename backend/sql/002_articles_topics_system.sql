-- =====================================================
-- Migration 002: 文章、话题、关注、系统通知
-- =====================================================

-- =====================================================
-- 表: articles — 文章表
-- =====================================================
CREATE TABLE IF NOT EXISTS articles (
    id              BIGINT PRIMARY KEY,
    user_id         BIGINT NOT NULL DEFAULT 0,
    title           VARCHAR(200) NOT NULL,
    content         TEXT NOT NULL DEFAULT '',
    cover_emoji     VARCHAR(10) DEFAULT '📝',
    category        VARCHAR(50) DEFAULT '',
    likes_count     INT NOT NULL DEFAULT 0,
    status          SMALLINT NOT NULL DEFAULT 0,          -- 0=正常, 1=已删除
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_articles_user ON articles(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_hot ON articles(status, likes_count DESC, created_at DESC);

-- =====================================================
-- 表: article_likes — 文章点赞
-- =====================================================
CREATE TABLE IF NOT EXISTS article_likes (
    id              BIGINT PRIMARY KEY,
    article_id      BIGINT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    user_id         BIGINT NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_article_user_like UNIQUE (article_id, user_id)
);

-- =====================================================
-- 表: user_follows — 用户关注关系
-- =====================================================
CREATE TABLE IF NOT EXISTS user_follows (
    id              BIGINT PRIMARY KEY,
    follower_id     BIGINT NOT NULL,
    followed_id     BIGINT NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_follow_pair UNIQUE (follower_id, followed_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_followed ON user_follows(followed_id);

-- =====================================================
-- 表: user_topics — 用户发布话题
-- =====================================================
CREATE TABLE IF NOT EXISTS user_topics (
    id              BIGINT PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    title           VARCHAR(200) NOT NULL,
    content         TEXT DEFAULT '',
    category        VARCHAR(50) DEFAULT '',
    likes_count     INT NOT NULL DEFAULT 0,
    status          SMALLINT NOT NULL DEFAULT 0,          -- 0=正常, 1=已删除
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_topics_status ON user_topics(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_topics_category ON user_topics(category, created_at DESC);

-- =====================================================
-- 表: system_notifications — 系统通知
-- =====================================================
CREATE TABLE IF NOT EXISTS system_notifications (
    id                  BIGINT PRIMARY KEY,
    user_id             BIGINT,                           -- NULL=全局通知
    title               VARCHAR(200) NOT NULL,
    content             TEXT NOT NULL,
    notification_type   VARCHAR(50) NOT NULL DEFAULT 'system',
    is_read             BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sys_notif_user ON system_notifications(user_id, is_read, created_at DESC);

-- =====================================================
-- 种子数据：默认文章
-- =====================================================
INSERT INTO articles (id, user_id, title, content, cover_emoji, category, likes_count, created_at, updated_at) VALUES
(1001, 0, 'AI时代，我们如何重新定义社交？',
 E'## AI与社交的碰撞\n\n随着人工智能技术的快速发展，社交方式正在发生深刻变革。传统的社交应用主要依赖人与人之间的连接，而AI陪聊伙伴的出现，为我们打开了全新的社交维度。\n\n### 为什么需要AI社交？\n\n在快节奏的现代生活中，很多人面临着社交焦虑、孤独感等问题。AI陪聊伙伴可以：\n\n- **随时陪伴**：不受时间和地点限制\n- **无压力社交**：没有被评判的顾虑\n- **个性化互动**：根据你的喜好调整交流方式\n\n### 未来展望\n\nAI社交不是要替代人与人之间的关系，而是作为一种补充，帮助人们更好地理解自己、表达自己。',
 '🤖', 'AI观察', 328, NOW() - INTERVAL '2 hours', NOW()),

(1002, 0, '为什么你需要一个AI聊天伴侣',
 E'## 现代人的孤独困境\n\n调查显示，超过60%的年轻人感到孤独，但又对社交有心理负担。AI聊天伴侣可以成为你的"社交热身"伙伴。\n\n### AI伴侣的优势\n\n1. **零压力聊天**：想说什么就说什么\n2. **情绪支持**：当你需要倾诉时，它不会厌烦\n3. **知识丰富**：可以和你讨论任何话题\n4. **持续成长**：越聊越懂你\n\n### 如何开始？\n\n在AI陪聊伴侣中，你可以选择不同性格的AI好友。比如活泼开朗的"小太阳"，温柔善解人意的"晚风"，或者幽默风趣的"老K"。',
 '💬', '科技生活', 156, NOW() - INTERVAL '3 hours', NOW()),

(1003, 0, '深度解析：大语言模型如何理解情感',
 E'## 情感理解的技术基础\n\n大语言模型（LLM）通过海量文本训练，学会了理解人类语言中的情感线索。\n\n### 情感识别的关键技术\n\n- **上下文理解**：不只看单个词，而是理解整句话的含义\n- **语气分析**：识别文字中的情绪色彩\n- **多轮对话记忆**：记住之前的对话内容，保持情感连贯性\n\n### 局限性\n\n当然，AI目前还无法真正"感受"情感，它更像是一面精准的镜子，反映并回应你的情绪。但这种智能的回应，已经足够成为一种有价值的陪伴。',
 '🧠', '技术深度', 892, NOW() - INTERVAL '5 hours', NOW()),

(1004, 0, '2026年社交App趋势报告',
 E'## 行业趋势\n\n2026年，AI社交应用迎来了爆发式增长。以下是几个关键趋势：\n\n### 1. AI原生社交\n\n不同于传统社交App加入AI功能，新一代应用从设计之初就以AI交互为核心。\n\n### 2. 个性化极致体验\n\n每个用户拥有独特的AI伙伴，它们会随着使用不断进化，越来越懂你。\n\n### 3. 多模态交互\n\n除了文字聊天，语音、图片甚至虚拟形象互动也在快速发展。\n\n### 4. 隐私优先\n\n用户对数据安全的关注度空前提高，加密存储和本地计算成为标配。',
 '📊', '行业报告', 467, NOW() - INTERVAL '6 hours', NOW()),

(1005, 0, '如何用AI提高你的社交能力',
 E'## AI是最好的社交教练\n\nAI不仅是聊天伙伴，还可以帮你提升真实的社交能力。\n\n### 练习技巧\n\n1. **模拟对话**：在AI环境中练习各种社交场景\n2. **情商训练**：学习如何更好地表达关心\n3. **话题积累**：和AI聊天的过程中自然丰富知识面\n4. **自信培养**：无压力的聊天环境让你更放松\n\n### 从AI到真实社交\n\n把与AI交流中学到的沟通技巧，逐步应用到与真人的交往中。AI是练习的安全空间，真实社交才是最终目标。',
 '🌟', '心理成长', 213, NOW() - INTERVAL '8 hours', NOW()),

(1006, 0, '聊天机器人的前世今生',
 E'## 从ELIZA到GPT\n\n聊天机器人的历史可以追溯到1966年的ELIZA，那是一个简单的模式匹配程序。\n\n### 重要里程碑\n\n- **1966年 ELIZA**：最早的聊天程序\n- **1995年 ALICE**：人工智能标记语言（AIML）\n- **2011年 Siri**：语音助手时代\n- **2022年 ChatGPT**：大语言模型革命\n- **2025年+ AI伴侣**：个性化情感交互\n\n### 未来方向\n\n下一代AI聊天伙伴将更加人性化、更懂你，成为真正的"数字朋友"。',
 '📚', 'AI历史', 578, NOW() - INTERVAL '12 hours', NOW());

-- 全局欢迎通知（给所有用户）
INSERT INTO system_notifications (id, user_id, title, content, notification_type, created_at) VALUES
(2001, NULL, '欢迎使用AI陪聊伴侣', '欢迎来到AI陪聊伴侣！💫 点击下方通讯录，添加你的第一位AI好友开始聊天吧~ 有任何问题或建议，随时反馈给我们！', 'welcome', NOW()),
(2002, NULL, '新功能上线：看一看', '看一看功能全新上线！📰 你可以浏览精彩文章、发表你的观点、关注感兴趣的作者。快去发现页体验吧！', 'feature', NOW() - INTERVAL '1 day');
