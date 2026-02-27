package middleware

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
)

// AuthMiddleware JWT鉴权中间件
func AuthMiddleware(cfg *config.JWTConfig) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			utils.ErrUnauthorized(c, "缺少Authorization头")
			c.Abort()
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || parts[0] != "Bearer" {
			utils.ErrUnauthorized(c, "Authorization格式错误")
			c.Abort()
			return
		}

		claims, err := utils.ParseToken(cfg, parts[1])
		if err != nil {
			utils.Error(c, http.StatusUnauthorized, utils.CodeTokenExpired, "Token无效或已过期")
			c.Abort()
			return
		}

		// 将用户信息存入上下文
		c.Set("user_id", claims.UserID)
		c.Set("user_type", claims.UserType)
		c.Next()
	}
}

// OptionalAuthMiddleware 可选鉴权（游客也能访问）
func OptionalAuthMiddleware(cfg *config.JWTConfig) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.Next()
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) == 2 && parts[0] == "Bearer" {
			claims, err := utils.ParseToken(cfg, parts[1])
			if err == nil {
				c.Set("user_id", claims.UserID)
				c.Set("user_type", claims.UserType)
			}
		}
		c.Next()
	}
}

// RegisteredOnlyMiddleware 仅注册用户可访问
func RegisteredOnlyMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		userType, exists := c.Get("user_type")
		if !exists {
			utils.ErrUnauthorized(c, "请先登录")
			c.Abort()
			return
		}
		if userType.(int16) == 0 {
			utils.ErrForbidden(c, "注册后即可使用此功能")
			c.Abort()
			return
		}
		c.Next()
	}
}

// RateLimitMiddleware 限流中间件
func RateLimitMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx := context.Background()

		// 获取用户ID或IP作为限流key
		var key string
		var limit int

		userID, exists := c.Get("user_id")
		if exists {
			userType, _ := c.Get("user_type")
			if userType.(int16) == 0 {
				limit = 20 // 游客 20 QPM
			} else {
				limit = 60 // 注册用户 60 QPM
			}
			key = fmt.Sprintf("rate:%d:%s", userID.(int64), time.Now().Format("200601021504"))
		} else {
			limit = 120 // IP限流 120 QPM
			key = fmt.Sprintf("rate:ip:%s:%s", c.ClientIP(), time.Now().Format("200601021504"))
		}

		count, err := database.RDB.Incr(ctx, key).Result()
		if err != nil {
			c.Next()
			return
		}

		if count == 1 {
			database.RDB.Expire(ctx, key, 2*time.Minute)
		}

		if count > int64(limit) {
			utils.ErrTooMany(c, "请求过于频繁，请稍后重试")
			c.Abort()
			return
		}

		c.Next()
	}
}

// CORSMiddleware 跨域中间件
func CORSMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		c.Header("Access-Control-Max-Age", "86400")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}

// LoggerMiddleware 日志中间件
func LoggerMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		path := c.Request.URL.Path

		c.Next()

		latency := time.Since(start)
		status := c.Writer.Status()

		userID, _ := c.Get("user_id")

		fmt.Printf("[API] %s | %d | %v | %s %s | user:%v\n",
			time.Now().Format("2006-01-02 15:04:05"),
			status, latency, c.Request.Method, path, userID,
		)
	}
}

// GetUserID 从上下文获取用户ID
func GetUserID(c *gin.Context) int64 {
	userID, exists := c.Get("user_id")
	if !exists {
		return 0
	}
	return userID.(int64)
}

// GetUserType 从上下文获取用户类型
func GetUserType(c *gin.Context) int16 {
	userType, exists := c.Get("user_type")
	if !exists {
		return -1
	}
	return userType.(int16)
}
