// ============================================================================
// AUDIO: seluruh suara dibuat secara prosedural dengan Web Audio API.
// Tidak ada file audio eksternal, sehingga tidak ada aset yang bisa hilang.
// Volume master / ambience / SFX dipisah dan disimpan di localStorage.
// ============================================================================

const STORAGE_KEY = 'whoami-settings-v1';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambienceGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.ambientNodes = [];
    this.ambientStarted = false;
    this.creakTimer = 6;
    this.heartTimer = 0;
    this.settings = { master: 0.8, ambience: 0.65, sfx: 0.9 };
    this.loadSettings();
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.audio) Object.assign(this.settings, parsed.audio);
      }
    } catch (error) {
      // localStorage bisa diblokir; abaikan.
    }
  }

  saveSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      parsed.audio = { ...this.settings };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    } catch (error) {
      // abaikan
    }
  }

  /** Harus dipanggil dari gesture pengguna (klik tombol) karena kebijakan autoplay. */
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.settings.master;
    this.masterGain.connect(this.ctx.destination);
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = this.settings.ambience;
    this.ambienceGain.connect(this.masterGain);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.settings.sfx;
    this.sfxGain.connect(this.masterGain);

    // Buffer noise 2 detik dipakai ulang untuk angin, langkah, sting, dll.
    const length = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  }

  get ready() {
    return Boolean(this.ctx);
  }

  setVolumes({ master, ambience, sfx }) {
    if (master !== undefined) this.settings.master = master;
    if (ambience !== undefined) this.settings.ambience = ambience;
    if (sfx !== undefined) this.settings.sfx = sfx;
    if (this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.settings.master, this.ctx.currentTime, 0.05);
      this.ambienceGain.gain.setTargetAtTime(this.settings.ambience, this.ctx.currentTime, 0.05);
      this.sfxGain.gain.setTargetAtTime(this.settings.sfx, this.ctx.currentTime, 0.05);
    }
    this.saveSettings();
  }

  // --------------------------------------------------------------------------
  // Ambient
  // --------------------------------------------------------------------------
  startAmbient() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Angin: noise melalui bandpass yang bergerak pelan.
    const wind = ctx.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.7;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.09;
    wind.connect(windFilter).connect(windGain).connect(this.ambienceGain);
    // LFO untuk desir angin
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain).connect(windGain.gain);
    wind.start();
    lfo.start();

    // Drone rendah.
    const drone = ctx.createOscillator();
    drone.type = 'sine';
    drone.frequency.value = 46;
    const drone2 = ctx.createOscillator();
    drone2.type = 'sawtooth';
    drone2.frequency.value = 55.5;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 160;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.035;
    drone.connect(droneFilter);
    drone2.connect(droneFilter);
    droneFilter.connect(droneGain).connect(this.ambienceGain);
    drone.start();
    drone2.start();

    // Dengung listrik.
    const hum = ctx.createOscillator();
    hum.type = 'triangle';
    hum.frequency.value = 60;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.012;
    hum.connect(humGain).connect(this.ambienceGain);
    hum.start();

    this.ambientNodes = [wind, lfo, drone, drone2, hum, windGain, droneGain, humGain, windFilter, droneFilter, lfoGain];
    this.droneGain = droneGain;
    this.windGain = windGain;
    this.ambientStartedAt = now;
  }

  stopAmbient() {
    if (!this.ambientStarted) return;
    for (const node of this.ambientNodes) {
      try {
        if (typeof node.stop === 'function') node.stop();
        node.disconnect();
      } catch (error) {
        // node mungkin sudah berhenti
      }
    }
    this.ambientNodes = [];
    this.ambientStarted = false;
  }

  /** Dipanggil setiap frame saat gameplay untuk efek dinamis. */
  update(dt, { enemyDistance = 99, hunting = false, hidden = false } = {}) {
    if (!this.ctx) return;
    // Intensitas drone naik saat pocong dekat / perburuan aktif.
    if (this.droneGain) {
      const danger = hunting ? 1 : Math.max(0, 1 - enemyDistance / 14);
      const target = 0.035 + danger * 0.06 + (hidden ? 0.015 : 0);
      this.droneGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
    }
    // Suara rumah: derit / ketukan acak.
    this.creakTimer -= dt;
    if (this.creakTimer <= 0) {
      this.creakTimer = 9 + Math.random() * 16;
      this.randomHouseSound();
    }
    // Detak jantung saat bahaya dekat.
    if (enemyDistance < 12 || hunting) {
      this.heartTimer -= dt;
      if (this.heartTimer <= 0) {
        const closeness = hunting ? 0.9 : Math.max(0.25, 1 - enemyDistance / 12);
        this.playHeartbeat(closeness);
        this.heartTimer = hunting ? 0.62 : 1.5 - closeness * 0.8;
      }
    } else {
      this.heartTimer = 0;
    }
  }

  randomHouseSound() {
    const roll = Math.random();
    if (roll < 0.45) this.playCreak();
    else if (roll < 0.7) this.playDrip();
    else if (roll < 0.9) this.playWhisper();
    else this.playKnock();
  }

  // --------------------------------------------------------------------------
  // Helper node
  // --------------------------------------------------------------------------
  makeNoiseSource() {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    return source;
  }

  envelope(gainNode, peak, attack, decay, startTime = this.ctx.currentTime) {
    const gain = gainNode.gain;
    gain.cancelScheduledValues(startTime);
    gain.setValueAtTime(0.0001, startTime);
    gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startTime + attack);
    gain.exponentialRampToValueAtTime(0.0001, startTime + attack + decay);
  }

  // --------------------------------------------------------------------------
  // SFX dasar
  // --------------------------------------------------------------------------
  playFootstep(running = false) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = this.makeNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = running ? 900 : 600;
    const gain = ctx.createGain();
    this.envelope(gain, running ? 0.15 : 0.09, 0.004, 0.09, now);
    src.connect(filter).connect(gain).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.15);
    // Thump rendah
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.09);
    const og = ctx.createGain();
    this.envelope(og, 0.08, 0.003, 0.1, now);
    osc.connect(og).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playPaper() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = this.makeNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1600;
    const gain = ctx.createGain();
    this.envelope(gain, 0.1, 0.01, 0.22, now);
    src.connect(filter).connect(gain).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.3);
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
    const og = ctx.createGain();
    this.envelope(og, 0.035, 0.01, 0.12, now);
    osc.connect(og).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playCorrect() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      this.envelope(gain, 0.075, 0.01, 0.6, now + index * 0.09);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now + index * 0.09);
      osc.stop(now + index * 0.09 + 0.8);
    });
  }

  playWrong() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    for (const freq of [110, 116.5, 164]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.9);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      const gain = ctx.createGain();
      this.envelope(gain, 0.07, 0.005, 1.0, now);
      osc.connect(filter).connect(gain).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.1);
    }
    const src = this.makeNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 300;
    const gain = ctx.createGain();
    this.envelope(gain, 0.09, 0.004, 0.7, now);
    src.connect(filter).connect(gain).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.9);
  }

  playHuntStart() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(70, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.7);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 0.7);
    const gain = ctx.createGain();
    this.envelope(gain, 0.09, 0.02, 1.1, now);
    osc.connect(filter).connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.3);
    this.playKnock(0.12);
  }

  playJumpscare() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Ledakan noise
    const src = this.makeNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + 0.9);
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    this.envelope(gain, 0.5, 0.003, 1.2, now);
    src.connect(filter).connect(gain).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 1.3);
    // "Jeritan" sawtooth
    for (const [freq, detune] of [[780, 0], [920, 30], [420, -20]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.3, now + 1.0);
      osc.detune.value = detune;
      const g = ctx.createGain();
      this.envelope(g, 0.16, 0.005, 1.1, now);
      osc.connect(g).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.2);
    }
    // Boom rendah
    const boom = ctx.createOscillator();
    boom.frequency.setValueAtTime(120, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 1.2);
    const bg = ctx.createGain();
    this.envelope(bg, 0.4, 0.005, 1.4, now);
    boom.connect(bg).connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 1.5);
  }

  playWin() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      this.envelope(gain, 0.08, 0.02, 1.4, now + index * 0.16);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now + index * 0.16);
      osc.stop(now + index * 0.16 + 1.6);
    });
  }

  playDoor() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.linearRampToValueAtTime(70, now + 1.1);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.linearRampToValueAtTime(220, now + 1.1);
    filter.Q.value = 6;
    const gain = ctx.createGain();
    this.envelope(gain, 0.08, 0.05, 1.1, now);
    osc.connect(filter).connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.3);
  }

  playHide() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = this.makeNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const gain = ctx.createGain();
    this.envelope(gain, 0.07, 0.02, 0.3, now);
    src.connect(filter).connect(gain).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.4);
  }

  playCreak() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const base = 140 + Math.random() * 120;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 0.6, now + 1.2);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value = 8;
    const gain = ctx.createGain();
    this.envelope(gain, 0.035, 0.1, 1.2, now);
    osc.connect(filter).connect(gain).connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 1.5);
  }

  playDrip() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(1400 + Math.random() * 500, now);
    osc.frequency.exponentialRampToValueAtTime(500, now + 0.12);
    const gain = ctx.createGain();
    this.envelope(gain, 0.035, 0.003, 0.18, now);
    osc.connect(gain).connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playWhisper() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = this.makeNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.linearRampToValueAtTime(1800, now + 0.8);
    filter.Q.value = 10;
    const gain = ctx.createGain();
    this.envelope(gain, 0.04, 0.2, 0.9, now);
    src.connect(filter).connect(gain).connect(this.ambienceGain);
    src.start(now);
    src.stop(now + 1.3);
  }

  playKnock(volume = 0.08) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(120, now + i * 0.16);
      osc.frequency.exponentialRampToValueAtTime(55, now + i * 0.16 + 0.1);
      const gain = ctx.createGain();
      this.envelope(gain, volume, 0.004, 0.16, now + i * 0.16);
      osc.connect(gain).connect(this.ambienceGain);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.2);
    }
  }

  playHeartbeat(intensity = 0.6) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.2;
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(70, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.12);
      const gain = ctx.createGain();
      this.envelope(gain, 0.16 * intensity * (i ? 0.7 : 1), 0.006, 0.16, t);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.22);
    }
  }

  /** Langkah pocong, diposisikan secara stereo relatif terhadap kamera. */
  playEnemyHop(enemyPosition, cameraPosition, cameraYaw, intensity = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dx = enemyPosition.x - cameraPosition.x;
    const dz = enemyPosition.z - cameraPosition.z;
    const distance = Math.hypot(dx, dz);
    const attenuation = Math.max(0, Math.min(1, 1 - distance / 20)) ** 1.6;
    if (attenuation <= 0.01) return;
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);
    const pan = Math.max(-1, Math.min(1, (dx * rightX + dz * rightZ) / Math.max(0.001, distance)));

    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(78, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    const gain = ctx.createGain();
    this.envelope(gain, 0.22 * attenuation * intensity, 0.006, 0.24, now);
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;

    const src = this.makeNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const ng = ctx.createGain();
    this.envelope(ng, 0.12 * attenuation * intensity, 0.004, 0.16, now);
    src.connect(filter).connect(ng).connect(panner);

    osc.connect(gain).connect(panner);
    panner.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
    src.start(now);
    src.stop(now + 0.25);
  }

  /** Napas pocong saat mengejar. */
  playEnemyBreath(enemyPosition, cameraPosition, cameraYaw) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dx = enemyPosition.x - cameraPosition.x;
    const dz = enemyPosition.z - cameraPosition.z;
    const distance = Math.hypot(dx, dz);
    const attenuation = Math.max(0, Math.min(1, 1 - distance / 14)) ** 1.5;
    if (attenuation <= 0.02) return;
    const src = this.makeNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.linearRampToValueAtTime(1100, now + 0.5);
    filter.Q.value = 3;
    const gain = ctx.createGain();
    this.envelope(gain, 0.06 * attenuation, 0.12, 0.6, now);
    const panner = ctx.createStereoPanner();
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);
    panner.pan.value = Math.max(-1, Math.min(1, (dx * rightX + dz * rightZ) / Math.max(0.001, distance)));
    src.connect(filter).connect(gain).connect(panner);
    panner.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.8);
  }
}
