package handlers

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"strconv"
	"time"
	"unicode/utf8"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/middleware"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
)

type ChatHandler struct {
	cfg *config.Config
}

func NewChatHandler(cfg *config.Config) *ChatHandler {
	return &ChatHandler{cfg: cfg}
}

// GetConversations 获取会话列表
// GET /chat/conversations
func (h *ChatHandler) GetConversations(c *gin.Context) {
	userID := middleware.GetUserID(c)
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 50 {
		pageSize = 20
	}
	offset := (page - 1) * pageSize

	// 获取总数
	var total int
	database.DB.QueryRow(`
		SELECT COUNT(*) FROM conversations WHERE user_id = $1 AND status = 0`,
		userID,
	).Scan(&total)

	// 获取会话列表（包含好友信息和置顶状态）
	rows, err := database.DB.Query(`
		SELECT c.id, c.persona_id, c.last_message, c.last_message_at, c.unread_count,
		       p.name, p.avatar_url, p.personality_type,
		       COALESCE(uf.is_pinned, false) as is_pinned
		FROM conversations c
		JOIN ai_personas p ON c.persona_id = p.id
		LEFT JOIN user_friends uf ON uf.user_id = c.user_id AND uf.persona_id = c.persona_id
		WHERE c.user_id = $1 AND c.status = 0
		ORDER BY COALESCE(uf.is_pinned, false) DESC, c.last_message_at DESC NULLS LAST
		LIMIT $2 OFFSET $3`,
		userID, pageSize, offset,
	)
	if err != nil {
		utils.ErrServer(c, "获取会话列表失败")
		return
	}
	defer rows.Close()

	type ConvItem struct {
		ConversationID string     `json:"conversation_id"`
		Persona        gin.H      `json:"persona"`
		LastMessage    string     `json:"last_message"`
		LastMessageAt  *time.Time `json:"last_message_at"`
		UnreadCount    int        `json:"unread_count"`
		IsPinned       bool       `json:"is_pinned"`
	}

	list := make([]ConvItem, 0)
	for rows.Next() {
		var (
			convID          int64
			personaID       int
			lastMsg         string
			lastMsgAt       sql.NullTime
			unreadCount     int
			name, avatar, ptype string
			isPinned        bool
		)
		rows.Scan(&convID, &personaID, &lastMsg, &lastMsgAt, &unreadCount,
			&name, &avatar, &ptype, &isPinned)

		item := ConvItem{
			ConversationID: fmt.Sprintf("%d", convID),
			Persona: gin.H{
				"id":               personaID,
				"name":             name,
				"avatar_url":       avatar,
				"personality_type": ptype,
			},
			LastMessage: lastMsg,
			UnreadCount: unreadCount,
			IsPinned:    isPinned,
		}
		if lastMsgAt.Valid {
			item.LastMessageAt = &lastMsgAt.Time
		}
		list = append(list, item)
	}

	utils.SuccessPage(c, list, page, pageSize, total)
}

// GetMessages 获取历史消息
// GET /chat/conversations/:conversation_id/messages
func (h *ChatHandler) GetMessages(c *gin.Context) {
	userID := middleware.GetUserID(c)
	convIDStr := c.Param("conversation_id")
	convID, err := strconv.ParseInt(convIDStr, 10, 64)
	if err != nil {
		utils.ErrParam(c, "会话ID无效")
		return
	}

	cursor := c.Query("cursor")
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	if limit < 1 || limit > 50 {
		limit = 20
	}

	// 验证会话归属
	var ownerID int64
	err = database.DB.QueryRow("SELECT user_id FROM conversations WHERE id = $1", convID).Scan(&ownerID)
	if err != nil || ownerID != userID {
		utils.ErrNotFound(c, "会话不存在")
		return
	}

	// 构建查询
	var rows *sql.Rows
	if cursor != "" {
		cursorID, _ := strconv.ParseInt(cursor, 10, 64)
		rows, err = database.DB.Query(`
			SELECT id, sender_type, user_id, persona_id, msg_type, content, media_url, created_at
			FROM messages
			WHERE conversation_id = $1 AND status = 0 AND id < $2
			ORDER BY created_at DESC
			LIMIT $3`,
			convID, cursorID, limit,
		)
	} else {
		rows, err = database.DB.Query(`
			SELECT id, sender_type, user_id, persona_id, msg_type, content, media_url, created_at
			FROM messages
			WHERE conversation_id = $1 AND status = 0
			ORDER BY created_at DESC
			LIMIT $2`,
			convID, limit,
		)
	}
	if err != nil {
		utils.ErrServer(c, "获取消息失败")
		return
	}
	defer rows.Close()

	type MsgItem struct {
		MsgID      string     `json:"msg_id"`
		SenderType int16      `json:"sender_type"`
		UserID     string     `json:"user_id,omitempty"`
		PersonaID  *int       `json:"persona_id,omitempty"`
		MsgType    int16      `json:"msg_type"`
		Content    string     `json:"content"`
		MediaURL   *string    `json:"media_url,omitempty"`
		CreatedAt  time.Time  `json:"created_at"`
	}

	list := make([]MsgItem, 0)
	var firstMsgID string
	for rows.Next() {
		var (
			msgID      int64
			senderType int16
			msgUserID  int64
			personaID  sql.NullInt32
			msgType    int16
			content    string
			mediaURL   sql.NullString
			createdAt  time.Time
		)
		rows.Scan(&msgID, &senderType, &msgUserID, &personaID, &msgType, &content, &mediaURL, &createdAt)

		item := MsgItem{
			MsgID:      fmt.Sprintf("%d", msgID),
			SenderType: senderType,
			MsgType:    msgType,
			Content:    content,
			CreatedAt:  createdAt,
		}

		if senderType == 0 {
			item.UserID = fmt.Sprintf("%d", msgUserID)
		}
		if personaID.Valid {
			pid := int(personaID.Int32)
			item.PersonaID = &pid
		}
		if mediaURL.Valid {
			item.MediaURL = &mediaURL.String
		}

		list = append(list, item)
		firstMsgID = fmt.Sprintf("%d", msgID)
	}

	// 翻转顺序（按时间正序）
	for i, j := 0, len(list)-1; i < j; i, j = i+1, j-1 {
		list[i], list[j] = list[j], list[i]
	}

	// 检查是否还有更多
	hasMore := len(list) >= limit

	utils.Success(c, gin.H{
		"list":     list,
		"cursor":   firstMsgID,
		"has_more": hasMore,
	})
}

// SendMessage 发送消息
// POST /chat/conversations/:conversation_id/send
func (h *ChatHandler) SendMessage(c *gin.Context) {
	userID := middleware.GetUserID(c)
	convIDStr := c.Param("conversation_id")
	convID, err := strconv.ParseInt(convIDStr, 10, 64)
	if err != nil {
		utils.ErrParam(c, "会话ID无效")
		return
	}

	var req struct {
		MsgType  int16  `json:"msg_type"`
		Content  string `json:"content"`
		MediaURL string `json:"media_url"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// 参数校验
	if req.MsgType == 0 && req.Content == "" {
		utils.ErrParam(c, "消息内容不能为空")
		return
	}
	if req.MsgType == 0 && utf8.RuneCountInString(req.Content) > 500 {
		utils.ErrParam(c, "消息内容不能超过500字")
		return
	}
	if req.MsgType == 1 && req.MediaURL == "" {
		utils.ErrParam(c, "图片地址不能为空")
		return
	}

	// 验证会话归属并获取persona_id
	var ownerID int64
	var personaID int
	err = database.DB.QueryRow(
		"SELECT user_id, persona_id FROM conversations WHERE id = $1 AND status = 0",
		convID,
	).Scan(&ownerID, &personaID)
	if err != nil || ownerID != userID {
		utils.ErrNotFound(c, "会话不存在")
		return
	}

	// 检查额度
	ctx := context.Background()
	today := time.Now().Format("2006-01-02")
	quotaKey := fmt.Sprintf("quota:%d:%s", userID, today)

	// 先从Redis获取额度
	quotaData, err := database.RDB.HGetAll(ctx, quotaKey).Result()
	if len(quotaData) == 0 {
		// 从数据库加载
		var totalQuota, usedCount int
		err = database.DB.QueryRow(`
			SELECT total_quota, used_count FROM user_quotas
			WHERE user_id = $1 AND quota_date = $2`,
			userID, today,
		).Scan(&totalQuota, &usedCount)

		if err == sql.ErrNoRows {
			// 未创建今日额度，自动创建
			userType := middleware.GetUserType(c)
			totalQuota = 100
			if userType == 0 {
				totalQuota = 20
			}
			database.DB.Exec(`
				INSERT INTO user_quotas (id, user_id, quota_date, total_quota, used_count)
				VALUES ($1, $2, $3, $4, 0)`,
				utils.GenID(), userID, today, totalQuota,
			)
			usedCount = 0
		}

		database.RDB.HSet(ctx, quotaKey, "total", totalQuota, "used", usedCount)
		database.RDB.Expire(ctx, quotaKey, 26*time.Hour)
	}

	total, _ := database.RDB.HGet(ctx, quotaKey, "total").Int()
	used, _ := database.RDB.HGet(ctx, quotaKey, "used").Int()

	if used >= total {
		utils.Error(c, 400, utils.CodeQuotaExceeded, "今日对话额度已用完，明天再来聊吧～")
		return
	}

	// TODO: 内容安全审核
	// 开发环境跳过

	// 保存用户消息
	msgID := utils.GenID()
	content := utils.SanitizeString(req.Content)

	var mediaURL sql.NullString
	if req.MediaURL != "" {
		mediaURL = sql.NullString{String: req.MediaURL, Valid: true}
	}

	_, err = database.DB.Exec(`
		INSERT INTO messages (id, conversation_id, user_id, persona_id, sender_type, msg_type, content, media_url, status, created_at)
		VALUES ($1, $2, $3, NULL, 0, $4, $5, $6, 0, NOW())`,
		msgID, convID, userID, req.MsgType, content, mediaURL,
	)
	if err != nil {
		log.Printf("[Chat] Failed to save message: %v", err)
		utils.ErrServer(c, "发送消息失败")
		return
	}

	// 更新会话最后消息
	preview := utils.TruncateString(content, 30)
	if req.MsgType == 1 {
		preview = "[图片]"
	}
	database.DB.Exec(`
		UPDATE conversations SET last_message = $1, last_message_at = NOW() WHERE id = $2`,
		preview, convID,
	)

	// 扣减额度
	database.RDB.HIncrBy(ctx, quotaKey, "used", 1)
	database.DB.Exec(`
		UPDATE user_quotas SET used_count = used_count + 1 WHERE user_id = $1 AND quota_date = $2`,
		userID, today,
	)

	remaining := total - used - 1

	// 更新用户能量值（每发一条消息+5能量）
	h.updateEnergy(userID, 5)

	// 发布消息到RabbitMQ，交给AI服务处理
	chatReq := map[string]interface{}{
		"conversation_id": convID,
		"user_id":         userID,
		"persona_id":      personaID,
		"msg_id":          msgID,
		"content":         content,
		"msg_type":        req.MsgType,
		"timestamp":       time.Now().Format(time.RFC3339),
	}
	chatReqJSON, _ := json.Marshal(chatReq)
	if err := database.PublishMessage(database.ChatRequestQueue, chatReqJSON); err != nil {
		log.Printf("[Chat] Failed to publish to MQ: %v", err)
	}

	utils.Success(c, gin.H{
		"msg_id":          fmt.Sprintf("%d", msgID),
		"status":          "sent",
		"created_at":      time.Now().Format(time.RFC3339),
		"quota_remaining": remaining,
	})
}

// PinConversation 置顶/取消置顶会话
// PUT /chat/conversations/:conversation_id/pin
func (h *ChatHandler) PinConversation(c *gin.Context) {
	userID := middleware.GetUserID(c)
	convIDStr := c.Param("conversation_id")
	convID, _ := strconv.ParseInt(convIDStr, 10, 64)

	var req struct {
		IsPinned bool `json:"is_pinned"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// 获取persona_id
	var personaID int
	err := database.DB.QueryRow(
		"SELECT persona_id FROM conversations WHERE id = $1 AND user_id = $2",
		convID, userID,
	).Scan(&personaID)
	if err != nil {
		utils.ErrNotFound(c, "会话不存在")
		return
	}

	var pinnedAt sql.NullTime
	if req.IsPinned {
		pinnedAt = sql.NullTime{Time: time.Now(), Valid: true}
	}

	database.DB.Exec(`
		UPDATE user_friends SET is_pinned = $1, pinned_at = $2
		WHERE user_id = $3 AND persona_id = $4`,
		req.IsPinned, pinnedAt, userID, personaID,
	)

	utils.Success(c, gin.H{
		"conversation_id": convIDStr,
		"is_pinned":       req.IsPinned,
	})
}

// DeleteConversation 删除会话
// DELETE /chat/conversations/:conversation_id
func (h *ChatHandler) DeleteConversation(c *gin.Context) {
	userID := middleware.GetUserID(c)
	convIDStr := c.Param("conversation_id")
	convID, _ := strconv.ParseInt(convIDStr, 10, 64)

	result, err := database.DB.Exec(
		"UPDATE conversations SET status = 1 WHERE id = $1 AND user_id = $2",
		convID, userID,
	)
	if err != nil {
		utils.ErrServer(c, "删除失败")
		return
	}

	affected, _ := result.RowsAffected()
	if affected == 0 {
		utils.ErrNotFound(c, "会话不存在")
		return
	}

	utils.SuccessWithMsg(c, "会话已删除", nil)
}

// DeleteMessage 删除单条消息
// DELETE /chat/messages/:msg_id
func (h *ChatHandler) DeleteMessage(c *gin.Context) {
	userID := middleware.GetUserID(c)
	msgIDStr := c.Param("msg_id")
	msgID, _ := strconv.ParseInt(msgIDStr, 10, 64)

	// 验证消息归属（通过会话验证）
	var convID int64
	err := database.DB.QueryRow(`
		SELECT m.conversation_id FROM messages m
		JOIN conversations conv ON m.conversation_id = conv.id
		WHERE m.id = $1 AND conv.user_id = $2`,
		msgID, userID,
	).Scan(&convID)
	if err != nil {
		utils.ErrNotFound(c, "消息不存在")
		return
	}

	database.DB.Exec("UPDATE messages SET status = 1 WHERE id = $1", msgID)
	utils.SuccessWithMsg(c, "消息已删除", nil)
}

// MarkRead 标记已读
// POST /chat/conversations/:conversation_id/read
func (h *ChatHandler) MarkRead(c *gin.Context) {
	userID := middleware.GetUserID(c)
	convIDStr := c.Param("conversation_id")
	convID, _ := strconv.ParseInt(convIDStr, 10, 64)

	database.DB.Exec(
		"UPDATE conversations SET unread_count = 0 WHERE id = $1 AND user_id = $2",
		convID, userID,
	)

	utils.Success(c, nil)
}

// updateEnergy 更新用户能量值
func (h *ChatHandler) updateEnergy(userID int64, points int) {
	today := time.Now().Format("2006-01-02")

	// 获取当前能量值
	var energy struct {
		EnergyPoints    int
		Level           int
		ConsecutiveDays int
		TotalDays       int
		LastActiveDate  sql.NullString
	}

	err := database.DB.QueryRow(`
		SELECT energy_points, level, consecutive_days, total_days, last_active_date::text
		FROM user_energy WHERE user_id = $1`,
		userID,
	).Scan(&energy.EnergyPoints, &energy.Level, &energy.ConsecutiveDays, &energy.TotalDays, &energy.LastActiveDate)
	if err != nil {
		return
	}

	newPoints := energy.EnergyPoints + points
	consecutiveDays := energy.ConsecutiveDays
	totalDays := energy.TotalDays

	if !energy.LastActiveDate.Valid || energy.LastActiveDate.String != today {
		// 今天首次活跃
		totalDays++

		// 计算连续天数
		if energy.LastActiveDate.Valid {
			yesterday := time.Now().AddDate(0, 0, -1).Format("2006-01-02")
			if energy.LastActiveDate.String == yesterday {
				consecutiveDays++
				// 连续签到奖励
				newPoints += 10
			} else {
				consecutiveDays = 1
			}
		} else {
			consecutiveDays = 1
		}
	}

	// 计算等级
	level := calculateLevel(newPoints)

	database.DB.Exec(`
		UPDATE user_energy
		SET energy_points = $1, level = $2, consecutive_days = $3, total_days = $4,
		    last_active_date = $5, updated_at = NOW()
		WHERE user_id = $6`,
		newPoints, level, consecutiveDays, totalDays, today, userID,
	)
}

// calculateLevel 根据能量值计算等级
func calculateLevel(points int) int {
	switch {
	case points >= 5000:
		return 10
	case points >= 3000:
		return 9
	case points >= 2000:
		return 8
	case points >= 1500:
		return 7
	case points >= 1000:
		return 6
	case points >= 700:
		return 5
	case points >= 500:
		return 4
	case points >= 300:
		return 3
	case points >= 100:
		return 2
	default:
		return 1
	}
}
