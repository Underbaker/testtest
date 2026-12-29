export const STEP_COUNT = 16;
export const TRACK_COUNT = 4;
export const WAVEFORMS = ['sine', 'square', 'sawtooth', 'triangle'];

export const DEFAULT_SOUNDS = [
  { id: 'kick', name: 'Kick', kind: 'synth', waveform: 'sine', frequency: 120, duration: 0.35, pitchDrop: true },
  { id: 'snare', name: 'Snare', kind: 'noise', duration: 0.2 },
  { id: 'hihat', name: 'Hi-hat', kind: 'noise', duration: 0.08 },
  { id: 'bass', name: 'Bass', kind: 'synth', waveform: 'sawtooth', frequency: 80, duration: 0.4 }
];

function demoSteps(...indices) {
  return Array.from({ length: STEP_COUNT }, (_, index) => indices.includes(index));
}

export function createDefaultState() {
  return {
    version: 1,
    bpm: 120,
    masterVolume: 0.8,
    tracks: DEFAULT_SOUNDS.map((sound, index) => ({
      soundId: sound.id,
      volume: 0.8,
      mute: false,
      solo: false,
      steps: index === 0
        ? demoSteps(0, 4, 8, 12)
        : index === 1
          ? demoSteps(4, 12)
          : index === 2
            ? demoSteps(0, 2, 4, 6, 8, 10, 12, 14)
            : demoSteps(0, 8)
    })),
    customSounds: []
  };
}

export function clamp(value, min, max, fallback = min) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function getTrack(state, trackIndex) {
  const track = state.tracks[trackIndex];
  if (!track) throw new RangeError('Piste invalide.');
  return track;
}

export function toggleStep(state, trackIndex, stepIndex) {
  const track = getTrack(state, trackIndex);
  if (!Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex >= STEP_COUNT) {
    throw new RangeError('Pas de séquence invalide.');
  }
  track.steps[stepIndex] = !track.steps[stepIndex];
  return state;
}

export function setBpm(state, value) {
  state.bpm = Math.round(clamp(value, 60, 180, state.bpm));
  return state;
}

export function setMasterVolume(state, value) {
  state.masterVolume = clamp(value, 0, 1, state.masterVolume);
  return state;
}

export function setTrackVolume(state, trackIndex, value) {
  getTrack(state, trackIndex).volume = clamp(value, 0, 1, 0.8);
  return state;
}

export function toggleMute(state, trackIndex) {
  const track = getTrack(state, trackIndex);
  track.mute = !track.mute;
  return state;
}

export function toggleSolo(state, trackIndex) {
  const track = getTrack(state, trackIndex);
  track.solo = !track.solo;
  return state;
}

export function isTrackAudible(state, trackIndex) {
  const track = state.tracks[trackIndex];
  if (!track) return false;
  const hasSolo = state.tracks.some((item) => item.solo);
  return !track.mute && (!hasSolo || track.solo);
}

export function getAllSounds(state) {
  return [...DEFAULT_SOUNDS, ...state.customSounds];
}

export function findSound(state, soundId) {
  return getAllSounds(state).find((sound) => sound.id === soundId) || DEFAULT_SOUNDS[0];
}

export function makeCustomSound(input, id) {
  const name = String(input?.name ?? '').trim();
  if (!name) throw new Error('Le nom du son est obligatoire.');
  if (name.length > 40) throw new Error('Le nom du son est trop long.');
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
    throw new Error('Identifiant de son invalide.');
  }
  if (!WAVEFORMS.includes(input?.waveform)) throw new Error('Forme d’onde invalide.');
  return {
    id,
    name,
    kind: 'synth',
    waveform: input.waveform,
    frequency: Math.round(clamp(input.frequency, 20, 2000, 440)),
    duration: Number(clamp(input.duration, 0.05, 10, 1).toFixed(2))
  };
}

export function addCustomSound(state, input, id = `custom-${state.customSounds.length + 1}`) {
  const sound = makeCustomSound(input, id);
  if (getAllSounds(state).some((item) => item.id === sound.id)) {
    throw new Error('Cet identifiant de son existe déjà.');
  }
  state.customSounds.push(sound);
  return sound;
}

export function serializeSet(state) {
  return JSON.stringify(state, null, 2);
}

export function parseSet(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Le fichier du set est invalide.');
  }
  if (!data || data.version !== 1 || !Array.isArray(data.tracks) || data.tracks.length !== TRACK_COUNT) {
    throw new Error('Le set ne contient pas les pistes attendues.');
  }
  const state = createDefaultState();
  state.bpm = Math.round(clamp(data.bpm, 60, 180, 120));
  state.masterVolume = clamp(data.masterVolume, 0, 1, 0.8);
  state.customSounds = Array.isArray(data.customSounds)
    ? data.customSounds.map((sound, index) => makeCustomSound(sound, sound?.id || `imported-${index + 1}`))
    : [];
  const customIds = new Set(state.customSounds.map((sound) => sound.id));
  if (customIds.size !== state.customSounds.length || state.customSounds.some((sound) => DEFAULT_SOUNDS.some((item) => item.id === sound.id))) {
    throw new Error('Le set contient des sons en double.');
  }
  const soundIds = new Set(getAllSounds(state).map((sound) => sound.id));
  state.tracks = data.tracks.map((track, index) => ({
    soundId: soundIds.has(track?.soundId) ? track.soundId : DEFAULT_SOUNDS[index].id,
    volume: clamp(track?.volume, 0, 1, 0.8),
    mute: Boolean(track?.mute),
    solo: Boolean(track?.solo),
    steps: Array.from({ length: STEP_COUNT }, (_, stepIndex) => Boolean(track?.steps?.[stepIndex]))
  }));
  return state;
}

export function getProgression(savedSetsCount) {
  const count = Math.max(0, Math.floor(Number(savedSetsCount) || 0));
  return [
    { id: 'garage', name: 'Garage', required: 0, unlocked: true },
    { id: 'soiree', name: 'Soirée locale', required: 1, unlocked: count >= 1 },
    { id: 'grand-evenement', name: 'Grand événement', required: 3, unlocked: count >= 3 }
  ];
}
