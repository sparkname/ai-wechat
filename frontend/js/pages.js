/**
 * Pages - 所有页面渲染+逻辑
 * 每个页面函数返回 cleanup 函数（可选）
 */
const Pages = (() => {
  const app = () => document.getElementById('app');

  // ==================== Splash ====================
  async function splash() {
    app().innerHTML = `
      <div class="h-full flex flex-col items-center overflow-hidden relative" style="background: linear-gradient(180deg, #07C160 0%, #05A650 50%, #049345 100%)">
        <!-- Decorative circles -->
        <div class="absolute top-[-100px] right-[-80px] w-64 h-64 rounded-full bg-white/5"></div>
        <div class="absolute bottom-[-60px] left-[-100px] w-96 h-96 rounded-full bg-white/5"></div>
        <div class="absolute top-[30%] left-[-40px] w-48 h-48 rounded-full bg-white/5"></div>

        <!-- Main content -->
        <div class="flex flex-col items-center justify-center flex-1 px-8">
          <div class="fade-in-up mb-8">
            <div class="w-24 h-24 bg-white rounded-[28px] flex items-center justify-center shadow-lg pulse-glow">
              <span class="material-symbols-outlined text-[#07C160] text-[48px]" style="font-variation-settings: 'FILL' 1;">chat</span>
            </div>
          </div>
          <h1 class="fade-in-up text-[28px] font-bold tracking-wide text-white mb-3">AI陪聊伴侣</h1>
          <p class="fade-in-up-d1 text-[16px] text-white/80 tracking-wider">你的社交充电站</p>
        </div>

        <!-- Progress -->
        <div class="fade-in-up-d2 w-full px-16 pb-20">
          <div class="w-48 mx-auto">
            <div class="h-[3px] bg-white/20 rounded-full overflow-hidden">
              <div class="h-full bg-white/70 rounded-full animate-progress"></div>
            </div>
            <p class="text-white/40 text-[11px] text-center mt-3">正在初始化...</p>
          </div>
        </div>

        <!-- Version -->
        <div class="pb-8 text-center">
          <p class="text-white/30 text-[11px]">v1.0.0</p>
        </div>
      </div>`;

    setTimeout(() => {
      const seen = localStorage.getItem('onboarding_seen');
      if (!seen) {
        Router.navigate('/onboarding');
      } else if (Store.isLoggedIn()) {
        Router.navigate('/conversations');
      } else {
        Router.navigate('/login');
      }
    }, 2000);
  }

  // ==================== Onboarding ====================
  async function onboarding() {
    let current = 0;
    const total = 3;

    const slides = [
      {
        bg: 'bg-wechat-green-light',
        icon: 'forum',
        iconColor: 'text-wechat-green',
        emoji1: '💬', emoji1Bg: 'bg-orange-50',
        emoji2: '✨', emoji2Bg: 'bg-blue-50',
        title: '在这里，每句话都有人认真在听',
        sub: '不用担心冷场，AI好友永远接得上话'
      },
      {
        bg: 'bg-purple-50',
        icon: 'favorite',
        iconColor: 'text-purple-500',
        emoji1: '🌙', emoji1Bg: 'bg-pink-50',
        emoji2: '☀️', emoji2Bg: 'bg-yellow-50',
        title: '他们懂你的每一种情绪',
        sub: '无论深夜还是清晨，温暖的回复秒到'
      },
      {
        bg: 'bg-green-50',
        icon: 'rocket_launch',
        iconColor: 'text-green-500',
        emoji1: '🎉', emoji1Bg: 'bg-emerald-50',
        emoji2: '🤝', emoji2Bg: 'bg-teal-50',
        title: '零压力社交，从此刻开始',
        sub: '做最真实的自己，收获温暖的连接'
      }
    ];

    app().innerHTML = `
      <div class="h-full bg-white flex flex-col overflow-hidden">
        <!-- Top: skip button -->
        <div class="flex-none pt-12 px-4 flex justify-end h-[56px] relative z-10">
          <button id="skip-btn" class="text-[14px] text-gray-400 hover:text-gray-600 transition-colors px-2 py-1">跳过</button>
        </div>

        <!-- Slide area -->
        <div class="flex-1 overflow-hidden relative">
          <div id="slide-container" class="slide-container h-full" style="width: 300%; transform: translateX(0);">
            ${slides.map((s, i) => `
              <div class="w-1/3 flex flex-col items-center justify-center px-10">
                <div class="relative mb-10">
                  <div class="w-56 h-56 ${s.bg} rounded-full flex items-center justify-center float">
                    <span class="material-symbols-outlined ${s.iconColor} text-[80px]" style="font-variation-settings: 'FILL' 1;">${s.icon}</span>
                  </div>
                  <div class="absolute -bottom-2 -right-4 w-16 h-16 ${s.emoji1Bg} rounded-full flex items-center justify-center float-delay">
                    <span class="text-3xl">${s.emoji1}</span>
                  </div>
                  <div class="absolute -top-2 -left-4 w-12 h-12 ${s.emoji2Bg} rounded-full flex items-center justify-center float-delay">
                    <span class="text-2xl">${s.emoji2}</span>
                  </div>
                </div>
                <h2 class="text-[20px] font-bold text-center mb-3 leading-tight">${s.title}</h2>
                <p class="text-[15px] text-gray-500 text-center leading-relaxed max-w-[280px]${i === 2 ? ' mb-10' : ''}">${s.sub}</p>
                ${i === 2 ? `<button id="start-btn" class="w-[200px] h-[48px] bg-wechat-green hover:bg-wechat-green-press active:bg-wechat-green-press text-white text-[16px] font-semibold rounded-full transition-colors shadow-lg shadow-wechat-green/30">立即体验 →</button>` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Dot indicators -->
        <div class="flex-none pb-12 pt-6 flex items-center justify-center gap-2">
          ${[0, 1, 2].map(i => `<div id="dot-${i}" class="h-[8px] ${i === 0 ? 'dot-active' : 'dot-inactive'}"></div>`).join('')}
        </div>
      </div>`;

    const container = document.getElementById('slide-container');
    const skipBtn = document.getElementById('skip-btn');
    const dots = [0, 1, 2].map(i => document.getElementById(`dot-${i}`));

    function goTo(index) {
      current = index;
      container.style.transform = `translateX(-${index * 33.333}%)`;
      dots.forEach((d, i) => {
        d.className = `h-[8px] ${i === index ? 'dot-active' : 'dot-inactive'}`;
      });
      skipBtn.style.opacity = index === 2 ? '0' : '1';
      skipBtn.style.pointerEvents = index === 2 ? 'none' : 'auto';
    }

    function finish() {
      localStorage.setItem('onboarding_seen', '1');
      Router.navigate('/login');
    }

    skipBtn.addEventListener('click', () => goTo(2));
    document.getElementById('start-btn')?.addEventListener('click', finish);
    dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));

    // Touch swipe
    let startX = 0;
    container.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
    });
    container.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) {
        if (dx < 0 && current < total - 1) goTo(current + 1);
        else if (dx > 0 && current > 0) goTo(current - 1);
      }
    });

    // Mouse swipe (desktop)
    let mouseStartX = 0;
    let isDragging = false;
    container.addEventListener('mousedown', (e) => {
      mouseStartX = e.clientX;
      isDragging = true;
    });
    container.addEventListener('mouseup', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - mouseStartX;
      if (Math.abs(dx) > 50) {
        if (dx < 0 && current < total - 1) goTo(current + 1);
        else if (dx > 0 && current > 0) goTo(current - 1);
      }
      isDragging = false;
    });
  }

  // ==================== Login ====================
  async function login() {
    let agreed = false;

    app().innerHTML = `
      <div class="h-full bg-white flex flex-col">
        <!-- Status bar spacer -->
        <div class="flex-none h-12"></div>

        <!-- Main content -->
        <div class="flex-1 flex flex-col items-center px-8 pt-16">
          <!-- Logo -->
          <div class="mb-4">
            <div class="w-20 h-20 bg-wechat-green rounded-[22px] flex items-center justify-center shadow-md">
              <span class="material-symbols-outlined text-white text-[42px]" style="font-variation-settings: 'FILL' 1;">chat</span>
            </div>
          </div>

          <!-- Brand -->
          <h1 class="text-[24px] font-bold text-wechat-text mb-1">AI陪聊伴侣</h1>
          <p class="text-[14px] text-gray-400 mb-10">你的社交充电站</p>

          <!-- Login buttons -->
          <div class="w-full max-w-[340px] space-y-3">
            <!-- Phone login -->
            <button id="btn-phone" class="w-full h-[48px] bg-wechat-green hover:bg-wechat-green-press active:bg-wechat-green-press text-white text-[15px] font-semibold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm">
              <span class="text-lg">📱</span>
              <span>手机号一键登录</span>
            </button>

            <!-- WeChat login -->
            <button id="btn-wechat" class="w-full h-[48px] bg-[#07C160] hover:bg-[#06AD56] active:bg-[#06AD56] text-white text-[15px] font-semibold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm border border-white/10">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="white">
                <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18zm5.34 2.867c-1.797-.052-3.746.512-5.28 1.786-1.72 1.428-2.687 3.72-1.78 6.22.942 2.453 3.666 4.229 6.884 4.229.826 0 1.622-.12 2.361-.336a.722.722 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.045c.133 0 .241-.11.241-.245 0-.06-.024-.12-.04-.178l-.325-1.233a.49.49 0 0 1 .177-.554C23.163 18.566 24 16.91 24 15.078c0-3.337-3.036-6.168-7.062-6.22zm-2.18 2.728c.535 0 .969.44.969.983a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.543.434-.983.97-.983zm4.36 0c.535 0 .969.44.969.983a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.543.434-.983.969-.983z"/>
              </svg>
              <span>微信登录</span>
            </button>

            <!-- Separator -->
            <div class="flex items-center gap-4 my-4">
              <div class="flex-1 h-px bg-gray-200"></div>
              <span class="text-gray-400 text-[13px]">或</span>
              <div class="flex-1 h-px bg-gray-200"></div>
            </div>

            <!-- Guest entry -->
            <button id="btn-guest" class="w-full h-[44px] text-gray-500 text-[15px] font-medium rounded-full border border-gray-200 transition-colors hover:text-wechat-green hover:border-wechat-green active:text-wechat-green-press">
              先逛逛 →
            </button>
          </div>
        </div>

        <!-- Agreement -->
        <div class="flex-none px-8 pb-10 pt-4">
          <div class="flex items-start justify-center gap-2">
            <button id="agree-check" class="mt-0.5 w-[18px] h-[18px] rounded-full border-2 border-gray-300 flex items-center justify-center shrink-0 transition-all">
              <span id="check-icon" class="material-symbols-outlined text-white text-[14px] hidden" style="font-variation-settings: 'FILL' 1;">check</span>
            </button>
            <p class="text-[12px] text-gray-400 leading-relaxed">
              我已阅读并同意
              <a href="#" class="text-wechat-green">《用户协议》</a>
              和
              <a href="#" class="text-wechat-green">《隐私政策》</a>
            </p>
          </div>
          <p id="agree-tip" class="text-[12px] text-red-500 text-center mt-2 hidden">请先阅读并同意用户协议和隐私政策</p>
        </div>
      </div>`;

    const checkEl = document.getElementById('agree-check');
    const checkIcon = document.getElementById('check-icon');
    const tipEl = document.getElementById('agree-tip');

    function toggleAgreement() {
      agreed = !agreed;
      if (agreed) {
        checkEl.classList.remove('border-gray-300');
        checkEl.classList.add('border-wechat-green', 'bg-wechat-green');
        checkIcon.classList.remove('hidden');
        tipEl.classList.add('hidden');
        checkEl.classList.remove('shake', 'border-red-400');
      } else {
        checkEl.classList.add('border-gray-300');
        checkEl.classList.remove('border-wechat-green', 'bg-wechat-green');
        checkIcon.classList.add('hidden');
      }
    }

    function requireAgree() {
      if (!agreed) {
        checkEl.classList.add('shake', 'border-red-400');
        checkEl.classList.remove('border-gray-300');
        tipEl.classList.remove('hidden');
        UI.toast('请先同意用户协议和隐私政策');
        setTimeout(() => {
          checkEl.classList.remove('shake', 'border-red-400');
          if (!agreed) checkEl.classList.add('border-gray-300');
        }, 500);
        return false;
      }
      return true;
    }

    checkEl.onclick = toggleAgreement;

    document.getElementById('btn-phone').onclick = () => {
      if (requireAgree()) Router.navigate('/phone-login');
    };

    document.getElementById('btn-wechat').onclick = () => {
      if (requireAgree()) {
        Router.navigate('/wechat-login');
      }
    };

    document.getElementById('btn-guest').onclick = async () => {
      if (!requireAgree()) return;
      UI.loading(true);
      const res = await API.auth.guestEnter(Store.getDeviceId(), 'h5');
      UI.loading(false);
      if (res.code === 0) {
        API.setTokens({ ...res.data, user_type: 0, user_info: { nickname: '游客用户', avatar_url: '', user_type: 0 } });
        Router.navigate('/conversations');
      } else {
        UI.toast(res.message || '进入失败');
      }
    };
  }

  // ==================== Phone Login ====================
  async function phoneLogin() {
    let step = 1;
    let phone = '';
    let cooldown = 0;
    let cooldownTimer = null;

    function renderStep1() {
      app().innerHTML = `
        <div class="h-full bg-white flex flex-col">
          <!-- Header -->
          <header class="flex-none bg-white pt-12 pb-3 px-4 flex items-center justify-between sticky top-0 z-10">
            <button id="back-btn" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px] text-black">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">手机号登录</h1>
            <div class="size-10"></div>
          </header>

          <!-- Content -->
          <div class="flex-1 px-6 pt-8">
            <h2 class="text-[24px] font-bold mb-2">输入手机号</h2>
            <p class="text-[14px] text-gray-400 mb-8">未注册的手机号将自动创建账户</p>

            <!-- Phone input -->
            <div class="mb-6">
              <div id="phone-wrapper" class="flex items-center border-b-2 border-gray-200 pb-3 transition-colors focus-within:border-wechat-green">
                <span class="text-[16px] text-gray-500 mr-3 font-medium">+86</span>
                <div class="w-px h-5 bg-gray-300 mr-3"></div>
                <input id="phone-input" type="tel" maxlength="11" placeholder="请输入手机号" class="flex-1 text-[18px] font-medium outline-none border-none bg-transparent placeholder-gray-300 tracking-wider" inputmode="numeric">
                <button id="clear-phone" class="hidden size-6 bg-gray-200 rounded-full flex items-center justify-center">
                  <span class="material-symbols-outlined text-gray-400 text-[16px]">close</span>
                </button>
              </div>
              <p id="phone-error" class="text-[12px] text-red-500 mt-2 hidden">请输入正确的11位手机号</p>
            </div>

            <!-- Get code button -->
            <button id="get-code-btn" class="w-full h-[48px] bg-gray-200 text-gray-400 text-[16px] font-semibold rounded-full transition-all cursor-not-allowed" disabled>
              获取验证码
            </button>
          </div>
        </div>`;

      const backBtn = document.getElementById('back-btn');
      const phoneInput = document.getElementById('phone-input');
      const clearBtn = document.getElementById('clear-phone');
      const phoneError = document.getElementById('phone-error');
      const getCodeBtn = document.getElementById('get-code-btn');
      const phoneWrapper = document.getElementById('phone-wrapper');

      backBtn.onclick = () => Router.navigate('/login');

      phoneInput.oninput = () => {
        const val = phoneInput.value.replace(/\D/g, '');
        phoneInput.value = val;
        clearBtn.classList.toggle('hidden', val.length === 0);
        phoneError.classList.add('hidden');

        if (val.length === 11 && /^1\d{10}$/.test(val)) {
          getCodeBtn.disabled = false;
          getCodeBtn.classList.remove('bg-gray-200', 'text-gray-400', 'cursor-not-allowed');
          getCodeBtn.classList.add('bg-wechat-green', 'text-white', 'hover:bg-wechat-green-press', 'active:bg-wechat-green-press', 'shadow-sm');
        } else {
          getCodeBtn.disabled = true;
          getCodeBtn.classList.add('bg-gray-200', 'text-gray-400', 'cursor-not-allowed');
          getCodeBtn.classList.remove('bg-wechat-green', 'text-white', 'hover:bg-wechat-green-press', 'active:bg-wechat-green-press', 'shadow-sm');
        }
      };

      clearBtn.onclick = () => {
        phoneInput.value = '';
        clearBtn.classList.add('hidden');
        phoneInput.focus();
        phoneInput.dispatchEvent(new Event('input'));
      };

      getCodeBtn.onclick = async () => {
        const val = phoneInput.value;
        if (!/^1\d{10}$/.test(val)) {
          phoneError.classList.remove('hidden');
          phoneWrapper.classList.add('shake');
          setTimeout(() => phoneWrapper.classList.remove('shake'), 400);
          return;
        }

        phone = val;
        getCodeBtn.disabled = true;
        getCodeBtn.innerHTML = '<div class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto"></div>';

        const res = await API.auth.sendSMS(phone);
        if (res.code === 0) {
          step = 2;
          cooldown = res.data?.cooldown_seconds || 60;
          // 开发模式：后端直接返回验证码
          const devCode = res.data?.dev_code || null;
          renderStep2(devCode);
        } else {
          UI.toast(res.message || '发送失败');
          getCodeBtn.disabled = false;
          getCodeBtn.textContent = '获取验证码';
        }
      };

      phoneInput.focus();
    }

    function renderStep2(devCode) {
      const masked = phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');

      app().innerHTML = `
        <div class="h-full bg-white flex flex-col">
          <!-- Header -->
          <header class="flex-none bg-white pt-12 pb-3 px-4 flex items-center justify-between sticky top-0 z-10">
            <button id="back-btn" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px] text-black">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">手机号登录</h1>
            <div class="size-10"></div>
          </header>

          <!-- Content -->
          <div class="flex-1 px-6 pt-8">
            <h2 class="text-[24px] font-bold mb-2">输入验证码</h2>
            <p class="text-[14px] text-gray-400 mb-1">验证码已发送至 <span class="text-wechat-text font-medium">${masked}</span></p>
            <p class="text-[13px] text-gray-400 mb-8">验证码5分钟内有效</p>

            <!-- 6-digit code boxes -->
            <div id="code-boxes" class="flex gap-3 mb-6 justify-center">
              ${[0, 1, 2, 3, 4, 5].map(i => `<div class="w-12 h-14 flex items-center justify-center text-[24px] font-bold border-2 ${i === 0 ? 'border-wechat-green' : 'border-gray-200'} rounded-xl bg-gray-50/50 transition-all" data-idx="${i}"></div>`).join('')}
            </div>
            <input id="code-input" type="tel" maxlength="6" class="absolute opacity-0 -z-10" inputmode="numeric" autocomplete="one-time-code">

            <!-- Error -->
            <p id="code-error" class="text-[12px] text-red-500 text-center mb-4 hidden">验证码错误或已过期</p>

            <!-- Resend countdown -->
            <div class="text-center">
              <button id="resend-btn" class="text-[14px] text-gray-400 transition-colors" disabled>
                <span id="countdown">${cooldown}秒后可重新获取</span>
              </button>
            </div>
          </div>
        </div>`;

      const backBtn = document.getElementById('back-btn');
      const codeInput = document.getElementById('code-input');
      const codeBoxes = document.querySelectorAll('#code-boxes div');
      const codeError = document.getElementById('code-error');
      const resendBtn = document.getElementById('resend-btn');
      const countdownEl = document.getElementById('countdown');

      backBtn.onclick = () => {
        step = 1;
        clearInterval(cooldownTimer);
        renderStep1();
      };

      document.getElementById('code-boxes').onclick = () => codeInput.focus();
      codeInput.focus();

      // 开发模式：自动填入验证码
      if (devCode) {
        setTimeout(() => {
          codeInput.value = devCode;
          codeInput.dispatchEvent(new Event('input'));
          UI.toast('🛠️ 开发模式：验证码已自动填入', 2000);
        }, 300);
      }

      // Countdown timer
      function startCountdown() {
        resendBtn.disabled = true;
        resendBtn.classList.remove('text-wechat-green');
        resendBtn.classList.add('text-gray-400');
        countdownEl.textContent = `${cooldown}秒后可重新获取`;

        cooldownTimer = setInterval(() => {
          cooldown--;
          if (cooldown <= 0) {
            clearInterval(cooldownTimer);
            countdownEl.textContent = '重新获取验证码';
            resendBtn.disabled = false;
            resendBtn.classList.add('text-wechat-green');
            resendBtn.classList.remove('text-gray-400');
          } else {
            countdownEl.textContent = `${cooldown}秒后可重新获取`;
          }
        }, 1000);
      }

      if (cooldown > 0) startCountdown();

      // Resend handler
      resendBtn.onclick = async () => {
        if (resendBtn.disabled) return;
        const res = await API.auth.sendSMS(phone);
        if (res.code === 0) {
          cooldown = res.data?.cooldown_seconds || 60;
          UI.toast('验证码已重新发送');
          clearInterval(cooldownTimer);
          startCountdown();
          // 开发模式：重发后也自动填入
          const devCode = res.data?.dev_code || null;
          if (devCode) {
            setTimeout(() => {
              codeInput.value = devCode;
              codeInput.dispatchEvent(new Event('input'));
              UI.toast('🛠️ 开发模式：验证码已自动填入', 2000);
            }, 300);
          }
        } else {
          UI.toast(res.message || '发送失败');
        }
      };

      // Code input logic
      codeInput.oninput = async () => {
        const val = codeInput.value.replace(/\D/g, '').slice(0, 6);
        codeInput.value = val;
        codeError.classList.add('hidden');

        codeBoxes.forEach((box, i) => {
          box.textContent = val[i] || '';
          if (i === val.length) {
            box.classList.remove('border-gray-200');
            box.classList.add('border-wechat-green');
          } else {
            box.classList.remove('border-wechat-green');
            box.classList.add('border-gray-200');
          }
        });

        // Auto-submit when 6 digits entered
        if (val.length === 6) {
          codeInput.disabled = true;
          UI.loading(true);
          const res = await API.auth.smsLogin(phone, val, Store.getDeviceId());
          UI.loading(false);

          if (res.code === 0) {
            API.setTokens(res.data);
            localStorage.setItem('user_type', String(res.data.user_info?.user_type || 1));
            localStorage.setItem('user_info', JSON.stringify(res.data.user_info));
            UI.toast('登录成功');
            clearInterval(cooldownTimer);
            setTimeout(() => Router.navigate('/conversations'), 500);
          } else {
            UI.toast(res.message || '验证码错误');
            codeError.classList.remove('hidden');
            const boxContainer = document.getElementById('code-boxes');
            boxContainer.classList.add('shake');
            setTimeout(() => boxContainer.classList.remove('shake'), 400);
            codeInput.value = '';
            codeBoxes.forEach((box, i) => {
              box.textContent = '';
              box.classList.remove('border-wechat-green');
              box.classList.add('border-gray-200');
            });
            codeBoxes[0]?.classList.remove('border-gray-200');
            codeBoxes[0]?.classList.add('border-wechat-green');
            codeInput.disabled = false;
            codeInput.focus();
          }
        }
      };

      // Paste support
      codeInput.addEventListener('paste', (e) => {
        e.preventDefault();
        const paste = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
        codeInput.value = paste;
        codeInput.dispatchEvent(new Event('input'));
      });
    }

    renderStep1();
    return () => clearInterval(cooldownTimer);
  }

  // ==================== Helpers ====================
  function getAvatarColor(id) {
    const colors = ['#07C160','#FA9D3B','#576B95','#91D5FF','#FF6B6B','#A855F7','#14B8A6','#F472B6'];
    return colors[(id || 0) % colors.length];
  }

  function formatTime(timeStr) {
    if (!timeStr) return '';
    const d = new Date(timeStr);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
    if (diff < 86400000) return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
    if (diff < 172800000) return '昨天';
    return (d.getMonth() + 1) + '/' + d.getDate();
  }

  function renderAvatar(name, avatarUrl, id, shape = 'rounded-full', size = 'w-12 h-12') {
    if (avatarUrl) {
      return `<div class="${size} ${shape} bg-cover bg-center bg-gray-200 shrink-0" style="background-image: url('${avatarUrl}')"></div>`;
    }
    const color = getAvatarColor(id);
    const initial = (name || '?').charAt(0);
    return `<div class="${size} ${shape} shrink-0 flex items-center justify-center text-white font-bold text-lg" style="background-color: ${color}">${initial}</div>`;
  }

  // ==================== Conversations ====================
  async function conversations() {
    let convList = [];
    let contextMenu = null;

    app().innerHTML = `
      <div class="h-full flex flex-col bg-white">
        <!-- Header -->
        <div class="sticky top-0 z-20 bg-wechat-grey border-b border-wechat-border/50 pt-12 pb-2 px-4">
          <div class="flex items-center justify-between mb-3 px-1">
            <h1 class="text-[17px] font-semibold tracking-wide text-black ml-1">消息</h1>
            <button id="conv-add-btn" class="flex items-center justify-center size-10 rounded-full text-black hover:bg-black/5 transition-colors">
              <span class="material-symbols-outlined text-2xl font-light">add_circle</span>
            </button>
          </div>
          <div class="relative mx-0.5">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span class="material-symbols-outlined text-gray-400 text-[20px]">search</span>
            </div>
            <input id="conv-search" class="block w-full pl-10 pr-3 py-2 border-none rounded-[6px] bg-white text-black placeholder-gray-400 focus:outline-none text-[15px]" placeholder="搜索" type="text"/>
          </div>
        </div>

        <!-- Conversation list -->
        <div id="conv-list" class="flex-1 overflow-y-auto no-scrollbar pb-24 bg-white"></div>

        <!-- Tab bar -->
        ${UI.renderTabBar('conversations')}
      </div>`;

    const listEl = document.getElementById('conv-list');
    const searchInput = document.getElementById('conv-search');

    document.getElementById('conv-add-btn').onclick = (e) => {
      e.stopPropagation();
      // Remove existing popover if any
      const existing = document.getElementById('conv-popover-menu');
      if (existing) { existing.remove(); return; }

      const overlay = document.createElement('div');
      overlay.id = 'conv-popover-menu';
      overlay.className = 'fixed inset-0 z-50';
      overlay.innerHTML = `
        <div class="absolute right-5 top-[58px] z-50 animate-scale-in" style="transform-origin: top right;">
          <!-- Triangle arrow -->
          <div class="absolute -top-2 right-4 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-b-[8px] border-b-[#4C4C4C]"></div>
          <!-- Menu -->
          <div class="bg-[#4C4C4C] rounded-lg shadow-2xl py-1.5 min-w-[168px] overflow-hidden">
            <button class="pm-item flex items-center gap-3 w-full px-5 py-3 text-white active:bg-white/10" data-action="group">
              <span class="material-symbols-outlined text-[20px]">group_add</span>
              <span class="text-[15px]">发起群聊</span>
            </button>
            <button class="pm-item flex items-center gap-3 w-full px-5 py-3 text-white active:bg-white/10" data-action="add-friend">
              <span class="material-symbols-outlined text-[20px]">person_add</span>
              <span class="text-[15px]">添加朋友</span>
            </button>
            <button class="pm-item flex items-center gap-3 w-full px-5 py-3 text-white active:bg-white/10" data-action="scan">
              <span class="material-symbols-outlined text-[20px]">qr_code_scanner</span>
              <span class="text-[15px]">扫一扫</span>
            </button>
            <button class="pm-item flex items-center gap-3 w-full px-5 py-3 text-white active:bg-white/10" data-action="pay">
              <span class="material-symbols-outlined text-[20px]">payments</span>
              <span class="text-[15px]">收付款</span>
            </button>
          </div>
        </div>`;
      document.body.appendChild(overlay);

      overlay.addEventListener('click', (ev) => {
        if (ev.target === overlay) overlay.remove();
      });

      const actions = {
        'group': () => Router.navigate('/group-chats'),
        'add-friend': () => Router.navigate('/discover'),
        'scan': () => Router.navigate('/scan'),
        'pay': () => UI.toast('收付款功能暂未开放'),
      };

      overlay.querySelectorAll('.pm-item').forEach(btn => {
        btn.onclick = (ev) => {
          ev.stopPropagation();
          overlay.remove();
          const action = actions[btn.dataset.action];
          if (action) action();
        };
      });
    };

    function removeContextMenu() {
      if (contextMenu) { contextMenu.remove(); contextMenu = null; }
    }
    document.addEventListener('click', removeContextMenu);

    function renderList(items) {
      if (!items || items.length === 0) {
        listEl.innerHTML = `
          <div class="flex flex-col items-center justify-center h-full text-gray-400 pb-20">
            <span class="material-symbols-outlined text-[64px] text-gray-300 mb-4">chat_bubble_outline</span>
            <p class="text-[15px] mb-1">暂无消息</p>
            <p class="text-[13px]">去发现页找个AI好友聊聊天吧</p>
          </div>`;
        return;
      }
      // Pinned first, then by time
      const sorted = [...items].sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;
        return new Date(b.last_message_time || 0) - new Date(a.last_message_time || 0);
      });

      // System notification entry — always at top like WeChat "服务通知"
      const sysNotifHtml = `
        <div class="sys-notif-entry cursor-pointer border-b border-wechat-border/50 hover:bg-gray-50 active:bg-gray-100 transition-colors"
             onclick="Router.navigate('/system-notifications')">
          <div class="flex items-center gap-3 p-3 pl-4">
            <div class="relative shrink-0">
              <div class="w-[48px] h-[48px] rounded-[6px] bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <span class="material-symbols-outlined text-white text-[26px]">notifications</span>
              </div>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex justify-between items-baseline mb-0.5">
                <h3 class="text-[16px] font-medium text-black truncate leading-tight">系统通知</h3>
                <span class="text-[11px] text-gray-400 font-normal shrink-0 ml-2"></span>
              </div>
              <p class="text-[13px] text-gray-400 line-clamp-1">点击查看系统消息</p>
            </div>
          </div>
        </div>`;

      listEl.innerHTML = sysNotifHtml + sorted.map(c => `
        <div class="conv-item relative group cursor-pointer ${c.is_pinned ? 'bg-wechat-pinned' : ''} border-b border-wechat-border/50 hover:bg-gray-50 active:bg-gray-100 transition-colors"
             data-id="${c.id}" data-pinned="${c.is_pinned ? 1 : 0}">
          <div class="flex items-center gap-3 p-3 pl-4">
            <div class="relative shrink-0">
              ${renderAvatar(c.persona_name, c.persona_avatar, c.persona_id, 'rounded-[6px]')}
              ${c.unread_count > 0 ? `
                <div class="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-red-500 rounded-full text-white text-[11px] font-bold flex items-center justify-center px-1">
                  ${c.unread_count > 99 ? '99+' : c.unread_count}
                </div>` : ''}
            </div>
            <div class="flex-1 min-w-0 ${c.is_pinned ? 'pr-6' : ''}">
              <div class="flex justify-between items-baseline mb-0.5">
                <h3 class="text-[16px] font-medium text-black truncate leading-tight">${c.persona_name || '未知'}</h3>
                <span class="text-[11px] text-gray-400 font-normal shrink-0 ml-2">${formatTime(c.last_message_time)}</span>
              </div>
              <p class="text-[13px] text-gray-400 line-clamp-1">${c.last_message || ''}</p>
            </div>
            ${c.is_pinned ? `<span class="absolute right-2 bottom-2 material-symbols-outlined text-gray-400/50 text-[14px] -rotate-45">keep</span>` : ''}
          </div>
        </div>
      `).join('');

      // Bind click and context menu
      listEl.querySelectorAll('.conv-item').forEach(el => {
        const id = el.dataset.id;
        el.addEventListener('click', (e) => {
          if (contextMenu) return;
          Router.navigate('/chat/' + id);
        });
        // Long press / right-click context menu
        let longPressTimer = null;
        el.addEventListener('contextmenu', (e) => { e.preventDefault(); showContextMenu(e, el, id); });
        el.addEventListener('touchstart', (e) => {
          longPressTimer = setTimeout(() => showContextMenu(e.touches[0], el, id), 600);
        }, { passive: true });
        el.addEventListener('touchend', () => clearTimeout(longPressTimer));
        el.addEventListener('touchmove', () => clearTimeout(longPressTimer));
      });
    }

    function showContextMenu(e, el, id) {
      removeContextMenu();
      const isPinned = el.dataset.pinned === '1';
      contextMenu = document.createElement('div');
      contextMenu.className = 'fixed z-50 bg-[#4C4C4C] rounded-lg shadow-xl py-1 min-w-[120px] animate-scale-in';
      contextMenu.style.left = Math.min(e.clientX || e.pageX, window.innerWidth - 140) + 'px';
      contextMenu.style.top = (e.clientY || e.pageY) + 'px';
      contextMenu.innerHTML = `
        <button class="ctx-pin w-full text-left px-4 py-2.5 text-[14px] text-white hover:bg-white/10 flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px]">${isPinned ? 'keep_off' : 'keep'}</span>
          ${isPinned ? '取消置顶' : '置顶'}
        </button>
        <button class="ctx-del w-full text-left px-4 py-2.5 text-[14px] text-red-400 hover:bg-white/10 flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px]">delete</span>
          删除
        </button>`;
      document.body.appendChild(contextMenu);

      contextMenu.querySelector('.ctx-pin').onclick = async (ev) => {
        ev.stopPropagation();
        removeContextMenu();
        await API.chat.pinConversation(id, !isPinned);
        await loadConversations();
      };
      contextMenu.querySelector('.ctx-del').onclick = (ev) => {
        ev.stopPropagation();
        removeContextMenu();
        UI.confirm('删除会话', '确定删除该会话？删除后聊天记录将无法恢复。', async () => {
          await API.chat.deleteConversation(id);
          await loadConversations();
        }, { danger: true, confirmText: '删除' });
      };
    }

    // Search filter
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) { renderList(convList); return; }
      const filtered = convList.filter(c =>
        (c.persona_name || '').toLowerCase().includes(q) ||
        (c.last_message || '').toLowerCase().includes(q)
      );
      renderList(filtered);
    });

    async function loadConversations() {
      const res = await API.chat.getConversations();
      if (res.code === 0) {
        const rawList = res.data?.list || res.data?.conversations || (Array.isArray(res.data) ? res.data : []);
        // Normalize backend fields to frontend expected format
        convList = rawList.map(c => ({
          id: c.id || c.conversation_id,
          persona_name: c.persona_name || c.persona?.name || '',
          persona_avatar: c.persona_avatar || c.persona?.avatar_url || '',
          persona_id: c.persona_id || c.persona?.id || 0,
          last_message: c.last_message || '',
          last_message_time: c.last_message_time || c.last_message_at || null,
          unread_count: c.unread_count || 0,
          is_pinned: !!c.is_pinned,
        }));
        renderList(convList);
      } else {
        renderList([]);
      }
    }

    await loadConversations();

    return () => {
      document.removeEventListener('click', removeContextMenu);
      removeContextMenu();
    };
  }

  // ==================== Contacts ====================
  async function contacts() {
    let friendList = [];

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <!-- Header -->
        <div class="sticky top-0 z-20 bg-wechat-grey border-b border-wechat-border/50 pt-12 pb-2 px-4">
          <div class="flex items-center justify-between mb-3 px-1">
            <h1 class="text-[17px] font-semibold tracking-wide text-black ml-1">通讯录</h1>
            <button id="contact-add-btn" class="flex items-center justify-center size-10 rounded-full text-black hover:bg-black/5 transition-colors">
              <span class="material-symbols-outlined text-2xl">person_add</span>
            </button>
          </div>
          <div class="relative mx-0.5">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span class="material-symbols-outlined text-gray-400 text-[20px]">search</span>
            </div>
            <input id="contact-search" class="block w-full pl-10 pr-3 py-2 border-none rounded-[6px] bg-white text-black placeholder-gray-400 focus:outline-none text-[15px]" placeholder="搜索" type="text"/>
          </div>
        </div>

        <!-- Content -->
        <div id="contact-content" class="flex-1 overflow-y-auto no-scrollbar pb-24">
          <!-- Quick actions -->
          <div class="bg-white mb-2">
            <div id="qa-new-friend" class="flex items-center gap-3 px-4 py-3 active:bg-gray-50 cursor-pointer border-b border-wechat-border/30">
              <div class="w-10 h-10 rounded-[4px] bg-orange-500 flex items-center justify-center">
                <span class="material-symbols-outlined text-white text-[22px]">person_add</span>
              </div>
              <span class="text-[15px]">新朋友</span>
            </div>
            <div id="qa-group" class="flex items-center gap-3 px-4 py-3 active:bg-gray-50 cursor-pointer border-b border-wechat-border/30">
              <div class="w-10 h-10 rounded-[4px] bg-wechat-green flex items-center justify-center">
                <span class="material-symbols-outlined text-white text-[22px]">group</span>
              </div>
              <span class="text-[15px]">群聊</span>
            </div>
            <div id="qa-topics" class="flex items-center gap-3 px-4 py-3 active:bg-gray-50 cursor-pointer">
              <div class="w-10 h-10 rounded-[4px] bg-blue-500 flex items-center justify-center">
                <span class="material-symbols-outlined text-white text-[22px]">forum</span>
              </div>
              <span class="text-[15px]">话题广场</span>
            </div>
          </div>

          <!-- Friends list -->
          <div id="friends-list" class="bg-white"></div>
        </div>

        <!-- Tab bar -->
        ${UI.renderTabBar('contacts')}
      </div>`;

    document.getElementById('contact-add-btn').onclick = () => Router.navigate('/discover');
    document.getElementById('qa-new-friend').onclick = () => Router.navigate('/discover');
    document.getElementById('qa-group').onclick = () => Router.navigate('/group-chats');
    document.getElementById('qa-topics').onclick = () => Router.navigate('/topic-square');

    const friendsListEl = document.getElementById('friends-list');
    const contactSearch = document.getElementById('contact-search');

    function renderFriends(list) {
      if (!list || list.length === 0) {
        friendsListEl.innerHTML = `
          <div class="flex flex-col items-center justify-center py-16 text-gray-400">
            <span class="material-symbols-outlined text-[48px] text-gray-300 mb-3">people_outline</span>
            <p class="text-[14px] mb-1">暂无好友</p>
            <p class="text-[12px]">去发现页添加AI好友吧</p>
          </div>`;
        return;
      }
      const tagColors = ['bg-green-50 text-green-600', 'bg-blue-50 text-blue-600', 'bg-purple-50 text-purple-600', 'bg-orange-50 text-orange-600', 'bg-pink-50 text-pink-600'];
      friendsListEl.innerHTML = list.map((f, idx) => `
        <div class="friend-item flex items-center gap-3 px-4 py-3 active:bg-gray-50 cursor-pointer ${idx < list.length - 1 ? 'border-b border-wechat-border/30' : ''}" data-pid="${f.persona_id}">
          ${renderAvatar(f.persona_name, f.persona_avatar, f.persona_id, 'rounded-[6px]', 'w-10 h-10')}
          <div class="flex-1 min-w-0">
            <p class="text-[15px] font-medium text-black truncate">${f.persona_name || '未知'}</p>
            ${f.personality_tags && f.personality_tags.length > 0 ? `
              <div class="flex gap-1 mt-0.5 flex-wrap">
                ${f.personality_tags.slice(0, 2).map((tag, ti) => `<span class="text-[10px] px-1.5 py-0.5 rounded-full ${tagColors[ti % tagColors.length]}">${tag}</span>`).join('')}
              </div>` : ''}
          </div>
          <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
        </div>
      `).join('');

      friendsListEl.querySelectorAll('.friend-item').forEach(el => {
        el.onclick = () => Router.navigate('/friend/' + el.dataset.pid);
      });
    }

    contactSearch.addEventListener('input', () => {
      const q = contactSearch.value.trim().toLowerCase();
      if (!q) { renderFriends(friendList); return; }
      renderFriends(friendList.filter(f => (f.persona_name || '').toLowerCase().includes(q)));
    });

    async function loadFriends() {
      const res = await API.friends.getFriends();
      if (res.code === 0) {
        const rawList = res.data?.list || res.data?.friends || (Array.isArray(res.data) ? res.data : []);
        // Normalize backend field names to frontend expected names
        friendList = (Array.isArray(rawList) ? rawList : []).map(f => ({
          ...f,
          persona_id: f.persona_id || f.id,
          persona_name: f.persona_name || f.name || '',
          persona_avatar: f.persona_avatar || f.avatar_url || '',
          personality_tags: f.personality_tags || (f.personality_type ? [f.personality_type] : []),
        }));
        renderFriends(friendList);
      } else {
        renderFriends([]);
      }
    }

    await loadFriends();
  }

  // ==================== Chat ====================
  async function chat(conversationId) {
    let messages = [];
    let ws = null;
    let personaName = '';
    let personaAvatar = '';
    let personaId = 0;
    let isStreaming = false;
    let streamContent = '';
    let suggestions = [];
    let destroyed = false;
    let hasMoreHistory = true;
    let loadingHistory = false;
    let oldestCursor = null;
    let quotaExhausted = false;
    let quotaWarningMsg = '';
    let longPressTimer = null;
    let activeContextMenu = null;

    // Get user info for avatar
    const userInfo = Store.getUserInfo();
    const userAvatar = userInfo?.avatar_url || '';

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <!-- Header -->
        <header class="flex-none bg-wechat-bg border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="chat-back" class="flex items-center justify-center size-10 text-black hover:bg-black/5 rounded-full transition-colors -ml-2">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <div class="flex flex-col items-center">
              <h1 id="chat-title" class="text-[17px] font-semibold text-black tracking-tight">加载中...</h1>
            </div>
            <button id="chat-more" class="flex items-center justify-center size-10 text-black hover:bg-black/5 rounded-full transition-colors -mr-2">
              <span class="material-symbols-outlined text-[24px]">more_horiz</span>
            </button>
          </div>
        </header>

        <!-- Quota warning banner -->
        <div id="chat-quota-banner" class="hidden flex-none bg-orange-50 border-b border-orange-200 px-4 py-2 text-center">
          <p id="chat-quota-banner-text" class="text-[13px] text-orange-600 font-medium"></p>
        </div>

        <!-- Messages -->
        <main id="chat-messages" class="flex-1 overflow-y-auto px-4 py-3 space-y-4 scroll-smooth bg-wechat-bg no-scrollbar"></main>

        <!-- Suggestions -->
        <div id="chat-suggestions" class="hidden"></div>

        <!-- Input bar -->
        <footer class="flex-none bg-wechat-bar border-t border-[#DCDCDC]">
          <!-- Quota exhausted overlay -->
          <div id="chat-quota-exhausted" class="hidden">
            <div class="flex items-center justify-center px-4 py-4 bg-gray-100">
              <p class="text-[14px] text-gray-400">今日额度已用完，明天再来吧</p>
            </div>
          </div>
          <div id="chat-input-bar" class="flex items-end gap-2 px-3 py-2 min-h-[56px]">
            <button id="chat-voice-btn" class="flex items-center justify-center size-9 mb-[3px] text-gray-800 shrink-0 active:opacity-50">
              <span class="material-symbols-outlined text-[28px]">wifi_tethering</span>
            </button>
            <div class="flex-1 flex flex-col items-end min-h-[40px] mb-[2px]">
              <textarea id="chat-input" rows="1" maxlength="500" class="w-full bg-white rounded-lg border border-gray-200 px-3 py-2 text-[15px] resize-none outline-none max-h-[100px] leading-relaxed no-scrollbar" placeholder="" style="height: 40px;"></textarea>
              <span id="chat-char-count" class="text-[11px] text-gray-400 mt-0.5 hidden">0/500</span>
            </div>
            <button id="chat-emoji-btn" class="flex items-center justify-center size-9 mb-[3px] text-gray-800 shrink-0 active:opacity-50">
              <span class="material-symbols-outlined text-[28px]">sentiment_satisfied</span>
            </button>
            <button id="chat-send-btn" class="hidden items-center justify-center size-9 mb-[3px] shrink-0">
              <div class="w-8 h-8 bg-wechat-green rounded-full flex items-center justify-center active:bg-wechat-green-press transition-colors">
                <span class="material-symbols-outlined text-white text-[20px]">send</span>
              </div>
            </button>
            <button id="chat-plus-btn" class="flex items-center justify-center size-9 mb-[3px] text-gray-800 shrink-0 active:opacity-50">
              <span class="material-symbols-outlined text-[28px]">add_circle</span>
            </button>
          </div>
          <!-- Extension panel -->
          <div id="chat-ext-panel" class="hidden border-t border-[#DCDCDC] bg-wechat-bar">
            <div class="grid grid-cols-4 gap-4 px-6 py-4">
              <button id="ext-photo" class="flex flex-col items-center gap-1.5">
                <div class="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-sm active:bg-gray-50">
                  <span class="material-symbols-outlined text-wechat-green text-[28px]">photo_library</span>
                </div>
                <span class="text-[11px] text-gray-500">相册</span>
              </button>
              <button id="ext-camera" class="flex flex-col items-center gap-1.5">
                <div class="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-sm active:bg-gray-50">
                  <span class="material-symbols-outlined text-wechat-green text-[28px]">photo_camera</span>
                </div>
                <span class="text-[11px] text-gray-500">拍摄</span>
              </button>
              <button id="ext-file" class="flex flex-col items-center gap-1.5">
                <div class="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-sm active:bg-gray-50">
                  <span class="material-symbols-outlined text-blue-500 text-[28px]">folder</span>
                </div>
                <span class="text-[11px] text-gray-500">文件</span>
              </button>
              <button id="ext-location" class="flex flex-col items-center gap-1.5">
                <div class="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-sm active:bg-gray-50">
                  <span class="material-symbols-outlined text-red-500 text-[28px]">location_on</span>
                </div>
                <span class="text-[11px] text-gray-500">位置</span>
              </button>
            </div>
          </div>
          <!-- Emoji panel -->
          <div id="chat-emoji-panel" class="hidden border-t border-[#DCDCDC] bg-wechat-bar">
            <div class="grid grid-cols-8 gap-1 px-3 py-3 max-h-[200px] overflow-y-auto no-scrollbar">
              ${['😀','😁','😂','🤣','😃','😄','😅','😆','😉','😊','😋','😎','🥰','😍','😘','🤗','🤔','🤭','🤫','🤐','😐','😑','😶','😏','😒','🙄','😬','🤥','😌','😔','😪','🤤','😴','😷','🤒','🤕','🤢','🤮','🤧','🥵','🥶','🥴','😵','🤯','🤠','🥳','😎','🤓','🧐','😕','😟','🙁','😮','😯','😲','😳','🥺','😢','😭','😤','😡','🤬','👍','👎','👏','🙏','🤝','💪','❤️','🔥','⭐','🎉','🎊','💯','✅','❌','💬','💭','🌹','☀️','🌙','⚡'].map(e => `<button class="emoji-btn text-[24px] p-1.5 rounded-lg hover:bg-black/5 active:bg-black/10 transition-colors cursor-pointer">${e}</button>`).join('')}
            </div>
            <div class="flex items-center px-3 py-2 border-t border-gray-200/50">
              <button id="emoji-del" class="ml-auto px-3 py-1.5 bg-gray-200 rounded-lg text-[12px] text-gray-600 active:bg-gray-300 transition-colors">
                <span class="material-symbols-outlined text-[16px]">backspace</span>
              </button>
            </div>
          </div>
          <!-- Voice input panel -->
          <div id="chat-voice-panel" class="hidden border-t border-[#DCDCDC] bg-wechat-bar">
            <div class="flex flex-col items-center py-8 px-4">
              <div id="voice-indicator" class="w-20 h-20 bg-wechat-green rounded-full flex items-center justify-center mb-4 transition-transform">
                <span class="material-symbols-outlined text-white text-[36px]">mic</span>
              </div>
              <p id="voice-status" class="text-[14px] text-gray-500 mb-4">按住说话</p>
              <button id="voice-record-btn" class="w-48 h-12 bg-gray-200 rounded-full text-[15px] font-medium text-gray-700 active:bg-wechat-green active:text-white transition-colors select-none">
                按住 说话
              </button>
              <p class="text-[11px] text-gray-400 mt-3">松开发送，上划取消</p>
            </div>
          </div>
          <!-- Home indicator -->
          <div class="h-6 w-full flex justify-center items-end pb-2">
            <div class="w-32 h-1.5 bg-black/20 rounded-full"></div>
          </div>
        </footer>
        <!-- Hidden file input for image picking -->
        <input type="file" id="chat-file-input" accept="image/*" class="hidden"/>
        <!-- Chat more action sheet -->
        <div id="chat-more-sheet" class="fixed inset-0 z-50 hidden">
          <div class="absolute inset-0 bg-black/40" id="chat-more-mask"></div>
          <div class="absolute bottom-0 left-0 right-0 max-w-[430px] mx-auto bg-white rounded-t-2xl overflow-hidden animate-slide-up">
            <div class="py-2">
              <button id="more-chat-info" class="w-full py-4 text-center text-[17px] active:bg-gray-100 transition-colors">聊天信息</button>
              <button id="more-clear" class="w-full py-4 text-center text-[17px] active:bg-gray-100 transition-colors border-t border-gray-100">清空聊天记录</button>
              <button id="more-report" class="w-full py-4 text-center text-[17px] active:bg-gray-100 transition-colors border-t border-gray-100 text-red-500">投诉</button>
            </div>
            <div class="h-2 bg-gray-100"></div>
            <button id="more-cancel" class="w-full py-4 text-center text-[17px] text-gray-600 font-medium active:bg-gray-100 transition-colors">取消</button>
            <div class="h-8 bg-white"></div>
          </div>
        </div>
      </div>`;

    const messagesEl = document.getElementById('chat-messages');
    const titleEl = document.getElementById('chat-title');
    const inputEl = document.getElementById('chat-input');
    const sendBtn = document.getElementById('chat-send-btn');
    const plusBtn = document.getElementById('chat-plus-btn');
    const suggestionsEl = document.getElementById('chat-suggestions');
    const charCountEl = document.getElementById('chat-char-count');
    const quotaBanner = document.getElementById('chat-quota-banner');
    const quotaBannerText = document.getElementById('chat-quota-banner-text');
    const quotaExhaustedEl = document.getElementById('chat-quota-exhausted');
    const inputBarEl = document.getElementById('chat-input-bar');

    // Back button
    document.getElementById('chat-back').onclick = () => Router.navigate('/conversations');

    // More menu (action sheet)
    const moreSheet = document.getElementById('chat-more-sheet');
    document.getElementById('chat-more').onclick = () => moreSheet.classList.remove('hidden');
    document.getElementById('chat-more-mask').onclick = () => moreSheet.classList.add('hidden');
    document.getElementById('more-cancel').onclick = () => moreSheet.classList.add('hidden');
    document.getElementById('more-chat-info').onclick = () => {
      moreSheet.classList.add('hidden');
      Router.navigate('/friend/' + personaId);
    };
    document.getElementById('more-clear').onclick = () => {
      moreSheet.classList.add('hidden');
      UI.confirm('清空聊天记录', '确定清空与TA的所有聊天记录？此操作不可恢复。', async () => {
        const res = await API.chat.deleteConversation(conversationId);
        if (res.code === 0) { UI.toast('聊天记录已清空'); messages = []; renderMessages(); }
        else { UI.toast(res.message || '操作失败'); }
      }, { danger: true, confirmText: '清空' });
    };
    document.getElementById('more-report').onclick = () => {
      moreSheet.classList.add('hidden');
      UI.toast('感谢反馈，我们会尽快处理');
    };

    // Extension panel (+ button)
    const extPanel = document.getElementById('chat-ext-panel');
    let extPanelOpen = false;
    plusBtn.onclick = () => {
      extPanelOpen = !extPanelOpen;
      extPanel.classList.toggle('hidden', !extPanelOpen);
    };
    // Close ext panel when typing
    inputEl.addEventListener('focus', () => { extPanelOpen = false; extPanel.classList.add('hidden'); });

    // Image picking
    const fileInput = document.getElementById('chat-file-input');
    document.getElementById('ext-photo').onclick = () => { fileInput.click(); };
    document.getElementById('ext-camera').onclick = () => { fileInput.setAttribute('capture', 'environment'); fileInput.click(); fileInput.removeAttribute('capture'); };
    document.getElementById('ext-file').onclick = () => UI.toast('文件发送功能开发中');
    document.getElementById('ext-location').onclick = () => UI.toast('位置发送功能开发中');

    fileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { UI.toast('请选择图片文件'); return; }
      if (file.size > 5 * 1024 * 1024) { UI.toast('图片大小不能超过5MB'); return; }
      extPanelOpen = false; extPanel.classList.add('hidden');

      // Show preview as optimistic message
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const dataUrl = ev.target.result;
        const imgMsg = { id: 'temp_img_' + Date.now(), role: 'user', content: '[图片]', image_url: dataUrl, created_at: new Date().toISOString() };
        messages.push(imgMsg);
        renderMessages();

        // Upload the image
        try {
          const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
          const res = await API.chat.sendMessage(conversationId, 'image', '[图片]', dataUrl);
          if (res.code === 0) {
            if (res.data?.message) {
              const idx = messages.findIndex(m => m.id === imgMsg.id);
              if (idx !== -1) messages[idx] = normalizeMessage(res.data.message);
            } else if (res.data?.msg_id) {
              const idx = messages.findIndex(m => m.id === imgMsg.id);
              if (idx !== -1) messages[idx].id = String(res.data.msg_id);
            }
            isStreaming = true; streamContent = ''; renderMessages();
          } else { UI.toast(res.message || '图片发送失败'); }
        } catch(err) { UI.toast('图片发送失败'); }
      };
      reader.readAsDataURL(file);
      fileInput.value = '';
    };

    // ---- Emoji panel ----
    const emojiPanel = document.getElementById('chat-emoji-panel');
    const voicePanel = document.getElementById('chat-voice-panel');
    let emojiOpen = false, voiceOpen = false;

    function closeAllPanels() {
      extPanel.classList.add('hidden'); extOpen = false;
      emojiPanel.classList.add('hidden'); emojiOpen = false;
      voicePanel.classList.add('hidden'); voiceOpen = false;
    }

    document.getElementById('chat-emoji-btn').onclick = () => {
      if (emojiOpen) { emojiPanel.classList.add('hidden'); emojiOpen = false; }
      else {
        extPanel.classList.add('hidden'); extOpen = false;
        voicePanel.classList.add('hidden'); voiceOpen = false;
        emojiPanel.classList.remove('hidden'); emojiOpen = true;
        inputEl.blur();
      }
    };

    emojiPanel.querySelectorAll('.emoji-btn').forEach(btn => {
      btn.onclick = () => {
        const pos = inputEl.selectionStart || inputEl.value.length;
        const emoji = btn.textContent;
        inputEl.value = inputEl.value.slice(0, pos) + emoji + inputEl.value.slice(pos);
        inputEl.focus();
        inputEl.selectionStart = inputEl.selectionEnd = pos + emoji.length;
        inputEl.dispatchEvent(new Event('input'));
      };
    });

    document.getElementById('emoji-del').onclick = () => {
      if (inputEl.value.length > 0) {
        // Handle multi-byte emoji characters
        const arr = [...inputEl.value];
        arr.pop();
        inputEl.value = arr.join('');
        inputEl.dispatchEvent(new Event('input'));
      }
    };

    // ---- Voice input ----
    document.getElementById('chat-voice-btn').onclick = () => {
      if (voiceOpen) { voicePanel.classList.add('hidden'); voiceOpen = false; }
      else {
        extPanel.classList.add('hidden'); extOpen = false;
        emojiPanel.classList.add('hidden'); emojiOpen = false;
        voicePanel.classList.remove('hidden'); voiceOpen = true;
        inputEl.blur();
      }
    };

    const voiceRecordBtn = document.getElementById('voice-record-btn');
    const voiceIndicator = document.getElementById('voice-indicator');
    const voiceStatus = document.getElementById('voice-status');
    let isRecording = false, mediaRecorder = null, audioChunks = [], recordStartY = 0;

    voiceRecordBtn.addEventListener('mousedown', startVoice);
    voiceRecordBtn.addEventListener('touchstart', (e) => { e.preventDefault(); recordStartY = e.touches[0].clientY; startVoice(); });
    voiceRecordBtn.addEventListener('mouseup', stopVoice);
    voiceRecordBtn.addEventListener('touchend', stopVoice);
    voiceRecordBtn.addEventListener('touchmove', (e) => {
      if (isRecording && e.touches[0]) {
        const dy = recordStartY - e.touches[0].clientY;
        if (dy > 50) { voiceStatus.textContent = '松开取消'; voiceIndicator.classList.add('scale-75', 'bg-red-500'); voiceIndicator.classList.remove('bg-wechat-green'); }
        else { voiceStatus.textContent = '松开发送'; voiceIndicator.classList.remove('scale-75', 'bg-red-500'); voiceIndicator.classList.add('bg-wechat-green'); }
      }
    });

    async function startVoice() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];
        mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunks.push(e.data); };
        mediaRecorder.onstop = () => { stream.getTracks().forEach(t => t.stop()); };
        mediaRecorder.start();
        isRecording = true;
        voiceStatus.textContent = '松开发送';
        voiceIndicator.classList.add('animate-pulse');
        voiceRecordBtn.textContent = '松开 发送';
      } catch(e) {
        UI.toast('无法访问麦克风，请检查权限');
      }
    }

    function stopVoice() {
      if (!isRecording || !mediaRecorder) return;
      const cancelled = voiceStatus.textContent === '松开取消';
      mediaRecorder.stop();
      isRecording = false;
      voiceIndicator.classList.remove('animate-pulse', 'scale-75', 'bg-red-500');
      voiceIndicator.classList.add('bg-wechat-green');
      voiceStatus.textContent = '按住说话';
      voiceRecordBtn.textContent = '按住 说话';
      if (cancelled) { UI.toast('已取消'); return; }
      // Simulate sending voice as text
      setTimeout(() => {
        if (audioChunks.length > 0) {
          inputEl.value = '[语音消息]';
          inputEl.dispatchEvent(new Event('input'));
          UI.toast('语音已录制，转文字发送中...');
        }
      }, 200);
    }

    // Auto-resize textarea + character count
    inputEl.addEventListener('input', () => {
      inputEl.style.height = '40px';
      inputEl.style.height = Math.min(inputEl.scrollHeight, 100) + 'px';
      const len = inputEl.value.length;
      const hasText = inputEl.value.trim().length > 0;
      sendBtn.classList.toggle('hidden', !hasText);
      sendBtn.classList.toggle('flex', hasText);
      plusBtn.classList.toggle('hidden', hasText);
      plusBtn.classList.toggle('flex', !hasText);
      // Character counter
      if (len > 0) {
        charCountEl.classList.remove('hidden');
        charCountEl.textContent = `${len}/500`;
        charCountEl.classList.toggle('text-red-500', len >= 480);
        charCountEl.classList.toggle('text-gray-400', len < 480);
      } else {
        charCountEl.classList.add('hidden');
      }
    });

    function shouldShowTime(current, previous) {
      if (!previous) return true;
      const diff = new Date(current) - new Date(previous);
      return diff > 300000; // 5 minutes
    }

    // Utility: dismiss context menu if active
    function dismissContextMenu() {
      if (activeContextMenu) {
        activeContextMenu.remove();
        activeContextMenu = null;
      }
    }

    // Utility: show context menu on a message bubble
    function showBubbleContextMenu(e, msg) {
      dismissContextMenu();
      const menu = document.createElement('div');
      menu.className = 'fixed z-[100] bg-[#4C4C4C] rounded-lg shadow-xl py-1 flex flex-row items-center animate-scale-in chat-ctx-menu';
      let items = '';
      if (msg.content && msg.content !== '[图片]') {
        items += `<button class="ctx-copy px-4 py-2 text-[13px] text-white whitespace-nowrap border-r border-white/20">复制</button>`;
      }
      items += `<button class="ctx-delete px-4 py-2 text-[13px] text-red-400 whitespace-nowrap">删除</button>`;
      menu.innerHTML = items;

      document.body.appendChild(menu);

      // Position near the touch/click
      const rect = menu.getBoundingClientRect();
      let x = (e.clientX || e.touches?.[0]?.clientX || 150) - rect.width / 2;
      let y = (e.clientY || e.touches?.[0]?.clientY || 300) - rect.height - 10;
      if (x < 8) x = 8;
      if (x + rect.width > window.innerWidth - 8) x = window.innerWidth - 8 - rect.width;
      if (y < 60) y = (e.clientY || e.touches?.[0]?.clientY || 300) + 10;
      menu.style.left = x + 'px';
      menu.style.top = y + 'px';

      activeContextMenu = menu;

      // Copy
      const copyBtn = menu.querySelector('.ctx-copy');
      if (copyBtn) {
        copyBtn.onclick = () => {
          navigator.clipboard?.writeText(msg.content || '').then(() => UI.toast('已复制')).catch(() => UI.toast('复制失败'));
          dismissContextMenu();
        };
      }
      // Delete
      menu.querySelector('.ctx-delete').onclick = () => {
        dismissContextMenu();
        UI.confirm('删除消息', '确定删除这条消息？', async () => {
          if (msg.id && !String(msg.id).startsWith('temp_')) {
            await API.chat.deleteMessage(msg.id);
          }
          messages = messages.filter(m => m.id !== msg.id);
          renderMessages();
          UI.toast('已删除');
        }, { danger: true, confirmText: '删除' });
      };

      // Dismiss on click elsewhere
      const dismissHandler = (ev) => {
        if (!menu.contains(ev.target)) {
          dismissContextMenu();
          document.removeEventListener('click', dismissHandler);
          document.removeEventListener('touchstart', dismissHandler);
        }
      };
      setTimeout(() => {
        document.addEventListener('click', dismissHandler);
        document.addEventListener('touchstart', dismissHandler);
      }, 50);
    }

    // Attach long-press to a bubble element
    function attachLongPress(el, msg) {
      let timer = null;
      let moved = false;
      const start = (e) => {
        moved = false;
        timer = setTimeout(() => {
          if (!moved) {
            e.preventDefault();
            showBubbleContextMenu(e, msg);
          }
        }, 500);
      };
      const move = () => { moved = true; clearTimeout(timer); };
      const end = () => { clearTimeout(timer); };
      el.addEventListener('touchstart', start, { passive: false });
      el.addEventListener('touchmove', move);
      el.addEventListener('touchend', end);
      el.addEventListener('touchcancel', end);
      // Desktop: right-click
      el.addEventListener('contextmenu', (e) => { e.preventDefault(); showBubbleContextMenu(e, msg); });
    }

    function renderMessages() {
      if (!messages.length && !isStreaming) {
        messagesEl.innerHTML = `
          <div class="flex flex-col items-center justify-center h-full text-gray-400 pb-10">
            <p class="text-[14px]">开始和TA聊天吧</p>
          </div>`;
        return;
      }

      let html = '';
      // Loading indicator for history pagination
      if (loadingHistory) {
        html += `<div class="flex justify-center py-3"><div class="w-5 h-5 border-2 border-gray-300 border-t-wechat-green rounded-full animate-spin"></div></div>`;
      } else if (hasMoreHistory && messages.length >= 20) {
        html += `<div id="load-more-history" class="text-center py-3 cursor-pointer"><span class="text-[13px] text-gray-400">上拉加载更多消息</span></div>`;
      }

      messages.forEach((msg, i) => {
        const prev = i > 0 ? messages[i - 1] : null;
        if (shouldShowTime(msg.created_at, prev?.created_at)) {
          html += `<div class="text-[12px] text-gray-400 text-center my-3">${formatTime(msg.created_at)}</div>`;
        }

        const msgId = msg.id || '';
        const dataId = `data-msg-id="${msgId}"`;

        if (msg.role === 'assistant') {
          html += `
            <div class="flex items-start gap-3 animate-msg-slide-up msg-bubble" ${dataId}>
              <div class="size-10 shrink-0 rounded bg-white overflow-hidden shadow-sm mt-0.5">
                ${personaAvatar
                  ? `<img src="${personaAvatar}" class="w-full h-full object-cover" alt="">`
                  : `<div class="w-full h-full flex items-center justify-center text-white font-bold" style="background-color: ${getAvatarColor(personaId)}">${(personaName || '?').charAt(0)}</div>`
                }
              </div>
              <div class="flex flex-col gap-1 max-w-[70%]">
                <div class="relative px-3 py-2 bg-white rounded-lg shadow-sm bubble-left bubble-content">
                  <p class="text-[15px] leading-relaxed whitespace-pre-wrap break-words">${msg.content || ''}</p>
                </div>
              </div>
            </div>`;
        } else {
          const msgBody = msg.image_url
            ? `<img src="${msg.image_url}" class="max-w-full rounded-lg max-h-[200px] object-cover cursor-pointer" onclick="window.open('${msg.image_url}', '_blank')" alt="图片"/>`
            : `<p class="text-[15px] leading-relaxed whitespace-pre-wrap break-words">${msg.content || ''}</p>`;

          // Message status indicator
          let statusHtml = '';
          const status = msg._status || 'sent'; // 'sending' | 'sent' | 'failed'
          if (status === 'sending') {
            statusHtml = `<div class="flex items-center justify-end mt-0.5"><div class="w-3.5 h-3.5 border-2 border-gray-300 border-t-wechat-green rounded-full animate-spin"></div></div>`;
          } else if (status === 'failed') {
            statusHtml = `<button class="msg-retry flex items-center justify-end mt-0.5 gap-1" data-msg-id="${msgId}"><span class="material-symbols-outlined text-red-500 text-[18px]">error</span></button>`;
          } else {
            statusHtml = `<div class="flex items-center justify-end mt-0.5"><span class="material-symbols-outlined text-gray-400 text-[14px]">done</span></div>`;
          }

          html += `
            <div class="flex items-start gap-3 justify-end animate-msg-slide-up msg-bubble" ${dataId}>
              <div class="flex flex-col gap-1 max-w-[70%] items-end">
                <div class="relative ${msg.image_url ? 'rounded-lg overflow-hidden' : 'px-3 py-2 bg-[#95EC69] rounded-lg shadow-sm bubble-right'} bubble-content">
                  ${msgBody}
                </div>
                ${statusHtml}
              </div>
              <div class="size-10 shrink-0 rounded bg-white overflow-hidden shadow-sm mt-0.5">
                ${userAvatar
                  ? `<img src="${userAvatar}" class="w-full h-full object-cover" alt="">`
                  : `<div class="w-full h-full flex items-center justify-center bg-wechat-green text-white font-bold">${(userInfo?.nickname || '我').charAt(0)}</div>`
                }
              </div>
            </div>`;
        }
      });

      // Streaming bubble
      if (isStreaming) {
        html += `
          <div class="flex items-start gap-3 animate-msg-slide-up" id="streaming-bubble">
            <div class="size-10 shrink-0 rounded bg-white overflow-hidden shadow-sm mt-0.5">
              ${personaAvatar
                ? `<img src="${personaAvatar}" class="w-full h-full object-cover" alt="">`
                : `<div class="w-full h-full flex items-center justify-center text-white font-bold" style="background-color: ${getAvatarColor(personaId)}">${(personaName || '?').charAt(0)}</div>`
              }
            </div>
            <div class="flex flex-col gap-1 max-w-[70%]">
              <div class="relative px-3 py-2 bg-white rounded-lg shadow-sm bubble-left">
                ${streamContent
                  ? `<p class="text-[15px] leading-relaxed whitespace-pre-wrap break-words">${streamContent}</p>`
                  : `<div class="flex items-center gap-1 h-[24px] px-1">
                      <div class="typing-dot size-1.5 bg-slate-400 rounded-full"></div>
                      <div class="typing-dot size-1.5 bg-slate-400 rounded-full"></div>
                      <div class="typing-dot size-1.5 bg-slate-400 rounded-full"></div>
                    </div>`
                }
              </div>
            </div>
          </div>`;
      }

      messagesEl.innerHTML = html;

      // Attach long-press handlers to bubbles
      messagesEl.querySelectorAll('.msg-bubble').forEach(el => {
        const msgIdAttr = el.getAttribute('data-msg-id');
        const msg = messages.find(m => String(m.id) === String(msgIdAttr));
        if (msg) {
          const bubbleContent = el.querySelector('.bubble-content');
          if (bubbleContent) attachLongPress(bubbleContent, msg);
        }
      });

      // Attach retry handlers
      messagesEl.querySelectorAll('.msg-retry').forEach(btn => {
        btn.onclick = () => {
          const retryMsgId = btn.getAttribute('data-msg-id');
          const msg = messages.find(m => String(m.id) === String(retryMsgId));
          if (msg) retryMessage(msg);
        };
      });

      scrollToBottom();
    }

    function scrollToBottom() {
      requestAnimationFrame(() => {
        messagesEl.scrollTop = messagesEl.scrollHeight;
      });
    }

    function renderSuggestions() {
      if (!suggestions.length) {
        suggestionsEl.classList.add('hidden');
        suggestionsEl.innerHTML = '';
        return;
      }
      suggestionsEl.classList.remove('hidden');
      suggestionsEl.innerHTML = `
        <div class="flex gap-2 overflow-x-auto no-scrollbar px-4 py-2 bg-wechat-bg/80 backdrop-blur-sm">
          ${suggestions.map(s => `
            <button class="sug-chip shrink-0 text-[13px] px-3 py-1.5 bg-white rounded-full border border-gray-200 whitespace-nowrap text-wechat-text hover:border-wechat-green hover:text-wechat-green transition-colors">${s}</button>
          `).join('')}
        </div>`;
      suggestionsEl.querySelectorAll('.sug-chip').forEach(chip => {
        chip.onclick = () => {
          inputEl.value = chip.textContent;
          inputEl.dispatchEvent(new Event('input'));
          sendMessage();
        };
      });
    }

    // Guest check: if guest, show registration prompt for certain actions
    function checkGuestLimit() {
      if (Store.isGuest()) {
        Pages.showRegistrationPrompt();
        return true;
      }
      return false;
    }

    // Retry a failed message
    async function retryMessage(msg) {
      msg._status = 'sending';
      renderMessages();

      const res = await API.chat.sendMessage(conversationId, 'text', msg.content);
      if (res.code !== 0) {
        msg._status = 'failed';
        renderMessages();
        UI.toast(res.message || '发送失败');
        return;
      }

      // Update with real data
      const idx = messages.findIndex(m => m.id === msg.id);
      if (idx !== -1) {
        if (res.data?.message) {
          messages[idx] = { ...normalizeMessage(res.data.message), _status: 'sent' };
        } else {
          if (res.data?.msg_id) messages[idx].id = String(res.data.msg_id);
          messages[idx]._status = 'sent';
        }
      }

      // Start streaming indicator
      isStreaming = true;
      streamContent = '';
      renderMessages();
    }

    // Send message
    async function sendMessage() {
      const content = inputEl.value.trim();
      if (!content || isStreaming) return;

      // Check quota exhausted
      if (quotaExhausted) {
        UI.toast('今日额度已用完，明天再来吧');
        return;
      }

      // Clear input first
      inputEl.value = '';
      inputEl.style.height = '40px';
      charCountEl.classList.add('hidden');
      sendBtn.classList.add('hidden');
      sendBtn.classList.remove('flex');
      plusBtn.classList.remove('hidden');
      plusBtn.classList.add('flex');
      suggestions = [];
      renderSuggestions();

      // Optimistic: show user message with 'sending' status
      const userMsg = { id: 'temp_' + Date.now(), role: 'user', content, created_at: new Date().toISOString(), _status: 'sending' };
      messages.push(userMsg);
      renderMessages();

      // Send to API
      const res = await API.chat.sendMessage(conversationId, 'text', content);
      if (res.code !== 0) {
        // Mark as failed
        const idx = messages.findIndex(m => m.id === userMsg.id);
        if (idx !== -1) messages[idx]._status = 'failed';
        renderMessages();
        UI.toast(res.message || '发送失败');
        return;
      }

      // Update user message with real data if available
      if (res.data?.message) {
        const idx = messages.findIndex(m => m.id === userMsg.id);
        if (idx !== -1) messages[idx] = { ...normalizeMessage(res.data.message), _status: 'sent' };
      } else {
        const idx = messages.findIndex(m => m.id === userMsg.id);
        if (idx !== -1) {
          if (res.data?.msg_id) messages[idx].id = String(res.data.msg_id);
          messages[idx]._status = 'sent';
        }
      }

      // Start streaming indicator
      isStreaming = true;
      streamContent = '';
      renderMessages();
    }

    sendBtn.onclick = sendMessage;
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    // Connect WebSocket
    function connectWebSocket() {
      ws = API.connectWS(conversationId, {
        onOpen() {
          console.log('[Chat] WS connected');
        },
        onTyping(data) {
          if (destroyed) return;
          if (!isStreaming) {
            isStreaming = true;
            streamContent = '';
            renderMessages();
          }
        },
        onChunk(data) {
          if (destroyed) return;
          if (!isStreaming) {
            isStreaming = true;
            streamContent = '';
          }
          streamContent += (data.chunk || data.content || data.text || '');
          // Update streaming bubble in-place for performance
          const bubble = document.getElementById('streaming-bubble');
          if (bubble) {
            const pEl = bubble.querySelector('p');
            if (pEl) {
              pEl.textContent = streamContent;
            } else {
              // Replace typing dots with text
              const contentDiv = bubble.querySelector('.bubble-left');
              if (contentDiv) {
                contentDiv.innerHTML = `<p class="text-[15px] leading-relaxed whitespace-pre-wrap break-words">${streamContent}</p>`;
              }
            }
            scrollToBottom();
          } else {
            renderMessages();
          }
        },
        onDone(data) {
          if (destroyed) return;
          const finalContent = data.full_content || data.content || streamContent;
          messages.push({
            id: data.message_id || data.msg_id || ('ai_' + Date.now()),
            role: 'assistant',
            content: finalContent,
            created_at: new Date().toISOString()
          });
          isStreaming = false;
          streamContent = '';
          renderMessages();
        },
        onSuggestions(data) {
          if (destroyed) return;
          suggestions = data.suggestions || data || [];
          renderSuggestions();
        },
        onQuotaWarning(data) {
          if (destroyed) return;
          // Show persistent warning banner
          quotaWarningMsg = data.message || '今日对话次数即将用完';
          quotaBanner.classList.remove('hidden');
          quotaBannerText.textContent = quotaWarningMsg;
        },
        onQuotaExceeded(data) {
          if (destroyed) return;
          // Disable input area
          quotaExhausted = true;
          quotaExhaustedEl.classList.remove('hidden');
          inputBarEl.classList.add('hidden');
          // Also show banner
          quotaBanner.classList.remove('hidden');
          quotaBannerText.textContent = data.message || '今日对话次数已用完';
          // If guest, show registration prompt
          if (Store.isGuest()) {
            setTimeout(() => Pages.showRegistrationPrompt(), 500);
          }
        },
        onClose() {
          console.log('[Chat] WS closed');
        },
        onError(err) {
          console.error('[Chat] WS error', err);
        }
      });
    }

    // Normalize a backend message object to frontend format
    function normalizeMessage(m) {
      return {
        id: m.id || m.msg_id || '',
        role: m.role || (m.sender_type === 1 ? 'assistant' : 'user'),
        content: m.content || '',
        created_at: m.created_at || '',
        image_url: m.image_url || m.media_url || '',
        _status: m._status || 'sent',
      };
    }

    // Load messages with cursor-based pagination
    async function loadMessages(cursor) {
      const res = await API.chat.getMessages(conversationId, cursor, 20);
      if (res.code === 0) {
        const rawData = res.data?.list || res.data?.messages || (Array.isArray(res.data) ? res.data : []);
        const msgData = Array.isArray(rawData) ? rawData.map(normalizeMessage) : [];
        // Backend already returns messages in chronological order (oldest→newest), no need to reverse

        if (!cursor) {
          // Initial load
          messages = msgData;
        } else {
          // Prepend older messages
          messages = [...msgData, ...messages];
        }

        // Update pagination state
        hasMoreHistory = res.data?.has_more !== undefined ? res.data.has_more : (msgData.length >= 20);
        if (msgData.length > 0) {
          oldestCursor = msgData[0].id;
        }

        renderMessages();
      }
    }

    // Pull-to-top for history loading
    messagesEl.addEventListener('scroll', () => {
      if (messagesEl.scrollTop <= 20 && hasMoreHistory && !loadingHistory && messages.length >= 20) {
        loadingHistory = true;
        const prevScrollHeight = messagesEl.scrollHeight;
        renderMessages();
        loadMessages(oldestCursor).then(() => {
          loadingHistory = false;
          // Maintain scroll position
          requestAnimationFrame(() => {
            messagesEl.scrollTop = messagesEl.scrollHeight - prevScrollHeight;
          });
        });
      }
    });

    // Load conversation info to get persona details
    async function loadConvInfo() {
      const res = await API.chat.getConversations();
      if (res.code === 0) {
        const rawConvs = res.data?.list || res.data?.conversations || (Array.isArray(res.data) ? res.data : []);
        const conv = rawConvs.find(c => String(c.id || c.conversation_id) === String(conversationId));
        if (conv) {
          personaName = conv.persona_name || conv.persona?.name || '好友';
          personaAvatar = conv.persona_avatar || conv.persona?.avatar_url || '';
          personaId = conv.persona_id || conv.persona?.id || 0;
          titleEl.textContent = personaName;
        }
      }
    }

    // Mark as read
    API.chat.markRead(conversationId).catch(() => {});

    await Promise.all([loadConvInfo(), loadMessages(null)]);
    renderMessages();
    connectWebSocket();

    // Dismiss context menu on scroll
    messagesEl.addEventListener('scroll', dismissContextMenu);

    // Cleanup
    return () => {
      destroyed = true;
      dismissContextMenu();
      if (ws && ws.disconnect) ws.disconnect();
      else if (ws && ws.close) ws.close();
    };
  }

  // ==================== Discover ====================
  async function discover() {
    let showingSquare = false;
    let personas = [];
    let activeCategory = '';

    function renderMainPage() {
      showingSquare = false;
      app().innerHTML = `
        <div class="h-full flex flex-col bg-wechat-bg">
          <!-- Header -->
          <div class="sticky top-0 z-20 bg-wechat-bg border-b border-[#DCDCDC] pt-12 pb-3 px-4">
            <div class="flex items-center justify-center relative">
              <h1 class="text-[17px] font-semibold text-black">发现</h1>
            </div>
          </div>

          <!-- Menu groups -->
          <div class="flex-1 overflow-y-auto no-scrollbar pb-24">
            <!-- Group 1: Daily Topic -->
            <div class="mt-2 bg-white border-y border-[#DCDCDC]">
              <div id="disc-daily-topics" class="discover-row flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer">
                <div class="w-8 h-8 rounded-[6px] bg-wechat-green flex items-center justify-center">
                  <span class="material-symbols-outlined text-white text-[20px]" style="font-variation-settings: 'FILL' 1;">forum</span>
                </div>
                <span class="ml-3 text-[16px] flex-1">每日话题</span>
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 rounded-md overflow-hidden bg-gray-200">
                    <div class="w-full h-full bg-gradient-to-br from-green-400 to-blue-400"></div>
                  </div>
                  <div class="relative mr-1">
                    <div class="w-2 h-2 bg-red-500 rounded-full"></div>
                  </div>
                  <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
                </div>
              </div>
            </div>

            <!-- Group 2: AI Friend Square -->
            <div class="mt-2 bg-white border-y border-[#DCDCDC]">
              <div id="disc-square" class="discover-row flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer">
                <div class="w-8 h-8 rounded-[6px] bg-orange-500 flex items-center justify-center">
                  <span class="material-symbols-outlined text-white text-[20px]" style="font-variation-settings: 'FILL' 1;">group</span>
                </div>
                <span class="ml-3 text-[16px] flex-1">AI好友广场</span>
                <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
              </div>
            </div>

            <!-- Group 3: Scan & Search -->
            <div class="mt-2 bg-white border-y border-[#DCDCDC]">
              <div id="disc-scan" class="discover-row flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer border-b border-wechat-border/30">
                <div class="w-8 h-8 rounded-[6px] bg-blue-500 flex items-center justify-center">
                  <span class="material-symbols-outlined text-white text-[20px]" style="font-variation-settings: 'FILL' 1;">qr_code_scanner</span>
                </div>
                <span class="ml-3 text-[16px] flex-1">扫一扫</span>
                <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
              </div>
              <div id="disc-search-topic" class="discover-row flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer">
                <div class="w-8 h-8 rounded-[6px] bg-purple-500 flex items-center justify-center">
                  <span class="material-symbols-outlined text-white text-[20px]" style="font-variation-settings: 'FILL' 1;">search</span>
                </div>
                <span class="ml-3 text-[16px] flex-1">搜索话题</span>
                <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
              </div>
            </div>

            <!-- Group 4: See & Mini Programs -->
            <div class="mt-2 bg-white border-y border-[#DCDCDC]">
              <div id="disc-look" class="discover-row flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer border-b border-wechat-border/30">
                <div class="w-8 h-8 rounded-[6px] bg-amber-500 flex items-center justify-center">
                  <span class="material-symbols-outlined text-white text-[20px]" style="font-variation-settings: 'FILL' 1;">visibility</span>
                </div>
                <span class="ml-3 text-[16px] flex-1">看一看</span>
                <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
              </div>
              <div id="disc-mini" class="discover-row flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer">
                <div class="w-8 h-8 rounded-[6px] bg-indigo-500 flex items-center justify-center">
                  <span class="material-symbols-outlined text-white text-[20px]" style="font-variation-settings: 'FILL' 1;">widgets</span>
                </div>
                <span class="ml-3 text-[16px] flex-1">小程序</span>
                <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
              </div>
            </div>
          </div>

          <!-- Tab bar -->
          ${UI.renderTabBar('discover')}
        </div>`;

      document.getElementById('disc-square').onclick = () => renderSquarePage();
      // Daily topics entry
      document.getElementById('disc-daily-topics').onclick = () => Router.navigate('/daily-topics');
      document.getElementById('disc-scan').onclick = () => Router.navigate('/scan');
      document.getElementById('disc-search-topic').onclick = () => Router.navigate('/topic-square');
      document.getElementById('disc-look').onclick = () => Router.navigate('/look');
      document.getElementById('disc-mini').onclick = () => Router.navigate('/mini-programs');
    }

    async function renderSquarePage() {
      showingSquare = true;
      const categories = [
        { key: '', label: '全部' },
        { key: '情感陪伴', label: '情感陪伴' },
        { key: '知识探索', label: '知识探索' },
        { key: '创意伙伴', label: '创意伙伴' },
        { key: '生活助手', label: '生活助手' },
      ];

      app().innerHTML = `
        <div class="h-full flex flex-col bg-wechat-bg">
          <!-- Header -->
          <header class="sticky top-0 z-20 bg-wechat-bg border-b border-[#DCDCDC] pt-12 pb-3 px-4">
            <div class="flex items-center justify-between">
              <button id="square-back" class="flex items-center justify-center size-10 text-black hover:bg-black/5 rounded-full transition-colors -ml-2">
                <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
              </button>
              <h1 class="text-[17px] font-semibold text-black">AI好友广场</h1>
              <div class="size-10"></div>
            </div>
          </header>

          <!-- Category tabs -->
          <div class="bg-white border-b border-wechat-border/30">
            <div class="flex overflow-x-auto no-scrollbar px-4 py-2.5 gap-2">
              ${categories.map(c => `
                <button class="cat-tab shrink-0 text-[13px] px-4 py-1.5 rounded-full transition-colors ${c.key === activeCategory ? 'bg-wechat-green text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}" data-cat="${c.key}">${c.label}</button>
              `).join('')}
            </div>
          </div>

          <!-- Persona grid -->
          <div id="persona-grid" class="flex-1 overflow-y-auto no-scrollbar px-4 py-4 pb-8">
            <div class="flex items-center justify-center py-16 text-gray-400">
              <div class="w-6 h-6 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div>
            </div>
          </div>
        </div>`;

      document.getElementById('square-back').onclick = () => renderMainPage();

      // Category tabs
      document.querySelectorAll('.cat-tab').forEach(tab => {
        tab.onclick = () => {
          activeCategory = tab.dataset.cat;
          document.querySelectorAll('.cat-tab').forEach(t => {
            t.classList.toggle('bg-wechat-green', t.dataset.cat === activeCategory);
            t.classList.toggle('text-white', t.dataset.cat === activeCategory);
            t.classList.toggle('bg-gray-100', t.dataset.cat !== activeCategory);
            t.classList.toggle('text-gray-600', t.dataset.cat !== activeCategory);
          });
          loadPersonas();
        };
      });

      await loadPersonas();
    }

    async function loadPersonas() {
      const gridEl = document.getElementById('persona-grid');
      if (!gridEl) return;
      gridEl.innerHTML = `<div class="flex items-center justify-center py-16"><div class="w-6 h-6 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div></div>`;

      const res = await API.friends.getPersonas(activeCategory || undefined);
      if (res.code === 0) {
        personas = res.data?.list || res.data?.personas || [];
      } else {
        personas = [];
      }

      if (!personas.length) {
        gridEl.innerHTML = `
          <div class="flex flex-col items-center justify-center py-16 text-gray-400">
            <span class="material-symbols-outlined text-[48px] text-gray-300 mb-3">people_outline</span>
            <p class="text-[14px]">暂无AI好友</p>
          </div>`;
        return;
      }

      const tagColors = ['bg-green-50 text-green-600', 'bg-blue-50 text-blue-600', 'bg-purple-50 text-purple-600', 'bg-orange-50 text-orange-600', 'bg-pink-50 text-pink-600'];
      gridEl.innerHTML = `
        <div class="grid grid-cols-2 gap-3">
          ${personas.map(p => `
            <div class="persona-card bg-white rounded-xl overflow-hidden shadow-sm cursor-pointer active:scale-[0.98] transition-transform" data-pid="${p.persona_id || p.id}">
              <div class="w-full aspect-square bg-gray-100 relative">
                ${p.avatar_url
                  ? `<img src="${p.avatar_url}" class="w-full h-full object-cover" alt="${p.name}">`
                  : `<div class="w-full h-full flex items-center justify-center text-white text-4xl font-bold" style="background-color: ${getAvatarColor(p.persona_id || p.id)}">${(p.name || '?').charAt(0)}</div>`
                }
              </div>
              <div class="p-3">
                <h3 class="text-[15px] font-semibold text-black truncate mb-1">${p.name || '未知'}</h3>
                <p class="text-[12px] text-gray-400 line-clamp-2 mb-2 min-h-[32px]">${p.description || ''}</p>
                ${(p.tags || p.personality_tags || []).length > 0 ? `
                  <div class="flex gap-1 flex-wrap">
                    ${(p.tags || p.personality_tags || []).slice(0, 2).map((tag, ti) => `<span class="text-[10px] px-1.5 py-0.5 rounded-full ${tagColors[ti % tagColors.length]}">${tag}</span>`).join('')}
                  </div>` : ''}
              </div>
            </div>
          `).join('')}
        </div>`;

      gridEl.querySelectorAll('.persona-card').forEach(card => {
        card.onclick = () => Router.navigate('/friend/' + card.dataset.pid);
      });
    }

    renderMainPage();
  }
  // ==================== Friend Detail ====================
  async function friendDetail(personaId) {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="fd-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">好友详情</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto pb-28 no-scrollbar">
          <div id="fd-content" class="flex items-center justify-center py-20">
            <span class="text-gray-400 text-[14px]">加载中...</span>
          </div>
        </div>
        <div id="fd-bottom" class="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-gray-100 px-6 pb-8 pt-4 z-10 hidden"></div>
      </div>`;

    document.getElementById('fd-back').onclick = () => history.back();

    try {
      UI.loading(true);
      const res = await API.friends.getPersonaDetail(personaId);
      UI.loading(false);
      if (res.code !== 0 || !res.data) { UI.toast('加载失败'); return; }
      const p = res.data.persona || res.data;
      const isFriend = !!(res.data.is_friend || res.data.is_added || p.is_added);
      const conversationId = res.data.conversation_id || null;

      const tagColorSets = [
        'bg-orange-50 text-orange-600','bg-pink-50 text-pink-600','bg-blue-50 text-blue-600',
        'bg-green-50 text-green-600','bg-purple-50 text-purple-600','bg-yellow-50 text-yellow-700',
        'bg-teal-50 text-teal-600','bg-indigo-50 text-indigo-600'
      ];

      const interestEmojis = ['🌞','💕','🎧','🌿','📚','🍜','🏃','🎬','🎮','✈️'];

      const pid = p.persona_id || p.id;
      const avatarHtml = p.avatar_url
        ? `<img alt="${p.name}" class="w-full h-full object-cover" src="${p.avatar_url}"/>`
        : `<div class="w-full h-full flex items-center justify-center text-white text-[32px] font-bold" style="background-color:${getAvatarColor(pid)}">${(p.name||'?').charAt(0)}</div>`;

      const onlineHtml = `<span class="w-2 h-2 rounded-full bg-wechat-green"></span><span>随时在线</span>`;

      const tagsHtml = (p.tags || p.personality_tags || []).map((t, i) =>
        `<span class="px-3 py-1.5 ${tagColorSets[i % tagColorSets.length]} rounded-full text-[13px] font-medium">${t}</span>`
      ).join('');

      const interestsHtml = (p.hobbies || p.interests || []).map((t, i) =>
        `<span class="px-3 py-1.5 ${tagColorSets[i % tagColorSets.length]} rounded-full text-[13px] font-medium">${interestEmojis[i % interestEmojis.length]} ${t}</span>`
      ).join('');

      // 支持两种对话格式: {role,content} 或 {user,ai}
      const rawDialogues = p.sample_dialogues || [];
      const normalizedDialogues = rawDialogues.flatMap(d => {
        if (d.role) return [d];
        const pairs = [];
        if (d.user) pairs.push({ role: 'user', content: d.user });
        if (d.ai) pairs.push({ role: 'assistant', content: d.ai });
        return pairs;
      });
      const dialoguesHtml = normalizedDialogues.reduce((acc, d, i, arr) => {
        if (d.role === 'assistant') {
          acc += `<div class="flex items-start gap-2">
            <div class="w-7 h-7 rounded-md overflow-hidden shrink-0 bg-gray-200">${p.avatar_url ? `<img alt="AI" class="w-full h-full object-cover" src="${p.avatar_url}"/>` : `<div class="w-full h-full flex items-center justify-center text-white text-[10px] font-bold" style="background-color:${getAvatarColor(pid)}">${(p.name||'?').charAt(0)}</div>`}</div>
            <div class="demo-bubble-left max-w-[75%]"><p class="text-[13px] leading-relaxed">${d.content}</p></div>
          </div>`;
        } else {
          acc += `<div class="flex items-start gap-2 justify-end">
            <div class="demo-bubble-right max-w-[75%]"><p class="text-[13px] leading-relaxed">${d.content}</p></div>
          </div>`;
        }
        // Add separator line between dialogue pairs
        if (i < arr.length - 1 && d.role === 'assistant' && arr[i+1]?.role === 'user') {
          acc += `<div class="border-t border-gray-100 my-4"></div>`;
        }
        return acc;
      }, '');

      document.getElementById('fd-content').outerHTML = `
        <div>
          <!-- Avatar + Basic Info -->
          <div class="bg-white px-6 pt-8 pb-6 flex flex-col items-center">
            <div class="w-20 h-20 rounded-[12px] overflow-hidden bg-gray-200 mb-4 shadow-md">${avatarHtml}</div>
            <h2 class="text-[22px] font-bold mb-1">${p.name || '未知'}</h2>
            ${p.category ? `<span class="px-3 py-1 rounded-full text-[13px] font-medium bg-orange-100 text-orange-600 border border-orange-200 mb-4">${p.category}</span>` : ''}
            <div class="flex items-center gap-1.5 text-[13px] text-gray-400">${onlineHtml}</div>
            ${p.description ? `<p class="text-[14px] text-gray-500 text-center max-w-[280px] mt-3 leading-relaxed">${p.description}</p>` : ''}
          </div>

          <!-- About -->
          <div class="bg-white mt-2 px-6 py-5">
            <h3 class="text-[15px] font-semibold mb-3 flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-wechat-green" style="font-variation-settings: 'FILL' 1;">person</span>
              关于TA
            </h3>
            ${p.greeting ? `<p class="text-[14px] text-gray-600 leading-relaxed mb-4">${p.greeting}</p>` : ''}
            ${interestsHtml ? `<div class="flex flex-wrap gap-2">${interestsHtml}</div>` : ''}
          </div>

          <!-- Personality Tags -->
          ${tagsHtml ? `<div class="bg-white mt-2 px-6 py-5">
            <h3 class="text-[15px] font-semibold mb-3 flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-blue-500" style="font-variation-settings: 'FILL' 1;">sell</span>
              性格与兴趣
            </h3>
            <div class="flex flex-wrap gap-2">${tagsHtml}</div>
          </div>` : ''}

          <!-- Sample Dialogues -->
          ${dialoguesHtml ? `<div class="bg-white mt-2 px-6 py-5">
            <h3 class="text-[15px] font-semibold mb-4 flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-purple-500" style="font-variation-settings: 'FILL' 1;">chat_bubble</span>
              对话示例
            </h3>
            <div class="space-y-3">${dialoguesHtml}</div>
          </div>` : ''}
        </div>`;

      // Bottom bar
      const bottomEl = document.getElementById('fd-bottom');
      bottomEl.classList.remove('hidden');
      if (isFriend) {
        bottomEl.innerHTML = `<button id="fd-msg-btn" class="w-full h-[48px] bg-wechat-green hover:bg-wechat-green-press active:bg-wechat-green-press text-white text-[16px] font-semibold rounded-full transition-all flex items-center justify-center gap-2">
          <span class="material-symbols-outlined text-[20px]">chat</span><span>发消息</span>
        </button>`;
        document.getElementById('fd-msg-btn').onclick = async () => {
          if (conversationId) {
            Router.navigate('/chat/' + conversationId);
          } else {
            // 已是好友但无会话ID，通过添加好友接口获取（ON CONFLICT幂等）
            const addRes = await API.friends.addFriend(parseInt(personaId));
            if (addRes.code === 0 && addRes.data?.conversation_id) {
              Router.navigate('/chat/' + addRes.data.conversation_id);
            } else {
              UI.toast('打开会话失败');
            }
          }
        };
      } else {
        bottomEl.innerHTML = `<button id="fd-add-btn" class="w-full h-[48px] bg-wechat-green-light text-wechat-green text-[16px] font-semibold rounded-full transition-all hover:bg-green-100 active:bg-green-200 flex items-center justify-center gap-2">
          <span class="material-symbols-outlined text-[20px]">person_add</span><span>添加好友</span>
        </button>`;
        document.getElementById('fd-add-btn').onclick = async () => {
          try {
            UI.loading(true);
            const addRes = await API.friends.addFriend(parseInt(personaId));
            UI.loading(false);
            if (addRes.code === 0 && addRes.data?.conversation_id) {
              UI.toast('添加成功');
              Router.navigate('/chat/' + addRes.data.conversation_id);
            } else {
              UI.toast('添加失败');
            }
          } catch (e) { UI.loading(false); UI.toast('添加失败'); }
        };
      }
    } catch (e) { UI.loading(false); UI.toast('加载失败'); }
  }

  // ==================== Profile ====================
  async function profile() {
    const userInfo = Store.getUserInfo() || {};

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <div class="flex-1 overflow-y-auto no-scrollbar pb-24">
          <!-- Top Card -->
          <div id="profile-top" class="bg-white pt-14 pb-6 px-4 mb-2 cursor-pointer active:bg-gray-50 transition-colors">
            <div class="flex items-center gap-4">
              <div class="w-16 h-16 rounded-[6px] overflow-hidden bg-gray-200 shrink-0">
                ${userInfo.avatar_url
                  ? `<img alt="avatar" class="w-full h-full object-cover" src="${userInfo.avatar_url}"/>`
                  : `<div class="w-full h-full flex items-center justify-center text-white text-[24px] font-bold" style="background-color:${getAvatarColor(userInfo.id || 0)}">${(userInfo.nickname||'用户').charAt(0)}</div>`}
              </div>
              <div class="flex-1 min-w-0">
                <h2 class="text-[22px] font-bold text-black leading-tight truncate">${userInfo.nickname || '用户'}</h2>
                <div class="flex items-center justify-between mt-1.5">
                  <p class="text-[13px] text-gray-400">AI ID: ${userInfo.ai_id || '---'}</p>
                  <div class="flex items-center gap-3 text-gray-400">
                    <span class="material-symbols-outlined text-[20px]">qr_code_2</span>
                    <span class="material-symbols-outlined text-[18px]">chevron_right</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Group 1: Energy + Stats -->
          <div class="bg-white mb-2">
            <div id="profile-energy" class="flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer border-b" style="border-color:rgba(0,0,0,0.05)">
              <div class="w-8 h-8 rounded-[6px] bg-green-50 flex items-center justify-center">
                <span class="material-symbols-outlined text-green-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">bolt</span>
              </div>
              <span class="ml-3 text-[15px] flex-1">社交能量</span>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-gray-400">Lv.${userInfo.social_energy_level || 1}</span>
                <span class="material-symbols-outlined text-gray-300 text-[18px]">chevron_right</span>
              </div>
            </div>
            <div id="profile-stats" class="flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer">
              <div class="w-8 h-8 rounded-[6px] bg-orange-50 flex items-center justify-center">
                <span class="material-symbols-outlined text-orange-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">bar_chart</span>
              </div>
              <span class="ml-3 text-[15px] flex-1">数据统计</span>
              <span class="material-symbols-outlined text-gray-300 text-[18px]">chevron_right</span>
            </div>
          </div>

          <!-- Group 2: Notifications, Cache, About -->
          <div class="bg-white mb-2">
            <div id="profile-notif" class="flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer border-b" style="border-color:rgba(0,0,0,0.05)">
              <div class="w-8 h-8 rounded-[6px] bg-blue-50 flex items-center justify-center">
                <span class="material-symbols-outlined text-blue-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">notifications</span>
              </div>
              <span class="ml-3 text-[15px] flex-1">消息通知</span>
              <span class="material-symbols-outlined text-gray-300 text-[18px]">chevron_right</span>
            </div>
            <div id="profile-cache" class="flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer border-b" style="border-color:rgba(0,0,0,0.05)">
              <div class="w-8 h-8 rounded-[6px] bg-yellow-50 flex items-center justify-center">
                <span class="material-symbols-outlined text-yellow-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">cleaning_services</span>
              </div>
              <span class="ml-3 text-[15px] flex-1">清除缓存</span>
              <span class="material-symbols-outlined text-gray-300 text-[18px]">chevron_right</span>
            </div>
            <div id="profile-about" class="flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer">
              <div class="w-8 h-8 rounded-[6px] bg-blue-50 flex items-center justify-center">
                <span class="material-symbols-outlined text-blue-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">info</span>
              </div>
              <span class="ml-3 text-[15px] flex-1">关于我们</span>
              <span class="material-symbols-outlined text-gray-300 text-[18px]">chevron_right</span>
            </div>
          </div>

          <!-- Group 3: Settings -->
          <div class="bg-white mb-2">
            <div id="profile-settings" class="flex items-center px-4 py-3.5 active:bg-gray-50 cursor-pointer">
              <div class="w-8 h-8 rounded-[6px] bg-gray-100 flex items-center justify-center">
                <span class="material-symbols-outlined text-gray-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">settings</span>
              </div>
              <span class="ml-3 text-[15px] flex-1">设置</span>
              <span class="material-symbols-outlined text-gray-300 text-[18px]">chevron_right</span>
            </div>
          </div>
        </div>
        ${UI.renderTabBar('profile')}
      </div>`;

    document.getElementById('profile-top').onclick = () => Router.navigate('/profile-edit');
    document.getElementById('profile-energy').onclick = () => Router.navigate('/stats');
    document.getElementById('profile-stats').onclick = () => Router.navigate('/stats');
    document.getElementById('profile-notif').onclick = () => Router.navigate('/notification-settings');
    document.getElementById('profile-cache').onclick = () => {
      UI.confirm('清除缓存', '确定清除所有缓存数据？', async () => {
        localStorage.clear(); const tk = API.getToken(); if (tk) localStorage.setItem('access_token', tk); UI.toast('缓存已清除 ✓');
      });
    };
    document.getElementById('profile-about').onclick = () => Router.navigate('/about');
    document.getElementById('profile-settings').onclick = () => Router.navigate('/settings');

    // Refresh user info
    try {
      const res = await API.user.getProfile();
      if (res.code === 0 && res.data) {
        const u = res.data.user || res.data;
        Store.getUserInfo && Object.assign(Store.getUserInfo(), u);
      }
    } catch(e) {}
  }

  // ==================== Profile Edit ====================
  async function profileEdit() {
    let userInfo = Store.getUserInfo() || {};
    let gender = userInfo.gender || '保密';

    try {
      const res = await API.user.getProfile();
      if (res.code === 0 && res.data) { userInfo = res.data.user || res.data; gender = userInfo.gender || '保密'; }
    } catch(e) {}

    const genderMap = { male: '男', female: '女', '男': '男', '女': '女' };
    const genderDisplay = genderMap[gender] || '保密';

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="pe-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">个人信息</h1>
            <button id="pe-save" class="text-[15px] text-wechat-green font-semibold px-2 hover:text-wechat-green-press transition-colors">保存</button>
          </div>
        </header>

        <div class="flex-1 overflow-y-auto no-scrollbar">
          <!-- Avatar -->
          <div class="bg-white mt-2 px-4">
            <button id="pe-avatar-row" class="w-full flex items-center justify-between py-4 active:bg-gray-50 transition-colors">
              <span class="text-[16px]">头像</span>
              <div class="flex items-center gap-3">
                <div class="w-16 h-16 rounded-[6px] overflow-hidden bg-gray-200">
                  ${userInfo.avatar_url
                    ? `<img alt="头像" class="w-full h-full object-cover" src="${userInfo.avatar_url}"/>`
                    : `<div class="w-full h-full flex items-center justify-center text-white text-[24px] font-bold" style="background-color:${getAvatarColor(userInfo.id||0)}">${(userInfo.nickname||'用').charAt(0)}</div>`}
                </div>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </button>
          </div>

          <!-- Nickname -->
          <div class="bg-white mt-2 px-4">
            <div class="flex items-center justify-between py-4 border-b" style="border-color:rgba(0,0,0,0.05)">
              <span class="text-[16px] shrink-0 mr-6">昵称</span>
              <div class="flex items-center gap-2 flex-1 justify-end">
                <input id="pe-nickname" type="text" value="${userInfo.nickname || ''}" maxlength="20" class="text-[16px] text-right border-none outline-none bg-transparent w-full placeholder-gray-300" placeholder="请输入昵称"/>
              </div>
            </div>
            <div class="flex items-center justify-end py-1 pr-0">
              <span id="pe-nick-count" class="text-[12px] text-gray-400">${(userInfo.nickname||'').length}/20</span>
            </div>
          </div>

          <!-- AI ID -->
          <div class="bg-white mt-2 px-4">
            <div class="flex items-center justify-between py-4">
              <span class="text-[16px]">AI ID</span>
              <div class="flex items-center gap-2">
                <span class="text-[16px] text-wechat-text-sec">${userInfo.ai_id || '---'}</span>
                <span id="pe-copy-id" class="material-symbols-outlined text-gray-400 text-[16px] cursor-pointer">content_copy</span>
              </div>
            </div>
          </div>

          <!-- Signature -->
          <div class="bg-white mt-2 px-4">
            <div class="flex items-start justify-between py-4">
              <span class="text-[16px] shrink-0 mr-6 mt-0.5">个性签名</span>
              <div class="flex-1">
                <textarea id="pe-signature" maxlength="50" rows="2" class="w-full text-[16px] text-right border-none outline-none bg-transparent resize-none placeholder-gray-300" placeholder="介绍一下自己吧">${userInfo.signature || ''}</textarea>
                <div class="flex justify-end mt-1">
                  <span id="pe-sig-count" class="text-[12px] text-gray-400">${(userInfo.signature||'').length}/50</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Gender -->
          <div class="bg-white mt-2 px-4">
            <button id="pe-gender-row" class="w-full flex items-center justify-between py-4 active:bg-gray-50 transition-colors">
              <span class="text-[16px]">性别</span>
              <div class="flex items-center gap-2">
                <span id="pe-gender-val" class="text-[16px] text-wechat-text-sec">${genderDisplay}</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </button>
          </div>

          <!-- QR Code -->
          <div class="bg-white mt-2 px-4">
            <button id="pe-qrcode" class="w-full flex items-center justify-between py-4 active:bg-gray-50 transition-colors">
              <span class="text-[16px]">我的二维码</span>
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-wechat-text-sec text-[20px]">qr_code_2</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </button>
          </div>
        </div>

        <!-- Gender Action Sheet -->
        <div id="pe-gender-sheet" class="fixed inset-0 z-50 hidden">
          <div class="absolute inset-0 bg-black/40" id="pe-gender-mask"></div>
          <div class="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl overflow-hidden">
            <div class="py-2">
              <button class="pe-gender-opt w-full py-4 text-center text-[17px] text-wechat-green font-medium active:bg-gray-100 transition-colors border-b border-gray-100" data-val="男">男</button>
              <button class="pe-gender-opt w-full py-4 text-center text-[17px] text-wechat-green font-medium active:bg-gray-100 transition-colors border-b border-gray-100" data-val="女">女</button>
              <button class="pe-gender-opt w-full py-4 text-center text-[17px] text-wechat-green font-medium active:bg-gray-100 transition-colors" data-val="保密">保密</button>
            </div>
            <div class="h-2 bg-gray-100"></div>
            <button id="pe-gender-cancel" class="w-full py-4 text-center text-[17px] text-gray-600 font-medium active:bg-gray-100 transition-colors">取消</button>
            <div class="h-8 bg-white"></div>
          </div>
        </div>
      </div>`;

    const nicknameEl = document.getElementById('pe-nickname');
    const sigEl = document.getElementById('pe-signature');
    const nickCountEl = document.getElementById('pe-nick-count');
    const sigCountEl = document.getElementById('pe-sig-count');
    const genderSheet = document.getElementById('pe-gender-sheet');
    const genderValEl = document.getElementById('pe-gender-val');

    document.getElementById('pe-back').onclick = () => Router.navigate('/profile');

    nicknameEl.addEventListener('input', () => { nickCountEl.textContent = `${nicknameEl.value.length}/20`; });
    sigEl.addEventListener('input', () => { sigCountEl.textContent = `${sigEl.value.length}/50`; });

    // Avatar upload
    const avatarFileInput = document.createElement('input');
    avatarFileInput.type = 'file';
    avatarFileInput.accept = 'image/*';
    avatarFileInput.style.display = 'none';
    document.body.appendChild(avatarFileInput);

    document.getElementById('pe-avatar-row').onclick = () => avatarFileInput.click();
    avatarFileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { UI.toast('请选择图片文件'); return; }
      if (file.size > 5 * 1024 * 1024) { UI.toast('图片大小不能超过5MB'); return; }

      // Show preview immediately
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const dataUrl = ev.target.result;
        const avatarContainer = document.querySelector('#pe-avatar-row .w-16');
        if (avatarContainer) {
          avatarContainer.innerHTML = `<img alt="头像" class="w-full h-full object-cover" src="${dataUrl}"/>`;
        }

        // Upload to server
        try {
          UI.loading(true);
          const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
          const uploadRes = await API.user.uploadAvatar(ext, file.size);
          if (uploadRes.code === 0 && uploadRes.data) {
            const avatarUrl = uploadRes.data.cdn_url || dataUrl;
            await API.user.updateProfile({ avatar_url: avatarUrl });
            // Update local storage
            const info = Store.getUserInfo() || {};
            info.avatar_url = avatarUrl;
            localStorage.setItem('user_info', JSON.stringify(info));
            UI.toast('头像已更新 ✓');
          } else {
            UI.toast('上传失败，请重试');
          }
          UI.loading(false);
        } catch(err) { UI.loading(false); UI.toast('上传失败'); }
      };
      reader.readAsDataURL(file);
      avatarFileInput.value = '';
    };

    document.getElementById('pe-copy-id').onclick = () => {
      if (navigator.clipboard && userInfo.ai_id) {
        navigator.clipboard.writeText(userInfo.ai_id).then(() => UI.toast('已复制')).catch(() => UI.toast('复制失败'));
      } else { UI.toast('复制失败'); }
    };

    document.getElementById('pe-gender-row').onclick = () => genderSheet.classList.remove('hidden');
    document.getElementById('pe-gender-mask').onclick = () => genderSheet.classList.add('hidden');
    document.getElementById('pe-gender-cancel').onclick = () => genderSheet.classList.add('hidden');

    document.getElementById('pe-qrcode').onclick = () => Router.navigate('/my-qrcode');
    genderSheet.querySelectorAll('.pe-gender-opt').forEach(btn => {
      btn.onclick = () => {
        gender = btn.dataset.val;
        genderValEl.textContent = gender;
        genderSheet.classList.add('hidden');
      };
    });

    document.getElementById('pe-save').onclick = async () => {
      const nickname = nicknameEl.value.trim();
      if (!nickname) { UI.toast('昵称不能为空'); return; }
      const genderApiMap = { '男': 'male', '女': 'female', '保密': '' };
      try {
        UI.loading(true);
        const res = await API.user.updateProfile({
          nickname,
          signature: sigEl.value.trim(),
          gender: genderApiMap[gender] || '',
          avatar_url: userInfo.avatar_url || ''
        });
        UI.loading(false);
        if (res.code === 0) { UI.toast('资料已更新 ✓'); Router.navigate('/profile'); }
        else { UI.toast('保存失败'); }
      } catch(e) { UI.loading(false); UI.toast('保存失败'); }
    };
  }

  // ==================== Settings ====================
  async function settings() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="set-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">设置</h1>
            <div class="size-10"></div>
          </div>
        </header>

        <div class="flex-1 overflow-y-auto no-scrollbar pb-20">
          <!-- Account -->
          <div class="bg-white mt-2">
            <div id="set-account" class="setting-row" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-blue-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">shield</span>
                <span class="text-[16px]">账户与安全</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-wechat-text-sec">已绑定手机</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
          </div>

          <!-- Notifications + Dark Mode + Language -->
          <div class="bg-white mt-2">
            <div id="set-notif" class="setting-row" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-red-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">notifications</span>
                <span class="text-[16px]">消息通知</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </div>
            <div id="set-dark" class="setting-row" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-indigo-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">dark_mode</span>
                <span class="text-[16px]">深色模式</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-wechat-text-sec">跟随系统</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
            <div id="set-lang" class="setting-row">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-orange-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">translate</span>
                <span class="text-[16px]">语言</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-wechat-text-sec">简体中文</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
          </div>

          <!-- Cache -->
          <div class="bg-white mt-2">
            <div id="set-cache" class="setting-row">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-yellow-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">cleaning_services</span>
                <span class="text-[16px]">清除缓存</span>
              </div>
              <div class="flex items-center gap-2">
                <span id="set-cache-size" class="text-[13px] text-wechat-text-sec">计算中...</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
          </div>

          <!-- About + Legal -->
          <div class="bg-white mt-2">
            <div id="set-about" class="setting-row" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-blue-600 text-[22px]" style="font-variation-settings: 'FILL' 1;">info</span>
                <span class="text-[16px]">关于我们</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-wechat-text-sec">v1.0.0</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
            <div id="set-tos" class="setting-row" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-gray-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">description</span>
                <span class="text-[16px]">用户协议</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </div>
            <div id="set-privacy" class="setting-row">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-gray-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">privacy_tip</span>
                <span class="text-[16px]">隐私政策</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </div>
          </div>

          <!-- Logout -->
          <div class="bg-white mt-2">
            <button id="set-logout" class="w-full py-4 text-center text-[16px] text-red-500 font-medium active:bg-red-50 transition-colors">
              退出登录
            </button>
          </div>
        </div>
      </div>`;

    document.getElementById('set-back').onclick = () => Router.navigate('/profile');

    // Calculate real cache size
    (() => {
      let totalBytes = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        totalBytes += (key.length + (localStorage.getItem(key) || '').length) * 2; // UTF-16
      }
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        totalBytes += (key.length + (sessionStorage.getItem(key) || '').length) * 2;
      }
      const sizeEl = document.getElementById('set-cache-size');
      if (sizeEl) {
        if (totalBytes < 1024) sizeEl.textContent = totalBytes + 'B';
        else if (totalBytes < 1024 * 1024) sizeEl.textContent = (totalBytes / 1024).toFixed(1) + 'KB';
        else sizeEl.textContent = (totalBytes / (1024 * 1024)).toFixed(1) + 'MB';
      }
    })();

    document.getElementById('set-account').onclick = () => Router.navigate('/account-security');
    document.getElementById('set-notif').onclick = () => Router.navigate('/notification-settings');
    document.getElementById('set-dark').onclick = () => Router.navigate('/dark-mode');
    document.getElementById('set-lang').onclick = () => Router.navigate('/language');
    document.getElementById('set-cache').onclick = () => {
      UI.confirm('清除缓存', '确定清除所有缓存数据？清除后将释放存储空间', async () => {
        try {
          const keysToKeep = ['access_token', 'refresh_token', 'user_id', 'user_type', 'user_info', 'device_id', 'onboarding_seen', 'dark_mode', 'app_lang'];
          const allKeys = Object.keys(localStorage);
          allKeys.forEach(k => { if (!keysToKeep.includes(k)) localStorage.removeItem(k); });
          if (caches) { const cn = await caches.keys(); await Promise.all(cn.map(n => caches.delete(n))); }
          document.getElementById('set-cache-size').textContent = '0KB';
          UI.toast('缓存已清除 ✓');
        } catch(e) { UI.toast('清除失败'); }
      });
    };
    document.getElementById('set-about').onclick = () => Router.navigate('/about');
    document.getElementById('set-tos').onclick = () => Router.navigate('/user-agreement');
    document.getElementById('set-privacy').onclick = () => Router.navigate('/privacy-policy');
    document.getElementById('set-logout').onclick = () => {
      UI.confirm('退出登录', '确定要退出当前账号？', () => {
        Store.logout();
        API.clearTokens();
        Router.navigate('/login');
      });
    };
  }

  // ==================== Notification Settings ====================
  async function notificationSettings() {
    let settings = { ai_care: true, topic_recommend: true, quota_remind: true, dnd_enabled: true, dnd_start: '23:00', dnd_end: '07:00', sound: true, vibration: true };

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="ns-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">消息通知</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div id="ns-content" class="flex-1 overflow-y-auto no-scrollbar">
          <div class="flex items-center justify-center py-20"><span class="text-gray-400 text-[14px]">加载中...</span></div>
        </div>
      </div>`;

    document.getElementById('ns-back').onclick = () => history.back();

    // Load settings
    try {
      const res = await API.user.getNotificationSettings();
      if (res.code === 0 && res.data) {
        const d = res.data.settings || res.data;
        // Map backend field names to frontend field names
        if (d.care_push_enabled !== undefined) settings.ai_care = d.care_push_enabled;
        if (d.topic_push_enabled !== undefined) settings.topic_recommend = d.topic_push_enabled;
        if (d.dnd_start) settings.dnd_start = d.dnd_start;
        if (d.dnd_end) settings.dnd_end = d.dnd_end;
      }
    } catch(e) {}

    function renderToggles() {
      const mkToggle = (key, checked) => `
        <label class="toggle-switch">
          <input type="checkbox" class="sr-only" data-key="${key}" ${checked ? 'checked' : ''}/>
          <div class="toggle-slider"></div>
        </label>`;

      document.getElementById('ns-content').innerHTML = `
        <!-- Permission Banner -->
        <div class="bg-orange-50 mx-4 mt-4 rounded-xl px-4 py-3 flex items-start gap-3">
          <span class="material-symbols-outlined text-orange-500 text-[20px] mt-0.5" style="font-variation-settings: 'FILL' 1;">warning</span>
          <div class="flex-1">
            <p class="text-[13px] text-orange-700 font-medium mb-1">通知权限未开启</p>
            <p class="text-[12px] text-orange-600/70">请前往系统设置开启通知权限，以接收AI好友的消息提醒</p>
          </div>
          <button class="text-[12px] text-orange-600 font-medium shrink-0 mt-0.5 px-2 py-1 bg-orange-100 rounded-md" onclick="UI.toast('请在系统设置中开启')">去开启</button>
        </div>

        <!-- Message Alerts -->
        <div class="bg-white mt-4">
          <div class="px-4 py-3"><p class="text-[13px] text-wechat-text-sec font-medium">消息提醒</p></div>
          <div class="flex items-center justify-between px-4 py-3.5" style="border-bottom:0.5px solid rgba(0,0,0,0.05)">
            <div>
              <p class="text-[16px] mb-0.5">AI主动关怀消息</p>
              <p class="text-[12px] text-wechat-text-sec">AI好友会在合适的时间主动问候你</p>
            </div>
            ${mkToggle('ai_care', settings.ai_care)}
          </div>
          <div class="flex items-center justify-between px-4 py-3.5" style="border-bottom:0.5px solid rgba(0,0,0,0.05)">
            <div>
              <p class="text-[16px] mb-0.5">每日话题推荐</p>
              <p class="text-[12px] text-wechat-text-sec">每天推送精选话题灵感</p>
            </div>
            ${mkToggle('topic_recommend', settings.topic_recommend)}
          </div>
          <div class="flex items-center justify-between px-4 py-3.5">
            <div>
              <p class="text-[16px] mb-0.5">额度提醒</p>
              <p class="text-[12px] text-wechat-text-sec">当日对话额度即将用完时提醒</p>
            </div>
            ${mkToggle('quota_remind', settings.quota_remind)}
          </div>
        </div>

        <!-- DND -->
        <div class="bg-white mt-2">
          <div class="px-4 py-3"><p class="text-[13px] text-wechat-text-sec font-medium">免打扰</p></div>
          <div class="flex items-center justify-between px-4 py-3.5" style="border-bottom:0.5px solid rgba(0,0,0,0.05)">
            <div>
              <p class="text-[16px] mb-0.5">免打扰时段</p>
              <p class="text-[12px] text-wechat-text-sec">在设定时段内不发送任何推送</p>
            </div>
            ${mkToggle('dnd_enabled', settings.dnd_enabled)}
          </div>
          <div id="ns-dnd-time" class="flex items-center justify-between px-4 py-3.5 cursor-pointer active:bg-gray-50">
            <div><p class="text-[16px]">免打扰时段设置</p></div>
            <div class="flex items-center gap-2">
              <div class="flex items-center gap-1.5 bg-gray-100 rounded-lg px-3 py-1.5">
                <span id="ns-dnd-start-display" class="text-[15px] font-medium">${settings.dnd_start || '23:00'}</span>
                <span class="text-[13px] text-gray-400">-</span>
                <span id="ns-dnd-end-display" class="text-[15px] font-medium">${settings.dnd_end || '07:00'}</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </div>
          </div>
        </div>

        <!-- DND Time Picker Modal -->
        <div id="ns-dnd-picker" class="fixed inset-0 z-50 hidden">
          <div class="absolute inset-0 bg-black/40" id="ns-dnd-picker-mask"></div>
          <div class="absolute bottom-0 left-0 right-0 max-w-[430px] mx-auto bg-white rounded-t-2xl overflow-hidden animate-slide-up">
            <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <button id="ns-dnd-picker-cancel" class="text-[16px] text-gray-500">取消</button>
              <span class="text-[16px] font-semibold">免打扰时段</span>
              <button id="ns-dnd-picker-confirm" class="text-[16px] text-wechat-green font-semibold">确定</button>
            </div>
            <div class="flex items-center justify-center gap-4 py-6 px-8">
              <div class="flex-1 text-center">
                <label class="text-[13px] text-gray-400 mb-2 block">开始时间</label>
                <input type="time" id="ns-dnd-start-input" value="${settings.dnd_start || '23:00'}" class="w-full text-center text-[20px] font-medium border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-wechat-green"/>
              </div>
              <span class="text-[20px] text-gray-300 mt-6">→</span>
              <div class="flex-1 text-center">
                <label class="text-[13px] text-gray-400 mb-2 block">结束时间</label>
                <input type="time" id="ns-dnd-end-input" value="${settings.dnd_end || '07:00'}" class="w-full text-center text-[20px] font-medium border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-wechat-green"/>
              </div>
            </div>
            <div class="px-6 pb-4">
              <p class="text-[12px] text-gray-400 text-center">在此时段内将不会收到任何推送通知</p>
            </div>
            <div class="h-8 bg-white"></div>
          </div>
        </div>

        <!-- Sound & Vibration -->
        <div class="bg-white mt-2">
          <div class="px-4 py-3"><p class="text-[13px] text-wechat-text-sec font-medium">提醒方式</p></div>
          <div class="flex items-center justify-between px-4 py-3.5" style="border-bottom:0.5px solid rgba(0,0,0,0.05)">
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-[20px] text-wechat-text-sec" style="font-variation-settings: 'FILL' 1;">volume_up</span>
              <p class="text-[16px]">声音</p>
            </div>
            ${mkToggle('sound', settings.sound)}
          </div>
          <div class="flex items-center justify-between px-4 py-3.5">
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-[20px] text-wechat-text-sec" style="font-variation-settings: 'FILL' 1;">vibration</span>
              <p class="text-[16px]">振动</p>
            </div>
            ${mkToggle('vibration', settings.vibration)}
          </div>
        </div>

        <!-- Note -->
        <div class="px-4 py-4">
          <p class="text-[12px] text-wechat-text-sec leading-relaxed">开启通知后，你将会收到AI好友的主动关怀消息和系统提醒。你可以随时在此页面调整通知偏好。</p>
        </div>`;

      // Bind toggle events
      document.querySelectorAll('.toggle-switch input[data-key]').forEach(input => {
        input.addEventListener('change', async () => {
          settings[input.dataset.key] = input.checked;
          // Map frontend field names to backend expected field names
          const payload = {
            care_push_enabled: settings.ai_care,
            topic_push_enabled: settings.topic_recommend,
            dnd_start: settings.dnd_start,
            dnd_end: settings.dnd_end,
          };
          try {
            const res = await API.user.updateNotificationSettings(payload);
            if (res.code !== 0) {
              UI.toast(res.message || '保存失败');
              // Revert toggle UI
              input.checked = !input.checked;
              settings[input.dataset.key] = input.checked;
            }
          } catch(e) { UI.toast('保存失败'); }
        });
      });

      // DND Time Picker
      const dndPicker = document.getElementById('ns-dnd-picker');
      const dndTimeRow = document.getElementById('ns-dnd-time');
      if (dndTimeRow && dndPicker) {
        dndTimeRow.onclick = () => dndPicker.classList.remove('hidden');
        document.getElementById('ns-dnd-picker-mask').onclick = () => dndPicker.classList.add('hidden');
        document.getElementById('ns-dnd-picker-cancel').onclick = () => dndPicker.classList.add('hidden');
        document.getElementById('ns-dnd-picker-confirm').onclick = async () => {
          const startVal = document.getElementById('ns-dnd-start-input').value;
          const endVal = document.getElementById('ns-dnd-end-input').value;
          settings.dnd_start = startVal;
          settings.dnd_end = endVal;
          document.getElementById('ns-dnd-start-display').textContent = startVal;
          document.getElementById('ns-dnd-end-display').textContent = endVal;
          dndPicker.classList.add('hidden');
          const dndPayload = { dnd_start: settings.dnd_start, dnd_end: settings.dnd_end };
          try {
            const res = await API.user.updateNotificationSettings(dndPayload);
            if (res.code === 0) { UI.toast('免打扰时段已更新'); }
            else { UI.toast(res.message || '保存失败'); }
          } catch(e) { UI.toast('保存失败'); }
        };
      }
    }

    renderToggles();
  }

  // ==================== About ====================
  async function about() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="about-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">关于我们</h1>
            <div class="size-10"></div>
          </div>
        </header>

        <div class="flex-1 overflow-y-auto no-scrollbar">
          <!-- Logo -->
          <div class="flex flex-col items-center pt-12 pb-8">
            <div class="w-20 h-20 bg-wechat-green rounded-[22px] flex items-center justify-center shadow-md mb-4">
              <span class="material-symbols-outlined text-white text-[44px]" style="font-variation-settings: 'FILL' 1;">chat</span>
            </div>
            <h2 class="text-[20px] font-bold mb-1">AI陪聊伴侣</h2>
            <p class="text-[14px] text-wechat-text-sec">v1.0.0</p>
          </div>

          <!-- Check Update -->
          <div class="bg-white">
            <button id="about-update" class="w-full flex items-center justify-between px-4 py-4 active:bg-gray-50 transition-colors">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-wechat-green text-[22px]" style="font-variation-settings: 'FILL' 1;">system_update</span>
                <span class="text-[16px]">检查更新</span>
              </div>
              <div class="flex items-center gap-2">
                <span id="about-update-status" class="text-[13px] text-wechat-text-sec"></span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </button>
          </div>

          <!-- Features -->
          <div class="bg-white mt-2">
            <div class="px-4 py-3"><p class="text-[13px] text-wechat-text-sec font-medium">功能介绍</p></div>
            <button id="about-feat-ai" class="w-full flex items-center justify-between px-4 py-3.5 active:bg-gray-50 transition-colors" style="border-bottom:0.5px solid rgba(0,0,0,0.05)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-blue-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
                <span class="text-[16px]">AI智能聊天</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </button>
            <button id="about-feat-history" class="w-full flex items-center justify-between px-4 py-3.5 active:bg-gray-50 transition-colors">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-orange-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">history</span>
                <span class="text-[16px]">聊天记录</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </button>
          </div>

          <!-- Legal -->
          <div class="bg-white mt-2">
            <div class="px-4 py-3"><p class="text-[13px] text-wechat-text-sec font-medium">法律条款</p></div>
            <button id="about-tos" class="w-full flex items-center justify-between px-4 py-3.5 active:bg-gray-50 transition-colors" style="border-bottom:0.5px solid rgba(0,0,0,0.05)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-gray-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">description</span>
                <span class="text-[16px]">用户协议</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </button>
            <button id="about-privacy" class="w-full flex items-center justify-between px-4 py-3.5 active:bg-gray-50 transition-colors">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-gray-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">privacy_tip</span>
                <span class="text-[16px]">隐私政策</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </button>
          </div>

          <!-- Contact -->
          <div class="bg-white mt-2">
            <div class="px-4 py-3"><p class="text-[13px] text-wechat-text-sec font-medium">联系我们</p></div>
            <div id="about-email" class="px-4 py-3.5 flex items-center justify-between cursor-pointer active:bg-gray-50 transition-colors" style="border-bottom:0.5px solid rgba(0,0,0,0.05)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-purple-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">mail</span>
                <span class="text-[16px]">反馈邮箱</span>
              </div>
              <span class="text-[14px] text-wechat-green">feedback@example.com</span>
            </div>
            <div id="about-website" class="px-4 py-3.5 flex items-center justify-between cursor-pointer active:bg-gray-50 transition-colors">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-teal-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">public</span>
                <span class="text-[16px]">官方网站</span>
              </div>
              <span class="text-[14px] text-wechat-green">www.aichat.com</span>
            </div>
          </div>

          <!-- Footer -->
          <div class="px-6 py-8 text-center">
            <p class="text-[12px] text-gray-400">用心陪伴每一次对话 ❤️</p>
            <p class="text-[11px] text-gray-400 mt-3">© 2026 AI Chat Companion. All rights reserved.</p>
          </div>
        </div>
      </div>`;

    document.getElementById('about-back').onclick = () => history.back();
    document.getElementById('about-update').onclick = () => {
      const status = document.getElementById('about-update-status');
      status.textContent = '检查中...';
      setTimeout(() => { status.textContent = '已是最新版本'; UI.toast('当前已是最新版本 ✓'); }, 1500);
    };
    document.getElementById('about-tos').onclick = () => Router.navigate('/user-agreement');
    document.getElementById('about-privacy').onclick = () => Router.navigate('/privacy-policy');
    document.getElementById('about-feat-ai').onclick = () => Router.navigate('/feature-intro-ai');
    document.getElementById('about-feat-history').onclick = () => Router.navigate('/feature-intro-history');
    document.getElementById('about-email').onclick = () => {
      try { navigator.clipboard.writeText('feedback@example.com').then(() => UI.toast('邮箱已复制到剪贴板 ✓')); } catch(e) { window.location.href = 'mailto:feedback@example.com'; }
    };
    document.getElementById('about-website').onclick = () => {
      window.open('https://www.aichat.com', '_blank');
    };
  }

  // ==================== Account Deletion ====================
  async function accountDeletion() {
    let countdown = 0;
    let codeTimer = null;
    const userInfo = Store.getUserInfo() || {};
    const phone = userInfo.phone || '';
    const maskedPhone = phone ? phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : '未绑定';

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="ad-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">注销账户</h1>
            <div class="size-10"></div>
          </div>
        </header>

        <div class="flex-1 overflow-y-auto no-scrollbar px-4 pt-6 pb-8">
          <!-- Warning Card -->
          <div class="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
            <div class="flex items-start gap-3">
              <span class="material-symbols-outlined text-red-500 text-[24px] shrink-0 mt-0.5" style="font-variation-settings: 'FILL' 1;">warning</span>
              <div>
                <h3 class="text-[16px] font-bold text-red-600 mb-2">⚠️ 此操作不可恢复</h3>
                <p class="text-[13px] text-red-700/80 leading-relaxed">注销账户后，以下数据将被<strong>永久删除</strong>且无法恢复：</p>
              </div>
            </div>
          </div>

          <!-- Data List -->
          <div class="bg-white rounded-xl overflow-hidden mb-6">
            <div class="px-4 py-3 border-b border-gray-100"><p class="text-[13px] text-wechat-text-sec font-medium">将被删除的数据</p></div>
            <div class="divide-y divide-gray-50">
              <div class="flex items-center gap-3 px-4 py-3">
                <span class="material-symbols-outlined text-red-400 text-[20px]" style="font-variation-settings: 'FILL' 1;">chat_bubble</span>
                <span class="text-[15px]">所有聊天记录和对话内容</span>
              </div>
              <div class="flex items-center gap-3 px-4 py-3">
                <span class="material-symbols-outlined text-red-400 text-[20px]" style="font-variation-settings: 'FILL' 1;">group</span>
                <span class="text-[15px]">AI好友列表和关系数据</span>
              </div>
              <div class="flex items-center gap-3 px-4 py-3">
                <span class="material-symbols-outlined text-red-400 text-[20px]" style="font-variation-settings: 'FILL' 1;">person</span>
                <span class="text-[15px]">个人资料和账户信息</span>
              </div>
              <div class="flex items-center gap-3 px-4 py-3">
                <span class="material-symbols-outlined text-red-400 text-[20px]" style="font-variation-settings: 'FILL' 1;">bolt</span>
                <span class="text-[15px]">能量值和使用统计数据</span>
              </div>
            </div>
          </div>

          <!-- Cooldown Card -->
          <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <span class="material-symbols-outlined text-blue-500 text-[20px] shrink-0 mt-0.5" style="font-variation-settings: 'FILL' 1;">info</span>
            <div>
              <p class="text-[14px] text-blue-800 font-medium mb-1">7天冷静期</p>
              <p class="text-[13px] text-blue-700/70 leading-relaxed">提交注销申请后，有7天冷静期。在此期间重新登录即可撤销注销。冷静期结束后将永久删除所有数据。</p>
            </div>
          </div>

          <!-- Verification -->
          <div class="bg-white rounded-xl overflow-hidden mb-6">
            <div class="px-4 py-3 border-b border-gray-100"><p class="text-[13px] text-wechat-text-sec font-medium">身份验证</p></div>
            <div class="px-4 py-4">
              <div class="mb-4">
                <label class="text-[13px] text-wechat-text-sec mb-2 block">手机号</label>
                <div class="flex items-center bg-gray-100 rounded-lg px-4 py-3">
                  <span class="text-[15px] text-gray-500">+86</span>
                  <div class="w-px h-4 bg-gray-300 mx-3"></div>
                  <span class="text-[15px] text-wechat-text">${maskedPhone}</span>
                </div>
              </div>
              <div>
                <label class="text-[13px] text-wechat-text-sec mb-2 block">短信验证码</label>
                <div class="flex gap-3">
                  <input id="ad-code" type="text" maxlength="6" placeholder="请输入验证码" class="flex-1 bg-gray-100 rounded-lg px-4 py-3 text-[15px] outline-none border-2 border-transparent focus:border-red-300 transition-colors placeholder-gray-400"/>
                  <button id="ad-send" class="shrink-0 px-4 py-3 bg-gray-100 rounded-lg text-[14px] text-wechat-green font-medium active:bg-gray-200 transition-colors">获取验证码</button>
                </div>
              </div>
            </div>
          </div>

          <!-- Confirm Button -->
          <button id="ad-confirm" class="w-full h-[48px] bg-gray-200 text-gray-400 text-[16px] font-semibold rounded-full transition-all cursor-not-allowed mb-4" disabled>
            确认注销账户
          </button>
          <p class="text-[12px] text-wechat-text-sec text-center mb-8 leading-relaxed">
            点击"确认注销账户"即表示你已了解注销后的数据影响<br/>并同意进入7天冷静期
          </p>
        </div>
      </div>`;

    document.getElementById('ad-back').onclick = () => history.back();

    const codeInput = document.getElementById('ad-code');
    const confirmBtn = document.getElementById('ad-confirm');
    const sendBtn = document.getElementById('ad-send');

    codeInput.addEventListener('input', () => {
      const val = codeInput.value.replace(/\D/g, '');
      codeInput.value = val;
      if (val.length === 6) {
        confirmBtn.disabled = false;
        confirmBtn.className = 'w-full h-[48px] bg-red-500 text-white text-[16px] font-semibold rounded-full transition-all active:bg-red-600 mb-4';
      } else {
        confirmBtn.disabled = true;
        confirmBtn.className = 'w-full h-[48px] bg-gray-200 text-gray-400 text-[16px] font-semibold rounded-full transition-all cursor-not-allowed mb-4';
      }
    });

    sendBtn.onclick = async () => {
      if (countdown > 0) return;
      try {
        const res = await API.auth.sendSMS(phone);
        if (res.code === 0) {
          UI.toast('验证码已发送');
          countdown = res.data?.cooldown_seconds || 60;
          sendBtn.textContent = `${countdown}s`;
          sendBtn.classList.add('text-gray-400');
          sendBtn.classList.remove('text-wechat-green');
          codeTimer = setInterval(() => {
            countdown--;
            sendBtn.textContent = countdown > 0 ? `${countdown}s` : '获取验证码';
            if (countdown <= 0) {
              clearInterval(codeTimer);
              sendBtn.classList.remove('text-gray-400');
              sendBtn.classList.add('text-wechat-green');
            }
          }, 1000);
        } else { UI.toast('发送失败'); }
      } catch(e) { UI.toast('发送失败'); }
    };

    confirmBtn.onclick = () => {
      if (confirmBtn.disabled) return;
      UI.confirm('确认注销？', '注销后你的所有数据将在7天后被永久删除，且无法恢复。', async () => {
        try {
          UI.loading(true);
          const userInfo = Store.getUserInfo(); const res = await API.user.deactivate(userInfo?.phone || '', codeInput.value);
          UI.loading(false);
          if (res.code === 0) {
            UI.toast('注销申请已提交，7天冷静期开始');
            Store.logout();
            API.clearTokens();
            Router.navigate('/login');
          } else { UI.toast('注销失败，请检查验证码'); }
        } catch(e) { UI.loading(false); UI.toast('注销失败'); }
      }, { confirmText: '确认注销', confirmClass: 'text-red-500' });
    };

    return () => { if (codeTimer) clearInterval(codeTimer); };
  }

  // ==================== Stats Detail ====================
  async function statsDetail() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="stats-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">数据统计</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div id="stats-content" class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <div class="flex items-center justify-center py-20"><span class="text-gray-400 text-[14px]">加载中...</span></div>
        </div>
      </div>`;

    document.getElementById('stats-back').onclick = () => history.back();

    let stats = { total_conversations: 0, total_messages: 0, total_friends: 0, daily_quota_used: 0, daily_quota_limit: 100, energy_points: 0, energy_level: 1, weekly_messages: [] };

    try {
      UI.loading(true);
      const res = await API.user.getStats();
      UI.loading(false);
      if (res.code === 0 && res.data) {
        const d = res.data.stats || res.data;
        // Map backend nested structure to frontend flat structure
        if (d.quota) {
          stats.daily_quota_used = d.quota.used || 0;
          stats.daily_quota_limit = d.quota.total || 100;
        }
        if (d.energy) {
          stats.energy_points = d.energy.points || 0;
          stats.energy_level = d.energy.level || 1;
        }
        if (d.streak) {
          stats.total_days = d.streak.total_days || 0;
          stats.consecutive_days = d.streak.consecutive_days || 0;
        }
        // Also spread any flat fields for future compat
        stats = { ...stats, ...d };
      }
    } catch(e) { UI.loading(false); }

    const quotaRemain = Math.max(0, stats.daily_quota_limit - stats.daily_quota_used);
    const quotaPct = stats.daily_quota_limit > 0 ? Math.round((quotaRemain / stats.daily_quota_limit) * 100) : 0;

    // Energy level thresholds
    const levelThresholds = [
      { level: 1, min: 0, max: 50 },
      { level: 2, min: 50, max: 150 },
      { level: 3, min: 150, max: 300 },
      { level: 4, min: 300, max: 500 },
      { level: 5, min: 500, max: 1000 }
    ];
    const currentLevel = levelThresholds.find(l => l.level === stats.energy_level) || levelThresholds[0];
    const nextLevel = levelThresholds.find(l => l.level === stats.energy_level + 1);
    const energyPct = nextLevel
      ? Math.min(100, Math.round(((stats.energy_points - currentLevel.min) / (nextLevel.min - currentLevel.min)) * 100))
      : 100;
    const energyToNext = nextLevel ? Math.max(0, nextLevel.min - stats.energy_points) : 0;

    // Weekly chart
    const weekDays = ['一','二','三','四','五','六','日'];
    const weekData = stats.weekly_messages || [];
    const maxMsg = Math.max(1, ...weekData.map(w => w.count || 0));

    const barsHtml = weekDays.map((day, i) => {
      const d = weekData[i] || { count: 0 };
      const h = Math.max(4, Math.round((d.count / maxMsg) * 80));
      const isToday = i === new Date().getDay() - 1 || (i === 6 && new Date().getDay() === 0);
      const opacity = isToday ? '' : `opacity: ${0.3 + (d.count / maxMsg) * 0.7}`;
      return `<div class="flex-1 flex flex-col items-center gap-1">
        <div class="w-full bg-wechat-green rounded-t-md relative" style="height:${h}px;${opacity}">
          ${isToday ? `<span class="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] text-wechat-green font-bold">${d.count}</span>` : ''}
        </div>
        <span class="text-[10px] ${isToday ? 'text-wechat-green font-medium' : 'text-gray-400'}">周${day}</span>
      </div>`;
    }).join('');

    document.getElementById('stats-content').innerHTML = `
      <!-- Quota -->
      <div class="bg-white mt-2 px-5 py-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-[15px] font-semibold flex items-center gap-2">
            <span class="material-symbols-outlined text-wechat-green text-[20px]" style="font-variation-settings: 'FILL' 1;">forum</span>
            今日对话额度
          </h3>
          <span class="text-[13px] text-wechat-text-sec">每日 00:00 重置</span>
        </div>
        <div class="relative">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[32px] font-bold text-wechat-green animate-fade-in">${quotaRemain}</span>
            <span class="text-[14px] text-wechat-text-sec">/${stats.daily_quota_limit} 条</span>
          </div>
          <div class="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r from-wechat-green to-emerald-400 rounded-full animate-fill-bar" style="width:${quotaPct}%"></div>
          </div>
          <div class="flex items-center justify-between mt-2">
            <span class="text-[12px] text-wechat-text-sec">已使用 ${stats.daily_quota_used} 条</span>
            <span class="text-[12px] text-wechat-green font-medium">剩余 ${quotaRemain} 条</span>
          </div>
        </div>
      </div>

      <!-- Energy -->
      <div class="bg-white mt-2 px-5 py-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-[15px] font-semibold flex items-center gap-2">
            <span class="material-symbols-outlined text-orange-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">bolt</span>
            社交能量值
          </h3>
          <div class="flex items-center gap-1 bg-orange-50 px-3 py-1 rounded-full">
            <span class="text-[14px] font-bold text-orange-600">Lv.${stats.energy_level}</span>
          </div>
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="flex-1">
            <div class="flex items-end gap-1 mb-1">
              <span class="text-[36px] font-bold text-orange-500 animate-fade-in">${stats.energy_points}</span>
              ${nextLevel ? `<span class="text-[14px] text-wechat-text-sec mb-1.5">/ ${nextLevel.min}</span>` : ''}
            </div>
            <p class="text-[13px] text-wechat-text-sec">${nextLevel ? `距离 Lv.${nextLevel.level} 还需 ${energyToNext} 能量` : '已达最高等级'}</p>
          </div>
          <div class="w-20 h-10 border-2 border-orange-400 rounded-lg relative overflow-hidden flex items-center">
            <div class="absolute right-[-6px] top-1/2 -translate-y-1/2 w-2 h-4 bg-orange-400 rounded-r-sm"></div>
            <div class="h-full bg-gradient-to-r from-orange-400 to-yellow-400" style="width:${energyPct}%"></div>
          </div>
        </div>
        <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
          <div class="h-full bg-gradient-to-r from-orange-400 to-yellow-400 rounded-full animate-fill-bar" style="width:${energyPct}%"></div>
        </div>
        <div class="flex justify-between text-[11px] text-wechat-text-sec">
          <span>Lv.${stats.energy_level} (${currentLevel.min})</span>
          <span>${nextLevel ? `Lv.${nextLevel.level} (${nextLevel.min})` : 'MAX'}</span>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="bg-white mt-2 px-5 py-5">
        <h3 class="text-[15px] font-semibold mb-4 flex items-center gap-2">
          <span class="material-symbols-outlined text-blue-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">bar_chart</span>
          数据概览
        </h3>
        <div class="grid grid-cols-3 gap-4 mb-4">
          <div class="bg-green-50 rounded-xl p-4 text-center">
            <p class="text-[28px] font-bold text-wechat-green animate-fade-in">${stats.total_conversations}</p>
            <p class="text-[12px] text-wechat-text-sec mt-1">总对话数</p>
          </div>
          <div class="bg-blue-50 rounded-xl p-4 text-center">
            <p class="text-[28px] font-bold text-blue-600 animate-fade-in">${stats.total_messages}</p>
            <p class="text-[12px] text-wechat-text-sec mt-1">总消息数</p>
          </div>
          <div class="bg-purple-50 rounded-xl p-4 text-center">
            <p class="text-[28px] font-bold text-purple-600 animate-fade-in">${stats.total_friends}</p>
            <p class="text-[12px] text-wechat-text-sec mt-1">AI好友数</p>
          </div>
        </div>

        <!-- Weekly Chart -->
        <div class="mt-4">
          <p class="text-[13px] text-wechat-text-sec font-medium mb-3">本周聊天趋势</p>
          <div class="flex items-end justify-between gap-2 h-[100px]">
            ${barsHtml}
          </div>
        </div>
      </div>

      <!-- Energy Rules -->
      <div class="bg-white mt-2 px-5 py-5">
        <h3 class="text-[15px] font-semibold mb-4 flex items-center gap-2">
          <span class="material-symbols-outlined text-yellow-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">help</span>
          能量获取规则
        </h3>
        <div class="space-y-3">
          <div class="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
            <div class="flex items-center gap-3"><span class="text-[18px]">💬</span><span class="text-[14px]">每日签到</span></div>
            <span class="text-[14px] font-bold text-wechat-green">+10</span>
          </div>
          <div class="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
            <div class="flex items-center gap-3"><span class="text-[18px]">🎯</span><span class="text-[14px]">完成对话</span></div>
            <span class="text-[14px] font-bold text-wechat-green">+5</span>
          </div>
          <div class="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
            <div class="flex items-center gap-3"><span class="text-[18px]">⭐</span><span class="text-[14px]">添加好友</span></div>
            <span class="text-[14px] font-bold text-purple-500">+20</span>
          </div>
          <div class="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
            <div class="flex items-center gap-3"><span class="text-[18px]">🔥</span><span class="text-[14px]">连续登录</span></div>
            <span class="text-[14px] font-bold text-orange-500">+15</span>
          </div>
        </div>

        <!-- Level Chart -->
        <div class="mt-5 pt-4 border-t border-gray-100">
          <p class="text-[13px] text-wechat-text-sec font-medium mb-3">等级说明</p>
          <div class="grid grid-cols-5 gap-1.5">
            ${levelThresholds.map(l => {
              const isActive = l.level === stats.energy_level;
              const colors = ['bg-green-50','bg-green-50','bg-blue-50','bg-purple-50','bg-orange-50'];
              const textColors = ['text-green-600','text-green-600','text-blue-600','text-purple-600','text-orange-600'];
              return `<div class="${colors[l.level-1]} rounded-lg py-2 text-center ${isActive ? 'border-2 border-orange-300' : ''}">
                <p class="text-[12px] font-bold ${textColors[l.level-1]}">Lv.${l.level}</p>
                <p class="text-[10px] ${isActive ? 'text-orange-400' : 'text-gray-400'}">${l.min}</p>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  // ==================== Daily Topics ====================
  async function dailyTopics() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="dt-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">每日话题</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div id="dt-content" class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <div class="flex items-center justify-center py-20"><div class="w-6 h-6 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div></div>
        </div>
      </div>`;

    document.getElementById('dt-back').onclick = () => history.back();

    const contentEl = document.getElementById('dt-content');

    try {
      const res = await API.discover.getDailyTopics();
      if (res.code === 0 && res.data?.topics) {
        const topics = res.data.topics;
        const date = res.data.date || new Date().toLocaleDateString('zh-CN');
        const gradients = [
          'from-green-400 to-blue-500', 'from-purple-400 to-pink-500', 'from-orange-400 to-red-500',
          'from-teal-400 to-cyan-500', 'from-indigo-400 to-purple-500', 'from-yellow-400 to-orange-500'
        ];
        contentEl.innerHTML = `
          <!-- Date header -->
          <div class="px-4 pt-4 pb-2">
            <div class="flex items-center gap-2 mb-1">
              <span class="material-symbols-outlined text-wechat-green text-[20px]" style="font-variation-settings: 'FILL' 1;">calendar_today</span>
              <span class="text-[14px] text-wechat-text-sec">${date}</span>
            </div>
            <h2 class="text-[22px] font-bold">今日精选话题</h2>
            <p class="text-[13px] text-gray-400 mt-1">选择一个话题，和AI好友聊聊吧</p>
          </div>

          <!-- Topic cards -->
          <div class="px-4 space-y-4 mt-2">
            ${topics.map((t, i) => `
              <div class="topic-card bg-white rounded-2xl overflow-hidden shadow-sm cursor-pointer active:scale-[0.98] transition-transform" data-topic-id="${t.topic_id}" data-persona-id="${t.recommended_persona_id || ''}">
                <div class="h-32 bg-gradient-to-r ${gradients[i % gradients.length]} flex items-center justify-center relative">
                  <span class="text-white text-[48px]">${['💬', '🎬', '😂', '🎵', '✈️', '🍔'][i % 6]}</span>
                  ${t.category ? `<span class="absolute top-3 left-3 text-[11px] text-white/90 bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded-full">${t.category}</span>` : ''}
                </div>
                <div class="p-4">
                  <h3 class="text-[16px] font-semibold mb-2">${t.title}</h3>
                  <div class="flex items-center justify-between">
                    <span class="text-[12px] text-gray-400">点击开始聊天</span>
                    <span class="material-symbols-outlined text-wechat-green text-[20px]">arrow_forward</span>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Empty state for fun -->
          <div class="px-4 py-8 text-center">
            <p class="text-[12px] text-gray-400">每天0点更新新话题，明天再来看看 ✨</p>
          </div>`;

        contentEl.querySelectorAll('.topic-card').forEach(card => {
          card.onclick = () => {
            const personaId = card.dataset.personaId;
            if (personaId) {
              Router.navigate('/friend/' + personaId);
            } else {
              UI.toast('选择一位AI好友来聊这个话题吧');
              Router.navigate('/discover');
            }
          };
        });
      } else {
        contentEl.innerHTML = `
          <div class="flex flex-col items-center justify-center py-20 text-gray-400">
            <span class="material-symbols-outlined text-[48px] text-gray-300 mb-3">forum</span>
            <p class="text-[14px]">暂无话题</p>
            <p class="text-[12px] mt-1">明天再来看看吧</p>
          </div>`;
      }
    } catch (e) {
      contentEl.innerHTML = `
        <div class="flex flex-col items-center justify-center py-20 text-gray-400">
          <span class="material-symbols-outlined text-[48px] text-gray-300 mb-3">error_outline</span>
          <p class="text-[14px]">加载失败</p>
          <button onclick="Router.navigate('/daily-topics')" class="mt-3 text-[14px] text-wechat-green">点击重试</button>
        </div>`;
    }
  }

  // ==================== Topic Square ====================
  async function topicSquare() {
    let topics = [];
    let userTopics = [];
    let searchQuery = '';

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between mb-3">
            <button id="ts-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">话题广场</h1>
            <button id="ts-publish-btn" class="flex items-center justify-center size-10 -mr-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">edit_square</span>
            </button>
          </div>
          <div class="relative mx-0.5">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span class="material-symbols-outlined text-gray-400 text-[20px]">search</span>
            </div>
            <input id="ts-search" class="block w-full pl-10 pr-3 py-2 border-none rounded-[6px] bg-white text-black placeholder-gray-400 focus:outline-none text-[15px]" placeholder="搜索话题" type="text"/>
          </div>
        </header>
        <div id="ts-content" class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <div class="flex items-center justify-center py-20"><div class="w-6 h-6 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div></div>
        </div>
      </div>`;

    document.getElementById('ts-back').onclick = () => history.back();

    const contentEl = document.getElementById('ts-content');
    const searchEl = document.getElementById('ts-search');

    // Predefined topic categories for browsing
    const categories = [
      { emoji: '💬', name: '趣味问答', color: 'bg-green-50 text-green-600' },
      { emoji: '🎬', name: '影视推荐', color: 'bg-blue-50 text-blue-600' },
      { emoji: '🎵', name: '音乐分享', color: 'bg-purple-50 text-purple-600' },
      { emoji: '✈️', name: '旅行见闻', color: 'bg-orange-50 text-orange-600' },
      { emoji: '🍔', name: '美食探店', color: 'bg-red-50 text-red-600' },
      { emoji: '📚', name: '读书笔记', color: 'bg-indigo-50 text-indigo-600' },
      { emoji: '🏃', name: '运动健身', color: 'bg-teal-50 text-teal-600' },
      { emoji: '💡', name: '生活灵感', color: 'bg-yellow-50 text-yellow-700' },
    ];

    async function loadTopics() {
      try {
        const res = await API.discover.getDailyTopics();
        if (res.code === 0 && res.data?.topics) {
          topics = res.data.topics;
        }
      } catch(e) {}
      // Also load user-published topics
      try {
        const res2 = await API.discover.getTopics('', 1);
        if (res2.code === 0 && res2.data?.topics) {
          userTopics = res2.data.topics;
        }
      } catch(e) {}
      renderContent();
    }

    function renderContent() {
      const q = searchQuery.toLowerCase();
      const filteredTopics = q
        ? topics.filter(t => t.title.toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q))
        : topics;
      const filteredUserTopics = q
        ? userTopics.filter(t => t.title.toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q))
        : userTopics;

      contentEl.innerHTML = `
        <!-- Categories grid -->
        <div class="px-4 pt-4 pb-2">
          <h3 class="text-[15px] font-semibold mb-3">话题分类</h3>
          <div class="grid grid-cols-4 gap-3">
            ${categories.map(c => `
              <button class="ts-cat flex flex-col items-center gap-1.5 py-3 rounded-xl ${c.color} active:opacity-70 transition-opacity" data-cat="${c.name}">
                <span class="text-[24px]">${c.emoji}</span>
                <span class="text-[11px] font-medium">${c.name}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- User published topics -->
        ${filteredUserTopics.length > 0 ? `
        <div class="mt-4">
          <div class="px-4 mb-3 flex items-center gap-2">
            <span class="material-symbols-outlined text-wechat-green text-[20px]" style="font-variation-settings: 'FILL' 1;">campaign</span>
            <h3 class="text-[15px] font-semibold">${q ? '搜索结果' : '用户话题'}</h3>
          </div>
          <div class="space-y-0">
            ${filteredUserTopics.map((t, i) => `
              <div class="ts-user-topic flex items-center gap-3 px-4 py-3.5 bg-white active:bg-gray-50 cursor-pointer ${i < filteredUserTopics.length - 1 ? 'border-b border-gray-100' : ''}">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center shrink-0">
                  <span class="text-white text-[18px]">💡</span>
                </div>
                <div class="flex-1 min-w-0">
                  <p class="text-[15px] font-medium truncate">${t.title}</p>
                  <div class="flex items-center gap-2 mt-0.5">
                    ${t.category ? `<span class="text-[11px] text-gray-400">${t.category}</span>` : ''}
                    <span class="text-[11px] text-gray-300">${t.author_name || ''}</span>
                  </div>
                </div>
                <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
              </div>
            `).join('')}
          </div>
        </div>
        ` : ''}

        <!-- Hot topics -->
        <div class="mt-4">
          <div class="px-4 mb-3 flex items-center gap-2">
            <span class="material-symbols-outlined text-red-500 text-[20px]" style="font-variation-settings: 'FILL' 1;">local_fire_department</span>
            <h3 class="text-[15px] font-semibold">${q ? '搜索结果' : '热门话题'}</h3>
          </div>
          ${filteredTopics.length > 0 ? `
            <div class="space-y-0">
              ${filteredTopics.map((t, i) => `
                <div class="ts-topic-item flex items-center gap-3 px-4 py-3.5 bg-white active:bg-gray-50 cursor-pointer ${i < filteredTopics.length - 1 ? 'border-b border-gray-100' : ''}" data-persona-id="${t.recommended_persona_id || ''}">
                  <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-wechat-green to-blue-400 flex items-center justify-center shrink-0">
                    <span class="text-white text-[18px]">${['💬', '🎬', '😂', '🎵', '✈️', '🍔'][i % 6]}</span>
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-[15px] font-medium truncate">${t.title}</p>
                    ${t.category ? `<span class="text-[11px] text-gray-400">${t.category}</span>` : ''}
                  </div>
                  <span class="material-symbols-outlined text-gray-300 text-[20px]">chevron_right</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="flex flex-col items-center justify-center py-16 text-gray-400">
              <span class="material-symbols-outlined text-[48px] text-gray-300 mb-3">search_off</span>
              <p class="text-[14px]">${q ? '没有找到相关话题' : '暂无热门话题'}</p>
            </div>
          `}
        </div>`;

      // Bind category clicks
      contentEl.querySelectorAll('.ts-cat').forEach(btn => {
        btn.onclick = () => {
          searchEl.value = btn.dataset.cat;
          searchQuery = btn.dataset.cat;
          renderContent();
        };
      });

      // Bind topic clicks
      contentEl.querySelectorAll('.ts-topic-item').forEach(item => {
        item.onclick = () => {
          const pid = item.dataset.personaId;
          if (pid) Router.navigate('/friend/' + pid);
          else Router.navigate('/discover');
        };
      });

      // Bind user topic clicks
      contentEl.querySelectorAll('.ts-user-topic').forEach(item => {
        item.onclick = () => {
          UI.toast('话题详情开发中');
        };
      });
    }

    searchEl.addEventListener('input', () => {
      searchQuery = searchEl.value.trim();
      renderContent();
    });

    await loadTopics();

    // Topic publish button
    document.getElementById('ts-publish-btn').onclick = () => {
      const overlay = document.createElement('div');
      overlay.className = 'fixed inset-0 bg-black/40 z-[9990] flex items-end justify-center animate-fade-in';
      overlay.innerHTML = `
        <div class="bg-white w-full max-w-[430px] rounded-t-2xl p-5 pb-8 animate-slide-up">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-[17px] font-semibold">发布话题</h3>
            <button id="tp-close" class="flex items-center justify-center size-8 rounded-full hover:bg-gray-100">
              <span class="material-symbols-outlined text-[20px] text-gray-400">close</span>
            </button>
          </div>
          <input id="tp-title" class="w-full px-4 py-3 border border-gray-200 rounded-xl text-[15px] placeholder-gray-400 focus:outline-none focus:border-wechat-green mb-3" placeholder="输入话题标题" maxlength="200" />
          <textarea id="tp-content" class="w-full px-4 py-3 border border-gray-200 rounded-xl text-[14px] placeholder-gray-400 focus:outline-none focus:border-wechat-green resize-none mb-3" rows="3" placeholder="补充话题描述（可选）"></textarea>
          <div class="mb-4">
            <p class="text-[13px] text-gray-500 mb-2">选择分类</p>
            <div class="flex flex-wrap gap-2">
              ${categories.map(c => `
                <button class="tp-cat-btn text-[12px] px-3 py-1.5 rounded-full border border-gray-200 text-gray-600 active:bg-wechat-green active:text-white transition-colors" data-cat="${c.name}">
                  ${c.emoji} ${c.name}
                </button>
              `).join('')}
            </div>
          </div>
          <button id="tp-submit" class="w-full h-[44px] bg-wechat-green text-white text-[15px] font-semibold rounded-full active:bg-wechat-green-press transition-colors">
            发布话题
          </button>
        </div>`;
      document.body.appendChild(overlay);

      let selectedCat = '';
      overlay.querySelector('#tp-close').onclick = () => overlay.remove();
      overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

      overlay.querySelectorAll('.tp-cat-btn').forEach(btn => {
        btn.onclick = () => {
          overlay.querySelectorAll('.tp-cat-btn').forEach(b => {
            b.className = 'tp-cat-btn text-[12px] px-3 py-1.5 rounded-full border border-gray-200 text-gray-600 active:bg-wechat-green active:text-white transition-colors';
          });
          btn.className = 'tp-cat-btn text-[12px] px-3 py-1.5 rounded-full bg-wechat-green text-white border border-wechat-green transition-colors';
          selectedCat = btn.dataset.cat;
        };
      });

      overlay.querySelector('#tp-submit').onclick = async () => {
        const title = overlay.querySelector('#tp-title').value.trim();
        const content = overlay.querySelector('#tp-content').value.trim();
        if (!title) { UI.toast('请输入话题标题'); return; }
        UI.loading(true);
        try {
          const res = await API.discover.createTopic(title, content, selectedCat);
          UI.loading(false);
          if (res.code === 0) {
            UI.toast('话题发布成功 🎉');
            overlay.remove();
            await loadTopics();
          } else {
            UI.toast(res.message || '发布失败');
          }
        } catch(e) {
          UI.loading(false);
          UI.toast('发布失败，请重试');
        }
      };
    };
  }

  // ==================== Group Chats ====================
  async function groupChats() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="gc-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">群聊</h1>
            <button id="gc-create" class="flex items-center justify-center size-10 -mr-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">add</span>
            </button>
          </div>
        </header>
        <div id="gc-content" class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <!-- Placeholder content -->
          <div class="flex flex-col items-center justify-center h-full text-gray-400 pb-20">
            <div class="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <span class="material-symbols-outlined text-[48px] text-gray-300">groups</span>
            </div>
            <p class="text-[16px] font-medium text-gray-500 mb-2">还没有群聊</p>
            <p class="text-[13px] text-gray-400 mb-6">创建群聊，和多位AI好友一起聊天</p>
            <button id="gc-create-btn" class="px-6 py-2.5 bg-wechat-green text-white text-[15px] rounded-full font-medium active:bg-wechat-green-press transition-colors shadow-sm">
              <span class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[18px]">add</span>
                创建群聊
              </span>
            </button>
          </div>
        </div>
      </div>`;

    document.getElementById('gc-back').onclick = () => history.back();
    document.getElementById('gc-create').onclick = () => UI.toast('群聊创建功能即将上线');
    document.getElementById('gc-create-btn').onclick = () => UI.toast('群聊创建功能即将上线');
  }

  // ==================== Account Security ====================
  async function accountSecurity() {
    const userInfo = Store.getUserInfo() || {};
    const phone = userInfo.phone || '';
    const maskedPhone = phone ? phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : '未绑定';

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="as-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">账户与安全</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar pb-20">
          <!-- Phone binding -->
          <div class="bg-white mt-2">
            <div class="setting-row" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-blue-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">phone_iphone</span>
                <span class="text-[16px]">手机号</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-wechat-text-sec">${maskedPhone}</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
            <div id="as-wechat" class="setting-row" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-wechat-green text-[22px]" style="font-variation-settings: 'FILL' 1;">chat</span>
                <span class="text-[16px]">微信绑定</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-wechat-text-sec">未绑定</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
            <div id="as-pwd" class="setting-row">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-orange-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">lock</span>
                <span class="text-[16px]">登录密码</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-wechat-text-sec">未设置</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
          </div>

          <!-- Security -->
          <div class="bg-white mt-2">
            <div class="px-4 py-3"><p class="text-[13px] text-wechat-text-sec font-medium">安全设置</p></div>
            <div id="as-devices" class="setting-row" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-purple-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">devices</span>
                <span class="text-[16px]">登录设备管理</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </div>
            <div id="as-2fa" class="setting-row">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-red-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">verified_user</span>
                <span class="text-[16px]">两步验证</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[13px] text-wechat-text-sec">未开启</span>
                <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
              </div>
            </div>
          </div>

          <!-- Account -->
          <div class="bg-white mt-2">
            <div id="as-delete" class="setting-row">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-red-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">delete_forever</span>
                <span class="text-[16px] text-red-500">注销账户</span>
              </div>
              <span class="material-symbols-outlined text-gray-400 text-[16px]">arrow_forward_ios</span>
            </div>
          </div>

          <!-- Security tips -->
          <div class="px-4 py-4">
            <p class="text-[12px] text-wechat-text-sec leading-relaxed">为了保护你的账户安全，建议绑定手机号并设置登录密码。定期检查登录设备，确保账户安全。</p>
          </div>
        </div>
      </div>`;

    document.getElementById('as-back').onclick = () => history.back();
    document.getElementById('as-wechat').onclick = () => UI.toast('微信绑定功能开发中');
    document.getElementById('as-pwd').onclick = () => UI.toast('密码设置功能开发中');
    document.getElementById('as-devices').onclick = () => UI.toast('设备管理功能开发中');
    document.getElementById('as-2fa').onclick = () => UI.toast('两步验证功能开发中');
    document.getElementById('as-delete').onclick = () => Router.navigate('/account-deletion');
  }

  // ==================== Dark Mode Settings ====================
  async function darkModeSettings() {
    const currentMode = localStorage.getItem('dark_mode') || 'system';

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="dm-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">深色模式</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar">
          <div class="bg-white mt-2">
            <div class="dm-option flex items-center justify-between px-4 py-4 cursor-pointer active:bg-gray-50" data-mode="system" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-blue-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">brightness_auto</span>
                <div>
                  <p class="text-[16px]">跟随系统</p>
                  <p class="text-[12px] text-gray-400">自动跟随系统深色模式设置</p>
                </div>
              </div>
              <span class="material-symbols-outlined text-wechat-green text-[22px] dm-check ${currentMode === 'system' ? '' : 'hidden'}" data-for="system">check_circle</span>
            </div>
            <div class="dm-option flex items-center justify-between px-4 py-4 cursor-pointer active:bg-gray-50" data-mode="light" style="border-bottom:0.5px solid rgba(0,0,0,0.1)">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-orange-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">light_mode</span>
                <div>
                  <p class="text-[16px]">浅色模式</p>
                  <p class="text-[12px] text-gray-400">始终使用浅色外观</p>
                </div>
              </div>
              <span class="material-symbols-outlined text-wechat-green text-[22px] dm-check ${currentMode === 'light' ? '' : 'hidden'}" data-for="light">check_circle</span>
            </div>
            <div class="dm-option flex items-center justify-between px-4 py-4 cursor-pointer active:bg-gray-50" data-mode="dark">
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-indigo-500 text-[22px]" style="font-variation-settings: 'FILL' 1;">dark_mode</span>
                <div>
                  <p class="text-[16px]">深色模式</p>
                  <p class="text-[12px] text-gray-400">始终使用深色外观</p>
                </div>
              </div>
              <span class="material-symbols-outlined text-wechat-green text-[22px] dm-check ${currentMode === 'dark' ? '' : 'hidden'}" data-for="dark">check_circle</span>
            </div>
          </div>

          <!-- Preview -->
          <div class="px-4 pt-6 pb-2">
            <p class="text-[13px] text-wechat-text-sec font-medium mb-3">预览</p>
          </div>
          <div id="dm-preview" class="mx-4 rounded-2xl overflow-hidden shadow-sm border border-gray-200">
            <div class="h-40 flex items-center justify-center transition-colors duration-300 ${currentMode === 'dark' ? 'bg-[#1a1a1a]' : 'bg-[#EDEDED]'}">
              <div class="flex flex-col items-center gap-2">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center ${currentMode === 'dark' ? 'bg-[#2c2c2c]' : 'bg-white'} shadow-sm">
                  <span class="material-symbols-outlined ${currentMode === 'dark' ? 'text-white' : 'text-wechat-green'} text-[24px]" style="font-variation-settings: 'FILL' 1;">chat</span>
                </div>
                <span class="text-[12px] ${currentMode === 'dark' ? 'text-gray-400' : 'text-gray-500'}">当前外观</span>
              </div>
            </div>
          </div>

          <div class="px-4 py-4">
            <p class="text-[12px] text-wechat-text-sec leading-relaxed">选择"跟随系统"后，深色模式会根据系统设置自动切换。深色模式可以在光线较暗的环境下减少眼睛疲劳。</p>
          </div>
        </div>
      </div>`;

    document.getElementById('dm-back').onclick = () => history.back();

    function applyDarkMode(mode) {
      localStorage.setItem('dark_mode', mode);
      // Update checkmarks
      document.querySelectorAll('.dm-check').forEach(el => el.classList.add('hidden'));
      const check = document.querySelector(`.dm-check[data-for="${mode}"]`);
      if (check) check.classList.remove('hidden');

      // Update preview
      const preview = document.getElementById('dm-preview');
      if (preview) {
        const isDark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        const container = preview.querySelector('div');
        const icon = preview.querySelector('.material-symbols-outlined');
        const label = preview.querySelector('span:last-child');
        const iconBox = preview.querySelector('.w-10');
        if (container) container.className = `h-40 flex items-center justify-center transition-colors duration-300 ${isDark ? 'bg-[#1a1a1a]' : 'bg-[#EDEDED]'}`;
        if (iconBox) iconBox.className = `w-10 h-10 rounded-xl flex items-center justify-center ${isDark ? 'bg-[#2c2c2c]' : 'bg-white'} shadow-sm`;
        if (icon) icon.className = `material-symbols-outlined ${isDark ? 'text-white' : 'text-wechat-green'} text-[24px]`;
        if (label) label.className = `text-[12px] ${isDark ? 'text-gray-400' : 'text-gray-500'}`;
      }

      // Apply to document
      const isDark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark-mode', isDark);
    }

    document.querySelectorAll('.dm-option').forEach(opt => {
      opt.onclick = () => {
        const mode = opt.dataset.mode;
        applyDarkMode(mode);
        UI.toast(mode === 'system' ? '已切换为跟随系统' : mode === 'dark' ? '已切换为深色模式' : '已切换为浅色模式');
      };
    });
  }

  // ==================== User Agreement ====================
  async function userAgreement() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="ua-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">用户协议</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar pb-8 px-5 pt-4 bg-white mt-0.5">
          <h2 class="text-[20px] font-bold mb-4">AI陪聊伴侣用户服务协议</h2>
          <p class="text-[12px] text-gray-400 mb-6">更新日期：2026年2月1日 | 生效日期：2026年2月1日</p>

          <div class="text-[14px] leading-relaxed text-gray-700 space-y-4">
            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">一、服务概述</h3>
              <p>欢迎使用"AI陪聊伴侣"（以下简称"本产品"）。本产品由AI Chat Companion团队开发和运营，致力于为用户提供人工智能驱动的社交陪伴服务。</p>
              <p class="mt-2">在使用本产品前，请你仔细阅读并充分理解本协议的全部内容。如果你不同意本协议的任何内容，请勿使用本产品提供的服务。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">二、账户注册与使用</h3>
              <p>1. 你需要使用手机号码注册账户。你应当提供真实、准确的个人信息。</p>
              <p class="mt-1">2. 你有责任保管好自己的账户信息和密码，因账户信息泄露造成的损失由你自行承担。</p>
              <p class="mt-1">3. 你不得将账户转让、出借给他人使用。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">三、服务内容</h3>
              <p>1. 本产品提供AI驱动的聊天陪伴服务，包括但不限于：文字聊天、话题推荐、情感陪伴等。</p>
              <p class="mt-1">2. AI好友的回复由人工智能生成，不代表真人观点。</p>
              <p class="mt-1">3. 本产品设有每日对话额度限制，具体额度以产品内显示为准。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">四、用户行为规范</h3>
              <p>你在使用本产品时，不得：</p>
              <p class="mt-1">1. 发布或传播违反法律法规的内容；</p>
              <p class="mt-1">2. 利用本产品进行任何形式的违法活动；</p>
              <p class="mt-1">3. 尝试破坏或干扰本产品的正常运行；</p>
              <p class="mt-1">4. 使用自动化工具或程序访问本产品。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">五、知识产权</h3>
              <p>本产品的所有内容（包括但不限于软件、界面设计、图标、文字等）均受知识产权法律保护。未经书面授权，你不得复制、修改、传播本产品的任何内容。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">六、免责声明</h3>
              <p>1. AI生成的内容仅供参考，不构成任何专业建议。</p>
              <p class="mt-1">2. 本产品不对因网络原因导致的服务中断承担责任。</p>
              <p class="mt-1">3. 本产品有权根据运营需要调整服务内容。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">七、协议修改</h3>
              <p>我们有权对本协议进行修改，修改后的协议将通过产品内通知或其他方式告知你。如你继续使用本产品，视为你已接受修改后的协议。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">八、联系方式</h3>
              <p>如有任何疑问，请通过以下方式联系我们：</p>
              <p class="mt-1">邮箱：feedback@example.com</p>
            </section>
          </div>

          <div class="mt-8 pb-4 text-center">
            <p class="text-[12px] text-gray-400">© 2026 AI Chat Companion. All rights reserved.</p>
          </div>
        </div>
      </div>`;

    document.getElementById('ua-back').onclick = () => history.back();
  }

  // ==================== Privacy Policy ====================
  async function privacyPolicy() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="pp-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">隐私政策</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar pb-8 px-5 pt-4 bg-white mt-0.5">
          <h2 class="text-[20px] font-bold mb-4">AI陪聊伴侣隐私政策</h2>
          <p class="text-[12px] text-gray-400 mb-6">更新日期：2026年2月1日 | 生效日期：2026年2月1日</p>

          <div class="text-[14px] leading-relaxed text-gray-700 space-y-4">
            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">一、引言</h3>
              <p>我们深知个人信息对你的重要性，我们将按照法律法规要求，采取相应安全保护措施，尽力保护你的个人信息安全可控。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">二、我们收集的信息</h3>
              <p>在你使用本产品时，我们可能会收集以下信息：</p>
              <p class="mt-1"><strong>1. 注册信息：</strong>手机号码、昵称、头像等你主动提供的信息。</p>
              <p class="mt-1"><strong>2. 聊天数据：</strong>你与AI好友的对话内容，用于提供和改进聊天服务。</p>
              <p class="mt-1"><strong>3. 设备信息：</strong>设备型号、操作系统版本、唯一设备识别符等。</p>
              <p class="mt-1"><strong>4. 使用数据：</strong>使用频率、功能使用统计等。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">三、信息的使用</h3>
              <p>我们收集的信息将用于：</p>
              <p class="mt-1">1. 提供和维护本产品的核心服务；</p>
              <p class="mt-1">2. 改进和优化用户体验；</p>
              <p class="mt-1">3. 保障产品和用户安全；</p>
              <p class="mt-1">4. 发送服务通知和推荐内容。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">四、信息的存储与保护</h3>
              <p>1. 我们会采用业界标准的安全技术和管理措施来保护你的个人信息。</p>
              <p class="mt-1">2. 你的聊天数据存储在加密的服务器上。</p>
              <p class="mt-1">3. 我们仅在必要的期限内保留你的个人信息。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">五、信息共享</h3>
              <p>除以下情况外，我们不会与任何第三方共享你的个人信息：</p>
              <p class="mt-1">1. 获得你的明确同意；</p>
              <p class="mt-1">2. 法律法规要求的情况；</p>
              <p class="mt-1">3. 保护我们或公众的权益、财产或安全。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">六、你的权利</h3>
              <p>你有权：</p>
              <p class="mt-1">1. 访问和修改你的个人信息；</p>
              <p class="mt-1">2. 删除你的账户和相关数据；</p>
              <p class="mt-1">3. 撤回你的授权同意；</p>
              <p class="mt-1">4. 注销你的账户。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">七、未成年人保护</h3>
              <p>本产品面向年满16周岁的用户。如果你是未成年人，请在监护人的指导下使用本产品。</p>
            </section>

            <section>
              <h3 class="font-semibold text-[15px] text-black mb-2">八、联系我们</h3>
              <p>如有隐私方面的疑问或投诉，请联系：</p>
              <p class="mt-1">邮箱：privacy@example.com</p>
            </section>
          </div>

          <div class="mt-8 pb-4 text-center">
            <p class="text-[12px] text-gray-400">© 2026 AI Chat Companion. All rights reserved.</p>
          </div>
        </div>
      </div>`;

    document.getElementById('pp-back').onclick = () => history.back();
  }

  // ==================== Guest Registration Prompt ====================
  function showRegistrationPrompt() {
    // Remove existing if any
    const existing = document.getElementById('reg-prompt-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'reg-prompt-overlay';
    overlay.className = 'fixed inset-0 bg-black/50 z-[9980] flex items-center justify-center px-8 animate-fade-in';
    overlay.innerHTML = `
      <div class="bg-white rounded-2xl w-full max-w-[320px] overflow-hidden shadow-2xl animate-scale-in relative">
        <!-- Close button -->
        <button id="reg-prompt-close" class="absolute top-3 right-3 size-8 flex items-center justify-center rounded-full bg-black/5 hover:bg-black/10 transition-colors z-10">
          <span class="material-symbols-outlined text-gray-400 text-[20px]">close</span>
        </button>

        <!-- Illustration -->
        <div class="bg-gradient-to-br from-wechat-green/10 to-blue-50 pt-8 pb-6 flex flex-col items-center">
          <div class="w-20 h-20 bg-wechat-green/10 rounded-full flex items-center justify-center mb-4">
            <span class="material-symbols-outlined text-wechat-green text-[44px]" style="font-variation-settings: 'FILL' 1;">lock_open</span>
          </div>
          <div class="flex items-center gap-1 mb-1">
            <span class="text-[14px] text-red-500 font-bold bg-red-50 px-2 py-0.5 rounded-full">游客体验已用完</span>
          </div>
        </div>

        <!-- Content -->
        <div class="px-6 pb-6 pt-4 text-center">
          <h3 class="text-[18px] font-bold mb-2">解锁无限聊天</h3>
          <p class="text-[14px] text-gray-500 leading-relaxed mb-5">
            注册后即可获得每日100条对话额度<br/>还能解锁更多有趣的AI好友 🎉
          </p>

          <button id="reg-prompt-phone" class="w-full h-[44px] bg-wechat-green hover:bg-wechat-green-press active:bg-wechat-green-press text-white text-[15px] font-semibold rounded-full transition-colors shadow-sm mb-3 flex items-center justify-center gap-2">
            <span>📱</span>
            <span>手机号注册</span>
          </button>

          <button id="reg-prompt-later" class="w-full h-[44px] bg-gray-100 hover:bg-gray-200 text-gray-600 text-[15px] font-medium rounded-full transition-colors flex items-center justify-center gap-2">
            <span>稍后再说</span>
          </button>
        </div>
      </div>`;

    document.body.appendChild(overlay);

    document.getElementById('reg-prompt-close').onclick = () => overlay.remove();
    document.getElementById('reg-prompt-later').onclick = () => overlay.remove();
    document.getElementById('reg-prompt-phone').onclick = () => {
      overlay.remove();
      Router.navigate('/phone-login');
    };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  }

  // ==================== WeChat Login ====================
  async function wechatLogin() {
    // Generate a pseudo-random scene_id for the QR code session
    const sceneId = 'wxlogin_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

    app().innerHTML = `
      <div class="h-full flex flex-col bg-white">
        <header class="flex-none pt-12 pb-3 px-4">
          <div class="flex items-center justify-between">
            <button id="wxl-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">微信登录</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 flex flex-col items-center justify-center pb-20 px-8">
          <!-- WeChat icon -->
          <div class="w-16 h-16 bg-[#07C160] rounded-2xl flex items-center justify-center mb-6 shadow-md">
            <svg class="w-9 h-9" viewBox="0 0 24 24" fill="white">
              <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348z"/>
            </svg>
          </div>

          <h2 class="text-[20px] font-bold mb-2">微信扫码登录</h2>
          <p class="text-[14px] text-gray-400 mb-8 text-center">请使用微信扫描下方二维码<br/>确认后即可完成登录</p>

          <!-- QR Code placeholder -->
          <div id="wxl-qr-container" class="w-52 h-52 bg-white border-2 border-gray-200 rounded-2xl flex items-center justify-center mb-4 relative overflow-hidden">
            <div class="absolute inset-0 flex items-center justify-center">
              <div id="wxl-qr" class="w-44 h-44 bg-white p-2 rounded-xl" style="image-rendering: pixelated;">
                <!-- Generated QR pattern using CSS grid -->
                <div class="w-full h-full grid grid-cols-21 grid-rows-21 gap-0" id="wxl-qr-grid"></div>
              </div>
            </div>
            <!-- Scan line animation -->
            <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-b from-wechat-green/60 to-transparent" style="animation: qrScan 2.5s ease-in-out infinite;"></div>
          </div>

          <div id="wxl-status" class="flex items-center gap-2 text-[13px] text-gray-400 mb-6">
            <div class="w-2 h-2 bg-wechat-green rounded-full animate-pulse"></div>
            <span>等待扫码中...</span>
          </div>

          <button id="wxl-refresh" class="text-[14px] text-wechat-green font-medium active:opacity-60 transition-opacity mb-4">
            <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">refresh</span> 刷新二维码</span>
          </button>

          <div class="text-center">
            <p class="text-[12px] text-gray-400">二维码有效期为5分钟</p>
            <button id="wxl-phone" class="text-[13px] text-wechat-green mt-2 active:opacity-60">使用手机号登录 →</button>
          </div>
        </div>
      </div>`;

    // Generate simple QR code pattern (visual simulation)
    const grid = document.getElementById('wxl-qr-grid');
    if (grid) {
      // Create a deterministic visual pattern based on sceneId
      const seed = sceneId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      for (let i = 0; i < 441; i++) {
        const cell = document.createElement('div');
        const row = Math.floor(i / 21), col = i % 21;
        // Position detection patterns (3 corners)
        const isCorner = (row < 7 && col < 7) || (row < 7 && col > 13) || (row > 13 && col < 7);
        const isCornerBorder = isCorner && (row === 0 || row === 6 || col === 0 || col === 6 || (row >= 2 && row <= 4 && col >= 2 && col <= 4) ||
          (row === 0 || row === 6 || col === 14 || col === 20 || (row >= 2 && row <= 4 && col >= 16 && col <= 18)) ||
          (row === 14 || row === 20 || col === 0 || col === 6 || (row >= 16 && row <= 18 && col >= 2 && col <= 4)));
        const isData = !isCorner && ((seed * (i + 1) * 7 + i * 13) % 3 !== 0);
        cell.className = (isCornerBorder || isData) ? 'bg-black' : 'bg-white';
        grid.appendChild(cell);
      }
    }

    document.getElementById('wxl-back').onclick = () => history.back();
    document.getElementById('wxl-phone').onclick = () => Router.navigate('/phone-login');
    document.getElementById('wxl-refresh').onclick = () => {
      const statusEl = document.getElementById('wxl-status');
      statusEl.innerHTML = '<div class="w-4 h-4 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div><span>刷新中...</span>';
      setTimeout(() => {
        statusEl.innerHTML = '<div class="w-2 h-2 bg-wechat-green rounded-full animate-pulse"></div><span>等待扫码中...</span>';
        UI.toast('二维码已刷新');
      }, 1000);
    };

    // Simulate polling for scan result
    let pollCount = 0;
    const pollInterval = setInterval(() => {
      pollCount++;
      if (pollCount > 60) { // Timeout after 5 min (every 5s x 60)
        clearInterval(pollInterval);
        const statusEl = document.getElementById('wxl-status');
        if (statusEl) statusEl.innerHTML = '<span class="text-red-500">二维码已过期，请刷新重试</span>';
      }
    }, 5000);

    // Cleanup on navigation
    window.addEventListener('hashchange', () => clearInterval(pollInterval), { once: true });
  }

  // ==================== Scan Page ====================
  async function scanPage() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-black relative">
        <header class="flex-none pt-12 pb-3 px-4 z-10 relative">
          <div class="flex items-center justify-between">
            <button id="scan-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-white/10 rounded-full transition-colors">
              <span class="material-symbols-outlined text-white text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold text-white">扫一扫</h1>
            <div class="size-10"></div>
          </div>
        </header>

        <!-- Camera View -->
        <div class="flex-1 flex flex-col items-center justify-center relative">
          <video id="scan-video" class="absolute inset-0 w-full h-full object-cover" autoplay playsinline></video>

          <!-- Scan frame overlay -->
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="w-64 h-64 relative">
              <!-- Corner markers -->
              <div class="absolute top-0 left-0 w-6 h-6 border-t-3 border-l-3 border-wechat-green rounded-tl-md"></div>
              <div class="absolute top-0 right-0 w-6 h-6 border-t-3 border-r-3 border-wechat-green rounded-tr-md"></div>
              <div class="absolute bottom-0 left-0 w-6 h-6 border-b-3 border-l-3 border-wechat-green rounded-bl-md"></div>
              <div class="absolute bottom-0 right-0 w-6 h-6 border-b-3 border-r-3 border-wechat-green rounded-br-md"></div>
              <!-- Scan line -->
              <div class="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-wechat-green to-transparent" style="animation: scanLine 2s ease-in-out infinite;"></div>
            </div>
          </div>

          <!-- Semi-transparent overlay around scan area -->
          <div class="absolute inset-0 pointer-events-none" style="background: linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.5) calc(50% - 128px), transparent calc(50% - 128px), transparent calc(50% + 128px), rgba(0,0,0,0.5) calc(50% + 128px), rgba(0,0,0,0.5) 100%);"></div>
        </div>

        <!-- Bottom controls -->
        <div class="flex-none bg-black/80 backdrop-blur-md pb-8 pt-4 px-6 z-10">
          <p class="text-center text-[13px] text-gray-400 mb-4">将二维码/条码放入框内，即可自动扫描</p>
          <div class="flex items-center justify-around">
            <button id="scan-album" class="flex flex-col items-center gap-1.5">
              <div class="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                <span class="material-symbols-outlined text-white text-[24px]">photo_library</span>
              </div>
              <span class="text-[11px] text-gray-400">相册</span>
            </button>
            <button id="scan-flashlight" class="flex flex-col items-center gap-1.5">
              <div class="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                <span id="scan-flash-icon" class="material-symbols-outlined text-white text-[24px]">flashlight_off</span>
              </div>
              <span id="scan-flash-label" class="text-[11px] text-gray-400">手电筒</span>
            </button>
            <button id="scan-my-qr" class="flex flex-col items-center gap-1.5">
              <div class="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                <span class="material-symbols-outlined text-white text-[24px]">qr_code</span>
              </div>
              <span class="text-[11px] text-gray-400">我的码</span>
            </button>
          </div>
        </div>
      </div>`;

    document.getElementById('scan-back').onclick = () => { stopCam(); history.back(); };

    let stream = null;
    async function startCam() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const video = document.getElementById('scan-video');
        if (video) { video.srcObject = stream; }
      } catch(e) {
        UI.toast('无法访问摄像头，请检查权限');
      }
    }
    function stopCam() {
      if (stream) stream.getTracks().forEach(t => t.stop());
    }

    startCam();

    let flashOn = false;
    document.getElementById('scan-flashlight').onclick = () => {
      flashOn = !flashOn;
      document.getElementById('scan-flash-icon').textContent = flashOn ? 'flashlight_on' : 'flashlight_off';
      document.getElementById('scan-flash-label').textContent = flashOn ? '关闭' : '手电筒';
      // Try to toggle torch if available
      if (stream) {
        const track = stream.getVideoTracks()[0];
        if (track && track.getCapabilities && track.getCapabilities().torch) {
          track.applyConstraints({ advanced: [{ torch: flashOn }] }).catch(() => {});
        }
      }
    };

    document.getElementById('scan-album').onclick = () => UI.toast('从相册识别二维码功能开发中');
    document.getElementById('scan-my-qr').onclick = () => { stopCam(); Router.navigate('/my-qrcode'); };

    window.addEventListener('hashchange', stopCam, { once: true });
  }

  // ==================== Look Page (看一看) ====================
  async function lookPage() {
    // Fallback hardcoded articles (used when API returns empty)
    const fallbackArticles = [
      { id: '1001', title: 'AI时代，我们如何重新定义社交？', author_name: 'AI前沿观察', created_at: new Date(Date.now() - 2*3600000).toISOString(), likes_count: 328, cover_emoji: '🤖', category: 'AI观察', is_liked: false },
      { id: '1002', title: '为什么你需要一个AI聊天伴侣', author_name: '科技生活指南', created_at: new Date(Date.now() - 3*3600000).toISOString(), likes_count: 156, cover_emoji: '💬', category: '科技生活', is_liked: false },
      { id: '1003', title: '深度解析：大语言模型如何理解情感', author_name: '技术深度', created_at: new Date(Date.now() - 5*3600000).toISOString(), likes_count: 892, cover_emoji: '🧠', category: '技术深度', is_liked: false },
      { id: '1004', title: '2026年社交App趋势报告', author_name: '互联网周刊', created_at: new Date(Date.now() - 6*3600000).toISOString(), likes_count: 467, cover_emoji: '📊', category: '行业报告', is_liked: false },
      { id: '1005', title: '如何用AI提高你的社交能力', author_name: '心理百科', created_at: new Date(Date.now() - 8*3600000).toISOString(), likes_count: 213, cover_emoji: '🌟', category: '心理成长', is_liked: false },
      { id: '1006', title: '聊天机器人的前世今生', author_name: 'AI历史', created_at: new Date(Date.now() - 12*3600000).toISOString(), likes_count: 578, cover_emoji: '📚', category: 'AI历史', is_liked: false },
    ];

    let currentTab = 'hot';
    let articles = [];

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-white border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="look-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">看一看</h1>
            <button id="look-publish" class="flex items-center justify-center size-10 -mr-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">edit_square</span>
            </button>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <!-- Tabs -->
          <div class="bg-white border-b border-gray-100 flex items-center gap-6 px-4 py-3 sticky top-0 z-10">
            <button class="look-tab text-[15px] font-semibold text-wechat-green border-b-2 border-wechat-green pb-1" data-tab="hot">热点</button>
            <button class="look-tab text-[15px] text-gray-400 pb-1" data-tab="follow">关注</button>
          </div>

          <!-- Article list -->
          <div id="look-articles" class="mt-1 space-y-0.5">
            <div class="flex items-center justify-center py-20"><div class="w-6 h-6 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div></div>
          </div>

          <div id="look-footer" class="py-6 text-center text-[12px] text-gray-400"></div>
        </div>
      </div>`;

    document.getElementById('look-back').onclick = () => history.back();
    const articlesEl = document.getElementById('look-articles');
    const footerEl = document.getElementById('look-footer');

    function timeAgoShort(dateStr) {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      const now = new Date();
      const diff = now - d;
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return '刚刚';
      if (mins < 60) return `${mins}分钟前`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}小时前`;
      const days = Math.floor(hours / 24);
      if (days < 7) return `${days}天前`;
      return `${d.getMonth() + 1}月${d.getDate()}日`;
    }

    function renderArticles(list) {
      if (!list || list.length === 0) {
        articlesEl.innerHTML = `
          <div class="flex flex-col items-center justify-center py-20 text-gray-400">
            <span class="material-symbols-outlined text-[48px] text-gray-300 mb-3">article</span>
            <p class="text-[14px]">${currentTab === 'follow' ? '暂无关注内容，去热点看看吧' : '暂无文章'}</p>
          </div>`;
        footerEl.textContent = '';
        return;
      }

      articlesEl.innerHTML = list.map(a => `
        <div class="look-article bg-white px-4 py-4 active:bg-gray-50 cursor-pointer transition-colors" data-id="${a.id}">
          <div class="flex gap-3">
            <div class="flex-1 min-w-0">
              <h3 class="text-[16px] font-medium leading-snug mb-2 line-clamp-2">${a.title}</h3>
              <div class="flex items-center gap-2 text-[12px] text-gray-400">
                <span>${a.author_name || 'AI陪聊'}</span>
                <span>·</span>
                <span>${timeAgoShort(a.created_at)}</span>
                <span>·</span>
                <span class="flex items-center gap-0.5">
                  <span class="material-symbols-outlined text-[12px]" ${a.is_liked ? 'style="font-variation-settings: \'FILL\' 1; color: #ff4757;"' : ''}>thumb_up</span>
                  ${a.likes_count || 0}
                </span>
              </div>
            </div>
            <div class="w-20 h-20 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg flex items-center justify-center shrink-0">
              <span class="text-[32px]">${a.cover_emoji || '📝'}</span>
            </div>
          </div>
        </div>
      `).join('');

      footerEl.textContent = '— 已经到底了 —';

      // Bind article clicks
      articlesEl.querySelectorAll('.look-article').forEach(el => {
        el.onclick = () => Router.navigate('/article/' + el.dataset.id);
      });
    }

    async function loadArticles(tab) {
      currentTab = tab;
      articlesEl.innerHTML = '<div class="flex items-center justify-center py-20"><div class="w-6 h-6 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div></div>';
      try {
        const res = await API.articles.getList(tab, 1);
        if (res.code === 0 && res.data?.articles?.length > 0) {
          articles = res.data.articles;
        } else {
          // Use fallback for hot tab
          articles = tab === 'hot' ? fallbackArticles : [];
        }
      } catch (e) {
        articles = tab === 'hot' ? fallbackArticles : [];
      }
      renderArticles(articles);
    }

    // Tab switching
    document.querySelectorAll('.look-tab').forEach(tab => {
      tab.onclick = () => {
        document.querySelectorAll('.look-tab').forEach(t => {
          t.className = 'look-tab text-[15px] text-gray-400 pb-1';
        });
        tab.className = 'look-tab text-[15px] font-semibold text-wechat-green border-b-2 border-wechat-green pb-1';
        loadArticles(tab.dataset.tab);
      };
    });

    // Publish button
    document.getElementById('look-publish').onclick = () => {
      const overlay = document.createElement('div');
      overlay.className = 'fixed inset-0 bg-black/40 z-[9990] flex items-end justify-center animate-fade-in';
      const emojiOptions = ['📝', '🤖', '💬', '🧠', '📊', '🌟', '📚', '🎬', '🎵', '✈️', '🍔', '💡'];
      const categoryOptions = ['AI观察', '科技生活', '技术深度', '行业报告', '心理成长', 'AI历史', '生活感悟', '其他'];

      overlay.innerHTML = `
        <div class="bg-white w-full max-w-[430px] rounded-t-2xl p-5 pb-8 animate-slide-up" style="max-height: 85vh; overflow-y: auto;">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-[17px] font-semibold">发布文章</h3>
            <button id="ap-close" class="flex items-center justify-center size-8 rounded-full hover:bg-gray-100">
              <span class="material-symbols-outlined text-[20px] text-gray-400">close</span>
            </button>
          </div>
          <input id="ap-title" class="w-full px-4 py-3 border border-gray-200 rounded-xl text-[15px] placeholder-gray-400 focus:outline-none focus:border-wechat-green mb-3" placeholder="文章标题" maxlength="200" />
          <textarea id="ap-content" class="w-full px-4 py-3 border border-gray-200 rounded-xl text-[14px] placeholder-gray-400 focus:outline-none focus:border-wechat-green resize-none mb-3" rows="6" placeholder="写下你的想法..."></textarea>
          <div class="mb-3">
            <p class="text-[13px] text-gray-500 mb-2">选择封面图标</p>
            <div class="flex flex-wrap gap-2">
              ${emojiOptions.map((e, i) => `
                <button class="ap-emoji-btn w-10 h-10 rounded-lg border ${i === 0 ? 'border-wechat-green bg-green-50' : 'border-gray-200'} flex items-center justify-center text-[20px] active:scale-95 transition-transform" data-emoji="${e}">${e}</button>
              `).join('')}
            </div>
          </div>
          <div class="mb-4">
            <p class="text-[13px] text-gray-500 mb-2">选择分类</p>
            <div class="flex flex-wrap gap-2">
              ${categoryOptions.map(c => `
                <button class="ap-cat-btn text-[12px] px-3 py-1.5 rounded-full border border-gray-200 text-gray-600 transition-colors" data-cat="${c}">${c}</button>
              `).join('')}
            </div>
          </div>
          <button id="ap-submit" class="w-full h-[44px] bg-wechat-green text-white text-[15px] font-semibold rounded-full active:bg-wechat-green-press transition-colors">
            发布文章
          </button>
        </div>`;
      document.body.appendChild(overlay);

      let selectedEmoji = '📝';
      let selectedCat = '';
      overlay.querySelector('#ap-close').onclick = () => overlay.remove();
      overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

      overlay.querySelectorAll('.ap-emoji-btn').forEach(btn => {
        btn.onclick = () => {
          overlay.querySelectorAll('.ap-emoji-btn').forEach(b => { b.className = 'ap-emoji-btn w-10 h-10 rounded-lg border border-gray-200 flex items-center justify-center text-[20px] active:scale-95 transition-transform'; });
          btn.className = 'ap-emoji-btn w-10 h-10 rounded-lg border border-wechat-green bg-green-50 flex items-center justify-center text-[20px] active:scale-95 transition-transform';
          selectedEmoji = btn.dataset.emoji;
        };
      });
      overlay.querySelectorAll('.ap-cat-btn').forEach(btn => {
        btn.onclick = () => {
          overlay.querySelectorAll('.ap-cat-btn').forEach(b => { b.className = 'ap-cat-btn text-[12px] px-3 py-1.5 rounded-full border border-gray-200 text-gray-600 transition-colors'; });
          btn.className = 'ap-cat-btn text-[12px] px-3 py-1.5 rounded-full bg-wechat-green text-white border border-wechat-green transition-colors';
          selectedCat = btn.dataset.cat;
        };
      });

      overlay.querySelector('#ap-submit').onclick = async () => {
        const title = overlay.querySelector('#ap-title').value.trim();
        const content = overlay.querySelector('#ap-content').value.trim();
        if (!title) { UI.toast('请输入文章标题'); return; }
        if (!content) { UI.toast('请输入文章内容'); return; }
        UI.loading(true);
        try {
          const res = await API.articles.create(title, content, selectedEmoji, selectedCat);
          UI.loading(false);
          if (res.code === 0) {
            UI.toast('文章发布成功 🎉');
            overlay.remove();
            loadArticles(currentTab);
          } else {
            UI.toast(res.message || '发布失败');
          }
        } catch(e) {
          UI.loading(false);
          UI.toast('发布失败，请重试');
        }
      };
    };

    // Initial load
    await loadArticles('hot');
  }

  // ==================== Article Detail ====================
  async function articleDetail(articleId) {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-white">
        <header class="flex-none bg-white border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="ad-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">文章详情</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div id="ad-content" class="flex-1 overflow-y-auto no-scrollbar pb-24">
          <div class="flex items-center justify-center py-20"><div class="w-6 h-6 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div></div>
        </div>
        <!-- Bottom action bar -->
        <div id="ad-actions" class="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto bg-white border-t border-gray-200 px-4 py-3 pb-8 z-30 hidden">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4">
              <button id="ad-like-btn" class="flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 active:bg-gray-50 transition-colors">
                <span id="ad-like-icon" class="material-symbols-outlined text-[18px]">thumb_up</span>
                <span id="ad-like-count" class="text-[13px] text-gray-600">0</span>
              </button>
              <button id="ad-share-btn" class="flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 active:bg-gray-50 transition-colors">
                <span class="material-symbols-outlined text-[18px]">share</span>
                <span class="text-[13px] text-gray-600">分享</span>
              </button>
            </div>
            <button id="ad-follow-btn" class="px-5 py-2 rounded-full text-[13px] font-medium transition-colors"></button>
          </div>
        </div>
      </div>`;

    document.getElementById('ad-back').onclick = () => history.back();

    const contentEl = document.getElementById('ad-content');
    const actionsEl = document.getElementById('ad-actions');

    // Hardcoded fallback data
    const fallbackMap = {
      '1001': { id: '1001', title: 'AI时代，我们如何重新定义社交？', content: '## AI与社交的碰撞\n\n随着人工智能技术的快速发展，社交方式正在发生深刻变革。传统的社交应用主要依赖人与人之间的连接，而AI陪聊伙伴的出现，为我们打开了全新的社交维度。\n\n### 为什么需要AI社交？\n\n在快节奏的现代生活中，很多人面临着社交焦虑、孤独感等问题。AI陪聊伙伴可以：\n\n- **随时陪伴**：不受时间和地点限制\n- **无压力社交**：没有被评判的顾虑\n- **个性化互动**：根据你的喜好调整交流方式', author_name: 'AI前沿观察', likes_count: 328, cover_emoji: '🤖', category: 'AI观察', is_liked: false, is_followed: false, created_at: new Date(Date.now() - 2*3600000).toISOString() },
      '1002': { id: '1002', title: '为什么你需要一个AI聊天伴侣', content: '## 现代人的孤独困境\n\n调查显示，超过60%的年轻人感到孤独，但又对社交有心理负担。AI聊天伴侣可以成为你的"社交热身"伙伴。', author_name: '科技生活指南', likes_count: 156, cover_emoji: '💬', category: '科技生活', is_liked: false, is_followed: false, created_at: new Date(Date.now() - 3*3600000).toISOString() },
      '1003': { id: '1003', title: '深度解析：大语言模型如何理解情感', content: '## 情感理解的技术基础\n\n大语言模型（LLM）通过海量文本训练，学会了理解人类语言中的情感线索。', author_name: '技术深度', likes_count: 892, cover_emoji: '🧠', category: '技术深度', is_liked: false, is_followed: false, created_at: new Date(Date.now() - 5*3600000).toISOString() },
      '1004': { id: '1004', title: '2026年社交App趋势报告', content: '## 行业趋势\n\n2026年，AI社交应用迎来了爆发式增长。', author_name: '互联网周刊', likes_count: 467, cover_emoji: '📊', category: '行业报告', is_liked: false, is_followed: false, created_at: new Date(Date.now() - 6*3600000).toISOString() },
      '1005': { id: '1005', title: '如何用AI提高你的社交能力', content: '## AI是最好的社交教练\n\nAI不仅是聊天伙伴，还可以帮你提升真实的社交能力。', author_name: '心理百科', likes_count: 213, cover_emoji: '🌟', category: '心理成长', is_liked: false, is_followed: false, created_at: new Date(Date.now() - 8*3600000).toISOString() },
      '1006': { id: '1006', title: '聊天机器人的前世今生', content: '## 从ELIZA到GPT\n\n聊天机器人的历史可以追溯到1966年的ELIZA，那是一个简单的模式匹配程序。', author_name: 'AI历史', likes_count: 578, cover_emoji: '📚', category: 'AI历史', is_liked: false, is_followed: false, created_at: new Date(Date.now() - 12*3600000).toISOString() },
    };

    let article = null;
    try {
      const res = await API.articles.getDetail(articleId);
      if (res.code === 0 && res.data) {
        article = res.data;
      }
    } catch(e) {}

    // Use fallback if API failed
    if (!article) {
      article = fallbackMap[articleId] || null;
    }

    if (!article) {
      contentEl.innerHTML = `
        <div class="flex flex-col items-center justify-center py-20 text-gray-400">
          <span class="material-symbols-outlined text-[48px] text-gray-300 mb-3">error_outline</span>
          <p class="text-[14px]">文章不存在</p>
          <button class="mt-3 text-[14px] text-wechat-green" onclick="history.back()">返回</button>
        </div>`;
      return;
    }

    function timeAgoFull(dateStr) {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      const now = new Date();
      const diff = now - d;
      const hours = Math.floor(diff / 3600000);
      if (hours < 1) return '刚刚';
      if (hours < 24) return `${hours}小时前`;
      return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`;
    }

    // Simple markdown rendering
    function renderMarkdown(text) {
      return text
        .replace(/^### (.+)$/gm, '<h3 class="text-[16px] font-semibold mt-5 mb-2">$1</h3>')
        .replace(/^## (.+)$/gm, '<h2 class="text-[18px] font-bold mt-6 mb-3">$1</h2>')
        .replace(/^# (.+)$/gm, '<h1 class="text-[20px] font-bold mt-6 mb-3">$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/^- (.+)$/gm, '<li class="ml-4 text-[15px] leading-relaxed text-gray-700 mb-1">$1</li>')
        .replace(/^(\d+)\. (.+)$/gm, '<li class="ml-4 text-[15px] leading-relaxed text-gray-700 mb-1">$1. $2</li>')
        .replace(/\n\n/g, '</p><p class="text-[15px] leading-relaxed text-gray-700 mb-3">')
        .replace(/\n/g, '<br>');
    }

    let isLiked = article.is_liked || false;
    let likesCount = article.likes_count || 0;
    let isFollowed = article.is_followed || false;

    contentEl.innerHTML = `
      <!-- Cover -->
      <div class="h-48 bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
        <span class="text-[72px]">${article.cover_emoji || '📝'}</span>
      </div>

      <!-- Article content -->
      <div class="px-5 pt-5 pb-4">
        <h1 class="text-[22px] font-bold leading-snug mb-3">${article.title}</h1>

        <!-- Author info -->
        <div class="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
          <div class="w-10 h-10 bg-gradient-to-br from-wechat-green to-teal-400 rounded-full flex items-center justify-center text-white font-bold text-[14px]">
            ${(article.author_name || '').charAt(0) || 'A'}
          </div>
          <div class="flex-1">
            <p class="text-[14px] font-medium">${article.author_name || 'AI陪聊'}</p>
            <p class="text-[12px] text-gray-400">${timeAgoFull(article.created_at)}${article.category ? ' · ' + article.category : ''}</p>
          </div>
        </div>

        <!-- Content body -->
        <div class="article-body">
          <p class="text-[15px] leading-relaxed text-gray-700 mb-3">${renderMarkdown(article.content || '')}</p>
        </div>
      </div>`;

    // Show actions bar
    actionsEl.classList.remove('hidden');
    const likeBtn = document.getElementById('ad-like-btn');
    const likeIcon = document.getElementById('ad-like-icon');
    const likeCount = document.getElementById('ad-like-count');
    const followBtn = document.getElementById('ad-follow-btn');
    const shareBtn = document.getElementById('ad-share-btn');

    function updateLikeUI() {
      likeIcon.style.fontVariationSettings = isLiked ? "'FILL' 1" : "'FILL' 0";
      likeIcon.style.color = isLiked ? '#ff4757' : '';
      likeCount.textContent = likesCount;
    }

    function updateFollowUI() {
      if (isFollowed) {
        followBtn.className = 'px-5 py-2 rounded-full text-[13px] font-medium bg-gray-100 text-gray-500 transition-colors';
        followBtn.textContent = '已关注';
      } else {
        followBtn.className = 'px-5 py-2 rounded-full text-[13px] font-medium bg-wechat-green text-white transition-colors';
        followBtn.textContent = '+ 关注';
      }
    }

    updateLikeUI();
    updateFollowUI();

    likeBtn.onclick = async () => {
      if (isLiked) {
        isLiked = false;
        likesCount = Math.max(0, likesCount - 1);
        updateLikeUI();
        API.articles.unlike(articleId).catch(() => {});
      } else {
        isLiked = true;
        likesCount++;
        updateLikeUI();
        API.articles.like(articleId).catch(() => {});
      }
    };

    followBtn.onclick = async () => {
      const authorId = article.author_id;
      if (!authorId || authorId === '0') { UI.toast('不能关注系统作者'); return; }
      if (isFollowed) {
        isFollowed = false;
        updateFollowUI();
        API.articles.unfollow(authorId).catch(() => {});
        UI.toast('已取消关注');
      } else {
        isFollowed = true;
        updateFollowUI();
        API.articles.follow(authorId).catch(() => {});
        UI.toast('已关注');
      }
    };

    shareBtn.onclick = () => UI.toast('分享功能开发中');
  }

  // ==================== Mini Programs Page ====================
  async function miniPrograms() {
    const programs = [
      { name: '心情日记', icon: '📝', desc: '记录每天的心情变化', color: 'from-green-400 to-teal-500' },
      { name: '冥想助手', icon: '🧘', desc: '引导式冥想与放松', color: 'from-purple-400 to-indigo-500' },
      { name: '星座运势', icon: '⭐', desc: '每日星座运势预测', color: 'from-yellow-400 to-orange-500' },
      { name: '趣味测试', icon: '🎯', desc: '性格与心理趣味测试', color: 'from-pink-400 to-red-500' },
      { name: '白噪音', icon: '🌊', desc: '助眠与专注的声音', color: 'from-blue-400 to-cyan-500' },
      { name: '每日一句', icon: '💡', desc: '每天一句温暖的话', color: 'from-amber-400 to-yellow-500' },
    ];

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-white border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between mb-3">
            <button id="mp-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">小程序</h1>
            <button id="mp-search" class="flex items-center justify-center size-10 -mr-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">search</span>
            </button>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <!-- Recently used -->
          <div class="px-4 py-3">
            <p class="text-[13px] text-wechat-text-sec font-medium">最近使用</p>
          </div>
          <div class="bg-white">
            <div class="grid grid-cols-4 gap-y-4 px-4 py-4">
              ${programs.slice(0, 4).map(p => `
                <button class="mp-item flex flex-col items-center gap-2" data-name="${p.name}">
                  <div class="w-14 h-14 bg-gradient-to-br ${p.color} rounded-2xl flex items-center justify-center shadow-sm">
                    <span class="text-[28px]">${p.icon}</span>
                  </div>
                  <span class="text-[11px] text-gray-600 truncate w-full text-center">${p.name}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Recommended -->
          <div class="px-4 py-3 mt-2">
            <p class="text-[13px] text-wechat-text-sec font-medium">推荐小程序</p>
          </div>
          <div class="bg-white">
            ${programs.map((p, i) => `
              <div class="mp-item flex items-center gap-3 px-4 py-3.5 active:bg-gray-50 cursor-pointer ${i < programs.length - 1 ? 'border-b border-gray-100' : ''}" data-name="${p.name}">
                <div class="w-12 h-12 bg-gradient-to-br ${p.color} rounded-xl flex items-center justify-center shadow-sm shrink-0">
                  <span class="text-[24px]">${p.icon}</span>
                </div>
                <div class="flex-1 min-w-0">
                  <p class="text-[15px] font-medium">${p.name}</p>
                  <p class="text-[12px] text-gray-400 mt-0.5">${p.desc}</p>
                </div>
                <span class="text-[12px] text-wechat-green border border-wechat-green/30 px-3 py-1 rounded-full">打开</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>`;

    document.getElementById('mp-back').onclick = () => history.back();
    document.getElementById('mp-search').onclick = () => UI.toast('搜索小程序功能开发中');
    document.querySelectorAll('.mp-item').forEach(item => {
      item.onclick = () => UI.toast(item.dataset.name + ' 小程序启动中...');
    });
  }

  // ==================== My QR Code ====================
  async function myQrcode() {
    const userInfo = Store.getUserInfo() || {};
    const avatar = userInfo.avatar_url || '';
    const name = userInfo.nickname || '用户';
    const aiId = userInfo.ai_id || 'ai_' + (localStorage.getItem('user_id') || '000000');

    app().innerHTML = `
      <div class="h-full flex flex-col bg-[#2a2a2a]">
        <header class="flex-none pt-12 pb-3 px-4">
          <div class="flex items-center justify-between">
            <button id="qr-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-white/10 rounded-full transition-colors">
              <span class="material-symbols-outlined text-white text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold text-white">我的二维码</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 flex items-center justify-center px-8 pb-20">
          <div class="bg-white rounded-2xl w-full max-w-[320px] p-6 shadow-xl">
            <!-- User info -->
            <div class="flex items-center gap-3 mb-6">
              <div class="w-14 h-14 rounded-xl overflow-hidden bg-gradient-to-br from-wechat-green to-blue-400 flex items-center justify-center shrink-0">
                ${avatar ? `<img src="${avatar}" class="w-full h-full object-cover"/>` : `<span class="text-white text-[24px] font-bold">${name.charAt(0)}</span>`}
              </div>
              <div>
                <p class="text-[17px] font-semibold">${name}</p>
                <p class="text-[12px] text-gray-400">ID: ${aiId}</p>
              </div>
            </div>

            <!-- QR Code -->
            <div class="flex items-center justify-center py-4">
              <div class="w-48 h-48 bg-white border border-gray-100 rounded-xl p-3 relative">
                <div id="my-qr-grid" class="w-full h-full grid grid-cols-21 grid-rows-21 gap-0" style="image-rendering: pixelated;"></div>
                <!-- Center logo -->
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-100 shadow-sm">
                    <span class="material-symbols-outlined text-wechat-green text-[24px]" style="font-variation-settings: 'FILL' 1;">chat</span>
                  </div>
                </div>
              </div>
            </div>

            <p class="text-center text-[13px] text-gray-400 mt-2">扫一扫上面的二维码，添加我为好友</p>
          </div>
        </div>

        <!-- Bottom actions -->
        <div class="flex-none pb-8 px-8 flex gap-4">
          <button id="qr-save" class="flex-1 h-[44px] bg-white/10 text-white text-[15px] rounded-full flex items-center justify-center gap-2 active:bg-white/20 transition-colors">
            <span class="material-symbols-outlined text-[18px]">save_alt</span>
            保存图片
          </button>
          <button id="qr-share" class="flex-1 h-[44px] bg-wechat-green text-white text-[15px] rounded-full flex items-center justify-center gap-2 active:bg-wechat-green-press transition-colors">
            <span class="material-symbols-outlined text-[18px]">share</span>
            分享
          </button>
        </div>
      </div>`;

    // Generate QR grid
    const grid = document.getElementById('my-qr-grid');
    if (grid) {
      const seed = aiId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      for (let i = 0; i < 441; i++) {
        const cell = document.createElement('div');
        const row = Math.floor(i / 21), col = i % 21;
        const isCorner = (row < 7 && col < 7) || (row < 7 && col > 13) || (row > 13 && col < 7);
        const isCenter = (row >= 9 && row <= 11 && col >= 9 && col <= 11);
        const isData = !isCorner && !isCenter && ((seed * (i + 1) * 7 + i * 13) % 3 !== 0);
        const isBorder = isCorner && (
          row === 0 || row === 6 || col === 0 || col === 6 ||
          (row >= 2 && row <= 4 && col >= 2 && col <= 4) ||
          row === 14 || row === 20 || col === 14 || col === 20 ||
          (row >= 16 && row <= 18 && col >= 2 && col <= 4) ||
          (row >= 2 && row <= 4 && col >= 16 && col <= 18) ||
          (row >= 16 && row <= 18 && col >= 16 && col <= 18)
        );
        cell.className = (isBorder || isData) ? 'bg-black' : 'bg-white';
        grid.appendChild(cell);
      }
    }

    document.getElementById('qr-back').onclick = () => history.back();
    document.getElementById('qr-save').onclick = () => UI.toast('二维码已保存到相册 ✓');
    document.getElementById('qr-share').onclick = () => UI.toast('分享功能开发中');
  }

  // ==================== Language Settings ====================
  async function languageSettings() {
    const currentLang = localStorage.getItem('app_lang') || 'zh-CN';
    const languages = [
      { code: 'zh-CN', name: '简体中文', native: '简体中文', flag: '🇨🇳' },
      { code: 'zh-TW', name: '繁體中文', native: '繁體中文', flag: '🇹🇼' },
      { code: 'en', name: 'English', native: 'English', flag: '🇺🇸' },
      { code: 'ja', name: '日本語', native: '日本語', flag: '🇯🇵' },
      { code: 'ko', name: '한국어', native: '한국어', flag: '🇰🇷' },
      { code: 'fr', name: 'Français', native: 'Français', flag: '🇫🇷' },
      { code: 'de', name: 'Deutsch', native: 'Deutsch', flag: '🇩🇪' },
      { code: 'es', name: 'Español', native: 'Español', flag: '🇪🇸' },
    ];

    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="lang-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">语言</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <div class="bg-white mt-2">
            ${languages.map((lang, i) => `
              <div class="lang-option flex items-center justify-between px-4 py-4 cursor-pointer active:bg-gray-50 transition-colors ${i < languages.length - 1 ? 'border-b border-gray-100' : ''}" data-code="${lang.code}">
                <div class="flex items-center gap-3">
                  <span class="text-[20px]">${lang.flag}</span>
                  <div>
                    <p class="text-[16px]">${lang.native}</p>
                    ${lang.code !== 'zh-CN' ? `<p class="text-[12px] text-gray-400">${lang.name}</p>` : ''}
                  </div>
                </div>
                <span class="material-symbols-outlined text-wechat-green text-[22px] lang-check ${currentLang === lang.code ? '' : 'hidden'}" data-for="${lang.code}" style="font-variation-settings: 'FILL' 1;">check_circle</span>
              </div>
            `).join('')}
          </div>
          <div class="px-4 py-4">
            <p class="text-[12px] text-wechat-text-sec leading-relaxed">切换语言后，应用内的界面文字将变为对应语言。AI好友的回复语言不受此设置影响。</p>
          </div>
        </div>
      </div>`;

    document.getElementById('lang-back').onclick = () => history.back();

    document.querySelectorAll('.lang-option').forEach(opt => {
      opt.onclick = () => {
        const code = opt.dataset.code;
        localStorage.setItem('app_lang', code);
        document.querySelectorAll('.lang-check').forEach(c => c.classList.add('hidden'));
        const check = document.querySelector(`.lang-check[data-for="${code}"]`);
        if (check) check.classList.remove('hidden');
        const langName = opt.querySelector('p').textContent;
        UI.toast(`已切换为${langName}`);
      };
    });
  }

  // ==================== Feature Intro: AI Chat ====================
  async function featureIntroAI() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="fia-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">AI智能聊天</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <!-- Hero -->
          <div class="bg-gradient-to-br from-blue-500 to-purple-600 mx-4 mt-4 rounded-2xl p-6 text-white">
            <div class="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
              <span class="material-symbols-outlined text-[36px]" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
            </div>
            <h2 class="text-[22px] font-bold mb-2">智能AI对话</h2>
            <p class="text-[14px] text-white/80 leading-relaxed">基于大语言模型的智能聊天体验，每个AI好友都有独特的性格和记忆</p>
          </div>

          <!-- Features -->
          <div class="px-4 mt-6 space-y-4">
            ${[
              { icon: 'psychology', color: 'bg-purple-100 text-purple-600', title: '深度理解', desc: 'AI能理解你的情感和语境，给出贴心回复' },
              { icon: 'history', color: 'bg-blue-100 text-blue-600', title: '连续记忆', desc: '记住你们聊过的话题，对话体验更自然' },
              { icon: 'diversity_3', color: 'bg-green-100 text-green-600', title: '多样性格', desc: '每个AI都有独特人设：温柔、幽默、理性...' },
              { icon: 'shield', color: 'bg-orange-100 text-orange-600', title: '安全守护', desc: '内容安全过滤，营造健康对话环境' },
              { icon: 'speed', color: 'bg-red-100 text-red-600', title: '实时响应', desc: '流式回复技术，打字即时显示' },
            ].map(f => `
              <div class="bg-white rounded-xl p-4 flex items-start gap-4">
                <div class="w-10 h-10 ${f.color} rounded-xl flex items-center justify-center shrink-0">
                  <span class="material-symbols-outlined text-[22px]" style="font-variation-settings: 'FILL' 1;">${f.icon}</span>
                </div>
                <div>
                  <h3 class="text-[15px] font-semibold mb-1">${f.title}</h3>
                  <p class="text-[13px] text-gray-500 leading-relaxed">${f.desc}</p>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="px-4 mt-6">
            <button id="fia-try" class="w-full h-[44px] bg-wechat-green text-white text-[15px] font-semibold rounded-full active:bg-wechat-green-press transition-colors shadow-sm">
              立即体验 →
            </button>
          </div>
        </div>
      </div>`;

    document.getElementById('fia-back').onclick = () => history.back();
    document.getElementById('fia-try').onclick = () => Router.navigate('/discover');
  }

  // ==================== Feature Intro: Chat History ====================
  async function featureIntroHistory() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="fih-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">聊天记录</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <!-- Hero -->
          <div class="bg-gradient-to-br from-orange-500 to-red-500 mx-4 mt-4 rounded-2xl p-6 text-white">
            <div class="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
              <span class="material-symbols-outlined text-[36px]" style="font-variation-settings: 'FILL' 1;">history</span>
            </div>
            <h2 class="text-[22px] font-bold mb-2">聊天记录管理</h2>
            <p class="text-[14px] text-white/80 leading-relaxed">完整保存你与每位AI好友的对话，随时回顾珍贵的聊天回忆</p>
          </div>

          <!-- Features -->
          <div class="px-4 mt-6 space-y-4">
            ${[
              { icon: 'cloud_sync', color: 'bg-blue-100 text-blue-600', title: '云端同步', desc: '聊天记录安全保存在云端，设备更换无忧' },
              { icon: 'search', color: 'bg-green-100 text-green-600', title: '全文搜索', desc: '快速搜索历史消息，轻松找到想要的内容' },
              { icon: 'photo_library', color: 'bg-purple-100 text-purple-600', title: '媒体文件', desc: '图片和文件统一管理，方便查看' },
              { icon: 'delete_sweep', color: 'bg-red-100 text-red-600', title: '灵活管理', desc: '支持清空、删除单条消息等管理操作' },
            ].map(f => `
              <div class="bg-white rounded-xl p-4 flex items-start gap-4">
                <div class="w-10 h-10 ${f.color} rounded-xl flex items-center justify-center shrink-0">
                  <span class="material-symbols-outlined text-[22px]" style="font-variation-settings: 'FILL' 1;">${f.icon}</span>
                </div>
                <div>
                  <h3 class="text-[15px] font-semibold mb-1">${f.title}</h3>
                  <p class="text-[13px] text-gray-500 leading-relaxed">${f.desc}</p>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="px-4 mt-6">
            <button id="fih-try" class="w-full h-[44px] bg-wechat-green text-white text-[15px] font-semibold rounded-full active:bg-wechat-green-press transition-colors shadow-sm">
              查看我的聊天 →
            </button>
          </div>
        </div>
      </div>`;

    document.getElementById('fih-back').onclick = () => history.back();
    document.getElementById('fih-try').onclick = () => Router.navigate('/conversations');
  }

  // ==================== System Notifications ====================
  async function systemNotifications() {
    app().innerHTML = `
      <div class="h-full flex flex-col bg-wechat-bg">
        <header class="flex-none bg-wechat-bg/95 backdrop-blur-md border-b border-[#DCDCDC] pt-12 pb-3 px-4 sticky top-0 z-20">
          <div class="flex items-center justify-between">
            <button id="sn-back" class="flex items-center justify-center size-10 -ml-2 hover:bg-black/5 rounded-full transition-colors">
              <span class="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <h1 class="text-[17px] font-semibold">系统通知</h1>
            <div class="size-10"></div>
          </div>
        </header>
        <div id="sn-content" class="flex-1 overflow-y-auto no-scrollbar pb-8">
          <div class="flex items-center justify-center py-20"><div class="w-6 h-6 border-2 border-wechat-green border-t-transparent rounded-full animate-spin"></div></div>
        </div>
      </div>`;

    document.getElementById('sn-back').onclick = () => history.back();
    const contentEl = document.getElementById('sn-content');

    // Fallback notifications
    const fallbackNotifs = [
      { id: '1', title: '欢迎使用AI陪聊伴侣', content: '欢迎来到AI陪聊伴侣！💫 点击下方通讯录，添加你的第一位AI好友开始聊天吧~ 有任何问题或建议，随时反馈给我们！', notification_type: 'welcome', is_read: false, created_at: new Date().toISOString() },
      { id: '2', title: '新功能上线：看一看', content: '看一看功能全新上线！📰 你可以浏览精彩文章、发表你的观点、关注感兴趣的作者。快去发现页体验吧！', notification_type: 'feature', is_read: false, created_at: new Date(Date.now() - 86400000).toISOString() },
    ];

    let notifs = [];
    try {
      const res = await API.system.getNotifications();
      if (res.code === 0 && res.data?.notifications?.length > 0) {
        notifs = res.data.notifications;
      } else {
        notifs = fallbackNotifs;
      }
    } catch(e) {
      notifs = fallbackNotifs;
    }

    // Mark as read
    API.system.markNotificationsRead().catch(() => {});

    const typeIcons = {
      'welcome': { icon: '🎉', color: 'from-green-400 to-teal-500' },
      'feature': { icon: '✨', color: 'from-blue-400 to-purple-500' },
      'announcement': { icon: '📢', color: 'from-orange-400 to-red-500' },
      'update': { icon: '🆕', color: 'from-purple-400 to-pink-500' },
      'system': { icon: '🔔', color: 'from-gray-400 to-gray-600' },
    };

    function timeAgo(dateStr) {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      const now = new Date();
      const diff = now - d;
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return '刚刚';
      if (mins < 60) return `${mins}分钟前`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}小时前`;
      const days = Math.floor(hours / 24);
      if (days < 7) return `${days}天前`;
      return `${d.getMonth() + 1}月${d.getDate()}日`;
    }

    if (notifs.length === 0) {
      contentEl.innerHTML = `
        <div class="flex flex-col items-center justify-center py-20 text-gray-400">
          <span class="material-symbols-outlined text-[48px] text-gray-300 mb-3">notifications_none</span>
          <p class="text-[14px]">暂无系统通知</p>
        </div>`;
      return;
    }

    contentEl.innerHTML = `
      <div class="px-4 py-4 space-y-3">
        ${notifs.map(n => {
          const t = typeIcons[n.notification_type] || typeIcons['system'];
          return `
            <div class="bg-white rounded-2xl overflow-hidden shadow-sm">
              <div class="h-2 bg-gradient-to-r ${t.color}"></div>
              <div class="p-4">
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 bg-gradient-to-br ${t.color} rounded-xl flex items-center justify-center shrink-0 text-[20px]">
                    ${t.icon}
                  </div>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between mb-1">
                      <h3 class="text-[15px] font-semibold">${n.title}</h3>
                      ${!n.is_read ? '<span class="w-2 h-2 bg-red-500 rounded-full shrink-0"></span>' : ''}
                    </div>
                    <p class="text-[14px] text-gray-600 leading-relaxed mb-2">${n.content}</p>
                    <span class="text-[12px] text-gray-400">${timeAgo(n.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  return { splash, onboarding, login, phoneLogin, conversations, contacts, chat, discover, friendDetail, profile, profileEdit, settings, notificationSettings, about, accountDeletion, statsDetail, dailyTopics, topicSquare, groupChats, accountSecurity, darkModeSettings, userAgreement, privacyPolicy, showRegistrationPrompt, wechatLogin, scanPage, lookPage, miniPrograms, myQrcode, languageSettings, featureIntroAI, featureIntroHistory, articleDetail, systemNotifications };
})();