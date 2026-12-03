import * as THREE from '../vendor/three.module.min.js';
import { WORLD_SCALE } from './config.js';

function createSkyTexture(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.48, theme.skyMid);
  grad.addColorStop(0.68, theme.skyHorizon);
  grad.addColorStop(1, theme.fogColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsphaltTexture(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = theme.asphalt;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle rubberized racing groove
  const groove = ctx.createLinearGradient(0, 0, 512, 0);
  groove.addColorStop(0, 'rgba(0,0,0,0.08)');
  groove.addColorStop(0.25, 'rgba(0,0,0,0.22)');
  groove.addColorStop(0.5, 'rgba(0,0,0,0.12)');
  groove.addColorStop(0.75, 'rgba(0,0,0,0.22)');
  groove.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = groove;
  ctx.fillRect(0, 0, 512, 512);

  // Fine asphalt grain
  for (let i = 0; i < 3500; i += 1) {
    const x = (i * 73) % 512;
    const y = (i * 197) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Edge lines & subtle dashed center line
  ctx.fillStyle = theme.asphaltEdge;
  ctx.fillRect(10, 0, 8, 512);
  ctx.fillRect(494, 0, 8, 512);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(253, y + 8, 6, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const cols = 16;
  const rows = 4;
  const cw = 256 / cols;
  const ch = 64 / rows;
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(c * cw, r * ch, cw, ch);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGantrySignTexture(trackName) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 96);

  // Side checkers
  for (let r = 0; r < 6; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(10 + c * 14, 12 + r * 12, 14, 12);
      ctx.fillRect(446 + c * 14, 12 + r * 12, 14, 12);
    }
  }

  ctx.fillStyle = '#f59e0b';
  ctx.font = '900 34px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('APEX CIRCUIT', 256, 46);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 16px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(`FINISH · ${trackName.toUpperCase()}`, 256, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRibbonGeometry(samples, halfWidths, yOffsets, uRepeat = 1) {
  const n = samples.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= n; i += 1) {
    const sp = samples[i % n];
    const hw = typeof halfWidths === 'function' ? halfWidths(sp, i) : halfWidths;
    const yOff = typeof yOffsets === 'function' ? yOffsets(sp, i) : yOffsets;
    const cx = sp.x * WORLD_SCALE;
    const cz = sp.y * WORLD_SCALE;
    const bankDrop = Math.sin(sp.bank) * hw;

    positions.push(
      cx - sp.nx * hw, sp.elev + yOff - bankDrop, cz - sp.ny * hw,
      cx + sp.nx * hw, sp.elev + yOff + bankDrop, cz + sp.ny * hw
    );
    const v = (i / n) * uRepeat;
    uvs.push(0, v, 1, v);
  }

  for (let i = 0; i < n; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildColoredStrip(samples, latOffsetFn, width, height, colorAFn, colorBFn) {
  const n = samples.length;
  const positions = [];
  const colors = [];
  const indices = [];
  const cA = new THREE.Color();
  const cB = new THREE.Color();

  for (let i = 0; i <= n; i += 1) {
    const sp = samples[i % n];
    const lat = latOffsetFn(sp);
    const cx = sp.x * WORLD_SCALE + sp.nx * lat;
    const cz = sp.y * WORLD_SCALE + sp.ny * lat;
    const y = sp.elev + height;
    const half = width * 0.5;

    positions.push(
      cx - sp.nx * half, y, cz - sp.ny * half,
      cx + sp.nx * half, y, cz + sp.ny * half
    );

    const useA = Math.floor(i / 2) % 2 === 0;
    cA.set(colorAFn(sp));
    cB.set(colorBFn(sp));
    const col = useA ? cA : cB;
    colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
  }

  for (let i = 0; i < n; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildTerrainSkirt(samples, roadHalfW, side, waterY, colorHex) {
  const n = samples.length;
  const positions = [];
  const indices = [];
  const innerLat = roadHalfW + 0.3;
  const outerLat = roadHalfW + 14.5;

  for (let i = 0; i <= n; i += 1) {
    const sp = samples[i % n];
    const cx = sp.x * WORLD_SCALE;
    const cz = sp.y * WORLD_SCALE;
    const yIn = sp.elev - 0.12;
    const yOut = sp.isBridge ? sp.elev - 1.4 : waterY - 0.3;

    if (side < 0) {
      positions.push(
        cx - sp.nx * outerLat, yOut, cz - sp.ny * outerLat,
        cx - sp.nx * innerLat, yIn, cz - sp.ny * innerLat
      );
    } else {
      positions.push(
        cx + sp.nx * innerLat, yIn, cz + sp.ny * innerLat,
        cx + sp.nx * outerLat, yOut, cz + sp.ny * outerLat
      );
    }
  }

  for (let i = 0; i < n; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.92, side: THREE.DoubleSide })
  );
}

function buildTreeMesh(x, y, z, radius, biome, shade) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.45, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.95 })
  );
  trunk.position.y = 1.1;
  g.add(trunk);

  const leafCol =
    biome === 'coast'
      ? shade > 0.5
        ? '#1f5130'
        : '#2a6b3d'
      : biome === 'alpine'
        ? shade > 0.5
          ? '#163826'
          : '#1f4d34'
        : '#1e293b';

  const leafMat = new THREE.MeshStandardMaterial({ color: leafCol, roughness: 0.85 });
  const r = Math.max(1.5, radius * WORLD_SCALE * 0.9);
  for (let t = 0; t < 2; t += 1) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r * (1 - t * 0.25), r * 2.1, 7), leafMat);
    cone.position.y = 2.4 + t * (r * 1.15);
    g.add(cone);
  }
  return g;
}

export function buildTrackScene(track) {
  const group = new THREE.Group();
  const th = track.def.theme;
  const samples = track.samples;
  const roadHalfW = track.def.roadWidth * 0.5 * WORLD_SCALE;

  // Sky dome + glowing sun/moon disc
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1600, 24, 16),
    new THREE.MeshBasicMaterial({ map: createSkyTexture(th), side: THREE.BackSide, fog: false })
  );
  group.add(sky);

  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(36, 24),
    new THREE.MeshBasicMaterial({ color: th.sunColor, fog: false })
  );
  sun.position.set(160, 125, -480);
  sun.lookAt(0, 0, 0);
  group.add(sun);

  // Horizon water / canyon plane
  const waterGeo = new THREE.PlaneGeometry(3200, 3200);
  waterGeo.rotateX(-Math.PI * 0.5);
  const waterMesh = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      color: th.water,
      roughness: track.def.biome === 'night' ? 0.18 : 0.32,
      metalness: track.def.biome === 'night' ? 0.55 : 0.25,
    })
  );
  waterMesh.position.y = track.def.waterLevel;
  group.add(waterMesh);

  // Sloped 3D terrain shoulders so track is grounded smoothly
  const skirtCol = track.def.biome === 'night' ? th.ground : th.grass;
  group.add(buildTerrainSkirt(samples, roadHalfW + 1.1, -1, track.def.waterLevel, skirtCol));
  group.add(buildTerrainSkirt(samples, roadHalfW + 1.1, 1, track.def.waterLevel, skirtCol));

  // Main curved 3D asphalt ribbon
  const roadGeo = buildRibbonGeometry(samples, roadHalfW, 0, 88);
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({
      map: createAsphaltTexture(th),
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  group.add(roadMesh);

  // 3D Striped Kerbs & Raised Barriers on both sides
  const stripMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
  group.add(
    new THREE.Mesh(
      buildColoredStrip(samples, () => -(roadHalfW + 0.55), 1.1, 0.08, () => th.kerbA, () => th.kerbB),
      stripMat
    )
  );
  group.add(
    new THREE.Mesh(
      buildColoredStrip(samples, () => roadHalfW + 0.55, 1.1, 0.08, () => th.kerbA, () => th.kerbB),
      stripMat
    )
  );

  // Raised 3D outer guardrails
  const railMat = new THREE.MeshStandardMaterial({ color: th.wall, roughness: 0.45, metalness: 0.4 });
  const railOffset = roadHalfW + track.def.runoffWidth * WORLD_SCALE * 0.55;
  group.add(new THREE.Mesh(buildRibbonGeometry(samples, 0.28, 0.65, 1), railMat));
  // Left and right continuous barrier tops
  group.add(
    new THREE.Mesh(
      buildColoredStrip(samples, () => -railOffset, 0.48, 0.72, () => th.wall, () => th.kerbA),
      stripMat
    )
  );
  group.add(
    new THREE.Mesh(
      buildColoredStrip(samples, () => railOffset, 0.48, 0.72, () => th.wall, () => th.kerbA),
      stripMat
    )
  );

  // Checkered Finish Line strip + 6 painted grid boxes
  const sf = samples[0];
  const sfMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(roadHalfW * 2 - 0.6, 3.2),
    new THREE.MeshStandardMaterial({ map: createCheckeredTexture(), roughness: 0.6 })
  );
  sfMesh.rotation.x = -Math.PI * 0.5;
  sfMesh.rotation.z = -Math.atan2(sf.ty, sf.tx) + Math.PI * 0.5;
  sfMesh.position.set(sf.x * WORLD_SCALE, sf.elev + 0.04, sf.y * WORLD_SCALE);
  group.add(sfMesh);

  const boxMat = new THREE.MeshBasicMaterial({ color: 'rgba(248, 250, 252, 0.85)', side: THREE.DoubleSide });
  for (let i = 0; i < track.gridSlots.length; i += 1) {
    const g = track.gridSlots[i];
    const sp = samples[g.index];
    const box = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.95, 4), boxMat);
    box.rotation.x = -Math.PI * 0.5;
    box.rotation.z = Math.PI * 0.25 - g.angle;
    box.position.set(g.x * WORLD_SCALE, sp.elev + 0.035, g.y * WORLD_SCALE);
    group.add(box);
  }

  // Overhead 3D Start/Finish Gantry with 5 live lights
  const gantry = new THREE.Group();
  gantry.position.set(sf.x * WORLD_SCALE, sf.elev, sf.y * WORLD_SCALE);
  gantry.rotation.y = -Math.atan2(sf.ty, sf.tx);

  const pillarMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5, metalness: 0.4 });
  const span = roadHalfW * 2 + 3.2;
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7.6, 0.8), pillarMat);
  pL.position.set(0, 3.8, -span * 0.5);
  const pR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7.6, 0.8), pillarMat);
  pR.position.set(0, 3.8, span * 0.5);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.65, span + 1.2), pillarMat);
  beam.position.set(0, 7.3, 0);
  gantry.add(pL, pR, beam);

  const signMat = new THREE.MeshBasicMaterial({ map: createGantrySignTexture(track.def.name) });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 1.8), signMat);
  signFront.rotation.y = -Math.PI * 0.5;
  signFront.position.set(-0.58, 7.35, 0);
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 1.8), signMat);
  signBack.rotation.y = Math.PI * 0.5;
  signBack.position.set(0.58, 7.35, 0);
  gantry.add(signFront, signBack);

  const gantryLights = [];
  for (let i = 0; i < 5; i += 1) {
    const lMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      emissive: '#334155',
      emissiveIntensity: 0.4,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), lMat);
    bulb.position.set(-0.55, 6.2, -3.2 + i * 1.6);
    gantry.add(bulb);
    gantryLights.push(lMat);
  }
  group.add(gantry);

  // Biome 3D Trees
  for (let i = 0; i < track.trees.length; i += 1) {
    const t = track.trees[i];
    group.add(buildTreeMesh(t.x * WORLD_SCALE, t.elev, t.y * WORLD_SCALE, t.r, track.def.biome, t.shade));
  }

  // Biome-specific 3D Landmarks
  let lighthouseBeam = null;
  if (track.def.biome === 'coast') {
    const lh = track.def.props.lighthouse;
    const lhGroup = new THREE.Group();
    lhGroup.position.set(lh.x * WORLD_SCALE, track.def.waterLevel, lh.y * WORLD_SCALE);
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 5.0, 4, 10),
      new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.95 })
    );
    base.position.y = 2;
    lhGroup.add(base);
    for (let seg = 0; seg < 4; seg += 1) {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2 - seg * 0.2, 2.4 - seg * 0.2, 4.5, 12),
        new THREE.MeshStandardMaterial({ color: seg % 2 === 0 ? '#f8fafc' : '#dc2626', roughness: 0.6 })
      );
      tower.position.y = 5.5 + seg * 4.5;
      lhGroup.add(tower);
    }
    lighthouseBeam = new THREE.Mesh(
      new THREE.ConeGeometry(9, 48, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })
    );
    lighthouseBeam.rotation.z = Math.PI * 0.5;
    lighthouseBeam.position.set(24, 22, 0);
    lhGroup.add(lighthouseBeam);
    group.add(lhGroup);

    for (const y of track.def.props.yachts ?? []) {
      const yg = new THREE.Group();
      yg.position.set(y.x * WORLD_SCALE, track.def.waterLevel + 0.3, y.y * WORLD_SCALE);
      yg.rotation.y = -y.angle;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.2, 2.2), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(1.8, 7.5, 3), new THREE.MeshStandardMaterial({ color: '#f1f5f9' }));
      sail.position.set(0, 4.2, 0);
      yg.add(hull, sail);
      group.add(yg);
    }
  } else if (track.def.biome === 'alpine') {
    // Distant snow-capped alpine mountains
    for (let m = 0; m < 18; m += 1) {
      const ang = (m / 18) * Math.PI * 2;
      const dist = 290 + (m % 3) * 65;
      const h = 75 + (m % 4) * 28;
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(46, h, 6),
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9 })
      );
      peak.position.set(Math.cos(ang) * dist, h * 0.42 - 10, Math.sin(ang) * dist);
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(18, h * 0.34, 6),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8 })
      );
      cap.position.y = h * 0.34;
      peak.add(cap);
      group.add(peak);
    }

    // Stone viaduct piers beneath the bridge span
    for (let i = 0; i < samples.length; i += 14) {
      const sp = samples[i];
      if (!sp.isBridge) continue;
      const pierH = sp.elev - track.def.waterLevel;
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, pierH, roadHalfW * 1.4),
        new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9 })
      );
      pier.position.set(sp.x * WORLD_SCALE, track.def.waterLevel + pierH * 0.5, sp.y * WORLD_SCALE);
      pier.rotation.y = -Math.atan2(sp.ty, sp.tx);
      group.add(pier);
    }
  } else {
    // Kuro Docks Night: Shipping containers & amber harbor lamps
    for (const c of track.def.props.containers ?? []) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(c.w * WORLD_SCALE, 3.8, c.h * WORLD_SCALE),
        new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.6 })
      );
      box.position.set(c.x * WORLD_SCALE, 2.8, c.y * WORLD_SCALE);
      box.rotation.y = -c.angle;
      group.add(box);
    }
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
    for (let i = 0; i < samples.length; i += 28) {
      const sp = samples[i];
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 0.3), pillarMat);
      pole.position.set(
        sp.x * WORLD_SCALE + sp.nx * (roadHalfW + 3.2),
        sp.elev + 3.25,
        sp.y * WORLD_SCALE + sp.ny * (roadHalfW + 3.2)
      );
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), lampMat);
      bulb.position.y = 3.3;
      pole.add(bulb);
      group.add(pole);
    }
  }

  return { group, gantryLights, lighthouseBeam, waterMesh, sun };
}
