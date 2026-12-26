<h1 align="center">
  <img src="./public/icons/icon128.png" alt="" width="64" height="64"><br>
  Twitch Alternate Player
</h1>

<p align="center"><strong>A customizable Twitch viewing experience for Chrome and Edge.</strong><br>Free, open source, and built for viewers who want more control.</p>

<p align="center">
  <a href="https://github.com/Allrounder687/Twitch-Alternate-Player/stargazers"><img src="https://img.shields.io/github/stars/Allrounder687/Twitch-Alternate-Player?style=for-the-badge&amp;logo=github&amp;color=8b5cf6" alt="GitHub stars"></a>
  <a href="https://github.com/Allrounder687/Twitch-Alternate-Player/releases/latest"><img src="https://img.shields.io/github/v/release/Allrounder687/Twitch-Alternate-Player?style=for-the-badge&amp;label=release&amp;color=8b5cf6" alt="Latest release"></a>
  <a href="https://github.com/Allrounder687/Twitch-Alternate-Player/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/Allrounder687/Twitch-Alternate-Player/release.yml?style=for-the-badge&amp;label=release%20CI" alt="Release workflow status"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-24a148?style=for-the-badge" alt="MIT license"></a>
</p>

<p align="center">
  <img src="./docs/assets/multiview-hero.svg" alt="Illustration of four streams in a grid with one selected audio source" width="100%">
</p>

<p align="center">
  <a href="https://github.com/Allrounder687/Twitch-Alternate-Player/releases/latest"><strong>Download latest release</strong></a>
  &nbsp;·&nbsp;
  <a href="https://youtu.be/MqxYGl09qfc">Watch the demo</a>
  &nbsp;·&nbsp;
  <a href="#installation">Installation</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Allrounder687/Twitch-Alternate-Player/issues">Get help</a>
</p>

> [!NOTE]
> This is an independent Manifest V3 extension, not affiliated with Twitch. It is installed manually as an unpacked extension; there is no Chrome Web Store listing yet.

## Why Alternate Player?

Tournaments, co-streams, different perspectives on the same event: watching Twitch doesn't have to mean juggling a pile of tabs. Alternate Player puts multiple streams, a customizable playback experience and chat controls into one browser-based player.

| Experience | What you get |
| --- | --- |
| **Multi-view** | An adaptive grid of up to four streams, with individual play/pause and volume controls. |
| **Exclusive audio focus** | Select a stream with keys `1`–`4` or click a tile. Only the selected audio source is unmuted. |
| **Custom chat** | Read-only IRC chat with native Twitch emotes, 7TV, BetterTTV and FrankerFaceZ; mention highlighting, adjustable font size and spacing. |
| **Make it yours** | Four themes, custom accent colors, layout presets, latency and quality options. |
| **Flexible playback** | HLS playback, audio-only options where available, and a detached pop-out player. |

<details>
<summary><strong>Watch the original product demo</strong></summary>

[![Twitch Alternate Player demo video thumbnail](https://img.youtube.com/vi/MqxYGl09qfc/maxresdefault.jpg)](https://youtu.be/MqxYGl09qfc)

[Open the demo on YouTube](https://youtu.be/MqxYGl09qfc)

</details>

## Installation

### Download the extension

1. Download the ZIP from the [latest GitHub release](https://github.com/Allrounder687/Twitch-Alternate-Player/releases/latest) and extract it to a permanent folder.
2. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge.
3. Enable **Developer mode**, select **Load unpacked**, and choose the extracted folder containing `manifest.json`.
4. Open a Twitch channel and enable the alternate player using the toolbar popup or the **Alt Player** control.

**Already installed?** Replace the files in your existing unpacked extension folder with the new ZIP contents, then click **Reload** on the extension card. Keeping the same folder preserves the extension ID and saved settings.

### Build from source

Use Node.js 20+ and a Chromium-based browser.

```bash
git clone https://github.com/Allrounder687/Twitch-Alternate-Player.git
cd Twitch-Alternate-Player
npm ci
npm run typecheck
npm run build
npm run verify-package
```

Load the generated `dist/` folder as an unpacked extension using the same instructions above.

## Player and chat

**Playback** · Select the available quality levels from the stream, choose Ultra Low, Balanced or Stable latency, and use the pop-out player or audio-only mode where supported.

**Chat** · Toggle providers individually (BTTV, FFZ, 7TV), highlight mentions and customize text size or spacing. The multi-stream grid prioritizes video; use the single-stream layout for the chat sidebar.

**Appearance**

| Theme | Purpose |
| --- | --- |
| Dark | Familiar low-light viewing |
| Light | A brighter everyday layout |
| OLED Black | True black background |
| High Contrast | Increased visual contrast |

Layout presets include Balanced, Minimalist, Chat Focused and Theater. Settings persist in browser storage, with support for existing channel-specific quality and volume overrides.

**Optional tools** · Predictions, polls, drops and moderation controls are available in the player. Authenticated moderation requires your own Twitch Developer app Client ID and an authorized account. The latest release QA does not cover live moderation actions.

## Keyboard shortcuts

| Key | Action |
| :---: | --- |
| `Space` | Play / pause |
| `M` | Mute |
| `F` | Fullscreen |
| `T` | Theater mode |
| `C` | Cycle layout presets |
| `J` / `L` | Seek backward / forward 10 seconds, where supported |
| `↑` / `↓` | Volume up / down |
| `1`–`4` | Select audio focus across streams |

## Release quality

The [latest release](https://github.com/Allrounder687/Twitch-Alternate-Player/releases/latest) is built from the tagged source by GitHub Actions. Builds check TypeScript, the manifest version, the required bundle files and license notices before publishing.

The v2.0.1 release was downloaded and verified again after publication. Offline Chromium tests covered:

- Four synthetic HLS streams playing together and exclusive audio focus on keys 1–4.
- Removing the selected stream, channel navigation, and mocked chat/emote rendering.
- Same-folder upgrades from v2.0.0 with saved preferences and extension identity preserved.

These checks use synthetic video and mocked services. Actual Twitch service availability, real third-party emote availability and authenticated moderation are not covered. See the [QA instructions](./docs/release-qa.md) and [release notes](https://github.com/Allrounder687/Twitch-Alternate-Player/releases/latest).

## Privacy and permissions

The extension runs in the browser using direct connections to Twitch, its media delivery infrastructure, and enabled emote providers. There is no author-operated account server or analytics service in the current source. The extension stores preferences using Chrome storage (which may sync through your browser account); optional authorization data is stored locally. A locally generated device identifier is used in requests to Twitch.

| Permission | Purpose |
| --- | --- |
| Storage | Save player, theme and channel preferences |
| Tabs / activeTab / scripting | Integrate the alternate player into Twitch tabs |
| Identity | Optional OAuth flow for account-authorized tools |
| Host access | Twitch playback, chat, media CDNs and selected emote APIs |

The complete [manifest](./public/manifest.json) lists the requested permissions and hosts. Inspect the source before installing a sideloaded extension, and raise permission questions in [Issues](https://github.com/Allrounder687/Twitch-Alternate-Player/issues).

## Development

<p>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/React%2018-20232A?logo=react&amp;logoColor=61DAFB" alt="React 18">
  <img src="https://img.shields.io/badge/Webpack-2B3A42?logo=webpack&amp;logoColor=8DD6F9" alt="Webpack">
  <img src="https://img.shields.io/badge/hls.js-FF6B35" alt="hls.js">
  <img src="https://img.shields.io/badge/Manifest%20V3-635BFF" alt="Manifest V3">
</p>

```bash
npm run dev          # watch mode
npm run typecheck    # TypeScript checks
npm run build        # production bundle
npm run verify-package
npm audit --omit=dev
```

| Path | Responsibility |
| --- | --- |
| `src/background/` | MV3 service worker, messaging, OAuth and stream-token cache |
| `src/content/player/` | HLS player, chat, theme engine, multi-stream manager and controls |
| `src/popup/` | React settings popup |
| `src/popout/` | Detached player |
| `scripts/` | Package verification and offline smoke test |

Reload the unpacked extension after service-worker changes; refresh the Twitch tab for content-script changes. The [release QA guide](./docs/release-qa.md) describes the browser test and packaging process.

## Contributing

Contributions and thoughtful feedback are welcome, especially around playback stability, multiview, accessibility, chat performance, translations and theme presets.

- Read the [contributing guide](./CONTRIBUTING.md).
- Browse [open issues](https://github.com/Allrounder687/Twitch-Alternate-Player/issues) or [start a discussion in a new issue](https://github.com/Allrounder687/Twitch-Alternate-Player/issues/new).
- If Alternate Player is useful, [star the repository](https://github.com/Allrounder687/Twitch-Alternate-Player). Stars help others discover the project.

---

<p align="center"><strong>Built by Syed Faisal Majeed · FaiXal Builds</strong><br>
Independent Indian solo developer · <a href="./LICENSE">MIT License</a> © 2026</p>
