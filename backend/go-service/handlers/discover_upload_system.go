package handlers

import (
	"fmt"
	"time"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/middleware"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
)

type DiscoverHandler struct {
	cfg *config.Config
}

func NewDiscoverHandler(cfg *config.Config) *DiscoverHandler {
	return &DiscoverHandler{cfg: cfg}
}

// GetDailyTopics 获取每日推荐话题
// GET /discover/daily-topics
func (h *DiscoverHandler) GetDailyTopics(c *gin.Context) {
	today := time.Now().Format("2006-01-02")

	// 从AI人设中获取推荐角色
	rows, err := database.DB.Query(`
		SELECT id, name, personality_type FROM ai_personas
		WHERE is_active = true ORDER BY sort_order LIMIT 3`,
	)
	if err != nil {
		utils.ErrServer(c, "获取话题失败")
		return
	}
	defer rows.Close()

	type TopicItem struct {
		TopicID            string `json:"topic_id"`
		Title              string `json:"title"`
		CoverURL           string `json:"cover_url"`
		Category           string `json:"category"`
		RecommendedPersona int    `json:"recommended_persona_id"`
	}

	// 预设话题池（后续可从数据库或AI生成）
	topicTemplates := []struct {
		Title    string
		Category string
		Cover    string
	}{
		{"如果有超能力，你想要什么？", "趣味问答", "/topics/superpower.jpg"},
		{"推荐一部最近看的好剧", "生活日常", "/topics/drama.jpg"},
		{"今天发生了什么离谱的事？", "轻松吐槽", "/topics/funny.jpg"},
		{"最近在听什么歌？", "音乐分享", "/topics/music.jpg"},
		{"你最喜欢的旅行目的地是哪里？", "旅行见闻", "/topics/travel.jpg"},
		{"推荐一家你觉得超好吃的餐厅", "美食探店", "/topics/food.jpg"},
	}

	topics := make([]TopicItem, 0)
	personaIDs := make([]int, 0)
	for rows.Next() {
		var id int
		var name, ptype string
		rows.Scan(&id, &name, &ptype)
		personaIDs = append(personaIDs, id)
	}

	// 如果没有可用的AI角色，返回空话题列表
	if len(personaIDs) == 0 {
		utils.Success(c, gin.H{
			"date":   today,
			"topics": topics,
		})
		return
	}

	// 基于日期选择不同话题（简单的日期hash）
	dayIndex := time.Now().YearDay() % len(topicTemplates)
	for i := 0; i < 3 && i < len(topicTemplates); i++ {
		idx := (dayIndex + i) % len(topicTemplates)
		tpl := topicTemplates[idx]

		personaIdx := i % len(personaIDs)

		topics = append(topics, TopicItem{
			TopicID:            fmt.Sprintf("tp_%s_%03d", today, i+1),
			Title:              tpl.Title,
			CoverURL:          fmt.Sprintf("%s%s", h.cfg.OSS.CDNDomain, tpl.Cover),
			Category:           tpl.Category,
			RecommendedPersona: personaIDs[personaIdx],
		})
	}

	utils.Success(c, gin.H{
		"date":   today,
		"topics": topics,
	})
}

// --- Upload Handler ---

type UploadHandler struct {
	cfg *config.Config
}

func NewUploadHandler(cfg *config.Config) *UploadHandler {
	return &UploadHandler{cfg: cfg}
}

// GetUploadCredential 获取图片上传凭证
// POST /upload/image
func (h *UploadHandler) GetUploadCredential(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req struct {
		FileExt  string `json:"file_ext" binding:"required"`
		FileSize int    `json:"file_size" binding:"required"`
		Usage    string `json:"usage" binding:"required"` // chat / avatar
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	validExts := map[string]bool{"jpg": true, "png": true, "webp": true}
	if !validExts[req.FileExt] {
		utils.ErrParam(c, "仅支持 JPG/PNG/WEBP 格式")
		return
	}

	if req.FileSize > 5*1024*1024 {
		utils.ErrParam(c, "图片大小不能超过5MB")
		return
	}

	// 根据用途决定存储路径
	var prefix string
	switch req.Usage {
	case "chat":
		prefix = "chat_images"
	case "avatar":
		prefix = "avatars"
	default:
		prefix = "uploads"
	}

	objectKey := fmt.Sprintf("%s/%d/%s_%d.%s",
		prefix, userID,
		time.Now().Format("20060102"),
		utils.GenID(),
		req.FileExt,
	)

	// TODO: 调用阿里云STS获取临时凭证
	uploadURL := fmt.Sprintf("https://%s.%s", h.cfg.OSS.BucketName, h.cfg.OSS.Endpoint)
	cdnURL := fmt.Sprintf("%s/%s", h.cfg.OSS.CDNDomain, objectKey)

	utils.Success(c, gin.H{
		"upload_url": uploadURL,
		"object_key": objectKey,
		"sts_credentials": gin.H{
			"access_key_id":     "STS.mock_key_id",
			"access_key_secret": "mock_key_secret",
			"security_token":    "CAIS_mock_token",
			"expiration":        time.Now().Add(30 * time.Minute).Format(time.RFC3339),
		},
		"cdn_url":       cdnURL,
		"thumbnail_url": cdnURL + "?x-oss-process=image/resize,w_200",
	})
}

// --- System Handler ---

type SystemHandler struct {
	cfg *config.Config
}

func NewSystemHandler(cfg *config.Config) *SystemHandler {
	return &SystemHandler{cfg: cfg}
}

// Health 健康检查
// GET /system/health
func (h *SystemHandler) Health(c *gin.Context) {
	utils.Success(c, gin.H{
		"status":    "healthy",
		"version":   "1.0.0",
		"timestamp": time.Now().Format(time.RFC3339),
	})
}

// GetConfig 获取客户端配置
// GET /system/config
func (h *SystemHandler) GetConfig(c *gin.Context) {
	utils.Success(c, gin.H{
		"min_version":                   "1.0.0",
		"latest_version":                "1.0.0",
		"force_update":                  false,
		"update_url":                    "https://download.example.com/latest",
		"guest_quota":                   20,
		"registered_quota":              100,
		"max_message_length":            500,
		"max_image_size_mb":             5,
		"topic_suggestion_delay_seconds": 30,
		"maintenance_mode":              false,
		"announcement":                  nil,
	})
}
