/**
 * App - 主入口：注册路由，初始化应用
 */
(function () {
  'use strict';

  // 路由注册
  Router.register('/', () => Pages.splash());
  Router.register('/splash', () => Pages.splash());
  Router.register('/onboarding', () => Pages.onboarding());
  Router.register('/login', () => Pages.login());
  Router.register('/phone-login', () => Pages.phoneLogin());
  Router.register('/conversations', () => Pages.conversations());
  Router.register('/contacts', () => Pages.contacts());
  Router.register('/chat/:id', (id) => Pages.chat(id));
  Router.register('/discover', () => Pages.discover());
  Router.register('/friend/:id', (id) => Pages.friendDetail(id));
  Router.register('/profile', () => Pages.profile());
  Router.register('/profile-edit', () => Pages.profileEdit());
  Router.register('/settings', () => Pages.settings());
  Router.register('/notification-settings', () => Pages.notificationSettings());
  Router.register('/about', () => Pages.about());
  Router.register('/account-deletion', () => Pages.accountDeletion());
  Router.register('/stats', () => Pages.statsDetail());
  Router.register('/daily-topics', () => Pages.dailyTopics());
  Router.register('/topic-square', () => Pages.topicSquare());
  Router.register('/group-chats', () => Pages.groupChats());
  Router.register('/account-security', () => Pages.accountSecurity());
  Router.register('/dark-mode', () => Pages.darkModeSettings());
  Router.register('/user-agreement', () => Pages.userAgreement());
  Router.register('/privacy-policy', () => Pages.privacyPolicy());
  Router.register('/wechat-login', () => Pages.wechatLogin());
  Router.register('/scan', () => Pages.scanPage());
  Router.register('/look', () => Pages.lookPage());
  Router.register('/article/:id', (id) => Pages.articleDetail(id));
  Router.register('/system-notifications', () => Pages.systemNotifications());
  Router.register('/mini-programs', () => Pages.miniPrograms());
  Router.register('/my-qrcode', () => Pages.myQrcode());
  Router.register('/language', () => Pages.languageSettings());
  Router.register('/feature-intro-ai', () => Pages.featureIntroAI());
  Router.register('/feature-intro-history', () => Pages.featureIntroHistory());

  // 初始化
  document.addEventListener('DOMContentLoaded', () => {
    // 如果没有 hash，设置默认路由
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      const seen = localStorage.getItem('onboarding_seen');
      if (!seen) {
        location.hash = '#/onboarding';
      } else if (Store.isLoggedIn()) {
        location.hash = '#/conversations';
      } else {
        location.hash = '#/login';
      }
    }
    Router.init();
  });
})();
