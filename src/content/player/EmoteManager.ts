/**
 * Manages BetterTTV, FrankerFaceZ, and 7TV emotes.
 * Fetches global + channel emotes and provides word-based replacement.
 * Supports per-provider toggles via storage.
 */

import { TWITCH_CLIENT_ID } from '../../background/twitch-api';

interface BTTVEmote {
  id: string;
  code: string;
  imageType: string;
}

interface FFZEmoteSet {
  emoticons: Array<{
    id: number;
    name: string;
    urls: Record<string, string>;
  }>;
}

interface SevenTVEmote {
  id: string;
  name: string;
  data?: {
    host?: {
      url: string;
      files: Array<{ name: string; format: string }>;
    };
  };
}

export interface EmoteProviders {
  bttv: boolean;
  ffz: boolean;
  seventv: boolean;
}

export class EmoteManager {
  // code -> { url, provider }
  private emoteMap = new Map<string, { url: string; provider: 'bttv' | 'ffz' | 'seventv' }>();
  private loaded = false;
  private providers: EmoteProviders = { bttv: true, ffz: true, seventv: true };
  private userIdCache = new Map<string, string>();

  setProviders(providers: EmoteProviders): void {
    this.providers = providers;
  }

  private async resolveTwitchUserId(channel: string): Promise<string | null> {
    const login = channel.toLowerCase();
    if (/^\d+$/.test(login)) return login;
    if (this.userIdCache.has(login)) return this.userIdCache.get(login)!;

    try {
      const res = await fetch('https://gql.twitch.tv/gql', {
        method: 'POST',
        headers: {
          'Client-ID': TWITCH_CLIENT_ID,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: 'query($login: String!) { user(login: $login) { id } }',
          variables: { login },
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const id = data?.data?.user?.id;
      if (id) {
        this.userIdCache.set(login, String(id));
        return String(id);
      }
    } catch {
      // Non-critical
    }
    return null;
  }

  async loadGlobalEmotes(): Promise<void> {
    // Load provider settings first
    try {
      const data = await new Promise<Record<string, any>>((resolve) => {
        chrome.storage.sync.get(['emoteProviders'], (d) => resolve(d));
      });
      if (data.emoteProviders) {
        this.providers = data.emoteProviders;
      }
    } catch {
      // Use defaults
    }

    const fetches: Promise<void>[] = [];
    if (this.providers.bttv) fetches.push(this.fetchBTTVGlobal());
    if (this.providers.ffz) fetches.push(this.fetchFFZGlobal());
    if (this.providers.seventv) fetches.push(this.fetch7TVGlobal());
    await Promise.allSettled(fetches);
    this.loaded = true;
  }

  async loadChannelEmotes(channel: string): Promise<void> {
    const userId = (this.providers.bttv || this.providers.seventv)
      ? await this.resolveTwitchUserId(channel)
      : null;

    const fetches: Promise<void>[] = [];
    if (this.providers.bttv && userId) fetches.push(this.fetchBTTVChannel(userId));
    if (this.providers.ffz) fetches.push(this.fetchFFZChannel(channel));
    if (this.providers.seventv && userId) fetches.push(this.fetch7TVChannel(userId));
    await Promise.allSettled(fetches);
  }

  private async fetchBTTVGlobal(): Promise<void> {
    try {
      const res = await fetch('https://api.betterttv.net/3/cached/emotes/global');
      if (!res.ok) return;
      const emotes: BTTVEmote[] = await res.json();
      for (const e of emotes) {
        this.emoteMap.set(e.code, { url: `https://cdn.betterttv.net/emote/${e.id}/1x`, provider: 'bttv' });
      }
    } catch {
      // Non-critical
    }
  }

  private async fetchBTTVChannel(userId: string): Promise<void> {
    try {
      // BTTV requires numeric Twitch user ID
      const res = await fetch(`https://api.betterttv.net/3/cached/users/twitch/${encodeURIComponent(userId)}`);
      if (!res.ok) return;
      const data = await res.json();
      const allEmotes = [...(data.channelEmotes || []), ...(data.sharedEmotes || [])];
      for (const e of allEmotes) {
        this.emoteMap.set(e.code, { url: `https://cdn.betterttv.net/emote/${e.id}/1x`, provider: 'bttv' });
      }
    } catch {
      // Non-critical
    }
  }

  private async fetchFFZGlobal(): Promise<void> {
    try {
      const res = await fetch('https://api.frankerfacez.com/v1/set/global');
      if (!res.ok) return;
      const data = await res.json();
      for (const setId of Object.keys(data.sets || {})) {
        const set: FFZEmoteSet = data.sets[setId];
        for (const e of set.emoticons) {
          const url = e.urls['1'] || e.urls['2'] || Object.values(e.urls)[0];
          if (url) {
            this.emoteMap.set(e.name, { url: url.startsWith('//') ? `https:${url}` : url, provider: 'ffz' });
          }
        }
      }
    } catch {
      // Non-critical
    }
  }

  private async fetchFFZChannel(channel: string): Promise<void> {
    try {
      const res = await fetch(`https://api.frankerfacez.com/v1/room/${channel}`);
      if (!res.ok) return;
      const data = await res.json();
      for (const setId of Object.keys(data.sets || {})) {
        const set: FFZEmoteSet = data.sets[setId];
        for (const e of set.emoticons) {
          const url = e.urls['1'] || e.urls['2'] || Object.values(e.urls)[0];
          if (url) {
            this.emoteMap.set(e.name, { url: url.startsWith('//') ? `https:${url}` : url, provider: 'ffz' });
          }
        }
      }
    } catch {
      // Non-critical
    }
  }

  private async fetch7TVGlobal(): Promise<void> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch('https://7tv.io/v3/emote-sets/global', { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) return;
      const data = await res.json();
      const emotes: SevenTVEmote[] = data.emotes || [];
      for (const e of emotes) {
        this.emoteMap.set(e.name, { url: `https://cdn.7tv.app/emote/${e.id}/1x.webp`, provider: 'seventv' });
      }
    } catch {
      // 7TV API can be slow — non-critical
    }
  }

  private async fetch7TVChannel(userId: string): Promise<void> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      // 7TV v3 requires numeric Twitch user ID
      const res = await fetch(`https://7tv.io/v3/users/twitch/${encodeURIComponent(userId)}`, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) return;
      const data = await res.json();
      const emotes: SevenTVEmote[] = data.emote_set?.emotes || [];
      for (const e of emotes) {
        this.emoteMap.set(e.name, { url: `https://cdn.7tv.app/emote/${e.id}/1x.webp`, provider: 'seventv' });
      }
    } catch {
      // Non-critical
    }
  }

  /**
   * Given HTML (possibly containing Twitch emote <img> tags), replace word tokens
   * that match BTTV/FFZ/7TV emote codes with <img> tags.
   * Only replaces emotes from enabled providers.
   */
  replaceEmotesInHtml(html: string): string {
    if (this.emoteMap.size === 0) return html;

    // Split on HTML tags to avoid replacing inside existing <img> tags
    const parts = html.split(/(<[^>]+>)/);
    for (let i = 0; i < parts.length; i++) {
      // Skip HTML tags
      if (parts[i].startsWith('<')) continue;

      // Replace words in text nodes
      parts[i] = parts[i].replace(/\S+/g, (word) => {
        const entry = this.emoteMap.get(word);
        if (entry && this.providers[entry.provider]) {
          const safeWord = word
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
          let safeUrl: string;
          try {
            const url = new URL(entry.url);
            if (url.protocol !== 'https:' || url.username || url.password) return word;
            safeUrl = url.href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
          } catch {
            return word;
          }
          return `<img class="irc-emote" src="${safeUrl}" alt="${safeWord}" title="${safeWord}">`;
        }
        return word;
      });
    }
    return parts.join('');
  }

  hasEmote(code: string): boolean {
    return this.emoteMap.has(code);
  }

  getEmoteUrl(code: string): string | undefined {
    const entry = this.emoteMap.get(code);
    return entry?.url;
  }
}
