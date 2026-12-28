/* 페인(Feign) · Web Audio 합성 효과음 & 밤/낮 앰비언트 (외부 음원 0)
 * 아침 종소리, 밤 부엉이·바람, 문 두드리기, 덫 철컥, 폭발, 투표 망치, 추방 북소리, 역할 공개 차임.
 */
(function (root) {
  'use strict';

  class FeignAudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      try { this.muted = localStorage.getItem('feign-muted') === '1'; } catch (e) { /* ignore */ }
      this.unlocked = false;
      this.ambienceKind = 'none';
      this.ambNodes = [];
      this.ambTimer = null;
      this.noiseBuf = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} }
        return this.ctx;
      }
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.ctx = null; this.master = null; }
      return this.ctx;
    }

    unlock() {
      this.unlocked = true;
      const ctx = this.init();
      if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      if (this.ambienceKind && this.ambienceKind !== 'none' && !this.ambNodes.length) this._startAmbient(this.ambienceKind);
    }

    isMuted() { return this.muted; }

    toggleMute() {
      this.muted = !this.muted;
      try { localStorage.setItem('feign-muted', this.muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (this.master && this.ctx) {
        const t = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(t);
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, t, 0.04);
      }
      if (this.muted) this._stopAmbientNodes();
      else if (this.unlocked && this.ambienceKind !== 'none') this._startAmbient(this.ambienceKind);
      return this.muted;
    }

    _noise() {
      const ctx = this.init();
      if (!ctx) return null;
      if (!this.noiseBuf) {
        const len = Math.floor(ctx.sampleRate * 2);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      }
      return this.noiseBuf;
    }

    _tone(freq, start, dur, opts = {}) {
      const ctx = this.ctx;
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(freq, start);
      if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), start + dur);
      const peak = opts.gain === undefined ? 0.18 : opts.gain;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + (opts.attack || 0.012));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      let out = g;
      if (opts.lowpass && ctx.createBiquadFilter) {
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lowpass;
        g.connect(f); out = f;
      }
      osc.connect(g);
      out.connect(this.master);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    }

    _noiseBurst(start, dur, opts = {}) {
      const ctx = this.ctx;
      const buf = this._noise();
      if (!ctx || !buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = opts.filter || 'bandpass';
      filt.frequency.setValueAtTime(opts.freq || 900, start);
      if (opts.to) filt.frequency.exponentialRampToValueAtTime(Math.max(30, opts.to), start + dur);
      filt.Q.value = opts.q || 0.9;
      const g = ctx.createGain();
      const peak = opts.gain === undefined ? 0.2 : opts.gain;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + (opts.attack || 0.015));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      src.connect(filt); filt.connect(g); g.connect(this.master);
      src.start(start);
      src.stop(start + dur + 0.05);
    }

    play(name) {
      if (this.muted) return;
      const ctx = this.unlocked ? this.init() : null;
      if (!ctx) return;
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      const t = ctx.currentTime + 0.02;
      try {
        switch (name) {
          case 'bell': {
            // 아침 종소리: 세 번 울리는 교회 종
            for (let i = 0; i < 3; i++) {
              const s = t + i * 0.62;
              this._tone(261.6, s, 2.3, { gain: 0.12, type: 'sine' });
              this._tone(523.25, s, 1.9, { gain: 0.13, type: 'sine' });
              this._tone(783.99, s, 1.2, { gain: 0.07, type: 'sine' });
              this._tone(1046.5, s, 0.9, { gain: 0.045, type: 'sine' });
              this._noiseBurst(s, 0.25, { freq: 2400, gain: 0.035, filter: 'bandpass' });
            }
            break;
          }
          case 'chime': {
            // 역할 공개 차임
            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
              this._tone(f, t + i * 0.085, 0.9, { gain: 0.13, type: 'triangle' });
              this._tone(f * 2, t + i * 0.085, 0.45, { gain: 0.035, type: 'sine' });
            });
            this._noiseBurst(t, 0.55, { freq: 5200, gain: 0.025, filter: 'highpass' });
            break;
          }
          case 'knock': {
            // 문 두드리는 소리
            for (let i = 0; i < 3; i++) {
              const s = t + i * 0.19;
              this._tone(95, s, 0.11, { gain: 0.24, type: 'sine', to: 62 });
              this._noiseBurst(s, 0.07, { freq: 420, gain: 0.15, filter: 'lowpass' });
            }
            break;
          }
          case 'trap': {
            // 덫 철컥
            this._noiseBurst(t, 0.05, { freq: 3400, gain: 0.2, filter: 'highpass' });
            this._tone(1900, t, 0.07, { gain: 0.12, type: 'square', to: 900 });
            this._tone(1500, t + 0.11, 0.06, { gain: 0.1, type: 'square', to: 600 });
            this._noiseBurst(t + 0.11, 0.09, { freq: 2200, gain: 0.13, filter: 'bandpass' });
            this._tone(120, t + 0.12, 0.16, { gain: 0.12, type: 'sine' });
            break;
          }
          case 'explode': {
            // 다이너마이트 폭발
            this._noiseBurst(t, 1.4, { freq: 900, to: 55, gain: 0.62, filter: 'lowpass', attack: 0.008 });
            this._noiseBurst(t, 0.22, { freq: 3200, gain: 0.25, filter: 'highpass' });
            this._tone(72, t, 0.95, { gain: 0.4, type: 'sine', to: 28 });
            this._tone(130, t, 0.4, { gain: 0.18, type: 'sawtooth', to: 40, lowpass: 400 });
            break;
          }
          case 'hammer': {
            // 투표 망치 (두 번)
            for (let i = 0; i < 2; i++) {
              const s = t + i * 0.28;
              this._tone(165, s, 0.12, { gain: 0.26, type: 'sine', to: 70 });
              this._noiseBurst(s, 0.06, { freq: 1400, gain: 0.17, filter: 'bandpass' });
            }
            break;
          }
          case 'drum': {
            // 추방 북소리
            for (let i = 0; i < 4; i++) {
              const s = t + i * 0.26;
              this._tone(92 - i * 3, s, 0.42, { gain: i === 3 ? 0.28 : 0.19, type: 'sine', to: 48 });
              this._noiseBurst(s, 0.08, { freq: 220, gain: 0.09, filter: 'lowpass' });
            }
            break;
          }
          case 'select':
            this._tone(640, t, 0.09, { gain: 0.055, type: 'sine' });
            this._noiseBurst(t, 0.035, { freq: 2600, gain: 0.025, filter: 'highpass' });
            break;
          case 'paper':
            this._noiseBurst(t, 0.16, { freq: 1700, gain: 0.065, filter: 'bandpass' });
            break;
          case 'dusk': {
            // 밤이 내리는 소리
            [392, 329.6, 261.6, 196].forEach((f, i) => this._tone(f, t + i * 0.18, 0.7, { gain: 0.065, type: 'triangle', lowpass: 900 }));
            break;
          }
          case 'win': {
            [392, 493.88, 587.33, 783.99, 1046.5].forEach((f, i) => {
              this._tone(f, t + i * 0.13, 1.4, { gain: 0.1, type: 'triangle' });
              this._tone(f / 2, t + i * 0.13, 1.4, { gain: 0.05, type: 'sine' });
            });
            break;
          }
          case 'lose': {
            [349.23, 311.13, 277.18, 233.08].forEach((f, i) => this._tone(f, t + i * 0.22, 0.9, { gain: 0.085, type: 'triangle', lowpass: 700 }));
            break;
          }
          case 'whoosh': {
            this._noiseBurst(t, 0.45, { freq: 350, to: 1400, gain: 0.07, filter: 'bandpass' });
            break;
          }
          case 'owl': {
            this._owl(t);
            break;
          }
          default:
            break;
        }
      } catch (e) { /* 오디오는 실패해도 게임을 막지 않는다 */ }
    }

    _owl(t) {
      const s = t || (this.ctx ? this.ctx.currentTime + 0.05 : 0);
      if (!this.ctx) return;
      // 부엉이 '부—엉, 부—엉'
      [0, 0.52].forEach((off, i) => {
        this._tone(372 - i * 8, s + off, 0.34, { gain: 0.055, type: 'sine', to: 342, lowpass: 700, attack: 0.05 });
        this._tone(186, s + off, 0.34, { gain: 0.03, type: 'sine', to: 168, lowpass: 500, attack: 0.05 });
      });
    }

    _bird(t) {
      if (!this.ctx) return;
      const s = t || (this.ctx.currentTime + 0.05);
      for (let i = 0; i < 3; i++) {
        this._tone(1900 + i * 190, s + i * 0.11, 0.1, { gain: 0.025, type: 'sine', to: 2500, attack: 0.02 });
      }
    }

    setAmbience(kind) {
      this.ambienceKind = kind || 'none';
      this._stopAmbientNodes();
      if (!this.unlocked || this.muted || this.ambienceKind === 'none') return;
      this._startAmbient(this.ambienceKind);
    }

    _startAmbient(kind) {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      this._stopAmbientNodes();
      try {
        // 바람 소리: 낮은 대역의 노이즈 루프
        const src = ctx.createBufferSource();
        src.buffer = this._noise();
        src.loop = true;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = kind === 'night' ? 420 : 760;
        const g = ctx.createGain();
        g.gain.value = kind === 'night' ? 0.038 : 0.026;
        // 느린 숨결 변조
        const lfo = ctx.createOscillator();
        lfo.frequency.value = kind === 'night' ? 0.09 : 0.14;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = kind === 'night' ? 0.018 : 0.012;
        lfo.connect(lfoGain); lfoGain.connect(g.gain);
        src.connect(filt); filt.connect(g); g.connect(this.master);
        src.start(0); lfo.start(0);
        this.ambNodes.push(src, lfo, g);

        // 일정 간격으로 부엉이(밤) 또는 새소리(낮)
        const schedule = () => {
          if (this.ambienceKind !== kind || this.muted || !this.ctx) return;
          if (kind === 'night') this._owl(this.ctx.currentTime + 0.05);
          else this._bird(this.ctx.currentTime + 0.05);
          this.ambTimer = setTimeout(schedule, kind === 'night' ? 7000 + Math.random() * 5000 : 9000 + Math.random() * 7000);
        };
        this.ambTimer = setTimeout(schedule, kind === 'night' ? 2600 : 4200);
      } catch (e) { /* ignore */ }
    }

    _stopAmbientNodes() {
      if (this.ambTimer) { clearTimeout(this.ambTimer); this.ambTimer = null; }
      for (const n of this.ambNodes) {
        try { if (typeof n.stop === 'function') n.stop(); } catch (e) {}
        try { n.disconnect(); } catch (e) {}
      }
      this.ambNodes = [];
    }

    stopAmbience() {
      this.ambienceKind = 'none';
      this._stopAmbientNodes();
    }
  }

  root.FeignAudio = new FeignAudioEngine();
})(typeof globalThis !== 'undefined' ? globalThis : this);
