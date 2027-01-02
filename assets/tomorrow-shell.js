(() => {
  'use strict';

  const HOST_ID = 'tomorrow-shell-host';
  const BACKDROP_STYLE_ID = 'tomorrow-standalone-backdrop-style';
  const VT_STYLE_ID = 'tomorrow-shell-vt-style';
  const LANG_COMPAT_STYLE_ID = 'tomorrow-shell-lang-compat-style';
  const THEME_COMPAT_STYLE_ID = 'tomorrow-shell-theme-compat-style';
  const HOST_LAYOUT_STYLE_ID = 'tomorrow-shell-host-layout-style';
  const LANG_STORAGE_KEY = 'tomorrow_shell_lang_v1';
  const SANCTUARY_LANG_KEY = 'tomorrow_lang';
  const COUNTDOWN_LANG_KEY = 'tomorrow_countdown_lang_v1';
  const THEME_STORAGE_KEY = 'tomorrow_shell_theme_v1';
  const AUDIO_STORAGE_KEY = 'tomorrow_shell_audio_v1';
  const SHEET_ANCHOR_KEY = 'tomorrow_shell_sheet_anchor_v1';
  const FALLBACK_BASE_PREFIX = '/tomorrow-web';
  const SUPPORTED_LANGS = ['vi', 'en', 'zh-CN'];
  const LANG_META = {
    vi: { code: 'VI', label: 'Tiếng Việt' },
    en: { code: 'EN', label: 'English' },
    'zh-CN': { code: '中', label: '简体中文' }
  };

  function readStoredAudioState() {
    try {
      const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const vol = Number(parsed && parsed.volume);
        return {
          muted: Boolean(parsed && parsed.muted),
          volume: Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : 0.75
        };
      }
    } catch (_) {}
    return { muted: false, volume: 0.75 };
  }

  function saveStoredAudioState(state) {
    try {
      window.localStorage.setItem(
        AUDIO_STORAGE_KEY,
        JSON.stringify({
          muted: Boolean(state.muted),
          volume: Math.max(0, Math.min(1, Number(state.volume) || 0))
        })
      );
    } catch (_) {}
  }

  const FALLBACK_TABS = [
    {
      id: 'home',
      path: '/',
      enabled: true,
      labels: { vi: 'Trang chủ', en: 'Home', 'zh-CN': '首页' }
    },
    {
      id: 'sanctuary',
      path: '/sanctuary/',
      enabled: true,
      labels: { vi: 'An trú', en: 'Sanctuary', 'zh-CN': '静修' }
    },
    {
      id: 'countdown',
      path: '/countdown/',
      enabled: true,
      labels: { vi: 'Đếm ngược', en: 'Countdown', 'zh-CN': '倒计时' }
    },
    {
      id: 'let-it-go',
      path: '/let-it-go/',
      enabled: true,
      labels: { vi: 'Buông bỏ', en: 'Let It Go', 'zh-CN': '释怀' }
    },
    {
      id: 'clock',
      path: '/clock/',
      enabled: true,
      labels: { vi: 'Đồng hồ', en: 'Clock', 'zh-CN': '时钟' }
    },
    {
      id: 'moments',
      path: '/moments/',
      enabled: true,
      labels: { vi: 'Khoảnh khắc', en: 'Moments', 'zh-CN': '时光' }
    },
    {
      id: 'focusing',
      path: '/focusing/',
      enabled: true,
      labels: { vi: 'Tập trung', en: 'Focusing', 'zh-CN': '专注' }
    },
    {
      id: 'contact',
      path: '/contact/',
      enabled: true,
      labels: { vi: 'Liên hệ', en: 'Contact', 'zh-CN': '联系' }
    }
  ];

  const ROUTE_ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-5.5a1.5 1.5 0 0 1 3 0V21H18a1 1 0 0 0 1-1V9.5"/></svg>',
    sanctuary: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2.5 3.2 4 6 4 8.5a4 4 0 1 1-8 0C8 9 9.5 6.2 12 3z"/><path d="M5 17.5c2-1.2 4.5-1 7 .5 2.5-1.5 5-1.7 7-.5"/><path d="M7 21h10"/></svg>',
    countdown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12"/><path d="M6 21h12"/><path d="M8 3v4.2a4 4 0 0 0 1.4 3l2.6 2.3 2.6-2.3a4 4 0 0 0 1.4-3V3"/><path d="M8 21v-4.2a4 4 0 0 1 1.4-3l2.6-2.3 2.6 2.3a4 4 0 0 1 1.4 3V21"/></svg>',
    'let-it-go': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 4.8C15.5 4.6 10.6 7.1 7.6 11.4c-1.7 2.4-2.4 5.2-2.6 8.1 2.9-.2 5.7-.9 8.1-2.6 4.3-3 6.8-7.9 7.1-12.1z"/><path d="M4 20l9-9"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
    moments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z"/><circle cx="18.5" cy="18.5" r="1.5"/></svg>',
    focusing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    contact: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4.5 7l7.5 6 7.5-6"/></svg>'
  };

  const UI_STRINGS = {
    vi: {
      navAria: 'Menu TOMORROW',
      brandAria: 'Về trang chủ TOMORROW',
      moreBtn: 'Thêm',
      openMenuAria: 'Mở danh sách 8 trang',
      sheetTitle: 'TOMORROW',
      sheetSub: 'Bạn muốn ghé trang nào?',
      subTabsLabel: 'Trong trang này',
      mainTabsLabel: 'Các trang',
      closeLabel: 'Đóng',
      themeToggle: 'Đổi sáng / tối',
      audioMute: 'Tắt tiếng',
      audioUnmute: 'Bật tiếng',
      audioVolLabel: 'Âm lượng',
      langBadge: 'VI',
      langTitle: 'Đổi ngôn ngữ',
      langMenuLabel: 'Ngôn ngữ',
      activeTag: 'Đang xem',
      menuPill: 'Menu',
      anchorToTop: 'Đưa menu lên trên',
      anchorToBottom: 'Đưa menu xuống dưới',
      scrollTop: 'Lên đầu trang'
    },
    en: {
      navAria: 'TOMORROW Menu',
      brandAria: 'Go to TOMORROW Home',
      moreBtn: 'More',
      openMenuAria: 'Open all 8 pages',
      sheetTitle: 'TOMORROW',
      sheetSub: 'Where would you like to go?',
      subTabsLabel: 'On this page',
      mainTabsLabel: 'Pages',
      closeLabel: 'Close',
      themeToggle: 'Light / Dark mode',
      audioMute: 'Mute sound',
      audioUnmute: 'Unmute sound',
      audioVolLabel: 'Volume',
      langBadge: 'EN',
      langTitle: 'Language',
      langMenuLabel: 'Language',
      activeTag: 'Here',
      menuPill: 'Menu',
      anchorToTop: 'Move menu to top',
      anchorToBottom: 'Move menu to bottom',
      scrollTop: 'Back to top'
    },
    'zh-CN': {
      navAria: 'TOMORROW 菜单',
      brandAria: '回到 TOMORROW 首页',
      moreBtn: '更多',
      openMenuAria: '打开全部 8 个页面',
      sheetTitle: 'TOMORROW',
      sheetSub: '想去哪个页面呀？',
      subTabsLabel: '本页内容',
      mainTabsLabel: '全部页面',
      closeLabel: '关闭',
      themeToggle: '切换亮色 / 深色',
      audioMute: '静音',
      audioUnmute: '开启声音',
      audioVolLabel: '音量',
      langBadge: '中',
      langTitle: '切换语言',
      langMenuLabel: '语言',
      activeTag: '当前',
      menuPill: '菜单',
      anchorToTop: '放到顶部',
      anchorToBottom: '放到底部',
      scrollTop: '回到顶部'
    }
  };

  const capturedScript =
    document.currentScript ||
    document.querySelector('script[src*="tomorrow-shell.js"]');

  function playShellTap(freq = 640) {
    try {
      const audioSt = readStoredAudioState();
      if (audioSt.muted || audioSt.volume <= 0.005) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!playShellTap.ctx) {
        playShellTap.ctx = new AC();
      }
      const ctx = playShellTap.ctx;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 0.72), now + 0.022);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.02 * audioSt.volume, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    } catch (_) {}
  }

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {}
  }

  function detectBasePrefix() {
    const pathname = window.location.pathname || '/';
    if (
      pathname === FALLBACK_BASE_PREFIX ||
      pathname.startsWith(FALLBACK_BASE_PREFIX + '/')
    ) {
      return FALLBACK_BASE_PREFIX;
    }

    if (capturedScript && capturedScript.src) {
      try {
        const scriptUrl = new URL(capturedScript.src, window.location.href);
        const marker = '/assets/tomorrow-shell.js';
        if (scriptUrl.pathname.endsWith(marker)) {
          const prefix = scriptUrl.pathname.slice(0, -marker.length);
          return prefix === '/' ? '' : prefix.replace(/\/+$/, '');
        }
      } catch (_) {}
    }

    return '';
  }

  function normalizeRoutePath(rawPath, basePrefix) {
    let path = String(rawPath || '/').split('?')[0].split('#')[0];

    if (basePrefix && path.startsWith(basePrefix)) {
      const rest = path.slice(basePrefix.length);
      if (rest === '' || rest.startsWith('/')) {
        path = rest || '/';
      }
    }

    if (
      path === FALLBACK_BASE_PREFIX ||
      path === FALLBACK_BASE_PREFIX + '/'
    ) {
      path = '/';
    } else if (path.startsWith(FALLBACK_BASE_PREFIX + '/')) {
      path = path.slice(FALLBACK_BASE_PREFIX.length);
    }

    if (path.endsWith('/index.html')) {
      path = path.slice(0, -'index.html'.length) || '/';
    } else if (path === 'index.html') {
      path = '/';
    }

    if (!path.startsWith('/')) path = '/' + path;
    if (path !== '/' && !path.endsWith('/')) path += '/';
    return path;
  }

  function buildTabHref(tabPath, basePrefix) {
    const normalized = normalizeRoutePath(tabPath, '');
    const prefix = basePrefix ? basePrefix.replace(/\/+$/, '') : '';
    if (window.location.protocol === 'file:') {
      return prefix + normalized + 'index.html';
    }
    return prefix + normalized;
  }

  function normalizeLang(raw) {
    if (!raw) return null;
    const val = String(raw).trim().toLowerCase();
    if (val === 'vi' || val.startsWith('vi-')) return 'vi';
    if (val === 'en' || val.startsWith('en-')) return 'en';
    if (
      val === 'zh-cn' ||
      val === 'zh_cn' ||
      val === 'zh-hans' ||
      val === 'zh-sg' ||
      val === 'zh'
    ) {
      return 'zh-CN';
    }
    return null;
  }

  function detectPageOwnedLangControl() {
    const selectors = [
      '#lang-toggle-btn',
      '.lang-switch',
      '.lang-btn',
      '[data-lang-toggle]',
      'button[onclick*="cycleLanguage"]',
      'button[onclick*="setLang"]'
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.id !== HOST_ID) {
        return el;
      }
    }
    return null;
  }

  function detectPageOwnedThemeControl() {
    const selectors = [
      '#theme-toggle-btn',
      '#themeBtn',
      '.theme-toggle',
      '[data-theme-toggle]',
      'button[onclick*="toggleTheme"]'
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.id !== HOST_ID) {
        return el;
      }
    }
    return null;
  }

  function collectLocalSubTabs() {
    const btns = Array.from(document.querySelectorAll('.nav-bar .nav-btn'));
    if (!btns.length) return [];
    return btns
      .map((btn, index) => {
        const shortEl = btn.querySelector('.tab-short');
        const fullEl = btn.querySelector('.tab-full');
        const label = (
          (fullEl && fullEl.textContent) ||
          (shortEl && shortEl.textContent) ||
          btn.textContent ||
          ''
        ).trim();
        return {
          index,
          label,
          active: btn.classList.contains('active'),
          el: btn
        };
      })
      .filter((item) => Boolean(item.label));
  }

  function syncAllLangStorage(lang) {
    const normalized = normalizeLang(lang) || 'vi';
    safeStorageSet(LANG_STORAGE_KEY, normalized);
    safeStorageSet(COUNTDOWN_LANG_KEY, normalized);
    safeStorageSet(SANCTUARY_LANG_KEY, normalized === 'zh-CN' ? 'zh' : normalized);
    return normalized;
  }

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = normalizeLang(params.get('lang'));
      if (fromQuery) return fromQuery;
    } catch (_) {}

    const fromShellStorage = normalizeLang(safeStorageGet(LANG_STORAGE_KEY));
    if (fromShellStorage) return fromShellStorage;

    const fromCountdownStorage = normalizeLang(safeStorageGet(COUNTDOWN_LANG_KEY));
    if (fromCountdownStorage) return fromCountdownStorage;

    const fromSanctuaryStorage = normalizeLang(safeStorageGet(SANCTUARY_LANG_KEY));
    if (fromSanctuaryStorage) return fromSanctuaryStorage;

    const fromDoc = normalizeLang(document.documentElement.getAttribute('lang'));
    if (fromDoc) return fromDoc;

    const fromNav = normalizeLang(
      (navigator.languages && navigator.languages[0]) || navigator.language
    );
    return fromNav || 'vi';
  }

  function ensureHiddenDuplicateLangControls() {
    if (document.getElementById(LANG_COMPAT_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = LANG_COMPAT_STYLE_ID;
    style.textContent = `
      html.tomorrow-shell-mounted #lang-toggle-btn,
      html.tomorrow-shell-mounted .lang-switch {
        display: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureHiddenDuplicateThemeControls() {
    if (document.getElementById(THEME_COMPAT_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = THEME_COMPAT_STYLE_ID;
    style.textContent = `
      html.tomorrow-shell-mounted:not(.tomorrow-shell-fullscreen) #theme-toggle-btn,
      html.tomorrow-shell-mounted:not(.tomorrow-shell-fullscreen) .theme-toggle {
        display: none !important;
      }
      html.tomorrow-shell-mounted:not(.tomorrow-shell-fullscreen) .top-meta-bar:not(:has(.status-pill:not([style*="display: none"]))) {
        display: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureHiddenDuplicateAudioControls(currentRoute) {
    if (currentRoute === '/moments/' || currentRoute === '/christmas/') return;
    if (document.getElementById('tomorrow-shell-audio-compat-style')) return;
    const style = document.createElement('style');
    style.id = 'tomorrow-shell-audio-compat-style';
    style.textContent = `
      html.tomorrow-shell-mounted #sound-toggle-btn {
        display: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureHostLayoutStyles() {
    if (document.getElementById(HOST_LAYOUT_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = HOST_LAYOUT_STYLE_ID;
    style.textContent = `
      html.tomorrow-shell-mounted > body > #tomorrow-shell-host {
        position: relative !important;
        display: flex !important;
        justify-content: center !important;
        align-self: center !important;
        flex: 0 0 auto !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: max(2px, 0.3vh) auto 18px !important;
        padding: 0 !important;
        z-index: 950;
        transition: opacity 0.35s ease;
      }
      html.tomorrow-still-view > body > #tomorrow-shell-host {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      @media (max-width: 767px) {
        html.tomorrow-shell-mounted > body > #tomorrow-shell-host {
          margin: 2px auto 14px !important;
        }
      }
      html.tomorrow-shell-mounted > body > #tomorrow-shell-host[data-fullscreen="true"] {
        position: fixed !important;
        top: auto !important;
        bottom: 0 !important;
        left: 0 !important;
        right: 0 !important;
        width: 100% !important;
        height: 0 !important;
        margin: 0 !important;
        overflow: visible !important;
        z-index: 960;
      }
      /* International-style subtle centered brand watermark footer across all tabs */
      html.tomorrow-shell-mounted:not(.tomorrow-shell-fullscreen) > body {
        padding-bottom: max(22px, env(safe-area-inset-bottom, 0px)) !important;
      }
      #tomorrow-brand-watermark {
        order: 9999;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        align-self: center;
        gap: 7px;
        width: 100%;
        margin: auto 0 0 0;
        padding: 30px 16px 6px;
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 10.5px;
        font-weight: 500;
        line-height: 1;
        letter-spacing: 0.08em;
        white-space: nowrap;
        color: rgba(29, 29, 31, 0.42);
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        z-index: 10;
        transition: opacity 0.3s ease, color 0.3s ease;
      }
      #tomorrow-brand-watermark .tm-wm-brand {
        font-weight: 600;
      }
      #tomorrow-brand-watermark sup {
        font-size: 0.72em;
        font-weight: 500;
        vertical-align: 0.28em;
        margin-left: 0.05em;
        letter-spacing: 0;
      }
      #tomorrow-brand-watermark .tm-wm-sep {
        opacity: 0.45;
        font-weight: 300;
        letter-spacing: 0;
      }
      #tomorrow-brand-watermark .tm-wm-est {
        font-variant-numeric: tabular-nums;
      }
      html[data-theme="dark"] #tomorrow-brand-watermark,
      html.dark #tomorrow-brand-watermark {
        color: rgba(245, 245, 247, 0.38);
      }
      html.tomorrow-shell-fullscreen > body > #tomorrow-brand-watermark {
        position: fixed;
        left: 0;
        right: 0;
        bottom: max(12px, calc(env(safe-area-inset-bottom, 0px) + 8px));
        width: auto;
        margin: 0;
        padding: 0 12px;
        z-index: 40;
      }
      html.tomorrow-still-view #tomorrow-brand-watermark,
      html.tomorrow-shell-mounted > body > #tomorrow-shell-host[data-zen-active="true"] ~ #tomorrow-brand-watermark,
      html.tomorrow-shell-mounted > body > #tomorrow-shell-host[data-keyboard-open="true"] ~ #tomorrow-brand-watermark,
      html.tomorrow-shell-mounted > body > #tomorrow-shell-host[data-sheet-open="true"] ~ #tomorrow-brand-watermark {
        opacity: 0 !important;
      }
      @media (max-width: 767px) {
        html.tomorrow-shell-mounted:not(.tomorrow-shell-fullscreen) > body {
          padding-bottom: max(28px, calc(env(safe-area-inset-bottom, 0px) + 18px)) !important;
        }
        #tomorrow-brand-watermark {
          padding: 40px 14px 12px;
          font-size: 10px;
          letter-spacing: 0.07em;
          gap: 6px;
        }
        html.tomorrow-shell-fullscreen > body > #tomorrow-brand-watermark {
          bottom: max(8px, calc(env(safe-area-inset-bottom, 0px) + 5px));
          padding: 0 10px;
          font-size: 9.5px;
        }
      }
      @media (max-width: 360px) {
        #tomorrow-brand-watermark {
          font-size: 9.2px;
          letter-spacing: 0.04em;
          gap: 5px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function sanitizeTabs(rawData) {
    const list = Array.isArray(rawData)
      ? rawData
      : rawData && Array.isArray(rawData.tabs)
        ? rawData.tabs
        : [];

    const filtered = list.filter((item) => {
      if (!item || typeof item !== 'object') return false;
      if (item.enabled === false) return false;
      const id = String(item.id || '').toLowerCase();
      const route = normalizeRoutePath(item.path || '/', '');
      if (id === 'story' || route === '/story/') return false;
      return Boolean(item.path);
    });

    return filtered.length ? filtered : FALLBACK_TABS;
  }

  function findActiveRoute(tabs, currentRoute) {
    for (const tab of tabs) {
      if (normalizeRoutePath(tab.path, '') === currentRoute) {
        return currentRoute;
      }
    }

    let bestMatch = null;
    for (const tab of tabs) {
      const candidate = normalizeRoutePath(tab.path, '');
      if (candidate !== '/' && currentRoute.startsWith(candidate)) {
        if (!bestMatch || candidate.length > bestMatch.length) {
          bestMatch = candidate;
        }
      }
    }
    return bestMatch;
  }

  function getAutoThemeByHour() {
    const h = new Date().getHours();
    return h >= 18 || h < 6 ? 'dark' : 'light';
  }

  function getCurrentThemeWindowKey() {
    const d = new Date();
    const h = d.getHours();
    const period = h >= 6 && h < 18 ? 'day' : 'night';
    const dayDate = new Date(d);
    if (h < 6) {
      dayDate.setDate(dayDate.getDate() - 1);
    }
    const y = dayDate.getFullYear();
    const m = String(dayDate.getMonth() + 1).padStart(2, '0');
    const day = String(dayDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}_${period}`;
  }

  function isReloadNavigation() {
    try {
      const navEntries =
        window.performance &&
        typeof window.performance.getEntriesByType === 'function'
          ? window.performance.getEntriesByType('navigation')
          : null;
      if (navEntries && navEntries.length) {
        return navEntries[0].type === 'reload';
      }
      if (window.performance && window.performance.navigation) {
        return window.performance.navigation.type === 1;
      }
    } catch (_) {}
    return false;
  }

  function clearStoredManualTheme() {
    try {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } catch (_) {}
    try {
      window.sessionStorage.removeItem(THEME_STORAGE_KEY);
    } catch (_) {}
  }

  function saveManualTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    const payload = JSON.stringify({
      theme: normalized,
      windowKey: getCurrentThemeWindowKey()
    });
    safeStorageSet(THEME_STORAGE_KEY, payload);
  }

  function readActiveManualTheme() {
    const raw = safeStorageGet(THEME_STORAGE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        (parsed.theme === 'dark' || parsed.theme === 'light') &&
        parsed.windowKey === getCurrentThemeWindowKey()
      ) {
        return parsed.theme;
      }
    } catch (_) {}
    clearStoredManualTheme();
    return null;
  }

  function resolveDarkTheme() {
    const docEl = document.documentElement;
    const explicit =
      docEl.getAttribute('data-theme') ||
      (document.body && document.body.getAttribute('data-theme'));
    if (explicit === 'dark') return 'dark';
    if (explicit === 'light') return 'light';
    if (docEl.classList.contains('dark')) return 'dark';

    const manual = readActiveManualTheme();
    if (manual) return manual;

    return getAutoThemeByHour();
  }

  function getTabLabel(tab, lang) {
    const labels = (tab && tab.labels) || {};
    return labels[lang] || labels.en || labels.vi || tab.id || tab.path;
  }

  function getRouteIcon(tab) {
    const key = String((tab && tab.id) || '').toLowerCase();
    return ROUTE_ICONS[key] || ROUTE_ICONS.home;
  }

  function isTypingTarget(target) {
    if (!target || !(target instanceof Element)) return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    return Boolean(target.closest('[contenteditable="true"]'));
  }

  function getViewportMode() {
    const w = window.innerWidth || document.documentElement.clientWidth || 1024;
    if (w < 768) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
  }

  function selectTabletPrimaryTabs(tabs, activeRoute) {
    const maxPrimary = (window.innerWidth || 768) >= 900 ? 5 : 4;
    if (tabs.length <= maxPrimary) return tabs;

    const primary = tabs.slice(0, maxPrimary);
    const activeTab = tabs.find(
      (t) => normalizeRoutePath(t.path, '') === activeRoute
    );
    if (
      activeTab &&
      !primary.some((t) => normalizeRoutePath(t.path, '') === activeRoute)
    ) {
      primary[primary.length - 1] = activeTab;
    }
    return primary;
  }

  const FAVICON_SPECS = {
    '/': {
      accentLight: '#d97706',
      accentDark: '#fbbf24',
      body: '<path class="acc" d="M8.5 21a7.5 7.5 0 0 1 15 0" stroke-width="2.4" stroke-linecap="round"/><line class="ink" x1="4.5" y1="21.5" x2="27.5" y2="21.5" stroke-width="2.3" stroke-linecap="round"/><line class="ink" x1="16" y1="6.5" x2="16" y2="10" stroke-width="2.2" stroke-linecap="round"/><line class="ink" x1="7.8" y1="12.2" x2="10.2" y2="14.2" stroke-width="2" stroke-linecap="round"/><line class="ink" x1="24.2" y1="12.2" x2="21.8" y2="14.2" stroke-width="2" stroke-linecap="round"/>'
    },
    '/sanctuary/': {
      accentLight: '#b45309',
      accentDark: '#fbbf24',
      body: '<path class="acc" d="M16 6.5c2.9 3.9 4.2 7.3 4.2 11a4.2 4.2 0 0 1-8.4 0c0-3.7 1.3-7.1 4.2-11Z" stroke-width="2.1" stroke-linejoin="round"/><path class="ink" d="M11.6 18.8C8.3 18.1 5.9 15.6 5.2 12c3.2.5 5.4 2.1 6.7 4.4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path class="ink" d="M20.4 18.8c3.3-.7 5.7-3.2 6.4-6.8-3.2.5-5.4 2.1-6.7 4.4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path class="ink" d="M8 24h16" stroke-width="2.2" stroke-linecap="round"/>'
    },
    '/countdown/': {
      accentLight: '#c2410c',
      accentDark: '#fb923c',
      body: '<path class="ink" d="M9.5 6.5h13M9.5 25.5h13" stroke-width="2.3" stroke-linecap="round"/><path class="ink" d="M11 6.5v3.2c0 2.5 1.8 4.4 5 6.3 3.2-1.9 5-3.8 5-6.3V6.5M11 25.5v-3.2c0-2.5 1.8-4.4 5-6.3 3.2 1.9 5 3.8 5 6.3v3.2" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><circle class="dot" cx="16" cy="21.5" r="2"/>'
    },
    '/let-it-go/': {
      accentLight: '#0f766e',
      accentDark: '#5eead4',
      body: '<path class="acc" d="M25 6.5C14.5 6.5 7 12.2 7 21.8V25h3.2C19.8 25 25 17.5 25 6.5Z" stroke-width="2.1" stroke-linejoin="round"/><path class="ink" d="M8.2 23.8C12 19.6 16 15.8 20.8 11.4" stroke-width="2" stroke-linecap="round"/>'
    },
    '/clock/': {
      accentLight: '#1d4ed8',
      accentDark: '#60a5fa',
      body: '<circle class="ink" cx="16" cy="16" r="10.8" stroke-width="2.2"/><path class="acc" d="M16 16V9.8M16 16l4.6 2.8" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><circle class="dot" cx="16" cy="16" r="1.9"/>'
    },
    '/moments/': {
      accentLight: '#c2410c',
      accentDark: '#fbbf24',
      body: '<path class="acc" d="M16 5.2l2.6 7.4L26 15.2l-7.4 2.6L16 25.2l-2.6-7.4L6 15.2l7.4-2.6L16 5.2Z" stroke-width="2" stroke-linejoin="round"/><circle class="dot" cx="23.2" cy="23.2" r="2.1"/>'
    },
    '/christmas/': {
      accentLight: '#15803d',
      accentDark: '#4ade80',
      body: '<path class="acc" d="M16 8.2l5.8 7.3h-3.1l4.8 6.3H8.5l4.8-6.3h-3.1L16 8.2Z" stroke-width="2.1" stroke-linejoin="round"/><line class="ink" x1="16" y1="21.8" x2="16" y2="26.2" stroke-width="2.3" stroke-linecap="round"/><circle class="dot" cx="16" cy="5.2" r="1.9"/>'
    },
    '/focusing/': {
      accentLight: '#4f46e5',
      accentDark: '#818cf8',
      body: '<circle class="ink" cx="16" cy="16" r="10.8" stroke-width="2"/><circle class="acc" cx="16" cy="16" r="6.1" stroke-width="2.1"/><circle class="dot" cx="16" cy="16" r="2.2"/>'
    },
    '/contact/': {
      accentLight: '#0284c7',
      accentDark: '#38bdf8',
      body: '<rect class="ink" x="4.8" y="8" width="22.4" height="16" rx="3.4" stroke-width="2.2"/><path class="acc" d="M6.2 10l9.8 7.4L25.8 10" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
    }
  };

  function buildDynamicFaviconHref(routePath) {
    const spec = FAVICON_SPECS[routePath] || FAVICON_SPECS['/'];
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<style>' +
      '.ink{stroke:#1d1d1f;fill:none}' +
      '.acc{stroke:' + spec.accentLight + ';fill:none}' +
      '.dot{fill:' + spec.accentLight + '}' +
      '@media(prefers-color-scheme:dark){' +
      '.ink{stroke:#f5f5f7}' +
      '.acc{stroke:' + spec.accentDark + '}' +
      '.dot{fill:' + spec.accentDark + '}' +
      '}' +
      '</style>' +
      spec.body +
      '</svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  function applyDynamicFavicon(routePath) {
    if (!document.head) return;
    document.head
      .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="alternate icon"]')
      .forEach((el) => el.remove());
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.id = 'tomorrow-dynamic-favicon';
    link.href = buildDynamicFaviconHref(routePath);
    document.head.appendChild(link);
  }

  function ensureViewTransitionStyles() {
    if (document.getElementById(VT_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = VT_STYLE_ID;
    style.textContent = `
      @view-transition {
        navigation: auto;
      }
      #tomorrow-shell-host {
        view-transition-name: tomorrow-shell;
      }
      @keyframes tomorrowVtOut {
        from { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        to { opacity: 0; transform: translate3d(0, -4px, 0) scale(0.994); }
      }
      @keyframes tomorrowVtIn {
        from { opacity: 0; transform: translate3d(0, 6px, 0) scale(0.996); }
        to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
      }
      ::view-transition-old(root) {
        animation: 190ms cubic-bezier(0.22, 1, 0.36, 1) both tomorrowVtOut;
      }
      ::view-transition-new(root) {
        animation: 260ms cubic-bezier(0.22, 1, 0.36, 1) both tomorrowVtIn;
      }
      ::view-transition-group(tomorrow-shell) {
        animation-duration: 240ms;
        animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
      }
      ::view-transition-old(tomorrow-shell),
      ::view-transition-new(tomorrow-shell) {
        animation-duration: 180ms;
        mix-blend-mode: normal;
      }
      @media (prefers-reduced-motion: reduce) {
        ::view-transition-old(root),
        ::view-transition-new(root),
        ::view-transition-group(tomorrow-shell),
        ::view-transition-old(tomorrow-shell),
        ::view-transition-new(tomorrow-shell) {
          animation: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureStandaloneBackdrop(currentRoute) {
    if (window.self !== window.top) return;
    if (currentRoute === '/moments/' || currentRoute === '/christmas/' || currentRoute === '/countdown/') return;
    if (document.getElementById(BACKDROP_STYLE_ID)) return;

    const htmlBg = window.getComputedStyle(document.documentElement).backgroundColor;
    const bodyBg = window.getComputedStyle(document.body).backgroundColor;
    const isTransparent =
      (!htmlBg || htmlBg === 'transparent' || htmlBg === 'rgba(0, 0, 0, 0)') &&
      (!bodyBg || bodyBg === 'transparent' || bodyBg === 'rgba(0, 0, 0, 0)');
    if (!isTransparent) return;

    const isSanctuary = currentRoute === '/sanctuary/';
    const lightBg = isSanctuary
      ? 'radial-gradient(circle at 20% 8%, #fdf8ef 0%, #f6f3ed 55%, #f0e9df 100%)'
      : 'radial-gradient(circle at 18% 10%, #eef3ff 0%, #f7f8fc 54%, #fdf6ee 100%)';
    const darkBg = isSanctuary
      ? 'radial-gradient(circle at 20% 8%, #1c1512 0%, #0b0909 55%, #140e0c 100%)'
      : 'radial-gradient(circle at 18% 10%, #131726 0%, #090a0f 56%, #130e18 100%)';

    const style = document.createElement('style');
    style.id = BACKDROP_STYLE_ID;
    style.textContent = `
      html:root {
        background: ${lightBg} fixed !important;
        min-height: 100%;
      }
      html:root[data-theme="dark"] {
        background: ${darkBg} fixed !important;
      }
    `;
    document.head.appendChild(style);
  }

  function createStyles() {
    return `
      :host {
        position: relative;
        top: auto;
        z-index: 950;
        display: flex;
        justify-content: center;
        align-self: center;
        width: auto;
        max-width: 100%;
        flex-shrink: 0;
        --vv-bottom-gap: 0px;
        margin: 2px auto 18px;
        font-family: 'Plus Jakarta Sans', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        box-sizing: border-box;
        pointer-events: none;
      }

      :host([data-fullscreen="true"]) {
        position: fixed;
        top: auto;
        bottom: 0;
        left: 0;
        right: 0;
        width: 100%;
        height: 0;
        margin: 0;
        overflow: visible;
      }

      :host([data-fullscreen="true"]) .dock-capsule {
        display: none;
      }

      :host([data-zen-active="true"]) {
        display: none !important;
      }

      *, *::before, *::after {
        box-sizing: border-box;
      }

      /* 2px Route Transition Shimmer */
      .route-progress {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 2px;
        z-index: 9999;
        pointer-events: none;
        opacity: 0;
        overflow: hidden;
        transition: opacity 0.12s ease;
      }

      .route-progress.active {
        opacity: 1;
      }

      .route-progress-bar {
        width: 45%;
        height: 100%;
        background: linear-gradient(
          90deg,
          transparent 0%,
          var(--rgb-accent, var(--dyn-accent, #007aff)) 50%,
          transparent 100%
        );
        transform: translateX(-100%);
        animation: shimmerSlide 0.65s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      }

      @keyframes shimmerSlide {
        from { transform: translateX(-100%); }
        to { transform: translateX(320%); }
      }

      :host([data-embedded="true"]) .route-progress-bar,
      :host([data-hidden="true"]) .route-progress-bar {
        animation: none;
      }

      /* Floating Liquid Glass Capsule (Desktop & Tablet: 90% opaque frosted so scrolled text never bleeds through) */
      .dock-capsule {
        pointer-events: auto;
        position: relative;
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        gap: 6px;
        padding: 5px 7px;
        max-width: 100%;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.9);
        backdrop-filter: blur(20px) saturate(170%);
        -webkit-backdrop-filter: blur(20px) saturate(170%);
        border: 1px solid var(--rgb-border, var(--dyn-border, rgba(15, 23, 42, 0.1)));
        box-shadow:
          0 10px 30px rgba(15, 23, 42, 0.08),
          inset 0 1px 1px rgba(255, 255, 255, 0.94);
        transition:
          background 0.35s ease,
          border-color 0.35s ease,
          box-shadow 0.35s ease;
      }

      :host([data-theme="dark"]) .dock-capsule {
        background: rgba(18, 19, 24, 0.9);
        border-color: var(--rgb-border, var(--dyn-border, rgba(255, 255, 255, 0.14)));
        box-shadow:
          0 14px 36px rgba(0, 0, 0, 0.45),
          inset 0 1px 1px rgba(255, 255, 255, 0.09);
      }

      /* Brand Mark */
      .brand-link {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 10px;
        border-radius: 999px;
        text-decoration: none;
        color: var(--title-color, var(--digit-color, var(--text-color, #1d1d1f)));
        font-family: 'Playfair Display', Georgia, serif;
        font-weight: 800;
        font-size: 13px;
        letter-spacing: 0.1em;
        white-space: nowrap;
        flex-shrink: 0;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        transition: background 0.2s ease, transform 0.18s ease;
      }

      :host([data-theme="dark"]) .brand-link {
        color: var(--title-color, var(--digit-color, var(--text-color, #f5f5f7)));
      }

      .brand-link:hover {
        background: rgba(120, 120, 128, 0.1);
      }

      .brand-link:active {
        transform: scale(0.96);
      }

      .brand-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        flex-shrink: 0;
        background: var(--rgb-accent, var(--dyn-accent, #007aff));
        box-shadow: 0 0 8px var(--rgb-accent, var(--dyn-accent, rgba(0, 122, 255, 0.55)));
      }

      .hairline {
        width: 1px;
        height: 16px;
        flex-shrink: 0;
        background: rgba(120, 120, 128, 0.22);
      }

      :host([data-theme="dark"]) .hairline {
        background: rgba(255, 255, 255, 0.14);
      }

      /* Center Segmented Track (Desktop & Tablet) */
      .center-dock {
        display: flex;
        align-items: center;
        min-width: 0;
      }

      .dock-track {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }

      .dock-indicator {
        position: absolute;
        top: 0;
        bottom: 0;
        left: 0;
        width: 0;
        border-radius: 999px;
        background: var(--nav-indicator, rgba(255, 255, 255, 0.96));
        border: 1px solid var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.24)));
        box-shadow: var(--nav-indicator-shadow, 0 3px 10px rgba(15, 23, 42, 0.08), inset 0 1px 1px rgba(255, 255, 255, 0.95));
        pointer-events: none;
        opacity: 0;
        transform: translate3d(0, 0, 0);
        transition:
          transform 0.42s cubic-bezier(0.22, 1.15, 0.36, 1),
          width 0.36s cubic-bezier(0.22, 1.15, 0.36, 1),
          opacity 0.18s ease,
          background 0.3s ease;
        z-index: 1;
      }

      :host([data-theme="dark"]) .dock-indicator {
        background: var(--nav-indicator, rgba(44, 46, 56, 0.96));
        border-color: var(--rgb-border, var(--dyn-border, rgba(255, 255, 255, 0.16)));
        box-shadow: var(--nav-indicator-shadow, 0 4px 14px rgba(0, 0, 0, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.1));
      }

      .dock-indicator.ready {
        opacity: 1;
      }

      .dock-tab {
        position: relative;
        z-index: 2;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 7px 11px;
        border-radius: 999px;
        text-decoration: none;
        white-space: nowrap;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        color: var(--nav-btn-color, var(--desc-color, var(--subtitle-color, #515154)));
        transition: color 0.2s ease, transform 0.16s ease;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
      }

      :host([data-theme="dark"]) .dock-tab {
        color: var(--nav-btn-color, var(--desc-color, var(--subtitle-color, #a1a1aa)));
      }

      .dock-tab:hover {
        color: var(--title-color, var(--digit-color, var(--text-color, #1d1d1f)));
      }

      :host([data-theme="dark"]) .dock-tab:hover {
        color: var(--title-color, var(--digit-color, var(--text-color, #f5f5f7)));
      }

      .dock-tab:active {
        transform: scale(0.96);
      }

      .dock-tab.is-active {
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
        font-weight: 700;
      }

      /* Utility & Mobile Trigger Buttons */
      .util-group {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }

      .pill-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        height: 30px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1px solid rgba(120, 120, 128, 0.14);
        background: rgba(120, 120, 128, 0.08);
        color: var(--title-color, var(--digit-color, var(--text-color, #1d1d1f)));
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        transition:
          background 0.2s ease,
          border-color 0.2s ease,
          color 0.2s ease,
          transform 0.16s ease;
      }

      :host([data-theme="dark"]) .pill-btn {
        background: rgba(255, 255, 255, 0.07);
        border-color: rgba(255, 255, 255, 0.11);
        color: var(--title-color, var(--digit-color, var(--text-color, #f5f5f7)));
      }

      .pill-btn:hover {
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.35)));
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
      }

      .pill-btn:active {
        transform: scale(0.95);
      }

      .pill-btn.icon-only {
        width: 30px;
        padding: 0;
      }

      .pill-btn svg {
        width: 13px;
        height: 13px;
        flex-shrink: 0;
      }

      .pill-btn.is-audio-active {
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.34)));
        background: var(--rgb-accent-soft, var(--dyn-glow, rgba(0, 122, 255, 0.1)));
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
      }

      .pill-btn.is-audio-muted {
        opacity: 0.66;
      }

      .pill-btn .vol-wave-1,
      .pill-btn .vol-wave-2,
      .pill-btn .vol-slash {
        transition: opacity 0.18s ease;
      }
      .pill-btn[data-vol-state="mute"] .vol-wave-1,
      .pill-btn[data-vol-state="mute"] .vol-wave-2 { opacity: 0; }
      .pill-btn[data-vol-state="low"] .vol-wave-2,
      .pill-btn[data-vol-state="low"] .vol-slash { opacity: 0; }
      .pill-btn[data-vol-state="high"] .vol-slash { opacity: 0; }

      .shell-audio-wrap,
      .shell-lang-wrap {
        position: relative;
        display: inline-flex;
        align-items: center;
      }

      .shell-audio-wrap.is-hidden {
        display: none !important;
      }

      .shell-vol-popover,
      .shell-lang-menu {
        position: absolute;
        top: calc(100% + 9px);
        right: 0;
        z-index: 990;
        border-radius: 16px;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(22px) saturate(180%);
        -webkit-backdrop-filter: blur(22px) saturate(180%);
        border: 1px solid rgba(15, 23, 42, 0.12);
        box-shadow: 0 18px 42px rgba(15, 23, 42, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.95);
        color: #1d1d1f;
        opacity: 0;
        visibility: hidden;
        transform: translate3d(0, -6px, 0) scale(0.96);
        transform-origin: top right;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.2s ease;
      }

      :host([data-theme="dark"]) .shell-vol-popover,
      :host([data-theme="dark"]) .shell-lang-menu {
        background: rgba(20, 22, 30, 0.95);
        border-color: rgba(255, 255, 255, 0.14);
        box-shadow: 0 22px 48px rgba(0, 0, 0, 0.56), inset 0 1px 1px rgba(255, 255, 255, 0.1);
        color: #f5f5f7;
      }

      .shell-vol-popover.open,
      .shell-lang-menu.open {
        opacity: 1;
        visibility: visible;
        transform: translate3d(0, 0, 0) scale(1);
        pointer-events: auto;
      }

      .shell-vol-popover {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 9px 12px;
        width: 178px;
      }

      .shell-vol-range {
        -webkit-appearance: none;
        appearance: none;
        flex: 1;
        min-width: 0;
        height: 4px;
        border-radius: 999px;
        outline: none;
        cursor: pointer;
        background: linear-gradient(
          90deg,
          var(--rgb-accent, var(--dyn-accent, #007aff)) 0%,
          var(--rgb-accent, var(--dyn-accent, #007aff)) var(--shell-vol-pct, 75%),
          rgba(128, 128, 128, 0.28) var(--shell-vol-pct, 75%),
          rgba(128, 128, 128, 0.28) 100%
        );
      }
      .shell-vol-range::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 13px;
        height: 13px;
        border-radius: 50%;
        background: #ffffff;
        border: 2px solid var(--rgb-accent, var(--dyn-accent, #007aff));
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28);
        cursor: pointer;
      }
      .shell-vol-range::-moz-range-thumb {
        width: 13px;
        height: 13px;
        border-radius: 50%;
        background: #ffffff;
        border: 2px solid var(--rgb-accent, var(--dyn-accent, #007aff));
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28);
        cursor: pointer;
      }
      .shell-vol-val {
        font-size: 10.5px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        min-width: 30px;
        text-align: right;
        opacity: 0.85;
      }

      .shell-lang-btn {
        gap: 4px;
        padding: 0 9px;
      }
      .shell-lang-btn .lang-caret {
        width: 10px;
        height: 10px;
        opacity: 0.72;
        transition: transform 0.2s ease;
      }
      .shell-lang-btn[aria-expanded="true"] .lang-caret {
        transform: rotate(180deg);
      }

      .shell-lang-menu {
        min-width: 152px;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .shell-lang-head {
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        opacity: 0.56;
        padding: 4px 9px 5px;
      }
      .shell-lang-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 7px 9px;
        border-radius: 10px;
        border: none;
        background: transparent;
        color: inherit;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        text-align: left;
        transition: background 0.16s ease, color 0.16s ease;
      }
      .shell-lang-item:hover {
        background: rgba(120, 120, 128, 0.12);
      }
      .shell-lang-item.active {
        background: var(--rgb-accent-soft, var(--dyn-glow, rgba(0, 122, 255, 0.12)));
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
        font-weight: 700;
      }
      .shell-lang-item .lang-check {
        font-size: 11px;
        opacity: 0;
      }
      .shell-lang-item.active .lang-check {
        opacity: 1;
      }

      .mobile-route-count {
        font-size: 9.5px;
        font-weight: 800;
        line-height: 1;
        padding: 2.5px 5px;
        border-radius: 999px;
        background: rgba(120, 120, 128, 0.16);
        color: inherit;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }

      .mobile-route-btn {
        display: none;
        align-items: center;
        gap: 6px;
        height: 32px;
        padding: 0 11px;
        border-radius: 999px;
        border: 1px solid var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.24)));
        background: var(--rgb-accent-soft, var(--dyn-glow, rgba(0, 122, 255, 0.1)));
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        max-width: 165px;
        transition: transform 0.16s ease, background 0.2s ease;
      }

      .mobile-route-btn:active {
        transform: scale(0.96);
      }

      .mobile-route-icon {
        width: 14px;
        height: 14px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .mobile-route-icon svg {
        width: 14px;
        height: 14px;
      }

      .mobile-route-label {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .mobile-chevron {
        width: 12px;
        height: 12px;
        opacity: 0.78;
        flex-shrink: 0;
        transition: transform 0.22s ease;
      }

      .mobile-route-btn[aria-expanded="true"] .mobile-chevron {
        transform: rotate(180deg);
      }

      .tablet-more-btn {
        display: none;
      }

      /* Corner Floating Hamburger Trigger (shown cleanly in outer gutter on scroll or fullscreen; zero overlap) */
      .corner-float-dock {
        pointer-events: auto;
        position: fixed;
        top: max(14px, env(safe-area-inset-top, 0px));
        left: max(14px, env(safe-area-inset-left, 0px));
        z-index: 960;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.88);
        backdrop-filter: blur(18px) saturate(165%);
        -webkit-backdrop-filter: blur(18px) saturate(165%);
        border: 1px solid var(--rgb-border, var(--dyn-border, rgba(15, 23, 42, 0.12)));
        box-shadow:
          0 10px 28px rgba(15, 23, 42, 0.14),
          inset 0 1px 1px rgba(255, 255, 255, 0.94);
        opacity: 0;
        visibility: hidden;
        transform: translate3d(-10px, -6px, 0) scale(0.94);
        transition:
          opacity 0.22s ease,
          transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
          visibility 0.22s ease;
      }

      :host([data-theme="dark"]) .corner-float-dock {
        background: rgba(18, 20, 26, 0.88);
        border-color: var(--rgb-border, var(--dyn-border, rgba(255, 255, 255, 0.14)));
        box-shadow:
          0 12px 32px rgba(0, 0, 0, 0.48),
          inset 0 1px 1px rgba(255, 255, 255, 0.08);
      }

      :host([data-fullscreen="true"]) .corner-float-dock {
        top: auto;
        bottom: max(28px, calc(env(safe-area-inset-bottom, 0px) + 18px));
        margin-bottom: var(--vv-bottom-gap, 0px);
        left: max(16px, env(safe-area-inset-left, 0px));
        transform: translate3d(0, 10px, 0) scale(0.94);
      }

      :host([data-dock-pos="bottom-right"]:not([data-fullscreen="true"])) .corner-float-dock {
        top: auto;
        left: auto;
        right: max(16px, env(safe-area-inset-right, 0px));
        bottom: max(26px, calc(env(safe-area-inset-bottom, 0px) + 16px));
        margin-bottom: var(--vv-bottom-gap, 0px);
        transform: translate3d(0, 12px, 0) scale(0.94);
      }

      .corner-float-dock.visible {
        opacity: 1;
        visibility: visible;
        transform: translate3d(0, 0, 0) scale(1);
      }

      :host([data-fullscreen="true"]) .corner-float-dock.visible,
      :host([data-dock-pos="bottom-right"]) .corner-float-dock.visible {
        transform: translate3d(0, 0, 0) scale(1);
      }

      .corner-float-dock.retracted {
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
        transform: translate3d(0, 16px, 0) scale(0.92) !important;
      }

      :host([data-keyboard-open="true"]) .corner-float-dock,
      :host([data-sheet-open="true"]) .corner-float-dock {
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      .float-menu-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        height: 36px;
        min-width: 36px;
        padding: 0 11px;
        border-radius: 999px;
        border: none;
        background: transparent;
        color: var(--title-color, var(--digit-color, var(--text-color, #1d1d1f)));
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        transition: background 0.18s ease, transform 0.16s ease;
      }

      :host([data-theme="dark"]) .float-menu-btn {
        color: var(--title-color, var(--digit-color, var(--text-color, #f5f5f7)));
      }

      .float-menu-btn:hover {
        background: rgba(120, 120, 128, 0.1);
      }

      .float-menu-btn:active {
        transform: scale(0.94);
      }

      .float-menu-btn svg {
        width: 16px;
        height: 16px;
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
        flex-shrink: 0;
      }

      .float-menu-route {
        max-width: 96px;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      @media (max-width: 1319px) and (min-width: 768px) {
        :host(:not([data-fullscreen="true"])) .float-menu-btn {
          width: 36px;
          padding: 0;
        }
        :host(:not([data-fullscreen="true"])) .float-menu-route {
          display: none;
        }
      }

      .float-top-btn {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1px solid rgba(120, 120, 128, 0.14);
        background: rgba(120, 120, 128, 0.08);
        color: var(--desc-color, #48484a);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        transition: background 0.18s ease, transform 0.16s ease;
      }

      :host([data-theme="dark"]) .float-top-btn {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
      }

      .float-top-btn:hover {
        background: rgba(120, 120, 128, 0.16);
      }

      .float-top-btn:active {
        transform: scale(0.92);
      }

      .float-top-btn svg {
        width: 14px;
        height: 14px;
      }

      @media (min-width: 1200px) {
        .dock-capsule {
          padding: 5px 8px;
          gap: 7px;
        }

        .dock-tab {
          padding: 7px 13px;
          font-size: 12.5px;
        }
      }

      @media (min-width: 768px) and (max-width: 1023px) {
        .tablet-more-btn {
          display: inline-flex;
        }

        .dock-tab {
          padding: 6px 10px;
          font-size: 12px;
        }
      }

      /* MOBILE: Compact flow header + elevated non-overlapping corner thumb controls */
      @media (max-width: 767px) {
        :host {
          position: relative;
          top: auto;
          max-width: 100%;
          margin: 0 auto 14px;
        }

        .dock-capsule {
          padding: 4px 5px;
          gap: 3px;
          backdrop-filter: blur(14px) saturate(165%);
          -webkit-backdrop-filter: blur(14px) saturate(165%);
        }

        .util-group {
          gap: 3px;
        }

        .brand-link {
          font-size: 10px;
          letter-spacing: 0.04em;
          padding: 4px 5px;
          gap: 4px;
        }

        .center-dock {
          display: none;
        }

        .mobile-route-btn {
          display: inline-flex;
          flex: 0 1 auto;
          min-width: 0;
          max-width: 168px;
          height: 29px;
          padding: 0 7px;
          gap: 4px;
          font-size: 11px;
        }

        .mobile-route-label {
          min-width: 0;
        }

        .pill-btn {
          height: 28px;
          padding: 0 6px;
          font-size: 10.5px;
        }

        .pill-btn.icon-only {
          width: 28px;
        }

        .shell-lang-btn {
          padding: 0 6px;
          gap: 3px;
        }

        .shell-vol-popover {
          width: 162px;
          right: -34px;
          transform-origin: top center;
        }

        .corner-float-dock {
          top: auto;
          left: auto;
          right: max(14px, env(safe-area-inset-right, 0px));
          bottom: max(28px, calc(env(safe-area-inset-bottom, 0px) + 18px));
          margin-bottom: var(--vv-bottom-gap, 0px);
          padding: 4px;
          gap: 4px;
          backdrop-filter: blur(16px) saturate(170%);
          -webkit-backdrop-filter: blur(16px) saturate(170%);
          transform: translate3d(0, 14px, 0) scale(0.94);
        }

        :host([data-fullscreen="true"]) .corner-float-dock {
          left: max(12px, env(safe-area-inset-left, 0px));
          right: auto;
          bottom: max(30px, calc(env(safe-area-inset-bottom, 0px) + 20px));
          margin-bottom: var(--vv-bottom-gap, 0px);
        }

        .float-menu-btn {
          width: 36px;
          height: 36px;
          padding: 0;
        }

        .float-top-btn {
          width: 32px;
          height: 32px;
        }

        :host(:not([data-fullscreen="true"])) .float-menu-route {
          display: none;
        }

        :host([data-fullscreen="true"]) .float-menu-btn {
          width: auto;
          height: 34px;
          padding: 0 11px;
          font-size: 11.5px;
        }
      }

      @media (max-width: 440px) {
        .brand-link {
          font-size: 9.5px;
          letter-spacing: 0.03em;
          padding: 4px 3px;
          gap: 3px;
        }

        .mobile-route-btn {
          height: 28px;
          padding: 0 6.5px;
          gap: 3px;
          font-size: 10.5px;
        }

        .mobile-route-count {
          padding: 2px 4px;
          font-size: 8.5px;
          letter-spacing: -0.02em;
        }

        .pill-btn {
          height: 27px;
          padding: 0 5px;
          font-size: 10px;
        }

        .pill-btn.icon-only {
          width: 27px;
        }

        .shell-lang-btn {
          padding: 0 5px;
          gap: 3px;
        }

        .shell-lang-btn .lang-caret {
          display: none;
        }
      }

      @media (max-width: 345px) {
        .brand-link > span:not(.brand-dot) {
          display: none;
        }
      }

      /* Gutter-Aware Menu Layouts:
         - shiori-wide: 160px single-col bookmark panel in left gutter (0px overlap)
         - shiori-rail: 52px vertical icon rail in medium left gutter (0px overlap + hover label)
         - bottom-dock: compact bottom-center floating card on Tablet / tight split viewports
         Zero outer blur on every viewport. */
      .sheet-backdrop {
        position: fixed;
        inset: 0;
        z-index: 980;
        display: flex;
        align-items: flex-start;
        justify-content: flex-start;
        padding: max(14px, env(safe-area-inset-top, 0px)) 10px max(14px, env(safe-area-inset-bottom, 0px));
        background: transparent;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transition: opacity 0.2s ease, visibility 0.2s ease;
      }

      :host([data-fullscreen="true"]) .sheet-backdrop {
        align-items: flex-end;
        justify-content: flex-start;
      }

      :host([data-menu-layout="bottom-dock"]:not([data-fullscreen="true"])) .sheet-backdrop {
        align-items: flex-end;
        justify-content: center;
        padding: 14px 14px max(16px, env(safe-area-inset-bottom, 0px));
      }

      :host([data-theme="dark"]) .sheet-backdrop {
        background: transparent;
      }

      .sheet-backdrop.open {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
      }

      .sheet-panel {
        width: 172px;
        height: auto;
        max-height: calc(100dvh - 32px);
        overflow-y: auto;
        overflow-x: visible;
        border-radius: 20px;
        padding: 11px 10px;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(18px) saturate(175%);
        -webkit-backdrop-filter: blur(18px) saturate(175%);
        border: 1px solid var(--rgb-border, var(--dyn-border, rgba(15, 23, 42, 0.12)));
        box-shadow:
          0 16px 40px rgba(15, 23, 42, 0.14),
          inset 0 1px 1px rgba(255, 255, 255, 0.95);
        transform: translate3d(-8px, 0, 0) scale(0.97);
        transform-origin: top left;
        transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        scrollbar-width: none;
      }
      .sheet-panel::-webkit-scrollbar { display: none; }

      :host([data-fullscreen="true"]) .sheet-panel {
        width: 176px;
        transform-origin: bottom left;
        transform: translate3d(0, 8px, 0) scale(0.97);
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-panel {
        width: 52px;
        padding: 8px 6px;
        border-radius: 999px;
        overflow: visible;
      }

      :host([data-menu-layout="bottom-dock"]:not([data-fullscreen="true"])) .sheet-panel {
        width: min(560px, calc(100vw - 24px));
        padding: 13px 14px;
        border-radius: 22px;
        transform-origin: bottom center;
        transform: translate3d(0, 14px, 0) scale(0.97);
      }

      :host([data-theme="dark"]) .sheet-panel {
        background: rgba(20, 21, 27, 0.94);
        border-color: var(--rgb-border, var(--dyn-border, rgba(255, 255, 255, 0.14)));
        box-shadow:
          0 18px 46px rgba(0, 0, 0, 0.44),
          inset 0 1px 1px rgba(255, 255, 255, 0.08);
      }

      .sheet-backdrop.open .sheet-panel {
        transform: translate3d(0, 0, 0) scale(1);
      }

      .sheet-grabber {
        display: none;
        width: 36px;
        height: 4px;
        border-radius: 999px;
        background: rgba(120, 120, 128, 0.34);
        margin: 0 auto 12px;
      }

      .sheet-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 8px;
        padding: 0 2px;
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-header {
        flex-direction: column;
        gap: 6px;
        margin-bottom: 6px;
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-title,
      :host([data-menu-layout="shiori-rail"]) .sheet-section-label {
        display: none !important;
      }

      .sheet-title {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 12.5px;
        font-weight: 800;
        letter-spacing: 0.07em;
        color: var(--title-color, var(--digit-color, #1d1d1f));
      }

      :host([data-theme="dark"]) .sheet-title {
        color: var(--title-color, var(--digit-color, #f5f5f7));
      }

      .sheet-header-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }

      :host([data-menu-layout="shiori-wide"]) .sheet-header-actions,
      :host([data-fullscreen="true"]) .sheet-header-actions {
        width: 100%;
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-header-actions {
        flex-direction: column-reverse;
        width: 100%;
        gap: 5px;
      }

      .sheet-lang-pills {
        display: inline-flex;
        align-items: center;
        padding: 2px;
        border-radius: 999px;
        background: rgba(120, 120, 128, 0.1);
        border: 1px solid rgba(120, 120, 128, 0.12);
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-lang-pills {
        flex-direction: column;
        padding: 2px;
      }

      .sheet-lang-opt {
        border: none;
        background: transparent;
        color: var(--muted-color, #86868b);
        font-family: inherit;
        font-size: 10px;
        font-weight: 700;
        padding: 3px 6px;
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.18s ease, color 0.18s ease;
      }

      .sheet-lang-opt.active {
        background: var(--rgb-accent-soft, rgba(0, 122, 255, 0.14));
        color: var(--rgb-accent, #007aff);
      }

      .sheet-close-btn {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        border: 1px solid rgba(120, 120, 128, 0.16);
        background: rgba(120, 120, 128, 0.09);
        color: var(--title-color, #1d1d1f);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.18s ease, transform 0.16s ease;
      }

      :host([data-theme="dark"]) .sheet-close-btn {
        color: #f5f5f7;
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 255, 255, 0.12);
      }

      .sheet-close-btn:hover {
        background: rgba(120, 120, 128, 0.18);
      }

      .sheet-close-btn:active {
        transform: scale(0.92);
      }

      .sheet-anchor-btn {
        display: none;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 1px solid rgba(120, 120, 128, 0.16);
        background: rgba(120, 120, 128, 0.08);
        color: var(--desc-color, #48484a);
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
      }

      :host([data-theme="dark"]) .sheet-anchor-btn {
        color: #cbd5e1;
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 255, 255, 0.12);
      }

      .sheet-anchor-btn:hover {
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.35)));
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
      }

      .sheet-anchor-btn:active {
        transform: scale(0.9);
      }

      .sheet-anchor-btn svg {
        width: 13px;
        height: 13px;
        transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }

      :host([data-sheet-anchor="top"]) .sheet-anchor-btn svg {
        transform: rotate(180deg);
      }

      .sheet-section-label {
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--muted-color, #86868b);
        margin: 4px 2px 5px;
      }

      .sheet-subtabs-wrap {
        display: none;
        flex-wrap: wrap;
        gap: 4px;
        margin-bottom: 8px;
      }

      .sheet-subtabs-wrap.has-items {
        display: flex;
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-subtabs-wrap.has-items {
        display: none;
      }

      .sheet-subtab-btn {
        min-height: 28px;
        padding: 4px 9px;
        border-radius: 999px;
        border: 1px solid rgba(120, 120, 128, 0.16);
        background: rgba(120, 120, 128, 0.07);
        color: var(--desc-color, #48484a);
        font-family: inherit;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease, transform 0.15s ease;
      }

      .sheet-subtab-btn:active {
        transform: scale(0.96);
      }

      :host([data-theme="dark"]) .sheet-subtab-btn {
        background: rgba(255, 255, 255, 0.06);
        border-color: rgba(255, 255, 255, 0.1);
        color: #cbd5e1;
      }

      .sheet-subtab-btn.is-active {
        background: var(--rgb-accent-soft, var(--dyn-glow, rgba(0, 122, 255, 0.14)));
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.35)));
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
        font-weight: 700;
      }

      .sheet-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 4px;
      }

      :host([data-menu-layout="bottom-dock"]:not([data-fullscreen="true"])) .sheet-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 6px;
      }

      .sheet-item {
        position: relative;
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 36px;
        padding: 5px 8px;
        border-radius: 11px;
        text-decoration: none;
        background: rgba(120, 120, 128, 0.05);
        border: 1px solid rgba(15, 23, 42, 0.05);
        color: var(--title-color, var(--digit-color, #1d1d1f));
        transition:
          background 0.18s ease,
          border-color 0.18s ease,
          transform 0.16s ease;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-item {
        justify-content: center;
        width: 38px;
        height: 38px;
        min-height: 38px;
        padding: 0;
        border-radius: 50%;
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-item-label,
      :host([data-menu-layout="shiori-rail"]) .sheet-item-dot {
        display: none;
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-item:hover::after,
      :host([data-menu-layout="shiori-rail"]) .sheet-item:focus-visible::after {
        content: attr(data-label);
        position: absolute;
        left: calc(100% + 10px);
        top: 50%;
        transform: translateY(-50%);
        padding: 5px 10px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.96);
        color: #1d1d1f;
        border: 1px solid rgba(15, 23, 42, 0.12);
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.12);
        font-size: 11.5px;
        font-weight: 700;
        white-space: nowrap;
        pointer-events: none;
        z-index: 20;
      }

      :host([data-theme="dark"][data-menu-layout="shiori-rail"]) .sheet-item:hover::after,
      :host([data-theme="dark"][data-menu-layout="shiori-rail"]) .sheet-item:focus-visible::after {
        background: rgba(24, 25, 32, 0.96);
        color: #f5f5f7;
        border-color: rgba(255, 255, 255, 0.14);
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.48);
      }

      :host([data-theme="dark"]) .sheet-item {
        background: rgba(255, 255, 255, 0.045);
        border-color: rgba(255, 255, 255, 0.07);
        color: var(--title-color, var(--digit-color, #f5f5f7));
      }

      .sheet-item:hover {
        background: rgba(120, 120, 128, 0.12);
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.3)));
      }

      .sheet-item:active {
        transform: scale(0.97);
      }

      .sheet-item.is-active {
        background: var(--rgb-accent-soft, var(--dyn-glow, rgba(0, 122, 255, 0.12)));
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.35)));
      }

      .sheet-icon {
        width: 24px;
        height: 24px;
        border-radius: 7px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        background: rgba(255, 255, 255, 0.72);
        color: var(--desc-color, #48484a);
        border: 1px solid rgba(15, 23, 42, 0.06);
      }

      :host([data-menu-layout="shiori-rail"]) .sheet-icon {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        border: none;
        background: transparent;
      }

      :host([data-theme="dark"]) .sheet-icon {
        background: rgba(255, 255, 255, 0.07);
        color: #cbd5e1;
        border-color: rgba(255, 255, 255, 0.09);
      }

      :host([data-theme="dark"][data-menu-layout="shiori-rail"]) .sheet-icon {
        background: transparent;
      }

      .sheet-item.is-active .sheet-icon {
        background: var(--rgb-accent, var(--dyn-accent, #007aff));
        color: #ffffff;
        border-color: transparent;
      }

      .sheet-icon svg {
        width: 13px;
        height: 13px;
      }

      .sheet-item-label {
        flex: 1;
        min-width: 0;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sheet-item-dot {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        flex-shrink: 0;
        background: var(--rgb-accent, var(--dyn-accent, #007aff));
        box-shadow: 0 0 8px var(--rgb-accent, var(--dyn-accent, rgba(0, 122, 255, 0.7)));
      }

      @media (max-width: 767px) {
        .sheet-anchor-btn {
          display: inline-flex;
        }

        .sheet-backdrop,
        :host([data-fullscreen="true"]) .sheet-backdrop {
          align-items: flex-end;
          justify-content: center;
          padding-top: max(16px, env(safe-area-inset-top, 0px));
          padding-right: 12px;
          padding-left: 12px;
          padding-bottom: max(36px, calc(env(safe-area-inset-bottom, 0px) + 26px));
          background: rgba(15, 23, 42, 0.22);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
        }

        :host([data-sheet-anchor="bottom"]) .sheet-panel,
        :host([data-fullscreen="true"][data-sheet-anchor="bottom"]) .sheet-panel {
          margin-bottom: var(--vv-bottom-gap, 0px);
        }

        :host([data-sheet-anchor="top"]) .sheet-backdrop,
        :host([data-fullscreen="true"][data-sheet-anchor="top"]) .sheet-backdrop {
          align-items: flex-start;
          padding-top: max(64px, calc(env(safe-area-inset-top, 0px) + 56px));
          padding-right: 12px;
          padding-left: 12px;
          padding-bottom: max(24px, env(safe-area-inset-bottom, 0px));
        }

        :host([data-theme="dark"]) .sheet-backdrop,
        :host([data-theme="dark"][data-fullscreen="true"]) .sheet-backdrop {
          background: rgba(0, 0, 0, 0.36);
        }

        .sheet-panel,
        :host([data-fullscreen="true"]) .sheet-panel,
        :host([data-menu-layout]) .sheet-panel {
          width: 100%;
          max-width: 420px;
          max-height: min(74dvh, calc(100dvh - 110px));
          border-radius: 26px;
          padding: 12px 14px 14px;
          background: rgba(255, 255, 255, 0.94);
          backdrop-filter: blur(22px) saturate(185%);
          -webkit-backdrop-filter: blur(22px) saturate(185%);
          border: 1px solid rgba(15, 23, 42, 0.1);
          box-shadow:
            0 20px 48px rgba(15, 23, 42, 0.18),
            0 2px 8px rgba(15, 23, 42, 0.06),
            inset 0 1px 1px rgba(255, 255, 255, 0.96);
          transform-origin: bottom center;
          transform: translate3d(0, 18px, 0) scale(0.96);
          transition: transform 0.28s cubic-bezier(0.22, 1.12, 0.36, 1), opacity 0.2s ease;
        }

        :host([data-sheet-anchor="top"]) .sheet-panel,
        :host([data-fullscreen="true"][data-sheet-anchor="top"]) .sheet-panel {
          transform-origin: top center;
          transform: translate3d(0, -14px, 0) scale(0.96);
        }

        .sheet-backdrop.open .sheet-panel,
        :host([data-menu-layout]) .sheet-backdrop.open .sheet-panel,
        :host([data-fullscreen="true"]) .sheet-backdrop.open .sheet-panel,
        :host([data-sheet-anchor="top"]) .sheet-backdrop.open .sheet-panel,
        :host([data-fullscreen="true"][data-sheet-anchor="top"]) .sheet-backdrop.open .sheet-panel {
          transform: translate3d(0, 0, 0) scale(1);
        }

        :host([data-theme="dark"]) .sheet-panel,
        :host([data-theme="dark"][data-fullscreen="true"]) .sheet-panel {
          background: rgba(20, 22, 30, 0.95);
          border-color: rgba(255, 255, 255, 0.14);
          box-shadow:
            0 24px 56px rgba(0, 0, 0, 0.56),
            0 2px 10px rgba(0, 0, 0, 0.3),
            inset 0 1px 1px rgba(255, 255, 255, 0.1);
        }

        .sheet-header {
          margin-bottom: 10px;
          gap: 8px;
        }

        .sheet-header-actions {
          width: auto !important;
          gap: 5px;
        }

        .sheet-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 8px !important;
        }

        .sheet-grabber {
          display: block;
          margin: 0 auto 10px;
        }

        :host([data-sheet-anchor="top"]) .sheet-grabber {
          display: none;
        }

        .sheet-item {
          min-height: 46px;
          padding: 8px 11px;
          border-radius: 14px;
        }

        .sheet-item-label {
          font-size: 12.5px;
        }
      }

      @media (max-width: 359px) {
        .sheet-grid {
          grid-template-columns: 1fr !important;
        }
      }

      .brand-link:focus-visible,
      .dock-tab:focus-visible,
      .pill-btn:focus-visible,
      .mobile-route-btn:focus-visible,
      .float-menu-btn:focus-visible,
      .float-top-btn:focus-visible,
      .sheet-anchor-btn:focus-visible,
      .sheet-close-btn:focus-visible,
      .sheet-lang-opt:focus-visible,
      .sheet-subtab-btn:focus-visible,
      .sheet-item:focus-visible {
        outline: 2px solid var(--rgb-accent, var(--dyn-accent, #007aff));
        outline-offset: 2px;
      }

      @media (prefers-reduced-motion: reduce) {
        .dock-capsule,
        .brand-link,
        .dock-indicator,
        .dock-tab,
        .pill-btn,
        .mobile-route-btn,
        .mobile-chevron,
        .corner-float-dock,
        .sheet-backdrop,
        .sheet-panel,
        .sheet-item,
        .route-progress {
          transition: none !important;
        }

        .route-progress-bar {
          animation: none !important;
        }
      }
    `;
  }

  function mountShell() {
    if (!document.body || document.getElementById(HOST_ID)) return;

    const basePrefix = detectBasePrefix();
    const currentRoute = normalizeRoutePath(window.location.pathname, basePrefix);
    const pageThemeEl = detectPageOwnedThemeControl();

    document.documentElement.classList.add('tomorrow-shell-mounted');
    ensureHostLayoutStyles();
    ensureHiddenDuplicateLangControls();
    ensureHiddenDuplicateThemeControls();
    ensureHiddenDuplicateAudioControls(currentRoute);

    const hasShellAudio = currentRoute !== '/moments/' && currentRoute !== '/christmas/';
    const isIndependentThemePage = currentRoute === '/moments/';
    let audioState = readStoredAudioState();
    let registeredAudioCtrl = null;
    let isVolOpen = false;
    let isLangMenuOpen = false;
    let isVolDragging = false;
    let volHoverTimer = 0;
    let volAutoCloseTimer = 0;
    let lastNonZeroVol = audioState.volume > 0.02 ? audioState.volume : 0.75;

    let currentLang = syncAllLangStorage(detectInitialLang());
    let currentTabs = FALLBACK_TABS;
    let currentTabsSignature = JSON.stringify(
      currentTabs.map((t) => [t.id, t.path, t.labels])
    );
    let hasPlacedIndicator = false;
    let isSheetOpen = false;
    let previousFocus = null;
    let lastViewportMode = getViewportMode();
    let lastScrollY = window.scrollY || window.pageYOffset || 0;
    let isScrollRetracted = false;
    let preferredSheetAnchor = (() => {
      const saved = safeStorageGet(SHEET_ANCHOR_KEY);
      return saved === 'bottom' || saved === 'top' ? saved : null;
    })();

    const prefetchedUrls = new Set();

    if (window.self !== window.top) {
      document.documentElement.classList.add('is-embedded');
    }

    applyDynamicFavicon(currentRoute);
    ensureViewTransitionStyles();
    ensureStandaloneBackdrop(currentRoute);

    function syncLayoutCompatibility() {
      const docEl = document.documentElement;
      const body = document.body;

      const docStyle = window.getComputedStyle(docEl);
      if (docStyle.overflowX === 'hidden' && docStyle.overflowY !== 'hidden') {
        docEl.style.overflowX = 'clip';
      }

      const bodyStyle = window.getComputedStyle(body);
      if (bodyStyle.overflowX === 'hidden' && bodyStyle.overflowY !== 'hidden') {
        body.style.overflowX = 'clip';
      }

      if (bodyStyle.display === 'flex' && bodyStyle.flexDirection === 'row') {
        body.style.flexDirection = 'column';
        body.style.alignItems = 'center';
        body.style.justifyContent = 'flex-start';
      }

      const isFullscreen = bodyStyle.overflowY === 'hidden';
      if (!isFullscreen && body.style.paddingBottom) {
        body.style.paddingBottom = '';
      }

      return isFullscreen;
    }

    const isFullscreenFixed = syncLayoutCompatibility();
    if (isFullscreenFixed) {
      document.documentElement.classList.add('tomorrow-shell-fullscreen');
    }

    const host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('data-theme', resolveDarkTheme());
    host.setAttribute('data-embedded', window.self !== window.top ? 'true' : 'false');
    host.setAttribute('data-hidden', document.hidden ? 'true' : 'false');
    if (isFullscreenFixed) {
      host.setAttribute('data-fullscreen', 'true');
    }

    const shadow = host.attachShadow({ mode: 'open' });
    const styleEl = document.createElement('style');
    styleEl.textContent = createStyles();

    const progressEl = document.createElement('div');
    progressEl.className = 'route-progress';
    progressEl.setAttribute('aria-hidden', 'true');
    const progressBar = document.createElement('div');
    progressBar.className = 'route-progress-bar';
    progressEl.appendChild(progressBar);

    const capsule = document.createElement('div');
    capsule.className = 'dock-capsule';

    const brandLink = document.createElement('a');
    brandLink.className = 'brand-link';
    brandLink.href = buildTabHref('/', basePrefix);
    brandLink.innerHTML = '<span class="brand-dot" aria-hidden="true"></span><span>TOMORROW</span>';

    const leftDivider = document.createElement('span');
    leftDivider.className = 'hairline';
    leftDivider.setAttribute('aria-hidden', 'true');

    const centerNav = document.createElement('nav');
    centerNav.className = 'center-dock';

    const dockTrack = document.createElement('div');
    dockTrack.className = 'dock-track';

    const dockIndicator = document.createElement('div');
    dockIndicator.className = 'dock-indicator';
    dockIndicator.setAttribute('aria-hidden', 'true');
    dockTrack.appendChild(dockIndicator);
    centerNav.appendChild(dockTrack);

    const mobileRouteBtn = document.createElement('button');
    mobileRouteBtn.type = 'button';
    mobileRouteBtn.className = 'mobile-route-btn';
    mobileRouteBtn.setAttribute('aria-haspopup', 'dialog');
    mobileRouteBtn.setAttribute('aria-expanded', 'false');

    const utilGroup = document.createElement('div');
    utilGroup.className = 'util-group';

    const tabletMoreBtn = document.createElement('button');
    tabletMoreBtn.type = 'button';
    tabletMoreBtn.className = 'pill-btn tablet-more-btn';
    tabletMoreBtn.setAttribute('aria-haspopup', 'dialog');
    tabletMoreBtn.setAttribute('aria-expanded', 'false');
    utilGroup.appendChild(tabletMoreBtn);

    const SPEAKER_SVG =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
      '<path class="vol-wave-1" d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
      '<path class="vol-wave-2" d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>' +
      '<line class="vol-slash" x1="22" y1="9" x2="16" y2="15"></line>' +
      '<line class="vol-slash" x1="16" y1="9" x2="22" y2="15"></line>' +
      '</svg>';

    const audioWrap = document.createElement('div');
    audioWrap.className = hasShellAudio ? 'shell-audio-wrap' : 'shell-audio-wrap is-hidden';

    const audioBtn = document.createElement('button');
    audioBtn.type = 'button';
    audioBtn.className = 'pill-btn icon-only';
    audioBtn.innerHTML = SPEAKER_SVG;
    audioWrap.appendChild(audioBtn);

    const volPopover = document.createElement('div');
    volPopover.className = 'shell-vol-popover';
    volPopover.setAttribute('role', 'group');

    const volRange = document.createElement('input');
    volRange.type = 'range';
    volRange.className = 'shell-vol-range';
    volRange.min = '0';
    volRange.max = '100';
    volRange.step = '1';
    volRange.value = String(Math.round(audioState.volume * 100));

    const volVal = document.createElement('span');
    volVal.className = 'shell-vol-val';
    volVal.textContent = Math.round(audioState.volume * 100) + '%';

    volPopover.appendChild(volRange);
    volPopover.appendChild(volVal);
    audioWrap.appendChild(volPopover);
    utilGroup.appendChild(audioWrap);

    const langWrap = document.createElement('div');
    langWrap.className = 'shell-lang-wrap';

    const langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.className = 'pill-btn shell-lang-btn';
    langBtn.setAttribute('aria-haspopup', 'menu');
    langBtn.setAttribute('aria-expanded', 'false');
    langWrap.appendChild(langBtn);

    const langMenu = document.createElement('div');
    langMenu.className = 'shell-lang-menu';
    langMenu.setAttribute('role', 'menu');

    const langMenuHead = document.createElement('div');
    langMenuHead.className = 'shell-lang-head';
    langMenu.appendChild(langMenuHead);

    SUPPORTED_LANGS.forEach((code) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'shell-lang-item';
      item.setAttribute('role', 'menuitem');
      item.dataset.lang = code;
      const meta = LANG_META[code] || { label: code };
      item.innerHTML = '<span>' + meta.label + '</span><span class="lang-check" aria-hidden="true">✓</span>';
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        playShellTap(700);
        closeLangMenu();
        setGlobalLanguage(code, { notifyPage: true });
      });
      langMenu.appendChild(item);
    });
    langWrap.appendChild(langMenu);
    utilGroup.appendChild(langWrap);

    const themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'pill-btn icon-only';
    utilGroup.appendChild(themeBtn);

    capsule.appendChild(brandLink);
    capsule.appendChild(leftDivider);
    capsule.appendChild(centerNav);
    capsule.appendChild(mobileRouteBtn);
    capsule.appendChild(utilGroup);

    // Non-overlapping Corner Floating Hamburger Trigger
    const cornerFloatDock = document.createElement('div');
    cornerFloatDock.className = 'corner-float-dock';

    const floatMenuBtn = document.createElement('button');
    floatMenuBtn.type = 'button';
    floatMenuBtn.className = 'float-menu-btn';
    floatMenuBtn.setAttribute('aria-haspopup', 'dialog');
    floatMenuBtn.setAttribute('aria-expanded', 'false');

    const floatTopBtn = document.createElement('button');
    floatTopBtn.type = 'button';
    floatTopBtn.className = 'float-top-btn';
    floatTopBtn.setAttribute('aria-label', 'Scroll to top');
    floatTopBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>';

    cornerFloatDock.appendChild(floatMenuBtn);
    if (!isFullscreenFixed) {
      cornerFloatDock.appendChild(floatTopBtn);
    }

    // Unified Popover / Bottom Sheet
    const backdrop = document.createElement('div');
    backdrop.className = 'sheet-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    const sheetPanel = document.createElement('div');
    sheetPanel.className = 'sheet-panel';
    sheetPanel.setAttribute('role', 'dialog');
    sheetPanel.setAttribute('aria-modal', 'true');

    const grabber = document.createElement('div');
    grabber.className = 'sheet-grabber';
    grabber.setAttribute('aria-hidden', 'true');

    const sheetHeader = document.createElement('div');
    sheetHeader.className = 'sheet-header';

    const sheetHeadingWrap = document.createElement('div');
    const sheetTitle = document.createElement('div');
    sheetTitle.className = 'sheet-title';
    sheetTitle.id = 'tomorrow-sheet-title';
    sheetHeadingWrap.appendChild(sheetTitle);

    const sheetHeaderActions = document.createElement('div');
    sheetHeaderActions.className = 'sheet-header-actions';

    const sheetLangPills = document.createElement('div');
    sheetLangPills.className = 'sheet-lang-pills';
    SUPPORTED_LANGS.forEach((code) => {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'sheet-lang-opt';
      opt.dataset.lang = code;
      opt.textContent = code === 'zh-CN' ? '中文' : code.toUpperCase();
      opt.addEventListener('click', () => {
        playShellTap(700);
        setGlobalLanguage(code, { notifyPage: true });
      });
      sheetLangPills.appendChild(opt);
    });
    sheetHeaderActions.appendChild(sheetLangPills);

    const sheetAudioBtn = document.createElement('button');
    sheetAudioBtn.type = 'button';
    sheetAudioBtn.className = 'pill-btn icon-only';
    sheetAudioBtn.style.width = '28px';
    sheetAudioBtn.style.height = '28px';
    sheetAudioBtn.innerHTML = SPEAKER_SVG;
    if (!hasShellAudio) sheetAudioBtn.style.display = 'none';
    sheetHeaderActions.appendChild(sheetAudioBtn);

    const sheetThemeBtn = document.createElement('button');
    sheetThemeBtn.type = 'button';
    sheetThemeBtn.className = 'pill-btn icon-only';
    sheetThemeBtn.style.width = '28px';
    sheetThemeBtn.style.height = '28px';
    sheetHeaderActions.appendChild(sheetThemeBtn);

    const sheetAnchorBtn = document.createElement('button');
    sheetAnchorBtn.type = 'button';
    sheetAnchorBtn.className = 'sheet-anchor-btn';
    sheetAnchorBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline><line x1="6" y1="6" x2="18" y2="6"></line></svg>';
    sheetHeaderActions.appendChild(sheetAnchorBtn);

    const sheetCloseBtn = document.createElement('button');
    sheetCloseBtn.type = 'button';
    sheetCloseBtn.className = 'sheet-close-btn';
    sheetCloseBtn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    sheetHeaderActions.appendChild(sheetCloseBtn);

    sheetPanel.setAttribute('aria-labelledby', sheetTitle.id);
    sheetHeader.appendChild(sheetHeadingWrap);
    sheetHeader.appendChild(sheetHeaderActions);

    const subTabsLabel = document.createElement('div');
    subTabsLabel.className = 'sheet-section-label';
    subTabsLabel.style.display = 'none';

    const subTabsWrap = document.createElement('div');
    subTabsWrap.className = 'sheet-subtabs-wrap';

    const mainTabsLabel = document.createElement('div');
    mainTabsLabel.className = 'sheet-section-label';

    const sheetGrid = document.createElement('div');
    sheetGrid.className = 'sheet-grid';

    sheetPanel.appendChild(grabber);
    sheetPanel.appendChild(sheetHeader);
    sheetPanel.appendChild(subTabsLabel);
    sheetPanel.appendChild(subTabsWrap);
    sheetPanel.appendChild(mainTabsLabel);
    sheetPanel.appendChild(sheetGrid);
    backdrop.appendChild(sheetPanel);

    shadow.appendChild(styleEl);
    shadow.appendChild(progressEl);
    shadow.appendChild(capsule);
    shadow.appendChild(cornerFloatDock);
    shadow.appendChild(backdrop);

    document.body.prepend(host);

    if (!document.getElementById('tomorrow-brand-watermark')) {
      const wm = document.createElement('footer');
      wm.id = 'tomorrow-brand-watermark';
      wm.setAttribute('aria-label', 'Tomorrow® | Est. 2027');
      wm.innerHTML =
        '<span class="tm-wm-brand">Tomorrow<sup>&reg;</sup></span>' +
        '<span class="tm-wm-sep" aria-hidden="true">|</span>' +
        '<span class="tm-wm-est">Est. 2027</span>';
      document.body.appendChild(wm);
    }

    function syncDocumentMetadata() {
      const activeRoute = findActiveRoute(currentTabs, currentRoute);
      const activeTab =
        currentTabs.find((tab) => normalizeRoutePath(tab.path, '') === activeRoute) ||
        currentTabs[0];
      const activeLabel = getTabLabel(activeTab, currentLang);
      const expectedTitle = 'TOMORROW - ' + activeLabel;
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
      if (normalizeLang(document.documentElement.getAttribute('lang')) !== currentLang) {
        document.documentElement.lang = currentLang;
      }
    }

    function setGlobalLanguage(nextLang, options = {}) {
      const normalized = syncAllLangStorage(nextLang);
      const notifyPage = options.notifyPage !== false;
      currentLang = normalized;
      document.documentElement.lang = normalized;

      if (notifyPage) {
        const sanctuaryTarget = normalized === 'zh-CN' ? 'zh' : normalized;
        const sanctuaryBtn = document.querySelector(`.lang-switch .lang-btn[data-lang="${sanctuaryTarget}"]`);
        if (sanctuaryBtn) {
          sanctuaryBtn.click();
        }
        window.dispatchEvent(
          new CustomEvent('tomorrow:lang-change', {
            detail: { lang: normalized }
          })
        );
      }

      render();
      if (isSheetOpen) {
        renderSheetSubTabs();
      }
    }

    function clearVolTimers() {
      window.clearTimeout(volHoverTimer); volHoverTimer = 0;
      window.clearTimeout(volAutoCloseTimer); volAutoCloseTimer = 0;
    }

    function openVolPopover(autoCloseMs = 0) {
      if (!hasShellAudio) return;
      closeLangMenu();
      clearVolTimers();
      isVolOpen = true;
      volPopover.classList.add('open');
      if (autoCloseMs > 0) {
        volAutoCloseTimer = window.setTimeout(() => {
          if (!isVolDragging) closeVolPopover();
        }, autoCloseMs);
      }
    }

    function closeVolPopover() {
      clearVolTimers();
      isVolOpen = false;
      isVolDragging = false;
      volPopover.classList.remove('open');
    }

    function openLangMenu() {
      closeVolPopover();
      isLangMenuOpen = true;
      langMenu.classList.add('open');
      langBtn.setAttribute('aria-expanded', 'true');
    }

    function closeLangMenu() {
      isLangMenuOpen = false;
      langMenu.classList.remove('open');
      langBtn.setAttribute('aria-expanded', 'false');
    }

    function syncAudioUI() {
      const t = UI_STRINGS[currentLang] || UI_STRINGS.vi;
      const effVol = audioState.muted ? 0 : audioState.volume;
      const pct = Math.round(audioState.volume * 100);
      const state = (audioState.muted || audioState.volume <= 0.005)
        ? 'mute'
        : (audioState.volume < 0.55 ? 'low' : 'high');
      const tip = audioState.muted ? t.audioUnmute : t.audioMute;
      [audioBtn, sheetAudioBtn].forEach((el) => {
        if (!el) return;
        el.setAttribute('data-vol-state', state);
        el.classList.toggle('is-audio-muted', state === 'mute');
        el.classList.toggle('is-audio-active', state !== 'mute');
        el.title = tip + ' (' + (audioState.muted ? '0%' : pct + '%') + ')';
        el.setAttribute('aria-label', tip);
      });
      volRange.value = String(pct);
      volRange.style.setProperty('--shell-vol-pct', (effVol > 0 ? pct : 0) + '%');
      volRange.setAttribute('aria-label', t.audioVolLabel);
      volVal.textContent = (audioState.muted ? 0 : pct) + '%';
    }

    function applyGlobalAudio(patch = {}, opts = {}) {
      if (typeof patch.muted === 'boolean') audioState.muted = patch.muted;
      if (typeof patch.volume === 'number' && Number.isFinite(patch.volume)) {
        audioState.volume = Math.max(0, Math.min(1, patch.volume));
        if (audioState.volume > 0.02) lastNonZeroVol = audioState.volume;
        if (audioState.volume <= 0.005) audioState.muted = true;
      }
      if (opts.persist !== false) saveStoredAudioState(audioState);
      syncAudioUI();
      if (registeredAudioCtrl) {
        try {
          if (typeof registeredAudioCtrl.setVolume === 'function') {
            registeredAudioCtrl.setVolume(audioState.volume);
          }
          if (typeof registeredAudioCtrl.setMuted === 'function') {
            registeredAudioCtrl.setMuted(audioState.muted);
          }
        } catch (_) {}
      }
      window.dispatchEvent(
        new CustomEvent('tomorrow:audio-change', {
          detail: { muted: audioState.muted, volume: audioState.volume }
        })
      );
    }

    window.tomorrowShell = {
      getLang: () => currentLang,
      setLang: (lang) => setGlobalLanguage(lang, { notifyPage: true }),
      syncTitle: syncDocumentMetadata,
      setStillView: (active) => {
        document.documentElement.classList.toggle('tomorrow-still-view', Boolean(active));
      },
      audio: {
        isMuted: () => Boolean(audioState.muted),
        getVolume: () => audioState.volume,
        setMuted: (m) => applyGlobalAudio({ muted: Boolean(m) }),
        setVolume: (v) => applyGlobalAudio({ volume: Number(v), muted: Number(v) <= 0.005 }),
        register: (ctrl) => {
          registeredAudioCtrl = ctrl || null;
          if (registeredAudioCtrl) {
            try {
              if (typeof registeredAudioCtrl.setVolume === 'function') {
                registeredAudioCtrl.setVolume(audioState.volume);
              }
              if (typeof registeredAudioCtrl.setMuted === 'function') {
                registeredAudioCtrl.setMuted(audioState.muted);
              }
            } catch (_) {}
          }
          syncAudioUI();
        }
      }
    };

    function applySheetAnchor(anchor) {
      const normalized = anchor === 'bottom' ? 'bottom' : 'top';
      host.setAttribute('data-sheet-anchor', normalized);
      const t = UI_STRINGS[currentLang] || UI_STRINGS.vi;
      const tip = normalized === 'top' ? t.anchorToBottom : t.anchorToTop;
      sheetAnchorBtn.setAttribute('aria-label', tip);
      sheetAnchorBtn.title = tip;
    }

    function syncVisualViewportGap() {
      try {
        if (!window.visualViewport || getViewportMode() !== 'mobile') {
          host.style.setProperty('--vv-bottom-gap', '0px');
          return;
        }
        const vv = window.visualViewport;
        const rawGap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        // Ignore large gaps (virtual keyboard is handled by data-keyboard-open); lift only for bottom browser toolbars.
        const safeGap = rawGap <= 150 ? Math.round(rawGap) : 0;
        host.style.setProperty('--vv-bottom-gap', safeGap + 'px');
      } catch (_) {}
    }

    function isSubmitButtonNearBottomRight() {
      try {
        const vw = window.innerWidth || 0;
        const vh = window.innerHeight || 0;
        if (!vw || !vh) return false;
        const targets = document.querySelectorAll('form button[type="submit"], #submit-btn, .char-counter');
        for (const el of targets) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const overlapsY = r.bottom > vh - 104 && r.top < vh;
          const overlapsX = r.right > vw - 132;
          if (overlapsY && overlapsX) return true;
        }
      } catch (_) {}
      return false;
    }

    function syncMenuGutterLayout() {
      if (isFullscreenFixed) {
        host.setAttribute('data-menu-layout', 'shiori-wide');
        host.removeAttribute('data-dock-pos');
        return;
      }
      const mode = getViewportMode();
      if (mode === 'mobile') {
        host.setAttribute('data-menu-layout', 'mobile-sheet');
        host.setAttribute('data-dock-pos', 'bottom-right');
        return;
      }
      const container = document.querySelector(
        '.wrapper, .landing-wrapper, .glass-wrapper, .glass-card.active-card'
      );
      const leftGutter = container
        ? Math.max(0, Math.floor(container.getBoundingClientRect().left))
        : 0;
      if (leftGutter >= 96) {
        host.setAttribute('data-dock-pos', 'top-left');
      } else {
        host.setAttribute('data-dock-pos', 'bottom-right');
      }
      if (leftGutter >= 184) {
        host.setAttribute('data-menu-layout', 'shiori-wide');
      } else if (mode === 'desktop' && leftGutter >= 68) {
        host.setAttribute('data-menu-layout', 'shiori-rail');
      } else {
        host.setAttribute('data-menu-layout', 'bottom-dock');
      }
    }

    function syncZenAndScrollState() {
      const zenActive =
        document.body.classList.contains('immersive-zen') ||
        document.body.classList.contains('zen-mode');
      host.setAttribute('data-zen-active', zenActive ? 'true' : 'false');

      if (zenActive) {
        cornerFloatDock.classList.remove('visible');
        cornerFloatDock.classList.remove('retracted');
        return;
      }

      if (isFullscreenFixed) {
        cornerFloatDock.classList.add('visible');
        cornerFloatDock.classList.remove('retracted');
        return;
      }

      const y = window.scrollY || window.pageYOffset || 0;
      const mode = getViewportMode();
      const threshold = mode === 'mobile' ? 160 : 84;
      const scrolled = y > threshold;
      const delta = y - lastScrollY;
      lastScrollY = y;

      if (!scrolled) {
        isScrollRetracted = false;
      } else if (mode === 'mobile') {
        if (delta > 8) {
          isScrollRetracted = true;
        } else if (delta < -6) {
          isScrollRetracted = false;
        }
      } else {
        isScrollRetracted = false;
      }

      const blockedByForm =
        mode === 'mobile' && scrolled && isSubmitButtonNearBottomRight();

      cornerFloatDock.classList.toggle('visible', scrolled);
      cornerFloatDock.classList.toggle('retracted', scrolled && (isScrollRetracted || blockedByForm));

      if (isSheetOpen && y <= 24 && mode === 'desktop') {
        closeSheet();
      }
    }

    function prefetchUrl(href) {
      if (!href || window.location.protocol === 'file:') return;
      if (navigator.connection && navigator.connection.saveData) return;
      if (prefetchedUrls.has(href)) return;
      prefetchedUrls.add(href);

      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = href;
      document.head.appendChild(link);
    }

    function navigateWithTransition(href, targetTabEl) {
      if (!href) return;
      const targetRoute = normalizeRoutePath(
        new URL(href, window.location.href).pathname,
        basePrefix
      );
      if (targetRoute === currentRoute) {
        playShellTap(560);
        closeSheet();
        return;
      }
      playShellTap(740);

      if (targetTabEl && dockTrack.contains(targetTabEl)) {
        moveDockIndicator(targetTabEl, { instant: false });
      }

      const reduceMotion =
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const supportsCrossDocVT =
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('view-transition-name', 'tomorrow-shell') &&
        'onpagereveal' in window;

      if (reduceMotion) {
        window.location.assign(href);
        return;
      }

      progressEl.classList.add('active');

      if (supportsCrossDocVT) {
        window.location.assign(href);
        return;
      }

      document.body.style.transition = 'opacity 120ms ease';
      document.body.style.opacity = '0.92';

      window.setTimeout(() => {
        window.location.assign(href);
      }, 120);
    }

    function attachLinkBehavior(anchor) {
      anchor.addEventListener('pointerenter', () => prefetchUrl(anchor.href), {
        passive: true
      });
      anchor.addEventListener('focus', () => prefetchUrl(anchor.href), {
        passive: true
      });
      anchor.addEventListener('click', (e) => {
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey
        ) {
          return;
        }
        e.preventDefault();
        navigateWithTransition(anchor.href, anchor);
      });
    }

    attachLinkBehavior(brandLink);

    function moveDockIndicator(activeEl, opts = {}) {
      if (!activeEl || getViewportMode() === 'mobile') {
        dockIndicator.classList.remove('ready');
        return;
      }
      const x = activeEl.offsetLeft;
      const w = activeEl.offsetWidth;
      if (w <= 0) {
        dockIndicator.classList.remove('ready');
        return;
      }
      const shouldSnap = opts.instant === true || !hasPlacedIndicator;
      if (shouldSnap) {
        dockIndicator.style.transition = 'none';
      }
      dockIndicator.style.width = w + 'px';
      dockIndicator.style.transform = `translate3d(${x}px, 0, 0)`;
      dockIndicator.classList.add('ready');
      if (shouldSnap) {
        void dockIndicator.offsetWidth;
        requestAnimationFrame(() => {
          dockIndicator.style.transition = '';
        });
      }
      hasPlacedIndicator = true;
    }

    function syncThemeIcon() {
      const dark = resolveDarkTheme() === 'dark';
      host.setAttribute('data-theme', dark ? 'dark' : 'light');
      const t = UI_STRINGS[currentLang] || UI_STRINGS.vi;
      const svg = dark
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
      [themeBtn, sheetThemeBtn].forEach((el) => {
        if (!el) return;
        el.setAttribute('aria-label', t.themeToggle);
        el.title = t.themeToggle;
        el.innerHTML = svg;
      });
    }

    let suppressThemeSync = false;
    function setGlobalTheme(nextTheme, opts = {}) {
      const normalized = nextTheme === 'dark' ? 'dark' : 'light';
      if (opts.persist !== false) {
        saveManualTheme(normalized);
      }
      const currentAttr = document.documentElement.getAttribute('data-theme');
      const livePageBtn = detectPageOwnedThemeControl() || pageThemeEl;

      if (livePageBtn && currentAttr !== normalized && !suppressThemeSync) {
        suppressThemeSync = true;
        try {
          livePageBtn.click();
        } finally {
          suppressThemeSync = false;
        }
      }

      if (document.documentElement.getAttribute('data-theme') !== normalized) {
        document.documentElement.setAttribute('data-theme', normalized);
      }

      if (opts.notifyPage !== false) {
        window.dispatchEvent(
          new CustomEvent('tomorrow:theme-change', {
            detail: { theme: normalized }
          })
        );
      }
      syncThemeIcon();
    }

    if (pageThemeEl) {
      pageThemeEl.addEventListener('click', () => {
        if (suppressThemeSync) return;
        window.setTimeout(() => {
          const cur = document.documentElement.getAttribute('data-theme');
          if (!isIndependentThemePage && (cur === 'dark' || cur === 'light')) {
            saveManualTheme(cur);
          }
          syncThemeIcon();
        }, 30);
      });
    }

    function renderSheetSubTabs() {
      const t = UI_STRINGS[currentLang] || UI_STRINGS.vi;
      const localTabs = collectLocalSubTabs();
      subTabsWrap.textContent = '';

      if (!localTabs.length) {
        subTabsLabel.style.display = 'none';
        subTabsWrap.classList.remove('has-items');
        return;
      }

      subTabsLabel.textContent = t.subTabsLabel;
      subTabsLabel.style.display = 'block';
      subTabsWrap.classList.add('has-items');

      localTabs.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = item.active
          ? 'sheet-subtab-btn is-active'
          : 'sheet-subtab-btn';
        btn.textContent = item.label;
        btn.addEventListener('click', () => {
          playShellTap(660);
          item.el.click();
          closeSheet();
        });
        subTabsWrap.appendChild(btn);
      });
    }

    function openSheet(anchorOverride) {
      if (isSheetOpen) return;
      closeVolPopover();
      closeLangMenu();
      syncMenuGutterLayout();
      syncVisualViewportGap();
      if (getViewportMode() === 'mobile') {
        const chosenAnchor =
          preferredSheetAnchor ||
          anchorOverride ||
          (isFullscreenFixed ? 'bottom' : 'top');
        applySheetAnchor(chosenAnchor);
      } else {
        host.removeAttribute('data-sheet-anchor');
      }
      renderSheetSubTabs();
      isSheetOpen = true;
      host.setAttribute('data-sheet-open', 'true');
      previousFocus = document.activeElement;
      backdrop.classList.add('open');
      backdrop.setAttribute('aria-hidden', 'false');
      mobileRouteBtn.setAttribute('aria-expanded', 'true');
      tabletMoreBtn.setAttribute('aria-expanded', 'true');
      floatMenuBtn.setAttribute('aria-expanded', 'true');
      const focusTarget =
        sheetGrid.querySelector('.sheet-item.is-active') ||
        sheetGrid.querySelector('.sheet-item') ||
        sheetCloseBtn;
      requestAnimationFrame(() => focusTarget && focusTarget.focus());
    }

    function closeSheet() {
      if (!isSheetOpen) return;
      isSheetOpen = false;
      host.removeAttribute('data-sheet-open');
      sheetPanel.style.transform = '';
      sheetPanel.style.transition = '';
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
      mobileRouteBtn.setAttribute('aria-expanded', 'false');
      tabletMoreBtn.setAttribute('aria-expanded', 'false');
      floatMenuBtn.setAttribute('aria-expanded', 'false');
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    }

    function render() {
      const t = UI_STRINGS[currentLang] || UI_STRINGS.vi;
      const mode = getViewportMode();
      const activeRoute = findActiveRoute(currentTabs, currentRoute);
      const activeTab =
        currentTabs.find((tab) => normalizeRoutePath(tab.path, '') === activeRoute) ||
        currentTabs[0];

      centerNav.setAttribute('aria-label', t.navAria);
      brandLink.setAttribute('aria-label', t.brandAria);

      const activeLabel = getTabLabel(activeTab, currentLang);
      const activeIdx = Math.max(0, currentTabs.indexOf(activeTab));

      mobileRouteBtn.setAttribute('aria-label', t.openMenuAria);
      mobileRouteBtn.innerHTML =
        '<span class="mobile-route-icon" aria-hidden="true">' +
        getRouteIcon(activeTab) +
        '</span><span class="mobile-route-label">' +
        activeLabel +
        '</span><span class="mobile-route-count" aria-hidden="true">' +
        (activeIdx + 1) +
        '/' +
        currentTabs.length +
        '</span><svg class="mobile-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

      floatMenuBtn.setAttribute('aria-label', t.openMenuAria);
      floatMenuBtn.title = t.openMenuAria + ' (' + activeLabel + ')';
      floatMenuBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="4" y1="6.5" x2="20" y2="6.5"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17.5" x2="20" y2="17.5"></line></svg><span class="float-menu-route">' +
        activeLabel +
        '</span>';

      if (floatTopBtn) {
        floatTopBtn.setAttribute('aria-label', t.scrollTop);
        floatTopBtn.title = t.scrollTop;
      }

      if (mode === 'mobile') {
        const curAnchor =
          host.getAttribute('data-sheet-anchor') ||
          preferredSheetAnchor ||
          (isFullscreenFixed ? 'bottom' : 'top');
        applySheetAnchor(curAnchor);
      }

      syncDocumentMetadata();

      const dockTabs =
        mode === 'tablet'
          ? selectTabletPrimaryTabs(currentTabs, activeRoute)
          : currentTabs;

      dockTrack.querySelectorAll('.dock-tab').forEach((el) => el.remove());

      let activeDockEl = null;
      for (const tab of dockTabs) {
        const tabRoute = normalizeRoutePath(tab.path, '');
        const isActive = activeRoute !== null && tabRoute === activeRoute;

        const link = document.createElement('a');
        link.className = isActive ? 'dock-tab is-active' : 'dock-tab';
        link.href = buildTabHref(tab.path, basePrefix);
        link.textContent = getTabLabel(tab, currentLang);
        if (isActive) {
          link.setAttribute('aria-current', 'page');
          activeDockEl = link;
        }
        attachLinkBehavior(link);
        dockTrack.appendChild(link);
      }

      tabletMoreBtn.innerHTML =
        '<span>' +
        t.moreBtn +
        '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

      if (langBtn) {
        const meta = LANG_META[currentLang] || { code: t.langBadge };
        langBtn.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<circle cx="12" cy="12" r="9.5"></circle>' +
          '<path d="M2.5 12h19"></path>' +
          '<path d="M12 2.5a14.5 14.5 0 0 1 0 19a14.5 14.5 0 0 1 0-19"></path>' +
          '</svg>' +
          '<span>' + meta.code + '</span>' +
          '<svg class="lang-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
        langBtn.title = t.langTitle;
        langBtn.setAttribute('aria-label', t.langTitle);
      }

      if (langMenuHead) {
        langMenuHead.textContent = t.langMenuLabel;
      }

      if (langMenu) {
        langMenu.querySelectorAll('.shell-lang-item').forEach((item) => {
          item.classList.toggle('active', item.dataset.lang === currentLang);
        });
      }

      if (sheetLangPills) {
        sheetLangPills.querySelectorAll('.sheet-lang-opt').forEach((opt) => {
          opt.classList.toggle('active', opt.dataset.lang === currentLang);
        });
      }

      sheetTitle.textContent = t.sheetTitle;
      mainTabsLabel.textContent = t.mainTabsLabel;
      sheetCloseBtn.setAttribute('aria-label', t.closeLabel);

      renderSheetSubTabs();

      sheetGrid.textContent = '';
      currentTabs.forEach((tab, idx) => {
        const tabRoute = normalizeRoutePath(tab.path, '');
        const isActive = activeRoute !== null && tabRoute === activeRoute;

        const item = document.createElement('a');
        item.className = isActive ? 'sheet-item is-active' : 'sheet-item';
        item.href = buildTabHref(tab.path, basePrefix);
        item.dataset.index = String(idx);
        if (isActive) {
          item.setAttribute('aria-current', 'page');
        }

        const iconBox = document.createElement('span');
        iconBox.className = 'sheet-icon';
        iconBox.setAttribute('aria-hidden', 'true');
        iconBox.innerHTML = getRouteIcon(tab);

        const lbl = document.createElement('span');
        lbl.className = 'sheet-item-label';
        const itemTitle = getTabLabel(tab, currentLang);
        lbl.textContent = itemTitle;
        item.setAttribute('data-label', itemTitle);
        item.title = itemTitle;

        item.appendChild(iconBox);
        item.appendChild(lbl);
        if (isActive) {
          const activeDot = document.createElement('span');
          activeDot.className = 'sheet-item-dot';
          activeDot.setAttribute('aria-hidden', 'true');
          item.appendChild(activeDot);
        }

        attachLinkBehavior(item);
        sheetGrid.appendChild(item);
      });

      syncAudioUI();
      syncThemeIcon();
      syncZenAndScrollState();

      requestAnimationFrame(() => {
        syncLayoutCompatibility();
        syncMenuGutterLayout();
        moveDockIndicator(activeDockEl, { instant: true });
      });
    }

    // Global audio toggle + volume popover interactions
    let audioPressTimer = 0;
    let audioLongPressed = false;
    audioWrap.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !hasShellAudio) return;
      clearVolTimers();
      openVolPopover(0);
    });
    audioWrap.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || isVolDragging) return;
      window.clearTimeout(volHoverTimer);
      volHoverTimer = window.setTimeout(closeVolPopover, 320);
    });
    audioBtn.addEventListener('pointerdown', (e) => {
      audioLongPressed = false;
      if (e.pointerType !== 'mouse' && hasShellAudio) {
        window.clearTimeout(audioPressTimer);
        audioPressTimer = window.setTimeout(() => {
          audioLongPressed = true;
          openVolPopover(4200);
        }, 320);
      }
    });
    ['pointerup', 'pointercancel'].forEach((ev) => {
      audioBtn.addEventListener(ev, () => window.clearTimeout(audioPressTimer));
    });
    const handleAudioToggle = (e) => {
      e.stopPropagation();
      if (audioLongPressed) { audioLongPressed = false; return; }
      if (audioState.muted || audioState.volume <= 0.005) {
        applyGlobalAudio({ muted: false, volume: audioState.volume > 0.02 ? audioState.volume : lastNonZeroVol });
        playShellTap(720);
      } else {
        applyGlobalAudio({ muted: true });
      }
      if (getViewportMode() === 'mobile' && !isVolOpen && e.currentTarget === audioBtn) {
        openVolPopover(3400);
      }
    };
    audioBtn.addEventListener('click', handleAudioToggle);
    sheetAudioBtn.addEventListener('click', handleAudioToggle);
    volPopover.addEventListener('click', (e) => e.stopPropagation());
    volRange.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      isVolDragging = true;
      clearVolTimers();
    });
    volRange.addEventListener('input', (e) => {
      const nextVol = Number(e.target.value) / 100;
      applyGlobalAudio({ volume: nextVol, muted: nextVol <= 0.005 });
    });
    const endVolDrag = () => {
      if (!isVolDragging) return;
      isVolDragging = false;
      if (isVolOpen) {
        volAutoCloseTimer = window.setTimeout(() => { if (!isVolDragging) closeVolPopover(); }, 1500);
      }
    };
    volRange.addEventListener('pointerup', endVolDrag);
    volRange.addEventListener('pointercancel', endVolDrag);
    volRange.addEventListener('change', endVolDrag);
    window.addEventListener('pointerup', endVolDrag, { passive: true });

    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      playShellTap(700);
      if (isLangMenuOpen) closeLangMenu();
      else openLangMenu();
    });
    langMenu.addEventListener('click', (e) => e.stopPropagation());

    document.addEventListener('click', (e) => {
      const path = (typeof e.composedPath === 'function') ? e.composedPath() : [];
      if (isLangMenuOpen && !path.includes(langWrap)) closeLangMenu();
      if (isVolOpen && !path.includes(audioWrap)) closeVolPopover();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (isLangMenuOpen) closeLangMenu();
        if (isVolOpen) closeVolPopover();
      }
    });

    window.addEventListener('storage', (e) => {
      if (e.key === AUDIO_STORAGE_KEY) {
        audioState = readStoredAudioState();
        applyGlobalAudio(audioState, { persist: false });
      }
    });

    [themeBtn, sheetThemeBtn].forEach((btnEl) => {
      if (!btnEl) return;
      btnEl.addEventListener('click', () => {
        playShellTap(600);
        const next = resolveDarkTheme() === 'dark' ? 'light' : 'dark';
        setGlobalTheme(next, { notifyPage: true, persist: !isIndependentThemePage });
      });
    });

    // F5 / Reload resets silently back to auto-by-hour; tab switches keep manual override within the same 06:00/18:00 window
    if (isReloadNavigation()) {
      clearStoredManualTheme();
    }
    if (!isIndependentThemePage) {
      const bootTargetTheme = readActiveManualTheme() || getAutoThemeByHour();
      if (document.documentElement.getAttribute('data-theme') !== bootTargetTheme) {
        setGlobalTheme(bootTargetTheme, { notifyPage: true, persist: false });
      }
    }

    // Silently revert to auto-by-hour when crossing 06:00 or 18:00
    let lastWindowKey = getCurrentThemeWindowKey();
    window.setInterval(() => {
      const nowKey = getCurrentThemeWindowKey();
      if (nowKey !== lastWindowKey) {
        lastWindowKey = nowKey;
        clearStoredManualTheme();
        if (!isIndependentThemePage) {
          const autoNext = getAutoThemeByHour();
          if (document.documentElement.getAttribute('data-theme') !== autoNext) {
            setGlobalTheme(autoNext, { notifyPage: true, persist: false });
          }
        }
      }
    }, 60000);

    mobileRouteBtn.addEventListener('click', () => {
      playShellTap(isSheetOpen ? 520 : 660);
      if (isSheetOpen) closeSheet();
      else openSheet('top');
    });

    tabletMoreBtn.addEventListener('click', () => {
      playShellTap(isSheetOpen ? 520 : 660);
      if (isSheetOpen) closeSheet();
      else openSheet('top');
    });

    floatMenuBtn.addEventListener('click', () => {
      playShellTap(isSheetOpen ? 520 : 660);
      if (isSheetOpen) closeSheet();
      else openSheet('bottom');
    });

    sheetAnchorBtn.addEventListener('click', () => {
      playShellTap(700);
      const cur = host.getAttribute('data-sheet-anchor') === 'bottom' ? 'bottom' : 'top';
      const next = cur === 'top' ? 'bottom' : 'top';
      preferredSheetAnchor = next;
      safeStorageSet(SHEET_ANCHOR_KEY, next);
      applySheetAnchor(next);
    });

    // Mobile swipe-to-dismiss on the floating sheet header/grabber
    let sheetDragStartY = 0;
    let sheetDragDeltaY = 0;
    let isDraggingSheet = false;

    const beginSheetDrag = (e) => {
      if (getViewportMode() !== 'mobile' || !isSheetOpen) return;
      if (e.target && e.target.closest('button, a')) return;
      if (!e.touches || !e.touches.length) return;
      sheetDragStartY = e.touches[0].clientY;
      sheetDragDeltaY = 0;
      isDraggingSheet = true;
      sheetPanel.style.transition = 'none';
    };

    const moveSheetDrag = (e) => {
      if (!isDraggingSheet || !e.touches || !e.touches.length) return;
      const dy = e.touches[0].clientY - sheetDragStartY;
      const anchor = host.getAttribute('data-sheet-anchor') === 'top' ? 'top' : 'bottom';
      const validDy = anchor === 'top' ? Math.min(0, dy) : Math.max(0, dy);
      sheetDragDeltaY = validDy;
      sheetPanel.style.transform = `translate3d(0, ${validDy}px, 0) scale(1)`;
    };

    const endSheetDrag = () => {
      if (!isDraggingSheet) return;
      isDraggingSheet = false;
      sheetPanel.style.transition = '';
      if (Math.abs(sheetDragDeltaY) > 54) {
        closeSheet();
      } else {
        sheetPanel.style.transform = '';
      }
      sheetDragDeltaY = 0;
    };

    [grabber, sheetHeader].forEach((el) => {
      el.addEventListener('touchstart', beginSheetDrag, { passive: true });
      el.addEventListener('touchmove', moveSheetDrag, { passive: true });
      el.addEventListener('touchend', endSheetDrag, { passive: true });
      el.addEventListener('touchcancel', endSheetDrag, { passive: true });
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncVisualViewportGap, { passive: true });
      window.visualViewport.addEventListener('scroll', syncVisualViewportGap, { passive: true });
    }

    floatTopBtn.addEventListener('click', () => {
      playShellTap(680);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    sheetCloseBtn.addEventListener('click', () => {
      playShellTap(520);
      closeSheet();
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeSheet();
    });

    dockTrack.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const tabs = Array.from(dockTrack.querySelectorAll('.dock-tab'));
      if (!tabs.length) return;
      const idx = tabs.indexOf(shadow.activeElement);
      if (idx === -1) return;
      e.preventDefault();
      const next =
        e.key === 'ArrowRight'
          ? (idx + 1) % tabs.length
          : (idx - 1 + tabs.length) % tabs.length;
      tabs[next].focus();
    });

    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape' && isSheetOpen) {
        e.preventDefault();
        closeSheet();
        return;
      }

      if (!isSheetOpen) return;

      if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowUp'
      ) {
        const items = Array.from(sheetGrid.querySelectorAll('.sheet-item'));
        if (!items.length) return;
        e.preventDefault();
        const activeEl = shadow.activeElement;
        let idx = items.indexOf(activeEl);
        if (idx === -1) idx = 0;
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
          idx = (idx + 1) % items.length;
        else idx = (idx - 1 + items.length) % items.length;
        items[idx].focus();
        return;
      }

      if (!e.metaKey && !e.ctrlKey && !e.altKey && !isTypingTarget(e.target)) {
        const num = Number(e.key);
        if (num >= 1 && num <= 8 && currentTabs[num - 1]) {
          e.preventDefault();
          const targetHref = buildTabHref(currentTabs[num - 1].path, basePrefix);
          navigateWithTransition(targetHref, null);
        }
      }
    });

    // Hide mobile bottom thumb dock while typing so it never collides with virtual keyboard
    document.addEventListener('focusin', (e) => {
      if (isTypingTarget(e.target)) {
        host.setAttribute('data-keyboard-open', 'true');
      }
    });
    document.addEventListener('focusout', () => {
      window.setTimeout(() => {
        if (!isTypingTarget(document.activeElement)) {
          host.removeAttribute('data-keyboard-open');
        }
      }, 120);
    });

    // Observe theme, lang, and Zen/immersive body state
    const docObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === 'data-theme' || m.attributeName === 'class') {
          syncThemeIcon();
        } else if (m.attributeName === 'lang') {
          const docLang = normalizeLang(document.documentElement.getAttribute('lang'));
          if (docLang && docLang !== currentLang) {
            currentLang = syncAllLangStorage(docLang);
            render();
          } else {
            syncDocumentMetadata();
          }
        }
      }
    });

    const titleEl = document.querySelector('title');
    if (titleEl) {
      const titleObserver = new MutationObserver(() => {
        syncDocumentMetadata();
      });
      titleObserver.observe(titleEl, { childList: true });
    }

    docObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class', 'lang']
    });

    const bodyObserver = new MutationObserver(() => {
      syncZenAndScrollState();
    });
    bodyObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['class']
    });

    if (window.matchMedia) {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const onMediaChange = () => syncThemeIcon();
      if (media.addEventListener) media.addEventListener('change', onMediaChange);
      else if (media.addListener) media.addListener(onMediaChange);
    }

    document.addEventListener('visibilitychange', () => {
      host.setAttribute('data-hidden', document.hidden ? 'true' : 'false');
    });

    window.addEventListener('scroll', syncZenAndScrollState, { passive: true });

    window.addEventListener('pageshow', () => {
      progressEl.classList.remove('active');
      document.body.style.opacity = '';
      document.body.style.transition = '';
    });

    let resizeTimer = 0;
    window.addEventListener(
      'resize',
      () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          const nextMode = getViewportMode();
          if (nextMode !== lastViewportMode) {
            lastViewportMode = nextMode;
            render();
          } else {
            syncLayoutCompatibility();
            syncMenuGutterLayout();
            syncZenAndScrollState();
            const activeEl = dockTrack.querySelector('.dock-tab.is-active');
            moveDockIndicator(activeEl, { instant: true });
          }
        }, 60);
      },
      { passive: true }
    );

    if (typeof ResizeObserver !== 'undefined') {
      const dockObserver = new ResizeObserver(() => {
        const activeEl = dockTrack.querySelector('.dock-tab.is-active');
        moveDockIndicator(activeEl, { instant: true });
      });
      dockObserver.observe(dockTrack);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        const activeEl = dockTrack.querySelector('.dock-tab.is-active');
        moveDockIndicator(activeEl, { instant: true });
      });
    }

    render();
    if (normalizeLang(document.documentElement.getAttribute('lang')) !== currentLang) {
      setGlobalLanguage(currentLang, { notifyPage: true });
    }

    if (window.location.protocol !== 'file:') {
      const manifestUrl =
        (basePrefix ? basePrefix.replace(/\/+$/, '') : '') + '/data/tabs.json';
      fetch(manifestUrl, { cache: 'no-cache' })
        .then((res) => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then((json) => {
          const nextTabs = sanitizeTabs(json);
          const nextSignature = JSON.stringify(
            nextTabs.map((t) => [t.id, t.path, t.labels])
          );
          currentTabs = nextTabs;
          if (nextSignature !== currentTabsSignature) {
            currentTabsSignature = nextSignature;
            render();
          }
          if (getViewportMode() !== 'mobile') {
            const activeIdx = currentTabs.findIndex(
              (t) => normalizeRoutePath(t.path, '') === currentRoute
            );
            const schedulePrefetch = () => {
              if (activeIdx > 0) {
                prefetchUrl(buildTabHref(currentTabs[activeIdx - 1].path, basePrefix));
              }
              if (activeIdx >= 0 && activeIdx < currentTabs.length - 1) {
                prefetchUrl(buildTabHref(currentTabs[activeIdx + 1].path, basePrefix));
              }
            };
            if (typeof window.requestIdleCallback === 'function') {
              window.requestIdleCallback(schedulePrefetch, { timeout: 1500 });
            } else {
              window.setTimeout(schedulePrefetch, 800);
            }
          }
        })
        .catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountShell, { once: true });
  } else {
    mountShell();
  }
})();
