package database

import (
	"fmt"
	"log"

	"ai-chat/config"

	"github.com/streadway/amqp"
)

var (
	RabbitConn    *amqp.Connection
	RabbitChannel *amqp.Channel
)

const (
	ChatRequestQueue  = "chat.request"
	ChatResponseQueue = "chat.response"
	PushQueue         = "push.notification"
)

func InitRabbitMQ(cfg *config.RabbitMQConfig) error {
	var err error
	RabbitConn, err = amqp.Dial(cfg.URL)
	if err != nil {
		return fmt.Errorf("failed to connect to RabbitMQ: %w", err)
	}

	RabbitChannel, err = RabbitConn.Channel()
	if err != nil {
		return fmt.Errorf("failed to open RabbitMQ channel: %w", err)
	}

	// 声明队列
	queues := []string{ChatRequestQueue, ChatResponseQueue, PushQueue}
	for _, q := range queues {
		_, err = RabbitChannel.QueueDeclare(
			q,     // name
			true,  // durable
			false, // autoDelete
			false, // exclusive
			false, // noWait
			nil,   // args
		)
		if err != nil {
			return fmt.Errorf("failed to declare queue %s: %w", q, err)
		}
	}

	log.Println("[RabbitMQ] Connected successfully, queues declared")
	return nil
}

// PublishMessage 发布消息到队列
func PublishMessage(queue string, body []byte) error {
	return RabbitChannel.Publish(
		"",    // exchange
		queue, // routing key
		false, // mandatory
		false, // immediate
		amqp.Publishing{
			DeliveryMode: amqp.Persistent,
			ContentType:  "application/json",
			Body:         body,
		},
	)
}

func CloseRabbitMQ() {
	if RabbitChannel != nil {
		RabbitChannel.Close()
	}
	if RabbitConn != nil {
		RabbitConn.Close()
	}
	log.Println("[RabbitMQ] Connection closed")
}
