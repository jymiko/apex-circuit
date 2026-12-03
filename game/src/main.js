import { FIXED_DT } from './config.js';
import { createAudio } from './audio.js';
import { createCamera, updateCamera } from './camera.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { createRaceState, stepRace } from './race-state.js';
import { createRenderer } from './renderer.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const camera = createCamera();
const input = createInput();
const audio = createAudio();

let race = createRaceState('coraline-bay', 'solaris-gt9', 'menu');

const hud = createHud({
  onSelectTrack(trackId) {
    if (race.mode === 'menu') {
      race = createRaceState(trackId, hud.getSelection().carId, 'menu');
      camera.initialized = false;
    }
  },
  onStart(trackId, carId) {
    audio.unlock();
    race = createRaceState(trackId, carId, 'countdown');
    camera.initialized = false;
  },
  onResume() {
    if (race.mode === 'paused') race.mode = 'racing';
  },
  onRestart() {
    audio.unlock();
    race = createRaceState(race.trackId, race.carId, 'countdown');
    camera.initialized = false;
  },
  onGarage() {
    race = createRaceState(race.trackId, race.carId, 'menu');
    camera.initialized = false;
  },
  onToggleMute() {
    audio.toggleMute();
  },
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    audio.toggleMute();
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (race.mode === 'racing') race.mode = 'paused';
    else if (race.mode === 'paused') race.mode = 'racing';
  } else if (e.code === 'KeyR' && (race.mode === 'racing' || race.mode === 'countdown' || race.mode === 'finished')) {
    race = createRaceState(race.trackId, race.carId, 'countdown');
    camera.initialized = false;
  }
});

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  race = stageShot(shotParam);
  updateCamera(camera, race.player, 1);
  renderer.render(race, camera, 1.5);
  hud.update(race, false);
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

    updateCamera(camera, race.player, elapsed);
    renderer.render(race, camera, now / 1000);
    hud.update(race, audio.isMuted());
    audio.update(race);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
