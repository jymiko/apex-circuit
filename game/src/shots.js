import { FIXED_DT } from './config.js';
import { computeAiControls } from './ai-rivals.js';
import { emitSmoke, emitSparks } from './particles.js';
import { createRaceState, stepRace } from './race-state.js';

function simulateToLapProgress(race, targetProgress, maxSteps, playerSteerBias = 0, forceDrift = false) {
  for (let i = 0; i < maxSteps; i += 1) {
    const ai = computeAiControls(race.player, race.cars, race.track);
    if (forceDrift && i > maxSteps - 32) {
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
    const race = createRaceState('kiri-pass', 'verdant-v6', 'countdown', 'gp');
    for (let i = 0; i < 118; i += 1) {
      const hold = i > 82 ? 1 : 0;
      stepRace(race, { throttle: hold, brake: 0, steer: 0, handbrake: false, boost: false }, FIXED_DT);
    }
    return race;
  }

  if (name === 'kuro') {
    const race = createRaceState('kuro-docks', 'kaze-r77', 'racing', 'gp');
    simulateToLapProgress(race, 2.26, 2800, 0.55, true);
    const p = race.player;
    p.boosting = true;
    p.drifting = true;
    p.driftScore = 485;
    p.driftMult = 2.0;
    const fx = Math.cos(p.angle);
    const fy = Math.sin(p.angle);
    emitSparks(race.particles, p.x - fy * 16, p.y + fx * 16, -fx, -fy, 26, p.elev + 0.5);
    return race;
  }

  if (name === 'finish') {
    const race = createRaceState('coraline-bay', 'solaris-gt9', 'racing', 'gp');
    race.player.def = { ...race.player.def, maxSpeed: 745, accel: 485 };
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

  // Hero cover shot: 'coraline' — approaching the sunlit 3D finish gantry in a close 6-car drift battle
  const race = createRaceState('coraline-bay', 'solaris-gt9', 'racing', 'gp');
  race.player.def = { ...race.player.def, maxSpeed: 710, accel: 455 };
  simulateToLapProgress(race, 1.965, 2200, -0.38, true);
  const p = race.player;
  p.drifting = true;
  p.boosting = true;
  p.driftScore = 324;
  p.driftMult = 1.5;
  const fx = Math.cos(p.angle);
  const fy = Math.sin(p.angle);
  const rx = -fy;
  const ry = fx;
  for (let s = 0; s < 14; s += 1) {
    emitSmoke(
      race.particles,
      p.x - fx * (18 + s * 6) + rx * 10,
      p.y - fy * (18 + s * 6) + ry * 10,
      -fx * 18,
      -fy * 18,
      'rgba(226,232,240,0.6)',
      10 + s * 0.6,
      0.5,
      p.elev + 0.45 + s * 0.08
    );
    emitSmoke(
      race.particles,
      p.x - fx * (18 + s * 6) - rx * 10,
      p.y - fy * (18 + s * 6) - ry * 10,
      -fx * 18,
      -fy * 18,
      'rgba(226,232,240,0.6)',
      10 + s * 0.6,
      0.5,
      p.elev + 0.45 + s * 0.08
    );
  }
  emitSparks(race.particles, p.x - fx * 10 + rx * 12, p.y - fy * 10 + ry * 12, -fx, -fy, 18, p.elev + 0.6);
  return race;
}
