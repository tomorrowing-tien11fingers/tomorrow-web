(() => {
  'use strict';

  const HOST_ID = 'tomorrow-shell-host';
  const LANG_STORAGE_KEY = 'tomorrow_shell_lang_v1';
  const THEME_STORAGE_KEY = 'tomorrow_shell_theme_v1';
  const FALLBACK_BASE_PREFIX = '/tomorrow-web';
  const SUPPORTED_LANGS = ['vi', 'en', 'zh-CN'];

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
      id: 'christmas',
      path: '/christmas/',
      enabled: true,
      labels: { vi: 'Giáng sinh', en: 'Christmas', 'zh-CN': '圣诞' }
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

  const UI_STRINGS = {
    vi: {
      navAria: 'Điều hướng hệ sinh thái TOMORROW',
      brandAria: 'TOMORROW Trang chủ',
      allTabsBtn: '8 Trang',
      moreBtn: 'Thêm',
      sheetTitle: 'Hệ sinh thái TOMORROW',
      sheetSub: 'Nhấn 1–8 để chuyển nhanh hoặc Esc để đóng',
      closeLabel: 'Đóng bảng điều hướng',
      themeToggle: 'Chuyển giao diện sáng / tối',
      langBadge: 'VI',
      langTitle: 'Ngôn ngữ: Tiếng Việt (nhấn để đổi)',
      activeTag: 'Hiện tại'
    },
    en: {
      navAria: 'TOMORROW Ecosystem Navigation',
      brandAria: 'TOMORROW Home',
      allTabsBtn: '8 Tabs',
      moreBtn: 'More',
      sheetTitle: 'TOMORROW Ecosystem',
      sheetSub: 'Press 1–8 to jump or Esc to close',
      closeLabel: 'Close navigation switcher',
      themeToggle: 'Toggle light / dark theme',
      langBadge: 'EN',
      langTitle: 'Language: English (click to switch)',
      activeTag: 'Current'
    },
    'zh-CN': {
      navAria: 'TOMORROW 生态导航',
      brandAria: 'TOMORROW 首页',
      allTabsBtn: '全部8页',
      moreBtn: '更多',
      sheetTitle: 'TOMORROW 生态导航',
      sheetSub: '按 1–8 快速跳转，按 Esc 关闭',
      closeLabel: '关闭导航面板',
      themeToggle: '切换浅色 / 深色主题',
      langBadge: '中文',
      langTitle: '语言：简体中文（点击切换）',
      activeTag: '当前'
    }
  };

  const capturedScript =
    document.currentScript ||
    document.querySelector('script[src*="tomorrow-shell.js"]');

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

  function detectInitialLang(pageOwnsLang) {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = normalizeLang(params.get('lang'));
      if (fromQuery) return fromQuery;
    } catch (_) {}

    if (pageOwnsLang) {
      const fromDoc = normalizeLang(document.documentElement.getAttribute('lang'));
      if (fromDoc) return fromDoc;
    }

    const fromStorage = normalizeLang(safeStorageGet(LANG_STORAGE_KEY));
    if (fromStorage) return fromStorage;

    const fromDoc = normalizeLang(document.documentElement.getAttribute('lang'));
    if (fromDoc) return fromDoc;

    const fromNav = normalizeLang(
      (navigator.languages && navigator.languages[0]) || navigator.language
    );
    return fromNav || 'vi';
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

  function resolveDarkTheme() {
    const docEl = document.documentElement;
    const explicit =
      docEl.getAttribute('data-theme') ||
      (document.body && document.body.getAttribute('data-theme'));
    if (explicit === 'dark') return 'dark';
    if (explicit === 'light') return 'light';
    if (docEl.classList.contains('dark')) return 'dark';

    const saved = safeStorageGet(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;

    return window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function getTabLabel(tab, lang) {
    const labels = (tab && tab.labels) || {};
    return labels[lang] || labels.en || labels.vi || tab.id || tab.path;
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

  function createStyles() {
    return `
      :host {
        position: sticky;
        top: 0;
        z-index: 950;
        display: block;
        align-self: stretch;
        width: auto;
        max-width: 100%;
        padding-top: env(safe-area-inset-top, 0px);
        font-family: 'Plus Jakarta Sans', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        box-sizing: border-box;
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

      /* Sticky Top Ecosystem Bar */
      .topbar-shell {
        width: 100%;
        padding: 8px 14px;
        background: rgba(255, 255, 255, 0.72);
        backdrop-filter: blur(18px) saturate(175%);
        -webkit-backdrop-filter: blur(18px) saturate(175%);
        border-bottom: 1px solid rgba(15, 23, 42, 0.08);
        box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
        transition: background 0.3s ease, border-color 0.3s ease;
      }

      :host([data-theme="dark"]) .topbar-shell {
        background: rgba(16, 17, 22, 0.78);
        border-bottom-color: rgba(255, 255, 255, 0.09);
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.28);
      }

      .topbar-inner {
        width: 100%;
        max-width: 1180px;
        margin: 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        min-height: 38px;
      }

      /* LEFT: Brand + Current Route Pill */
      .left-cluster {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex: 0 1 auto;
      }

      .brand-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        text-decoration: none;
        color: var(--title-color, var(--digit-color, var(--text-color, #1d1d1f)));
        font-weight: 800;
        font-size: 12.5px;
        letter-spacing: 0.14em;
        white-space: nowrap;
        padding: 5px 8px;
        border-radius: 999px;
        transition: background 0.2s ease, transform 0.18s ease;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }

      :host([data-theme="dark"]) .brand-link {
        color: var(--title-color, var(--digit-color, var(--text-color, #f5f5f7)));
      }

      .brand-link:hover {
        background: rgba(120, 120, 128, 0.1);
      }

      .brand-link:active {
        transform: scale(0.97);
      }

      .brand-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        flex-shrink: 0;
        background: var(--rgb-accent, var(--dyn-accent, #007aff));
        box-shadow: 0 0 8px var(--rgb-accent-soft, rgba(0, 122, 255, 0.45));
      }

      .current-route-pill {
        display: inline-flex;
        align-items: center;
        padding: 4px 9px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 120px;
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
        background: var(--rgb-accent-soft, var(--dyn-glow, rgba(0, 122, 255, 0.1)));
        border: 1px solid var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.22)));
      }

      /* CENTER: Segmented Frosted-Glass Pill Bar */
      .center-dock {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 0 1 auto;
        min-width: 0;
      }

      .dock-track {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 3px;
        border-radius: 999px;
        background: rgba(120, 120, 128, 0.08);
        border: 1px solid rgba(15, 23, 42, 0.07);
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.03);
      }

      :host([data-theme="dark"]) .dock-track {
        background: rgba(255, 255, 255, 0.06);
        border-color: rgba(255, 255, 255, 0.09);
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
      }

      .dock-indicator {
        position: absolute;
        top: 3px;
        bottom: 3px;
        left: 0;
        width: 0;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.94);
        border: 1px solid var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.24)));
        box-shadow:
          0 2px 10px rgba(15, 23, 42, 0.08),
          inset 0 1px 1px rgba(255, 255, 255, 0.95);
        pointer-events: none;
        opacity: 0;
        transform: translate3d(0, 0, 0);
        transition:
          transform 0.42s cubic-bezier(0.22, 1.15, 0.36, 1),
          width 0.36s cubic-bezier(0.22, 1.15, 0.36, 1),
          opacity 0.18s ease;
        z-index: 1;
      }

      :host([data-theme="dark"]) .dock-indicator {
        background: rgba(38, 40, 50, 0.94);
        border-color: var(--rgb-border, rgba(255, 255, 255, 0.16));
        box-shadow:
          0 3px 12px rgba(0, 0, 0, 0.35),
          inset 0 1px 1px rgba(255, 255, 255, 0.1);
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
        padding: 6px 10px;
        border-radius: 999px;
        text-decoration: none;
        white-space: nowrap;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.25;
        font-variant-numeric: tabular-nums;
        color: var(--desc-color, var(--subtitle-color, #48484a));
        transition: color 0.2s ease, transform 0.16s ease;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
      }

      :host([data-theme="dark"]) .dock-tab {
        color: var(--desc-color, var(--subtitle-color, #aeaeb2));
      }

      .dock-tab:hover {
        color: var(--title-color, var(--digit-color, #1d1d1f));
      }

      :host([data-theme="dark"]) .dock-tab:hover {
        color: var(--title-color, var(--digit-color, #f5f5f7));
      }

      .dock-tab:active {
        transform: scale(0.96);
      }

      .dock-tab.is-active {
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
        font-weight: 700;
      }

      /* RIGHT: Utility Cluster */
      .right-cluster {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 0 0 auto;
      }

      .util-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        height: 32px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1px solid rgba(15, 23, 42, 0.09);
        background: rgba(255, 255, 255, 0.68);
        color: var(--title-color, var(--digit-color, #1d1d1f));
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

      :host([data-theme="dark"]) .util-btn {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 255, 255, 0.12);
        color: var(--title-color, var(--digit-color, #f5f5f7));
      }

      .util-btn:hover {
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.35)));
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
      }

      .util-btn:active {
        transform: scale(0.95);
      }

      .util-btn.icon-only {
        width: 32px;
        padding: 0;
      }

      .util-btn svg {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }

      .switcher-btn {
        background: var(--rgb-accent-soft, var(--dyn-glow, rgba(0, 122, 255, 0.11)));
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.26)));
        color: var(--rgb-accent, var(--dyn-accent, #007aff));
      }

      :host([data-theme="dark"]) .switcher-btn {
        background: var(--rgb-accent-soft, rgba(96, 165, 250, 0.16));
        border-color: var(--rgb-border, rgba(96, 165, 250, 0.32));
        color: var(--rgb-accent, var(--dyn-accent, #60a5fa));
      }

      /* Mobile & Responsive Breakpoints */
      @media (max-width: 767px) {
        .topbar-shell {
          padding: 7px 10px;
          backdrop-filter: blur(12px) saturate(165%);
          -webkit-backdrop-filter: blur(12px) saturate(165%);
        }

        .topbar-inner {
          gap: 6px;
          min-height: 36px;
        }

        .left-cluster {
          flex: 1 1 0;
          min-width: 0;
          gap: 5px;
          overflow: hidden;
        }

        .brand-link {
          font-size: 11px;
          letter-spacing: 0.08em;
          padding: 4px 5px;
          gap: 5px;
          flex-shrink: 0;
        }

        .current-route-pill {
          min-width: 0;
          flex: 0 1 auto;
          max-width: 100%;
          font-size: 10.5px;
          padding: 3px 7px;
        }

        .center-dock {
          display: none;
        }

        .right-cluster {
          gap: 5px;
        }

        .util-btn {
          height: 30px;
          padding: 0 8px;
          font-size: 10.5px;
        }

        .util-btn.icon-only {
          width: 30px;
        }
      }

      @media (min-width: 768px) and (max-width: 1023px) {
        .topbar-shell {
          padding: 8px 14px;
        }

        .current-route-pill {
          display: none;
        }

        .dock-tab {
          padding: 6px 10px;
          font-size: 12px;
        }
      }

      @media (min-width: 1024px) {
        .current-route-pill {
          max-width: 110px;
        }

        .dock-tab {
          padding: 6px 10px;
          font-size: 12px;
        }
      }

      /* Command Sheet / Mobile Bottom Drawer */
      .sheet-backdrop {
        position: fixed;
        inset: 0;
        z-index: 980;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(15, 23, 42, 0.34);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transition: opacity 0.22s ease, visibility 0.22s ease;
      }

      :host([data-theme="dark"]) .sheet-backdrop {
        background: rgba(0, 0, 0, 0.56);
      }

      .sheet-backdrop.open {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
      }

      .sheet-panel {
        width: 100%;
        max-width: 560px;
        max-height: calc(100dvh - 32px);
        overflow-y: auto;
        border-radius: 26px;
        padding: 18px;
        background: rgba(255, 255, 255, 0.88);
        backdrop-filter: blur(22px) saturate(180%);
        -webkit-backdrop-filter: blur(22px) saturate(180%);
        border: 1px solid rgba(15, 23, 42, 0.1);
        box-shadow:
          0 24px 64px rgba(15, 23, 42, 0.18),
          inset 0 1px 1px rgba(255, 255, 255, 0.95);
        transform: translateY(10px) scale(0.97);
        transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      }

      :host([data-theme="dark"]) .sheet-panel {
        background: rgba(22, 24, 30, 0.9);
        border-color: rgba(255, 255, 255, 0.12);
        box-shadow:
          0 28px 72px rgba(0, 0, 0, 0.55),
          inset 0 1px 1px rgba(255, 255, 255, 0.08);
      }

      .sheet-backdrop.open .sheet-panel {
        transform: translateY(0) scale(1);
      }

      .sheet-grabber {
        display: none;
        width: 36px;
        height: 4px;
        border-radius: 999px;
        background: rgba(120, 120, 128, 0.32);
        margin: 0 auto 12px;
      }

      .sheet-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
      }

      .sheet-title {
        font-size: 15px;
        font-weight: 800;
        color: var(--title-color, var(--digit-color, #1d1d1f));
        line-height: 1.25;
      }

      :host([data-theme="dark"]) .sheet-title {
        color: var(--title-color, var(--digit-color, #f5f5f7));
      }

      .sheet-subtitle {
        font-size: 12px;
        color: var(--muted-color, #86868b);
        margin-top: 3px;
      }

      .sheet-close-btn {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1px solid rgba(120, 120, 128, 0.18);
        background: rgba(120, 120, 128, 0.1);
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
        background: rgba(255, 255, 255, 0.09);
        border-color: rgba(255, 255, 255, 0.14);
      }

      .sheet-close-btn:hover {
        background: rgba(120, 120, 128, 0.2);
      }

      .sheet-close-btn:active {
        transform: scale(0.92);
      }

      .sheet-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }

      .sheet-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        min-height: 50px;
        padding: 10px 12px;
        border-radius: 16px;
        text-decoration: none;
        background: rgba(120, 120, 128, 0.06);
        border: 1px solid rgba(15, 23, 42, 0.06);
        color: var(--title-color, var(--digit-color, #1d1d1f));
        transition:
          background 0.18s ease,
          border-color 0.18s ease,
          transform 0.16s ease;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }

      :host([data-theme="dark"]) .sheet-item {
        background: rgba(255, 255, 255, 0.05);
        border-color: rgba(255, 255, 255, 0.08);
        color: var(--title-color, var(--digit-color, #f5f5f7));
      }

      .sheet-item:hover {
        background: rgba(120, 120, 128, 0.12);
        border-color: var(--rgb-border, rgba(0, 122, 255, 0.3));
      }

      .sheet-item:active {
        transform: scale(0.98);
      }

      .sheet-item.is-active {
        background: var(--rgb-accent-soft, rgba(0, 122, 255, 0.12));
        border-color: var(--rgb-border, rgba(0, 122, 255, 0.35));
      }

      .sheet-item-main {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .sheet-kbd {
        width: 24px;
        height: 24px;
        border-radius: 8px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        background: rgba(255, 255, 255, 0.72);
        color: var(--desc-color, #48484a);
        border: 1px solid rgba(15, 23, 42, 0.08);
        flex-shrink: 0;
      }

      :host([data-theme="dark"]) .sheet-kbd {
        background: rgba(255, 255, 255, 0.08);
        color: #aeaeb2;
        border-color: rgba(255, 255, 255, 0.12);
      }

      .sheet-item.is-active .sheet-kbd {
        background: var(--rgb-accent, #007aff);
        color: #ffffff;
        border-color: transparent;
      }

      .sheet-item-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .sheet-item-label {
        font-size: 13.5px;
        font-weight: 700;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sheet-item-path {
        font-size: 11px;
        color: var(--muted-color, #86868b);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sheet-active-badge {
        font-size: 10.5px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 999px;
        color: var(--rgb-accent, #007aff);
        background: rgba(255, 255, 255, 0.72);
        flex-shrink: 0;
      }

      :host([data-theme="dark"]) .sheet-active-badge {
        background: rgba(0, 0, 0, 0.25);
      }

      @media (max-width: 767px) {
        .sheet-backdrop {
          align-items: flex-end;
          padding: 0;
        }

        .sheet-panel {
          max-width: 100%;
          max-height: min(86dvh, 100dvh);
          border-radius: 24px 24px 0 0;
          padding: 10px 14px calc(16px + env(safe-area-inset-bottom, 0px));
          backdrop-filter: blur(12px) saturate(165%);
          -webkit-backdrop-filter: blur(12px) saturate(165%);
          transform: translateY(24px);
        }

        .sheet-grabber {
          display: block;
        }

        .sheet-grid {
          grid-template-columns: 1fr;
          gap: 6px;
        }

        .sheet-item {
          min-height: 48px;
          padding: 10px 14px;
        }
      }

      /* Focus Ring */
      .brand-link:focus-visible,
      .dock-tab:focus-visible,
      .util-btn:focus-visible,
      .sheet-close-btn:focus-visible,
      .sheet-item:focus-visible {
        outline: 2px solid var(--rgb-accent, var(--dyn-accent, #007aff));
        outline-offset: 2px;
      }

      @media (prefers-reduced-motion: reduce) {
        .topbar-shell,
        .brand-link,
        .dock-indicator,
        .dock-tab,
        .util-btn,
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
    const pageOwnsLang = Boolean(detectPageOwnedLangControl());
    const pageThemeControl = detectPageOwnedThemeControl();

    let currentLang = detectInitialLang(pageOwnsLang);
    let currentTabs = FALLBACK_TABS;
    let isSheetOpen = false;
    let previousFocus = null;
    let lastViewportMode = getViewportMode();

    const prefetchedUrls = new Set();

    // Ensure sticky positioning works smoothly without horizontal overflow
    function enforceStickyBodyCompatibility(hostEl) {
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

      // Compensate body padding so the sticky bar sits flush at top: 0 and full width
      if (bodyStyle.overflowY !== 'hidden') {
        const prevMargin = hostEl.style.margin;
        hostEl.style.margin = '0';
        const measured = window.getComputedStyle(body);
        const pt = parseFloat(measured.paddingTop) || 0;
        const pl = parseFloat(measured.paddingLeft) || 0;
        const pr = parseFloat(measured.paddingRight) || 0;
        hostEl.style.marginTop = pt > 0 ? -pt + 'px' : '0px';
        hostEl.style.marginLeft = pl > 0 ? -pl + 'px' : '0px';
        hostEl.style.marginRight = pr > 0 ? -pr + 'px' : '0px';
        hostEl.style.marginBottom = Math.max(10, pt) + 'px';
        if (prevMargin === hostEl.style.margin) {
          // no-op
        }
      }
    }

    const host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('data-theme', resolveDarkTheme());
    host.setAttribute('data-embedded', window.self !== window.top ? 'true' : 'false');
    host.setAttribute('data-hidden', document.hidden ? 'true' : 'false');

    const shadow = host.attachShadow({ mode: 'open' });
    const styleEl = document.createElement('style');
    styleEl.textContent = createStyles();

    // 2px hairline route progress shimmer
    const progressEl = document.createElement('div');
    progressEl.className = 'route-progress';
    progressEl.setAttribute('aria-hidden', 'true');
    const progressBar = document.createElement('div');
    progressBar.className = 'route-progress-bar';
    progressEl.appendChild(progressBar);

    // Sticky top header
    const header = document.createElement('header');
    header.className = 'topbar-shell';

    const inner = document.createElement('div');
    inner.className = 'topbar-inner';

    // Left cluster: Brand -> / + current route pill
    const leftCluster = document.createElement('div');
    leftCluster.className = 'left-cluster';

    const brandLink = document.createElement('a');
    brandLink.className = 'brand-link';
    brandLink.href = buildTabHref('/', basePrefix);
    brandLink.innerHTML = '<span class="brand-dot" aria-hidden="true"></span><span>TOMORROW</span>';

    const currentPill = document.createElement('span');
    currentPill.className = 'current-route-pill';

    leftCluster.appendChild(brandLink);
    leftCluster.appendChild(currentPill);

    // Center cluster: Segmented pill dock
    const centerNav = document.createElement('nav');
    centerNav.className = 'center-dock';

    const dockTrack = document.createElement('div');
    dockTrack.className = 'dock-track';

    const dockIndicator = document.createElement('div');
    dockIndicator.className = 'dock-indicator';
    dockIndicator.setAttribute('aria-hidden', 'true');
    dockTrack.appendChild(dockIndicator);
    centerNav.appendChild(dockTrack);

    // Right cluster: Utility controls
    const rightCluster = document.createElement('div');
    rightCluster.className = 'right-cluster';

    let langBtn = null;
    if (!pageOwnsLang) {
      langBtn = document.createElement('button');
      langBtn.type = 'button';
      langBtn.className = 'util-btn';
      rightCluster.appendChild(langBtn);
    }

    const themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'util-btn icon-only';
    rightCluster.appendChild(themeBtn);

    const switcherBtn = document.createElement('button');
    switcherBtn.type = 'button';
    switcherBtn.className = 'util-btn switcher-btn';
    switcherBtn.setAttribute('aria-haspopup', 'dialog');
    switcherBtn.setAttribute('aria-expanded', 'false');
    rightCluster.appendChild(switcherBtn);

    inner.appendChild(leftCluster);
    inner.appendChild(centerNav);
    inner.appendChild(rightCluster);
    header.appendChild(inner);

    // Ecosystem Command Sheet / Mobile Bottom Drawer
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
    const sheetSub = document.createElement('div');
    sheetSub.className = 'sheet-subtitle';
    sheetHeadingWrap.appendChild(sheetTitle);
    sheetHeadingWrap.appendChild(sheetSub);

    const sheetCloseBtn = document.createElement('button');
    sheetCloseBtn.type = 'button';
    sheetCloseBtn.className = 'sheet-close-btn';
    sheetCloseBtn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

    sheetPanel.setAttribute('aria-labelledby', sheetTitle.id);
    sheetHeader.appendChild(sheetHeadingWrap);
    sheetHeader.appendChild(sheetCloseBtn);

    const sheetGrid = document.createElement('div');
    sheetGrid.className = 'sheet-grid';

    sheetPanel.appendChild(grabber);
    sheetPanel.appendChild(sheetHeader);
    sheetPanel.appendChild(sheetGrid);
    backdrop.appendChild(sheetPanel);

    shadow.appendChild(styleEl);
    shadow.appendChild(progressEl);
    shadow.appendChild(header);
    shadow.appendChild(backdrop);

    document.body.prepend(host);
    enforceStickyBodyCompatibility(host);

    function prefetchUrl(href) {
      if (!href || window.location.protocol === 'file:') return;
      if (
        navigator.connection &&
        navigator.connection.saveData
      ) {
        return;
      }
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
        closeSheet();
        return;
      }

      if (targetTabEl && dockTrack.contains(targetTabEl)) {
        moveDockIndicator(targetTabEl);
      }

      const reduceMotion =
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduceMotion) {
        window.location.assign(href);
        return;
      }

      progressEl.classList.add('active');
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

    function moveDockIndicator(activeEl) {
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
      dockIndicator.style.width = w + 'px';
      dockIndicator.style.transform = `translate3d(${x}px, 0, 0)`;
      dockIndicator.classList.add('ready');
    }

    function syncThemeIcon() {
      const dark = resolveDarkTheme() === 'dark';
      host.setAttribute('data-theme', dark ? 'dark' : 'light');
      const t = UI_STRINGS[currentLang] || UI_STRINGS.vi;
      themeBtn.setAttribute('aria-label', t.themeToggle);
      themeBtn.title = t.themeToggle;
      themeBtn.innerHTML = dark
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    }

    function openSheet() {
      if (isSheetOpen) return;
      isSheetOpen = true;
      previousFocus = document.activeElement;
      backdrop.classList.add('open');
      backdrop.setAttribute('aria-hidden', 'false');
      switcherBtn.setAttribute('aria-expanded', 'true');
      const focusTarget =
        sheetGrid.querySelector('.sheet-item.is-active') ||
        sheetGrid.querySelector('.sheet-item') ||
        sheetCloseBtn;
      requestAnimationFrame(() => focusTarget && focusTarget.focus());
    }

    function closeSheet() {
      if (!isSheetOpen) return;
      isSheetOpen = false;
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
      switcherBtn.setAttribute('aria-expanded', 'false');
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      } else {
        switcherBtn.focus();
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
      currentPill.textContent = getTabLabel(activeTab, currentLang);

      // Render dock tabs (Tablet shows primary subset + More, Desktop shows all 8)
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

      // Utility buttons
      if (langBtn) {
        langBtn.textContent = t.langBadge;
        langBtn.title = t.langTitle;
        langBtn.setAttribute('aria-label', t.langTitle);
      }

      const switcherLabel = mode === 'tablet' ? t.moreBtn : t.allTabsBtn;
      switcherBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect></svg><span>' +
        switcherLabel +
        '</span>';

      // Render Command Sheet / Mobile Drawer items
      sheetTitle.textContent = t.sheetTitle;
      sheetSub.textContent = t.sheetSub;
      sheetCloseBtn.setAttribute('aria-label', t.closeLabel);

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

        const main = document.createElement('div');
        main.className = 'sheet-item-main';

        const kbd = document.createElement('span');
        kbd.className = 'sheet-kbd';
        kbd.textContent = String(idx + 1);

        const textWrap = document.createElement('div');
        textWrap.className = 'sheet-item-text';

        const lbl = document.createElement('span');
        lbl.className = 'sheet-item-label';
        lbl.textContent = getTabLabel(tab, currentLang);

        const pathHint = document.createElement('span');
        pathHint.className = 'sheet-item-path';
        pathHint.textContent = tabRoute;

        textWrap.appendChild(lbl);
        textWrap.appendChild(pathHint);
        main.appendChild(kbd);
        main.appendChild(textWrap);
        item.appendChild(main);

        if (isActive) {
          const badge = document.createElement('span');
          badge.className = 'sheet-active-badge';
          badge.textContent = t.activeTag;
          item.appendChild(badge);
        }

        attachLinkBehavior(item);
        sheetGrid.appendChild(item);
      });

      syncThemeIcon();

      requestAnimationFrame(() => {
        enforceStickyBodyCompatibility(host);
        moveDockIndicator(activeDockEl);
      });
    }

    // Event bindings
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        const idx = SUPPORTED_LANGS.indexOf(currentLang);
        currentLang = SUPPORTED_LANGS[(idx + 1) % SUPPORTED_LANGS.length];
        safeStorageSet(LANG_STORAGE_KEY, currentLang);
        render();
      });
    }

    themeBtn.addEventListener('click', () => {
      const livePageToggle = pageThemeControl || detectPageOwnedThemeControl();
      if (livePageToggle && typeof livePageToggle.click === 'function') {
        livePageToggle.click();
        requestAnimationFrame(syncThemeIcon);
        return;
      }
      const next = resolveDarkTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      safeStorageSet(THEME_STORAGE_KEY, next);
      syncThemeIcon();
    });

    switcherBtn.addEventListener('click', () => {
      if (isSheetOpen) closeSheet();
      else openSheet();
    });

    sheetCloseBtn.addEventListener('click', closeSheet);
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

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        const items = Array.from(sheetGrid.querySelectorAll('.sheet-item'));
        if (!items.length) return;
        e.preventDefault();
        const activeEl = shadow.activeElement;
        let idx = items.indexOf(activeEl);
        if (idx === -1) idx = 0;
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') idx = (idx + 1) % items.length;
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

    // Observe theme & page language changes
    const docObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === 'data-theme' || m.attributeName === 'class') {
          syncThemeIcon();
        } else if (m.attributeName === 'lang') {
          const docLang = normalizeLang(document.documentElement.getAttribute('lang'));
          if (docLang && docLang !== currentLang) {
            currentLang = docLang;
            render();
          }
        }
      }
    });

    docObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class', 'lang']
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
            enforceStickyBodyCompatibility(host);
            const activeEl = dockTrack.querySelector('.dock-tab.is-active');
            moveDockIndicator(activeEl);
          }
        }, 60);
      },
      { passive: true }
    );

    render();

    // Fetch live manifest from data/tabs.json & gently prefetch adjacent routes on desktop
    if (window.location.protocol !== 'file:') {
      const manifestUrl =
        (basePrefix ? basePrefix.replace(/\/+$/, '') : '') + '/data/tabs.json';
      fetch(manifestUrl, { cache: 'no-cache' })
        .then((res) => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then((json) => {
          currentTabs = sanitizeTabs(json);
          render();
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
