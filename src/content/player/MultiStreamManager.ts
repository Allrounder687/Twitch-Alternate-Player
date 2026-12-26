/**
 * MultiStreamManager — Allows watching multiple streams simultaneously.
 * Manages a grid of lightweight stream cells, each with its own video + HLS instance.
 * Only ONE stream has audio at a time. Number keys 1-4 switch audio focus.
 */

import { attachVideo, VideoController } from './VideoCore';

interface StreamCell {
  channel: string;
  element: HTMLElement;
  video: HTMLVideoElement;
  controller: VideoController;
  volumeSlider: HTMLInputElement;
  index: number;
}

export class MultiStreamManager {
  private container: HTMLElement;
  private primaryVideoContainer: HTMLElement;
  private cells: StreamCell[] = [];
  // Slot 0 is the primary player; slots 1–3 are secondary streams.
  private audioFocusIndex = 0;
  private primaryVideo: HTMLVideoElement | null = null;
  private primaryVolumeHandler: (() => void) | null = null;
  private primaryClickHandler: (() => void) | null = null;
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  private destroyed = false;
  private addBtn: HTMLElement | null = null;

  constructor(
    hostElement: HTMLElement,
    primaryVideoContainer: HTMLElement,
  ) {
    this.container = hostElement;
    this.primaryVideoContainer = primaryVideoContainer;
    this.primaryVideo = primaryVideoContainer.querySelector('video');
  }

  init(controlsBar: HTMLElement): void {
    // Create the "+" button in controls
    this.addBtn = document.createElement('button');
    this.addBtn.className = 'ctrl-btn multi-stream-add-btn';
    this.addBtn.title = 'Add Stream (Multi-View)';
    this.addBtn.tabIndex = 0;
    this.addBtn.setAttribute('aria-label', 'Add another stream for multi-view');
    this.addBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
      </svg>
    `;

    const rightSection = controlsBar.querySelector('.controls-section:last-child');
    const settingsBtn = controlsBar.querySelector('.settings-btn');
    if (rightSection && settingsBtn) {
      rightSection.insertBefore(this.addBtn, settingsBtn);
    } else if (rightSection) {
      rightSection.appendChild(this.addBtn);
    }

    this.addBtn.addEventListener('click', () => this.showAddDialog());

    // The existing primary mute/volume controls can also claim audio focus.
    if (this.primaryVideo) {
      this.primaryVolumeHandler = () => {
        if (this.cells.length && this.primaryVideo && !this.primaryVideo.muted && this.primaryVideo.volume > 0 && this.audioFocusIndex !== 0) this.setAudioFocus(0);
      };
      this.primaryClickHandler = () => { if (this.cells.length) this.setAudioFocus(0); };
      this.primaryVideo.addEventListener('volumechange', this.primaryVolumeHandler);
      this.primaryVideo.addEventListener('click', this.primaryClickHandler);
    }

    // Keyboard shortcuts: 1-4 switch audio focus
    this.keydownHandler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      if (this.cells.length === 0) return;

      const num = parseInt(e.key);
      if (num >= 1 && num <= this.cells.length + 1 && /^[1-4]$/.test(e.key)) {
        e.preventDefault();
        this.setAudioFocus(num - 1);
      }
    };
    window.addEventListener('keydown', this.keydownHandler);

    // Load persisted multi-streams
    chrome.storage.sync.get(['multiStreams'], (data) => {
      const streams: string[] = data.multiStreams || [];
      for (const ch of streams) {
        this.addStream(ch);
      }
    });
  }

  private showAddDialog(): void {
    // Simple inline input dialog
    const existing = this.container.querySelector('.multi-stream-dialog');
    if (existing) {
      existing.remove();
      return;
    }

    const dialog = document.createElement('div');
    dialog.className = 'multi-stream-dialog';
    dialog.innerHTML = `
      <button class="panel-close-btn multi-stream-dialog-close" aria-label="Close">&times;</button>
      <input type="text" class="multi-stream-input" placeholder="Enter channel name..." maxlength="25" aria-label="Channel name for multi-stream">
      <button class="multi-stream-go-btn" aria-label="Add stream">Go</button>
    `;

    this.primaryVideoContainer.appendChild(dialog);

    const input = dialog.querySelector('.multi-stream-input') as HTMLInputElement;
    const goBtn = dialog.querySelector('.multi-stream-go-btn') as HTMLButtonElement;

    const submit = () => {
      const channel = input.value.trim().toLowerCase();
      if (channel) {
        this.addStream(channel);
        this.persistStreams();
      }
      dialog.remove();
    };

    goBtn.addEventListener('click', submit);
    dialog.querySelector('.multi-stream-dialog-close')?.addEventListener('click', () => dialog.remove());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
      if (e.key === 'Escape') dialog.remove();
    });

    input.focus();
  }

  addStream(channel: string): void {
    if (this.destroyed) return;
    if (this.cells.length >= 3) return; // Max 3 additional streams (4 total with primary)

    // Check if already added
    if (this.cells.some(c => c.channel === channel)) return;

    const index = this.cells.length;

    // Create cell element
    const cell = document.createElement('div');
    cell.className = 'multi-stream-cell';
    cell.setAttribute('data-channel', channel);

    const video = document.createElement('video');
    video.autoplay = true;
    video.muted = true; // All secondary streams start muted

    const overlay = document.createElement('div');
    overlay.className = 'multi-stream-overlay';

    const label = document.createElement('span');
    label.className = 'multi-stream-label';
    label.textContent = channel;

    const closeBtn = document.createElement('button');
    closeBtn.className = 'multi-stream-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.title = 'Remove stream';
    closeBtn.tabIndex = 0;
    closeBtn.setAttribute('aria-label', `Remove ${channel} stream`);

    const volumeSlider = document.createElement('input');
    volumeSlider.type = 'range';
    volumeSlider.className = 'multi-stream-volume';
    volumeSlider.min = '0';
    volumeSlider.max = '100';
    volumeSlider.value = '50';
    volumeSlider.setAttribute('aria-label', `Volume for ${channel}`);

    overlay.appendChild(label);
    overlay.appendChild(volumeSlider);
    overlay.appendChild(closeBtn);
    cell.appendChild(video);
    cell.appendChild(overlay);

    // Loader & error for this cell
    const loader = document.createElement('div');
    loader.className = 'loader active';
    const errorMsg = document.createElement('div');
    errorMsg.className = 'error-msg';
    cell.appendChild(loader);
    cell.appendChild(errorMsg);

    // Insert cell into the grid area
    this.getOrCreateGrid().appendChild(cell);

    // Play/pause toggle button
    const playPauseBtn = document.createElement('button');
    playPauseBtn.className = 'multi-stream-playpause';
    playPauseBtn.innerHTML = '&#9646;&#9646;'; // pause icon (default playing)
    playPauseBtn.title = 'Play/Pause';
    playPauseBtn.tabIndex = 0;
    playPauseBtn.setAttribute('aria-label', `Play or pause ${channel}`);
    overlay.insertBefore(playPauseBtn, volumeSlider);

    // Initialize HLS
    const controller = attachVideo(video, channel, loader, errorMsg);

    // Explicitly play once data is ready (Chrome autoplay policy)
    video.addEventListener('canplay', () => {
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
    }, { once: true });

    const streamCell: StreamCell = {
      channel,
      element: cell,
      video,
      controller,
      volumeSlider,
      index,
    };
    this.cells.push(streamCell);

    // Play/pause button handler
    const updatePlayPauseIcon = () => {
      playPauseBtn.innerHTML = video.paused ? '&#9654;' : '&#9646;&#9646;';
    };
    playPauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (video.paused) video.play().catch(() => {});
      else video.pause();
      updatePlayPauseIcon();
    });
    video.addEventListener('play', updatePlayPauseIcon);
    video.addEventListener('pause', updatePlayPauseIcon);

    // Event listeners
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.removeStream(channel);
    });

    cell.addEventListener('click', () => {
      const idx = this.cells.findIndex(c => c.channel === channel);
      if (idx >= 0) this.setAudioFocus(idx + 1);
    });

    volumeSlider.addEventListener('input', () => {
      video.volume = Number(volumeSlider.value) / 100;
    });
    volumeSlider.addEventListener('click', (e) => e.stopPropagation());

    this.updateGridLayout();
  }

  removeStream(channel: string): void {
    const idx = this.cells.findIndex(c => c.channel === channel);
    if (idx === -1) return;

    const cell = this.cells[idx];
    cell.controller.cleanup();
    cell.element.remove();
    this.cells.splice(idx, 1);

    // Re-index
    this.cells.forEach((c, i) => c.index = i);

    // Preserve the focused stream through re-indexing, or restore primary
    // focus when the focused tile is removed.
    const removedSlot = idx + 1;
    if (this.audioFocusIndex === removedSlot) this.setAudioFocus(0);
    else if (this.audioFocusIndex > removedSlot) this.audioFocusIndex--;

    this.updateGridLayout();
    this.persistStreams();

    // Remove grid if no cells left
    if (this.cells.length === 0) {
      const grid = this.container.querySelector('.multi-stream-grid');
      grid?.remove();
      this.container.classList.remove('multi-stream-active');
    }
  }

  private setAudioFocus(index: number): void {
    if (index < 0 || index > this.cells.length) return;
    this.audioFocusIndex = index;

    // Mute every non-selected player before unmuting the selected one.
    if (this.primaryVideo) this.primaryVideo.muted = index !== 0;
    this.primaryVideoContainer.classList.toggle('audio-focus', index === 0 && this.cells.length > 0);
    this.cells.forEach((cell, i) => {
      const selected = i + 1 === index;
      if (!selected) cell.video.muted = true;
      cell.element.classList.toggle('audio-focus', selected);
    });
    if (index > 0) this.cells[index - 1].video.muted = false;
  }

  private getOrCreateGrid(): HTMLElement {
    let grid = this.container.querySelector('.multi-stream-grid') as HTMLElement;
    if (!grid) {
      grid = document.createElement('div');
      grid.className = 'multi-stream-grid';
      // Insert grid after the primary video container
      this.primaryVideoContainer.after(grid);
      this.container.classList.add('multi-stream-active');
    }
    return grid;
  }

  private updateGridLayout(): void {
    const totalStreams = 1 + this.cells.length; // primary + additional
    this.container.setAttribute('data-stream-count', String(totalStreams));

    this.primaryVideoContainer.classList.toggle('audio-focus', totalStreams > 1 && this.audioFocusIndex === 0);
    // CSS handles the layout via data-stream-count attribute
  }

  private persistStreams(): void {
    const channels = this.cells.map(c => c.channel);
    chrome.storage.sync.set({ multiStreams: channels });
  }

  destroy(): void {
    this.destroyed = true;
    if (this.primaryVideo && this.primaryVolumeHandler) this.primaryVideo.removeEventListener('volumechange', this.primaryVolumeHandler);
    if (this.primaryVideo && this.primaryClickHandler) this.primaryVideo.removeEventListener('click', this.primaryClickHandler);
    this.primaryVideoContainer.classList.remove('audio-focus');
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    for (const cell of this.cells) {
      cell.controller.cleanup();
      cell.element.remove();
    }
    this.cells = [];
    this.addBtn?.remove();
    const grid = this.container.querySelector('.multi-stream-grid');
    grid?.remove();
    this.container.classList.remove('multi-stream-active');
  }
}
