import { CAMERA_MODES, WORLD_SCALE } from './config.js';

export function createCamera() {
  return {
    mode: 'chase',
    x: 0,
    y: 5,
    z: 0,
    lookX: 0,
    lookY: 1,
    lookZ: 0,
    fov: 64,
    orbitAngle: 0.6,
    initialized: false,
  };
}

export function cycleCameraMode(camera) {
  const idx = CAMERA_MODES.indexOf(camera.mode);
  camera.mode = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
  return camera.mode;
}

export function updateCamera3D(camera, threeCam, race, dt, instant = false) {
  const target = race.player;
  if (!target) return;

  const px = target.x * WORLD_SCALE;
  const py = target.elev ?? 1.2;
  const pz = target.y * WORLD_SCALE;
  const fx = Math.cos(target.angle);
  const fz = Math.sin(target.angle);
  const rx = -fz;
  const rz = fx;
  const speedRatio = Math.min(1, target.speed / 700);

  let goalX = px;
  let goalY = py + 3.6;
  let goalZ = pz;
  let aimX = px + fx * 22;
  let aimY = py + 1.3;
  let aimZ = pz + fz * 22;
  let targetFov = 63 + speedRatio * 11 + (target.boosting ? 5 : 0);

  if (race.mode === 'menu') {
    camera.orbitAngle += dt * 0.45;
    goalX = px + Math.cos(camera.orbitAngle) * 10.5;
    goalY = py + 3.6;
    goalZ = pz + Math.sin(camera.orbitAngle) * 10.5;
    aimX = px;
    aimY = py + 0.9;
    aimZ = pz;
    targetFov = 54;
  } else if (camera.mode === 'hood') {
    goalX = px + fx * 0.85;
    goalY = py + 1.55;
    goalZ = pz + fz * 0.85;
    aimX = px + fx * 30;
    aimY = py + 1.35 + target.slope * 24;
    aimZ = pz + fz * 30;
    targetFov = 70 + speedRatio * 10 + (target.boosting ? 5 : 0);
  } else if (camera.mode === 'heli') {
    goalX = px - fx * 17.5;
    goalY = py + 13.5;
    goalZ = pz - fz * 17.5;
    aimX = px + fx * 14;
    aimY = py + 0.8;
    aimZ = pz + fz * 14;
    targetFov = 56;
  } else {
    // Low dramatic 3D chase camera
    const dist = 8.8 + speedRatio * 1.1;
    const height = 3.55 + speedRatio * 0.35;
    const driftSwing = target.drifting ? target.driftDir * 1.15 : 0;
    goalX = px - fx * dist + rx * driftSwing;
    goalY = py + height;
    goalZ = pz - fz * dist + rz * driftSwing;
    aimX = px + fx * 22;
    aimY = py + 1.45 + target.slope * 18;
    aimZ = pz + fz * 22;
  }

  if (!camera.initialized || instant) {
    camera.x = goalX;
    camera.y = goalY;
    camera.z = goalZ;
    camera.lookX = aimX;
    camera.lookY = aimY;
    camera.lookZ = aimZ;
    camera.fov = targetFov;
    camera.initialized = true;
  } else {
    const posLerp = 1 - Math.exp(-dt * (camera.mode === 'hood' ? 28 : 11));
    const lookLerp = 1 - Math.exp(-dt * 14);
    camera.x += (goalX - camera.x) * posLerp;
    camera.y += (goalY - camera.y) * posLerp;
    camera.z += (goalZ - camera.z) * posLerp;
    camera.lookX += (aimX - camera.lookX) * lookLerp;
    camera.lookY += (aimY - camera.lookY) * lookLerp;
    camera.lookZ += (aimZ - camera.lookZ) * lookLerp;
    camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-dt * 6));
  }

  const rumble = target.surface === 'kerb' && target.speed > 180 ? 0.08 : 0;
  const boostShake = target.boosting ? 0.07 : 0;
  const impactShake = target.shakeImpulse * 0.28;
  const shake = instant ? 0 : rumble + boostShake + impactShake;

  threeCam.position.set(
    camera.x + (Math.random() - 0.5) * shake,
    camera.y + (Math.random() - 0.5) * shake,
    camera.z + (Math.random() - 0.5) * shake
  );
  threeCam.lookAt(camera.lookX, camera.lookY, camera.lookZ);
  if (Math.abs(threeCam.fov - camera.fov) > 0.05) {
    threeCam.fov = camera.fov;
    threeCam.updateProjectionMatrix();
  }
}
