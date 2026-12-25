/**
 * TodoLite - Theme, Style, Accent & Mode Manager (Aura Desktop)
 */

import { store } from './state.js';
import { Bridge } from './bridge.js';
import { injectIconSprite } from './icons.js';
import { applyAccentTokens, DEFAULT_ACCENT } from './accent.js';

export class ThemeManager {
  constructor() {
    injectIconSprite();

    this.btnTheme = document.getElementById('btn-toggle-theme');
    this.themeIcon = document.getElementById('theme-icon');
    this.btnStyle = document.getElementById('btn-toggle-style');
    this.railIndicator = document.getElementById('rail-indicator');

    this.init();
  }

  init() {
    // Detect stored theme or system preference
    const stored = localStorage.getItem('todolite_theme');
    let theme = stored;
    if (!theme) {
      theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    }

    // Stored accent preset / custom hex
    const storedAccent = localStorage.getItem('todolite_accent') || DEFAULT_ACCENT;
    const storedCustomAccent = localStorage.getItem('todolite_accent_custom') || '';

    this.applyTheme(theme);
    this.applyAccent(storedAccent, storedCustomAccent);

    // Detect stored aesthetic style: 'glass' | 'minimal'
    const storedStyle = localStorage.getItem('todolite_style') || 'glass';
    this.applyStyle(storedStyle);

    // Detect stored view mode: 'checklist' | 'note' | 'focus' | 'calculator' | 'roadmap'
    const storedMode = localStorage.getItem('todolite_view_mode') || 'checklist';
    this.applyMode(storedMode);

    if (this.btnTheme) {
      this.btnTheme.addEventListener('click', () => {
        const current = store.getState().theme;
        const next = current === 'dark' ? 'light' : 'dark';
        this.applyTheme(next);
        try {
          const raw = localStorage.getItem('todolite_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            parsed.theme = next;
            localStorage.setItem('todolite_settings', JSON.stringify(parsed));
          }
        } catch (_) {}
      });
    }

    if (this.btnStyle) {
      this.btnStyle.addEventListener('click', (e) => {
        e.stopPropagation();
        const currentStyle = store.getState().style || 'glass';
        const nextStyle = currentStyle === 'glass' ? 'minimal' : 'glass';
        this.applyStyle(nextStyle);
        try {
          const raw = localStorage.getItem('todolite_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            parsed.style = nextStyle;
            localStorage.setItem('todolite_settings', JSON.stringify(parsed));
          }
        } catch (_) {}

        if (window.showToast) {
          window.showToast(nextStyle === 'minimal'
            ? 'Đã chuyển sang giao diện Tối giản (Minimal)'
            : 'Đã chuyển sang giao diện Kính mờ (Glass)');
        }
      });
    }

    // Direct Mode Navigation Buttons on Left Rail
    const bottomBtns = document.querySelectorAll('.bottom-tab-btn');
    if (bottomBtns.length > 0) {
      bottomBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetMode = btn.dataset.mode;
          if (targetMode) {
            this.applyMode(targetMode);
            const labels = {
              checklist: 'Đã chuyển sang Việc cần làm',
              note: 'Đã chuyển sang Ghi chú (TakeNote)',
              focus: 'Đã chuyển sang Phiên tập trung (Focus)',
              calculator: 'Đã chuyển sang Máy tính bỏ túi'
            };
            if (window.showToast) {
              window.showToast(labels[targetMode] || 'Đã chuyển chế độ');
            }
          }
        });
      });
    }

    window.addEventListener('resize', () => this.updateRailIndicator());
  }

  updateRailIndicator() {
    requestAnimationFrame(() => {
      const ind = this.railIndicator || document.getElementById('rail-indicator');
      if (!ind) return;
      const activeBtn = document.querySelector('.rail-nav-group .rail-btn.active');
      if (!activeBtn) {
        ind.style.opacity = '0';
        return;
      }
      ind.style.opacity = '1';
      ind.style.transform = `translateY(${activeBtn.offsetTop}px)`;
    });
  }

  applyMode(mode) {
    const appWindow = document.getElementById('app-window');

    if (appWindow) {
      appWindow.classList.remove('mode-note', 'mode-focus', 'mode-calculator', 'mode-roadmap');
      if (mode === 'note') {
        appWindow.classList.add('mode-note');
      } else if (mode === 'focus') {
        appWindow.classList.add('mode-focus');
      } else if (mode === 'calculator') {
        appWindow.classList.add('mode-calculator');
      } else if (mode === 'roadmap') {
        appWindow.classList.add('mode-roadmap');
      }
    }

    // Update Roadmap button active state on Left Rail
    const btnRoadmap = document.getElementById('btn-open-roadmap');
    if (btnRoadmap) {
      const isRm = mode === 'roadmap';
      btnRoadmap.classList.toggle('active', isRm);
      btnRoadmap.setAttribute('aria-selected', isRm ? 'true' : 'false');
    }

    // Update Mode Buttons active state
    document.querySelectorAll('.bottom-tab-btn').forEach(btn => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    this.updateRailIndicator();
    localStorage.setItem('todolite_view_mode', mode);
    store.setState({ viewMode: mode });
  }

  applyAccent(accentKey = DEFAULT_ACCENT, customHex = '') {
    const theme = store.getState().theme || document.documentElement.getAttribute('data-theme') || 'dark';
    const result = applyAccentTokens(accentKey, customHex, theme);

    localStorage.setItem('todolite_accent', result.accentKey);
    if (customHex) {
      localStorage.setItem('todolite_accent_custom', customHex);
    }
    store.setState({ accent: result.accentKey, customAccent: customHex || result.hex });

    Bridge.invoke('sync_theme_to_windows', {
      theme,
      style: store.getState().style || 'glass'
    }).catch(() => {});

    return result;
  }

  applyStyle(style) {
    document.documentElement.setAttribute('data-style', style);
    const appWindow = document.getElementById('app-window');
    if (appWindow) appWindow.removeAttribute('data-no-blur');
    localStorage.setItem('todolite_style', style);
    store.setState({ style });
    Bridge.invoke('sync_theme_to_windows', {
      theme: store.getState().theme || 'light',
      style
    }).catch(() => {});

    if (this.btnStyle) {
      if (style === 'minimal') {
        this.btnStyle.textContent = 'MIN';
        this.btnStyle.setAttribute('title', 'Đang: Tối giản (Nhấp đổi Kính mờ)');
        this.btnStyle.setAttribute('data-tip', 'Minimal · Đổi Glass');
        this.btnStyle.classList.add('is-minimal');
      } else {
        this.btnStyle.textContent = 'GLS';
        this.btnStyle.setAttribute('title', 'Đang: Kính mờ (Nhấp đổi Tối giản)');
        this.btnStyle.setAttribute('data-tip', 'Glass · Đổi Minimal');
        this.btnStyle.classList.remove('is-minimal');
      }
    }
  }

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('todolite_theme', theme);
    store.setState({ theme });

    // Re-calibrate accent preset hex for Light vs Dark mode
    const accentKey = localStorage.getItem('todolite_accent') || store.getState().accent || DEFAULT_ACCENT;
    const customHex = localStorage.getItem('todolite_accent_custom') || store.getState().customAccent || '';
    applyAccentTokens(accentKey, customHex, theme);

    Bridge.invoke('sync_theme_to_windows', {
      theme,
      style: store.getState().style || 'glass'
    }).catch(() => {});

    if (this.themeIcon) {
      const useEl = this.themeIcon.querySelector('use');
      const targetHref = theme === 'dark' ? '#tl-sun' : '#tl-moon';
      if (useEl) {
        useEl.setAttribute('href', targetHref);
      } else {
        this.themeIcon.innerHTML = `<use href="${targetHref}"></use>`;
      }
      this.themeIcon.classList.add('spin');
      setTimeout(() => this.themeIcon?.classList.remove('spin'), 260);
    }

    if (this.btnTheme) {
      this.btnTheme.setAttribute(
        'data-tip',
        theme === 'dark' ? 'Chuyển sang Sáng' : 'Chuyển sang Tối'
      );
      this.btnTheme.setAttribute(
        'title',
        theme === 'dark' ? 'Chuyển giao diện Sáng' : 'Chuyển giao diện Tối'
      );
    }
  }
}
