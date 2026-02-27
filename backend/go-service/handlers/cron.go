package handlers

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"time"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/utils"

	"github.com/robfig/cron/v3"
)

type CronService struct {
	cfg  *config.Config
	cron *cron.Cron
}

func NewCronService(cfg *config.Config) *CronService {
	return &CronService{
		cfg:  cfg,
		cron: cron.New(cron.WithLocation(time.FixedZone("CST", 8*3600))), // UTC+8
	}
}

// Start 启动定时任务
func (s *CronService) Start() {
	// 每日00:00 重置用户对话额度 (UTC+8)
	s.cron.AddFunc("0 0 * * *", s.resetDailyQuotas)

	// 每小时检查主动关怀消息
	s.cron.AddFunc("0 * * * *", s.checkProactiveMessages)

	// 每日03:00 清理过期数据
	s.cron.AddFunc("0 3 * * *", s.cleanupExpiredData)

	// 每日03:30 处理到期注销账户
	s.cron.AddFunc("30 3 * * *", s.processDeactivatedAccounts)

	s.cron.Start()
	log.Println("[Cron] Scheduled tasks started (UTC+8)")
}

// Stop 停止定时任务
func (s *CronService) Stop() {
	s.cron.Stop()
	log.Println("[Cron] Scheduled tasks stopped")
}

// resetDailyQuotas 每日额度重置
func (s *CronService) resetDailyQuotas() {
	log.Println("[Cron] Starting daily quota reset...")
	today := time.Now().Format("2006-01-02")

	// 为所有活跃用户创建今日额度记录
	rows, err := database.DB.Query(`
		SELECT id, user_type FROM users WHERE status = 0`,
	)
	if err != nil {
		log.Printf("[Cron] Failed to query users: %v", err)
		return
	}
	defer rows.Close()

	count := 0
	for rows.Next() {
		var userID int64
		var userType int16
		rows.Scan(&userID, &userType)

		totalQuota := 100
		if userType == 0 {
			totalQuota = 20
		}

		database.DB.Exec(`
			INSERT INTO user_quotas (id, user_id, quota_date, total_quota, used_count, reset_at)
			VALUES ($1, $2, $3, $4, 0, NOW())
			ON CONFLICT (user_id, quota_date) DO UPDATE SET total_quota = $4, used_count = 0, reset_at = NOW()`,
			utils.GenID(), userID, today, totalQuota,
		)

		// 同步更新Redis
		ctx := context.Background()
		quotaKey := fmt.Sprintf("quota:%d:%s", userID, today)
		database.RDB.HSet(ctx, quotaKey, "total", totalQuota, "used", 0)
		database.RDB.Expire(ctx, quotaKey, 26*time.Hour)

		count++
	}

	log.Printf("[Cron] Daily quota reset completed: %d users", count)
}

// checkProactiveMessages 检查并发送主动关怀消息
func (s *CronService) checkProactiveMessages() {
	log.Println("[Cron] Checking proactive messages...")
	ctx := context.Background()

	// 查找超过24小时未活跃且开启了关怀推送的用户
	rows, err := database.DB.Query(`
		SELECT u.id, uf.persona_id, p.name
		FROM users u
		JOIN user_friends uf ON uf.user_id = u.id AND uf.status = 0
		JOIN ai_personas p ON uf.persona_id = p.id
		JOIN notification_settings ns ON ns.user_id = u.id AND ns.care_push_enabled = true
		WHERE u.status = 0
		AND u.last_login_at < NOW() - INTERVAL '24 hours'
		AND u.last_login_at > NOW() - INTERVAL '72 hours'
		ORDER BY u.last_login_at DESC`,
	)
	if err != nil {
		log.Printf("[Cron] Failed to query inactive users: %v", err)
		return
	}
	defer rows.Close()

	count := 0
	for rows.Next() {
		var userID int64
		var personaID int
		var personaName string
		rows.Scan(&userID, &personaID, &personaName)

		// 防重：检查今日是否已发送
		proactiveKey := fmt.Sprintf("proactive:%d", userID)
		if database.RDB.Exists(ctx, proactiveKey).Val() > 0 {
			continue
		}

		// 检查免打扰时段
		var dndStart, dndEnd string
		database.DB.QueryRow(`
			SELECT dnd_start::text, dnd_end::text FROM notification_settings WHERE user_id = $1`,
			userID,
		).Scan(&dndStart, &dndEnd)

		now := time.Now()
		currentTime := now.Format("15:04")
		if dndStart != "" && dndEnd != "" {
			dndS := dndStart[:5]
			dndE := dndEnd[:5]
			if currentTime >= dndS || currentTime <= dndE {
				continue // 免打扰时段内跳过
			}
		}

		// 生成关怀消息
		careMessages := []string{
			fmt.Sprintf("好久没聊了，%s想你了～ 最近怎么样？", personaName),
			fmt.Sprintf("嗨～ %s来找你啦！今天过得开心吗？", personaName),
			fmt.Sprintf("好像有段时间没见你了，%s有点想你呢 ☀️", personaName),
		}
		msgContent := careMessages[now.Unix()%int64(len(careMessages))]

		// 记录推送
		database.DB.Exec(`
			INSERT INTO push_records (id, user_id, persona_id, push_type, content, status, scheduled_at, sent_at)
			VALUES ($1, $2, $3, 'proactive_care', $4, 1, NOW(), NOW())`,
			utils.GenID(), userID, personaID, msgContent,
		)

		// 写入消息到对应会话
		var convID int64
		err := database.DB.QueryRow(`
			SELECT id FROM conversations WHERE user_id = $1 AND persona_id = $2 AND status = 0`,
			userID, personaID,
		).Scan(&convID)
		if err == nil {
			msgID := utils.GenID()
			database.DB.Exec(`
				INSERT INTO messages (id, conversation_id, user_id, persona_id, sender_type, msg_type, content, created_at)
				VALUES ($1, $2, 0, $3, 1, 0, $4, NOW())`,
				msgID, convID, personaID, msgContent,
			)
			database.DB.Exec(`
				UPDATE conversations SET last_message = $1, last_message_at = NOW(), unread_count = unread_count + 1
				WHERE id = $2`,
				utils.TruncateString(msgContent, 30), convID,
			)
		}

		// 设置已发送标记（24小时防重）
		database.RDB.Set(ctx, proactiveKey, "sent", 24*time.Hour)

		// TODO: 调用极光推送API发送通知

		count++
	}

	log.Printf("[Cron] Proactive messages sent: %d", count)
}

// cleanupExpiredData 清理过期数据
func (s *CronService) cleanupExpiredData() {
	log.Println("[Cron] Starting expired data cleanup...")

	// 清理过期的验证码（Redis自动过期，此处清理DB中的）
	// 清理超过90天的已归档会话
	result, _ := database.DB.Exec(`
		DELETE FROM messages WHERE conversation_id IN (
			SELECT id FROM conversations WHERE status = 1 AND created_at < NOW() - INTERVAL '90 days'
		)`,
	)
	affected, _ := result.RowsAffected()
	log.Printf("[Cron] Cleaned up %d archived messages", affected)

	// 清理过期额度记录（保留最近30天）
	result, _ = database.DB.Exec(`
		DELETE FROM user_quotas WHERE quota_date < NOW() - INTERVAL '30 days'`,
	)
	affected, _ = result.RowsAffected()
	log.Printf("[Cron] Cleaned up %d expired quota records", affected)

	log.Println("[Cron] Expired data cleanup completed")
}

// processDeactivatedAccounts 处理到期注销账户
func (s *CronService) processDeactivatedAccounts() {
	log.Println("[Cron] Processing deactivated accounts...")

	rows, err := database.DB.Query(`
		SELECT id FROM users
		WHERE status = 1 AND deactivate_at < NOW() - INTERVAL '7 days'`,
	)
	if err != nil {
		log.Printf("[Cron] Failed to query deactivated accounts: %v", err)
		return
	}
	defer rows.Close()

	count := 0
	for rows.Next() {
		var userID int64
		rows.Scan(&userID)

		// 彻底删除用户数据
		s.permanentlyDeleteUser(userID)
		count++
	}

	log.Printf("[Cron] Processed %d deactivated accounts", count)
}

// permanentlyDeleteUser 永久删除用户所有数据
func (s *CronService) permanentlyDeleteUser(userID int64) {
	log.Printf("[Cron] Permanently deleting user %d...", userID)

	// 删除顺序：子表 → 主表
	tables := []string{
		"messages",           // 通过conversation关联
		"conversations",
		"user_friends",
		"user_profiles",
		"user_quotas",
		"user_energy",
		"notification_settings",
		"push_records",
		"user_auth_bindings",
	}

	for _, table := range tables {
		_, err := database.DB.Exec(
			fmt.Sprintf("DELETE FROM %s WHERE user_id = $1", table),
			userID,
		)
		if err != nil {
			log.Printf("[Cron] Failed to delete from %s for user %d: %v", table, userID, err)
		}
	}

	// 删除用户主表记录
	database.DB.Exec("DELETE FROM users WHERE id = $1", userID)

	// 清理Redis缓存
	ctx := context.Background()
	database.RDB.Del(ctx, fmt.Sprintf("auth:token:%d", userID))
	database.RDB.Del(ctx, fmt.Sprintf("online:%d", userID))
	database.RDB.Del(ctx, fmt.Sprintf("profile:%d", userID))

	log.Printf("[Cron] User %d permanently deleted", userID)
}

// 保留sql.NullString导入
var _ = sql.NullString{}
