# Build stage
FROM golang:1.22-alpine AS builder

WORKDIR /app

# 安装依赖
RUN apk add --no-cache git

# 复制go.mod和go.sum
COPY go.mod go.sum* ./
RUN go mod download

# 复制源码
COPY . .

# 生成go.sum并编译
RUN go mod tidy
RUN CGO_ENABLED=0 GOOS=linux go build -o /app/server .

# Runtime stage
FROM alpine:3.19

WORKDIR /app

# 安装基础依赖
RUN apk add --no-cache ca-certificates tzdata
ENV TZ=Asia/Shanghai

# 复制二进制
COPY --from=builder /app/server .

EXPOSE 8080

CMD ["./server"]
