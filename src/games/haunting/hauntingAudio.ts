/**
 * THE HAUNTING — Procedural Horror Audio System
 *
 * Uses Web Audio API to generate atmospheric horror soundscapes,
 * spatial 3D audio, horror stingers, and dynamic tension music.
 * No external audio files needed — everything is synthesized.
 */

// ─── Audio Manager ───────────────────────────────────────────────────────────

export class HauntingAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  // Active oscillators/sources
  private ambientDrone: OscillatorNode | null = null;
  private ambientWind: OscillatorNode | null = null;
  private heartbeat: { osc: OscillatorNode; gain: GainNode } | null = null;
  private activeTimers: ReturnType<typeof setTimeout>[] = [];

  private initialized = false;
  private muted = false;

  // ─── Initialize ────────────────────────────────────────────────────────

  async init() {
    if (this.initialized) return;

    try {
      this.ctx = new AudioContext();
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      // Master volume
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.3;
      this.masterGain.connect(this.ctx.destination);

      // Channel gains
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.4;
      this.ambientGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.6;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.2;
      this.musicGain.connect(this.masterGain);

      this.initialized = true;
    } catch (e) {
      console.warn('[HAUNTING_AUDIO] Failed to init:', e);
    }
  }

  // ─── Ambient Soundscape ────────────────────────────────────────────────

  startAmbient() {
    if (!this.ctx || !this.ambientGain) return;

    // Deep drone (low frequency rumble)
    this.ambientDrone = this.ctx.createOscillator();
    this.ambientDrone.type = 'sawtooth';
    this.ambientDrone.frequency.value = 40;

    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 80;
    droneFilter.Q.value = 2;

    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.15;

    this.ambientDrone.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.ambientGain);
    this.ambientDrone.start();

    // Wind noise (filtered noise)
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.3;
    }

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 300;
    windFilter.Q.value = 1;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.08;

    // Modulate wind intensity
    const windLFO = this.ctx.createOscillator();
    windLFO.frequency.value = 0.1;
    const windLFOGain = this.ctx.createGain();
    windLFOGain.gain.value = 0.04;
    windLFO.connect(windLFOGain);
    windLFOGain.connect(windGain.gain);
    windLFO.start();

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ambientGain);
    windSource.start();
  }

  stopAmbient() {
    try {
      this.ambientDrone?.stop();
    } catch {}
    this.ambientDrone = null;
  }

  // ─── Horror Sound Effects ──────────────────────────────────────────────

  playDoorSlam() {
    if (!this.ctx || !this.sfxGain) return;

    // Impact noise burst
    const bufferSize = this.ctx.sampleRate * 0.3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / this.ctx.sampleRate;
      data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 15) * 0.8;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;

    source.connect(filter);
    filter.connect(this.sfxGain);
    source.start();
  }

  playWhisper() {
    if (!this.ctx || !this.sfxGain) return;

    // Breathy filtered noise
    const bufferSize = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / this.ctx.sampleRate;
      const envelope = Math.sin(Math.PI * t / 1.5) * 0.3;
      data[i] = (Math.random() * 2 - 1) * envelope;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2000;
    filter.Q.value = 5;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.15;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
  }

  playFootsteps() {
    if (!this.ctx || !this.sfxGain) return;

    // Series of impact sounds
    for (let i = 0; i < 4; i++) {
      const timer = setTimeout(() => {
        if (!this.ctx || !this.sfxGain) return;
        const bufSize = this.ctx.sampleRate * 0.1;
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < bufSize; j++) {
          const t = j / this.ctx.sampleRate;
          d[j] = (Math.random() * 2 - 1) * Math.exp(-t * 30) * 0.3;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 300;
        src.connect(filt);
        filt.connect(this.sfxGain!);
        src.start();
      }, i * 400 + Math.random() * 100);
      this.activeTimers.push(timer);
    }
  }

  playScream() {
    if (!this.ctx || !this.sfxGain) return;

    // High-frequency sweep with noise
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 800;
    osc.frequency.linearRampToValueAtTime(2000, this.ctx.currentTime + 0.3);
    osc.frequency.linearRampToValueAtTime(600, this.ctx.currentTime + 1.0);

    const gain = this.ctx.createGain();
    gain.gain.value = 0.3;
    gain.gain.linearRampToValueAtTime(0.5, this.ctx.currentTime + 0.1);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.0);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 1.0);
  }

  playGhostAppear() {
    if (!this.ctx || !this.sfxGain) return;

    // Eerie chord with detuned oscillators
    const freqs = [110, 138.59, 164.81]; // A2, C#3, E3 (A minor)
    freqs.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 30;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(0.15, this.ctx.currentTime + 0.5);
      gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 2.5);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 2.5);
    });
  }

  playColdBreath() {
    if (!this.ctx || !this.sfxGain) return;

    // Whooshing noise
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / this.ctx.sampleRate;
      const env = Math.sin(Math.PI * t / 2) * 0.2;
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1000;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.12;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
  }

  playEvidenceCollect() {
    if (!this.ctx || !this.sfxGain) return;

    // Pleasant discovery chime
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + i * 0.15 + 0.05);
      gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + i * 0.15 + 0.5);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(this.ctx.currentTime + i * 0.15);
      osc.stop(this.ctx.currentTime + i * 0.15 + 0.5);
    });
  }

  // ─── Heartbeat (low sanity) ────────────────────────────────────────────

  startHeartbeat(bpm: number = 80) {
    if (!this.ctx || !this.sfxGain || this.heartbeat) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 50;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();

    this.heartbeat = { osc, gain };

    // Pulse the gain to simulate heartbeat
    const pulse = () => {
      if (!this.ctx || !this.heartbeat) return;
      const now = this.ctx.currentTime;
      const beatDuration = 60 / bpm;

      // Double thump
      this.heartbeat.gain.gain.setValueAtTime(0, now);
      this.heartbeat.gain.gain.linearRampToValueAtTime(0.4, now + 0.05);
      this.heartbeat.gain.gain.linearRampToValueAtTime(0, now + 0.15);
      this.heartbeat.gain.gain.linearRampToValueAtTime(0.3, now + 0.25);
      this.heartbeat.gain.gain.linearRampToValueAtTime(0, now + 0.35);

      const timer = setTimeout(pulse, beatDuration * 1000);
      this.activeTimers.push(timer);
    };
    pulse();
  }

  stopHeartbeat() {
    try {
      this.heartbeat?.osc.stop();
    } catch {}
    this.heartbeat = null;
  }

  updateHeartbeatRate(sanity: number) {
    // Higher BPM at lower sanity
    if (sanity < 40 && !this.heartbeat) {
      this.startHeartbeat(80 + (40 - sanity) * 2);
    } else if (sanity >= 50 && this.heartbeat) {
      this.stopHeartbeat();
    }
  }

  // ─── Horror Event Dispatcher ───────────────────────────────────────────

  playHorrorEvent(eventType: string) {
    switch (eventType) {
      case 'DOOR_SLAM': this.playDoorSlam(); break;
      case 'WHISPER': this.playWhisper(); break;
      case 'FOOTSTEPS': this.playFootsteps(); break;
      case 'SCREAM': this.playScream(); break;
      case 'GHOST_APPEAR': this.playGhostAppear(); break;
      case 'COLD_BREATH': this.playColdBreath(); break;
      case 'SHADOW_MOVE': this.playGhostAppear(); break;
      case 'OBJECT_FALL': this.playDoorSlam(); break;
      case 'LIGHTS_FLICKER': this.playColdBreath(); break;
      case 'POWER_OUT': this.playScream(); break;
    }
  }

  // ─── Mute / Volume ─────────────────────────────────────────────────────

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain) {
      this.masterGain.gain.value = muted ? 0 : 0.3;
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  // ─── Cleanup ───────────────────────────────────────────────────────────

  dispose() {
    this.activeTimers.forEach(t => clearTimeout(t));
    this.activeTimers = [];

    this.stopAmbient();
    this.stopHeartbeat();

    try {
      this.ctx?.close();
    } catch {}

    this.ctx = null;
    this.initialized = false;
  }
}
