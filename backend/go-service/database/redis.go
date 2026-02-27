package database

import (
	"context"
	"log"

	"ai-chat/config"

	"github.com/redis/go-redis/v9"
)

var RDB *redis.Client

func InitRedis(cfg *config.RedisConfig) error {
	RDB = redis.NewClient(&redis.Options{
		Addr:     cfg.Addr,
		Password: cfg.Password,
		DB:       cfg.DB,
		PoolSize: 50,
	})

	ctx := context.Background()
	if err := RDB.Ping(ctx).Err(); err != nil {
		return err
	}

	log.Println("[Redis] Connected successfully")
	return nil
}

func CloseRedis() {
	if RDB != nil {
		RDB.Close()
		log.Println("[Redis] Connection closed")
	}
}
