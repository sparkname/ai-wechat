package handlers

import (
	"fmt"
	"strconv"
	"time"

	"ai-chat/database"
	"ai-chat/middleware"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
)

// ArticleHandler 文章处理器
type ArticleHandler struct{}

func NewArticleHandler() *ArticleHandler {
	return &ArticleHandler{}
}

// GetArticles 获取文章列表
// GET /articles?tab=hot|follow&page=1&page_size=20
func (h *ArticleHandler) GetArticles(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))
	tab := c.DefaultQuery("tab", "hot")

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 50 {
		pageSize = 20
	}
	offset := (page - 1) * pageSize
	userID := middleware.GetUserID(c)

	type ArticleItem struct {
		ID           string `json:"id"`
		Title        string `json:"title"`
		Content      string `json:"content"`
		CoverEmoji   string `json:"cover_emoji"`
		Category     string `json:"category"`
		LikesCount   int    `json:"likes_count"`
		AuthorID     string `json:"author_id"`
		AuthorName   string `json:"author_name"`
		AuthorAvatar string `json:"author_avatar"`
		IsLiked      bool   `json:"is_liked"`
		IsFollowed   bool   `json:"is_followed"`
		CreatedAt    string `json:"created_at"`
	}

	articles := make([]ArticleItem, 0)

	if tab == "follow" && userID > 0 {
		rows, err := database.DB.Query(`
			SELECT a.id, a.title, a.content, a.cover_emoji, a.category, a.likes_count,
			       a.user_id, COALESCE(u.nickname, 'AI陪聊'), COALESCE(u.avatar_url, ''), a.created_at,
			       EXISTS(SELECT 1 FROM article_likes al WHERE al.article_id = a.id AND al.user_id = $1) as is_liked
			FROM articles a
			LEFT JOIN users u ON u.id = a.user_id
			JOIN user_follows uf ON uf.followed_id = a.user_id AND uf.follower_id = $1
			WHERE a.status = 0
			ORDER BY a.created_at DESC
			LIMIT $2 OFFSET $3`, userID, pageSize, offset)
		if err != nil {
			utils.Success(c, gin.H{"articles": articles, "page": page, "has_more": false})
			return
		}
		defer rows.Close()

		for rows.Next() {
			var a ArticleItem
			var authorID int64
			var createdAt time.Time
			if err := rows.Scan(&a.ID, &a.Title, &a.Content, &a.CoverEmoji, &a.Category,
				&a.LikesCount, &authorID, &a.AuthorName, &a.AuthorAvatar, &createdAt, &a.IsLiked); err != nil {
				continue
			}
			a.AuthorID = fmt.Sprintf("%d", authorID)
			a.IsFollowed = true
			a.CreatedAt = createdAt.Format(time.RFC3339)
			articles = append(articles, a)
		}
	} else {
		rows, err := database.DB.Query(`
			SELECT a.id, a.title, a.content, a.cover_emoji, a.category, a.likes_count,
			       a.user_id, COALESCE(u.nickname, 'AI陪聊'), COALESCE(u.avatar_url, ''), a.created_at,
			       EXISTS(SELECT 1 FROM article_likes al WHERE al.article_id = a.id AND al.user_id = $1) as is_liked,
			       EXISTS(SELECT 1 FROM user_follows uf WHERE uf.followed_id = a.user_id AND uf.follower_id = $1) as is_followed
			FROM articles a
			LEFT JOIN users u ON u.id = a.user_id
			WHERE a.status = 0
			ORDER BY a.likes_count DESC, a.created_at DESC
			LIMIT $2 OFFSET $3`, userID, pageSize, offset)
		if err != nil {
			utils.Success(c, gin.H{"articles": articles, "page": page, "has_more": false})
			return
		}
		defer rows.Close()

		for rows.Next() {
			var a ArticleItem
			var authorID int64
			var createdAt time.Time
			if err := rows.Scan(&a.ID, &a.Title, &a.Content, &a.CoverEmoji, &a.Category,
				&a.LikesCount, &authorID, &a.AuthorName, &a.AuthorAvatar, &createdAt,
				&a.IsLiked, &a.IsFollowed); err != nil {
				continue
			}
			a.AuthorID = fmt.Sprintf("%d", authorID)
			a.CreatedAt = createdAt.Format(time.RFC3339)
			articles = append(articles, a)
		}
	}

	utils.Success(c, gin.H{
		"articles": articles,
		"page":     page,
		"has_more": len(articles) >= pageSize,
	})
}

// GetArticleDetail 获取文章详情
// GET /articles/:article_id
func (h *ArticleHandler) GetArticleDetail(c *gin.Context) {
	articleID := c.Param("article_id")
	userID := middleware.GetUserID(c)

	var id int64
	var title, content, coverEmoji, category string
	var likesCount int
	var authorID int64
	var authorName, authorAvatar string
	var createdAt time.Time

	err := database.DB.QueryRow(`
		SELECT a.id, a.title, a.content, a.cover_emoji, a.category, a.likes_count,
		       a.user_id, COALESCE(u.nickname, 'AI陪聊'), COALESCE(u.avatar_url, ''), a.created_at
		FROM articles a
		LEFT JOIN users u ON u.id = a.user_id
		WHERE a.id = $1 AND a.status = 0`, articleID).Scan(
		&id, &title, &content, &coverEmoji, &category, &likesCount,
		&authorID, &authorName, &authorAvatar, &createdAt)
	if err != nil {
		utils.ErrNotFound(c, "文章不存在")
		return
	}

	isLiked := false
	isFollowed := false
	if userID > 0 {
		database.DB.QueryRow(
			"SELECT EXISTS(SELECT 1 FROM article_likes WHERE article_id = $1 AND user_id = $2)",
			id, userID).Scan(&isLiked)
		database.DB.QueryRow(
			"SELECT EXISTS(SELECT 1 FROM user_follows WHERE followed_id = $1 AND follower_id = $2)",
			authorID, userID).Scan(&isFollowed)
	}

	utils.Success(c, gin.H{
		"id":            fmt.Sprintf("%d", id),
		"title":         title,
		"content":       content,
		"cover_emoji":   coverEmoji,
		"category":      category,
		"likes_count":   likesCount,
		"author_id":     fmt.Sprintf("%d", authorID),
		"author_name":   authorName,
		"author_avatar": authorAvatar,
		"is_liked":      isLiked,
		"is_followed":   isFollowed,
		"created_at":    createdAt.Format(time.RFC3339),
	})
}

// CreateArticle 发布文章
// POST /articles
func (h *ArticleHandler) CreateArticle(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.ErrUnauthorized(c, "请先登录")
		return
	}

	var req struct {
		Title      string `json:"title" binding:"required"`
		Content    string `json:"content" binding:"required"`
		CoverEmoji string `json:"cover_emoji"`
		Category   string `json:"category"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请填写标题和内容")
		return
	}

	if len([]rune(req.Title)) > 200 {
		utils.ErrParam(c, "标题不能超过200字")
		return
	}
	if req.CoverEmoji == "" {
		req.CoverEmoji = "📝"
	}

	articleID := utils.GenID()
	_, err := database.DB.Exec(`
		INSERT INTO articles (id, user_id, title, content, cover_emoji, category, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
		articleID, userID, req.Title, req.Content, req.CoverEmoji, req.Category)
	if err != nil {
		utils.ErrServer(c, "发布失败")
		return
	}

	utils.SuccessWithMsg(c, "发布成功", gin.H{
		"article_id": fmt.Sprintf("%d", articleID),
	})
}

// LikeArticle 点赞文章
// POST /articles/:article_id/like
func (h *ArticleHandler) LikeArticle(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.ErrUnauthorized(c, "请先登录")
		return
	}
	articleID := c.Param("article_id")

	likeID := utils.GenID()
	result, err := database.DB.Exec(`
		INSERT INTO article_likes (id, article_id, user_id, created_at)
		VALUES ($1, $2, $3, NOW())
		ON CONFLICT (article_id, user_id) DO NOTHING`,
		likeID, articleID, userID)
	if err != nil {
		utils.ErrServer(c, "操作失败")
		return
	}

	if affected, _ := result.RowsAffected(); affected > 0 {
		database.DB.Exec("UPDATE articles SET likes_count = likes_count + 1, updated_at = NOW() WHERE id = $1", articleID)
	}

	utils.SuccessWithMsg(c, "已点赞", nil)
}

// UnlikeArticle 取消点赞
// DELETE /articles/:article_id/like
func (h *ArticleHandler) UnlikeArticle(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.ErrUnauthorized(c, "请先登录")
		return
	}
	articleID := c.Param("article_id")

	result, err := database.DB.Exec(
		"DELETE FROM article_likes WHERE article_id = $1 AND user_id = $2",
		articleID, userID)
	if err != nil {
		utils.ErrServer(c, "操作失败")
		return
	}

	if affected, _ := result.RowsAffected(); affected > 0 {
		database.DB.Exec(
			"UPDATE articles SET likes_count = GREATEST(likes_count - 1, 0), updated_at = NOW() WHERE id = $1",
			articleID)
	}

	utils.SuccessWithMsg(c, "已取消点赞", nil)
}

// FollowUser 关注用户
// POST /articles/follow
func (h *ArticleHandler) FollowUser(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.ErrUnauthorized(c, "请先登录")
		return
	}

	var req struct {
		FollowedID string `json:"followed_id" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "参数错误")
		return
	}

	followedID, _ := strconv.ParseInt(req.FollowedID, 10, 64)
	if followedID == userID {
		utils.ErrParam(c, "不能关注自己")
		return
	}

	followID := utils.GenID()
	database.DB.Exec(`
		INSERT INTO user_follows (id, follower_id, followed_id, created_at)
		VALUES ($1, $2, $3, NOW())
		ON CONFLICT (follower_id, followed_id) DO NOTHING`,
		followID, userID, followedID)

	utils.SuccessWithMsg(c, "已关注", nil)
}

// UnfollowUser 取消关注
// DELETE /articles/follow
func (h *ArticleHandler) UnfollowUser(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.ErrUnauthorized(c, "请先登录")
		return
	}

	var req struct {
		FollowedID string `json:"followed_id" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "参数错误")
		return
	}

	database.DB.Exec(
		"DELETE FROM user_follows WHERE follower_id = $1 AND followed_id = $2",
		userID, req.FollowedID)

	utils.SuccessWithMsg(c, "已取消关注", nil)
}

// --- Topic Handlers ---

// CreateTopic 发布话题
// POST /discover/topics
func (h *ArticleHandler) CreateTopic(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == 0 {
		utils.ErrUnauthorized(c, "请先登录")
		return
	}

	var req struct {
		Title    string `json:"title" binding:"required"`
		Content  string `json:"content"`
		Category string `json:"category"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ErrParam(c, "请填写话题标题")
		return
	}

	if len([]rune(req.Title)) > 200 {
		utils.ErrParam(c, "标题不能超过200字")
		return
	}

	topicID := utils.GenID()
	_, err := database.DB.Exec(`
		INSERT INTO user_topics (id, user_id, title, content, category, created_at)
		VALUES ($1, $2, $3, $4, $5, NOW())`,
		topicID, userID, req.Title, req.Content, req.Category)
	if err != nil {
		utils.ErrServer(c, "发布失败")
		return
	}

	utils.SuccessWithMsg(c, "话题发布成功", gin.H{
		"topic_id": fmt.Sprintf("%d", topicID),
	})
}

// GetUserTopics 获取用户发布的话题列表
// GET /discover/topics?category=xxx&page=1
func (h *ArticleHandler) GetUserTopics(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))
	category := c.DefaultQuery("category", "")

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 50 {
		pageSize = 20
	}
	offset := (page - 1) * pageSize

	type TopicItem struct {
		ID        string `json:"topic_id"`
		Title     string `json:"title"`
		Content   string `json:"content"`
		Category  string `json:"category"`
		Author    string `json:"author_name"`
		Likes     int    `json:"likes_count"`
		CreatedAt string `json:"created_at"`
	}

	topics := make([]TopicItem, 0)
	var rows interface{ Next() bool }
	var err error

	if category != "" {
		r, e := database.DB.Query(`
			SELECT t.id, t.title, t.content, t.category, COALESCE(u.nickname, '匿名'), t.likes_count, t.created_at
			FROM user_topics t
			LEFT JOIN users u ON u.id = t.user_id
			WHERE t.status = 0 AND t.category = $1
			ORDER BY t.created_at DESC
			LIMIT $2 OFFSET $3`, category, pageSize, offset)
		rows = r
		err = e
	} else {
		r, e := database.DB.Query(`
			SELECT t.id, t.title, t.content, t.category, COALESCE(u.nickname, '匿名'), t.likes_count, t.created_at
			FROM user_topics t
			LEFT JOIN users u ON u.id = t.user_id
			WHERE t.status = 0
			ORDER BY t.created_at DESC
			LIMIT $2 OFFSET $3`, pageSize, offset)
		rows = r
		err = e
	}

	if err != nil {
		utils.Success(c, gin.H{"topics": topics, "page": page, "has_more": false})
		return
	}

	type scannable interface {
		Next() bool
		Scan(dest ...interface{}) error
	}

	scanner := rows.(scannable)
	defer func() {
		if c, ok := rows.(interface{ Close() error }); ok {
			c.Close()
		}
	}()

	for scanner.Next() {
		var t TopicItem
		var createdAt time.Time
		if err := scanner.Scan(&t.ID, &t.Title, &t.Content, &t.Category, &t.Author, &t.Likes, &createdAt); err != nil {
			continue
		}
		t.CreatedAt = createdAt.Format(time.RFC3339)
		topics = append(topics, t)
	}

	utils.Success(c, gin.H{
		"topics":   topics,
		"page":     page,
		"has_more": len(topics) >= pageSize,
	})
}

// --- System Notification Handlers ---

// GetSystemNotifications 获取系统通知
// GET /system/notifications
func (h *ArticleHandler) GetSystemNotifications(c *gin.Context) {
	userID := middleware.GetUserID(c)

	type NotifItem struct {
		ID        string `json:"id"`
		Title     string `json:"title"`
		Content   string `json:"content"`
		Type      string `json:"notification_type"`
		IsRead    bool   `json:"is_read"`
		CreatedAt string `json:"created_at"`
	}

	notifs := make([]NotifItem, 0)

	rows, err := database.DB.Query(`
		SELECT id, title, content, notification_type, is_read, created_at
		FROM system_notifications
		WHERE user_id = $1 OR user_id IS NULL
		ORDER BY created_at DESC
		LIMIT 50`, userID)
	if err != nil {
		utils.Success(c, gin.H{"notifications": notifs})
		return
	}
	defer rows.Close()

	for rows.Next() {
		var n NotifItem
		var createdAt time.Time
		if err := rows.Scan(&n.ID, &n.Title, &n.Content, &n.Type, &n.IsRead, &createdAt); err != nil {
			continue
		}
		n.CreatedAt = createdAt.Format(time.RFC3339)
		notifs = append(notifs, n)
	}

	utils.Success(c, gin.H{"notifications": notifs})
}

// MarkNotificationRead 标记通知已读
// POST /system/notifications/read
func (h *ArticleHandler) MarkNotificationRead(c *gin.Context) {
	userID := middleware.GetUserID(c)

	database.DB.Exec(
		"UPDATE system_notifications SET is_read = TRUE WHERE user_id = $1 OR user_id IS NULL",
		userID)

	utils.SuccessWithMsg(c, "已标记已读", nil)
}
