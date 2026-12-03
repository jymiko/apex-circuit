import {
  BOOST_DRAIN_PER_SEC,
  BOOST_MAX,
  BOOST_MIN_USE,
  DRIFT_CHARGE_PER_SEC,
  SLIPSTREAM_CHARGE_PER_SEC,
} from './config.js';
import { emitSkid, emitSmoke } from './particles.js';

export function updateDriftAndBoost(car, controls, surface, dt, particles) {
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const rx = -fy;
  const ry = fx;

  const speed = Math.hypot(car.vx, car.vy);
  const lateralSpeed = car.vx * rx + car.vy * ry;
  const slipRatio = speed > 60 ? Math.abs(lateralSpeed) / speed : 0;

  const wantsDrift =
    speed > 195 &&
    (controls.handbrake || (controls.brake > 0.25 && Math.abs(controls.steer) > 0.45));

  if (wantsDrift && (Math.abs(controls.steer) > 0.15 || slipRatio > 0.16)) {
    car.drifting = true;
    car.driftDir = Math.abs(controls.steer) > 0.1 ? Math.sign(controls.steer) : Math.sign(lateralSpeed || 1);
  } else if (!controls.handbrake && slipRatio < 0.14) {
    if (car.drifting && car.driftScore > 40) {
      car.totalDriftScore += Math.round(car.driftScore * car.driftMult);
    }
    car.drifting = false;
    car.driftScore = 0;
    car.driftMult = 1;
  }

  const rearOffset = -car.def.length * 0.34;
  const trackHalf = car.def.width * 0.38;
  const rlX = car.x + fx * rearOffset - rx * trackHalf;
  const rlY = car.y + fy * rearOffset - ry * trackHalf;
  const rrX = car.x + fx * rearOffset + rx * trackHalf;
  const rrY = car.y + fy * rearOffset + ry * trackHalf;

  if (car.drifting || slipRatio > 0.22) {
    if (car.drifting) {
      car.driftScore += speed * 0.38 * dt;
      car.driftMult = Math.min(3.5, 1 + Math.floor(car.driftScore / 180) * 0.5);
      car.boostCharge = Math.min(BOOST_MAX, car.boostCharge + DRIFT_CHARGE_PER_SEC * car.def.driftSlip * dt);
    }

    if (car.prevRearL && car.prevRearR) {
      const alpha = car.drifting ? 0.58 : 0.32;
      emitSkid(particles, car.prevRearL.x, car.prevRearL.y, car.prevRearL.z, rlX, rlY, car.elev, alpha);
      emitSkid(particles, car.prevRearR.x, car.prevRearR.y, car.prevRearR.z, rrX, rrY, car.elev, alpha);
    }

    if (Math.random() < 0.72) {
      const smokeCol = surface === 'wet' ? 'rgba(186, 230, 253, 0.42)' : 'rgba(226, 232, 240, 0.44)';
      emitSmoke(
        particles,
        rlX + (Math.random() - 0.5) * 6,
        rlY + (Math.random() - 0.5) * 6,
        -car.vx * 0.12 + (Math.random() - 0.5) * 28,
        -car.vy * 0.12 + (Math.random() - 0.5) * 28,
        smokeCol,
        7 + Math.random() * 4,
        0.42,
        car.elev + 0.35
      );
      emitSmoke(
        particles,
        rrX + (Math.random() - 0.5) * 6,
        rrY + (Math.random() - 0.5) * 6,
        -car.vx * 0.12 + (Math.random() - 0.5) * 28,
        -car.vy * 0.12 + (Math.random() - 0.5) * 28,
        smokeCol,
        7 + Math.random() * 4,
        0.42,
        car.elev + 0.35
      );
    }
  }

  car.prevRearL = { x: rlX, y: rlY, z: car.elev };
  car.prevRearR = { x: rrX, y: rrY, z: car.elev };

  if (controls.boost && (car.boosting || car.boostCharge >= BOOST_MIN_USE)) {
    car.boosting = true;
    car.boostCharge = Math.max(0, car.boostCharge - BOOST_DRAIN_PER_SEC * dt);
    if (car.boostCharge <= 0) car.boosting = false;
  } else {
    car.boosting = false;
  }
}

export function updateSlipstream(cars, track, dt) {
  for (let i = 0; i < cars.length; i += 1) {
    const follower = cars[i];
    follower.slipstreaming = false;
    follower.slipstreamTarget = null;
    if (follower.speed < 220) continue;

    const ffx = Math.cos(follower.angle);
    const ffy = Math.sin(follower.angle);

    for (let j = 0; j < cars.length; j += 1) {
      if (i === j) continue;
      const leader = cars[j];
      const dx = leader.x - follower.x;
      const dy = leader.y - follower.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 45 || dist > 235) continue;

      const forwardProj = (dx * ffx + dy * ffy) / dist;
      const lateralGap = Math.abs(dx * -ffy + dy * ffx);
      if (forwardProj > 0.92 && lateralGap < 34) {
        follower.slipstreaming = true;
        follower.slipstreamTarget = leader;
        follower.boostCharge = Math.min(BOOST_MAX, follower.boostCharge + SLIPSTREAM_CHARGE_PER_SEC * dt);
        break;
      }
    }
  }
}
