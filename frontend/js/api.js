/**
 * API Service Layer - 对接后端 Go 服务
 * Base URL: http://localhost:8080/api/v1
 */
const API = (() => {
  const BASE = 'http://localhost:8080/api/v1';
  const WS_BASE = 'ws://localhost:8080';

  function getToken() {
    return localStorage.getItem('access_token') || '';
  }

  function setTokens(data) {
    if (data.access_token) localStorage.setItem('access_token', data.access_token);
    if (data.refresh_token) localStorage.setItem('refresh_token', data.refresh_token);
    if (data.user_id) localStorage.setItem('user_id', String(data.user_id));
    if (data.user_type !== undefined) localStorage.setItem('user_type', String(data.user_type));
    if (data.user_info) localStorage.setItem('user_info', JSON.stringify(data.user_info));
  }

  function clearTokens() {
    ['access_token', 'refresh_token', 'user_id', 'user_type', 'user_info'].forEach(k => localStorage.removeItem(k));
  }

  async function request(method, path, body, opts = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (!opts.noAuth) {
      const token = getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    const config = { method, headers };
    if (body && method !== 'GET') config.body = JSON.stringify(body);

    let url = `${BASE}${path}`;
    if (body && method === 'GET') {
      const params = new URLSearchParams(body).toString();
      if (params) url += `?${params}`;
    }

    try {
      const res = await fetch(url, config);
      const json = await res.json();

      // Token expired, try refresh
      if (json.code === 40102 || json.code === 40101) {
        const refreshed = await refreshToken();
        if (refreshed) {
          headers['Authorization'] = `Bearer ${getToken()}`;
          const retry = await fetch(url, { method, headers, body: config.body });
          return retry.json();
        } else {
          clearTokens();
          window.location.hash = '#/login';
          return json;
        }
      }
      return json;
    } catch (err) {
      console.error('[API]', method, path, err);
      return { code: -1, message: '网络连接异常，请检查网络后重试', data: null };
    }
  }

  async function refreshToken() {
    const rt = localStorage.getItem('refresh_token');
    if (!rt) return false;
    try {
      const res = await fetch(`${BASE}/auth/token/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: rt })
      });
      const json = await res.json();
      if (json.code === 0 && json.data) {
        setTokens(json.data);
        return true;
      }
    } catch (e) { }
    return false;
  }

  // ==================== Auth ====================
  const auth = {
    sendSMS(phone) {
      return request('POST', '/auth/sms/send', { phone }, { noAuth: true });
    },
    smsLogin(phone, code, deviceId) {
      return request('POST', '/auth/sms/login', { phone, code, device_id: deviceId }, { noAuth: true });
    },
    wechatLogin(wxCode, deviceId) {
      return request('POST', '/auth/wechat/login', { wx_code: wxCode, device_id: deviceId }, { noAuth: true });
    },
    guestEnter(deviceId, platform) {
      return request('POST', '/auth/guest/enter', { device_id: deviceId, platform }, { noAuth: true });
    },
  };

  // ==================== Chat ====================
  const chat = {
    getConversations(page = 1, pageSize = 20) {
      return request('GET', `/chat/conversations`, { page, page_size: pageSize });
    },
    getMessages(conversationId, cursor, limit = 20) {
      const params = { limit };
      if (cursor) params.cursor = cursor;
      return request('GET', `/chat/conversations/${conversationId}/messages`, params);
    },
    sendMessage(conversationId, msgType, content, mediaUrl) {
      // Backend expects int16: 0=text, 1=image, 2=voice
      const typeMap = { text: 0, image: 1, voice: 2 };
      const numType = typeof msgType === 'string' ? (typeMap[msgType] ?? 0) : msgType;
      const body = { msg_type: numType, content };
      if (mediaUrl) body.media_url = mediaUrl;
      return request('POST', `/chat/conversations/${conversationId}/send`, body);
    },
    pinConversation(conversationId, isPinned) {
      return request('PUT', `/chat/conversations/${conversationId}/pin`, { is_pinned: isPinned });
    },
    deleteConversation(conversationId) {
      return request('DELETE', `/chat/conversations/${conversationId}`);
    },
    deleteMessage(msgId) {
      return request('DELETE', `/chat/messages/${msgId}`);
    },
    markRead(conversationId) {
      return request('POST', `/chat/conversations/${conversationId}/read`);
    },
  };

  // ==================== Friends ====================
  const friends = {
    getPersonas(personalityType) {
      const params = {};
      if (personalityType) params.personality_type = personalityType;
      return request('GET', '/friends/personas', Object.keys(params).length ? params : null);
    },
    getPersonaDetail(personaId) {
      return request('GET', `/friends/personas/${personaId}`);
    },
    addFriend(personaId) {
      return request('POST', '/friends/add', { persona_id: personaId });
    },
    getFriends() {
      return request('GET', '/friends/list');
    },
  };

  // ==================== User ====================
  const user = {
    getProfile() {
      return request('GET', '/user/profile');
    },
    updateProfile(data) {
      return request('PUT', '/user/profile', data);
    },
    uploadAvatar(fileExt, fileSize) {
      return request('POST', '/user/avatar/upload', { file_ext: fileExt, file_size: fileSize });
    },
    getStats() {
      return request('GET', '/user/stats');
    },
    getNotificationSettings() {
      return request('GET', '/user/notifications/settings');
    },
    updateNotificationSettings(data) {
      return request('PUT', '/user/notifications/settings', data);
    },
    deactivate(phone, code) {
      return request('POST', '/user/deactivate', { phone, code });
    },
    cancelDeactivate() {
      return request('POST', '/user/deactivate/cancel');
    },
  };

  // ==================== Discover ====================
  const discover = {
    getDailyTopics() {
      return request('GET', '/discover/daily-topics');
    },
    createTopic(title, content, category) {
      return request('POST', '/discover/topics', { title, content, category });
    },
    getTopics(category, page = 1) {
      const params = { page, page_size: 20 };
      if (category) params.category = category;
      return request('GET', '/discover/topics', params);
    },
  };

  // ==================== Articles ====================
  const articles = {
    getList(tab = 'hot', page = 1) {
      return request('GET', '/articles', { tab, page, page_size: 20 });
    },
    getDetail(articleId) {
      return request('GET', `/articles/${articleId}`);
    },
    create(title, content, coverEmoji, category) {
      return request('POST', '/articles', { title, content, cover_emoji: coverEmoji, category });
    },
    like(articleId) {
      return request('POST', `/articles/${articleId}/like`);
    },
    unlike(articleId) {
      return request('DELETE', `/articles/${articleId}/like`);
    },
    follow(followedId) {
      return request('POST', '/articles/follow', { followed_id: followedId });
    },
    unfollow(followedId) {
      return request('DELETE', '/articles/follow', { followed_id: followedId });
    },
  };

  // ==================== System ====================
  const system = {
    health() {
      return request('GET', '/system/health', null, { noAuth: true });
    },
    getConfig() {
      return request('GET', '/system/config', null, { noAuth: true });
    },
    getNotifications() {
      return request('GET', '/system/notifications');
    },
    markNotificationsRead() {
      return request('POST', '/system/notifications/read');
    },
  };

  // ==================== WebSocket ====================
  function connectWS(conversationId, handlers = {}) {
    const token = getToken();
    if (!token) return null;
    const url = `${WS_BASE}/ws/chat/${conversationId}?token=${token}`;
    const ws = new WebSocket(url);

    ws.onopen = () => {
      console.log('[WS] Connected:', conversationId);
      if (handlers.onOpen) handlers.onOpen();
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        switch (msg.type) {
          case 'ai_reply_chunk':
            if (handlers.onChunk) handlers.onChunk(msg.data);
            break;
          case 'ai_reply_done':
            if (handlers.onDone) handlers.onDone(msg.data);
            break;
          case 'typing_start':
            if (handlers.onTyping) handlers.onTyping(msg.data);
            break;
          case 'topic_suggestions':
            if (handlers.onSuggestions) handlers.onSuggestions(msg.data);
            break;
          case 'quota_warning':
            if (handlers.onQuotaWarning) handlers.onQuotaWarning(msg.data);
            break;
          case 'quota_exceeded':
            if (handlers.onQuotaExceeded) handlers.onQuotaExceeded(msg.data);
            break;
          case 'pong':
            break;
          default:
            console.log('[WS] Unknown message type:', msg.type);
        }
      } catch (e) {
        console.error('[WS] Parse error:', e);
      }
    };

    ws.onclose = (event) => {
      console.log('[WS] Disconnected:', event.code);
      if (handlers.onClose) handlers.onClose(event);
    };

    ws.onerror = (err) => {
      console.error('[WS] Error:', err);
      if (handlers.onError) handlers.onError(err);
    };

    // Heartbeat
    const heartbeat = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);

    const originalClose = ws.close.bind(ws);
    ws.disconnect = () => {
      clearInterval(heartbeat);
      originalClose();
    };

    return ws;
  }

  return { auth, chat, friends, user, discover, articles, system, connectWS, setTokens, clearTokens, getToken, BASE };
})();
