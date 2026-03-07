package handlers

import (
	"database/sql"
	"fmt"
	"time"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/middleware"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
)

type UserHandler struct {
	cfg *config.Config
}

func NewUserHandler(cfg *config.Config) *UserHandler {
	return &UserHandler{cfg: cfg}
}

// GetProfile 获取个人资料
// GET /user/profile
func (h *UserHandler) GetProfile(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var user struct {
		Nickname  string
		AvatarURL string
		Signature string
		UserType  int16
		Phone     sql.NullString
		CreatedAt time.Time
	}

	err := database.DB.QueryRow(`
		SELECT nickname, avatar_url, signature, user_type, phone, created_at
		FROM users WHERE id = $1 AND status = 0`,
		userID,
	).Scan(&user.Nickname, &user.AvatarURL, &user.Signature, &user.UserType, &user.Phone, &user.CreatedAt)
	if err != nil {
		utils.ErrNotFound(c, "用户不存在")
		return
	}

	// 解密手机号并脱敏
	phoneMasked := ""
	if user.Phone.Valid && user.Phone.String != "" {
		encryptKey := []byte(h.cfg.JWT.Secret[:32])
		phone, err := utils.DecryptPhone(user.Phone.String, encryptKey)
		if err == nil {
			phoneMasked = utils.MaskPhone(phone)
		}
	}

	utils.Success(c, gin.H{
		"user_id":      fmt.Sprintf("%d", userID),
		"nickname":     user.Nickname,
		"avatar_url":   user.AvatarURL,
		"signature":    user.Signature,
		"user_type":    user.UserType,
		"phone_masked": phoneMasked,
		"created_at":   user.CreatedAt.Format(time.RFC3339),
	})
}

// UpdateProfile 更新个人资料
// PUT /user/profile
func (h *UserHandler) UpdateProfile(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req struct {
		Nickname  *string `json:"nickname"`
		Signature *string `json:"signature"`
		AvatarURL *string `json:"avatar_url"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// 构建更新语句
	updates := make(map[string]interface{})
	if req.Nickname != nil {
		nick := utils.SanitizeString(*req.Nickname)
		if len([]rune(nick)) < 1 || len([]rune(nick)) > 20 {
			utils.ErrParam(c, "昵称长度需在1-20字之间")
			return
		}
		updates["nickname"] = nick
	}
	if req.Signature != nil {
		sig := utils.SanitizeString(*req.Signature)
		if len([]rune(sig)) > 50 {
			utils.ErrParam(c, "个性签名不能超过50字")
			return
		}
		updates["signature"] = sig
	}
	if req.AvatarURL != nil {
		updates["avatar_url"] = *req.AvatarURL
	}

	if len(updates) == 0 {
		utils.ErrParam(c, "没有需要更新的字段")
		return
	}

	// 动态构建SQL
	query := "UPDATE users SET updated_at = NOW()"
	args := []interface{}{}
	i := 1
	for k, v := range updates {
		query += fmt.Sprintf(", %s = $%d", k, i)
		args = append(args, v)
		i++
	}
	query += fmt.Sprintf(" WHERE id = $%d", i)
	args = append(args, userID)

	_, err := database.DB.Exec(query, args...)
	if err != nil {
		utils.ErrServer(c, "更新失败")
		return
	}

	// 返回更新后的资料
	result := gin.H{}
	if req.Nickname != nil {
		result["nickname"] = *req.Nickname
	}
	if req.Signature != nil {
		result["signature"] = *req.Signature
	}
	if req.AvatarURL != nil {
		result["avatar_url"] = *req.AvatarURL
	}

	utils.SuccessWithMsg(c, "资料已更新", result)
}

// UploadAvatar 上传头像凭证
// POST /user/avatar/upload
func (h *UserHandler) UploadAvatar(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req struct {
		FileExt  string `json:"file_ext" binding:"required"`
		FileSize int    `json:"file_size" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// 验证文件格式
	validExts := map[string]bool{"jpg": true, "png": true, "webp": true}
	if !validExts[req.FileExt] {
		utils.ErrParam(c, "仅支持 JPG/PNG/WEBP 格式")
		return
	}

	// 验证文件大小 (5MB)
	if req.FileSize > 5*1024*1024 {
		utils.ErrParam(c, "图片大小不能超过5MB")
		return
	}

	// 生成对象Key
	objectKey := fmt.Sprintf("avatars/u_%d/%s_%s.%s",
		userID,
		time.Now().Format("20060102"),
		fmt.Sprintf("%d", utils.GenID()),
		req.FileExt,
	)

	// TODO: 生成真实的STS临时凭证
	// 开发环境返回模拟数据
	utils.Success(c, gin.H{
		"upload_url":          fmt.Sprintf("https://%s.%s", h.cfg.OSS.BucketName, h.cfg.OSS.Endpoint),
		"object_key":          objectKey,
		"oss_access_key_id":   "STS.mock_key_id",
		"oss_access_key_secret": "mock_key_secret",
		"oss_security_token":  "CAIS_mock_token",
		"expire_at":           time.Now().Add(30 * time.Minute).Format(time.RFC3339),
		"cdn_url":             fmt.Sprintf("%s/%s", h.cfg.OSS.CDNDomain, objectKey),
	})
}

// GetStats 获取使用统计与能量值
// GET /user/stats
func (h *UserHandler) GetStats(c *gin.Context) {
	userID := middleware.GetUserID(c)
	today := time.Now().Format("2006-01-02")

	// 获取额度信息
	var totalQuota, usedCount int
	err := database.DB.QueryRow(`
		SELECT total_quota, used_count FROM user_quotas
		WHERE user_id = $1 AND quota_date = $2`,
		userID, today,
	).Scan(&totalQuota, &usedCount)
	if err != nil {
		// 如果今天还没有创建额度记录
		userType := middleware.GetUserType(c)
		totalQuota = 100
		if userType == 0 {
			totalQuota = 20
		}
		usedCount = 0
	}

	// 获取能量值信息
	var energy struct {
		Points          int
		Level           int
		ConsecutiveDays int
		TotalDays       int
		LastActiveDate  sql.NullString
	}
	database.DB.QueryRow(`
		SELECT energy_points, level, consecutive_days, total_days, last_active_date::text
		FROM user_energy WHERE user_id = $1`,
		userID,
	).Scan(&energy.Points, &energy.Level, &energy.ConsecutiveDays, &energy.TotalDays, &energy.LastActiveDate)

	// 计算等级名称和进度
	levelNames := map[int]string{
		1: "聊天新手", 2: "交流初学者", 3: "话题爱好者",
		4: "社交小达人", 5: "社交达人", 6: "聊天高手",
		7: "话题王", 8: "社交专家", 9: "社交大师", 10: "社交之王",
	}
	levelThresholds := map[int]int{
		1: 100, 2: 300, 3: 500, 4: 700, 5: 1000,
		6: 1500, 7: 2000, 8: 3000, 9: 5000, 10: 10000,
	}

	levelName := levelNames[energy.Level]
	nextLevelPoints := levelThresholds[energy.Level]
	progress := float64(energy.Points) / float64(nextLevelPoints)
	if progress > 1 {
		progress = 1
	}

	tomorrow := time.Now().AddDate(0, 0, 1).Truncate(24 * time.Hour)
	resetAt := tomorrow.Format(time.RFC3339)

	lastActive := ""
	if energy.LastActiveDate.Valid {
		lastActive = energy.LastActiveDate.String
	}

	utils.Success(c, gin.H{
		"quota": gin.H{
			"total":     totalQuota,
			"used":      usedCount,
			"remaining": totalQuota - usedCount,
			"reset_at":  resetAt,
		},
		"energy": gin.H{
			"points":            energy.Points,
			"level":             energy.Level,
			"level_name":        levelName,
			"next_level_points": nextLevelPoints,
			"progress":          progress,
		},
		"streak": gin.H{
			"consecutive_days": energy.ConsecutiveDays,
			"total_days":       energy.TotalDays,
			"last_active_date": lastActive,
		},
	})
}

// GetNotificationSettings 获取通知设置
// GET /user/notifications/settings
func (h *UserHandler) GetNotificationSettings(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var settings struct {
		CarePush  bool
		TopicPush bool
		DNDStart  string
		DNDEnd    string
	}

	err := database.DB.QueryRow(`
		SELECT care_push_enabled, topic_push_enabled, dnd_start::text, dnd_end::text
		FROM notification_settings WHERE user_id = $1`,
		userID,
	).Scan(&settings.CarePush, &settings.TopicPush, &settings.DNDStart, &settings.DNDEnd)
	if err != nil {
		// 返回默认值
		settings.CarePush = true
		settings.TopicPush = true
		settings.DNDStart = "23:00:00"
		settings.DNDEnd = "07:00:00"
	}

	utils.Success(c, gin.H{
		"care_push_enabled":  settings.CarePush,
		"topic_push_enabled": settings.TopicPush,
		"dnd_start":          settings.DNDStart[:5],
		"dnd_end":            settings.DNDEnd[:5],
	})
}

// UpdateNotificationSettings 更新通知设置
// PUT /user/notifications/settings
func (h *UserHandler) UpdateNotificationSettings(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req struct {
		CarePushEnabled  *bool   `json:"care_push_enabled"`
		TopicPushEnabled *bool   `json:"topic_push_enabled"`
		DNDStart         *string `json:"dnd_start"`
		DNDEnd           *string `json:"dnd_end"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// 先确保记录存在（UPSERT）
	database.DB.Exec(`
		INSERT INTO notification_settings (id, user_id, care_push_enabled, topic_push_enabled, dnd_start, dnd_end, updated_at)
		VALUES ($1, $2, true, true, '23:00', '07:00', NOW())
		ON CONFLICT (user_id) DO NOTHING`,
		utils.GenID(), userID,
	)

	// 动态构建更新
	query := "UPDATE notification_settings SET updated_at = NOW()"
	args := []interface{}{}
	i := 1

	if req.CarePushEnabled != nil {
		query += fmt.Sprintf(", care_push_enabled = $%d", i)
		args = append(args, *req.CarePushEnabled)
		i++
	}
	if req.TopicPushEnabled != nil {
		query += fmt.Sprintf(", topic_push_enabled = $%d", i)
		args = append(args, *req.TopicPushEnabled)
		i++
	}
	if req.DNDStart != nil {
		query += fmt.Sprintf(", dnd_start = $%d", i)
		args = append(args, *req.DNDStart)
		i++
	}
	if req.DNDEnd != nil {
		query += fmt.Sprintf(", dnd_end = $%d", i)
		args = append(args, *req.DNDEnd)
		i++
	}

	query += fmt.Sprintf(" WHERE user_id = $%d", i)
	args = append(args, userID)

	database.DB.Exec(query, args...)

	utils.SuccessWithMsg(c, "设置已更新", nil)
}

// Deactivate 申请注销账户
// POST /user/deactivate
func (h *UserHandler) Deactivate(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req struct {
		Phone string `json:"phone" binding:"required"`
		Code  string `json:"code" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// TODO: 验证短信验证码（复用SMS验证逻辑）

	now := time.Now()
	finalDeleteAt := now.AddDate(0, 0, 7)

	_, err := database.DB.Exec(`
		UPDATE users SET status = 1, deactivate_at = $1, updated_at = NOW() WHERE id = $2`,
		now, userID,
	)
	if err != nil {
		utils.ErrServer(c, "注销申请失败")
		return
	}

	utils.SuccessWithMsg(c, "注销申请已提交", gin.H{
		"deactivate_at":   now.Format(time.RFC3339),
		"final_delete_at": finalDeleteAt.Format(time.RFC3339),
		"message":         fmt.Sprintf("您的账户将在7天后（%s）永久删除，期间可随时撤销", finalDeleteAt.Format("2006年1月2日")),
	})
}

// CancelDeactivate 撤销注销
// POST /user/deactivate/cancel
func (h *UserHandler) CancelDeactivate(c *gin.Context) {
	userID := middleware.GetUserID(c)

	result, err := database.DB.Exec(`
		UPDATE users SET status = 0, deactivate_at = NULL, updated_at = NOW()
		WHERE id = $1 AND status = 1`,
		userID,
	)
	if err != nil {
		utils.ErrServer(c, "撤销失败")
		return
	}

	affected, _ := result.RowsAffected()
	if affected == 0 {
		utils.ErrParam(c, "当前账户不在注销冷静期")
		return
	}

	utils.SuccessWithMsg(c, "注销已撤销，账户恢复正常", nil)
}
