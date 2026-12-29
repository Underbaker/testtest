import { STEP_COUNT, TRACK_COUNT, findSound, getAllSounds, isTrackAudible } from './music.js';

function waveformSample(phase, waveform) {
  const cycle = phase / (2 * Math.PI);
  if (waveform === 'square') return Math.sin(phase) >= 0 ? 1 : -1;
  if (waveform === 'sawtooth') return 2 * (cycle - Math.floor(cycle + 0.5));
  if (waveform === 'triangle') return 2 * Math.abs(2 * (cycle - Math.floor(cycle + 0.5))) - 1;
  return Math.sin(phase);
}

export class AudioEngine {
  constructor() {
    this.context = null;
    this.masterGain = null;
    this.trackGains = [];
    this.buffers = new Map();
    this.state = null;
    this.timer = null;
    this.nextStepTime = 0;
    this.currentStep = 0;
    this.onStep = null;
  }

  async ensureContext() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Web Audio n’est pas disponible.');
      this.context = new AudioContextClass();
      this.masterGain = this.context.createGain();
      this.masterGain.connect(this.context.destination);
      this.trackGains = Array.from({ length: TRACK_COUNT }, () => {
        const gain = this.context.createGain();
        gain.connect(this.masterGain);
        return gain;
      });
    }
    if (this.context.state === 'suspended') await this.context.resume();
    if (this.state) this.setState(this.state);
    return this.context;
  }

  setState(state) {
    this.state = state;
    if (!this.context) return;
    this.masterGain.gain.setTargetAtTime(state.masterVolume, this.context.currentTime, 0.01);
    state.tracks.forEach((track, index) => {
      this.trackGains[index].gain.setTargetAtTime(track.volume, this.context.currentTime, 0.01);
    });
    getAllSounds(state).forEach((sound) => this.registerSound(sound));
  }

  registerSound(sound) {
    if (!this.context || this.buffers.has(sound.id)) return;
    this.buffers.set(sound.id, this.createBuffer(sound));
  }

  createBuffer(sound) {
    const sampleRate = this.context.sampleRate;
    const length = Math.max(1, Math.floor(sound.duration * sampleRate));
    const buffer = this.context.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let phase = 0;
    for (let index = 0; index < length; index += 1) {
      const time = index / sampleRate;
      const progress = time / sound.duration;
      const envelope = Math.min(1, time / 0.005) * Math.pow(1 - progress, 2);
      let sample = 0;
      if (sound.kind === 'noise') {
        sample = (Math.random() * 2 - 1) * envelope;
      } else {
        const frequency = sound.pitchDrop
          ? Math.max(20, sound.frequency * (1 - progress * 0.85))
          : sound.frequency;
        phase += (2 * Math.PI * frequency) / sampleRate;
        sample = waveformSample(phase, sound.waveform) * envelope;
      }
      data[index] = sample * 0.8;
    }
    return buffer;
  }

  playSound(soundId, trackIndex = null, when = null) {
    if (!this.context || !this.state) return;
    const sound = findSound(this.state, soundId);
    this.registerSound(sound);
    const source = this.context.createBufferSource();
    source.buffer = this.buffers.get(sound.id);
    const destination = trackIndex === null ? this.masterGain : this.trackGains[trackIndex];
    source.connect(destination || this.masterGain);
    source.start(when ?? this.context.currentTime);
  }

  async playPad(trackIndex) {
    await this.ensureContext();
    this.playSound(this.state.tracks[trackIndex].soundId);
  }

  async start() {
    await this.ensureContext();
    if (this.timer) return;
    this.currentStep = 0;
    this.nextStepTime = this.context.currentTime + 0.05;
    this.timer = setInterval(() => this.scheduler(), 25);
  }

  scheduler() {
    if (!this.context || !this.state) return;
    while (this.nextStepTime < this.context.currentTime + 0.1) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.nextStepTime += 60 / this.state.bpm / 4;
      this.currentStep = (this.currentStep + 1) % STEP_COUNT;
    }
  }

  scheduleStep(step, time) {
    this.state.tracks.forEach((track, index) => {
      if (track.steps[step] && isTrackAudible(this.state, index)) {
        this.playSound(track.soundId, index, time);
      }
    });
    if (this.onStep) this.onStep(step);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.onStep) this.onStep(-1);
  }
}
