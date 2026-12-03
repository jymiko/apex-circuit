import { COUNTDOWN_SECONDS, TOTAL_LAPS } from './config.js';
import { getCarById, RIVALS } from './cars.js';
import { computeAiControls } from './ai-rivals.js';
import { commitGhostLap, createGhostRecorder, recordGhostSample, sampleGhostPose } from './ghost.js';
import { createParticleSystem, emitConfetti, stepParticles } from './particles.js';
import { createCarState, resolveCarCollisions, stepCarPhysics } from './physics.js';
import { updateSlipstream } from './drift.js';
import { buildTrack, TRACKS } from './tracks.js';

export function createRaceState(
  trackId = 'coraline-bay',
  carId = 'solaris-gt9',
  mode = 'menu',
  raceMode = 'gp'
) {
  const trackDef = TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
  const track = buildTrack(trackDef);
  const playerDef = getCarById(carId);

  const cars = [];
  if (raceMode === 'gp' || mode === 'menu') {
    for (let i = 0; i < 5; i += 1) {
      const rival = RIVALS[i];
      const rDef = getCarById(rival.carId);
      cars.push(createCarState(rDef, rival.name, false, i, track, rival));
    }
  }
  const player = createCarState(playerDef, 'YOU', true, cars.length, track);
  cars.push(player);

  return {
    mode,
    raceMode,
    track,
    trackId: trackDef.id,
    carId: playerDef.id,
    cars,
    player,
    particles: createParticleSystem(),
    ghost: createGhostRecorder(),
    ghostPose: null,
    cornerWarning: null,
    countdownTimer: COUNTDOWN_SECONDS,
    lightsLit: 0,
    launchRpm: 0.25,
    raceTime: 0,
    toastText: '',
    toastTimer: 0,
    standings: [...cars],
    deltaSeconds: 0,
    events: [],
  };
}

function showToast(race, text, duration = 2.0) {
  race.toastText = text;
  race.toastTimer = duration;
}

function updateCornerWarning(race) {
  const p = race.player;
  if (race.mode !== 'racing' || p.kmh < 130) {
    race.cornerWarning = null;
    return;
  }
  const samples = race.track.samples;
  const count = race.track.sampleCount;
  let peak = 0;
  for (let i = 10; i <= 28; i += 2) {
    const c = samples[(p.trackIndex + i) % count].curvature;
    if (Math.abs(c) > Math.abs(peak)) peak = c;
  }
  if (Math.abs(peak) > 0.16) {
    race.cornerWarning = {
      dir: peak > 0 ? 1 : -1,
      label: Math.abs(peak) > 0.23 ? 'HAIRPIN · BRAKE' : 'SHARP TURN',
    };
  } else {
    race.cornerWarning = null;
  }
}

function updateLapProgress(car, race) {
  const s = race.track.samples[car.trackIndex].s;
  if (s > 0.2 && s < 0.45) car.checkpointMask |= 1;
  if (s > 0.45 && s < 0.72) car.checkpointMask |= 2;
  if (s > 0.72 && s < 0.92) car.checkpointMask |= 4;

  if (car.lastS > 0.85 && s < 0.15 && car.checkpointMask === 7) {
    car.checkpointMask = 0;
    if (car.isPlayer && race.raceMode === 'timetrial') {
      commitGhostLap(race.ghost, car.lapTime);
    }
    if (car.bestLap === null || car.lapTime < car.bestLap) {
      car.bestLap = car.lapTime;
      if (car.isPlayer && car.lap > 1) {
        showToast(race, `NEW BEST LAP · ${car.bestLap.toFixed(2)}s`, 2.2);
      }
    }
    car.lapTime = 0;
    if (car.lap >= TOTAL_LAPS) {
      car.finished = true;
      car.finishTime = race.raceTime;
      if (car.isPlayer) {
        emitConfetti(race.particles, car.x, car.y, 90, car.elev);
        race.events.push('finish');
      }
    } else {
      car.lap += 1;
      if (car.isPlayer) {
        race.events.push('lap');
        showToast(race, car.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${car.lap} / ${TOTAL_LAPS}`, 1.8);
      }
    }
  }

  car.lastS = s;
  const lapBase = car.finished ? TOTAL_LAPS : car.lap - 1;
  const wrappedS = car.lap === 1 && car.checkpointMask === 0 && s > 0.85 ? s - 1 : s;
  car.totalProgress = lapBase + wrappedS;
}

function updateStandings(race) {
  race.standings = [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });

  const playerIdx = race.standings.indexOf(race.player);
  const refCar = playerIdx === 0 ? race.standings[1] : race.standings[0];
  if (refCar) {
    const progressDiff = race.player.totalProgress - refCar.totalProgress;
    race.deltaSeconds = progressDiff * 26;
  } else {
    race.deltaSeconds = 0;
  }
}

export function stepRace(race, playerControls, dt) {
  race.events.length = 0;
  if (race.mode === 'paused') return;

  if (race.toastTimer > 0) {
    race.toastTimer = Math.max(0, race.toastTimer - dt);
    if (race.toastTimer === 0) race.toastText = '';
  }

  if (race.mode === 'countdown') {
    const prevLights = race.lightsLit;
    race.countdownTimer = Math.max(0, race.countdownTimer - dt);
    const elapsed = COUNTDOWN_SECONDS - race.countdownTimer;
    race.lightsLit = Math.min(5, Math.floor(elapsed / 0.52) + 1);
    if (race.lightsLit > prevLights) race.events.push('light');

    const revTarget = playerControls.throttle > 0.1 ? 0.96 : 0.22;
    const revRate = playerControls.throttle > 0.1 ? 1.55 : 1.1;
    race.launchRpm += (revTarget - race.launchRpm) * Math.min(1, dt * revRate);
    race.player.rpm = race.launchRpm;

    if (race.countdownTimer <= 0) {
      race.mode = 'racing';
      race.lightsLit = 0;
      race.events.push('go');

      const sweetSpot = race.launchRpm >= 0.56 && race.launchRpm <= 0.86;
      if (sweetSpot) {
        const fx = Math.cos(race.player.angle);
        const fy = Math.sin(race.player.angle);
        race.player.vx = fx * 265;
        race.player.vy = fy * 265;
        race.player.boostCharge = Math.min(100, race.player.boostCharge + 22);
        showToast(race, 'PERFECT LAUNCH!', 2.0);
      } else if (race.launchRpm > 0.9) {
        showToast(race, 'WHEELSPIN START', 1.4);
      }
    }
    stepParticles(race.particles, dt);
    return;
  }

  if (race.mode === 'racing' || race.mode === 'menu' || race.mode === 'finished') {
    if (race.mode === 'racing') race.raceTime += dt;

    updateSlipstream(race.cars, race.track, dt);

    for (let i = 0; i < race.cars.length; i += 1) {
      const car = race.cars[i];
      if (car.isPlayer && race.mode === 'racing' && !car.finished) {
        car.lapTime += dt;
        stepCarPhysics(car, playerControls, race.track, dt, race.particles);
        if (race.raceMode === 'timetrial') {
          recordGhostSample(race.ghost, car, car.lapTime, dt);
        }
      } else {
        const aiCtrl = computeAiControls(car, race.cars, race.track);
        if (race.mode === 'racing') car.lapTime += dt;
        stepCarPhysics(car, aiCtrl, race.track, dt, race.particles);
      }
      if (!car.finished) {
        updateLapProgress(car, race);
      }
    }

    if (race.raceMode === 'timetrial' && race.mode === 'racing' && race.ghost.best) {
      race.ghostPose = sampleGhostPose(race.ghost.best, race.player.lapTime);
    } else {
      race.ghostPose = null;
    }

    resolveCarCollisions(race.cars, race.particles);
    stepParticles(race.particles, dt);
    updateStandings(race);
    updateCornerWarning(race);

    if (race.mode === 'racing' && race.player.finished) {
      race.mode = 'finished';
      for (let i = 0; i < race.standings.length; i += 1) {
        const c = race.standings[i];
        if (!c.finished) {
          const remaining = Math.max(0.01, TOTAL_LAPS - c.totalProgress);
          c.finishTime = race.raceTime + remaining * 25.5;
        }
      }
    }
  }
}
