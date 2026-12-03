export function createCamera() {
  return {
    x: 0,
    y: 0,
    zoom: 1.0,
    shakeX: 0,
    shakeY: 0,
    initialized: false,
  };
}

export function updateCamera(camera, target, dt) {
  if (!target) return;

  const speedRatio = Math.min(1, target.speed / 700);
  const lookAhead = 75 + speedRatio * 135;
  const aimX = target.x + Math.cos(target.angle) * lookAhead;
  const aimY = target.y + Math.sin(target.angle) * lookAhead;

  if (!camera.initialized) {
    camera.x = aimX;
    camera.y = aimY;
    camera.zoom = 1.05;
    camera.initialized = true;
  } else {
    const follow = 1 - Math.exp(-dt * 8.5);
    camera.x += (aimX - camera.x) * follow;
    camera.y += (aimY - camera.y) * follow;
  }

  const targetZoom = 1.08 - speedRatio * 0.24 - (target.boosting ? 0.04 : 0);
  camera.zoom += (targetZoom - camera.zoom) * (1 - Math.exp(-dt * 4.5));

  const rumble = target.surface === 'kerb' && target.speed > 180 ? 1.8 : 0;
  const boostShake = target.boosting ? 2.1 : 0;
  const impactShake = target.shakeImpulse * 8.5;
  const mag = rumble + boostShake + impactShake;

  camera.shakeX = (Math.random() - 0.5) * 2 * mag;
  camera.shakeY = (Math.random() - 0.5) * 2 * mag;
}
