import { FIXED_DT } from './config.js';
import { createAudio } from './audio.js';
import { createCamera, cycleCameraMode, updateCamera3D } from './camera.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { createRaceState, stepRace } from './race-state.js';
import { createRenderer } from './renderer.js';
import { stageShot } from './shots.js';

const glCanvas = document.getElementById('game-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const renderer = createRenderer(glCanvas, fxCanvas);
const camera = createCamera();
const input = createInput();
const audio = createAudio();

let race = createRaceState('coraline-bay', 'solaris-gt9', 'menu', 'gp');

const hud = createHud({
  onPreviewChange(trackId, carId) {
    if (race.mode === 'menu') {
      race = createRaceState(trackId, carId, 'menu', hud.getSelection().raceMode);
      camera.initialized = false;
    }
  },
  onStart(trackId, carId, raceMode) {
    audio.unlock();
    race = createRaceState(trackId, carId, 'countdown', raceMode);
    camera.initialized = false;
  },
  onResume() {
    if (race.mode === 'paused') race.mode = 'racing';
  },
  onRestart() {
    audio.unlock();
    race = createRaceState(race.trackId, race.carId, 'countdown', race.raceMode);
    camera.initialized = false;
  },
  onGarage() {
    const sel = hud.getSelection();
    race = createRaceState(sel.trackId, sel.carId, 'menu', sel.raceMode);
    camera.initialized = false;
  },
  onCycleCam() {
    cycleCameraMode(camera);
  },
  onToggleMute() {
    audio.toggleMute();
  },
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    audio.toggleMute();
  } else if (e.code === 'KeyC') {
    cycleCameraMode(camera);
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (race.mode === 'racing') race.mode = 'paused';
    else if (race.mode === 'paused') race.mode = 'racing';
  } else if (e.code === 'KeyR' && (race.mode === 'racing' || race.mode === 'countdown' || race.mode === 'finished')) {
    race = createRaceState(race.trackId, race.carId, 'countdown', race.raceMode);
    camera.initialized = false;
  }
});

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  race = stageShot(shotParam);
  updateCamera3D(camera, renderer.camera, race, FIXED_DT, true);
  renderer.render(race, camera, 1.5);
  hud.update(race, false, camera.mode);
  window.__SHOT_READY = true;
} else {
  let prev = performance.now();
  let acc = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    acc += elapsed;

    const controls = input.getControls();
    while (acc >= FIXED_DT) {
      stepRace(race, controls, FIXED_DT);
      acc -= FIXED_DT;
    }

    updateCamera3D(camera, renderer.camera, race, elapsed, false);
    renderer.render(race, camera, now / 1000);
    hud.update(race, audio.isMuted(), camera.mode);
    audio.update(race);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
