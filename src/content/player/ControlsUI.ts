import type { VideoController, HlsQualityLevel, StreamStats } from './VideoCore';
import { LAYOUT_PRESETS, PRESET_NAMES, applyLayoutPreset } from './LayoutPresets';
import { THEME_PRESETS, THEME_PRESET_NAMES, ThemeManager, type ThemeConfig } from './ThemeManager';

export function createCustomControls(
  videoContainer: HTMLElement,
  videoElement: HTMLVideoElement,
  streamerName: string,
  quality: string,
  chatContainer: HTMLElement,
  onClose: () => void,
  videoController: VideoController
) {
  // === BOTTOM CONTROLS ===
  const controlsBar = document.createElement('div');
  controlsBar.className = 'controls-bar custom-ui';
  controlsBar.setAttribute('role', 'toolbar');
  controlsBar.setAttribute('aria-label', 'Player controls');
  controlsBar.innerHTML = `
    <div class="controls-section">
      <button class="ctrl-btn play-btn" title="Play/Pause (Space)" tabindex="0" aria-label="Play or pause stream">
        <svg class="play-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
      </button>
      <div class="volume-container">
        <button class="ctrl-btn mute-btn" title="Mute (M)" tabindex="0" aria-label="Toggle mute">
          <svg class="vol-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>
        </button>
        <input type="range" class="volume-slider" min="0" max="100" value="${videoElement.volume * 100}" aria-label="Volume">
      </div>
      <span class="live-indicator" aria-label="Stream is live">LIVE</span>
      <span class="latency-display" title="Click to cycle latency mode" tabindex="0" role="button" aria-label="Stream latency - click to cycle mode"></span>
      <span class="ad-shield-icon" title="Ad filter" aria-label="Ad filter status">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
      </span>
    </div>
    <div class="controls-section">
      <button class="ctrl-btn clip-btn" title="Record Clip (30s)" tabindex="0" aria-label="Record a 30-second clip">
        <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="8"/></svg>
      </button>
      <button class="ctrl-btn stats-btn" title="Stream Stats" tabindex="0" aria-label="Toggle stream statistics overlay">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="M7 16l4-4 4 4 5-5"/></svg>
      </button>
      <button class="ctrl-btn audio-only-btn" title="Audio Only" tabindex="0" aria-label="Toggle audio-only mode">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
      </button>
      <button class="ctrl-btn switch-default-btn" title="Return to Twitch Player" tabindex="0" aria-label="Switch to default Twitch player">Default Player</button>
      <button class="ctrl-btn chat-toggle-btn" title="Toggle Chat" tabindex="0" aria-label="Toggle chat sidebar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
      </button>
      <button class="ctrl-btn theme-btn" title="Theme" tabindex="0" aria-label="Change player theme">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><path d="M12 2a10 10 0 0 0 0 20c.6 0 1-.4 1-1v-1.5c0-.4-.2-.8-.5-1-.3-.3-.5-.7-.5-1.2 0-.8.7-1.5 1.5-1.5H16a5.5 5.5 0 0 0 5.5-5.5A10 10 0 0 0 12 2z"/><circle cx="7.5" cy="11.5" r="1.5" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="7.5" r="1.5" fill="currentColor"/></svg>
      </button>
      <button class="ctrl-btn layout-btn" title="Layout Preset" tabindex="0" aria-label="Change layout preset">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
      </button>
      <button class="ctrl-btn settings-btn" title="Quality" tabindex="0" aria-label="Change stream quality">Quality</button>
      <button class="ctrl-btn popout-btn" title="Pop-Out Player" tabindex="0" aria-label="Open player in pop-out window">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
      </button>
      <button class="ctrl-btn pip-btn" title="Picture-in-Picture" tabindex="0" aria-label="Toggle picture-in-picture mode">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><rect x="12" y="9" width="8" height="6" rx="1" fill="currentColor" opacity="0.4"/></svg>
      </button>
      <button class="ctrl-btn theater-btn" title="Theater Mode (T)" tabindex="0" aria-label="Toggle theater mode">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 5v14h20V5H2zm18 12H4V7h16v10z"/></svg>
      </button>
      <button class="ctrl-btn fullscreen-btn" title="Fullscreen (F)" tabindex="0" aria-label="Toggle fullscreen">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>
      </button>
    </div>
  `;

  // === SETTINGS MODAL (Quality) ===
  const settingsModal = document.createElement('div');
  settingsModal.className = 'settings-modal';

  let currentQuality = quality;
  let isAudioOnly = false;

  const updateSettingsUI = (levels?: HlsQualityLevel[]) => {
    const dynamicLevels = levels || videoController.getQualityLevels();

    let qualityOptionsHtml = `<div class="quality-option ${currentQuality === 'auto' ? 'selected' : ''}" data-quality="auto" data-level="-1">Auto</div>`;

    if (dynamicLevels.length > 0) {
      // Sort by height descending
      const sorted = [...dynamicLevels].sort((a, b) => b.height - a.height);
      for (const level of sorted) {
        if (level.height === 0 && level.bitrate < 200000) continue; // Skip audio-only from quality list
        const name = level.name || `${level.height}p`;
        const isSource = level.index === sorted[0].index;
        const label = isSource ? `${name} (Source)` : name;
        const selected = currentQuality === name || currentQuality === `${level.height}p`;
        qualityOptionsHtml += `<div class="quality-option ${selected ? 'selected' : ''}" data-quality="${name}" data-level="${level.index}">${label}</div>`;
      }
    } else {
      // Fallback static options
      const fallback = ['1080p60', '720p60', '480p30', '360p30'];
      for (const q of fallback) {
        qualityOptionsHtml += `<div class="quality-option ${q === currentQuality ? 'selected' : ''}" data-quality="${q}" data-level="-1">${q}</div>`;
      }
    }

    qualityOptionsHtml += `<div class="quality-option ${currentQuality === 'audio_only' ? 'selected' : ''}" data-quality="audio_only" data-level="-1">Audio Only</div>`;

    settingsModal.innerHTML = `
      <button class="panel-close-btn settings-close-btn" aria-label="Close quality menu">&times;</button>
      <div class="settings-group">
        <span class="settings-label">Quality</span>
        <div class="quality-list">${qualityOptionsHtml}</div>
      </div>
    `;

    settingsModal.querySelector('.settings-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      settingsModal.classList.remove('active');
    });

    // Attach listeners
    settingsModal.querySelectorAll('.quality-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        const selected = opt.getAttribute('data-quality') || 'auto';
        const levelIdx = parseInt(opt.getAttribute('data-level') || '-1');

        if (selected === 'auto') {
          videoController.setQuality(-1);
        } else if (selected === 'audio_only') {
          videoElement.dispatchEvent(new CustomEvent('twitch-set-quality', { detail: 'audio_only' }));
        } else if (levelIdx >= 0) {
          videoController.setQuality(levelIdx);
        } else {
          videoElement.dispatchEvent(new CustomEvent('twitch-set-quality', { detail: selected }));
        }

        chrome.storage.sync.set({ quality: selected });
        currentQuality = selected;
        isAudioOnly = selected === 'audio_only';
        updateAudioOnlyBtn();
        updateSettingsUI();
        settingsModal.classList.remove('active');
      });
    });
  };

  // Listen for dynamic quality levels from HLS
  videoController.onQualityLevelsReady((levels) => {
    updateSettingsUI(levels);
  });

  updateSettingsUI();

  // === LAYOUT PRESET DROPDOWN ===
  const layoutDropdown = document.createElement('div');
  layoutDropdown.className = 'layout-dropdown';
  let currentLayout = 'balanced';

  const updateLayoutDropdown = () => {
    layoutDropdown.innerHTML = `<button class="panel-close-btn layout-close-btn" aria-label="Close layout menu">&times;</button>` +
    PRESET_NAMES.map((name) => {
      const preset = LAYOUT_PRESETS[name];
      return `<div class="layout-option ${name === currentLayout ? 'selected' : ''}" data-layout="${name}">${preset.label}</div>`;
    }).join('');

    layoutDropdown.querySelector('.layout-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      layoutDropdown.classList.remove('active');
    });

    layoutDropdown.querySelectorAll('.layout-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        const name = opt.getAttribute('data-layout') || 'balanced';
        currentLayout = name;
        const host = videoContainer.closest('#kreo-twitch-player-host') as HTMLElement;
        if (host) applyLayoutPreset(host, chatContainer, name);
        updateLayoutDropdown();
        layoutDropdown.classList.remove('active');
      });
    });
  };

  chrome.storage.sync.get(['layout'], (data) => {
    currentLayout = data.layout || 'balanced';
    updateLayoutDropdown();
    // Apply on load
    const host = videoContainer.closest('#kreo-twitch-player-host') as HTMLElement;
    if (host) applyLayoutPreset(host, chatContainer, currentLayout);
  });

  // === THEME PICKER DROPDOWN ===
  const themeDropdown = document.createElement('div');
  themeDropdown.className = 'theme-dropdown';
  let currentThemePreset = 'twitch-dark';

  const updateThemeDropdown = () => {
    themeDropdown.innerHTML = `<button class="panel-close-btn theme-close-btn" aria-label="Close theme menu">&times;</button>` +
    THEME_PRESET_NAMES.map((name) => {
      const preset = THEME_PRESETS[name];
      return `<div class="theme-option ${name === currentThemePreset ? 'selected' : ''}" data-theme="${name}">${preset.label}</div>`;
    }).join('');

    themeDropdown.querySelector('.theme-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      themeDropdown.classList.remove('active');
    });

    themeDropdown.querySelectorAll('.theme-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        const name = opt.getAttribute('data-theme') || 'twitch-dark';
        currentThemePreset = name;
        const config: ThemeConfig = { preset: name, custom: {} };
        ThemeManager.saveTheme(config);
        const host = videoContainer.closest('#kreo-twitch-player-host') as HTMLElement;
        if (host) {
          const tm = new ThemeManager(host);
          tm.applyTheme(config);
        }
        updateThemeDropdown();
        themeDropdown.classList.remove('active');
      });
    });
  };

  chrome.storage.sync.get(['theme'], (data) => {
    const themeConfig: ThemeConfig = data.theme || { preset: 'twitch-dark', custom: {} };
    currentThemePreset = themeConfig.preset || 'twitch-dark';
    updateThemeDropdown();
  });

  // === STATS OVERLAY ===
  const statsOverlay = document.createElement('div');
  statsOverlay.className = 'stats-overlay';
  statsOverlay.style.display = 'none';
  let statsVisible = false;

  const updateStatsDisplay = (stats: StreamStats) => {
    if (!statsVisible) return;
    statsOverlay.innerHTML = `
      <div class="stats-row"><span>Resolution</span><span>${stats.resolution}</span></div>
      <div class="stats-row"><span>Bitrate</span><span>${(stats.bitrate / 1000).toFixed(0)} kbps</span></div>
      <div class="stats-row"><span>FPS</span><span>${stats.fps || '—'}</span></div>
      <div class="stats-row"><span>Dropped Frames</span><span>${stats.droppedFrames}</span></div>
      <div class="stats-row"><span>Buffer</span><span>${stats.bufferLength.toFixed(1)}s</span></div>
      <div class="stats-row"><span>Latency</span><span>${stats.latency.toFixed(1)}s</span></div>
    `;
  };

  videoController.onStats(updateStatsDisplay);

  // === LATENCY DISPLAY ===
  const latencyDisplay = controlsBar.querySelector('.latency-display') as HTMLElement;
  const LATENCY_MODES = ['ultra-low', 'balanced', 'stable'] as const;
  const LATENCY_MODE_LABELS: Record<string, string> = {
    'ultra-low': 'Ultra Low',
    'balanced': 'Balanced',
    'stable': 'Stable',
  };
  let currentLatencyMode = 'balanced';

  // Load current latency mode
  chrome.storage.sync.get(['latencyMode', 'lowLatency'], (data) => {
    if (data.latencyMode) {
      currentLatencyMode = data.latencyMode;
    } else {
      currentLatencyMode = data.lowLatency !== false ? 'balanced' : 'stable';
    }
  });

  const updateLatencyDisplay = (stats: StreamStats) => {
    const latency = stats.latency;
    let color = '#10b981'; // green
    if (latency >= 5) color = '#ef4444'; // red
    else if (latency >= 2) color = '#f59e0b'; // yellow

    latencyDisplay.style.color = color;
    latencyDisplay.textContent = latency > 0 ? `${latency.toFixed(1)}s` : '';
    latencyDisplay.title = `Latency: ${latency.toFixed(1)}s — Mode: ${LATENCY_MODE_LABELS[currentLatencyMode] || currentLatencyMode}\nClick to cycle`;
  };

  videoController.onStats(updateLatencyDisplay);

  latencyDisplay.addEventListener('click', () => {
    const currentIdx = LATENCY_MODES.indexOf(currentLatencyMode as any);
    const nextIdx = (currentIdx + 1) % LATENCY_MODES.length;
    currentLatencyMode = LATENCY_MODES[nextIdx];
    videoController.setLatencyMode(currentLatencyMode);
  });

  // === AD SHIELD INDICATOR ===
  const adShieldIcon = controlsBar.querySelector('.ad-shield-icon') as HTMLElement;
  let adBlockCount = 0;
  let showAdNotifications = true;

  chrome.storage.sync.get(['showAdNotifications'], (data) => {
    showAdNotifications = data.showAdNotifications !== false;
  });

  const storageChangedListener = (changes: Record<string, chrome.storage.StorageChange>) => {
    if (changes.showAdNotifications) {
      showAdNotifications = changes.showAdNotifications.newValue !== false;
    }
  };
  chrome.storage.sync.onChanged.addListener(storageChangedListener);

  const adBlockedHandler = () => {
    adBlockCount++;
    adShieldIcon.title = `Ad filter: ${adBlockCount} ad${adBlockCount > 1 ? 's' : ''} detected/filtered`;

    // Pulse animation + active color
    adShieldIcon.classList.remove('pulse');
    adShieldIcon.classList.add('ad-shield-active');
    void adShieldIcon.offsetWidth; // force reflow
    adShieldIcon.classList.add('pulse');

    setTimeout(() => adShieldIcon.classList.remove('ad-shield-active'), 2000);

    // Show toast only if enabled
    if (showAdNotifications) {
      videoElement.dispatchEvent(new CustomEvent('twitch-show-toast', {
        detail: { message: `Ad detected — switching stream (${adBlockCount} total)`, type: 'success' },
      }));
    }
  };

  videoElement.addEventListener('twitch-ad-blocked', adBlockedHandler);

  // Listen for channel points claimed
  const pointsClaimedHandler = () => {
    videoElement.dispatchEvent(new CustomEvent('twitch-show-toast', {
      detail: { message: 'Channel points claimed!', type: 'success' },
    }));
  };
  document.addEventListener('twitch-points-claimed', pointsClaimedHandler);

  // === ARIA-LIVE ANNOUNCER ===
  const ariaAnnouncer = document.createElement('div');
  ariaAnnouncer.className = 'sr-only';
  ariaAnnouncer.setAttribute('role', 'status');
  ariaAnnouncer.setAttribute('aria-live', 'assertive');
  ariaAnnouncer.setAttribute('aria-atomic', 'true');

  const announce = (msg: string) => {
    ariaAnnouncer.textContent = '';
    // Force reflow so screen reader picks up the change
    requestAnimationFrame(() => { ariaAnnouncer.textContent = msg; });
  };

  // Announce play/pause state changes
  videoElement.addEventListener('play', () => announce('Stream playing'));
  videoElement.addEventListener('pause', () => announce('Stream paused'));

  // === CLOSED CAPTIONS TOGGLE ===
  const ccBtn = document.createElement('button');
  ccBtn.className = 'ctrl-btn cc-btn';
  ccBtn.title = 'Closed Captions';
  ccBtn.tabIndex = 0;
  ccBtn.setAttribute('aria-label', 'Toggle closed captions');
  ccBtn.style.display = 'none'; // Hidden until CC track found
  ccBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 12h2m6 0h2M7 8h4m6 0h-4"/></svg>`;

  let ccEnabled = false;

  // Check for subtitle tracks when HLS manifest is parsed
  const checkCCTracks = () => {
    const hls = videoController.getHlsInstance();
    if (hls && hls.subtitleTracks && hls.subtitleTracks.length > 0) {
      ccBtn.style.display = 'flex';
    }
  };

  // Check periodically (HLS may load subtitle tracks after initial manifest)
  const ccCheckInterval = window.setInterval(() => {
    checkCCTracks();
    const hls = videoController.getHlsInstance();
    if (hls && hls.subtitleTracks && hls.subtitleTracks.length > 0) {
      window.clearInterval(ccCheckInterval);
    }
  }, 3000);

  ccBtn.addEventListener('click', () => {
    const hls = videoController.getHlsInstance();
    if (!hls) return;
    ccEnabled = !ccEnabled;
    if (ccEnabled && hls.subtitleTracks.length > 0) {
      hls.subtitleTrack = 0;
      hls.subtitleDisplay = true;
    } else {
      hls.subtitleTrack = -1;
      hls.subtitleDisplay = false;
    }
    ccBtn.classList.toggle('active-toggle', ccEnabled);
    announce(ccEnabled ? 'Closed captions enabled' : 'Closed captions disabled');
  });

  // Insert CC button before fullscreen
  const fullscreenBtnEl = controlsBar.querySelector('.fullscreen-btn');
  const rightSectionEl = controlsBar.querySelector('.controls-section:last-child');
  if (rightSectionEl && fullscreenBtnEl) {
    rightSectionEl.insertBefore(ccBtn, fullscreenBtnEl);
  }

  videoContainer.appendChild(controlsBar);
  videoContainer.appendChild(settingsModal);
  videoContainer.appendChild(layoutDropdown);
  videoContainer.appendChild(themeDropdown);
  videoContainer.appendChild(statsOverlay);
  videoContainer.appendChild(ariaAnnouncer);

  // === Auto-hide UI ===
  let hideTimeout: number;
  const showUI = () => {
    videoContainer.classList.remove('hide-ui');
    clearTimeout(hideTimeout);
    hideTimeout = window.setTimeout(() => {
      if (!videoElement.paused) videoContainer.classList.add('hide-ui');
    }, 3000);
  };
  videoContainer.addEventListener('mousemove', showUI);
  videoContainer.addEventListener('mouseleave', () => videoContainer.classList.add('hide-ui'));
  showUI();

  // === Element references ===
  const playBtn = controlsBar.querySelector('.play-btn') as HTMLButtonElement;
  const playIcon = playBtn.querySelector('.play-icon') as SVGElement;
  const muteBtn = controlsBar.querySelector('.mute-btn') as HTMLButtonElement;
  const volIcon = muteBtn.querySelector('.vol-icon') as SVGElement;
  const volSlider = controlsBar.querySelector('.volume-slider') as HTMLInputElement;
  const fullscreenBtn = controlsBar.querySelector('.fullscreen-btn') as HTMLButtonElement;
  const settingsBtn = controlsBar.querySelector('.settings-btn') as HTMLButtonElement;
  const switchDefaultBtn = controlsBar.querySelector('.switch-default-btn') as HTMLButtonElement;
  const pipBtn = controlsBar.querySelector('.pip-btn') as HTMLButtonElement;
  const theaterBtn = controlsBar.querySelector('.theater-btn') as HTMLButtonElement;
  const chatToggle = controlsBar.querySelector('.chat-toggle-btn') as HTMLButtonElement;
  const clipBtn = controlsBar.querySelector('.clip-btn') as HTMLButtonElement;
  const statsBtn = controlsBar.querySelector('.stats-btn') as HTMLButtonElement;
  const audioOnlyBtn = controlsBar.querySelector('.audio-only-btn') as HTMLButtonElement;
  const popoutBtn = controlsBar.querySelector('.popout-btn') as HTMLButtonElement;
  const layoutBtn = controlsBar.querySelector('.layout-btn') as HTMLButtonElement;
  const themeBtn = controlsBar.querySelector('.theme-btn') as HTMLButtonElement;

  // === Switch to default player ===
  switchDefaultBtn.addEventListener('click', () => {
    chrome.storage.sync.set({ isEnabled: false }, () => onClose());
  });

  // === Play/Pause ===
  const togglePlay = () => {
    if (videoElement.paused) videoElement.play();
    else videoElement.pause();
  };
  playBtn.addEventListener('click', togglePlay);
  videoElement.addEventListener('click', togglePlay);

  videoElement.addEventListener('play', () => {
    playIcon.innerHTML = '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
  });
  videoElement.addEventListener('pause', () => {
    playIcon.innerHTML = '<path d="M8 5v14l11-7z"/>';
    showUI();
  });

  // === Volume ===
  const updateVolumeIcon = () => {
    if (videoElement.muted || videoElement.volume === 0) {
      volIcon.innerHTML =
        '<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.58.45-1.24.8-1.97.98v2.09c1.24-.22 2.37-.74 3.33-1.47L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>';
    } else if (videoElement.volume > 0.5) {
      volIcon.innerHTML =
        '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>';
    } else {
      volIcon.innerHTML =
        '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>';
    }
  };

  const toggleMute = () => {
    videoElement.muted = !videoElement.muted;
    updateVolumeIcon();
  };
  muteBtn.addEventListener('click', toggleMute);

  volSlider.addEventListener('input', () => {
    videoElement.volume = Number(volSlider.value) / 100;
    videoElement.muted = videoElement.volume === 0;
    updateVolumeIcon();
  });

  videoElement.addEventListener('volumechange', () => {
    updateVolumeIcon();
    volSlider.value = (videoElement.volume * 100).toString();
  });

  // Wheel Volume Control
  const wheelHandler = (e: WheelEvent) => {
    if (e.deltaY === 0) return;
    e.preventDefault();
    const step = 0.05;
    const delta = e.deltaY > 0 ? -step : step;
    const nextVolume = Math.max(0, Math.min(1, videoElement.volume + delta));
    videoElement.volume = nextVolume;
    videoElement.muted = nextVolume === 0;
    chrome.storage.sync.set({ volume: Math.round(nextVolume * 100) });
  };
  videoContainer.addEventListener('wheel', wheelHandler, { passive: false });

  updateVolumeIcon();

  // === Chat Toggle ===
  chatToggle.addEventListener('click', () => {
    chatContainer.classList.toggle('hidden');
  });

  // === Fullscreen ===
  // Use the top-level host so both video AND chat are inside the fullscreen element
  const fullscreenTarget = videoContainer.closest('#kreo-twitch-player-host') || videoContainer;
  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      fullscreenTarget.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  });

  // === Settings ===
  settingsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    settingsModal.classList.toggle('active');
    layoutDropdown.classList.remove('active');
    themeDropdown.classList.remove('active');
  });

  const closeSettingsHandler = (e: MouseEvent) => {
    if (!settingsModal.contains(e.target as Node) && !settingsBtn.contains(e.target as Node)) {
      settingsModal.classList.remove('active');
    }
    if (!layoutDropdown.contains(e.target as Node) && !layoutBtn.contains(e.target as Node)) {
      layoutDropdown.classList.remove('active');
    }
    if (!themeDropdown.contains(e.target as Node) && !themeBtn.contains(e.target as Node)) {
      themeDropdown.classList.remove('active');
    }
  };
  document.addEventListener('click', closeSettingsHandler);

  // === PiP ===
  pipBtn.addEventListener('click', async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoElement.requestPictureInPicture();
      }
    } catch (e: any) {
      console.error('[Alt Player] PiP failed:', e?.message || String(e));
    }
  });

  // === Layout Preset Toggle ===
  layoutBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    layoutDropdown.classList.toggle('active');
    settingsModal.classList.remove('active');
    themeDropdown.classList.remove('active');
  });

  // === Theme Picker Toggle ===
  themeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    themeDropdown.classList.toggle('active');
    settingsModal.classList.remove('active');
    layoutDropdown.classList.remove('active');
  });

  // === Pop-Out Player ===
  popoutBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'OPEN_POPOUT', channel: streamerName });
  });

  // === Theater Mode ===
  theaterBtn.addEventListener('click', () => {
    const selectors = [
      '[data-a-target="player-theatre-mode-button"]',
      '[data-a-target="right-control-theater-mode-button"]',
      '[data-a-target="core-player-theater-mode-button"]',
      'button[aria-label*="heater"]',
      'button[aria-label*="Theatre"]',
    ];

    let nativeBtn: HTMLElement | null = null;
    for (const s of selectors) {
      nativeBtn = document.querySelector(s) as HTMLElement;
      if (nativeBtn) break;
    }

    if (nativeBtn) {
      nativeBtn.click();
    } else {
      // Fallback: toggle a CSS class on the player host
      const host = document.getElementById('kreo-twitch-player-host');
      host?.classList.toggle('theater-mode');
    }
  });

  // === Clip Recording ===
  let clipRecording = false;
  clipBtn.addEventListener('click', async () => {
    if (clipRecording) {
      videoController.stopClip();
      clipBtn.classList.remove('recording');
      clipRecording = false;
      return;
    }

    clipRecording = true;
    clipBtn.classList.add('recording');
    clipBtn.title = 'Recording... Click to stop';

    const blob = await videoController.startClip();

    clipBtn.classList.remove('recording');
    clipBtn.title = 'Record Clip (30s)';
    clipRecording = false;

    if (blob && blob.size > 0) {
      // Trigger download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clip_${streamerName}_${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  });

  // === Stats Overlay ===
  statsBtn.addEventListener('click', () => {
    statsVisible = !statsVisible;
    statsOverlay.style.display = statsVisible ? 'block' : 'none';
    statsBtn.classList.toggle('active-toggle', statsVisible);
    if (statsVisible) {
      // Trigger immediate update
      updateStatsDisplay(videoController.getStats());
    }
  });

  // === Audio Only Toggle ===
  const updateAudioOnlyBtn = () => {
    audioOnlyBtn.classList.toggle('active-toggle', isAudioOnly);
    audioOnlyBtn.title = isAudioOnly ? 'Audio Only (On)' : 'Audio Only';
  };

  audioOnlyBtn.addEventListener('click', () => {
    isAudioOnly = !isAudioOnly;
    if (isAudioOnly) {
      videoElement.dispatchEvent(new CustomEvent('twitch-set-quality', { detail: 'audio_only' }));
      currentQuality = 'audio_only';
    } else {
      videoElement.dispatchEvent(new CustomEvent('twitch-set-quality', { detail: 'auto' }));
      currentQuality = 'auto';
    }
    chrome.storage.sync.set({ quality: currentQuality });
    updateAudioOnlyBtn();
    updateSettingsUI();
  });
  updateAudioOnlyBtn();

  // === Chat/Video Layout Cycling ===
  type LayoutMode = 'both' | 'video-only' | 'chat-only';
  const LAYOUT_CYCLE: LayoutMode[] = ['both', 'video-only', 'chat-only'];
  let layoutModeIdx = 0;

  const setLayoutMode = (mode: LayoutMode) => {
    const host = videoContainer.closest('#kreo-twitch-player-host') as HTMLElement;
    if (!host) return;

    host.classList.remove('layout-video-only', 'layout-chat-only');

    if (mode === 'video-only') {
      host.classList.add('layout-video-only');
    } else if (mode === 'chat-only') {
      host.classList.add('layout-chat-only');
      // In chat-only mode, show stream info in chat header
      const chatHeader = chatContainer.querySelector('.irc-chat-header');
      if (chatHeader && !chatHeader.querySelector('.chat-only-info')) {
        const info = document.createElement('span');
        info.className = 'chat-only-info';
        info.innerHTML = `<span class="live-indicator" style="margin-left:8px">LIVE</span>`;
        chatHeader.appendChild(info);
      }
    } else {
      // Remove chat-only info when returning to normal mode
      const chatOnlyInfo = chatContainer.querySelector('.chat-only-info');
      chatOnlyInfo?.remove();
    }
  };

  const cycleLayoutMode = () => {
    layoutModeIdx = (layoutModeIdx + 1) % LAYOUT_CYCLE.length;
    setLayoutMode(LAYOUT_CYCLE[layoutModeIdx]);
  };

  // === Keyboard Shortcuts ===
  const keydownHandler = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        togglePlay();
        break;
      case 'KeyM':
        e.preventDefault();
        toggleMute();
        break;
      case 'KeyF':
        e.preventDefault();
        fullscreenBtn.click();
        break;
      case 'KeyT':
        e.preventDefault();
        theaterBtn.click();
        break;
      case 'ArrowUp':
        e.preventDefault();
        videoElement.volume = Math.min(1, videoElement.volume + 0.1);
        volSlider.value = (videoElement.volume * 100).toString();
        break;
      case 'ArrowDown':
        e.preventDefault();
        videoElement.volume = Math.max(0, videoElement.volume - 0.1);
        volSlider.value = (videoElement.volume * 100).toString();
        break;
      case 'ArrowLeft':
        // Seek backward 5s (VODs)
        e.preventDefault();
        videoElement.currentTime = Math.max(0, videoElement.currentTime - 5);
        break;
      case 'ArrowRight':
        // Seek forward 5s (VODs)
        e.preventDefault();
        videoElement.currentTime += 5;
        break;
      case 'KeyJ':
        // Instant Replay backward 10s
        e.preventDefault();
        videoElement.currentTime = Math.max(0, videoElement.currentTime - 10);
        break;
      case 'KeyL':
        // Forward 10s
        e.preventDefault();
        videoElement.currentTime += 10;
        break;
      case 'KeyC':
        // Cycle: Video+Chat → Video-Only → Chat-Only
        e.preventDefault();
        cycleLayoutMode();
        break;
    }
  };
  window.addEventListener('keydown', keydownHandler);

  return {
    cleanup: () => {
      window.removeEventListener('keydown', keydownHandler);
      document.removeEventListener('click', closeSettingsHandler);
      videoContainer.removeEventListener('wheel', wheelHandler);
      videoElement.removeEventListener('twitch-ad-blocked', adBlockedHandler);
      document.removeEventListener('twitch-points-claimed', pointsClaimedHandler);
      chrome.storage.sync.onChanged.removeListener(storageChangedListener);
      window.clearInterval(ccCheckInterval);
    },
    controlsBar,
  };
}
