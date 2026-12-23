# Twitch Alternate Player

> Watch up to 4 Twitch streams at once, your way — a free, open-source Chrome/Edge extension with a custom player, BTTV/FFZ/7TV chat, themes, layouts and per-channel settings.

[![Watch the demo](https://img.youtube.com/vi/MqxYGl09qfc/maxresdefault.jpg)](https://youtu.be/MqxYGl09qfc)

▶️ **[Watch the demo video](https://youtu.be/MqxYGl09qfc)** · 📦 **[Download the latest release](https://github.com/Allrounder687/Twitch-Alternate-Player/releases/latest)**

![Chrome/Edge](https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-blue?logo=googlechrome&logoColor=white)
![TypeScript](https://img.shields.io/badge/Built%20with-TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/Popup-React%2018-61DAFB?logo=react&logoColor=black)
![hls.js](https://img.shields.io/badge/Streaming-hls.js-FF6600)
[![License: MIT](https://img.shields.io/badge/License-MIT-green)](./LICENSE)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)
[![Latest Release](https://img.shields.io/github/v/release/Allrounder687/Twitch-Alternate-Player?label=latest%20release&color=blueviolet)](https://github.com/Allrounder687/Twitch-Alternate-Player/releases/latest)

> **Not affiliated with Twitch Interactive, Inc.** This is an independent, open-source project by an Indian solo developer. "Twitch" is used descriptively to say what the extension works with.

I'm Syed, an Indian solo developer. Building apps was my lifelong dream — I've built 10 apps so far, and I'm sharing them one by one as **FaiXal Builds**. This extension came from viewer frustration: one stream at a time on tournament days, a fixed layout, chat emotes split across providers, and no theme that suited my screen. So I built the player I wished existed.

---

## Features

### Multi-stream
- Watch up to **4 streams at once** in an auto-adapting grid
- One audio source at a time — click a stream or press **1–4** to switch audio focus
- Per-stream volume and play/pause; sessions persist across reloads

### Custom player
- HLS-based player powered by [hls.js](https://github.com/video-dev/hls.js)
- Quality selection: Auto, 1080p60, 720p60, 480p, 360p, Audio Only
- 3-tier latency control: Ultra Low, Balanced, Stable
- Popout player window with native playback controls

### Custom chat
- IRC chat built from scratch, connecting directly over WebSocket
- **BTTV, FFZ and 7TV emotes**, each provider toggleable independently
- @mention highlighting and XSS-safe rendering
- Chat font size and spacing controls

### Themes & layouts
| Preset | Description |
|---|---|
| Twitch Dark | Default dark theme |
| Twitch Light | Light mode |
| OLED Black | True black for OLED screens |
| High Contrast | Maximum contrast for accessibility |

Plus a custom accent colour, and layout presets: **Balanced**, **Minimalist**, **Chat Focused**, **Theater**.

### Per-channel settings
Quality, volume, latency and layout are saved per channel and override your global defaults. Reset any channel to defaults from the popup.

### Channel events & mod tools
- Predictions, Polls and Drops panel
- In-player moderation panel for channels you moderate (uses your own Twitch Developer app Client ID via the Helix API)

### Keyboard shortcuts
| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `M` | Toggle Mute |
| `F` | Toggle Fullscreen |
| `T` | Toggle Theater mode |
| `C` | Cycle layout presets |
| `J` / `L` | Seek −10s / +10s |
| `↑` / `↓` | Volume up / down |
| `1`–`4` | Switch audio focus in multi-stream |

---

## How it compares

| | Default Twitch player | Twitch Alternate Player |
|---|---|---|
| Streams at once | 1 | Up to 4 in a grid |
| Layout | Fixed | 4 presets + resizable chat |
| Chat emotes | Twitch only | Twitch + BTTV + FFZ + 7TV |
| Themes | Dark / Light | Dark, Light, OLED Black, High Contrast + accent colour |
| Settings memory | Global | Per-channel quality, volume, latency, layout |
| Latency control | On/off | 3 tiers |
| Popout player | Theatre/fullscreen | Detached popout window |

---

## Installation

> **Honest limitation:** this extension is not on the Chrome Web Store yet, so installation is side-load. The full source is here for you to inspect first — that's the point of open source.

### Option 1: Pre-built release (recommended)
1. Go to the **[Releases page](https://github.com/Allrounder687/Twitch-Alternate-Player/releases/latest)** and download the `.zip` under **Assets**
2. Extract the zip to any folder
3. Open `chrome://extensions/` (Chrome) or `edge://extensions/` (Edge)
4. Enable **Developer Mode** (toggle, top-right)
5. Click **Load unpacked** and select the extracted folder
6. Click the toolbar icon, enter a channel name, and enable the player

### Option 2: Build from source
Prerequisites: Node.js ≥ 18, Chrome or Edge.

```bash
git clone https://github.com/Allrounder687/Twitch-Alternate-Player.git
cd Twitch-Alternate-Player
npm install
npm run build
```

Then follow steps 3–6 above, selecting the `dist/` folder.

### Updating
Download the new release zip, extract it over your existing folder, then click the refresh icon on the extension card at `chrome://extensions/`.

---

## Privacy

- **Local-only.** No servers, no proxies, no analytics. The extension runs entirely in your browser.
- Settings are stored in `chrome.storage` on your own machine/account.
- Chat connects directly from your browser to Twitch IRC; emotes load from the BTTV/FFZ/7TV APIs.
- Mod tools and Polls/Drops use OAuth with **your own** Twitch Developer app Client ID — no credentials are shared with the author.
- Don't take my word for it: read the source. Issues and questions about permissions are welcome.

---

## Development

```bash
npm run dev   # watch mode, auto-rebuilds on change
```

Load the `dist/` folder as an unpacked extension. Background service-worker changes need a full extension reload; content-script changes only need a Twitch tab reload.

Pushing a version tag triggers GitHub Actions to build and attach the zip to a new release:

```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```

### Architecture
Manifest V3 extension, TypeScript + Webpack, React 18 popup:

- `src/background/` — MV3 service worker: message handling, OAuth proxy, stream-token cache
- `src/content/player/` — custom HLS player, IRC chat, emote manager, multi-stream grid, themes, layouts, mod tools
- `src/popup/` — React settings UI
- `src/popout/` — standalone popout player window

### Tech stack
TypeScript 5 · Webpack 5 · React 18 · hls.js 1.7 · Chrome MV3 · Twitch IRC over WebSocket · Twitch Helix API · BTTV/FFZ/7TV APIs

---

## Contributing

Contributions are welcome — bug fixes, theme presets, layouts, tests, i18n and docs especially. See [CONTRIBUTING.md](./CONTRIBUTING.md) and issues labelled [`good first issue`](../../issues?q=is%3Aopen+label%3A%22good+first+issue%22).

Feedback on multi-stream layout and chat performance on busy channels is especially valuable — open an issue and tell me what broke or what you'd want next.

## Suggested repo topics

`twitch` · `chrome-extension` · `edge-extension` · `manifest-v3` · `multistream` · `hls` · `bttv` · `7tv` · `ffz` · `open-source`

## License

[MIT](./LICENSE) © 2026 Syed Faisal Majeed

---

*Built by Syed (FaiXal Builds), an Indian solo developer. Not affiliated with Twitch Interactive, Inc.*
