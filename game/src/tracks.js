import { SURFACE } from './config.js';

export const TRACKS = [
  {
    id: 'coraline-bay',
    name: 'Coraline Bay GP',
    subtitle: 'Mediterranean Sunset Coast',
    biome: 'coast',
    recordSec: 74.8,
    roadWidth: 210,
    runoffWidth: 42,
    waterLevel: -2.4,
    theme: {
      ground: '#c9a96e',
      grass: '#3d6b47',
      water: '#136f8a',
      waterDeep: '#0a4459',
      asphalt: '#2a2e39',
      asphaltEdge: '#e8edf5',
      kerbA: '#dc2626',
      kerbB: '#f8fafc',
      gravel: '#d9c29c',
      wall: '#cbd5e1',
      skyTop: '#c2512a',
      skyMid: '#e88246',
      skyHorizon: '#f4b56a',
      fogColor: '#e89558',
      sunColor: '#fff1c1',
    },
    points: [
      { x: -720, y: 540 },
      { x: 0, y: 560 },
      { x: 760, y: 540 },
      { x: 1180, y: 420 },
      { x: 1240, y: 120 },
      { x: 960, y: -120 },
      { x: 620, y: 40 },
      { x: 340, y: -120 },
      { x: 460, y: -460 },
      { x: 140, y: -740 },
      { x: -340, y: -720 },
      { x: -640, y: -440 },
      { x: -480, y: -120 },
      { x: -920, y: -140 },
      { x: -1180, y: 140 },
      { x: -1080, y: 440 },
    ],
    bridgeRange: null,
    wetZones: [],
    props: {
      lighthouse: { x: 1380, y: 310 },
      grandstands: [
        { x: -120, y: 745, angle: 0, len: 380 },
        { x: 420, y: 745, angle: 0, len: 300 },
        { x: -140, y: -930, angle: Math.PI, len: 320 },
      ],
      yachts: [
        { x: 1620, y: 660, angle: -0.4 },
        { x: 1760, y: -260, angle: 0.7 },
        { x: 950, y: 900, angle: 0.15 },
        { x: -1580, y: 780, angle: -0.25 },
      ],
    },
  },
  {
    id: 'kiri-pass',
    name: 'Kiri Pass Viaduct',
    subtitle: 'Misty Alpine Canyon',
    biome: 'alpine',
    recordSec: 79.2,
    roadWidth: 196,
    runoffWidth: 38,
    waterLevel: -3.5,
    theme: {
      ground: '#3c523b',
      grass: '#2c422c',
      water: '#1d8a99',
      waterDeep: '#125b69',
      asphalt: '#272b33',
      asphaltEdge: '#e2e8f0',
      kerbA: '#eab308',
      kerbB: '#18181b',
      gravel: '#8c8a82',
      wall: '#94a3b8',
      skyTop: '#2b5882',
      skyMid: '#6ba3c8',
      skyHorizon: '#c5e2f2',
      fogColor: '#a6cde2',
      sunColor: '#fffbe6',
    },
    points: [
      { x: -780, y: 540 },
      { x: 160, y: 540 },
      { x: 860, y: 500 },
      { x: 1200, y: 260 },
      { x: 1020, y: -40 },
      { x: 560, y: -80 },
      { x: 420, y: -380 },
      { x: 760, y: -640 },
      { x: 340, y: -860 },
      { x: -180, y: -640 },
      { x: -460, y: -360 },
      { x: -960, y: -580 },
      { x: -1240, y: -260 },
      { x: -940, y: 40 },
      { x: -1220, y: 340 },
    ],
    bridgeRange: [0.39, 0.51],
    wetZones: [],
    props: {
      river: [
        { x: -40, y: -1280 },
        { x: 120, y: -740 },
        { x: 260, y: -260 },
        { x: 520, y: 240 },
        { x: 720, y: 1120 },
      ],
      grandstands: [
        { x: -80, y: 695, angle: 0, len: 340 },
        { x: 290, y: -1045, angle: Math.PI, len: 260 },
      ],
      chalets: [
        { x: -640, y: 740, angle: 0.1 },
        { x: -1440, y: -420, angle: 0.45 },
      ],
    },
  },
  {
    id: 'kuro-docks',
    name: 'Kuro Docks Night',
    subtitle: 'Rain-Slicked Harbor Street',
    biome: 'night',
    recordSec: 76.5,
    roadWidth: 204,
    runoffWidth: 32,
    waterLevel: -1.8,
    theme: {
      ground: '#161b26',
      grass: '#1e2636',
      water: '#091526',
      waterDeep: '#050b16',
      asphalt: '#1c222e',
      asphaltEdge: '#38bdf8',
      kerbA: '#06b6d4',
      kerbB: '#ec4899',
      gravel: '#334155',
      wall: '#475569',
      skyTop: '#060a14',
      skyMid: '#0f1c33',
      skyHorizon: '#1d3557',
      fogColor: '#12223a',
      sunColor: '#dbeafe',
    },
    points: [
      { x: -780, y: 500 },
      { x: 120, y: 500 },
      { x: 880, y: 500 },
      { x: 1180, y: 320 },
      { x: 1140, y: -40 },
      { x: 780, y: -120 },
      { x: 640, y: -420 },
      { x: 960, y: -700 },
      { x: 460, y: -820 },
      { x: 20, y: -560 },
      { x: -460, y: -780 },
      { x: -1020, y: -640 },
      { x: -1120, y: -220 },
      { x: -720, y: -40 },
      { x: -1140, y: 200 },
    ],
    bridgeRange: null,
    wetZones: [
      [0.24, 0.34],
      [0.62, 0.72],
    ],
    props: {
      grandstands: [
        { x: 40, y: 685, angle: 0, len: 380 },
      ],
      containers: [
        { x: 880, y: 120, w: 120, h: 46, color: '#ea580c', angle: 0.1 },
        { x: 870, y: 174, w: 120, h: 46, color: '#0284c7', angle: 0.1 },
        { x: -380, y: -240, w: 130, h: 48, color: '#dc2626', angle: -0.2 },
        { x: -365, y: -182, w: 130, h: 48, color: '#16a34a', angle: -0.2 },
        { x: 240, y: -280, w: 110, h: 44, color: '#d97706', angle: 0.4 },
        { x: -860, y: -420, w: 120, h: 46, color: '#0ea5e9', angle: 1.4 },
      ],
      cranes: [
        { x: 1460, y: 160, angle: 0 },
        { x: -1450, y: -160, angle: Math.PI },
      ],
    },
  },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function inRange(s, range) {
  return range !== null && s >= range[0] && s <= range[1];
}

function computeElevation(trackDef, s) {
  const twoPi = Math.PI * 2;
  if (trackDef.biome === 'coast') {
    return 1.2 + (1 - Math.cos(s * twoPi * 2)) * 2.4 + Math.sin(s * twoPi * 3) * 1.1;
  }
  if (trackDef.biome === 'alpine') {
    const base = 3.5 + (1 - Math.cos(s * twoPi)) * 7.5 + Math.sin(s * twoPi * 3) * 1.6;
    const bridgeBoost = inRange(s, trackDef.bridgeRange)
      ? Math.sin(((s - trackDef.bridgeRange[0]) / (trackDef.bridgeRange[1] - trackDef.bridgeRange[0])) * Math.PI) * 3.5
      : 0;
    return base + bridgeBoost;
  }
  return 1.2 + (1 - Math.cos(s * twoPi * 2)) * 1.6;
}

export function buildTrack(trackDef) {
  const pts = trackDef.points;
  const n = pts.length;
  const dense = [];
  const stepsPerSeg = 32;

  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < stepsPerSeg; j += 1) {
      dense.push(catmullRom(p0, p1, p2, p3, j / stepsPerSeg));
    }
  }

  const cumLen = [0];
  let totalLength = 0;
  for (let i = 0; i < dense.length; i += 1) {
    const a = dense[i];
    const b = dense[(i + 1) % dense.length];
    totalLength += Math.hypot(b.x - a.x, b.y - a.y);
    cumLen.push(totalLength);
  }

  const sampleCount = 720;
  const samples = [];
  let denseIdx = 0;

  for (let i = 0; i < sampleCount; i += 1) {
    const targetDist = (i / sampleCount) * totalLength;
    while (denseIdx < dense.length - 1 && cumLen[denseIdx + 1] < targetDist) {
      denseIdx += 1;
    }
    const segLen = cumLen[denseIdx + 1] - cumLen[denseIdx] || 1;
    const frac = (targetDist - cumLen[denseIdx]) / segLen;
    const a = dense[denseIdx];
    const b = dense[(denseIdx + 1) % dense.length];
    const s = i / sampleCount;
    samples.push({
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      s,
      elev: computeElevation(trackDef, s),
      slope: 0,
      bank: 0,
      tx: 1,
      ty: 0,
      nx: 0,
      ny: 1,
      curvature: 0,
      halfWidth: trackDef.roadWidth * 0.5,
      kerbLeft: false,
      kerbRight: false,
      isBridge: false,
      isWet: false,
    });
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < sampleCount; i += 1) {
    const prev = samples[(i - 3 + sampleCount) % sampleCount];
    const curr = samples[i];
    const next = samples[(i + 3) % sampleCount];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    curr.tx = dx / len;
    curr.ty = dy / len;
    curr.nx = -curr.ty;
    curr.ny = curr.tx;
    curr.slope = Math.max(-0.22, Math.min(0.22, (next.elev - prev.elev) / (len * 0.1)));

    if (curr.x < minX) minX = curr.x;
    if (curr.x > maxX) maxX = curr.x;
    if (curr.y < minY) minY = curr.y;
    if (curr.y > maxY) maxY = curr.y;
  }

  for (let i = 0; i < sampleCount; i += 1) {
    const prev = samples[(i - 5 + sampleCount) % sampleCount];
    const next = samples[(i + 5) % sampleCount];
    const cross = prev.tx * next.ty - prev.ty * next.tx;
    const dot = Math.max(-1, Math.min(1, prev.tx * next.tx + prev.ty * next.ty));
    const angle = Math.acos(dot) * (cross >= 0 ? 1 : -1);
    const curr = samples[i];
    curr.curvature = angle;
    curr.bank = Math.max(-0.12, Math.min(0.12, angle * 0.35));
    curr.kerbLeft = angle < -0.095;
    curr.kerbRight = angle > 0.095;
    curr.isBridge = inRange(curr.s, trackDef.bridgeRange);
    curr.isWet = trackDef.wetZones.some((z) => inRange(curr.s, z));
  }

  const gridSlots = [];
  for (let slot = 0; slot < 6; slot += 1) {
    const row = Math.floor(slot / 2);
    const side = slot % 2 === 0 ? -1 : 1;
    const idx = (sampleCount - 16 - row * 12) % sampleCount;
    const sp = samples[idx];
    const lat = side * 42;
    gridSlots.push({
      x: sp.x + sp.nx * lat,
      y: sp.y + sp.ny * lat,
      angle: Math.atan2(sp.ty, sp.tx),
      index: idx,
    });
  }

  const trees = generateBiomeTrees(trackDef, samples, minX, maxX, minY, maxY);

  return {
    def: trackDef,
    samples,
    sampleCount,
    totalLength,
    bounds: { minX: minX - 700, maxX: maxX + 700, minY: minY - 700, maxY: maxY + 700 },
    gridSlots,
    trees,
  };
}

function generateBiomeTrees(trackDef, samples, minX, maxX, minY, maxY) {
  const trees = [];
  let seed = trackDef.id.length * 9173;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const clearance = trackDef.roadWidth * 0.5 + trackDef.runoffWidth + 88;
  const count = trackDef.biome === 'night' ? 32 : 115;

  for (let attempt = 0; attempt < 950 && trees.length < count; attempt += 1) {
    const x = minX - 440 + rand() * (maxX - minX + 880);
    const y = minY - 440 + rand() * (maxY - minY + 880);
    if (trackDef.biome === 'coast' && x > 820 && y > 380) continue;

    let minDistSq = Infinity;
    let nearestElev = 0;
    for (let i = 0; i < samples.length; i += 4) {
      const dx = x - samples[i].x;
      const dy = y - samples[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < minDistSq) {
        minDistSq = d2;
        nearestElev = samples[i].elev;
      }
    }
    if (minDistSq > clearance * clearance) {
      trees.push({
        x,
        y,
        elev: Math.max(trackDef.waterLevel + 1.0, nearestElev - 0.8),
        r: 18 + rand() * 18,
        shade: rand(),
      });
    }
  }
  return trees;
}

export function projectPointToTrack(track, x, y, hintIdx = -1) {
  const samples = track.samples;
  const count = track.sampleCount;
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintIdx >= 0 && hintIdx < count) {
    const window = 36;
    for (let offset = -window; offset <= window; offset += 1) {
      const idx = (hintIdx + offset + count) % count;
      const sp = samples[idx];
      const dx = x - sp.x;
      const dy = y - sp.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
  }

  if (bestDistSq > 280 * 280) {
    bestDistSq = Infinity;
    for (let idx = 0; idx < count; idx += 1) {
      const sp = samples[idx];
      const dx = x - sp.x;
      const dy = y - sp.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
  }

  const sp = samples[bestIdx];
  const dx = x - sp.x;
  const dy = y - sp.y;
  const d = dx * sp.nx + dy * sp.ny;
  const absD = Math.abs(d);

  let surface = SURFACE.ASPHALT;
  if (sp.isWet && absD < sp.halfWidth * 0.72) {
    surface = SURFACE.WET;
  } else if (absD > sp.halfWidth + 8) {
    surface = SURFACE.GRAVEL;
  } else if (absD > sp.halfWidth - 10 && ((d < 0 && sp.kerbLeft) || (d > 0 && sp.kerbRight))) {
    surface = SURFACE.KERB;
  }

  return {
    index: bestIdx,
    s: sp.s,
    d,
    elev: sp.elev,
    slope: sp.slope,
    bank: sp.bank,
    tx: sp.tx,
    ty: sp.ty,
    nx: sp.nx,
    ny: sp.ny,
    halfWidth: sp.halfWidth,
    surface,
    isBridge: sp.isBridge,
  };
}
