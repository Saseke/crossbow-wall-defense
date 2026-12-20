import { platform } from './platform.js';

/**
 * 滤波程序化合成音效管理器（零外部音频文件）
 */
export class SoundManager {
  /**
   * @param {boolean} [muted]
   */
  constructor(muted = false) {
    this.muted = Boolean(muted);
    this.ctx = null;
    this.noiseBuffer = null;
    this.lastPlayedAt = {};
    this.voices = new Set();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (!this.muted) return;
    // Cancel the tail of a sound and any scheduled notes when an ad opens.
    for (const source of this.voices) {
      try { source.stop(); } catch { /* already stopped */ }
    }
    this.voices.clear();
  }

  unlock() {
    if (this.muted) return;
    this.#ensureContext();
    if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume()?.catch(() => {});
    }
  }

  #ensureContext() {
    if (this.ctx) return this.ctx;
    try {
      if (platform.isWeChat && typeof wx.createWebAudioContext === 'function') {
        this.ctx = wx.createWebAudioContext();
      } else if (typeof window !== 'undefined') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx) {
        const rate = this.ctx.sampleRate || 22050;
        const len = Math.floor(rate * 0.5);
        const buf = this.ctx.createBuffer(1, len, rate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
    } catch (err) {
      console.warn('[audio] WebAudio 初始化失败，已静音降级:', err);
      this.ctx = null;
    }
    return this.ctx;
  }

  #throttled(name, minMs = 45) {
    const now = Date.now();
    if (this.lastPlayedAt[name] !== undefined && now - this.lastPlayedAt[name] < minMs) {
      return true;
    }
    this.lastPlayedAt[name] = now;
    return false;
  }

  #playFiltered(source, filter, duration, gainPeak, start) {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    const attack = Math.min(0.012, duration * 0.09);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    if ('onended' in source) {
      this.voices.add(source);
      source.onended = () => this.voices.delete(source);
    }
    source.start(start);
    source.stop(start + duration);
  }

  #filteredNoise(duration, filterType, freqStart, freqEnd, q, gainPeak, delay = 0) {
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, start);
    filter.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) filter.frequency.exponentialRampToValueAtTime(freqEnd, start + duration);
    this.#playFiltered(source, filter, duration, gainPeak, start);
  }

  #filteredTone(oscType, freqStart, freqEnd, filterFreq, duration, gainPeak, delay = 0) {
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = oscType;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(freqEnd, start + duration);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, start);
    this.#playFiltered(osc, filter, duration, gainPeak, start);
  }

  play(name) {
    if (this.muted || !this.#ensureContext()) return;
    try {
      this.#schedule(name);
    } catch (_err) {
      // 部分微信运行环境不支持完整的 WebAudio 节点，静音降级。
    }
  }

  #schedule(name) {
    switch (name) {
      case 'shootNormal': {
        if (this.#throttled(name, 75)) return;
        const pitch = 0.96 + Math.random() * 0.08;
        this.#filteredTone('triangle', 185 * pitch, 95 * pitch, 680, 0.048, 0.045);
        this.#filteredNoise(0.042, 'bandpass', 2200 * pitch, 850 * pitch, 1.8, 0.032);
        break;
      }
      case 'shootIce':
        this.#filteredNoise(0.28, 'bandpass', 950, 5400, 1.6, 0.042);
        this.#filteredTone('sine', 784, 1568, 3800, 0.32, 0.037);
        this.#filteredTone('sine', 1568, 2349, 4400, 0.36, 0.026, 0.055);
        break;
      case 'shootFire':
        this.#filteredNoise(0.48, 'lowpass', 1450, 175, 1.1, 0.065);
        this.#filteredTone('triangle', 132, 43, 390, 0.33, 0.057);
        break;
      case 'shootPierce':
        this.#filteredNoise(0.095, 'bandpass', 6200, 1200, 2.2, 0.060);
        this.#filteredNoise(0.48, 'lowpass', 2100, 80, 1.4, 0.065, 0.018);
        break;
      case 'hit': {
        if (this.#throttled(name, 75)) return;
        const pitch = 0.96 + Math.random() * 0.08;
        this.#filteredNoise(0.028, 'lowpass', 480 * pitch, 480 * pitch, 0.7, 0.03);
        this.#filteredTone('sine', 155 * pitch, 75 * pitch, 560, 0.035, 0.03);
        break;
      }
      case 'freeze':
        if (this.#throttled(name, 80)) return;
        this.#filteredTone('sine', 1318, 1760, 3900, 0.15, 0.045);
        this.#filteredTone('sine', 2093, 2093, 3900, 0.15, 0.045);
        break;
      case 'explode':
        if (this.#throttled(name, 70)) return;
        this.#filteredNoise(0.2, 'lowpass', 420, 110, 0.7, 0.065);
        this.#filteredTone('sine', 115, 38, 460, 0.19, 0.06);
        break;
      case 'wallHit':
        if (this.#throttled(name, 90)) return;
        this.#filteredNoise(0.11, 'lowpass', 260, 260, 0.7, 0.055);
        this.#filteredTone('sine', 95, 42, 360, 0.12, 0.055);
        break;
      case 'coin':
        if (this.#throttled(name, 40)) return;
        this.#filteredTone('sine', 880, 880, 2800, 0.06, 0.035);
        this.#filteredTone('sine', 1318, 1318, 2800, 0.06, 0.035, 0.06);
        break;
      case 'upgrade':
        this.#filteredTone('triangle', 440, 440, 1300, 0.1, 0.04);
        this.#filteredTone('triangle', 554, 554, 1500, 0.1, 0.04, 0.07);
        this.#filteredTone('sine', 659, 880, 2200, 0.18, 0.045, 0.14);
        break;
      case 'bossWarning':
        this.#filteredTone('triangle', 190, 140, 580, 0.2, 0.055);
        this.#filteredTone('triangle', 190, 140, 580, 0.2, 0.055, 0.22);
        break;
      case 'victory':
        this.#filteredTone('triangle', 523, 523, 1500, 0.14, 0.04);
        this.#filteredTone('triangle', 659, 659, 1700, 0.14, 0.04, 0.1);
        this.#filteredTone('triangle', 784, 784, 1900, 0.14, 0.04, 0.2);
        this.#filteredTone('sine', 1046, 1046, 2800, 0.26, 0.05, 0.3);
        break;
      case 'defeat':
        this.#filteredTone('triangle', 330, 293, 950, 0.17, 0.045);
        this.#filteredTone('sine', 262, 196, 850, 0.28, 0.05, 0.16);
        break;
      case 'click':
        this.#filteredTone('sine', 420, 280, 1100, 0.024, 0.025);
        break;
    }
  }
}
