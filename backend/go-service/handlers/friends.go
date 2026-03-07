package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/middleware"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
)

type FriendHandler struct {
	cfg *config.Config
}

func NewFriendHandler(cfg *config.Config) *FriendHandler {
	return &FriendHandler{cfg: cfg}
}

// GetPersonas 获取AI好友广场列表
// GET /personas
func (h *FriendHandler) GetPersonas(c *gin.Context) {
	userID := middleware.GetUserID(c)
	personalityType := c.Query("personality_type")

	query := `
		SELECT p.id, p.name, p.avatar_url, p.description, p.personality_type,
		       p.tags, p.unlock_type,
		       CASE WHEN uf.id IS NOT NULL THEN true ELSE false END as is_added
		FROM ai_personas p
		LEFT JOIN user_friends uf ON uf.persona_id = p.id AND uf.user_id = $1 AND uf.status = 0
		WHERE p.is_active = true`

	args := []interface{}{userID}
	argIndex := 2

	if personalityType != "" {
		query += fmt.Sprintf(" AND p.personality_type = $%d", argIndex)
		args = append(args, personalityType)
		argIndex++
	}

	query += " ORDER BY p.sort_order ASC"

	rows, err := database.DB.Query(query, args...)
	if err != nil {
		utils.ErrServer(c, "获取好友列表失败")
		return
	}
	defer rows.Close()

	type PersonaItem struct {
		PersonaID       int             `json:"persona_id"`
		Name            string          `json:"name"`
		AvatarURL       string          `json:"avatar_url"`
		Description     string          `json:"description"`
		PersonalityType string          `json:"personality_type"`
		Tags            json.RawMessage `json:"tags"`
		IsAdded         bool            `json:"is_added"`
		UnlockType      int16           `json:"unlock_type"`
	}

	list := make([]PersonaItem, 0)
	for rows.Next() {
		var item PersonaItem
		rows.Scan(&item.PersonaID, &item.Name, &item.AvatarURL, &item.Description,
			&item.PersonalityType, &item.Tags, &item.UnlockType, &item.IsAdded)
		list = append(list, item)
	}

	utils.Success(c, gin.H{"list": list})
}

// GetPersonaDetail 获取AI好友详情
// GET /personas/:persona_id
func (h *FriendHandler) GetPersonaDetail(c *gin.Context) {
	userID := middleware.GetUserID(c)
	personaID := c.Param("persona_id")

	var persona struct {
		ID              int
		Name            string
		AvatarURL       string
		PersonalityType string
		Description     string
		Tags            json.RawMessage
		Hobbies         json.RawMessage
		SampleDialogues json.RawMessage
		UnlockType      int16
	}

	err := database.DB.QueryRow(`
		SELECT id, name, avatar_url, personality_type, description, tags, hobbies, sample_dialogues, unlock_type
		FROM ai_personas WHERE id = $1 AND is_active = true`,
		personaID,
	).Scan(&persona.ID, &persona.Name, &persona.AvatarURL, &persona.PersonalityType,
		&persona.Description, &persona.Tags, &persona.Hobbies, &persona.SampleDialogues, &persona.UnlockType)
	if err != nil {
		utils.ErrNotFound(c, "好友不存在")
		return
	}

	// 检查是否已添加
	var isAdded bool
	err = database.DB.QueryRow(`
		SELECT EXISTS(SELECT 1 FROM user_friends WHERE user_id = $1 AND persona_id = $2 AND status = 0)`,
		userID, personaID,
	).Scan(&isAdded)

	// 如果已是好友，查询会话ID
	var conversationID string
	if isAdded {
		var convID int64
		cErr := database.DB.QueryRow(
			"SELECT id FROM conversations WHERE user_id = $1 AND persona_id = $2 AND status = 0",
			userID, personaID,
		).Scan(&convID)
		if cErr == nil {
			conversationID = fmt.Sprintf("%d", convID)
		}
	}

	utils.Success(c, gin.H{
		"persona_id":       persona.ID,
		"name":             persona.Name,
		"avatar_url":       persona.AvatarURL,
		"personality_type": persona.PersonalityType,
		"description":      persona.Description,
		"tags":             persona.Tags,
		"hobbies":          persona.Hobbies,
		"sample_dialogues": persona.SampleDialogues,
		"is_added":         isAdded,
		"conversation_id":  conversationID,
		"unlock_type":      persona.UnlockType,
	})
}

// AddFriend 添加AI好友
// POST /friends/add
func (h *FriendHandler) AddFriend(c *gin.Context) {
	userID := middleware.GetUserID(c)
	userType := middleware.GetUserType(c)

	var req struct {
		PersonaID int `json:"persona_id" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请求参数错误")
		return
	}

	// 验证角色是否存在且可解锁
	var unlockType int16
	var name, avatarURL string
	err := database.DB.QueryRow(
		"SELECT unlock_type, name, avatar_url FROM ai_personas WHERE id = $1 AND is_active = true",
		req.PersonaID,
	).Scan(&unlockType, &name, &avatarURL)
	if err != nil {
		utils.ErrNotFound(c, "好友不存在")
		return
	}

	// 检查解锁权限
	if unlockType == 1 && userType == 0 {
		utils.ErrForbidden(c, "注册后即可解锁更多AI好友")
		return
	}
	if unlockType == 2 {
		// TODO: 检查付费状态
		utils.ErrForbidden(c, "该好友需要付费解锁")
		return
	}

	// 检查是否已添加
	var exists bool
	database.DB.QueryRow(
		"SELECT EXISTS(SELECT 1 FROM user_friends WHERE user_id = $1 AND persona_id = $2 AND status = 0)",
		userID, req.PersonaID,
	).Scan(&exists)
	if exists {
		utils.ErrParam(c, "该好友已在你的列表中")
		return
	}

	// 添加好友
	friendID := utils.GenID()
	_, err = database.DB.Exec(`
		INSERT INTO user_friends (id, user_id, persona_id, status, created_at)
		VALUES ($1, $2, $3, 0, NOW())
		ON CONFLICT (user_id, persona_id) DO UPDATE SET status = 0`,
		friendID, userID, req.PersonaID,
	)
	if err != nil {
		utils.ErrServer(c, "添加好友失败")
		return
	}

	// 创建会话
	convID := utils.GenID()
	database.DB.Exec(`
		INSERT INTO conversations (id, user_id, persona_id, status, created_at)
		VALUES ($1, $2, $3, 0, NOW())
		ON CONFLICT (user_id, persona_id) DO UPDATE SET status = 0`,
		convID, userID, req.PersonaID,
	)

	// 查询实际的会话ID（可能是已存在的）
	database.DB.QueryRow(
		"SELECT id FROM conversations WHERE user_id = $1 AND persona_id = $2",
		userID, req.PersonaID,
	).Scan(&convID)

	// 发送破冰消息
	var greeting string
	database.DB.QueryRow("SELECT greeting FROM ai_personas WHERE id = $1", req.PersonaID).Scan(&greeting)
	if greeting != "" {
		msgID := utils.GenID()
		database.DB.Exec(`
			INSERT INTO messages (id, conversation_id, user_id, persona_id, sender_type, msg_type, content, created_at)
			VALUES ($1, $2, 0, $3, 1, 0, $4, NOW())`,
			msgID, convID, req.PersonaID, greeting,
		)
		database.DB.Exec(`
			UPDATE conversations SET last_message = $1, last_message_at = NOW(), unread_count = 1 WHERE id = $2`,
			utils.TruncateString(greeting, 30), convID,
		)
	}

	utils.SuccessWithMsg(c, "好友添加成功", gin.H{
		"friend_id":       fmt.Sprintf("%d", friendID),
		"conversation_id": fmt.Sprintf("%d", convID),
		"persona": gin.H{
			"id":         req.PersonaID,
			"name":       name,
			"avatar_url": avatarURL,
		},
	})
}

// GetFriends 获取我的好友列表（非PRD必须，但有用）
// GET /friends
func (h *FriendHandler) GetFriends(c *gin.Context) {
	userID := middleware.GetUserID(c)

	rows, err := database.DB.Query(`
		SELECT uf.id, p.id, p.name, p.avatar_url, p.personality_type, uf.is_pinned
		FROM user_friends uf
		JOIN ai_personas p ON uf.persona_id = p.id
		WHERE uf.user_id = $1 AND uf.status = 0
		ORDER BY uf.is_pinned DESC, uf.created_at ASC`,
		userID,
	)
	if err != nil {
		utils.ErrServer(c, "获取好友列表失败")
		return
	}
	defer rows.Close()

	type FriendItem struct {
		FriendID        string `json:"friend_id"`
		PersonaID       int    `json:"persona_id"`
		Name            string `json:"name"`
		AvatarURL       string `json:"avatar_url"`
		PersonalityType string `json:"personality_type"`
		IsPinned        bool   `json:"is_pinned"`
	}

	list := make([]FriendItem, 0)
	for rows.Next() {
		var (
			friendID  int64
			item      FriendItem
		)
		rows.Scan(&friendID, &item.PersonaID, &item.Name, &item.AvatarURL, &item.PersonalityType, &item.IsPinned)
		item.FriendID = fmt.Sprintf("%d", friendID)
		list = append(list, item)
	}

	utils.Success(c, gin.H{"list": list})
}

// 未使用但保留的sql import
var _ = sql.ErrNoRows
