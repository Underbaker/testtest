import { AudioEngine } from './audio-engine.js';
import {
  addCustomSound,
  createDefaultState,
  findSound,
  getAllSounds,
  getProgression,
  parseSet,
  serializeSet,
  setBpm,
  setMasterVolume,
  setTrackVolume,
  toggleMute,
  toggleSolo,
  toggleStep
} from './music.js';

const CURRENT_KEY = 'garage-dj-current-v1';
const SETS_KEY = 'garage-dj-sets-v1';

const elements = {
  bpm: document.querySelector('#bpm'),
  master: document.querySelector('#master'),
  play: document.querySelector('#play'),
  stop: document.querySelector('#stop'),
  pads: document.querySelector('#pads'),
  sequencer: document.querySelector('#sequencer'),
  soundForm: document.querySelector('#sound-form'),
  library: document.querySelector('#library'),
  setName: document.querySelector('#set-name'),
  setSelect: document.querySelector('#set-select'),
  saveSet: document.querySelector('#save-set'),
  loadSet: document.querySelector('#load-set'),
  exportSet: document.querySelector('#export-set'),
  importFile: document.querySelector('#import-file'),
  progression: document.querySelector('#progression'),
  status: document.querySelector('#status')
};

function loadCurrent() {
  try {
    const saved = localStorage.getItem(CURRENT_KEY);
    return saved ? parseSet(saved) : createDefaultState();
  } catch {
    return createDefaultState();
  }
}

function loadSavedSets() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETS_KEY) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

let state = loadCurrent();
let savedSets = loadSavedSets();
let playing = false;
const audioEngine = new AudioEngine();
audioEngine.setState(state);
audioEngine.onStep = highlightStep;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function saveCurrent() {
  try {
    localStorage.setItem(CURRENT_KEY, serializeSet(state));
  } catch {
    return;
  }
}

function persistSavedSets() {
  localStorage.setItem(SETS_KEY, JSON.stringify(savedSets));
}

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle('error', isError);
}

function soundOptions(selectedId) {
  return getAllSounds(state).map((sound) => (
    `<option value="${escapeHtml(sound.id)}" ${sound.id === selectedId ? 'selected' : ''}>${escapeHtml(sound.name)}</option>`
  )).join('');
}

function renderSequencer() {
  elements.sequencer.innerHTML = state.tracks.map((track, trackIndex) => `
    <div class="track">
      <div class="track-header">
        <strong>Piste ${trackIndex + 1}</strong>
        <select data-sound-track="${trackIndex}" aria-label="Son de la piste ${trackIndex + 1}">
          ${soundOptions(track.soundId)}
        </select>
        <label>Vol
          <input type="range" min="0" max="1" step="0.05" value="${track.volume}" data-volume-track="${trackIndex}">
        </label>
        <button type="button" class="small ${track.mute ? 'active' : ''}" data-mute="${trackIndex}">M</button>
        <button type="button" class="small ${track.solo ? 'active' : ''}" data-solo="${trackIndex}">S</button>
      </div>
      <div class="steps">
        ${track.steps.map((active, stepIndex) => `
          <button type="button" class="step ${active ? 'active' : ''}" data-track="${trackIndex}" data-step="${stepIndex}" aria-label="Piste ${trackIndex + 1}, pas ${stepIndex + 1}">
            ${stepIndex + 1}
          </button>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function renderPads() {
  elements.pads.innerHTML = state.tracks.map((track, index) => `
    <button type="button" class="pad" data-pad="${index}">
      <span>Pad ${index + 1}</span>
      <strong>${escapeHtml(findSound(state, track.soundId).name)}</strong>
    </button>
  `).join('');
}

function renderLibrary() {
  elements.library.innerHTML = getAllSounds(state).map((sound) => `
    <li>
      <strong>${escapeHtml(sound.name)}</strong>
      <span>${sound.kind === 'noise' ? 'Noise' : `${escapeHtml(sound.waveform)} · ${sound.frequency} Hz · ${sound.duration} s`}</span>
    </li>
  `).join('');
}

function renderProgression() {
  elements.progression.innerHTML = getProgression(Object.keys(savedSets).length).map((step) => `
    <li class="${step.unlocked ? 'unlocked' : 'locked'}">
      <strong>${escapeHtml(step.name)}</strong>
      <span>${step.unlocked ? 'Disponible' : `${step.required} set(s) sauvegardé(s)`}</span>
    </li>
  `).join('');
}

function renderSavedSets() {
  const names = Object.keys(savedSets);
  elements.setSelect.innerHTML = names.length
    ? names.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('')
    : '<option value="">Aucun set sauvegardé</option>';
}

function renderControls() {
  elements.bpm.value = state.bpm;
  elements.master.value = state.masterVolume;
}

function renderAll() {
  renderControls();
  renderSequencer();
  renderPads();
  renderLibrary();
  renderProgression();
  renderSavedSets();
}

function highlightStep(step) {
  document.querySelectorAll('.step').forEach((button) => {
    button.classList.toggle('current', Number(button.dataset.step) === step);
  });
}

function updateTransport() {
  elements.play.disabled = playing;
  elements.stop.disabled = !playing;
  elements.play.textContent = playing ? 'Lecture…' : '▶ Play';
}

elements.sequencer.addEventListener('click', (event) => {
  const stepButton = event.target.closest('button[data-track][data-step]');
  if (stepButton) {
    toggleStep(state, Number(stepButton.dataset.track), Number(stepButton.dataset.step));
    audioEngine.setState(state);
    saveCurrent();
    renderSequencer();
    return;
  }
  const muteButton = event.target.closest('button[data-mute]');
  if (muteButton) {
    toggleMute(state, Number(muteButton.dataset.mute));
    audioEngine.setState(state);
    saveCurrent();
    renderSequencer();
    return;
  }
  const soloButton = event.target.closest('button[data-solo]');
  if (soloButton) {
    toggleSolo(state, Number(soloButton.dataset.solo));
    audioEngine.setState(state);
    saveCurrent();
    renderSequencer();
  }
});

elements.sequencer.addEventListener('change', (event) => {
  const select = event.target.closest('select[data-sound-track]');
  if (!select) return;
  state.tracks[Number(select.dataset.soundTrack)].soundId = select.value;
  audioEngine.setState(state);
  saveCurrent();
  renderPads();
});

elements.sequencer.addEventListener('input', (event) => {
  const volume = event.target.closest('input[data-volume-track]');
  if (!volume) return;
  setTrackVolume(state, Number(volume.dataset.volumeTrack), volume.value);
  audioEngine.setState(state);
  saveCurrent();
});

elements.pads.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-pad]');
  if (!button) return;
  try {
    await audioEngine.playPad(Number(button.dataset.pad));
  } catch (error) {
    setStatus(error.message, true);
  }
});

elements.bpm.addEventListener('input', () => {
  setBpm(state, elements.bpm.value);
  audioEngine.setState(state);
  saveCurrent();
});

elements.master.addEventListener('input', () => {
  setMasterVolume(state, elements.master.value);
  audioEngine.setState(state);
  saveCurrent();
});

elements.play.addEventListener('click', async () => {
  try {
    await audioEngine.start();
    playing = true;
    updateTransport();
    setStatus('Lecture du loop en cours.');
  } catch (error) {
    setStatus(error.message, true);
  }
});

elements.stop.addEventListener('click', () => {
  audioEngine.stop();
  playing = false;
  updateTransport();
  setStatus('Lecture arrêtée.');
});

elements.soundForm.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const sound = addCustomSound(state, Object.fromEntries(new FormData(elements.soundForm)), `custom-${Date.now()}`);
    audioEngine.setState(state);
    saveCurrent();
    elements.soundForm.reset();
    renderAll();
    setStatus(`Son « ${sound.name} » ajouté à la bibliothèque.`);
  } catch (error) {
    setStatus(error.message, true);
  }
});

elements.saveSet.addEventListener('click', () => {
  const name = elements.setName.value.trim() || `Set ${Object.keys(savedSets).length + 1}`;
  savedSets[name] = serializeSet(state);
  try {
    persistSavedSets();
  } catch {
    setStatus('Sauvegarde locale impossible.', true);
    return;
  }
  renderSavedSets();
  renderProgression();
  setStatus(`Set « ${name} » sauvegardé.`);
});

elements.loadSet.addEventListener('click', () => {
  const name = elements.setSelect.value;
  if (!name) return;
  try {
    state = parseSet(savedSets[name]);
    audioEngine.setState(state);
    saveCurrent();
    renderAll();
    setStatus(`Set « ${name} » chargé.`);
  } catch (error) {
    setStatus(error.message, true);
  }
});

elements.exportSet.addEventListener('click', () => {
  const blob = new Blob([serializeSet(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const name = (elements.setName.value.trim() || 'garage-dj-set').replace(/[^a-zA-Z0-9_-]/g, '-');
  link.href = url;
  link.download = `${name}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setStatus('Set exporté en JSON.');
});

elements.importFile.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const imported = parseSet(await file.text());
    const name = elements.setName.value.trim() || file.name.replace(/\.json$/i, '');
    savedSets[name] = serializeSet(imported);
    persistSavedSets();
    state = imported;
    audioEngine.setState(state);
    saveCurrent();
    renderAll();
    setStatus(`Set « ${name} » importé.`);
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    event.target.value = '';
  }
});

renderAll();
updateTransport();
