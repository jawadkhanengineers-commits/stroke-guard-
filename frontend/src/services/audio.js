/**
 * Audio Alert Service
 * ───────────────────
 * Uses the Web Audio API to generate emergency alarm tones
 * for critical stroke risk alerts.
 */

class AudioAlertService {
  constructor() {
    this.audioContext = null;
    this._isPlaying = false;
    this._oscillators = [];
    this._gainNodes = [];
  }

  _ensureContext() {
    if (!this.audioContext || this.audioContext.state === "closed") {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }
  }

  /**
   * Play a high-priority emergency alarm pattern.
   * Two-tone alternating siren at 800Hz / 1200Hz.
   */
  playEmergencyAlarm() {
    if (this._isPlaying) return;
    this._ensureContext();
    this._isPlaying = true;

    const ctx = this.audioContext;

    // Master gain
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.3;
    masterGain.connect(ctx.destination);
    this._gainNodes.push(masterGain);

    // Create two-tone siren pattern
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 800;

    // Siren sweep between 800Hz and 1200Hz
    const now = ctx.currentTime;
    for (let i = 0; i < 60; i++) {
      osc.frequency.setValueAtTime(800, now + i * 0.5);
      osc.frequency.linearRampToValueAtTime(1200, now + i * 0.5 + 0.25);
      osc.frequency.linearRampToValueAtTime(800, now + i * 0.5 + 0.5);
    }

    // Pulsing volume envelope
    const pulseGain = ctx.createGain();
    for (let i = 0; i < 120; i++) {
      pulseGain.gain.setValueAtTime(0.8, now + i * 0.25);
      pulseGain.gain.linearRampToValueAtTime(0.2, now + i * 0.25 + 0.125);
      pulseGain.gain.linearRampToValueAtTime(0.8, now + i * 0.25 + 0.25);
    }

    osc.connect(pulseGain);
    pulseGain.connect(masterGain);
    osc.start();

    this._oscillators.push(osc);
    this._gainNodes.push(pulseGain);
  }

  /**
   * Play a brief warning beep for elevated (non-critical) risk.
   */
  playWarningBeep() {
    this._ensureContext();
    const ctx = this.audioContext;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 660;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  }

  /**
   * Stop all playing alarms.
   */
  stop() {
    this._oscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    });
    this._oscillators = [];
    this._gainNodes = [];
    this._isPlaying = false;
  }

  /**
   * Request browser notification permission.
   */
  static async requestNotificationPermission() {
    if ("Notification" in window && Notification.permission === "default") {
      return Notification.requestPermission();
    }
    return Notification.permission;
  }

  /**
   * Show a browser notification for critical alerts.
   */
  static showNotification(title, body, options = {}) {
    if ("Notification" in window && Notification.permission === "granted") {
      return new Notification(title, {
        body,
        icon: "/vite.svg",
        badge: "/vite.svg",
        tag: "strokeguard-alert",
        requireInteraction: true,
        ...options,
      });
    }
    return null;
  }
}

const audioService = new AudioAlertService();
export default audioService;
export { AudioAlertService };
