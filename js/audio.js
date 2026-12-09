// Tiny Web Audio wrapper: sound effects + looping background music + mute.
export class Audio {
  constructor(rawSounds) {
    this.raw = rawSounds;
    this.buffers = {};
    this.ctx = null;
    this.muted = false;
    try { this.muted = localStorage.getItem('bedroom_muted') === '1'; } catch (e) { /* storage blocked */ }
  }

  // Must be called from a click/tap (browsers block audio until then).
  async unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
    this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 0.32; this.musicBus.connect(this.master);
    await Promise.all(Object.entries(this.raw).map(async ([name, buf]) => {
      try { this.buffers[name] = await this.ctx.decodeAudioData(buf.slice(0)); } catch (e) { /* skip bad file */ }
    }));
  }

  play(name, { volume = 1, rate = 1 } = {}) {
    if (!this.ctx || !this.buffers[name]) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[name];
    src.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = volume;
    src.connect(g).connect(this.sfxBus);
    src.start();
  }

  startMusic(name = 'music_lofi_loop') {
    if (!this.ctx || !this.buffers[name] || this.music) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[name];
    src.loop = true;
    src.connect(this.musicBus);
    src.start();
    this.music = src;
  }

  // A looping sound you can fade in/out (ringtone, breathing, drone). Returns a handle.
  loop(name, volume = 1) {
    if (!this.ctx || !this.buffers[name]) return { set() {}, stop() {} };
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[name]; src.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0;
    src.connect(g).connect(this.sfxBus); src.start();
    const ctx = this.ctx;
    const h = {
      set(v, rate) { g.gain.setTargetAtTime(v, ctx.currentTime, 0.15); if (rate) src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.2); },
      stop() { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); src.stop(ctx.currentTime + 0.6); } catch (e) { /* already stopped */ } },
    };
    h.set(volume);
    return h;
  }

  // smoothly change background music volume (0..1 of its normal level) and speed
  musicTo(level = 1, rate = 1) {
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(0.32 * level, this.ctx.currentTime, 0.4);
    if (this.music) this.music.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.4);
  }

  toggleMute() {
    this.muted = !this.muted;
    try { localStorage.setItem('bedroom_muted', this.muted ? '1' : '0'); } catch (e) { /* ignore */ }
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.05);
    return this.muted;
  }

  suspend() { this.ctx?.suspend(); }
  resume() { this.ctx?.resume(); }
}
