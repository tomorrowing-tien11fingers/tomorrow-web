(() => {
  'use strict';

  const HOST_ID = 'tomorrow-shell-host';
  const LANG_STORAGE_KEY = 'tomorrow_shell_lang_v1';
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

  const LANG_BADGES = {
    vi: 'VI',
    en: 'EN',
    'zh-CN': '中'
  };

  const LANG_TITLES = {
    vi: 'Ngôn ngữ: Tiếng Việt (nhấn để đổi)',
    en: 'Language: English (click to switch)',
    'zh-CN': '语言：简体中文（点击切换）'
  };

  const capturedScript =
    document.currentScript ||
    document.querySelector('script[src*="tomorrow-shell.js"]');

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

    if (!path.startsWith('/')) {
      path = '/' + path;
    }
    if (path !== '/' && !path.endsWith('/')) {
      path += '/';
    }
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

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = normalizeLang(params.get('lang'));
      if (fromQuery) return fromQuery;
    } catch (_) {}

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
    return window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function getTabLabel(tab, lang) {
    const labels = (tab && tab.labels) || {};
    return labels[lang] || labels.en || labels.vi || tab.id || tab.path;
  }

  function createStyles() {
    return `
      :host {
        position: fixed;
        top: 12px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 9500;
        display: block;
        width: max-content;
        max-width: calc(100vw - 24px);
        font-family: 'Plus Jakarta Sans', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        box-sizing: border-box;
      }

      *, *::before, *::after {
        box-sizing: border-box;
      }

      .shell-bar {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 5px 6px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.72);
        backdrop-filter: blur(24px) saturate(180%);
        -webkit-backdrop-filter: blur(24px) saturate(180%);
        border: 1px solid var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.24)));
        box-shadow:
          0 10px 30px rgba(15, 23, 42, 0.08),
          inset 0 1px 1px rgba(255, 255, 255, 0.92);
        transition:
          background 0.35s cubic-bezier(0.25, 1, 0.5, 1),
          border-color 0.35s cubic-bezier(0.25, 1, 0.5, 1),
          box-shadow 0.35s cubic-bezier(0.25, 1, 0.5, 1);
      }

      :host([data-theme="dark"]) .shell-bar {
        background: rgba(20, 20, 24, 0.78);
        border-color: var(--rgb-border, var(--dyn-border, rgba(255, 255, 255, 0.14)));
        box-shadow:
          0 14px 34px rgba(0, 0, 0, 0.36),
          inset 0 1px 1px rgba(255, 255, 255, 0.08);
      }

      .shell-scroll {
        display: flex;
        align-items: center;
        gap: 3px;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
        -ms-overflow-style: none;
        -webkit-overflow-scrolling: touch;
        max-width: calc(100vw - 84px);
        border-radius: 999px;
      }

      .shell-scroll::-webkit-scrollbar {
        display: none;
      }

      .shell-tab {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 7px 13px;
        border-radius: 999px;
        border: 1px solid transparent;
        text-decoration: none;
        white-space: nowrap;
        font-size: 12.5px;
        font-weight: 600;
        letter-spacing: 0.01em;
        line-height: 1.2;
        color: var(--desc-color, var(--subtitle-color, #48484a));
        background: transparent;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        transition:
          color 0.2s cubic-bezier(0.25, 1, 0.5, 1),
          background 0.2s cubic-bezier(0.25, 1, 0.5, 1),
          border-color 0.2s cubic-bezier(0.25, 1, 0.5, 1),
          transform 0.18s cubic-bezier(0.25, 1, 0.5, 1),
          box-shadow 0.2s cubic-bezier(0.25, 1, 0.5, 1);
      }

      :host([data-theme="dark"]) .shell-tab {
        color: var(--desc-color, #aeaeb2);
      }

      .shell-tab:hover {
        color: var(--title-color, #1d1d1f);
        background: rgba(120, 120, 128, 0.1);
      }

      :host([data-theme="dark"]) .shell-tab:hover {
        color: var(--title-color, #f5f5f7);
        background: rgba(255, 255, 255, 0.08);
      }

      .shell-tab:active {
        transform: scale(0.96);
      }

      .shell-tab.is-active {
        color: var(--rgb-accent, var(--dyn-accent, rgb(0, 122, 255)));
        background: var(--rgb-accent-soft, var(--dyn-glow, rgba(0, 122, 255, 0.12)));
        border-color: var(--rgb-border, var(--dyn-border, rgba(0, 122, 255, 0.3)));
        box-shadow: 0 2px 10px var(--rgb-accent-soft, rgba(0, 122, 255, 0.12));
        font-weight: 700;
      }

      :host([data-theme="dark"]) .shell-tab.is-active {
        color: var(--rgb-accent, var(--dyn-accent, rgb(96, 165, 250)));
        background: var(--rgb-accent-soft, rgba(96, 165, 250, 0.16));
        border-color: var(--rgb-border, rgba(96, 165, 250, 0.35));
      }

      .shell-divider {
        flex: 0 0 1px;
        width: 1px;
        height: 18px;
        background: rgba(120, 120, 128, 0.22);
      }

      :host([data-theme="dark"]) .shell-divider {
        background: rgba(255, 255, 255, 0.14);
      }

      .shell-lang-btn {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 34px;
        height: 30px;
        padding: 0 9px;
        border-radius: 999px;
        border: 1px solid rgba(120, 120, 128, 0.16);
        background: rgba(255, 255, 255, 0.52);
        color: var(--title-color, #1d1d1f);
        font-family: inherit;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.04em;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        transition:
          transform 0.18s cubic-bezier(0.25, 1, 0.5, 1),
          background 0.2s ease,
          border-color 0.2s ease,
          color 0.2s ease;
      }

      :host([data-theme="dark"]) .shell-lang-btn {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 255, 255, 0.12);
        color: var(--title-color, #f5f5f7);
      }

      .shell-lang-btn:hover {
        border-color: var(--rgb-accent, var(--dyn-accent, rgb(0, 122, 255)));
        color: var(--rgb-accent, var(--dyn-accent, rgb(0, 122, 255)));
      }

      .shell-lang-btn:active {
        transform: scale(0.94);
      }

      .shell-tab:focus-visible,
      .shell-lang-btn:focus-visible {
        outline: 2px solid var(--rgb-accent, rgb(0, 122, 255));
        outline-offset: 2px;
      }

      @media (max-width: 680px) {
        :host {
          top: 8px;
          max-width: calc(100vw - 16px);
        }

        .shell-bar {
          padding: 4px 5px;
          gap: 5px;
        }

        .shell-scroll {
          max-width: calc(100vw - 72px);
          gap: 2px;
        }

        .shell-tab {
          padding: 6px 11px;
          font-size: 12px;
        }

        .shell-lang-btn {
          height: 28px;
          min-width: 32px;
          padding: 0 8px;
          font-size: 10.5px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .shell-bar,
        .shell-tab,
        .shell-lang-btn {
          transition: none;
        }
      }
    `;
  }

  function mountShell() {
    if (!document.body || document.getElementById(HOST_ID)) return;

    const basePrefix = detectBasePrefix();
    const currentRoute = normalizeRoutePath(window.location.pathname, basePrefix);
    let currentLang = detectInitialLang();
    let currentTabs = FALLBACK_TABS;

    const host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('data-theme', resolveDarkTheme());

    const shadow = host.attachShadow({ mode: 'open' });
    const styleEl = document.createElement('style');
    styleEl.textContent = createStyles();

    const nav = document.createElement('nav');
    nav.className = 'shell-bar';
    nav.setAttribute('aria-label', 'TOMORROW Navigation');

    const scrollWrap = document.createElement('div');
    scrollWrap.className = 'shell-scroll';

    const divider = document.createElement('span');
    divider.className = 'shell-divider';
    divider.setAttribute('aria-hidden', 'true');

    const langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.className = 'shell-lang-btn';

    nav.appendChild(scrollWrap);
    nav.appendChild(divider);
    nav.appendChild(langBtn);
    shadow.appendChild(styleEl);
    shadow.appendChild(nav);

    document.body.prepend(host);

    let lastTopPadding = '';
    function syncBodyTopSpace() {
      if (!document.body) return;
      const prev = document.body.style.paddingTop;
      document.body.style.paddingTop = '';
      const basePad = parseFloat(window.getComputedStyle(document.body).paddingTop) || 0;
      const barRect = nav.getBoundingClientRect();
      const topGap = window.innerWidth <= 680 ? 8 : 12;
      const nextPad = Math.ceil(basePad + barRect.height + topGap + 6) + 'px';
      if (prev !== nextPad || lastTopPadding !== nextPad) {
        document.body.style.paddingTop = nextPad;
        lastTopPadding = nextPad;
      } else {
        document.body.style.paddingTop = prev;
      }
    }

    function centerActiveTab(activeLink) {
      if (!activeLink) return;
      const targetLeft =
        activeLink.offsetLeft -
        (scrollWrap.clientWidth - activeLink.offsetWidth) / 2;
      if (Number.isFinite(targetLeft)) {
        scrollWrap.scrollLeft = Math.max(0, targetLeft);
      }
    }

    function render() {
      const activeRoute = findActiveRoute(currentTabs, currentRoute);
      scrollWrap.textContent = '';

      let activeEl = null;
      for (const tab of currentTabs) {
        const link = document.createElement('a');
        const tabRoute = normalizeRoutePath(tab.path, '');
        const isActive = activeRoute !== null && tabRoute === activeRoute;

        link.className = isActive ? 'shell-tab is-active' : 'shell-tab';
        link.href = buildTabHref(tab.path, basePrefix);
        link.textContent = getTabLabel(tab, currentLang);
        link.dataset.route = tabRoute;
        if (isActive) {
          link.setAttribute('aria-current', 'page');
          activeEl = link;
        }
        scrollWrap.appendChild(link);
      }

      langBtn.textContent = LANG_BADGES[currentLang] || 'VI';
      langBtn.title = LANG_TITLES[currentLang] || LANG_TITLES.vi;
      langBtn.setAttribute('aria-label', langBtn.title);

      requestAnimationFrame(() => {
        syncBodyTopSpace();
        centerActiveTab(activeEl);
      });
    }

    langBtn.addEventListener('click', () => {
      const idx = SUPPORTED_LANGS.indexOf(currentLang);
      currentLang = SUPPORTED_LANGS[(idx + 1) % SUPPORTED_LANGS.length];
      safeStorageSet(LANG_STORAGE_KEY, currentLang);
      render();
    });

    const themeObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (
          mutation.attributeName === 'data-theme' ||
          mutation.attributeName === 'class'
        ) {
          host.setAttribute('data-theme', resolveDarkTheme());
        } else if (mutation.attributeName === 'lang') {
          if (!safeStorageGet(LANG_STORAGE_KEY)) {
            const docLang = normalizeLang(
              document.documentElement.getAttribute('lang')
            );
            if (docLang && docLang !== currentLang) {
              currentLang = docLang;
              render();
            }
          }
        }
      }
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class', 'lang']
    });

    if (window.matchMedia) {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const onMediaChange = () => host.setAttribute('data-theme', resolveDarkTheme());
      if (media.addEventListener) {
        media.addEventListener('change', onMediaChange);
      } else if (media.addListener) {
        media.addListener(onMediaChange);
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      const resizeObserver = new ResizeObserver(() => syncBodyTopSpace());
      resizeObserver.observe(nav);
    }
    window.addEventListener('resize', syncBodyTopSpace, { passive: true });

    render();

    if (window.location.protocol !== 'file:') {
      const manifestUrl = (basePrefix ? basePrefix.replace(/\/+$/, '') : '') + '/data/tabs.json';
      fetch(manifestUrl, { cache: 'no-cache' })
        .then((res) => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then((json) => {
          currentTabs = sanitizeTabs(json);
          render();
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
