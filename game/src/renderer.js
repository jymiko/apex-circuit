function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function buildTrackLayer(track) {
  const b = track.bounds;
  const worldW = b.maxX - b.minX;
  const worldH = b.maxY - b.minY;
  const scale = 0.72;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(worldW * scale);
  canvas.height = Math.round(worldH * scale);
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-b.minX, -b.minY);

  const th = track.def.theme;
  const samples = track.samples;
  const count = track.sampleCount;

  ctx.fillStyle = th.ground;
  ctx.fillRect(b.minX, b.minY, worldW, worldH);

  // Biome-specific base terrain & water
  if (track.def.biome === 'coast') {
    ctx.fillStyle = th.grass;
    ctx.beginPath();
    ctx.ellipse(-60, -120, 1480, 980, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Mediterranean bay water on south & east edges
    const waterGrad = ctx.createLinearGradient(0, 420, 1600, 1300);
    waterGrad.addColorStop(0, th.water);
    waterGrad.addColorStop(1, th.waterDeep);
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(b.minX, 860);
    ctx.bezierCurveTo(-400, 940, 820, 920, 1280, 740);
    ctx.bezierCurveTo(1640, 560, 1520, -280, 1660, b.minY);
    ctx.lineTo(b.maxX, b.minY);
    ctx.lineTo(b.maxX, b.maxY);
    ctx.lineTo(b.minX, b.maxY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(240, 253, 250, 0.45)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(b.minX, 856);
    ctx.bezierCurveTo(-400, 936, 820, 916, 1276, 736);
    ctx.bezierCurveTo(1636, 556, 1516, -280, 1656, b.minY);
    ctx.stroke();
  } else if (track.def.biome === 'alpine') {
    ctx.fillStyle = th.grass;
    ctx.fillRect(b.minX, b.minY, worldW, worldH);

    // Canyon river flowing beneath the viaduct bridge
    const river = track.def.props.river;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 240;
    ctx.beginPath();
    river.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = th.water;
    ctx.lineWidth = 170;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
    ctx.lineWidth = 44;
    ctx.stroke();
  } else {
    // Night harbor water & dock concrete apron
    ctx.fillStyle = th.water;
    ctx.fillRect(b.minX, b.minY, worldW, worldH);

    ctx.fillStyle = th.ground;
    drawRoundedRect(ctx, -1380, -980, 2760, 1740, 48);
    ctx.fill();

    ctx.strokeStyle = '#f59e0b';
    ctx.setLineDash([28, 22]);
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, -1366, -966, 2732, 1712, 42);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const traceCenterline = () => {
    ctx.beginPath();
    for (let i = 0; i < count; i += 1) {
      const s = samples[i];
      if (i === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    }
    ctx.closePath();
  };

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Outer barrier shadow & gravel runoff
  traceCenterline();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.lineWidth = track.def.roadWidth + track.def.runoffWidth * 2 + 26;
  ctx.stroke();

  traceCenterline();
  ctx.strokeStyle = th.wall;
  ctx.lineWidth = track.def.roadWidth + track.def.runoffWidth * 2 + 12;
  ctx.stroke();

  traceCenterline();
  ctx.strokeStyle = th.gravel;
  ctx.lineWidth = track.def.roadWidth + track.def.runoffWidth * 2;
  ctx.stroke();

  // Main asphalt
  traceCenterline();
  ctx.strokeStyle = th.asphalt;
  ctx.lineWidth = track.def.roadWidth;
  ctx.stroke();

  // Subtle rubberized racing line
  traceCenterline();
  ctx.strokeStyle = 'rgba(10, 12, 18, 0.28)';
  ctx.lineWidth = track.def.roadWidth * 0.42;
  ctx.stroke();

  // Wet puddles on Kuro Docks
  for (let i = 0; i < count; i += 1) {
    const s = samples[i];
    if (!s.isWet || i % 3 !== 0) continue;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 44, 24, Math.atan2(s.ty, s.tx), 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted apex kerbs
  for (let i = 0; i < count; i += 1) {
    const s = samples[i];
    const next = samples[(i + 1) % count];
    const stripe = Math.floor(i / 2) % 2 === 0 ? th.kerbA : th.kerbB;
    if (s.kerbLeft) {
      ctx.strokeStyle = stripe;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(s.x - s.nx * (s.halfWidth - 4), s.y - s.ny * (s.halfWidth - 4));
      ctx.lineTo(next.x - next.nx * (next.halfWidth - 4), next.y - next.ny * (next.halfWidth - 4));
      ctx.stroke();
    }
    if (s.kerbRight) {
      ctx.strokeStyle = stripe;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(s.x + s.nx * (s.halfWidth - 4), s.y + s.ny * (s.halfWidth - 4));
      ctx.lineTo(next.x + next.nx * (next.halfWidth - 4), next.y + next.ny * (next.halfWidth - 4));
      ctx.stroke();
    }
  }

  // Crisp track edge lines
  for (const side of [-1, 1]) {
    ctx.strokeStyle = th.asphaltEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= count; i += 1) {
      const s = samples[i % count];
      const px = s.x + s.nx * side * (s.halfWidth - 2);
      const py = s.y + s.ny * side * (s.halfWidth - 2);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Viaduct bridge stone parapets on Kiri Pass
  if (track.def.bridgeRange) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 14;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < count; i += 1) {
        const s = samples[i];
        if (!s.isBridge) continue;
        const px = s.x + s.nx * side * (s.halfWidth + 10);
        const py = s.y + s.ny * side * (s.halfWidth + 10);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    }
  }

  // Checkered start/finish line at index 0
  const start = samples[0];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(Math.atan2(start.ty, start.tx));
  const cols = 3;
  const rows = 14;
  const cellW = 10;
  const cellH = (track.def.roadWidth - 8) / rows;
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(-15 + c * cellW, -track.def.roadWidth * 0.5 + 4 + r * cellH, cellW, cellH);
    }
  }
  ctx.restore();

  // Starting grid slot boxes
  for (let i = 0; i < track.gridSlots.length; i += 1) {
    const g = track.gridSlots[i];
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -17);
    ctx.lineTo(28, -17);
    ctx.lineTo(28, 17);
    ctx.lineTo(14, 17);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return { canvas, scale, minX: b.minX, minY: b.minY, worldW, worldH };
}

function drawCar(ctx, car, isNight) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  const L = car.def.length;
  const W = car.def.width;
  const sil = car.def.silhouette;

  // Night headlights cast onto tarmac
  if (isNight) {
    const beam = ctx.createRadialGradient(L * 0.45, 0, 4, L * 0.45 + 150, 0, 220);
    beam.addColorStop(0, 'rgba(254, 249, 195, 0.46)');
    beam.addColorStop(0.55, 'rgba(224, 242, 254, 0.16)');
    beam.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(L * 0.42, -W * 0.34);
    ctx.lineTo(L * 0.42 + 230, -92);
    ctx.lineTo(L * 0.42 + 230, 92);
    ctx.lineTo(L * 0.42, W * 0.34);
    ctx.closePath();
    ctx.fill();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  drawRoundedRect(ctx, -L * 0.5 + 4, -W * 0.5 + 5, L + 2, W + 2, 6);
  ctx.fill();

  // Wheels (exposed wide slicks for open-wheel formula, tucked for closed bodies)
  const wheelW = sil === 'formula' ? 11 : 9;
  const wheelH = sil === 'formula' ? 6.5 : 4.5;
  const trackOffset = sil === 'formula' ? W * 0.56 : W * 0.46;

  const drawWheel = (wx, wy, steer) => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(steer);
    ctx.fillStyle = '#09090b';
    drawRoundedRect(ctx, -wheelW * 0.5, -wheelH * 0.5, wheelW, wheelH, 2);
    ctx.fill();
    ctx.restore();
  };

  drawWheel(L * 0.3, -trackOffset, car.steerAngle);
  drawWheel(L * 0.3, trackOffset, car.steerAngle);
  drawWheel(-L * 0.3, -trackOffset, 0);
  drawWheel(-L * 0.3, trackOffset, 0);

  // Stacked 2.5D body slices
  const slices = 5;
  for (let s = 0; s < slices; s += 1) {
    const z = s * 1.1;
    const inset = s * 0.9;
    ctx.save();
    ctx.translate(-z * 0.6, -z * 0.7);
    ctx.fillStyle = s === 0 ? '#0f172a' : s === slices - 1 ? car.livery.primary : car.livery.primary;

    if (sil === 'formula') {
      ctx.beginPath();
      ctx.moveTo(L * 0.54 - inset, 0);
      ctx.lineTo(L * 0.16, -W * 0.24 + inset * 0.4);
      ctx.lineTo(-L * 0.42 + inset, -W * 0.34 + inset * 0.4);
      ctx.lineTo(-L * 0.46 + inset, W * 0.34 - inset * 0.4);
      ctx.lineTo(L * 0.16, W * 0.24 - inset * 0.4);
      ctx.closePath();
      ctx.fill();
    } else if (sil === 'rally') {
      drawRoundedRect(ctx, -L * 0.46 + inset, -W * 0.5 + inset * 0.5, L * 0.92 - inset * 1.8, W - inset, 5);
      ctx.fill();
    } else {
      drawRoundedRect(ctx, -L * 0.48 + inset, -W * 0.48 + inset * 0.5, L * 0.96 - inset * 1.8, W * 0.96 - inset, 6);
      ctx.fill();
    }
    ctx.restore();
  }

  // Secondary livery racing stripe
  ctx.save();
  ctx.translate(-2.4, -2.8);
  ctx.fillStyle = car.livery.secondary;
  if (sil === 'formula') {
    ctx.fillRect(-L * 0.26, -2.5, L * 0.56, 5);
  } else {
    ctx.fillRect(-L * 0.38, -3.2, L * 0.74, 6.4);
  }

  // Cockpit / windshield
  ctx.fillStyle = '#0f172a';
  if (sil === 'formula') {
    ctx.beginPath();
    ctx.ellipse(-2, 0, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car.livery.accent;
    ctx.beginPath();
    ctx.arc(-2, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawRoundedRect(ctx, -L * 0.16, -W * 0.32, L * 0.34, W * 0.64, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.36)';
    ctx.fillRect(L * 0.04, -W * 0.24, 5, W * 0.48);
  }

  // Distinctive aero wings / rally light pod
  if (sil === 'gt' || sil === 'formula') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-L * 0.48, -W * 0.48, 6, W * 0.96);
    ctx.fillStyle = car.livery.accent;
    ctx.fillRect(-L * 0.48, -W * 0.48, 2, W * 0.96);
  } else if (sil === 'coupe') {
    ctx.fillStyle = car.livery.secondary;
    ctx.fillRect(-L * 0.45, -W * 0.42, 4, W * 0.84);
  } else if (sil === 'rally') {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(L * 0.22, -W * 0.24, 3, W * 0.48);
  }

  // Glowing brake lights
  if (car.braking) {
    ctx.fillStyle = '#ff2a2a';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 12;
    ctx.fillRect(-L * 0.49, -W * 0.36, 4, 6);
    ctx.fillRect(-L * 0.49, W * 0.36 - 6, 4, 6);
    ctx.shadowBlur = 0;
  }

  // Boost exhaust flame
  if (car.boosting) {
    const flameLen = 14 + Math.random() * 12;
    const grad = ctx.createLinearGradient(-L * 0.5, 0, -L * 0.5 - flameLen, 0);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.4, '#38bdf8');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-L * 0.48, -5);
    ctx.lineTo(-L * 0.5 - flameLen, 0);
    ctx.lineTo(-L * 0.48, 5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Subtle player indicator chevron above own car
  if (car.isPlayer) {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-L * 0.72, 0);
    ctx.lineTo(-L * 0.88, -6);
    ctx.lineTo(-L * 0.88, 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawStartGantry(ctx, track, race) {
  const start = track.samples[0];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(Math.atan2(start.ty, start.tx));

  const span = track.def.roadWidth + 36;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.fillRect(-8, -span * 0.5 + 8, 22, span);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-10, -span * 0.5, 18, span);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(-10, -span * 0.5, 18, span);

  // 5 F1-style starting lights
  for (let i = 0; i < 5; i += 1) {
    const ly = -52 + i * 26;
    const isLit = race.mode === 'countdown' && i < race.lightsLit;
    ctx.fillStyle = isLit ? '#ef4444' : race.mode === 'racing' && race.raceTime < 1.2 ? '#22c55e' : '#334155';
    if (isLit) {
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.arc(-1, ly, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

function drawBiomeProps(ctx, track, time) {
  const props = track.def.props;

  // Grandstands
  for (const gs of props.grandstands ?? []) {
    ctx.save();
    ctx.translate(gs.x, gs.y);
    ctx.rotate(gs.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(-gs.len * 0.5 + 6, -24 + 6, gs.len, 52);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-gs.len * 0.5, -24, gs.len, 52);
    for (let row = 0; row < 3; row += 1) {
      ctx.fillStyle = row === 0 ? '#475569' : row === 1 ? '#64748b' : '#94a3b8';
      ctx.fillRect(-gs.len * 0.5 + 8, -18 + row * 14, gs.len - 16, 10);
    }
    ctx.restore();
  }

  // Coastal Lighthouse & Yachts
  if (props.lighthouse) {
    const lh = props.lighthouse;
    ctx.save();
    ctx.translate(lh.x, lh.y);
    ctx.fillStyle = '#78716c';
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    const beamAngle = time * 0.9;
    ctx.rotate(beamAngle);
    const beam = ctx.createRadialGradient(0, 0, 8, 120, 0, 180);
    beam.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(190, -55);
    ctx.lineTo(190, 55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const y of props.yachts ?? []) {
    ctx.save();
    ctx.translate(y.x, y.y);
    ctx.rotate(y.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(4, 5, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(36, 0);
    ctx.quadraticCurveTo(10, -13, -30, -8);
    ctx.lineTo(-30, 8);
    ctx.quadraticCurveTo(10, 13, 36, 0);
    ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(-14, -5, 16, 10);
    ctx.restore();
  }

  // Shipping containers on Kuro Docks
  for (const c of props.containers ?? []) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-c.w * 0.5 + 5, -c.h * 0.5 + 5, c.w, c.h);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
    ctx.restore();
  }

  // Trees
  for (let i = 0; i < track.trees.length; i += 1) {
    const t = track.trees[i];
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.arc(t.x + 6, t.y + 7, t.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      track.def.biome === 'coast'
        ? t.shade > 0.5
          ? '#2f6f3e'
          : '#3f7f48'
        : track.def.biome === 'alpine'
          ? t.shade > 0.5
            ? '#1e3f2b'
            : '#285236'
          : '#1e293b';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, ps, cars) {
  // Slipstream wind ribbons
  for (let i = 0; i < cars.length; i += 1) {
    const c = cars[i];
    if (!c.slipstreaming || !c.slipstreamTarget) continue;
    const t = c.slipstreamTarget;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Persistent skidmarks
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < ps.skids.length; i += 1) {
    const s = ps.skids[i];
    ctx.strokeStyle = `rgba(15, 18, 24, ${s.alpha})`;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  }

  // Tire smoke / dust / spray
  for (let i = 0; i < ps.puffs.length; i += 1) {
    const p = ps.puffs[i];
    const ratio = p.life / p.maxLife;
    ctx.globalAlpha = ratio * 0.7;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Barrier & collision sparks
  ctx.lineCap = 'round';
  for (let i = 0; i < ps.sparks.length; i += 1) {
    const s = ps.sparks[i];
    const ratio = s.life / s.maxLife;
    ctx.strokeStyle = ratio > 0.55 ? '#ffffff' : ratio > 0.25 ? '#fde047' : '#f97316';
    ctx.lineWidth = ratio > 0.5 ? 3.8 : 2.6;
    ctx.beginPath();
    ctx.moveTo(s.px - (s.x - s.px) * 1.4, s.py - (s.y - s.py) * 1.4);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
  }

  // Finish confetti
  for (let i = 0; i < ps.confetti.length; i += 1) {
    const c = ps.confetti[i];
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.min(1, (c.life / c.maxLife) * 1.4);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size * 0.5, -c.size * 0.3, c.size, c.size * 0.6);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawSpeedStreaks(ctx, w, h, player) {
  const intensity = Math.max(0, (player.kmh - 175) / 110) + (player.boosting ? 0.45 : 0);
  if (intensity <= 0.05) return;

  const cx = w * 0.5;
  const cy = h * 0.5;
  ctx.save();
  ctx.strokeStyle = player.boosting
    ? `rgba(56, 189, 248, ${Math.min(0.45, intensity * 0.36)})`
    : `rgba(248, 250, 252, ${Math.min(0.28, intensity * 0.24)})`;
  ctx.lineWidth = 1.8;

  for (let i = 0; i < 22; i += 1) {
    const ang = (i / 22) * Math.PI * 2 + (player.x * 0.002) % 0.4;
    const r0 = Math.min(w, h) * (0.42 + (i % 3) * 0.05);
    const r1 = r0 + 48 + intensity * 64;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let cachedTrackId = null;
  let trackLayer = null;

  return {
    render(race, camera, time) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 1280;
      const h = canvas.clientHeight || 800;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      if (cachedTrackId !== race.trackId) {
        trackLayer = buildTrackLayer(race.track);
        cachedTrackId = race.trackId;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = race.track.def.theme.ground;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5 + camera.shakeX, h * 0.5 + camera.shakeY);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);

      ctx.drawImage(
        trackLayer.canvas,
        trackLayer.minX,
        trackLayer.minY,
        trackLayer.worldW,
        trackLayer.worldH
      );

      drawParticles(ctx, race.particles, race.cars);

      const isNight = race.track.def.biome === 'night';
      for (let i = 0; i < race.cars.length; i += 1) {
        drawCar(ctx, race.cars[i], isNight);
      }

      drawStartGantry(ctx, race.track, race);
      drawBiomeProps(ctx, race.track, time);
      ctx.restore();

      // Atmospheric biome tint & speed streaks
      ctx.fillStyle = race.track.def.theme.ambient;
      ctx.fillRect(0, 0, w, h);
      drawSpeedStreaks(ctx, w, h, race.player);
      ctx.restore();
    },
  };
}
