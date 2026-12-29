import { AudioEngine } from './audio-engine.js';
import { createDefaultState, isTrackAudible } from './music.js';

const padsElement = document.querySelector('#pads');
const autoButton = document.querySelector('#auto');
const state = createDefaultState();
const audioEngine = new AudioEngine();
const padContent = [
  { emoji: '🛢️', label: 'Gros tambour' },
  { emoji: '👏', label: 'Claquement' },
  { emoji: '✨', label: 'Cymbale' },
  { emoji: '🎸', label: 'Basse' }
];
let autoPlaying = false;

audioEngine.setState(state);
audioEngine.onStep = highlightPads;

function renderPads() {
  padsElement.innerHTML = state.tracks.map((track, index) => `
    <button type="button" class="pad pad-${index}" data-pad="${index}" aria-label="${padContent[index].label}">
      <span class="pad-emoji" aria-hidden="true">${padContent[index].emoji}</span>
      <span class="pad-name">${padContent[index].label}</span>
    </button>
  `).join('');
}

function animatePad(index) {
  const pad = padsElement.querySelector(`[data-pad="${index}"]`);
  if (!pad) return;
  pad.classList.remove('pressed');
  void pad.offsetWidth;
  pad.classList.add('pressed');
  const note = document.createElement('span');
  note.className = 'note';
  note.textContent = '♪';
  note.setAttribute('aria-hidden', 'true');
  pad.appendChild(note);
  setTimeout(() => {
    pad.classList.remove('pressed');
    note.remove();
  }, 450);
}

function highlightPads(step) {
  padsElement.querySelectorAll('.pad').forEach((pad) => pad.classList.remove('playing'));
  if (step < 0) return;
  state.tracks.forEach((track, index) => {
    if (!track.steps[step] || !isTrackAudible(state, index)) return;
    const pad = padsElement.querySelector(`[data-pad="${index}"]`);
    if (!pad) return;
    pad.classList.add('playing');
    setTimeout(() => pad.classList.remove('playing'), 160);
  });
}

function updateAutoButton() {
  autoButton.classList.toggle('active', autoPlaying);
  autoButton.setAttribute('aria-pressed', String(autoPlaying));
  autoButton.querySelector('.auto-icon').textContent = autoPlaying ? '⏹' : '🤖';
}

padsElement.addEventListener('click', async (event) => {
  const pad = event.target.closest('button[data-pad]');
  if (!pad) return;
  const index = Number(pad.dataset.pad);
  animatePad(index);
  try {
    await audioEngine.playPad(index);
  } catch (error) {
    console.error(error);
  }
});

autoButton.addEventListener('click', async () => {
  try {
    if (autoPlaying) {
      audioEngine.stop();
      autoPlaying = false;
    } else {
      await audioEngine.start();
      autoPlaying = true;
    }
  } catch (error) {
    console.error(error);
  }
  updateAutoButton();
});

renderPads();
updateAutoButton();
