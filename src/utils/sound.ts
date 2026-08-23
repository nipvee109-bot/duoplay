// Web Audio API Sound & Music Synthesizer for DuoPlay
// Zero external files needed, 100% offline, procedural & instant synthesized sounds

import { haptic } from '../services/hapticService';

export type MusicState = 'discovery' | 'lobby' | 'gameplay' | 'result' | 'none';

export interface AudioSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  masterMuted: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
}

const SETTINGS_KEY = 'duoplay_audio_settings';

class SoundEffects {
  private ctx: AudioContext | null = null;
  private musicGainNode: GainNode | null = null;
  private sfxGainNode: GainNode | null = null;
  private masterGainNode: GainNode | null = null;

  public settings: AudioSettings = {
    masterVolume: 0.8,
    musicVolume: 0.45,
    sfxVolume: 0.8,
    masterMuted: false,
    musicMuted: false,
    sfxMuted: false
  };

  private currentMusicState: MusicState = 'none';
  private musicTimer: any = null;
  private musicStep: number = 0;
  private isUnlocked: boolean = false;
  private lastPlayedMap: Record<string, number> = {};

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(SETTINGS_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          this.settings = { ...this.settings, ...parsed };
        } else {
          // Backward compatibility with duoplay_sound_enabled
          const legacy = localStorage.getItem('duoplay_sound_enabled');
          if (legacy !== null) {
            this.settings.masterMuted = legacy === 'false';
          }
        }
      } catch {}

      // Browser Autoplay policy unlocker
      const unlockAudio = () => {
        if (!this.isUnlocked) {
          const c = this.getContext();
          if (c && c.state === 'suspended') {
            c.resume().then(() => {
              this.isUnlocked = true;
            }).catch(() => {});
          } else if (c && c.state === 'running') {
            this.isUnlocked = true;
          }
        }
      };
      window.addEventListener('pointerdown', unlockAudio, { once: false, passive: true });
      window.addEventListener('keydown', unlockAudio, { once: false, passive: true });

      // Tab visibility change handler
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        } else {
          if (this.ctx && this.ctx.state === 'suspended' && this.isUnlocked) {
            this.ctx.resume().catch(() => {});
          }
        }
      });
    }
  }

  // Backward compatibility property
  get enabled(): boolean {
    return !this.settings.masterMuted;
  }
  set enabled(val: boolean) {
    this.settings.masterMuted = !val;
    this.saveSettings();
  }

  public saveSettings() {
    if (typeof window !== 'undefined') {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
      localStorage.setItem('duoplay_sound_enabled', String(!this.settings.masterMuted));
      window.dispatchEvent(new CustomEvent('duoplay_audio_settings_updated', { detail: this.settings }));
      window.dispatchEvent(new CustomEvent('duoplay_sound_toggle', { detail: !this.settings.masterMuted }));
    }
    this.updateGainNodes();
  }

  public updateSettings(partial: Partial<AudioSettings>) {
    this.settings = { ...this.settings, ...partial };
    this.saveSettings();
  }

  public toggle(): boolean {
    this.settings.masterMuted = !this.settings.masterMuted;
    this.saveSettings();
    if (!this.settings.masterMuted) {
      this.playClick();
    }
    return !this.settings.masterMuted;
  }

  public toggleMusic(): boolean {
    this.settings.musicMuted = !this.settings.musicMuted;
    this.saveSettings();
    return !this.settings.musicMuted;
  }

  public toggleSfx(): boolean {
    this.settings.sfxMuted = !this.settings.sfxMuted;
    this.saveSettings();
    return !this.settings.sfxMuted;
  }

  private getContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGainNode = this.ctx.createGain();
        this.musicGainNode = this.ctx.createGain();
        this.sfxGainNode = this.ctx.createGain();

        this.musicGainNode.connect(this.masterGainNode);
        this.sfxGainNode.connect(this.masterGainNode);
        this.masterGainNode.connect(this.ctx.destination);

        this.updateGainNodes();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && this.isUnlocked) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private updateGainNodes() {
    if (!this.ctx || !this.masterGainNode || !this.musicGainNode || !this.sfxGainNode) return;
    const now = this.ctx.currentTime;

    const effectiveMaster = this.settings.masterMuted ? 0 : this.settings.masterVolume;
    const effectiveMusic = this.settings.musicMuted ? 0 : this.settings.musicVolume;
    const effectiveSfx = this.settings.sfxMuted ? 0 : this.settings.sfxVolume;

    this.masterGainNode.gain.cancelScheduledValues(now);
    this.masterGainNode.gain.setValueAtTime(effectiveMaster, now);

    this.musicGainNode.gain.cancelScheduledValues(now);
    this.musicGainNode.gain.setValueAtTime(effectiveMusic, now);

    this.sfxGainNode.gain.cancelScheduledValues(now);
    this.sfxGainNode.gain.setValueAtTime(effectiveSfx, now);
  }

  // Deduplication guard
  private shouldPlay(eventId: string, minIntervalMs: number = 35): boolean {
    if (this.settings.masterMuted || this.settings.sfxMuted) return false;
    const now = Date.now();
    const last = this.lastPlayedMap[eventId] || 0;
    if (now - last < minIntervalMs) return false;
    this.lastPlayedMap[eventId] = now;
    return true;
  }

  // ─── PROCEDURAL BGM ENGINE ──────────────────────────────────────────────

  public setMusicState(state: MusicState) {
    if (this.currentMusicState === state) return;
    this.currentMusicState = state;

    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    if (state === 'none') {
      return;
    }

    this.musicStep = 0;
    const intervalMs = state === 'gameplay' ? 240 : state === 'lobby' ? 320 : state === 'result' ? 280 : 450;
    this.musicTimer = setInterval(() => this.tickMusic(state), intervalMs);
  }

  public getMusicState(): MusicState {
    return this.currentMusicState;
  }

  private tickMusic(state: MusicState) {
    if (this.settings.masterMuted || this.settings.musicMuted) return;
    const ctx = this.getContext();
    if (!ctx || !this.musicGainNode || ctx.state !== 'running') return;
    const musicNode = this.musicGainNode;

    try {
      const t = ctx.currentTime;
      this.musicStep++;

      if (state === 'discovery') {
        // Discovery: Calming, ambient arpeggios
        const chordA = [261.63, 329.63, 392.0, 493.88]; // Cmaj7
        const chordB = [220.0, 261.63, 329.63, 392.0]; // Am7
        const chordC = [174.61, 220.0, 261.63, 329.63]; // Fmaj7
        const chordD = [196.0, 246.94, 293.66, 392.0]; // G7
        const progression = [chordA, chordB, chordC, chordD];

        const bar = Math.floor((this.musicStep % 32) / 8);
        const noteIdx = this.musicStep % 4;
        const freq = progression[bar][noteIdx] * (noteIdx === 0 ? 0.5 : 1);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.04, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);

        osc.connect(gain);
        gain.connect(musicNode);
        osc.start(t);
        osc.stop(t + 0.6);
      } else if (state === 'lobby') {
        // Lobby: Upbeat chill groove
        const bassNotes = [130.81, 130.81, 164.81, 146.83];
        const stepMod = this.musicStep % 8;

        if (stepMod === 0 || stepMod === 3 || stepMod === 6) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(bassNotes[Math.floor((this.musicStep % 16) / 4)], t);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
          osc.connect(gain);
          gain.connect(musicNode);
          osc.start(t);
          osc.stop(t + 0.25);
        }

        // Soft chord stab on 2 and 4
        if (stepMod === 2 || stepMod === 6) {
          [523.25, 659.25].forEach((f) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(0.03, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
            osc.connect(gain);
            gain.connect(musicNode);
            osc.start(t);
            osc.stop(t + 0.2);
          });
        }
      } else if (state === 'gameplay') {
        // Gameplay: Driving energetic pulse
        const stepMod = this.musicStep % 16;
        const melody = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
        const freq = melody[stepMod % melody.length];

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.04, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(musicNode);
        osc.start(t);
        osc.stop(t + 0.18);

        // Pulse kick
        if (stepMod % 4 === 0) {
          const kick = ctx.createOscillator();
          const kickGain = ctx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(140, t);
          kick.frequency.exponentialRampToValueAtTime(45, t + 0.1);
          kickGain.gain.setValueAtTime(0.12, t);
          kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          kick.connect(kickGain);
          kickGain.connect(musicNode);
          kick.start(t);
          kick.stop(t + 0.12);
        }
      } else if (state === 'result') {
        // Result: Celebration arpeggios
        const fanfareNotes = [523.25, 659.25, 783.99, 1046.5];
        const note = fanfareNotes[this.musicStep % fanfareNotes.length];

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, t);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(musicNode);
        osc.start(t);
        osc.stop(t + 0.35);
      }
    } catch {}
  }

  // ─── CORE UI SFX ────────────────────────────────────────────────────────

  playClick() {
    haptic.trigger('light');
    if (!this.shouldPlay('click')) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {}
  }

  playHover() {
    if (!this.shouldPlay('hover', 60)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, ctx.currentTime);
      gain.gain.setValueAtTime(0.02, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.03);
    } catch {}
  }

  playSuccess() {
    haptic.trigger('success');
    if (!this.shouldPlay('success', 100)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + i * 0.07;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.28);

        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start(startTime);
        osc.stop(startTime + 0.28);
      });
    } catch {}
  }

  playCorrect() {
    this.playSuccess();
  }

  playWrong() {
    this.playError();
  }

  playError() {
    haptic.trigger('error');
    if (!this.shouldPlay('error', 100)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(140, ctx.currentTime + 0.25);

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {}
  }

  // ─── LOBBY & EVENT SFX ──────────────────────────────────────────────────

  playJoin() {
    haptic.trigger('medium');
    if (!this.shouldPlay('join', 100)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const notes = [440, 554.37];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.08;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } catch {}
  }

  playLeave() {
    if (!this.shouldPlay('leave', 100)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const notes = [554.37, 440];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.08;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } catch {}
  }

  playReady() {
    haptic.trigger('success');
    if (!this.shouldPlay('ready', 80)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const notes = [493.88, 659.25];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.06;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    } catch {}
  }

  playUnready() {
    if (!this.shouldPlay('unready', 80)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const notes = [659.25, 493.88];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.06;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    } catch {}
  }

  playHostChange() {
    haptic.trigger('medium');
    if (!this.shouldPlay('host_change', 200)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const fanfare = [523.25, 659.25, 783.99];
      fanfare.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.09;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    } catch {}
  }

  playSiren() {
    haptic.trigger('warning');
    if (!this.shouldPlay('siren', 300)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + 0.2);
      osc.frequency.linearRampToValueAtTime(440, ctx.currentTime + 0.4);

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch {}
  }

  // ─── COUNTDOWN & GAMEPLAY SFX ───────────────────────────────────────────

  playCountdown(count: number) {
    if (count <= 0) {
      this.playBeep(true);
    } else {
      this.playBeep(false);
    }
  }

  playBeep(isHigh = false) {
    haptic.trigger(isHigh ? 'heavy' : 'light');
    if (!this.shouldPlay(`beep_${isHigh}`, 100)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isHigh ? 987.77 : 440, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + (isHigh ? 0.3 : 0.12));
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + (isHigh ? 0.3 : 0.12));
    } catch {}
  }

  playTimerTick() {
    this.playBeep(false);
  }

  playTimerWarning() {
    this.playBeep(true);
  }

  playHit() {
    haptic.trigger('medium');
    if (!this.shouldPlay('hit', 50)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {}
  }

  playMiss() {
    haptic.trigger('light');
    if (!this.shouldPlay('miss', 50)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(180, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch {}
  }

  playCombo(level: number = 1) {
    haptic.trigger('medium');
    if (!this.shouldPlay('combo', 80)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const baseFreq = 440 + Math.min(level, 10) * 45;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {}
  }

  playReveal() {
    haptic.trigger('medium');
    if (!this.shouldPlay('reveal', 150)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const chords = [440, 554.37, 659.25, 880];
      chords.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      });
    } catch {}
  }

  playReaction() {
    haptic.trigger('light');
    if (!this.shouldPlay('reaction', 60)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.07);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {}
  }

  playVote() {
    haptic.trigger('light');
    if (!this.shouldPlay('vote', 50)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {}
  }

  // ─── RESULT & CELEBRATION SFX ───────────────────────────────────────────

  playVictory() {
    this.playGolfWinner();
  }

  playDefeat() {
    this.playError();
  }

  playPodium() {
    this.playReveal();
  }

  playRematch() {
    this.playSuccess();
  }

  // ─── GOLF & ACTION GAME SFX ─────────────────────────────────────────────

  playGolfAimTick() {
    if (!this.shouldPlay('golf_aim', 40)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.02);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start();
      osc.stop(ctx.currentTime + 0.02);
    } catch {}
  }

  playGolfSwing(powerPct: number = 50) {
    haptic.trigger('medium');
    if (!this.shouldPlay('golf_swing', 100)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const baseFreq = 200 + (powerPct / 100) * 300;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq * 0.5, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.8, t + 0.08);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start(t);
      osc.stop(t + 0.12);

      const strike = ctx.createOscillator();
      const strikeGain = ctx.createGain();
      strike.type = 'sine';
      strike.frequency.setValueAtTime(1200, t + 0.04);
      strike.frequency.exponentialRampToValueAtTime(300, t + 0.1);
      strikeGain.gain.setValueAtTime(0.25, t + 0.04);
      strikeGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      strike.connect(strikeGain);
      strikeGain.connect(this.sfxGainNode);
      strike.start(t + 0.04);
      strike.stop(t + 0.14);
    } catch {}
  }

  playGolfBounce(intensity: number = 0.5) {
    haptic.trigger('light');
    if (!this.shouldPlay('golf_bounce', 50)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580 + intensity * 300, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.06);
      gain.gain.setValueAtTime(Math.min(0.2, 0.05 + intensity * 0.15), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start(t);
      osc.stop(t + 0.06);
    } catch {}
  }

  playGolfBoost() {
    haptic.trigger('medium');
    if (!this.shouldPlay('golf_boost', 80)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, t);
      osc.frequency.exponentialRampToValueAtTime(900, t + 0.2);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start(t);
      osc.stop(t + 0.25);
    } catch {}
  }

  playGolfHazard() {
    haptic.trigger('error');
    if (!this.shouldPlay('golf_hazard', 120)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.linearRampToValueAtTime(110, t + 0.35);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start(t);
      osc.stop(t + 0.35);
    } catch {}
  }

  playGolfHoleIn() {
    haptic.trigger('success');
    if (!this.shouldPlay('golf_hole_in', 200)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    try {
      const t = ctx.currentTime;
      const dropNotes = [320, 240, 180];
      dropNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + idx * 0.04;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.15, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start(start);
        osc.stop(start + 0.08);
      });

      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + 0.15 + i * 0.08;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
        osc.connect(gain);
        gain.connect(this.sfxGainNode!);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    } catch {}
  }

  playGolfTurnChange() {
    haptic.trigger('light');
    if (!this.shouldPlay('golf_turn', 80)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.1);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGainNode);
      osc.start(t);
      osc.stop(t + 0.15);
    } catch {}
  }

  playGolfWinner() {
    haptic.trigger('success');
    if (!this.shouldPlay('golf_winner', 300)) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGainNode) return;
    try {
      const t = ctx.currentTime;
      const chords = [
        [523.25, 659.25, 783.99],
        [587.33, 739.99, 880.0],
        [659.25, 830.61, 987.77],
        [1046.5, 1318.51, 1567.98]
      ];
      chords.forEach((chord, step) => {
        const start = t + step * 0.14;
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.1, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
          osc.connect(gain);
          gain.connect(this.sfxGainNode!);
          osc.start(start);
          osc.stop(start + 0.4);
        });
      });
    } catch {}
  }
}

export const sound = new SoundEffects();
