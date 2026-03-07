package handlers

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"time"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/middleware"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
)

type AuthHandler struct {
	cfg *config.Config
}

func NewAuthHandler(cfg *config.Config) *AuthHandler {
	return &AuthHandler{cfg: cfg}
}

// SendSMS 发送短信验证码
// POST /auth/sms/send
func (h *AuthHandler) SendSMS(c *gin.Context) {
	var req struct {
		Phone string `json:"phone" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	if !utils.IsValidPhone(req.Phone) {
		utils.ErrParam(c, "手机号格式不正确")
		return
	}

	ctx := context.Background()

	// 检查发送频率：60秒冷却
	cooldownKey := fmt.Sprintf("auth:sms:cd:%s", req.Phone)
	if database.RDB.Exists(ctx, cooldownKey).Val() > 0 {
		utils.ErrTooMany(c, "请60秒后重试")
		return
	}

	// 检查每小时限制：5次
	limitKey := fmt.Sprintf("auth:sms:limit:%s", req.Phone)
	count, _ := database.RDB.Get(ctx, limitKey).Int()
	if count >= 5 {
		utils.ErrTooMany(c, "验证码发送次数已达上限，请1小时后重试")
		return
	}

	// 生成6位验证码
	code := utils.GenerateSMSCode()

	// 存储验证码到Redis（5分钟有效）
	smsKey := fmt.Sprintf("auth:sms:%s", req.Phone)
	database.RDB.Set(ctx, smsKey, code, 5*time.Minute)

	// 设置60秒冷却
	database.RDB.Set(ctx, cooldownKey, "1", 60*time.Second)

	// 递增小时限制计数
	pipe := database.RDB.Pipeline()
	pipe.Incr(ctx, limitKey)
	pipe.Expire(ctx, limitKey, time.Hour)
	pipe.Exec(ctx)

	// 开发模式：直接在响应中返回验证码（跳过真实短信发送）
	log.Printf("[SMS] Send code %s to %s", code, req.Phone)

	if h.cfg.Server.Mode != "release" {
		// 非生产环境：响应体中直接携带验证码，方便调试
		utils.SuccessWithMsg(c, "验证码已发送（开发模式）", gin.H{
			"expire_seconds":   300,
			"cooldown_seconds": 60,
			"dev_code":         code, // ⚠️ 仅开发环境，生产必须移除
		})
		return
	}

	// TODO: 生产环境 - 接入真实短信服务（阿里云/腾讯云）
	// 示例：aliyun.SendSMS(req.Phone, code)
	utils.SuccessWithMsg(c, "验证码已发送", gin.H{
		"expire_seconds":   300,
		"cooldown_seconds": 60,
	})
}

// SMSLogin 手机号验证码登录
// POST /auth/sms/login
func (h *AuthHandler) SMSLogin(c *gin.Context) {
	var req struct {
		Phone    string `json:"phone" binding:"required"`
		Code     string `json:"code" binding:"required"`
		DeviceID string `json:"device_id"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	if !utils.IsValidPhone(req.Phone) {
		utils.ErrParam(c, "手机号格式不正确")
		return
	}

	ctx := context.Background()

	// 验证验证码
	smsKey := fmt.Sprintf("auth:sms:%s", req.Phone)
	savedCode, err := database.RDB.Get(ctx, smsKey).Result()
	if err != nil || savedCode != req.Code {
		utils.Error(c, 400, utils.CodeSMSCodeError, "验证码错误或已过期")
		return
	}

	// 删除已使用的验证码
	database.RDB.Del(ctx, smsKey)

	phoneHash := utils.HashPhone(req.Phone)

	// 查询是否已有用户
	var user struct {
		ID       int64
		Status   int16
		UserType int16
	}
	isNewUser := false

	err = database.DB.QueryRow(
		"SELECT id, status, user_type FROM users WHERE phone_hash = $1",
		phoneHash,
	).Scan(&user.ID, &user.Status, &user.UserType)

	if err == sql.ErrNoRows {
		// 新用户自动注册
		isNewUser = true
		user.ID = utils.GenID()
		user.UserType = 1

		// 加密手机号
		encryptKey := []byte(h.cfg.JWT.Secret[:32]) // 使用JWT密钥前32字节作为AES密钥
		encryptedPhone, _ := utils.EncryptPhone(req.Phone, encryptKey)

		_, err = database.DB.Exec(`
			INSERT INTO users (id, phone, phone_hash, nickname, user_type, status, last_login_at, created_at, updated_at)
			VALUES ($1, $2, $3, '新用户', 1, 0, NOW(), NOW(), NOW())`,
			user.ID, encryptedPhone, phoneHash,
		)
		if err != nil {
			log.Printf("[Auth] Failed to create user: %v", err)
			utils.ErrServer(c, "注册失败，请重试")
			return
		}

		// 创建用户相关记录
		h.initNewUser(user.ID)

		// 为新用户分配默认AI好友（小太阳）并创建会话
		h.assignDefaultFriend(user.ID)

		// 绑定手机号认证
		database.DB.Exec(`
			INSERT INTO user_auth_bindings (id, user_id, auth_type, auth_id, created_at)
			VALUES ($1, $2, 'phone', $3, NOW())`,
			utils.GenID(), user.ID, phoneHash,
		)

		// 如果有游客设备ID，合并游客数据
		if req.DeviceID != "" {
			h.mergeGuestData(req.DeviceID, user.ID)
		}
	} else if err != nil {
		utils.ErrServer(c, "服务器内部错误")
		return
	} else {
		// 检查账户状态
		if user.Status == 1 {
			utils.Error(c, 403, utils.CodeAccountFrozen, "该账户正在注销中，如需恢复请联系客服")
			return
		}
		if user.Status == 2 {
			utils.Error(c, 403, utils.CodeAccountFrozen, "该账户已注销")
			return
		}

		// 更新最后登录时间
		database.DB.Exec("UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1", user.ID)
	}

	// 生成Token
	accessToken, _ := utils.GenerateAccessToken(&h.cfg.JWT, user.ID, 1)
	refreshToken, _ := utils.GenerateRefreshToken(&h.cfg.JWT, user.ID, 1)

	// 存储refresh token到Redis
	database.RDB.Set(ctx, fmt.Sprintf("auth:token:%d", user.ID), refreshToken, h.cfg.JWT.RefreshTokenTTL)

	utils.SuccessWithMsg(c, "登录成功", gin.H{
		"user_id":       fmt.Sprintf("%d", user.ID),
		"access_token":  accessToken,
		"refresh_token": refreshToken,
		"token_type":    "Bearer",
		"expires_in":    7200,
		"is_new_user":   isNewUser,
		"user_info": gin.H{
			"nickname":     "新用户",
			"avatar_url":   "",
			"user_type":    1,
			"phone_masked": utils.MaskPhone(req.Phone),
		},
	})
}

// WeChatLogin 微信授权登录
// POST /auth/wechat/login
func (h *AuthHandler) WeChatLogin(c *gin.Context) {
	var req struct {
		WxCode   string `json:"wx_code" binding:"required"`
		DeviceID string `json:"device_id"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// TODO: 调用微信开放平台API，用code换取access_token和用户信息
	// 开发环境模拟
	wxOpenID := fmt.Sprintf("wx_%s", req.WxCode)
	wxNickname := "微信用户"
	wxAvatar := ""

	// 查询是否已绑定
	var userID int64
	isNewUser := false
	err := database.DB.QueryRow(
		"SELECT user_id FROM user_auth_bindings WHERE auth_type = 'wechat' AND auth_id = $1",
		wxOpenID,
	).Scan(&userID)

	if err == sql.ErrNoRows {
		// 新用户
		isNewUser = true
		userID = utils.GenID()

		_, err = database.DB.Exec(`
			INSERT INTO users (id, nickname, avatar_url, user_type, status, last_login_at, created_at, updated_at)
			VALUES ($1, $2, $3, 1, 0, NOW(), NOW(), NOW())`,
			userID, wxNickname, wxAvatar,
		)
		if err != nil {
			utils.ErrServer(c, "注册失败")
			return
		}

		h.initNewUser(userID)

		// 为新用户分配默认AI好友（小太阳）并创建会话
		h.assignDefaultFriend(userID)

		database.DB.Exec(`
			INSERT INTO user_auth_bindings (id, user_id, auth_type, auth_id, auth_data, created_at)
			VALUES ($1, $2, 'wechat', $3, $4, NOW())`,
			utils.GenID(), userID, wxOpenID, fmt.Sprintf(`{"nickname":"%s"}`, wxNickname),
		)

		if req.DeviceID != "" {
			h.mergeGuestData(req.DeviceID, userID)
		}
	} else if err != nil {
		utils.ErrServer(c, "服务器内部错误")
		return
	} else {
		database.DB.Exec("UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1", userID)
	}

	accessToken, _ := utils.GenerateAccessToken(&h.cfg.JWT, userID, 1)
	refreshToken, _ := utils.GenerateRefreshToken(&h.cfg.JWT, userID, 1)

	ctx := context.Background()
	database.RDB.Set(ctx, fmt.Sprintf("auth:token:%d", userID), refreshToken, h.cfg.JWT.RefreshTokenTTL)

	// 获取用户信息
	var nickname, avatarURL string
	database.DB.QueryRow("SELECT nickname, avatar_url FROM users WHERE id = $1", userID).Scan(&nickname, &avatarURL)

	utils.SuccessWithMsg(c, "登录成功", gin.H{
		"user_id":       fmt.Sprintf("%d", userID),
		"access_token":  accessToken,
		"refresh_token": refreshToken,
		"token_type":    "Bearer",
		"expires_in":    7200,
		"is_new_user":   isNewUser,
		"user_info": gin.H{
			"nickname":   nickname,
			"avatar_url": avatarURL,
			"user_type":  1,
		},
	})
}

// GuestEnter 游客进入
// POST /auth/guest/enter
func (h *AuthHandler) GuestEnter(c *gin.Context) {
	var req struct {
		DeviceID string `json:"device_id" binding:"required"`
		Platform string `json:"platform" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// 检查是否已有该设备的游客账户
	var userID int64
	err := database.DB.QueryRow(
		"SELECT id FROM users WHERE device_id = $1 AND user_type = 0 AND status = 0",
		req.DeviceID,
	).Scan(&userID)

	if err == sql.ErrNoRows {
		// 创建游客账户
		userID = utils.GenID()
		_, err = database.DB.Exec(`
			INSERT INTO users (id, nickname, device_id, user_type, status, last_login_at, created_at, updated_at)
			VALUES ($1, '游客', $2, 0, 0, NOW(), NOW(), NOW())`,
			userID, req.DeviceID,
		)
		if err != nil {
			utils.ErrServer(c, "创建游客账户失败")
			return
		}

		// 初始化游客相关数据
		h.initNewUser(userID)

		// 为游客分配默认好友（小太阳）
		h.assignDefaultFriend(userID)
	} else if err != nil {
		utils.ErrServer(c, "服务器内部错误")
		return
	} else {
		database.DB.Exec("UPDATE users SET last_login_at = NOW() WHERE id = $1", userID)
	}

	accessToken, _ := utils.GenerateAccessToken(&h.cfg.JWT, userID, 0)
	refreshToken, _ := utils.GenerateRefreshToken(&h.cfg.JWT, userID, 0)

	// 存储refresh token到Redis
	ctx := context.Background()
	database.RDB.Set(ctx, fmt.Sprintf("auth:token:%d", userID), refreshToken, h.cfg.JWT.RefreshTokenTTL)

	// 获取默认好友信息
	var persona struct {
		ID              int
		Name            string
		AvatarURL       string
		PersonalityType string
	}
	database.DB.QueryRow(`
		SELECT p.id, p.name, p.avatar_url, p.personality_type
		FROM ai_personas p WHERE p.is_default = true LIMIT 1`,
	).Scan(&persona.ID, &persona.Name, &persona.AvatarURL, &persona.PersonalityType)

	utils.Success(c, gin.H{
		"user_id":       fmt.Sprintf("%d", userID),
		"access_token":  accessToken,
		"refresh_token": refreshToken,
		"expires_in":    86400,
		"user_type":     0,
		"quota": gin.H{
			"total": 20,
			"used":  0,
		},
		"default_friend": gin.H{
			"persona_id":       persona.ID,
			"name":             persona.Name,
			"avatar_url":       persona.AvatarURL,
			"personality_type": persona.PersonalityType,
		},
	})
}

// RefreshToken 刷新Token
// POST /auth/token/refresh
func (h *AuthHandler) RefreshToken(c *gin.Context) {
	var req struct {
		RefreshToken string `json:"refresh_token" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	claims, err := utils.ParseToken(&h.cfg.JWT, req.RefreshToken)
	if err != nil {
		utils.Error(c, 401, utils.CodeTokenExpired, "Refresh Token无效或已过期")
		return
	}

	// 验证Redis中是否存有该refresh token
	ctx := context.Background()
	storedToken, err := database.RDB.Get(ctx, fmt.Sprintf("auth:token:%d", claims.UserID)).Result()
	if err != nil || storedToken != req.RefreshToken {
		utils.Error(c, 401, utils.CodeTokenExpired, "Refresh Token已失效")
		return
	}

	// 生成新的Token对
	newAccessToken, _ := utils.GenerateAccessToken(&h.cfg.JWT, claims.UserID, claims.UserType)
	newRefreshToken, _ := utils.GenerateRefreshToken(&h.cfg.JWT, claims.UserID, claims.UserType)

	// 更新Redis
	database.RDB.Set(ctx, fmt.Sprintf("auth:token:%d", claims.UserID), newRefreshToken, h.cfg.JWT.RefreshTokenTTL)

	utils.Success(c, gin.H{
		"access_token":  newAccessToken,
		"refresh_token": newRefreshToken,
		"expires_in":    7200,
	})
}

// --- 辅助函数 ---

// initNewUser 初始化新用户相关记录
func (h *AuthHandler) initNewUser(userID int64) {
	// 初始化用户画像
	database.DB.Exec(`
		INSERT INTO user_profiles (id, user_id, profile_tags, updated_at)
		VALUES ($1, $2, '{}', NOW())`,
		utils.GenID(), userID,
	)

	// 初始化能量值
	database.DB.Exec(`
		INSERT INTO user_energy (id, user_id, energy_points, level, consecutive_days, total_days, updated_at)
		VALUES ($1, $2, 0, 1, 0, 0, NOW())`,
		utils.GenID(), userID,
	)

	// 初始化通知设置
	database.DB.Exec(`
		INSERT INTO notification_settings (id, user_id, care_push_enabled, topic_push_enabled, dnd_start, dnd_end, updated_at)
		VALUES ($1, $2, true, true, '23:00', '07:00', NOW())`,
		utils.GenID(), userID,
	)

	// 初始化今日额度
	today := time.Now().Format("2006-01-02")
	totalQuota := 100
	var userType int16
	database.DB.QueryRow("SELECT user_type FROM users WHERE id = $1", userID).Scan(&userType)
	if userType == 0 {
		totalQuota = 20
	}
	database.DB.Exec(`
		INSERT INTO user_quotas (id, user_id, quota_date, total_quota, used_count)
		VALUES ($1, $2, $3, $4, 0)
		ON CONFLICT (user_id, quota_date) DO NOTHING`,
		utils.GenID(), userID, today, totalQuota,
	)
}

// assignDefaultFriend 为用户分配默认AI好友
func (h *AuthHandler) assignDefaultFriend(userID int64) {
	// 获取默认好友
	var personaID int
	err := database.DB.QueryRow(
		"SELECT id FROM ai_personas WHERE is_default = true AND is_active = true LIMIT 1",
	).Scan(&personaID)
	if err != nil {
		return
	}

	friendID := utils.GenID()
	database.DB.Exec(`
		INSERT INTO user_friends (id, user_id, persona_id, status, created_at)
		VALUES ($1, $2, $3, 0, NOW())
		ON CONFLICT (user_id, persona_id) DO NOTHING`,
		friendID, userID, personaID,
	)

	// 创建会话
	convID := utils.GenID()
	database.DB.Exec(`
		INSERT INTO conversations (id, user_id, persona_id, status, created_at)
		VALUES ($1, $2, $3, 0, NOW())
		ON CONFLICT (user_id, persona_id) DO NOTHING`,
		convID, userID, personaID,
	)

	// 发送破冰消息
	var greeting string
	database.DB.QueryRow("SELECT greeting FROM ai_personas WHERE id = $1", personaID).Scan(&greeting)
	if greeting != "" {
		msgID := utils.GenID()
		database.DB.Exec(`
			INSERT INTO messages (id, conversation_id, user_id, persona_id, sender_type, msg_type, content, created_at)
			VALUES ($1, $2, 0, $3, 1, 0, $4, NOW())`,
			msgID, convID, personaID, greeting,
		)

		database.DB.Exec(`
			UPDATE conversations SET last_message = $1, last_message_at = NOW(), unread_count = 1 WHERE id = $2`,
			utils.TruncateString(greeting, 30), convID,
		)
	}

	// 为新用户创建欢迎系统通知
	notifID := utils.GenID()
	database.DB.Exec(`
		INSERT INTO system_notifications (id, user_id, title, content, notification_type, created_at)
		VALUES ($1, $2, '欢迎加入AI陪聊伴侣！', '你好呀！欢迎来到AI陪聊伴侣 💫 小太阳已经在消息列表等你啦，点击开始聊天吧！有任何问题可以在系统通知中查看哦~', 'welcome', NOW())
		ON CONFLICT DO NOTHING`,
		notifID, userID,
	)
}

// mergeGuestData 合并游客数据到注册用户
func (h *AuthHandler) mergeGuestData(deviceID string, newUserID int64) {
	var guestUserID int64
	err := database.DB.QueryRow(
		"SELECT id FROM users WHERE device_id = $1 AND user_type = 0 AND status = 0",
		deviceID,
	).Scan(&guestUserID)
	if err != nil {
		return
	}

	// 迁移好友关系
	database.DB.Exec(`
		UPDATE user_friends SET user_id = $1 WHERE user_id = $2
		AND persona_id NOT IN (SELECT persona_id FROM user_friends WHERE user_id = $1)`,
		newUserID, guestUserID,
	)

	// 迁移会话
	database.DB.Exec(`
		UPDATE conversations SET user_id = $1 WHERE user_id = $2
		AND persona_id NOT IN (SELECT persona_id FROM conversations WHERE user_id = $1)`,
		newUserID, guestUserID,
	)

	// 迁移消息
	database.DB.Exec("UPDATE messages SET user_id = $1 WHERE user_id = $2", newUserID, guestUserID)

	// 标记游客账户为已注销
	database.DB.Exec("UPDATE users SET status = 2 WHERE id = $1", guestUserID)

	log.Printf("[Auth] Merged guest %d data to user %d", guestUserID, newUserID)
}

// GetCurrentUser 获取当前登录用户信息（辅助方法）
func GetCurrentUserID(c *gin.Context) int64 {
	return middleware.GetUserID(c)
}
