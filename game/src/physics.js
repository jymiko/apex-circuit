import {
  BOOST_THRUST,
  PX_TO_KMH,
  SURFACE,
  SURFACE_DRAG,
  SURFACE_GRIP,
} from './config.js';
import { emitSmoke, emitSparks } from './particles.js';
import { projectPointToTrack } from './tracks.js';
import { updateDriftAndBoost } from './drift.js';

export function createCarState(carDef, driverName, isPlayer, gridSlot, track, liveryOverride = null) {
  const slot = track.gridSlots[gridSlot];
  const livery = liveryOverride ?? {
    primary: carDef.primary,
    secondary: carDef.secondary,
    accent: carDef.accent,
    number: carDef.number,
  };

  return {
    id: isPlayer ? 'player' : `ai-${gridSlot}`,
    driverName,
    isPlayer,
    def: carDef,
    livery,
    x: slot.x,
    y: slot.y,
    vx: 0,
    vy: 0,
    angle: slot.angle,
    steerAngle: 0,
    speed: 0,
    kmh: 0,
    rpm: 0.22,
    gear: 1,
    weightShift: 0,
    drifting: false,
    driftScore: 0,
    driftMult: 1,
    driftDir: 0,
    totalDriftScore: 0,
    boostCharge: 35,
    boosting: false,
    slipstreaming: false,
    braking: false,
    scrapeFlash: 0,
    shakeImpulse: 0,
    surface: SURFACE.ASPHALT,
    trackIndex: slot.index,
    elev: track.samples[slot.index].elev,
    slope: track.samples[slot.index].slope,
    bank: track.samples[slot.index].bank,
    lateralOffset: 0,
    lastS: track.samples[slot.index].s,
    lap: 1,
    furthestS: 0,
    checkpointMask: 0,
    lapTime: 0,
    bestLap: null,
    finished: false,
    finishTime: null,
    totalProgress: -0.05 + (5 - gridSlot) * 0.002,
    paceFactor: liveryOverride?.pace ?? 1.0,
    lineBias: liveryOverride?.lineBias ?? 0,
    brakeSkill: liveryOverride?.brakeSkill ?? 0.9,
    prevRearL: null,
    prevRearR: null,
  };
}

export function stepCarPhysics(car, controls, track, dt, particles) {
  const proj = projectPointToTrack(track, car.x, car.y, car.trackIndex);
  car.trackIndex = proj.index;
  car.lateralOffset = proj.d;
  car.surface = proj.surface;
  car.elev += (proj.elev - car.elev) * Math.min(1, dt * 16);
  car.slope += (proj.slope - car.slope) * Math.min(1, dt * 12);
  car.bank += (proj.bank - car.bank) * Math.min(1, dt * 10);

  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const rx = -fy;
  const ry = fx;

  let forwardSpeed = car.vx * fx + car.vy * fy;
  let lateralSpeed = car.vx * rx + car.vy * ry;

  const throttle = Math.max(0, Math.min(1, controls.throttle || 0));
  const brake = Math.max(0, Math.min(1, controls.brake || 0));
  const steer = Math.max(-1, Math.min(1, controls.steer || 0));

  car.braking = brake > 0.1 || (controls.handbrake && forwardSpeed > 80);
  car.steerAngle += (steer * 0.42 - car.steerAngle) * Math.min(1, dt * 14);

  // Braking shifts weight onto the front axle for sharper turn-in; full throttle unloads it
  const targetWeight = brake * 0.85 - throttle * 0.25;
  car.weightShift += (targetWeight - car.weightShift) * Math.min(1, dt * 9);

  updateDriftAndBoost(car, controls, proj.surface, dt, particles);

  const gripMult = SURFACE_GRIP[proj.surface] ?? 1.0;
  const dragPenalty = (SURFACE_DRAG[proj.surface] ?? 0) * (proj.surface === SURFACE.GRAVEL ? car.def.gravelPenalty : 1);

  const topSpeed = car.def.maxSpeed * (car.isPlayer ? 1 : car.paceFactor);
  const boostThrust = car.boosting ? BOOST_THRUST : 0;
  const slipBonus = car.slipstreaming ? 72 : 0;

  if (throttle > 0) {
    const speedRatio = Math.max(0, forwardSpeed) / (topSpeed + (car.boosting ? 115 : 0));
    const accelCurve = Math.max(0.12, 1.15 - speedRatio * 0.98);
    forwardSpeed += (car.def.accel * throttle * accelCurve + boostThrust + slipBonus) * dt;
  } else if (car.boosting) {
    forwardSpeed += boostThrust * dt;
  }

  if (brake > 0) {
    if (forwardSpeed > 25) {
      forwardSpeed = Math.max(0, forwardSpeed - car.def.brake * brake * dt);
    } else {
      forwardSpeed = Math.max(-160, forwardSpeed - 260 * brake * dt);
    }
  }

  const aeroDrag = 0.00052 * forwardSpeed * Math.abs(forwardSpeed);
  const rollingDrag = 14 + dragPenalty * 140;
  if (Math.abs(forwardSpeed) > 1) {
    const sign = Math.sign(forwardSpeed);
    forwardSpeed -= sign * Math.min(Math.abs(forwardSpeed), (aeroDrag + rollingDrag) * dt);
  } else if (throttle === 0 && brake === 0) {
    forwardSpeed = 0;
  }

  const speedNorm = Math.min(1, Math.abs(forwardSpeed) / 220);
  const highSpeedUndersteer = 1 - Math.min(0.28, (Math.max(0, forwardSpeed) / topSpeed) * 0.28) * (1 - Math.max(0, car.weightShift));
  const weightTurnBonus = 1 + Math.max(0, car.weightShift) * 0.34;
  const driftTurnBonus = car.drifting ? 1.26 : 1.0;
  const turnSign = forwardSpeed >= -10 ? 1 : -1;
  const angularVel =
    steer *
    car.def.turnRate *
    speedNorm *
    highSpeedUndersteer *
    weightTurnBonus *
    driftTurnBonus *
    gripMult *
    turnSign;

  car.angle += angularVel * dt;

  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const nrx = -nfy;
  const nry = nfx;

  const lateralGrip = car.def.grip * gripMult * (car.drifting ? 0.36 : 1.0);
  lateralSpeed *= Math.exp(-lateralGrip * dt);

  car.vx = nfx * forwardSpeed + nrx * lateralSpeed;
  car.vy = nfy * forwardSpeed + nry * lateralSpeed;

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Barrier collision with tangential scrape sparks instead of sticky stopping
  const after = projectPointToTrack(track, car.x, car.y, car.trackIndex);
  const wallLimit = after.halfWidth + track.def.runoffWidth - car.def.width * 0.5;
  car.scrapeFlash = Math.max(0, car.scrapeFlash - dt * 5);
  car.shakeImpulse = Math.max(0, car.shakeImpulse - dt * 4);

  if (Math.abs(after.d) > wallLimit) {
    const side = Math.sign(after.d);
    const excess = Math.abs(after.d) - wallLimit;
    car.x -= after.nx * side * excess;
    car.y -= after.ny * side * excess;

    const vn = car.vx * after.nx + car.vy * after.ny;
    if (vn * side > 0) {
      car.vx -= after.nx * vn * 1.18;
      car.vy -= after.ny * vn * 1.18;
      car.vx *= 0.94;
      car.vy *= 0.94;

      if (Math.hypot(car.vx, car.vy) > 150) {
        car.scrapeFlash = 1.0;
        car.shakeImpulse = Math.min(1, car.shakeImpulse + 0.55);
        const contactX = car.x + after.nx * side * (car.def.width * 0.45);
        const contactY = car.y + after.ny * side * (car.def.width * 0.45);
        emitSparks(particles, contactX, contactY, -after.tx, -after.ty, 9, car.elev + 0.5);
      }
    }
  }

  if (proj.surface === SURFACE.GRAVEL && Math.hypot(car.vx, car.vy) > 120 && Math.random() < 0.65) {
    emitSmoke(
      particles,
      car.x - nfx * 18 + (Math.random() - 0.5) * 14,
      car.y - nfy * 18 + (Math.random() - 0.5) * 14,
      -car.vx * 0.15,
      -car.vy * 0.15,
      'rgba(214, 191, 152, 0.55)',
      7,
      0.38,
      car.elev + 0.4
    );
  } else if (proj.surface === SURFACE.WET && Math.hypot(car.vx, car.vy) > 170 && Math.random() < 0.55) {
    emitSmoke(
      particles,
      car.x - nfx * 20 + (Math.random() - 0.5) * 16,
      car.y - nfy * 20 + (Math.random() - 0.5) * 16,
      -car.vx * 0.18,
      -car.vy * 0.18,
      'rgba(186, 230, 253, 0.45)',
      5,
      0.26,
      car.elev + 0.3
    );
  }

  car.speed = Math.hypot(car.vx, car.vy);
  car.kmh = Math.round(car.speed * PX_TO_KMH);

  // 6-speed gearbox simulation
  const normSpd = Math.min(1, car.speed / car.def.maxSpeed);
  const gearCount = 6;
  const rawGear = Math.min(gearCount, Math.max(1, Math.floor(normSpd * gearCount) + 1));
  car.gear = forwardSpeed < -10 ? 'R' : rawGear;
  const gearFloor = (rawGear - 1) / gearCount;
  const gearSpan = 1 / gearCount;
  const targetRpm = forwardSpeed < -10 ? 0.5 : 0.32 + Math.min(1, Math.max(0, (normSpd - gearFloor) / gearSpan)) * 0.64;
  car.rpm += (targetRpm - car.rpm) * Math.min(1, dt * 12);
}

export function resolveCarCollisions(cars, particles) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = (a.def.width + b.def.width) * 0.68;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const relN = rvx * nx + rvy * ny;
        if (relN < 0) {
          const impulse = -relN * 0.72;
          a.vx -= nx * impulse;
          a.vy -= ny * impulse;
          b.vx += nx * impulse;
          b.vy += ny * impulse;

          if (Math.abs(relN) > 85) {
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            emitSparks(particles, mx, my, -ny, nx, 6);
            if (a.isPlayer) a.shakeImpulse = Math.min(1, a.shakeImpulse + 0.35);
            if (b.isPlayer) b.shakeImpulse = Math.min(1, b.shakeImpulse + 0.35);
          }
        }
      }
    }
  }
}
