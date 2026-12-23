import Hls from 'hls.js';

const params = new URLSearchParams(window.location.search);
const channel = params.get('channel') || '';
document.title = `${channel || 'Stream'} — Pop-Out Player`;

const video = document.getElementById('video') as HTMLVideoElement;
const loader = document.getElementById('loader') as HTMLElement;
const error = document.getElementById('error') as HTMLElement;

if (!channel) {
  loader.classList.add('hidden');
  error.textContent = 'No channel specified.';
  error.classList.add('active');
} else {
  chrome.runtime.sendMessage({ action: 'GET_STREAM_URL', streamerName: channel }, (response) => {
    if (chrome.runtime.lastError || !response || response.error) {
      loader.classList.add('hidden');
      error.textContent = response?.error || 'Failed to get stream URL';
      error.classList.add('active');
      return;
    }
    loadStream(response.url);
  });
}

let activeHls: Hls | null = null;
let lastAdFallbackAt = 0;
const STITCHED_AD_RE = /CLASS="twitch-stitched-ad"|CLASS="twitch-ad-quartile"|ID="stitched-ad-/i;

window.addEventListener('beforeunload', () => {
  if (activeHls) {
    activeHls.destroy();
    activeHls = null;
  }
});

function loadStream(url: string) {
  if (activeHls) {
    activeHls.destroy();
    activeHls = null;
  }

  let currentUrl = url;

  if (Hls.isSupported()) {
    class AdAwarePlaylistLoader extends Hls.DefaultConfig.loader {
      constructor(config: any) {
        super(config);
        const load = this.load.bind(this);
        this.load = function (...args: any[]) {
          const callbacks = args[2];
          if (callbacks?.onSuccess) {
            const onSuccess = callbacks.onSuccess;
            callbacks.onSuccess = function (response: any, stats: any, context: any, networkDetails: any) {
              if (response.data && typeof response.data === 'string') {
                if (response.data.includes('#EXT-X-TWITCH-AD')) {
                  response.data = response.data.replace(/#EXT-X-TWITCH-AD.*?\n.*?\n/g, '');
                } else if (STITCHED_AD_RE.test(response.data)) {
                  const now = Date.now();
                  if (now - lastAdFallbackAt > 30_000) {
                    lastAdFallbackAt = now;
                    chrome.runtime.sendMessage(
                      { action: 'GET_STREAM_URL_FRESH', streamerName: channel, playerType: 'popout' },
                      (res) => {
                        if (!chrome.runtime.lastError && res?.url && activeHls && res.url !== currentUrl) {
                          currentUrl = res.url;
                          activeHls.loadSource(res.url);
                        }
                      }
                    );
                  }
                }
              }
              onSuccess(response, stats, context, networkDetails);
            };
          }
          // @ts-ignore
          load(...args);
        };
      }
    }

    const hls = new Hls({
      pLoader: AdAwarePlaylistLoader as any,
      liveSyncDurationCount: 3,
      liveMaxLatencyDurationCount: 8,
      lowLatencyMode: true,
      maxLiveSyncPlaybackRate: 1.2,
      backBufferLength: 30,
    });
    activeHls = hls;
    hls.loadSource(url);
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
      loader.classList.add('hidden');
      let highest = -1, maxH = 0;
      data.levels.forEach((l, i) => { if (l.height > maxH) { maxH = l.height; highest = i; } });
      if (highest !== -1) { hls.startLevel = highest; hls.nextLoadLevel = highest; }
      const tryPlay = () => {
        video.play().catch((err) => {
          if (err.name === 'AbortError') {
            setTimeout(() => {
              video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
            }, 200);
          } else if (err.name === 'NotAllowedError') {
            video.muted = true;
            video.play().catch(() => {});
          }
        });
      };
      if (video.readyState >= 3) {
        tryPlay();
      } else {
        video.addEventListener('canplay', tryPlay, { once: true });
      }
    });
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) {
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad();
        else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
        else { loader.classList.add('hidden'); error.textContent = 'Stream failed.'; error.classList.add('active'); }
      }
    });
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    video.addEventListener('loadedmetadata', () => {
      loader.classList.add('hidden');
      const tryPlay = () => {
        video.play().catch((err) => {
          if (err.name === 'AbortError') {
            setTimeout(() => {
              video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
            }, 200);
          } else if (err.name === 'NotAllowedError') {
            video.muted = true;
            video.play().catch(() => {});
          }
        });
      };
      if (video.readyState >= 3) {
        tryPlay();
      } else {
        video.addEventListener('canplay', tryPlay, { once: true });
      }
    });
  }
}
