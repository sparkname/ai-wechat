package models

import (
	"database/sql"
	"encoding/json"
	"time"
)

// User 用户主表
type User struct {
	ID           int64          `json:"id" db:"id"`
	Phone        sql.NullString `json:"-" db:"phone"`
	PhoneHash    sql.NullString `json:"-" db:"phone_hash"`
	Nickname     string         `json:"nickname" db:"nickname"`
	AvatarURL    string         `json:"avatar_url" db:"avatar_url"`
	Signature    string         `json:"signature" db:"signature"`
	UserType     int16          `json:"user_type" db:"user_type"`        // 0=游客, 1=注册, 2=付费
	Status       int16          `json:"status" db:"status"`              // 0=正常, 1=注销冷静期, 2=已注销
	DeactivateAt sql.NullTime   `json:"deactivate_at,omitempty" db:"deactivate_at"`
	DeviceID     sql.NullString `json:"device_id,omitempty" db:"device_id"`
	LastLoginAt  sql.NullTime   `json:"last_login_at,omitempty" db:"last_login_at"`
	CreatedAt    time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at" db:"updated_at"`
}

// UserAuthBinding 用户认证绑定
type UserAuthBinding struct {
	ID        int64           `json:"id" db:"id"`
	UserID    int64           `json:"user_id" db:"user_id"`
	AuthType  string          `json:"auth_type" db:"auth_type"`
	AuthID    string          `json:"auth_id" db:"auth_id"`
	AuthData  json.RawMessage `json:"auth_data" db:"auth_data"`
	CreatedAt time.Time       `json:"created_at" db:"created_at"`
}

// AIPersona AI好友人设
type AIPersona struct {
	ID              int             `json:"persona_id" db:"id"`
	Name            string          `json:"name" db:"name"`
	AvatarURL       string          `json:"avatar_url" db:"avatar_url"`
	PersonalityType string          `json:"personality_type" db:"personality_type"`
	Description     string          `json:"description" db:"description"`
	SystemPrompt    string          `json:"-" db:"system_prompt"`
	Config          json.RawMessage `json:"-" db:"config"`
	Greeting        string          `json:"greeting,omitempty" db:"greeting"`
	SampleDialogues json.RawMessage `json:"sample_dialogues,omitempty" db:"sample_dialogues"`
	Tags            json.RawMessage `json:"tags,omitempty" db:"tags"`
	Hobbies         json.RawMessage `json:"hobbies,omitempty" db:"hobbies"`
	IsDefault       bool            `json:"is_default" db:"is_default"`
	UnlockType      int16           `json:"unlock_type" db:"unlock_type"`
	SortOrder       int16           `json:"-" db:"sort_order"`
	IsActive        bool            `json:"-" db:"is_active"`
	CreatedAt       time.Time       `json:"-" db:"created_at"`
}

// UserFriend 用户好友关系
type UserFriend struct {
	ID        int64        `json:"id" db:"id"`
	UserID    int64        `json:"user_id" db:"user_id"`
	PersonaID int          `json:"persona_id" db:"persona_id"`
	IsPinned  bool         `json:"is_pinned" db:"is_pinned"`
	Status    int16        `json:"status" db:"status"`
	PinnedAt  sql.NullTime `json:"pinned_at,omitempty" db:"pinned_at"`
	CreatedAt time.Time    `json:"created_at" db:"created_at"`
}

// Conversation 会话
type Conversation struct {
	ID            int64        `json:"conversation_id" db:"id"`
	UserID        int64        `json:"user_id" db:"user_id"`
	PersonaID     int          `json:"persona_id" db:"persona_id"`
	LastMessage   string       `json:"last_message" db:"last_message"`
	LastMessageAt sql.NullTime `json:"last_message_at" db:"last_message_at"`
	UnreadCount   int          `json:"unread_count" db:"unread_count"`
	Status        int16        `json:"status" db:"status"`
	CreatedAt     time.Time    `json:"created_at" db:"created_at"`
}

// Message 消息
type Message struct {
	ID             int64          `json:"msg_id" db:"id"`
	ConversationID int64          `json:"conversation_id" db:"conversation_id"`
	UserID         int64          `json:"user_id,omitempty" db:"user_id"`
	PersonaID      sql.NullInt32  `json:"persona_id,omitempty" db:"persona_id"`
	SenderType     int16          `json:"sender_type" db:"sender_type"`    // 0=用户, 1=AI, 2=系统
	MsgType        int16          `json:"msg_type" db:"msg_type"`          // 0=文字, 1=图片, 2=系统提示
	Content        string         `json:"content" db:"content"`
	MediaURL       sql.NullString `json:"media_url,omitempty" db:"media_url"`
	Status         int16          `json:"status" db:"status"`
	CreatedAt      time.Time      `json:"created_at" db:"created_at"`
}

// UserProfile 用户画像
type UserProfile struct {
	ID              int64           `json:"id" db:"id"`
	UserID          int64           `json:"user_id" db:"user_id"`
	ProfileTags     json.RawMessage `json:"profile_tags" db:"profile_tags"`
	LastExtractedAt sql.NullTime    `json:"last_extracted_at" db:"last_extracted_at"`
	UpdatedAt       time.Time       `json:"updated_at" db:"updated_at"`
}

// UserQuota 每日额度
type UserQuota struct {
	ID         int64        `json:"id" db:"id"`
	UserID     int64        `json:"user_id" db:"user_id"`
	QuotaDate  time.Time    `json:"quota_date" db:"quota_date"`
	TotalQuota int          `json:"total_quota" db:"total_quota"`
	UsedCount  int          `json:"used_count" db:"used_count"`
	ResetAt    sql.NullTime `json:"reset_at" db:"reset_at"`
}

// UserEnergy 用户能量值
type UserEnergy struct {
	ID              int64        `json:"id" db:"id"`
	UserID          int64        `json:"user_id" db:"user_id"`
	EnergyPoints    int          `json:"energy_points" db:"energy_points"`
	Level           int          `json:"level" db:"level"`
	ConsecutiveDays int          `json:"consecutive_days" db:"consecutive_days"`
	TotalDays       int          `json:"total_days" db:"total_days"`
	LastActiveDate  sql.NullTime `json:"last_active_date" db:"last_active_date"`
	UpdatedAt       time.Time    `json:"updated_at" db:"updated_at"`
}

// NotificationSetting 通知设置
type NotificationSetting struct {
	ID               int64     `json:"id" db:"id"`
	UserID           int64     `json:"user_id" db:"user_id"`
	CarePushEnabled  bool      `json:"care_push_enabled" db:"care_push_enabled"`
	TopicPushEnabled bool      `json:"topic_push_enabled" db:"topic_push_enabled"`
	DNDStart         string    `json:"dnd_start" db:"dnd_start"`
	DNDEnd           string    `json:"dnd_end" db:"dnd_end"`
	UpdatedAt        time.Time `json:"updated_at" db:"updated_at"`
}

// PushRecord 推送记录
type PushRecord struct {
	ID          int64          `json:"id" db:"id"`
	UserID      int64          `json:"user_id" db:"user_id"`
	PersonaID   sql.NullInt32  `json:"persona_id" db:"persona_id"`
	PushType    string         `json:"push_type" db:"push_type"`
	Content     string         `json:"content" db:"content"`
	Status      int16          `json:"status" db:"status"`
	ScheduledAt sql.NullTime   `json:"scheduled_at" db:"scheduled_at"`
	SentAt      sql.NullTime   `json:"sent_at" db:"sent_at"`
}
