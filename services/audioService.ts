import { Difficulty } from '../types';

class AudioService {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private isMusicMuted: boolean = false;
  private nextNoteTime: number = 0;
  private isPlayingMusic: boolean = false;
  private timerID: number | null = null;
  private melodyIndex: number = 0;
  private currentDifficulty: Difficulty = 'EASY';

  // --- Melodies ---
  
  // Theme 1: Happy/Korobeiniki (Easy/Medium)
  // E5, B4, C5, D5, C5, B4, A4, A4, C5, E5, D5, C5, B4, C5, D5, E5, C5, A4, A4
  private melodyHappy = [
    659.25, 493.88, 523.25, 587.33, 523.25, 493.88, 440.00, 440.00, 523.25, 659.25, 587.33, 523.25, 493.88, 523.25, 587.33, 659.25, 523.25, 440.00, 440.00
  ];
  private rhythmHappy = [
    1, 0.5, 0.5, 1, 0.5, 0.5, 1, 0.5, 0.5, 1, 0.5, 0.5, 1.5, 0.5, 1, 1, 1, 1, 2
  ];

  // Theme 2: Tense/Dark (Hard/Challenge)
  // Low notes, chromatic movement: C3, C#3, D3, C#3, C3...
  private melodyTense = [
    130.81, 138.59, 146.83, 138.59, 130.81, 138.59, 146.83, 155.56, 146.83, 138.59
  ];
  private rhythmTense = [
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1
  ];

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Music Volume Pipeline
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.05; // Very low background volume
      this.musicGain.connect(this.ctx.destination);

      // SFX Volume Pipeline
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.3; // Louder for SFX
      this.sfxGain.connect(this.ctx.destination);
    }
  }

  setDifficulty(difficulty: Difficulty) {
    this.currentDifficulty = difficulty;
    // Restart music to apply new theme immediately if playing
    if (this.isPlayingMusic) {
      this.stopMusic();
      this.startMusic();
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(e => console.warn("Audio Context resume failed", e));
    }
  }

  toggleMusicMute(muted: boolean) {
    this.isMusicMuted = muted;
    if (this.musicGain) {
      // Ramp to avoid clicks
      const currentTime = this.ctx?.currentTime || 0;
      this.musicGain.gain.setTargetAtTime(muted ? 0 : 0.05, currentTime, 0.1);
    }
  }

  playWinSound() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, t); // C5
    osc.frequency.exponentialRampToValueAtTime(1046.5, t + 0.1); // C6
    
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(1, t + 0.05);
    env.gain.exponentialRampToValueAtTime(0.01, t + 0.4);

    osc.connect(env);
    env.connect(this.sfxGain);
    
    osc.start(t);
    osc.stop(t + 0.4);
  }

  playWrongSound() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.linearRampToValueAtTime(100, t + 0.3);
    
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(1, t + 0.05);
    env.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

    osc.connect(env);
    env.connect(this.sfxGain);
    
    osc.start(t);
    osc.stop(t + 0.3);
  }

  playTimeoutSound() {
     this.resume();
     if (!this.ctx || !this.sfxGain) return;
     const t = this.ctx.currentTime;
     const osc = this.ctx.createOscillator();
     const env = this.ctx.createGain();
     
     osc.type = 'square';
     osc.frequency.setValueAtTime(100, t);
     osc.frequency.exponentialRampToValueAtTime(50, t + 0.5);
     
     env.gain.setValueAtTime(0, t);
     env.gain.linearRampToValueAtTime(0.5, t + 0.1);
     env.gain.linearRampToValueAtTime(0, t + 0.5);
 
     osc.connect(env);
     env.connect(this.sfxGain);
     
     osc.start(t);
     osc.stop(t + 0.5);
  }

  startMusic() {
    if (this.isPlayingMusic) return;
    this.init();
    this.isPlayingMusic = true;
    this.melodyIndex = 0;
    this.nextNoteTime = this.ctx!.currentTime + 0.1;
    this.scheduleMusic();
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.timerID) {
      window.clearTimeout(this.timerID);
    }
  }

  private scheduleMusic() {
    if (!this.isPlayingMusic || !this.ctx || !this.musicGain) return;

    const lookahead = 25.0; // ms
    const scheduleAheadTime = 0.1; // seconds

    while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadTime) {
      this.playNote(this.nextNoteTime);
      
      // Determine rhythm and tempo based on difficulty
      let durationBase = 0.4; // Base tempo (Easy)
      let currentRhythm = this.rhythmHappy;

      if (this.currentDifficulty === 'MEDIUM') {
        durationBase = 0.3; // Faster
      } else if (this.currentDifficulty === 'HARD') {
        currentRhythm = this.rhythmTense;
        durationBase = 0.5; // Slow, heavy
      } else if (this.currentDifficulty === 'CHALLENGE') {
        currentRhythm = this.rhythmTense;
        durationBase = 0.25; // Very Fast
      }

      const duration = currentRhythm[this.melodyIndex] * durationBase; 
      this.nextNoteTime += duration;
      
      this.melodyIndex++;
      const currentMelody = (this.currentDifficulty === 'HARD' || this.currentDifficulty === 'CHALLENGE') 
        ? this.melodyTense 
        : this.melodyHappy;

      if (this.melodyIndex >= currentMelody.length) {
        this.melodyIndex = 0;
      }
    }

    this.timerID = window.setTimeout(() => this.scheduleMusic(), lookahead);
  }

  private playNote(time: number) {
    if (!this.ctx || !this.musicGain) return;
    
    const currentMelody = (this.currentDifficulty === 'HARD' || this.currentDifficulty === 'CHALLENGE') 
      ? this.melodyTense 
      : this.melodyHappy;
      
    const currentRhythm = (this.currentDifficulty === 'HARD' || this.currentDifficulty === 'CHALLENGE') 
      ? this.rhythmTense 
      : this.rhythmHappy;
    
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    
    // Hard/Challenge uses Sawtooth for edgier sound, Easy/Medium uses Square
    osc.type = (this.currentDifficulty === 'HARD' || this.currentDifficulty === 'CHALLENGE') ? 'sawtooth' : 'square';
    osc.frequency.value = currentMelody[this.melodyIndex];
    
    // Adjust tempo multiplier again here for envelope calculation
    let tempoMultiplier = 0.4;
    if (this.currentDifficulty === 'MEDIUM') tempoMultiplier = 0.3;
    if (this.currentDifficulty === 'HARD') tempoMultiplier = 0.5;
    if (this.currentDifficulty === 'CHALLENGE') tempoMultiplier = 0.25;

    const duration = currentRhythm[this.melodyIndex] * tempoMultiplier;
    
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(0.3, time + 0.05);
    env.gain.setValueAtTime(0.3, time + duration - 0.05);
    env.gain.linearRampToValueAtTime(0, time + duration);
    
    osc.connect(env);
    env.connect(this.musicGain);
    
    osc.start(time);
    osc.stop(time + duration + 0.1);
  }
}

export const audioService = new AudioService();