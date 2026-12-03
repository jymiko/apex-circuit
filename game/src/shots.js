import { FIXED_DT } from './config.js';
import { computeAiControls } from './ai-rivals.js';
import { emitSparks } from './particles.js';
import { createRaceState, stepRace } from './race-state.js';

function simulateToLapProgress(race, targetProgress, maxSteps, playerSteerBias = 0, forceDrift = false) {
  for (let i = 0; i < maxSteps; i += 1) {
    const ai = computeAiControls(race.player, race.cars, race.track);
    if (forceDrift && i > maxSteps - 28) {
      ai.handbrake = true;
      ai.throttle = 1;
      ai.steer = Math.max(-1, Math.min(1, ai.steer + playerSteerBias));
      ai.boost = true;
    }
    stepRace(race, ai, FIXED_DT);
    if (race.player.totalProgress >= targetProgress && (!forceDrift || i > maxSteps - 6)) {
      break;
    }
  }
}

export function stageShot(name) {
  if (name === 'grid') {
    const race = createRaceState('kiri-pass', 'verdant-v6', 'countdown');
    for (let i = 0; i < 118; i += 1) {
      const hold = i > 82 ? 1 : 0;
      stepRace(race, { throttle: hold, brake: 0, steer: 0, handbrake: false, boost: false }, FIXED_DT);
    }
    return race;
  }

  if (name === 'kuro') {
    const race = createRaceState('kuro-docks', 'kaze-r77', 'racing');
    simulateToLapProgress(race, 2.26, 2800, 0.55, true);
    const p = race.player;
    p.boosting = true;
    p.drifting = true;
    p.driftScore = 420;
    p.driftMult = 2.0;
    p.scrapeFlash = 1.0;
    const fx = Math.cos(p.angle);
    const fy = Math.sin(p.angle);
    emitSparks(race.particles, p.x - fy * 16, p.y + fx * 16, -fx, -fy, 28);
    return race;
  }

  if (name === 'finish') {
    const race = createRaceState('coraline-bay', 'solaris-gt9', 'racing');
    race.player.def = { ...race.player.def, maxSpeed: 740, accel: 480 };
    simulateToLapProgress(race, 2.992, 5200, 0, false);
    for (let i = 0; i < 60 && race.mode !== 'finished'; i += 1) {
      const ai = computeAiControls(race.player, race.cars, race.track);
      stepRace(race, ai, FIXED_DT);
    }
    if (race.mode !== 'finished') {
      race.player.finished = true;
      race.player.finishTime = race.raceTime;
      race.mode = 'finished';
    }
    return race;
  }

  // Cover shot: 'coraline' — tight battle for P1/P2 rounding Lighthouse Hairpin
  const race = createRaceState('coraline-bay', 'solaris-gt9', 'racing');
  race.player.def = { ...race.player.def, maxSpeed: 725, accel: 465 };
  simulateToLapProgress(race, 1.24, 1520, -0.45, true);
  race.player.drifting = true;
  race.player.driftScore = 340;
  race.player.driftMult = 1.5;
  return race;
}
