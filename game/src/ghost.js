export function createGhostRecorder() {
  return {
    current: [],
    best: null,
    bestTime: Infinity,
    sampleAcc: 0,
  };
}

export function recordGhostSample(recorder, car, lapTime, dt) {
  recorder.sampleAcc += dt;
  if (recorder.sampleAcc < 0.05) return;
  recorder.sampleAcc = 0;
  recorder.current.push({
    t: lapTime,
    x: car.x,
    y: car.y,
    z: car.elev ?? 1,
    angle: car.angle,
  });
}

export function commitGhostLap(recorder, lapTime) {
  if (recorder.current.length > 10 && lapTime < recorder.bestTime) {
    recorder.bestTime = lapTime;
    recorder.best = recorder.current;
  }
  recorder.current = [];
  recorder.sampleAcc = 0;
}

export function sampleGhostPose(frames, lapTime) {
  if (!frames || frames.length < 2) return null;
  let lo = 0;
  let hi = frames.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= lapTime) lo = mid;
    else hi = mid;
  }
  const a = frames[lo];
  const b = frames[hi];
  const span = b.t - a.t || 1;
  const f = Math.max(0, Math.min(1, (lapTime - a.t) / span));

  let da = b.angle - a.angle;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;

  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    angle: a.angle + da * f,
  };
}
