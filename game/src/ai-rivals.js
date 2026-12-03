export function computeAiControls(car, allCars, track) {
  const count = track.sampleCount;
  const samples = track.samples;

  // Look ahead farther as speed increases so rivals brake early for hairpins
  const lookSteps = Math.round(6 + (car.speed / 650) * 12);
  const targetIdx = (car.trackIndex + lookSteps) % count;
  const targetSample = samples[targetIdx];

  let maxCurve = 0;
  for (let i = 3; i <= 24; i += 2) {
    const s = samples[(car.trackIndex + i) % count];
    const c = Math.abs(s.curvature);
    if (c > maxCurve) maxCurve = c;
  }

  let desiredLat = car.lineBias * targetSample.halfWidth * 0.55;

  // Overtake slower cars directly ahead
  for (let i = 0; i < allCars.length; i += 1) {
    const other = allCars[i];
    if (other === car) continue;
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 140) continue;
    const forward = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
    if (forward > 0 && forward < 120) {
      const side = dx * -Math.sin(car.angle) + dy * Math.cos(car.angle);
      if (Math.abs(side) < 34) {
        desiredLat += side >= 0 ? -42 : 42;
      }
    }
  }

  const maxSafeLat = targetSample.halfWidth * 0.72;
  desiredLat = Math.max(-maxSafeLat, Math.min(maxSafeLat, desiredLat));

  const tx = targetSample.x + targetSample.nx * desiredLat;
  const ty = targetSample.y + targetSample.ny * desiredLat;
  const desiredAngle = Math.atan2(ty - car.y, tx - car.x);

  let angleDiff = desiredAngle - car.angle;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

  const steer = Math.max(-1, Math.min(1, angleDiff * 2.4));

  const cornerTargetSpeed =
    maxCurve > 0.22 ? 290 : maxCurve > 0.14 ? 420 : maxCurve > 0.08 ? 545 : car.def.maxSpeed;
  const adjustedCornerSpeed = cornerTargetSpeed * (0.9 + car.brakeSkill * 0.12);

  let throttle = 1;
  let brake = 0;
  if (car.speed > adjustedCornerSpeed + 35) {
    throttle = 0;
    brake = Math.min(1, (car.speed - adjustedCornerSpeed) / 140);
  } else if (Math.abs(angleDiff) > 0.45 && car.speed > 340) {
    throttle = 0.45;
  }

  // Subtle rubber-banding keeps pack racing close without feeling artificial
  const player = allCars.find((c) => c.isPlayer);
  if (player && !player.finished) {
    const gap = car.totalProgress - player.totalProgress;
    if (gap > 0.08) throttle *= 0.88;
    else if (gap < -0.09) car.paceFactor = Math.min(1.06, car.paceFactor + 0.002);
  }

  const useBoost =
    car.boostCharge > 55 &&
    maxCurve < 0.07 &&
    Math.abs(angleDiff) < 0.15 &&
    car.speed > 360;

  return {
    throttle,
    brake,
    steer,
    handbrake: maxCurve > 0.24 && car.speed > 380 && Math.abs(angleDiff) > 0.35,
    boost: useBoost,
  };
}
