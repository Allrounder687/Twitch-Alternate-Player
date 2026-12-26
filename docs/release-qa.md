# Release QA

For a release candidate, run `npm ci`, `npm run typecheck`, `npm run build`, `npm run verify-package` and `npm audit --omit=dev`. The release workflow verifies the package version, entry points, and license files before zipping.

The offline browser regression requires Python Playwright, FFmpeg and a Chromium/Chrome for Testing executable. Run:

`python scripts/smoke-release.py --chromium /path/to/chromium`

It starts a fresh disposable browser profile, generates a synthetic silent HLS test pattern, blocks live network access, mocks the anonymous token and IRC responses, and tests startup, four playing video tiles, exclusive keyboard audio focus, tile removal, channel navigation, escaped chat content and emotes. Developer mode is enabled only in the temporary test profile. It never uses your normal browser profile or Twitch account.

For an upgrade test, load the old release ZIP into a separate disposable developer-mode profile. Set a distinctive volume and per-channel preference, overwrite its existing unpacked extension directory with the candidate's files, and reload it in the extension manager. Check the extension ID, manifest version, preferences and identity redirect URL.

These tests use fixtures, not live services. Live Twitch availability, third-party emote providers and authenticated moderator actions are not covered.
