<p align="center">
  <img src="docs/logo.png" width="120" alt="Dante Launcher">
</p>

<h1 align="center">Dante Launcher</h1>

<p align="center">
  <b>Your emulator, PC, Recomp and other-store games inside Steam, as if they were real Steam games.</b><br>
  Native game pages, achievements, overlay toasts, themes and plugins — with a clean Dante experience built on Taiga Launcher.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.3-blue?style=for-the-badge" alt="Version 1.0.3">
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=for-the-badge&logo=windows" alt="Windows 10/11">
  <img src="https://img.shields.io/badge/license-Apache%202.0-green?style=for-the-badge" alt="Apache 2.0">
  <img src="https://img.shields.io/badge/languages-5-purple?style=for-the-badge" alt="5 languages">
</p>

<p align="center">
  <b>English</b> ·
  <a href="README.pt-BR.md">Português (Brasil)</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a>
</p>

<p align="center">
  <a href="https://github.com/eisora08/dante-launcher/releases/latest"><img src="https://img.shields.io/github/v/release/eisora08/dante-launcher?style=for-the-badge&label=Latest%20release" alt="Latest release"></a>
  <a href="https://github.com/eisora08/dante-launcher/issues"><img src="https://img.shields.io/badge/issues-report%20a%20bug-red?style=for-the-badge" alt="Issues"></a>
</p>

> [!NOTE]
> **Dante Launcher** is a modified, unofficial fork of **Taiga Launcher** by **GabrielTaiga**, maintained by **eisora08**.
> Taiga Launcher is distributed under the Apache License 2.0; the original credits, notices and license remain preserved.
> Dante Launcher is not affiliated with or endorsed by the Taiga Launcher project.

---

## ✨ Highlights

| | |
|---|---|
| 🎮 **Everything in one Steam library** | PSP, PS2, PS3, Switch, retro consoles, Epic, GOG, Xbox, EA, Ubisoft, Riot, loose PC games, console ports and Recomp releases — all inside Steam. |
| 📄 **Real Steam game pages** | Cover, hero, logo, icon, description, news, playtime and game metadata instead of an empty shortcut. |
| 🏆 **Native achievements experience** | Library summary, detailed modal, hover tooltips, rare glow, perfect 100% header and Post-Game Summary using Steam's native UI language. |
| 🎨 **Overlay, presets & sounds** | Native or custom notification modes, animated achievement cards, session start/end cards, selectable presets and notification sounds. |
| 🧩 **Recomp & custom achievements** | Recomp catalog, install/uninstall flow, release history, duplicate-version guard and custom achievement loading with icons and progress. |
| 🧱 **Themes & LumaForge plugins** | Native Steam theme section, built-in **Glass Dawn** recommended theme, source links and a plugin panel with per-feature switches. |
| ⚙️ **Startup modes & source badges** | Launch with the window, start in tray with overlay, or run integration-only. Collection cards clearly show Steam, Epic or Windows sources. |
| 🚀 **Performance & stability** | Faster NativeGameLink startup, reduced background polling, less list rerendering, safer JSON persistence and optimized achievement cache writes. |

---

## 📸 Screenshots

### Steam integration

<p align="center"><i>Steam profile integration: a complete non-Steam game page.</i></p>
<p align="center">
  <img src="docs/screenshots/profile-integration.png" alt="Dante Launcher integrated into the Steam profile" width="100%">
</p>

<p align="center"><i>Repack support with native Steam styling.</i></p>

<p align="center">
  <img src="docs/screenshots/repack-integration.png" alt="Repack integration in Dante Launcher" width="100%">
</p>

<p align="center"><i>Reference view: the same library page without Dante integration.</i></p>

<p align="center">
  <img src="docs/screenshots/without-integration.png" alt="Game page without integration" width="100%">
</p>


### Achievements, overlay and toasts

| | |
|---|---|
| <img src="docs/screenshots/achievements-recomp.png" alt="Recomp achievements" width="100%"> | <img src="docs/screenshots/achievements-repack.png" alt="Repack achievements" width="100%"> |
| **Achievements for Recomp games** | **Achievements for repacks** |
| <img src="docs/screenshots/achievement-toast.png" alt="Achievement toast notification" width="100%"> | <img src="docs/screenshots/overlay.png" alt="Achievement overlay" width="100%"> |
| **Achievement toast notification** | **Achievement overlay** |

### Recomp workflow

<p align="center">
  <img src="docs/screenshots/recomp-overview.png" alt="Recomp overview" width="100%">
</p>

<p align="center"><i>Recomp catalog and library overview.</i></p>

<table>
<tr>
<td><img src="docs/screenshots/recomp-flow-1.png" alt="Recomp flow step 1" width="100%"></td>
<td><img src="docs/screenshots/recomp-flow-2.png" alt="Recomp flow step 2" width="100%"></td>
</tr>
<tr>
<td><img src="docs/screenshots/recomp-flow-3.png" alt="Recomp flow step 3" width="100%"></td>
<td><img src="docs/screenshots/recomp-flow-4.png" alt="Recomp flow step 4" width="100%"></td>
</tr>
<tr>
<td><img src="docs/screenshots/recomp-flow-5.png" alt="Recomp flow step 5" width="100%"></td>
<td><img src="docs/screenshots/recomp-flow-6.png" alt="Recomp flow step 6" width="100%"></td>
</tr>
<tr>
<td><img src="docs/screenshots/recomp-flow-7.png" alt="Recomp flow step 7" width="100%"></td>
<td><img src="docs/screenshots/recomp-flow-8.png" alt="Recomp flow step 8" width="100%"></td>
</tr>
</table>

<p align="center">
  <img src="docs/screenshots/recomp-extra.png" alt="Additional Recomp view" width="100%">
</p>

<p align="center"><i>Additional Recomp library and details view.</i></p>

### Themes and LumaForge plugins

| | |
|---|---|
| <img src="docs/screenshots/steam-themes.png" alt="Steam themes section" width="100%"> | <img src="docs/screenshots/lumaforge-plugins.png" alt="LumaForge plugins panel" width="100%"> |
| **Steam themes section** | **LumaForge plugins panel** |

---

## 🆕 What Dante Launcher adds over Taiga Launcher

Dante Launcher keeps the core Taiga idea — bringing emulator, PC and other-store games into Steam — and adds:

- **Recomp library flow**: catalog browsing, detailed release pages, install/uninstall, release history, installer assets, ZIP64 extraction, duplicate-version protection and a safe exe repoint.
- **Custom achievement system**: custom achievement loader with catalog, icons and `progress.txt` support, plus merged Steam global percentages for repack achievement lists.
- **Native Steam UI parity**: native markup and classes for link bars, game details, install buttons, library achievements summary, detailed modal, rare/glow states, perfect 100% header and Post-Game Summary.
- **Achievement overlay upgrades**: Xbox 360 v2 and other card presets, selectable sounds, native/custom modes, custom notification stacking and session start/end cards.
- **Native Steam session detection**: detects official Steam sessions and shows unlock/session notifications for supported games.
- **Themes improvements**: built-in **Glass Dawn** recommended catalog entry, theme preview/source links, recommended markers and preserved Apache/Taiga credits.
- **LumaForge plugin panel**: optional plugin integration with per-feature switches so users can disable anything they do not need.
- **Startup modes**: window, tray with background integration/overlay, or headless integration-only launch (`--tray` / `--hidden`).
- **Source badges**: visual Steam / Epic / Windows badges on collection cards based on exposed state metadata.
- **Stability & performance**: safer JSON writes and recovery, background polling reductions, early NativeGameLink injection, deferred heavy UI work, cached unchanged achievement files and fewer unnecessary backups.
- **Dante branding & UX**: new logo and identity, Portuguese/Spanish/English/French/German UI coverage, popover fixes, editable playtime and responsive settings.

---

## 📦 Installation

1. Download the latest release from the **[Releases page](https://github.com/eisora08/dante-launcher/releases/latest)**.
2. Extract the full archive to any folder, for example `C:\Program Files\Dante Launcher`.
3. Keep `Dante Launcher.exe` together with all included files.
4. Run `Dante Launcher.exe`. The app is portable; your data is stored separately.

**Requirements:** Windows 10 or 11 (64-bit) and Steam installed. No API keys are required for artwork or metadata.
Node.js 22+ is only needed if you want to run or build the source locally.

### Data and updates

- User data: `%LOCALAPPDATA%\Dante Launcher`
- Logs: `%LOCALAPPDATA%\Dante Launcher\logs`
- Updates: use the built-in updater. Releases are published on GitHub under `eisora08/dante-launcher`.
- You can move or replace the program folder without losing your data.

---

## 🧩 Optional LumaForge plugins

Dante Launcher works without external plugins, but for the **best experience** we recommend installing:

- **LumaForge CDP Proxy**
- **steam-store-helper**

These plugins enable deeper Steam integration and library features. They are optional: you can install only the ones you want and **disable individual features** from the plugin configuration panel at any time.

> LumaForge plugins are part of the LumaForge ecosystem, maintained by eisora08, and remain optional.

### What the LumaForge integration adds

| | |
|---|---|
| <img src="docs/screenshots/lumaforge/lumaforge-integration.jpg" alt="LumaForge Lua scripts panel inside the Steam store" width="100%"> | <img src="docs/screenshots/lumaforge/lumaforge-fixes.jpg" alt="LumaForge game fixes modal" width="100%"> |
| **Lua scripts inside Steam** — browse, install and pin Lua scripts, and add games with the “Add via LumaForge” button. | **Game fixes** — apply and manage fixes for compatible Lua games from the panel. |
| <img src="docs/screenshots/lumaforge/cloudsave-integration.jpg" alt="Cloud saves integration with CloudRedirect" width="100%"> | <img src="docs/screenshots/lumaforge/lumaforge-version-manage.jpg" alt="LumaForge version management" width="100%"> |
| **Cloud saves** — sync Lua game saves with Google Drive through CloudRedirect, plus achievements and playtime stats. | **Version control** — download, upload or switch the version of a Lua game from Steam. |
| <img src="docs/screenshots/lumaforge/recomp-catalog-integration.jpg" alt="Recomp catalog integrated into the Steam store" width="100%"> | <img src="docs/screenshots/lumaforge/achievements-profile.jpg" alt="Achievements and activity on the Steam profile" width="100%"> |
| **Recomp catalog in the Steam store** — browse the catalog inside the store and open full game pages with versions and downloads. | **Profile achievements and activity** — integrated games show achievements and recent activity on your Steam profile. |
| <img src="docs/screenshots/lumaforge/lua-downloader-modal.jpg" alt="LumaForge Lua script downloader modal" width="100%"> | <img src="docs/screenshots/lumaforge/recomp-game-details.jpg" alt="Recomp game page inside Steam" width="100%"> |
| **Lua script downloader** — pick a provider and download a game's Lua package from a Steam modal, with status, limits and automatic manifest fetching. | **Recomp game pages** — full Steam pages for Recomp games with cover, media, versions, requirements and install or update actions. |
| <img src="docs/screenshots/lumaforge/recent-activity-profile.jpg" alt="Recent activity on the Steam profile" width="100%"> | |
| **Recent activity on your profile** — recent activity from integrated games shows on your Steam profile like native games. | |

---

## 🎨 Themes notice

- Steam themes remain the property of their respective authors. Dante Launcher does not claim ownership over them.
- The **Glass Dawn** theme catalog entry is an independent fork of **Glass Dusk by Yareli**, maintained by `eisora08`.
- The theme catalog provides previews and links to the original source repositories.
- Theme compatibility and installation are optional features; you can disable or uninstall themes at any time.

---

## 🧠 Recomp notice

Recomp releases and patches are integration projects for games you already own. **Dante Launcher does not include original game copies, ROMs, ISOs, licenses or copyrighted game content.** To play a Recomp game, you must own a legal original copy of the game and provide it yourself. Dante only helps with metadata, installation workflow and Steam integration.

---

## ⚖️ Educational purpose and legal disclaimer

Dante Launcher is an **educational and personal-integration project**. It is intended for managing legally owned games, emulators, ports and metadata inside a personal Steam library.

- **We do not support, promote or condone piracy.**
- We do not distribute games, ROMs, ISOs, product keys, account credentials or copyrighted assets.
- You are responsible for owning the legal right to use any game, emulator, BIOS, firmware or content you add.
- Emulators, metadata services, stores and themes belong to their respective owners and keep their own terms and licenses.
- Dante Launcher and Taiga Launcher are not affiliated with Valve, Sony, Microsoft, Epic Games, GOG, Nintendo, SteamGridDB, Twitch/IGDB, RetroAchievements, Exophase or any other service mentioned here.

---

## 🧾 Credits and license

- **Dante Launcher** — fork maintained by **eisora08** and contributors. Copyright 2026.
- **Taiga Launcher** — original project by **Taiga (GabrielTaiga)**, licensed under Apache 2.0. This fork preserves the original `NOTICE`, `LICENSE`, credits and third-party notices.
- **NativeGameLink for Steam 4.0.3** — David Miranda (Davidjarod11), MIT License.
- **Achievements** — JokerVerse ([PSerban93/Achievements](https://github.com/PSerban93/Achievements)), MIT License. Overlay achievement-card presets and notification sounds are adapted from this project.
- **Glass Dusk** — Yareli. **Glass Dawn** — fork by eisora08.
- **Electron** — MIT License; **Chromium** — various licenses; fonts and other components are listed in `NOTICE` and `resources/app/THIRD-PARTY-NOTICES.md`.

**License:** Apache License 2.0 — see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). Modified versions must preserve attribution and state that they were changed.

<p align="center">
  <b>Dante Launcher</b> · built on the Taiga Launcher foundation · made for a cleaner Steam library.
</p>
