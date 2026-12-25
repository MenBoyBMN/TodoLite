/**
 * TodoLite - Dynamic Accent Color Engine (Aura Desktop)
 * Supports 6 curated desktop-calibrated presets plus arbitrary custom hex colors
 * with automatic WCAG contrast ink computation.
 */

export const DEFAULT_ACCENT = 'sapphire';

export const ACCENT_PRESETS = {
  sapphire: {
    label: 'Sapphire',
    dark: '#4F8BFF',
    light: '#2563EB'
  },
  emerald: {
    label: 'Emerald',
    dark: '#2FB88A',
    light: '#169C70'
  },
  amber: {
    label: 'Amber',
    dark: '#E5953B',
    light: '#C97316'
  },
  rose: {
    label: 'Rose',
    dark: '#E66480',
    light: '#D44564'
  },
  iris: {
    label: 'Iris',
    dark: '#8B7CF6',
    light: '#6355D8'
  },
  graphite: {
    label: 'Graphite',
    dark: '#B8C0CC',
    light: '#334155'
  }
};

function normalizeHex(raw) {
  if (typeof raw !== 'string') return null;
  let hex = raw.trim();
  if (!hex.startsWith('#')) hex = '#' + hex;
  if (/^#[0-9a-fA-F]{3}$/.test(hex)) {
    hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  }
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toUpperCase() : null;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255
  };
}

function clamp(v, min = 0, max = 255) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function shiftHex(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const toHex = (c) => clamp(c + amount).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function resolveAccentHex(accentKey = DEFAULT_ACCENT, customHex = '', theme = 'dark') {
  const mode = theme === 'light' ? 'light' : 'dark';
  if (accentKey === 'custom') {
    return normalizeHex(customHex) || ACCENT_PRESETS[DEFAULT_ACCENT][mode];
  }
  const preset = ACCENT_PRESETS[accentKey] || ACCENT_PRESETS[DEFAULT_ACCENT];
  return preset[mode];
}

export function applyAccentTokens(accentKey = DEFAULT_ACCENT, customHex = '', theme = 'dark') {
  const mode = theme === 'light' ? 'light' : 'dark';
  const validKey = accentKey === 'custom' || ACCENT_PRESETS[accentKey] ? accentKey : DEFAULT_ACCENT;
  const hex = resolveAccentHex(validKey, customHex, mode);
  const rgb = hexToRgb(hex);
  const lum = relativeLuminance(rgb);

  // Pick dark ink on bright accents (e.g., Graphite dark, bright Yellow), white ink otherwise
  const ink = lum > 0.45 ? '#111318' : '#FFFFFF';
  const hover = mode === 'dark' ? shiftHex(hex, 22) : shiftHex(hex, -20);
  const gradEnd = shiftHex(hex, mode === 'dark' ? -18 : -16);
  const softAlpha = mode === 'dark' ? 0.16 : 0.11;
  const borderAlpha = mode === 'dark' ? 0.38 : 0.28;
  const glowAlpha = mode === 'dark' ? 0.28 : 0.18;

  const root = document.documentElement;
  root.setAttribute('data-accent', validKey);
  root.style.setProperty('--accent-color', hex);
  root.style.setProperty('--accent-hover', hover);
  root.style.setProperty('--accent-ink', ink);
  root.style.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
  root.style.setProperty('--accent-subtle', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${softAlpha})`);
  root.style.setProperty('--accent-border', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${borderAlpha})`);
  root.style.setProperty('--accent-glow', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${glowAlpha})`);
  root.style.setProperty('--accent-gradient', `linear-gradient(135deg, ${hex}, ${gradEnd})`);

  return { accentKey: validKey, hex };
}
