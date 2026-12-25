---
description: Enforce the locked Aura Desktop visual identity from DESIGN.md for all UI work in TodoLite.
---

# UI Design Lock — TodoLite

Before creating, modifying, or reviewing ANY UI screen, component, stylesheet, icon, or animation in this repository:

1. **Read `DESIGN.md`** at the repository root and strictly follow its Color System, Typography, Concentric Radii, Layout Architecture, Motion curves, and Icon rules.
2. **Core Identity:** **Aura Desktop** (`macOS Sequoia × Arc × Raycast`) — smoked obsidian / pearl satin frosted shell (`22px`) + floating inset workspace sheet (`15px`), `54px` Left Vertical Icon Rail, customizable singular accent (default Sapphire `#4F8BFF` / `#2563EB`), `Be Vietnam Pro` + `IBM Plex Mono`, bespoke Duotone Architectural SVG icons.
3. **Hard Bans:**
   - Do NOT introduce generic AI/SaaS patterns (dark slate `#0F172A`/`#0B0F19`, indigo/purple neon glows, thick left neon stripes on task cards, boxed rainbow priority badges, or `Inter`/`Roboto` defaults).
   - Do NOT use OS emojis as UI chrome icons — always use `iconSvg(name)` / `<use href="#tl-...">` from `src/js/icons.js` (keep emojis strictly inside TakeNote's user emoji insertion picker).
   - Do NOT duplicate `Lộ trình` in the main titlebar (it belongs on the Left Vertical Icon Rail).
   - Do NOT alter `src-tauri/` backend logic or remove existing DOM IDs when making visual edits.
4. **SVG `<use>` Rule:** Inside `src/js/icons.js` `<symbol>` definitions, always apply `fill`, `stroke="currentColor"`, and `style="fill-opacity: var(--icon-fill-opacity, 0.2)"` directly on primitives (never descendant CSS selectors) so WebView2 renders crisp duotone strokes.
5. **Completeness:** Always implement tactile states (hover, `:active` squish, focus ring, empty, error, Dark/Light, Glass/Minimal, dynamic `--accent-*`, and `prefers-reduced-motion`).
