# Display Layouts

How Peacock Cockpit's UI is sized, laid out, and deployed for automotive
touchscreens — and how to add support for a new display size.

## Target resolutions

Every screen is built and manually/automated-verified against three
landscape resolutions:

| Resolution | Aspect | Notes |
|---|---|---|
| **1024×600** | ~17:10 | The tightest target — smallest common central-display panel size. If a layout fits here without overflow, it fits everywhere else too. |
| **1280×720** | 16:9 | Standard HD — the most common aftermarket/OEM-replacement touchscreen size. |
| **1920×720** | ~8:3 (ultrawide) | A wide, short bar-style display, closer to what an RX-8's dash opening can actually accommodate. |

These are **not responsive breakpoints** in the usual web sense (there's no
mobile/tablet/desktop scaling). They're specific kiosk display targets: the
app assumes a single, known-in-advance viewport per deployment, not an
arbitrary browser window a user might resize. `AppSettings.displayProfile`
(`src/config/settings.ts`) records which one is intended for a given
install, but is **not yet wired to live resizing/letterboxing** — see
"Display profile today" below.

## Why a bottom nav bar, not a side rail

Automotive center displays are wide and short. A left/right sidebar eats
into the already-scarce vertical space; a bottom bar doesn't. `AppShell.tsx`
(`src/layouts/AppShell.tsx`) is the shell every screen renders inside:

```
┌──────────────────────────────────────────────┐
│  2px peacock-sweep accent strip               │
├──────────────────────────────────────────────┤
│                                                │
│   <Outlet /> — the active screen               │
│   (flex-1, min-h-0, overflow-hidden)          │
│                                                │
├──────────────────────────────────────────────┤
│  NavBar — 72px tall, one icon+label per screen │
└──────────────────────────────────────────────┘
```

`PeacockGlowBackground` sits behind all of this at `z-0`; the sweep strip,
routed content, and nav bar are lifted to `relative z-10`. See
[ARCHITECTURE.md#design-system](ARCHITECTURE.md#design-system).

## How a screen fills its space

Every screen is a single root `<div className="flex h-full w-full flex-col gap-3 p-4">`
(or a `grid` variant) that fills whatever height `<main>` gives it — never a
fixed pixel height of its own, since that would only be correct at one
resolution. Internal rows that need to guarantee a certain proportion use
`flex-1`/`grid-rows-*` rather than hardcoded heights, with two exceptions
that are deliberately fixed-height (trend graph rows, section-card rows at
the bottom of Engine/Transmission/ButtonPanel) because their content has a
known, bounded size and a fixed height keeps the layout predictable across
resolutions.

### The `min-h-0` gotcha

A flex or grid item with a height-constrained ancestor will **not** actually
shrink to fit unless the item itself also has `min-height: 0` (Tailwind
`min-h-0`) at every level of the chain that's supposed to shrink. Without
it, the item defaults to `min-height: auto`, sizes to its own content, and
silently overflows — invisible if a further ancestor clips overflow (like
`AppShell`'s `<main class="overflow-hidden">`), so nothing looks obviously
broken except content quietly missing at the bottom.

**This project's scrollbars are globally hidden** (`::-webkit-scrollbar { display: none }`
in `index.css`), which is correct for a kiosk touchscreen (no visible
scrollbar chrome) but means overflow is doubly invisible — it doesn't even
show as a scrollable area. When building a new fixed-height card or row:

1. Add `min-h-0` on the card root and any inner `flex-1` wrapper.
2. Verify by measuring the specific element's `getBoundingClientRect()` (or
   `scrollHeight` vs. `clientHeight`) directly — checking `#root`'s own
   scroll dimensions does **not** catch this, since the clipping ancestor's
   box never grows.

This has caused two real bugs in this codebase (a Settings card grid
overflowing at 1024×600, and the Button Panel's "Last Press" card clipping
its third row) — both were only caught by measuring, not by eyeballing a
screenshot.

## Typography and touch targets

- The [design-system typography scale](ARCHITECTURE.md#design-system)
  (`--pc-text-2xs` 10px through `--pc-text-3xl` 36px) is the only set of
  font sizes components should use — hero numbers (gauges, `ValueCard`'s
  large variant) sit at the top of the scale specifically so they stay
  legible at arm's length on a dash-mounted screen; badges/labels sit at the
  bottom since they're supplementary, not primary, information.
- Interactive elements (nav items, mode-selector tiles, sliders) are sized
  for a fingertip on a touchscreen, not a mouse pointer: the nav bar is 72px
  tall, `ModeSelector` tiles use generous padding rather than compact
  desktop-style buttons, and `SliderRow`'s custom thumb (`.pc-slider` in
  `index.css`) is deliberately larger than a native range input's default.

## Display profile today

`AppSettings.displayProfile` (`'1024x600' | '1280x720' | '1920x720'`) is
persisted and selectable from the Settings screen, but **intentionally not
wired to any live effect** — selecting a profile records intent for a future
kiosk-window-sizing feature; it does not currently resize, letterbox, or
scale the app. This was a deliberate scope decision (see
[ARCHITECTURE.md#settings--config-system](ARCHITECTURE.md#settings--config-system)):
because every screen is already built to fill `100%`/`100vh` responsively
via flex/grid (not fixed pixel dimensions), there has been no need yet for
an explicit resize/letterbox layer — the browser window's actual size is
what drives layout today. If a target device's display doesn't natively
match one of the three profiles, launching the kiosk browser at that exact
resolution is sufficient; no in-app scaling step is required.

## Adding a new display resolution

1. Add the new value to `DisplayProfileId` in `src/config/settings.ts` and
   to `DISPLAY_PROFILE_OPTIONS` in `SettingsScreen.tsx`.
2. Manually verify every screen at the new resolution (or extend the
   Playwright-based verification pattern described in
   [ARCHITECTURE.md](ARCHITECTURE.md) — launch a headless browser at the new
   viewport size, screenshot each route, and check for `.pc-panel`/`main`/
   `nav` elements whose bounding box exceeds the viewport).
3. Pay particular attention to very wide-short profiles (anything wider than
   1920×720): rows of gauges/cards that look fine at 16:9 can end up with
   excessive empty side margins at an ultrawide bar-shaped ratio. Prefer
   `justify-center`/`max-width` constraints over letting content stretch
   edge-to-edge when a row's content doesn't naturally fill the width.

## Deploying as a kiosk

The app runs as a real Electron desktop app for kiosk deployment (see
[ARCHITECTURE.md#desktop-shell-electron](ARCHITECTURE.md#desktop-shell-electron)
for why — in short, the Media screen's fully embedded YouTube panel needs
Electron's `<webview>`, since a plain browser `<iframe>` can't embed
youtube.com at all). `npm run build:electron` produces `dist/` (the React
UI) and `dist-electron/` (the Electron main + preload processes); the
Electron app loads the former from the latter — there's no separate static
file server to run or a URL to point a browser at.

### `scripts/Start-Kiosk.ps1` — the kiosk launcher

This project includes a Windows PowerShell script that does the whole job:
builds the app if there's no existing build, launches the Electron app
fullscreen, and relaunches it automatically after a couple of seconds if
it's ever closed or crashes — a car's display shouldn't stay black because
the app process died.

- **`run-kiosk.bat`** (repo root) — double-click to run it interactively,
  with status output in a console window. This is what a real deployment
  looks like; running it locally first is a safe way to preview the exact
  kiosk experience before installing it as an autostart entry.
- **`scripts\Install-Autostart.ps1`** — registers `Start-Kiosk.ps1` to run
  automatically (hidden, no console window) the next time the current
  Windows user logs in, via a shortcut in that user's Startup folder. For a
  dedicated kiosk PC, pair this with setting that Windows user to sign in
  automatically at boot (`netplwiz`) — deliberately a manual step, since it
  means storing sign-in credentials.
- **`scripts\Uninstall-Autostart.ps1`** — removes the autostart shortcut.

See [README.md](../README.md#running-this-as-the-systems-startup-kiosk-pc)
for the exact commands.

### Packaging a distributable

`npm run electron:build` runs the build above, then `electron-builder`
(configured in `package.json`'s `"build"` key) to produce a portable
Windows `.exe` in `release/` — no installer, no code-signing setup, the
simplest option for a personal single-machine deployment. `Start-Kiosk.ps1`
doesn't require this step; it runs directly from `node_modules/electron`
against `dist-electron/main.js`, which is simpler for a machine that
already has this repo and `npm install` on it (the expected setup for the
target mini PC, which also needs the repo present for any future hardware
integration work anyway).

### Linux / non-Windows targets

`Start-Kiosk.ps1`/`Install-Autostart.ps1` are Windows-specific (matching
this project's current development machine), and the Electron shell itself
is cross-platform (Electron runs on Linux). If the Raspberry Pi 5
alternative platform is ever pursued (see [ROADMAP.md](ROADMAP.md)), the
equivalent there is a shell script that launches Electron directly (same
`dist-electron/main.js` entry point) registered via a `systemd` user
service or an autostart `.desktop` entry instead of a Startup-folder
shortcut — not yet written, since there's no Linux deployment target in
progress today.
