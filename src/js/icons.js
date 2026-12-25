/**
 * TodoLite - Bespoke Duotone Architectural SVG Icon Library
 * 100% custom vector icons with direct presentation attributes inside <symbol>
 * so <use href="#tl-..."> shadow trees inherit currentColor and
 * --icon-fill-opacity crisply in WebView2 and all modern browsers.
 */

const ICON_SPRITE_ID = 'todolite-icon-sprite';

const ICON_SPRITE_MARKUP = `
  <!-- Brand Emblem: Precision Folded Sheet + Kinetic Check -->
  <symbol id="tl-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h8.5L20 7.5V18.5A2.5 2.5 0 0 1 17.5 21H7A2.5 2.5 0 0 1 4.5 18.5V5.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <path d="M4.5 6A3 3 0 0 1 7.5 3H15l4.5 4.5V18a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3V6Z"/>
    <path d="M14.5 3v3.5a1.5 1.5 0 0 0 1.5 1.5h3.5"/>
    <path d="M8.5 13.5l2.3 2.3 4.8-5.1" stroke-width="1.9"/>
  </symbol>

  <!-- Checklist / Việc -->
  <symbol id="tl-tasks" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3.5" y="4.5" width="7" height="7" rx="1.8" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <rect x="3.5" y="4.5" width="7" height="7" rx="1.8"/>
    <path d="M5.5 8.1l1.2 1.2 2.2-2.4"/>
    <path d="M13.5 6.5h7M13.5 9.8h4.5"/>
    <rect x="3.5" y="14.5" width="7" height="5.5" rx="1.5"/>
    <path d="M13.5 16h7M13.5 19h5"/>
  </symbol>

  <!-- TakeNote / Ghi chú -->
  <symbol id="tl-notes" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 4.5A2 2 0 0 1 7 2.5h10a2 2 0 0 1 2 2v11.5L15 20H7a2 2 0 0 1-2-2V4.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M5 4.5A2 2 0 0 1 7 2.5h10a2 2 0 0 1 2 2v10.8a1.5 1.5 0 0 1-.44 1.06l-3.2 3.2A1.5 1.5 0 0 1 14.3 20H7a2 2 0 0 1-2-2V4.5Z"/>
    <path d="M14.5 20v-3.5a1.5 1.5 0 0 1 1.5-1.5h3"/>
    <path d="M8.5 7.5h7M8.5 11.2h5.2"/>
  </symbol>

  <!-- Focus / Pomodoro Chronometer -->
  <symbol id="tl-focus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="13" r="7.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <circle cx="12" cy="13" r="7.5"/>
    <path d="M9.5 3h5M12 3v2.5M12 13l3.2-2.2M12 13V9.5"/>
    <path d="M17.8 6.8l1.4-1.4"/>
  </symbol>

  <!-- Calculator / Máy tính -->
  <symbol id="tl-calc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4.5" y="3" width="15" height="18" rx="2.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <rect x="4.5" y="3" width="15" height="18" rx="2.5"/>
    <rect x="7.5" y="6" width="9" height="3.2" rx="1"/>
    <path d="M8 13h1.5M11.3 13h1.5M15 13h1.5M8 16.5h1.5M11.3 16.5h1.5M15 16.5v1.5"/>
  </symbol>

  <!-- Roadmap / Lộ trình -->
  <symbol id="tl-roadmap" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="5.5" cy="6.5" r="2.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.25)"/>
    <circle cx="18.5" cy="17.5" r="2.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.25)"/>
    <circle cx="5.5" cy="6.5" r="2.5"/>
    <circle cx="18.5" cy="6.5" r="2"/>
    <circle cx="18.5" cy="17.5" r="2.5"/>
    <path d="M8 6.5h8.5M5.5 9v4.5a4 4 0 0 0 4 4H16"/>
  </symbol>

  <!-- Timeline -->
  <symbol id="tl-timeline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="6.5" cy="12" r="2.2" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.28)"/>
    <circle cx="17.5" cy="12" r="2.2" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.28)"/>
    <path d="M3 12h18"/>
    <circle cx="6.5" cy="12" r="2.2"/>
    <circle cx="17.5" cy="12" r="2.2"/>
    <path d="M6.5 9.8V6.5h4.5M17.5 14.2v3.3H13"/>
  </symbol>

  <!-- Settings: Precision Control Sliders -->
  <symbol id="tl-settings" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="9" cy="7.5" r="2.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.25)"/>
    <circle cx="15" cy="16.5" r="2.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.25)"/>
    <path d="M3.5 7.5h3M11.5 7.5h9M3.5 16.5h9M17.5 16.5h3"/>
    <circle cx="9" cy="7.5" r="2.5"/>
    <circle cx="15" cy="16.5" r="2.5"/>
  </symbol>

  <!-- Info / Guide -->
  <symbol id="tl-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="8.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.16)"/>
    <circle cx="12" cy="12" r="8.5"/>
    <path d="M12 11v5"/>
    <circle cx="12" cy="7.8" r="0.9" fill="currentColor" stroke="none"/>
  </symbol>

  <!-- Search: Optical Loupe + Crosshair -->
  <symbol id="tl-search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="10.8" cy="10.8" r="6.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <circle cx="10.8" cy="10.8" r="6.5"/>
    <path d="M15.8 15.8l4.4 4.4"/>
    <path d="M8.5 10.8h2.3M10.8 8.5v2.3" opacity="0.65"/>
  </symbol>

  <!-- Window Controls -->
  <symbol id="tl-min" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <path d="M6 12h12"/>
  </symbol>
  <symbol id="tl-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>
  </symbol>
  <symbol id="tl-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 5v14M5 12h14"/>
  </symbol>
  <symbol id="tl-minus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <path d="M5.5 12h13"/>
  </symbol>
  <symbol id="tl-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 12.5l4.8 4.8L19 7.8"/>
  </symbol>

  <!-- Pin / Always on Top: Sleek 42°-Angled Architectural Desk Pushpin -->
  <symbol id="tl-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <g transform="rotate(42 12 12)">
      <path d="M9.2 3.8h5.6a.9.9 0 0 1 .9.9v1.1c0 .38-.24.72-.6.86l-.9.34v4.4l2.15 1.85a.7.7 0 0 1 .25.54V14.6H7.4v-.81a.7.7 0 0 1 .25-.54L9.8 11.4V7l-.9-.34a.92.92 0 0 1-.6-.86V4.7a.9.9 0 0 1 .9-.9Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
      <path d="M8.5 3.8h7"/>
      <path d="M9.8 3.8v7.6l-2.15 1.85a.7.7 0 0 0-.25.54v.81h9.2v-.81a.7.7 0 0 0-.25-.54L14.2 11.4V3.8"/>
      <path d="M12 14.6V20.5"/>
    </g>
  </symbol>

  <!-- Sun: Optical Disc + 8 Watch-Dial Ticks -->
  <symbol id="tl-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.24)"/>
    <circle cx="12" cy="12" r="4.2"/>
    <path d="M12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5l1.5 1.5M17 17l1.5 1.5M18.5 5.5L17 7M7 17l-1.5 1.5"/>
  </symbol>

  <!-- Moon: Sculpted Crescent + 4-Point Star -->
  <symbol id="tl-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 14.6A8.1 8.1 0 1 1 9.4 4a6.35 6.35 0 0 0 10.6 10.6Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <path d="M20 14.6A8.1 8.1 0 1 1 9.4 4a6.35 6.35 0 0 0 10.6 10.6Z"/>
    <path d="M16.7 5.2l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55.55-1.45Z" fill="currentColor" stroke="none" style="fill-opacity: 0.72"/>
  </symbol>

  <!-- Directional / Utility -->
  <symbol id="tl-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 6l6 6-6 6"/>
  </symbol>
  <symbol id="tl-chevron-up" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 15l6-6 6 6"/>
  </symbol>
  <symbol id="tl-chevron-down" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 9l6 6 6-6"/>
  </symbol>
  <symbol id="tl-arrow-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
    <path d="M19 12H5M11 6l-6 6 6 6"/>
  </symbol>
  <symbol id="tl-external" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M14 5h5v5M19 5l-9 9"/>
    <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>
  </symbol>
  <symbol id="tl-grip" viewBox="0 0 16 16" fill="currentColor" stroke="none">
    <circle cx="5.5" cy="4.2" r="1.15"/>
    <circle cx="10.5" cy="4.2" r="1.15"/>
    <circle cx="5.5" cy="8" r="1.15"/>
    <circle cx="10.5" cy="8" r="1.15"/>
    <circle cx="5.5" cy="11.8" r="1.15"/>
    <circle cx="10.5" cy="11.8" r="1.15"/>
  </symbol>

  <!-- Priority Flag, Calendar, Clock, Trash -->
  <symbol id="tl-flag" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5.5 4h11l-2.2 4.5 2.2 4.5h-11V4Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <path d="M5.5 20V4h11l-2.2 4.5 2.2 4.5h-11"/>
  </symbol>
  <symbol id="tl-calendar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3.5" y="5" width="17" height="4.2" rx="1.2" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.4"/>
    <path d="M8 3v3.5M16 3v3.5M3.5 9.5h17"/>
    <path d="M8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17h.01M12 17h.01" stroke-width="2.1"/>
  </symbol>
  <symbol id="tl-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="8.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.18)"/>
    <circle cx="12" cy="12" r="8.5"/>
    <path d="M12 7.2V12l3.3 2"/>
  </symbol>
  <symbol id="tl-trash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6.5 7.5h11l-.9 11.5a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8L6.5 7.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M4.5 7.5h15M9.5 7.5V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2v2.3M6.5 7.5l.9 11.5a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l.9-11.5"/>
  </symbol>

  <!-- Note & File Actions -->
  <symbol id="tl-undo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 8v5h5"/>
    <path d="M20 17a8 8 0 0 0-14-5L4 13"/>
  </symbol>
  <symbol id="tl-redo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 8v5h-5"/>
    <path d="M4 17a8 8 0 0 1 14-5l2 1"/>
  </symbol>
  <symbol id="tl-export" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="13.5" width="16" height="6.5" rx="2" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M4 14.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3.5"/>
    <path d="M12 14V4.5M8.5 8L12 4.5 15.5 8"/>
  </symbol>
  <symbol id="tl-import" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="13.5" width="16" height="6.5" rx="2" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M4 14.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3.5"/>
    <path d="M12 4.5V14M8.5 10.5L12 14l3.5-3.5"/>
  </symbol>
  <symbol id="tl-file-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.18)"/>
    <rect x="3" y="5.5" width="18" height="13" rx="2.5"/>
    <path d="M6.8 14.5v-5l2.2 2.5 2.2-2.5v5M16.2 9.5v5m-2-2l2 2 2-2"/>
  </symbol>
  <symbol id="tl-file-txt" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 3.5h8.5L19 8v11.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5V5a1.5 1.5 0 0 1 1-1.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.18)"/>
    <path d="M6 3.5h8.5L19 8v11.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5V5a1.5 1.5 0 0 1 1-1.5Z"/>
    <path d="M14 3.5V8h4.5M8.5 12h7M8.5 15.5h5"/>
  </symbol>
  <symbol id="tl-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="8.5" y="8.5" width="11" height="11" rx="2.2" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/>
    <path d="M15.5 8.5V6.2A2.2 2.2 0 0 0 13.3 4H6.2A2.2 2.2 0 0 0 4 6.2v7.1a2.2 2.2 0 0 0 2.2 2.2h2.3"/>
  </symbol>
  <symbol id="tl-history" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12.5" cy="12" r="7.8" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.16)"/>
    <path d="M4.8 11.2A8 8 0 1 1 6.4 17"/>
    <path d="M4.5 6.8v4.4h4.4"/>
    <path d="M12.5 8v4l2.8 1.7"/>
  </symbol>

  <!-- Note Rich Text Icons -->
  <symbol id="tl-highlight" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M14.5 4.5l5 5-8.5 8.5H6v-5l8.5-8.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <path d="M14.5 4.5l5 5-8.5 8.5H6v-5l8.5-8.5Z"/>
    <path d="M4 20h16"/>
  </symbol>
  <symbol id="tl-list-ul" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
    <path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10"/>
    <circle cx="5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
    <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/>
    <circle cx="5" cy="17.5" r="1.2" fill="currentColor" stroke="none"/>
  </symbol>
  <symbol id="tl-list-ol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 6.5h9.5M10 12h9.5M10 17.5h9.5"/>
    <path d="M4.5 5.2L5.8 4.4v4M4.2 13.5l2-1.8a1 1 0 0 0-1.6-1.1M4.4 16.4h1.9l-1 1.4 1.1 1.3H4.3" stroke-width="1.35"/>
  </symbol>
  <symbol id="tl-smile" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="8.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.16)"/>
    <circle cx="12" cy="12" r="8.5"/>
    <path d="M8.8 14.2a3.8 3.8 0 0 0 6.4 0"/>
    <circle cx="9.2" cy="10" r=".9" fill="currentColor" stroke="none"/>
    <circle cx="14.8" cy="10" r=".9" fill="currentColor" stroke="none"/>
  </symbol>
  <symbol id="tl-clear-format" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 6V4.5h12V6M11 4.5L8.2 18.5M6 18.5h4.5"/>
    <path d="M15.5 14l4.5 4.5M20 14l-4.5 4.5"/>
  </symbol>

  <!-- Focus Media & Ambient Audio -->
  <symbol id="tl-play" viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <path d="M7.5 5.5a1 1 0 0 1 1.5-.86l10.2 6.5a1 1 0 0 1 0 1.72L9 19.36a1 1 0 0 1-1.5-.86V5.5Z"/>
  </symbol>
  <symbol id="tl-pause" viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <rect x="6.5" y="5" width="4" height="14" rx="1.2"/>
    <rect x="13.5" y="5" width="4" height="14" rx="1.2"/>
  </symbol>
  <symbol id="tl-skip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5.5 5.5l9 6.5-9 6.5V5.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.24)"/>
    <path d="M5.5 5.5l9 6.5-9 6.5V5.5ZM18.5 5.5v13"/>
  </symbol>
  <symbol id="tl-stop" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
    <rect x="6" y="6" width="12" height="12" rx="2.4" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.24)"/>
    <rect x="6" y="6" width="12" height="12" rx="2.4"/>
  </symbol>
  <symbol id="tl-volume" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 9.5h3.5L13 5.8v12.4l-4.5-3.7H5v-5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <path d="M5 9.5h3.5L13 5.8v12.4l-4.5-3.7H5v-5Z"/>
    <path d="M16.5 9.2a4 4 0 0 1 0 5.6M19.2 6.8a7.4 7.4 0 0 1 0 10.4"/>
  </symbol>
  <symbol id="tl-volume-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 9.5h3.5L13 5.8v12.4l-4.5-3.7H5v-5Z"/>
    <path d="M16.5 9.5l4.5 5M21 9.5l-4.5 5"/>
  </symbol>
  <symbol id="tl-rain" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6.5 14.5h11a3.6 3.6 0 0 0 .5-7.16A5.2 5.2 0 0 0 8 6.2a3.8 3.8 0 0 0-1.5 8.3Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M6.5 14.5h11a3.6 3.6 0 0 0 .5-7.16A5.2 5.2 0 0 0 8 6.2a3.8 3.8 0 0 0-1.5 8.3Z"/>
    <path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>
  </symbol>
  <symbol id="tl-waves" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
    <path d="M3.5 9c2.2 0 2.2-2.2 4.4-2.2S10.1 9 12.2 9s2.2-2.2 4.4-2.2S18.8 9 20.5 9"/>
    <path d="M3.5 13.5c2.2 0 2.2-2.2 4.4-2.2s2.2 2.2 4.3 2.2 2.2-2.2 4.4-2.2 2.2 2.2 3.9 2.2" opacity="0.78"/>
    <path d="M3.5 18c2.2 0 2.2-2.2 4.4-2.2s2.2 2.2 4.3 2.2 2.2-2.2 4.4-2.2 2.2 2.2 3.9 2.2" opacity="0.52"/>
  </symbol>

  <!-- Settings Categories & Studio Tools -->
  <symbol id="tl-palette" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="4" width="7.5" height="7.5" rx="1.8" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <rect x="4" y="4" width="7.5" height="7.5" rx="1.8"/>
    <rect x="13.5" y="4" width="6.5" height="7.5" rx="1.8"/>
    <rect x="4" y="13.5" width="16" height="6.5" rx="1.8"/>
  </symbol>
  <symbol id="tl-window" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3.5" y="4.5" width="17" height="4.5" rx="1" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.2"/>
    <path d="M3.5 9h17M6.5 6.8h.5M9.2 6.8h.5"/>
  </symbol>
  <symbol id="tl-data" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="12" cy="6.5" rx="7.5" ry="3" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <ellipse cx="12" cy="6.5" rx="7.5" ry="3"/>
    <path d="M4.5 6.5v11c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-11"/>
    <path d="M4.5 12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3"/>
  </symbol>
  <symbol id="tl-kbd" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="6" width="18" height="12" rx="2.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <rect x="3" y="6" width="18" height="12" rx="2.5"/>
    <path d="M7 10h1M10.5 10h1M14 10h1M17 10h0.5M8 14h8"/>
  </symbol>
  <symbol id="tl-cloud" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6.8 18.5h10.7a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 9.2 4.2 4.2 0 0 0 6.8 18.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M7.2 18.5h10.3a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 9.2 4.2 4.2 0 0 0 7.2 18.5Z"/>
    <path d="M12 11.8v4.2M10.2 13.5L12 11.7l1.8 1.8"/>
  </symbol>
  <symbol id="tl-folder" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3.5 7.5a2 2 0 0 1 2-2h4.2l2 2.2h6.8a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M3.5 7.5a2 2 0 0 1 2-2h4.2l2 2.2h6.8a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5Z"/>
  </symbol>
  <symbol id="tl-link" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 14l4-4"/>
    <path d="M9 17l-1.5 1.5a3.2 3.2 0 0 1-4.5-4.5L6.5 10.5a3.2 3.2 0 0 1 4.5 0"/>
    <path d="M15 7l1.5-1.5a3.2 3.2 0 0 1 4.5 4.5L17.5 13.5a3.2 3.2 0 0 1-4.5 0"/>
  </symbol>
  <symbol id="tl-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2.5 12s3.8-6.5 9.5-6.5S21.5 12 21.5 12s-3.8 6.5-9.5 6.5S2.5 12 2.5 12Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.16)"/>
    <path d="M2.5 12s3.8-6.5 9.5-6.5S21.5 12 21.5 12s-3.8 6.5-9.5 6.5S2.5 12 2.5 12Z"/>
    <circle cx="12" cy="12" r="2.8"/>
  </symbol>
  <symbol id="tl-sparkles" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3.5l1.9 5.6L19.5 11l-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9L12 3.5Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <path d="M12 3.5l1.9 5.6L19.5 11l-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9L12 3.5Z"/>
    <path d="M18.5 16.5v3M17 18h3M5.5 4.5v2.4M4.3 5.7h2.4"/>
  </symbol>
  <symbol id="tl-alert" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10.4 4.2L2.8 17.5a1.8 1.8 0 0 0 1.6 2.7h15.2a1.8 1.8 0 0 0 1.6-2.7L13.6 4.2a1.8 1.8 0 0 0-3.2 0Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.18)"/>
    <path d="M10.4 4.2L2.8 17.5a1.8 1.8 0 0 0 1.6 2.7h15.2a1.8 1.8 0 0 0 1.6-2.7L13.6 4.2a1.8 1.8 0 0 0-3.2 0Z"/>
    <path d="M12 9.5v4.2"/>
    <circle cx="12" cy="16.8" r="0.85" fill="currentColor" stroke="none"/>
  </symbol>
  <symbol id="tl-reset" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3"/>
    <path d="M4.5 7v5h5"/>
  </symbol>
  <symbol id="tl-zoom-fit" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/>
    <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.25)"/>
  </symbol>
  <symbol id="tl-reverse" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 8.5h15.5l-3.2-3.2M20 15.5H4.5l3.2 3.2"/>
  </symbol>
  <symbol id="tl-layers" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 4L3.5 8.5 12 13l8.5-4.5L12 4Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <path d="M12 4L3.5 8.5 12 13l8.5-4.5L12 4Z"/>
    <path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>
  </symbol>

  <!-- Studio Canvas-First Controls -->
  <symbol id="tl-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9.9 4.7A9.4 9.4 0 0 1 12 4.5c5.7 0 9.5 7.5 9.5 7.5a15.3 15.3 0 0 1-2.5 3.4M6.6 6.6C4.1 8.4 2.5 12 2.5 12s3.8 7.5 9.5 7.5a9.1 9.1 0 0 0 4.3-1.1"/>
    <path d="M10.1 10.1a2.8 2.8 0 0 0 3.8 3.8"/>
    <path d="M4 4l16 16"/>
  </symbol>
  <symbol id="tl-panel-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3.5" y="4.5" width="5.5" height="15" rx="1.6" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.4"/>
    <path d="M9 4.5v15"/>
  </symbol>
  <symbol id="tl-panel-right" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <rect x="15" y="4.5" width="5.5" height="15" rx="1.6" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.22)"/>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.4"/>
    <path d="M15 4.5v15"/>
  </symbol>
  <symbol id="tl-help" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="8.5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.16)"/>
    <circle cx="12" cy="12" r="8.5"/>
    <path d="M9.6 9.4a2.5 2.5 0 0 1 4.9.8c0 1.6-2.5 2.1-2.5 3.6"/>
    <circle cx="12" cy="16.8" r="0.85" fill="currentColor" stroke="none"/>
  </symbol>
  <symbol id="tl-note-mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <rect x="5" y="4" width="14" height="16" rx="2.4" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.18)"/>
    <rect x="5" y="4" width="14" height="16" rx="2.4"/>
    <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4.2"/>
  </symbol>

  <!-- Auto-Update Icons -->
  <symbol id="tl-update" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="5" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.16)"/>
    <path d="M20 12a8 8 0 0 1-13.66 5.66M4 12a8 8 0 0 1 13.66-5.66"/>
    <path d="M18.2 3.8v3.2H15M5.8 20.2V17H9"/>
  </symbol>
  <symbol id="tl-download" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="14" width="16" height="6" rx="2" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M12 4v10M8.2 10.2L12 14l3.8-3.8"/>
    <path d="M4.5 15.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5"/>
  </symbol>
  <symbol id="tl-shield-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3l7.5 3v5.4c0 4.6-3.1 8.4-7.5 9.6-4.4-1.2-7.5-5-7.5-9.6V6L12 3Z" fill="currentColor" stroke="none" style="fill-opacity: var(--icon-fill-opacity, 0.2)"/>
    <path d="M12 3l7.5 3v5.4c0 4.6-3.1 8.4-7.5 9.6-4.4-1.2-7.5-5-7.5-9.6V6L12 3Z"/>
    <path d="M8.8 12.2l2.2 2.2 4.4-4.5" stroke-width="1.8"/>
  </symbol>
`;

export function injectIconSprite() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(ICON_SPRITE_ID)) return;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = ICON_SPRITE_ID;
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.display = 'none';
  svg.innerHTML = ICON_SPRITE_MARKUP;

  if (document.body) {
    document.body.insertBefore(svg, document.body.firstChild);
  } else {
    document.documentElement.appendChild(svg);
  }
}

export function iconSvg(name, cls = 'ico') {
  return `<svg class="${cls}" aria-hidden="true"><use href="#tl-${name}"></use></svg>`;
}
