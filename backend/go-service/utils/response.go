package utils

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// 统一响应结构
type Response struct {
	Code      int         `json:"code"`
	Message   string      `json:"message"`
	Data      interface{} `json:"data"`
	Timestamp string      `json:"timestamp"`
}

type PaginationData struct {
	List       interface{} `json:"list"`
	Pagination Pagination  `json:"pagination"`
}

type Pagination struct {
	Page     int  `json:"page"`
	PageSize int  `json:"page_size"`
	Total    int  `json:"total"`
	HasMore  bool `json:"has_more"`
}

func now() string {
	return time.Now().Format(time.RFC3339)
}

// Success 成功响应
func Success(c *gin.Context, data interface{}) {
	c.JSON(http.StatusOK, Response{
		Code:      0,
		Message:   "success",
		Data:      data,
		Timestamp: now(),
	})
}

// SuccessWithMsg 成功响应（自定义消息）
func SuccessWithMsg(c *gin.Context, msg string, data interface{}) {
	c.JSON(http.StatusOK, Response{
		Code:      0,
		Message:   msg,
		Data:      data,
		Timestamp: now(),
	})
}

// SuccessPage 分页成功响应
func SuccessPage(c *gin.Context, list interface{}, page, pageSize, total int) {
	c.JSON(http.StatusOK, Response{
		Code:    0,
		Message: "success",
		Data: PaginationData{
			List: list,
			Pagination: Pagination{
				Page:     page,
				PageSize: pageSize,
				Total:    total,
				HasMore:  page*pageSize < total,
			},
		},
		Timestamp: now(),
	})
}

// Error 错误响应
func Error(c *gin.Context, httpStatus int, code int, message string) {
	c.JSON(httpStatus, Response{
		Code:      code,
		Message:   message,
		Data:      nil,
		Timestamp: now(),
	})
}

// 预定义错误码
const (
	CodeSuccess       = 0
	CodeParamError    = 40001
	CodeSMSCodeError  = 40002
	CodeContentBlock  = 40003
	CodeQuotaExceeded = 40004
	CodeUnauthorized  = 40101
	CodeTokenExpired  = 40102
	CodeForbidden     = 40301
	CodeAccountFrozen = 40302
	CodeNotFound      = 40401
	CodeTooManyReq    = 42901
	CodeServerError   = 50001
	CodeAIError       = 50002
	CodeUnavailable   = 50003
)

func ErrParam(c *gin.Context, msg string) {
	Error(c, http.StatusBadRequest, CodeParamError, msg)
}

func ErrUnauthorized(c *gin.Context, msg string) {
	Error(c, http.StatusUnauthorized, CodeUnauthorized, msg)
}

func ErrForbidden(c *gin.Context, msg string) {
	Error(c, http.StatusForbidden, CodeForbidden, msg)
}

func ErrNotFound(c *gin.Context, msg string) {
	Error(c, http.StatusNotFound, CodeNotFound, msg)
}

func ErrTooMany(c *gin.Context, msg string) {
	Error(c, http.StatusTooManyRequests, CodeTooManyReq, msg)
}

func ErrServer(c *gin.Context, msg string) {
	Error(c, http.StatusInternalServerError, CodeServerError, msg)
}
