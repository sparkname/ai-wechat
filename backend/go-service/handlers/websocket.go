package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sync"
	"time"

	"ai-chat/config"
	"ai-chat/database"
	"ai-chat/utils"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // 开发环境允许所有来源
	},
}

// WSHub WebSocket连接管理器
type WSHub struct {
	mu       sync.RWMutex
	clients  map[int64]map[string]*WSClient // userID -> convID -> client
}

type WSClient struct {
	UserID         int64
	ConversationID string
	Conn           *websocket.Conn
	Send           chan []byte
	Done           chan struct{}
}

var Hub = &WSHub{
	clients: make(map[int64]map[string]*WSClient),
}

// Register 注册新连接
func (h *WSHub) Register(client *WSClient) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if _, ok := h.clients[client.UserID]; !ok {
		h.clients[client.UserID] = make(map[string]*WSClient)
	}

	// 关闭旧连接
	if old, ok := h.clients[client.UserID][client.ConversationID]; ok {
		close(old.Done)
	}

	h.clients[client.UserID][client.ConversationID] = client
	log.Printf("[WS] Client registered: user=%d, conv=%s", client.UserID, client.ConversationID)
}

// Unregister 注销连接
func (h *WSHub) Unregister(client *WSClient) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if convs, ok := h.clients[client.UserID]; ok {
		if c, ok := convs[client.ConversationID]; ok && c == client {
			delete(convs, client.ConversationID)
		}
		if len(convs) == 0 {
			delete(h.clients, client.UserID)
		}
	}
	log.Printf("[WS] Client unregistered: user=%d, conv=%s", client.UserID, client.ConversationID)
}

// SendToUser 向用户的指定会话发送消息
func (h *WSHub) SendToUser(userID int64, convID string, data []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	if convs, ok := h.clients[userID]; ok {
		if client, ok := convs[convID]; ok {
			select {
			case client.Send <- data:
			default:
				log.Printf("[WS] Send buffer full for user=%d, conv=%s", userID, convID)
			}
		}
	}
}

// BroadcastToUser 向用户所有连接广播
func (h *WSHub) BroadcastToUser(userID int64, data []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	if convs, ok := h.clients[userID]; ok {
		for _, client := range convs {
			select {
			case client.Send <- data:
			default:
			}
		}
	}
}

// WSHandler WebSocket处理器
type WSHandler struct {
	cfg *config.Config
}

func NewWSHandler(cfg *config.Config) *WSHandler {
	return &WSHandler{cfg: cfg}
}

// HandleWebSocket 处理WebSocket连接
// WS /ws/chat/:conversation_id
func (h *WSHandler) HandleWebSocket(c *gin.Context) {
	convID := c.Param("conversation_id")
	token := c.Query("token")

	if token == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "missing token"})
		return
	}

	// 验证Token
	claims, err := utils.ParseToken(&h.cfg.JWT, token)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return
	}

	// 升级为WebSocket连接
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("[WS] Upgrade error: %v", err)
		return
	}

	client := &WSClient{
		UserID:         claims.UserID,
		ConversationID: convID,
		Conn:           conn,
		Send:           make(chan []byte, 256),
		Done:           make(chan struct{}),
	}

	Hub.Register(client)

	// 设置在线状态
	database.RDB.Set(c.Request.Context(), fmt.Sprintf("online:%d", claims.UserID), "1", 10*time.Minute)

	// 启动读写协程
	go h.writePump(client)
	go h.readPump(client)
}

// readPump 读取客户端消息
func (h *WSHandler) readPump(client *WSClient) {
	defer func() {
		Hub.Unregister(client)
		client.Conn.Close()
	}()

	client.Conn.SetReadLimit(4096)
	client.Conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	client.Conn.SetPongHandler(func(string) error {
		client.Conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		// 续期在线状态
		database.RDB.Set(context.Background(), fmt.Sprintf("online:%d", client.UserID), "1", 10*time.Minute)
		return nil
	})

	for {
		select {
		case <-client.Done:
			return
		default:
			_, message, err := client.Conn.ReadMessage()
			if err != nil {
				if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseNormalClosure) {
					log.Printf("[WS] Read error: %v", err)
				}
				return
			}

			// 处理客户端消息（心跳等）
			var msg map[string]interface{}
			if json.Unmarshal(message, &msg) == nil {
				if msgType, ok := msg["type"].(string); ok {
					switch msgType {
					case "ping":
						// 重置ReadDeadline，防止连接超时断开
						client.Conn.SetReadDeadline(time.Now().Add(60 * time.Second))
						pongMsg, _ := json.Marshal(map[string]string{"type": "pong"})
						client.Send <- pongMsg
					case "typing":
						// 用户正在输入（可以用于分析等）
						client.Conn.SetReadDeadline(time.Now().Add(60 * time.Second))
					}
				}
			}
		}
	}
}

// writePump 向客户端写入消息
func (h *WSHandler) writePump(client *WSClient) {
	ticker := time.NewTicker(30 * time.Second) // 心跳间隔30秒
	defer func() {
		ticker.Stop()
		client.Conn.Close()
	}()

	for {
		select {
		case <-client.Done:
			client.Conn.WriteMessage(websocket.CloseMessage, []byte{})
			return
		case message, ok := <-client.Send:
			client.Conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if !ok {
				client.Conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			err := client.Conn.WriteMessage(websocket.TextMessage, message)
			if err != nil {
				log.Printf("[WS] Write error: %v", err)
				return
			}
		case <-ticker.C:
			client.Conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := client.Conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// --- 消息推送辅助函数 ---

// WSMessage WebSocket消息结构
type WSMessage struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

// PushAIReplyChunk 推送AI回复片段
func PushAIReplyChunk(userID int64, convID string, msgID string, chunk string, index int) {
	msg, _ := json.Marshal(WSMessage{
		Type: "ai_reply_chunk",
		Data: map[string]interface{}{
			"msg_id": msgID,
			"chunk":  chunk,
			"index":  index,
		},
	})
	Hub.SendToUser(userID, convID, msg)
}

// PushAIReplyDone 推送AI回复完成
func PushAIReplyDone(userID int64, convID string, msgID string, fullContent string) {
	msg, _ := json.Marshal(WSMessage{
		Type: "ai_reply_done",
		Data: map[string]interface{}{
			"msg_id":       msgID,
			"full_content": fullContent,
			"created_at":   time.Now().Format(time.RFC3339),
		},
	})
	Hub.SendToUser(userID, convID, msg)
}

// PushTypingStart 推送打字中状态
func PushTypingStart(userID int64, convID string, personaID int) {
	msg, _ := json.Marshal(WSMessage{
		Type: "typing_start",
		Data: map[string]interface{}{
			"persona_id": personaID,
			"delay_ms":   2000,
		},
	})
	Hub.SendToUser(userID, convID, msg)
}

// PushTopicSuggestions 推送话题引导
func PushTopicSuggestions(userID int64, convID string, suggestions []map[string]string, quickReplies []map[string]string) {
	msg, _ := json.Marshal(WSMessage{
		Type: "topic_suggestions",
		Data: map[string]interface{}{
			"suggestions":   suggestions,
			"quick_replies": quickReplies,
		},
	})
	Hub.SendToUser(userID, convID, msg)
}

// PushQuotaWarning 推送额度预警
func PushQuotaWarning(userID int64, remaining, total int) {
	msg, _ := json.Marshal(WSMessage{
		Type: "quota_warning",
		Data: map[string]interface{}{
			"remaining": remaining,
			"total":     total,
		},
	})
	Hub.BroadcastToUser(userID, msg)
}
