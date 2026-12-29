import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STEP_COUNT,
  TRACK_COUNT,
  addCustomSound,
  createDefaultState,
  findSound,
  getAllSounds,
  getProgression,
  isTrackAudible,
  parseSet,
  serializeSet,
  setBpm,
  setMasterVolume,
  setTrackVolume,
  toggleMute,
  toggleSolo,
  toggleStep
} from '../src/music.js';

test('l’état initial contient quatre pistes de seize pas avec un beat de démo', () => {
  const state = createDefaultState();
  assert.equal(state.tracks.length, TRACK_COUNT);
  assert.equal(state.bpm, 120);
  state.tracks.forEach((track) => assert.equal(track.steps.length, STEP_COUNT));
  assert.equal(state.tracks[0].steps[0], true);
  assert.equal(state.tracks[0].steps[1], false);
});

test('toggleStep active et désactive un pas', () => {
  const state = createDefaultState();
  toggleStep(state, 0, 1);
  assert.equal(state.tracks[0].steps[1], true);
  toggleStep(state, 0, 1);
  assert.equal(state.tracks[0].steps[1], false);
  assert.throws(() => toggleStep(state, 0, STEP_COUNT), RangeError);
});

test('le BPM et les volumes sont bornés', () => {
  const state = createDefaultState();
  setBpm(state, 20);
  assert.equal(state.bpm, 60);
  setBpm(state, 240);
  assert.equal(state.bpm, 180);
  setMasterVolume(state, 2);
  assert.equal(state.masterVolume, 1);
  setTrackVolume(state, 0, -1);
  assert.equal(state.tracks[0].volume, 0);
});

test('mute et solo contrôlent les pistes audibles', () => {
  const state = createDefaultState();
  toggleSolo(state, 1);
  assert.equal(isTrackAudible(state, 0), false);
  assert.equal(isTrackAudible(state, 1), true);
  toggleMute(state, 1);
  assert.equal(isTrackAudible(state, 1), false);
});

test('un son personnalisé est validé et ajouté à la bibliothèque', () => {
  const state = createDefaultState();
  const sound = addCustomSound(state, { name: 'Lead', waveform: 'square', frequency: 220, duration: 0.5 }, 'custom-lead');
  assert.equal(sound.name, 'Lead');
  assert.equal(getAllSounds(state).length, 5);
  assert.equal(findSound(state, 'custom-lead').frequency, 220);
  assert.throws(() => addCustomSound(state, { name: '', waveform: 'sine' }, 'custom-empty'), /nom/);
  assert.throws(() => addCustomSound(state, { name: 'Bad', waveform: 'invalid' }, 'custom-bad'), /onde/);
  assert.throws(() => addCustomSound(state, { name: 'Duplicate', waveform: 'sine' }, 'custom-lead'), /existe/);
});

test('un set sauvegardé fait un aller-retour complet', () => {
  const state = createDefaultState();
  addCustomSound(state, { name: 'Lead', waveform: 'square', frequency: 220, duration: 0.5 }, 'custom-lead');
  state.tracks[0].soundId = 'custom-lead';
  toggleStep(state, 0, 1);
  setBpm(state, 140);
  const restored = parseSet(serializeSet(state));
  assert.equal(restored.bpm, 140);
  assert.equal(restored.tracks[0].soundId, 'custom-lead');
  assert.equal(restored.tracks[0].steps[1], true);
  assert.equal(restored.customSounds[0].name, 'Lead');
});

test('un set importé invalide est refusé', () => {
  assert.throws(() => parseSet('{'), /invalide/);
  assert.throws(() => parseSet(JSON.stringify({ version: 1, tracks: [] })), /pistes/);
});

test('la progression se débloque avec les sets sauvegardés', () => {
  assert.deepEqual(getProgression(0).map((step) => step.unlocked), [true, false, false]);
  assert.deepEqual(getProgression(1).map((step) => step.unlocked), [true, true, false]);
  assert.deepEqual(getProgression(3).map((step) => step.unlocked), [true, true, true]);
});
