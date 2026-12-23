import { getStreamToken, getStreamUrl } from './twitch-api';
import { migrateSettings } from '../content/player/ChannelSettings';

// ── MV3: onMessage MUST be registered synchronously at the top level ──
// Stream URL Cache for pre-fetching
const streamCache = new Map<string, { url: string; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'PLAYER_CLOSED') {
    chrome.storage.sync.set({ isEnabled: false });
    updateExtensionIcon(false);
    sendResponse();
    return false;
  }

  if (message.action === 'PREFETCH_STREAM') {
    const streamer = message.streamerName;
    if (
      streamCache.has(streamer) &&
      Date.now() - streamCache.get(streamer)!.timestamp < CACHE_TTL
    ) {
      sendResponse({ status: 'already_cached' });
      return false;
    }

    getStreamToken(streamer)
      .then((token) => {
        if (token) {
          const url = getStreamUrl(streamer, token);
          streamCache.set(streamer, { url, timestamp: Date.now() });
          sendResponse({ status: 'prefetched' });
        } else {
          sendResponse({ error: 'failed' });
        }
      })
      .catch((err) => {
        console.error('[Background] Prefetch error:', err?.message || String(err));
        sendResponse({ error: 'failed' });
      });

    return true; // Keep channel open for async
  }

  if (message.action === 'GET_STREAM_URL') {
    const streamer = message.streamerName;

    // Check Cache first
    if (
      streamCache.has(streamer) &&
      Date.now() - streamCache.get(streamer)!.timestamp < CACHE_TTL
    ) {
      const cached = streamCache.get(streamer)!;
      sendResponse({ url: cached.url });
      return false;
    }

    getStreamToken(streamer)
      .then((token) => {
        if (token) {
          const url = getStreamUrl(streamer, token);
          streamCache.set(streamer, { url, timestamp: Date.now() });
          sendResponse({ url });
        } else {
          sendResponse({
            error: 'Failed to get stream token. Make sure the streamer is live.',
          });
        }
      })
      .catch((err) => {
        console.error('[Background] GET_STREAM_URL error:', err?.message || String(err));
        sendResponse({ error: err?.message || 'Unknown error fetching stream' });
      });
    return true;
  }

  if (message.action === 'OPEN_POPOUT') {
    const popoutUrl = chrome.runtime.getURL(`popout.html?channel=${encodeURIComponent(message.channel)}`);
    chrome.windows.create({
      url: popoutUrl,
      type: 'popup',
      width: 640,
      height: 360,
      focused: true,
    });
    sendResponse({ status: 'opened' });
    return false;
  }

  if (message.action === 'GET_OAUTH_REDIRECT_URL') {
    const redirectUrl = chrome.identity?.getRedirectURL?.() || '';
    sendResponse({ redirectUrl });
    return false;
  }

  if (message.action === 'LAUNCH_OAUTH') {
    const { authUrl } = message;
    if (!chrome.identity?.launchWebAuthFlow) {
      sendResponse({ error: 'chrome.identity API not available' });
      return false;
    }
    chrome.identity.launchWebAuthFlow(
      { url: authUrl, interactive: true },
      (responseUrl) => {
        if (chrome.runtime.lastError || !responseUrl) {
          sendResponse({ error: chrome.runtime.lastError?.message || 'OAuth failed or was cancelled' });
        } else {
          sendResponse({ responseUrl });
        }
      }
    );
    return true; // Keep channel open for async
  }

  if (message.action === 'GET_STREAM_URL_FRESH') {
    const streamer = message.streamerName;
    const playerType = message.playerType || 'popout';
    streamCache.delete(streamer);
    getStreamToken(streamer, playerType)
      .then((token) => {
        if (token) {
          const url = getStreamUrl(streamer, token);
          streamCache.set(streamer, { url, timestamp: Date.now() });
          sendResponse({ url });
        } else {
          sendResponse({ error: 'Failed to get stream token.' });
        }
      })
      .catch((err) => {
        console.error('[Background] GET_STREAM_URL_FRESH error:', err?.message || String(err));
        sendResponse({ error: err?.message || 'Unknown error fetching stream' });
      });
    return true;
  }

  // Fallback for any other messages
  sendResponse();
  return false;
});

// Listen for installation or update
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.sync.set({
      isEnabled: false,
      streamerName: '',
      volume: 50,
      quality: 'auto',
      latencyMode: 'balanced',
      chatEnabled: true,
      emoteProviders: { bttv: true, ffz: true, seventv: true },
      autoClaimPoints: true,
      twitchUsername: '',
      showAdNotifications: true,
      layout: 'balanced',
      theme: { preset: 'twitch-dark', custom: {} },
      multiStreams: [],
    });

    chrome.tabs.create({ url: 'popup.html' });
  }

  // Run migration on install or update
  migrateSettings();
});

// Update the extension icon based on the enabled/disabled state
function updateExtensionIcon(isEnabled: boolean) {
  const iconPath = isEnabled ? 'icons/icon48.png' : 'icons/icon48-gray.png';
  chrome.action.setIcon({ path: iconPath });
}

// content.js is already injected via manifest.json content_scripts on *://*.twitch.tv/*
// (removing duplicate chrome.tabs.onUpdated executeScript injection)

// Initialize the extension icon state
chrome.storage.sync.get(['isEnabled'], (data) => {
  updateExtensionIcon(data.isEnabled || false);
});
