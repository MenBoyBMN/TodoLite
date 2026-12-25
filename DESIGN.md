# DESIGN.md — TodoLite Visual System

> **Locked via `ui-style-lab`** | Platform: Desktop (Windows 10/11) | Stack: Tauri v2 + Vanilla HTML/CSS/ES Modules + SQLite

## 1. Aesthetic North Star
- **Archetype / Mix:** **Aura Desktop** (`macOS Sequoia × Arc × Raycast` Modern Desktop Craft)
- **Emotional Tone:** Calm, refined, tactile, unmistakable — like a bespoke native utility crafted by a small studio, never a generic AI dashboard.
- **Art Direction Dials:**
  - `DESIGN_VARIANCE`: `7/10` (balanced desktop asymmetry via left vertical icon rail + floating inset workspace sheet)
  - `MOTION_INTENSITY`: `7/10` (spring curves, sliding indicators, gliding hover pill, 6-particle completion burst, depth-of-field modal blur)
  - `VISUAL_DENSITY`: `6/10` (comfortable compact desktop widget density that cleanly displays 5–7 tasks without crowding)

## 2. Color System
- **Canvas / Outer Frosted Shell (Dark):** `#16171C` (Minimal solid) / `rgba(24, 25, 32, 0.72)` (Glass vibrancy)
- **Elevated Inner Workspace Sheet (Dark):** `#1B1C22` (Minimal solid) / `rgba(20, 21, 27, 0.80)` (Glass)
- **Canvas / Outer Frosted Shell (Light):** `#F1F3F7` (Minimal solid) / `rgba(245, 247, 252, 0.76)` (Glass vibrancy)
- **Elevated Inner Workspace Sheet (Light):** `#FFFFFF` (Minimal solid) / `rgba(255, 255, 255, 0.86)` (Glass)
- **Recessed / Well Surface:** `rgba(0, 0, 0, 0.24)` (Dark) / `rgba(20, 25, 40, 0.048)` (Light)
- **Hairline / Structural Border:** `rgba(255, 255, 255, 0.10)` (Dark) / `rgba(20, 25, 40, 0.085)` (Light)
- **Text Hierarchy:**
  - Dark: Primary `#F5F6FA`, Secondary `#A8AFBE`, Muted `#737B8C`
  - Light: Primary `#141720`, Secondary `#505868`, Muted `#808898`
- **Customizable Singular Brand Accent** (configurable in Settings → Giao diện, synced live between Main Window & Lộ Trình Studio):
  - `sapphire` *(default)*: `#4F8BFF` (Dark) / `#2563EB` (Light)
  - `emerald`: `#2FB88A` (Dark) / `#169C70` (Light)
  - `amber`: `#E5953B` (Dark) / `#C97316` (Light)
  - `rose`: `#E66480` (Dark) / `#D44564` (Light)
  - `iris`: `#8B7CF6` (Dark) / `#6355D8` (Light)
  - `graphite`: `#B8C0CC` (Dark) / `#334155` (Light)
  - `custom`: Any validated hex color via `<input type="color">`; automatic WCAG contrast determines `--accent-ink` (`#FFFFFF` or `#111318`).
- **Semantic Priority States (desaturated, calm):**
  - High: `#E66470` (Dark) / `#D14343` (Light)
  - Medium: `#E5A448` (Dark) / `#C47F17` (Light)
  - Low: `#818A9C` (Dark) / `#64748B` (Light)
  - None: `#6B7280` (Dark) / `#94A3B8` (Light)

## 3. Typography
- **UI / Display / Body:** `Be Vietnam Pro` (weights `400, 500, 600, 700`), crisp Vietnamese diacritic rendering, soft geometric balance.
- **Technical / Data / Numbers / Shortcuts:** `IBM Plex Mono` (`400, 500, 600`), `font-variant-numeric: tabular-nums` for task counts, due dates, Pomodoro clock, Calculator LCD, and keyboard shortcuts.
- **Scale:** Compact widget base `12.5px` (adjustable via Settings: Small `11.5px`, Normal `12.5px`, Large `14px`).

## 4. Surface Materiality & Depth
- **Concentric Corner Radius Strategy:**
  - Outer app window shell: `22px`
  - Floating inner workspace sheet: `15px`
  - Cards / composer / Studio canvas sheet: `12px–14px`
  - Buttons / inputs / rail tiles: `9px`
  - Chips / indicators / switches: `999px`
- **Optical Refraction & Hairlines:**
  - Glass mode: `backdrop-filter: blur(36px) saturate(180%)` + `1px` edge rim + `inset 0 1px 0` top specular highlight.
  - Minimal mode: solid smoked obsidian / pearl satin surfaces with crisp `1px` hairlines while preserving identical concentric floating sheet geometry.
- **Elevation Hierarchy:** Soft diffused ambient shadows only on floating sheets, modals, and raised active rail tiles; zero harsh neon outer glows.

## 5. Layout Architecture
- **Main Window (`460×540` min `440×400` max `550×750`):**
  - Top transparent `42px` custom frameless titlebar (brand emblem + info + Settings + divider + Minimize + Close).
  - Row body shell containing:
    - `54px` **Left Vertical Icon Rail** (5 mode icons: `Việc`, `Ghi chú`, `Focus`, `Máy tính`, `Lộ trình` + bottom utility cluster: `GLS/MIN`, `Sun/Moon`, `Pin`).
    - **Floating Inset Workspace Sheet** (`15px` radius, `margin: 0 8px 8px 0`) housing tab bar, compact `30px` sub-toolbar, active mode view, and floating pill quick-input composer.
- **Settings Modal:** Desktop 2-column Split Sheet (`118px` vertical icon nav sidebar + opaque crisp content body) with background Depth-of-Field blur (`scale(0.972) blur(4.5px)`).
- **Lộ Trình Studio:** Matching 3-pane desktop layout with transparent frosted sidebar/inspector and concentric floating center canvas sheet (`14px` radius) with subtle dot-matrix grid.

## 6. Motion & Micro-Interactions
- **Primary Spring Curves:**
  - Smooth settle: `--trans-spring: cubic-bezier(0.22, 1, 0.36, 1)`
  - Tactile bounce: `--trans-bounce: cubic-bezier(0.34, 1.48, 0.64, 1)`
- **Signature Interactions:**
  - Sliding Left-Rail squircle indicator with `3px` accent pill pip & floating hover tooltip pills.
  - Shared gliding hover highlight pill (`.task-hover-pill`) tracking cursor smoothly across Checklist rows.
  - 6-particle radial micro-burst + animated SVG checkmark stroke + subtle ring pulse when completing a task.
  - Glossy diagonal light sweep (`.btn-gloss`) + tactile press squish (`scale(0.955)`) on primary CTAs.
  - Cursor-tracked specular sheen (`.tactile-sheen`) via CSS custom properties `--mx`, `--my`.
  - Breathing radial aura behind Focus Pomodoro timer when active.
  - Smooth `auraPaneIn` view morphing (`translateY + scale + subtle blur -> crisp`).
- **Accessibility:** Full `@media (prefers-reduced-motion: reduce)` override collapses durations to instant transitions.

## 7. Component Signatures (Anti-Generic Overrides)
- **Icons:** 100% bespoke **Duotone Architectural** SVG sprite (`src/js/icons.js`), `1.55px` stroke + `18–22%` `--icon-fill-opacity` interior fill. Presentation attributes are set directly inside `<symbol>` so `<use>` shadow trees inherit `currentColor` cleanly in WebView2. **Zero OS emojis in UI chrome.**
- **Checklist Rows:** No noisy left neon stripes or boxed `CAO/TB/THẤP` badges. Priority shows delicately on the checkbox border and a quiet single-line meta label beneath naturally wrapped titles (max 2 lines). Active tasks and collapsible `Đã hoàn thành` tasks remain visually separated while staying direct children of `#todos-container` for seamless drag-and-drop.
- **Pin & Theme Icons:** Dedicated 42°-angled architectural pushpin (`#tl-pin`), 8-tick optical sun (`#tl-sun`), and sculpted crescent moon with 4-point star (`#tl-moon`).

## 8. Stack Implementation Guide (Tauri v2 + Vanilla CSS/JS)
- CSS tokens live in `src/css/variables.css`, solid mode overrides in `src/css/minimalist.css`, and dynamic accent overrides are injected onto `:root` by `src/js/accent.js`.
- Icon sprite is injected once per window via `injectIconSprite()` in `src/js/icons.js`.
- Theme, style, and accent preferences persist in `localStorage` (`todolite_theme`, `todolite_style`, `todolite_accent`, `todolite_accent_custom`, `todolite_settings`) and sync live to `roadmap-studio.html` via Tauri's `sync_theme_to_windows` event + `storage` events.
- Never alter `src-tauri/` backend logic or existing DOM ID contracts for UI work.

## 9. Strict Anti-Patterns (NEVER DO)
- Never revert to generic dark-slate `#0F172A` / `#0B0F19` / `#131B2E` + purple/indigo gradients.
- Never replace `Be Vietnam Pro` + `IBM Plex Mono` with `Inter` / `Roboto` / system defaults.
- Never use OS emojis as structural UI icons in buttons, tabs, navbars, modals, or headers (only inside TakeNote's user-facing emoji insertion picker).
- Never use thick glowing left priority bars or loud rainbow pills on Checklist items.
- Never duplicate the `Lộ trình` button in the main titlebar when it lives on the Left Vertical Icon Rail.
