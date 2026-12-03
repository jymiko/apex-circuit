const MAX_SKIDS = 900;
const MAX_PUFFS = 320;
const MAX_SPARKS = 220;
const MAX_CONFETTI = 160;

export function createParticleSystem() {
  return {
    skids: [],
    skidHead: 0,
    puffs: [],
    sparks: [],
    confetti: [],
  };
}

export function emitSkid(ps, x1, y1, x2, y2, alpha = 0.55) {
  const item = { x1, y1, x2, y2, alpha };
  if (ps.skids.length < MAX_SKIDS) {
    ps.skids.push(item);
  } else {
    ps.skids[ps.skidHead] = item;
    ps.skidHead = (ps.skidHead + 1) % MAX_SKIDS;
  }
}

export function emitSmoke(ps, x, y, vx, vy, color, size, life) {
  if (ps.puffs.length >= MAX_PUFFS) ps.puffs.shift();
  ps.puffs.push({ x, y, vx, vy, color, size, life, maxLife: life });
}

export function emitSparks(ps, x, y, dirX, dirY, count = 8) {
  for (let i = 0; i < count; i += 1) {
    if (ps.sparks.length >= MAX_SPARKS) ps.sparks.shift();
    const spread = (Math.random() - 0.5) * 1.1;
    const ca = Math.cos(spread);
    const sa = Math.sin(spread);
    const rx = dirX * ca - dirY * sa;
    const ry = dirX * sa + dirY * ca;
    const spd = 160 + Math.random() * 260;
    const life = 0.16 + Math.random() * 0.2;
    ps.sparks.push({
      x,
      y,
      px: x,
      py: y,
      vx: rx * spd,
      vy: ry * spd,
      life,
      maxLife: life,
    });
  }
}

export function emitConfetti(ps, x, y, count = 70) {
  const colors = ['#f59e0b', '#ef4444', '#22d3ee', '#34d399', '#f8fafc', '#ec4899'];
  for (let i = 0; i < count; i += 1) {
    if (ps.confetti.length >= MAX_CONFETTI) ps.confetti.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = 90 + Math.random() * 340;
    const life = 1.4 + Math.random() * 1.4;
    ps.confetti.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color: colors[i % colors.length],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 12,
      size: 5 + Math.random() * 5,
      life,
      maxLife: life,
    });
  }
}

export function stepParticles(ps, dt) {
  for (let i = ps.puffs.length - 1; i >= 0; i -= 1) {
    const p = ps.puffs[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.size += 18 * dt;
    p.life -= dt;
    if (p.life <= 0) ps.puffs.splice(i, 1);
  }

  for (let i = ps.sparks.length - 1; i >= 0; i -= 1) {
    const s = ps.sparks[i];
    s.px = s.x;
    s.py = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.91;
    s.vy *= 0.91;
    s.life -= dt;
    if (s.life <= 0) ps.sparks.splice(i, 1);
  }

  for (let i = ps.confetti.length - 1; i >= 0; i -= 1) {
    const c = ps.confetti[i];
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vx *= 0.96;
    c.vy *= 0.96;
    c.rot += c.vRot * dt;
    c.life -= dt;
    if (c.life <= 0) ps.confetti.splice(i, 1);
  }
}
