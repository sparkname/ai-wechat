/**
 * Store - 全局状态管理
 */
const Store = (() => {
  const state = {
    user: null,
    config: null,
    conversations: [],
    personas: [],
    friends: [],
  };

  function isLoggedIn() { return !!API.getToken(); }
  function getUserType() { return parseInt(localStorage.getItem('user_type') || '0'); }
  function getUserId() { return localStorage.getItem('user_id') || ''; }
  function getUserInfo() { try { return JSON.parse(localStorage.getItem('user_info') || 'null'); } catch { return null; } }
  function isGuest() { return getUserType() === 0; }

  function getDeviceId() {
    let id = localStorage.getItem('device_id');
    if (!id) {
      id = 'dev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('device_id', id);
    }
    return id;
  }

  async function loadConfig() {
    const res = await API.system.getConfig();
    if (res.code === 0) state.config = res.data;
    return state.config;
  }

  async function loadProfile() {
    if (!isLoggedIn()) return null;
    const res = await API.user.getProfile();
    if (res.code === 0) state.user = res.data;
    return state.user;
  }

  function logout() {
    API.clearTokens();
    state.user = null;
    state.conversations = [];
    state.friends = [];
    window.location.hash = '#/login';
  }

  return { state, isLoggedIn, getUserType, getUserId, getUserInfo, isGuest, getDeviceId, loadConfig, loadProfile, logout };
})();

/**
 * Router - Hash-based SPA 路由
 */
const Router = (() => {
  const routes = {};
  let currentCleanup = null;

  function register(path, handler) { routes[path] = handler; }
  function navigate(path) { window.location.hash = '#' + path; }
  function getCurrentPath() { return window.location.hash.slice(1) || '/'; }

  async function resolve() {
    const path = getCurrentPath();
    if (currentCleanup && typeof currentCleanup === 'function') {
      currentCleanup();
      currentCleanup = null;
    }
    let matched = false;
    for (const [pattern, handler] of Object.entries(routes)) {
      const regex = new RegExp('^' + pattern.replace(/:([^/]+)/g, '([^/]+)') + '$');
      const match = path.match(regex);
      if (match) {
        const params = match.slice(1);
        const cleanup = await handler(...params);
        if (typeof cleanup === 'function') currentCleanup = cleanup;
        matched = true;
        break;
      }
    }
    if (!matched) {
      if (Store.isLoggedIn()) navigate('/conversations');
      else navigate('/login');
    }
  }

  function init() {
    window.addEventListener('hashchange', resolve);
    resolve();
  }

  return { register, navigate, init, getCurrentPath };
})();

/**
 * UI - 通用 UI 工具
 */
const UI = (() => {
  let toastTimer = null;

  function toast(msg, duration = 2000) {
    let el = document.getElementById('global-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'global-toast';
      el.className = 'fixed top-20 left-1/2 -translate-x-1/2 bg-black/70 text-white text-[14px] px-5 py-2.5 rounded-lg z-[9999] transition-all pointer-events-none';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.opacity = '0'; }, duration);
  }

  function confirm(title, message, onConfirm, opts = {}) {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-black/40 z-[9990] flex items-center justify-center animate-fade-in';
    overlay.innerHTML = `
      <div class="bg-white rounded-2xl w-[280px] overflow-hidden shadow-2xl relative z-10 animate-scale-in">
        <div class="pt-6 pb-4 px-6 text-center">
          <h3 class="text-[17px] font-semibold mb-2">${title}</h3>
          <p class="text-[14px] text-gray-500 leading-relaxed">${message}</p>
        </div>
        <div class="flex border-t border-gray-200">
          <button id="dlg-cancel" class="flex-1 py-3.5 text-[16px] text-gray-600 border-r border-gray-200 active:bg-gray-100">${opts.cancelText || '取消'}</button>
          <button id="dlg-confirm" class="flex-1 py-3.5 text-[16px] font-medium ${opts.danger ? 'text-danger' : 'text-wechat-green'} active:bg-gray-100">${opts.confirmText || '确认'}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#dlg-cancel').onclick = () => overlay.remove();
    overlay.querySelector('#dlg-confirm').onclick = () => { overlay.remove(); onConfirm(); };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  }

  function loading(show) {
    let el = document.getElementById('global-loading');
    if (show) {
      if (!el) {
        el = document.createElement('div');
        el.id = 'global-loading';
        el.className = 'fixed inset-0 bg-black/20 z-[9995] flex items-center justify-center';
        el.innerHTML = '<div class="bg-white rounded-xl p-6 shadow-lg"><div class="w-8 h-8 border-3 border-wechat-green border-t-transparent rounded-full animate-spin"></div></div>';
        document.body.appendChild(el);
      }
      el.style.display = 'flex';
    } else if (el) {
      el.style.display = 'none';
    }
  }

  /**
   * 渲染底部 Tab Bar - 匹配 stitch 设计
   * 4 tabs: 消息, 通讯录, 发现, 我
   */
  function renderTabBar(activeTab) {
    const tabs = [
      { id: 'conversations', iconActive: 'chat_bubble', iconInactive: 'chat_bubble_outline', label: '消息', path: '/conversations' },
      { id: 'contacts', iconActive: 'contacts', iconInactive: 'people_outline', label: '通讯录', path: '/contacts' },
      { id: 'discover', iconActive: 'explore', iconInactive: 'explore', label: '发现', path: '/discover' },
      { id: 'profile', iconActive: 'person', iconInactive: 'person', label: '我', path: '/profile' },
    ];
    return `
      <div class="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto bg-[#F7F7F7] border-t border-gray-200 pb-6 pt-1.5 px-2 z-30">
        <div class="flex justify-between items-end">
          ${tabs.map(t => {
            const isActive = activeTab === t.id;
            return `
            <a href="#${t.path}" class="flex flex-col items-center gap-0.5 group flex-1">
              <div class="relative flex items-center justify-center">
                <span class="${isActive ? 'material-symbols-filled' : 'material-symbols-outlined'} text-[26px] ${isActive ? 'text-wechat-green' : 'text-black/90'}">${isActive ? t.iconActive : t.iconInactive}</span>
              </div>
              <span class="text-[10px] ${isActive ? 'text-wechat-green' : 'text-black/90'}">${t.label}</span>
            </a>`;
          }).join('')}
        </div>
      </div>`;
  }

  function timeAgo(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now - d;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return '刚刚';
    if (mins < 60) return `${mins}分钟前`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    const days = Math.floor(hours / 24);
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天前`;
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }

  function formatTime(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  }

  return { toast, confirm, loading, renderTabBar, timeAgo, formatTime };
})();
