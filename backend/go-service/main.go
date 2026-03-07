package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/handlers"
	"ai-chat/middleware"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
)

func main() {
	// 加载配置
	cfg := config.Load()

	// 初始化数据库
	if err := database.InitDB(&cfg.DB); err != nil {
		log.Fatalf("Failed to init PostgreSQL: %v", err)
	}
	defer database.DB.Close()

	// 初始化Redis
	if err := database.InitRedis(&cfg.Redis); err != nil {
		log.Fatalf("Failed to init Redis: %v", err)
	}
	defer database.RDB.Close()

	// 初始化RabbitMQ
	if err := database.InitRabbitMQ(&cfg.RabbitMQ); err != nil {
		log.Fatalf("Failed to init RabbitMQ: %v", err)
	}
	defer database.RabbitConn.Close()
	defer database.RabbitChannel.Close()

	// 初始化Snowflake
	if err := initSnowflake(); err != nil {
		log.Fatalf("Failed to init Snowflake: %v", err)
	}

	// 启动RabbitMQ消费者
	go startChatResponseConsumer(cfg)

	// 启动定时任务
	cronService := handlers.NewCronService(cfg)
	cronService.Start()
	defer cronService.Stop()

	// 设置Gin模式
	if cfg.Server.Mode == "release" {
		gin.SetMode(gin.ReleaseMode)
	}

	// 创建路由
	router := setupRouter(cfg)

	// 启动HTTP服务
	server := &http.Server{
		Addr:         ":" + cfg.Server.Port,
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Printf("Server starting on :%s (mode=%s)", cfg.Server.Port, cfg.Server.Mode)
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server error: %v", err)
		}
	}()

	// 优雅关闭
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down server...")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		log.Fatalf("Server forced to shutdown: %v", err)
	}
	log.Println("Server exited gracefully")
}

func setupRouter(cfg *config.Config) *gin.Engine {
	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(middleware.CORSMiddleware())
	r.Use(middleware.LoggerMiddleware())

	// 初始化Handler
	authHandler := handlers.NewAuthHandler(cfg)
	chatHandler := handlers.NewChatHandler(cfg)
	friendHandler := handlers.NewFriendHandler(cfg)
	userHandler := handlers.NewUserHandler(cfg)
	discoverHandler := handlers.NewDiscoverHandler(cfg)
	uploadHandler := handlers.NewUploadHandler(cfg)
	systemHandler := handlers.NewSystemHandler(cfg)
	wsHandler := handlers.NewWSHandler(cfg)
	articleHandler := handlers.NewArticleHandler()

	// ---- API路由 ----
	api := r.Group("/api/v1")
	{
		// --- 认证模块 ---
		auth := api.Group("/auth")
		{
			auth.POST("/sms/send", middleware.RateLimitMiddleware(), authHandler.SendSMS)
			auth.POST("/sms/login", authHandler.SMSLogin)
			auth.POST("/wechat/login", authHandler.WeChatLogin)
			auth.POST("/guest/enter", authHandler.GuestEnter)
			auth.POST("/token/refresh", authHandler.RefreshToken)
		}

		// --- 对话模块 (需登录) ---
		chat := api.Group("/chat", middleware.AuthMiddleware(&cfg.JWT))
		{
			chat.GET("/conversations", chatHandler.GetConversations)
			chat.GET("/conversations/:conversation_id/messages", chatHandler.GetMessages)
			chat.POST("/conversations/:conversation_id/send", chatHandler.SendMessage)
			chat.PUT("/conversations/:conversation_id/pin", chatHandler.PinConversation)
			chat.DELETE("/conversations/:conversation_id", chatHandler.DeleteConversation)
			chat.DELETE("/messages/:msg_id", chatHandler.DeleteMessage)
			chat.POST("/conversations/:conversation_id/read", chatHandler.MarkRead)
		}

		// --- 好友模块 ---
		friends := api.Group("/friends")
		{
			friends.GET("/personas", middleware.OptionalAuthMiddleware(&cfg.JWT), friendHandler.GetPersonas)
			friends.GET("/personas/:persona_id", middleware.OptionalAuthMiddleware(&cfg.JWT), friendHandler.GetPersonaDetail)
			friends.POST("/add", middleware.AuthMiddleware(&cfg.JWT), friendHandler.AddFriend)
			friends.GET("/list", middleware.AuthMiddleware(&cfg.JWT), friendHandler.GetFriends)
		}

		// --- 用户模块 (需登录) ---
		user := api.Group("/user", middleware.AuthMiddleware(&cfg.JWT))
		{
			user.GET("/profile", userHandler.GetProfile)
			user.PUT("/profile", middleware.RegisteredOnlyMiddleware(), userHandler.UpdateProfile)
			user.POST("/avatar/upload", middleware.RegisteredOnlyMiddleware(), userHandler.UploadAvatar)
			user.GET("/stats", userHandler.GetStats)
			user.GET("/notifications/settings", userHandler.GetNotificationSettings)
			user.PUT("/notifications/settings", userHandler.UpdateNotificationSettings)
			user.POST("/deactivate", middleware.RegisteredOnlyMiddleware(), userHandler.Deactivate)
			user.POST("/deactivate/cancel", middleware.RegisteredOnlyMiddleware(), userHandler.CancelDeactivate)
		}

		// --- 发现模块 ---
		discover := api.Group("/discover")
		{
			discover.GET("/daily-topics", middleware.OptionalAuthMiddleware(&cfg.JWT), discoverHandler.GetDailyTopics)
			discover.POST("/topics", middleware.AuthMiddleware(&cfg.JWT), articleHandler.CreateTopic)
			discover.GET("/topics", middleware.OptionalAuthMiddleware(&cfg.JWT), articleHandler.GetUserTopics)
		}

		// --- 文章模块 ---
		articles := api.Group("/articles")
		{
			articles.GET("", middleware.OptionalAuthMiddleware(&cfg.JWT), articleHandler.GetArticles)
			articles.GET("/:article_id", middleware.OptionalAuthMiddleware(&cfg.JWT), articleHandler.GetArticleDetail)
			articles.POST("", middleware.AuthMiddleware(&cfg.JWT), articleHandler.CreateArticle)
			articles.POST("/:article_id/like", middleware.AuthMiddleware(&cfg.JWT), articleHandler.LikeArticle)
			articles.DELETE("/:article_id/like", middleware.AuthMiddleware(&cfg.JWT), articleHandler.UnlikeArticle)
			articles.POST("/follow", middleware.AuthMiddleware(&cfg.JWT), articleHandler.FollowUser)
			articles.DELETE("/follow", middleware.AuthMiddleware(&cfg.JWT), articleHandler.UnfollowUser)
		}

		// --- 上传模块 (需登录) ---
		upload := api.Group("/upload", middleware.AuthMiddleware(&cfg.JWT))
		{
			upload.POST("/credential", uploadHandler.GetUploadCredential)
		}

		// --- 系统模块 ---
		system := api.Group("/system")
		{
			system.GET("/health", systemHandler.Health)
			system.GET("/config", systemHandler.GetConfig)
			system.GET("/notifications", middleware.AuthMiddleware(&cfg.JWT), articleHandler.GetSystemNotifications)
			system.POST("/notifications/read", middleware.AuthMiddleware(&cfg.JWT), articleHandler.MarkNotificationRead)
		}
	}

	// ---- WebSocket路由 ----
	r.GET("/ws/chat/:conversation_id", wsHandler.HandleWebSocket)

	return r
}

func initSnowflake() error {
	return utils.InitSnowflake(1)
}

// startChatResponseConsumer 启动Chat Response MQ消费者
func startChatResponseConsumer(cfg *config.Config) {
	msgs, err := database.RabbitChannel.Consume(
		database.ChatResponseQueue,
		"go-service-consumer",
		false, // manual ack
		false,
		false,
		false,
		nil,
	)
	if err != nil {
		log.Printf("[MQ Consumer] Failed to start consuming: %v", err)
		return
	}

	log.Println("[MQ Consumer] Started consuming chat responses")

	for msg := range msgs {
		go func(body []byte) {
			defer func() {
				if r := recover(); r != nil {
					log.Printf("[MQ Consumer] Recovered from panic: %v", r)
				}
			}()

			processChatResponse(body)
		}(msg.Body)
		msg.Ack(false)
	}
}

func processChatResponse(body []byte) {
	// AI回复消息通过WebSocket推送给用户
	// 消息格式由Python AI服务定义
	// 这里接收并转发
	var resp struct {
		UserID         int64  `json:"user_id"`
		ConversationID string `json:"conversation_id"`
		MessageID      string `json:"msg_id"`
		Type           string `json:"type"` // chunk, done, error
		Content        string `json:"content"`
		Index          int    `json:"index"`
	}

	if err := json.Unmarshal(body, &resp); err != nil {
		log.Printf("[MQ Consumer] Failed to parse message: %v", err)
		return
	}

	switch resp.Type {
	case "chunk":
		handlers.PushAIReplyChunk(resp.UserID, resp.ConversationID, resp.MessageID, resp.Content, resp.Index)
	case "done":
		handlers.PushAIReplyDone(resp.UserID, resp.ConversationID, resp.MessageID, resp.Content)
	case "typing":
		handlers.PushTypingStart(resp.UserID, resp.ConversationID, 0)
	case "suggestions":
		var data struct {
			Suggestions  []map[string]string `json:"suggestions"`
			QuickReplies []map[string]string `json:"quick_replies"`
		}
		json.Unmarshal([]byte(resp.Content), &data)
		handlers.PushTopicSuggestions(resp.UserID, resp.ConversationID, data.Suggestions, data.QuickReplies)
	}
}
