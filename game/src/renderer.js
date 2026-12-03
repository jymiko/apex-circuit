import * as THREE from '../vendor/three.module.min.js';
import { WORLD_SCALE } from './config.js';
import { createCarMesh } from './car-models.js';
import { buildTrackScene } from './track-mesh.js';

export function createRenderer(glCanvas, fxCanvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const threeCam = new THREE.PerspectiveCamera(64, 16 / 10, 0.3, 2200);

  const hemi = new THREE.HemisphereLight('#fff7ed', '#334155', 0.95);
  const sunLight = new THREE.DirectionalLight('#fffbeb', 1.55);
  sunLight.position.set(120, 180, -140);
  scene.add(hemi, sunLight);

  const fxCtx = fxCanvas.getContext('2d');

  // Pooled 3D particle meshes (smoke spheres, sparks, confetti, skidmarks)
  const smokeGroup = new THREE.Group();
  const smokePool = [];
  const smokeGeo = new THREE.IcosahedronGeometry(0.55, 1);
  for (let i = 0; i < 280; i += 1) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 1,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const m = new THREE.Mesh(smokeGeo, mat);
    m.visible = false;
    smokeGroup.add(m);
    smokePool.push(m);
  }
  scene.add(smokeGroup);

  const sparkGroup = new THREE.Group();
  const sparkPool = [];
  const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.75);
  for (let i = 0; i < 200; i += 1) {
    const mat = new THREE.MeshBasicMaterial({ color: '#fde047' });
    const m = new THREE.Mesh(sparkGeo, mat);
    m.visible = false;
    sparkGroup.add(m);
    sparkPool.push(m);
  }
  scene.add(sparkGroup);

  const confettiGroup = new THREE.Group();
  const confettiPool = [];
  const confettiGeo = new THREE.PlaneGeometry(0.5, 0.28);
  for (let i = 0; i < 160; i += 1) {
    const mat = new THREE.MeshBasicMaterial({ color: '#f59e0b', side: THREE.DoubleSide });
    const m = new THREE.Mesh(confettiGeo, mat);
    m.visible = false;
    confettiGroup.add(m);
    confettiPool.push(m);
  }
  scene.add(confettiGroup);

  // Dynamic skidmark line segments
  const skidMaxVerts = 1800;
  const skidPositions = new Float32Array(skidMaxVerts * 3);
  const skidGeo = new THREE.BufferGeometry();
  skidGeo.setAttribute('position', new THREE.BufferAttribute(skidPositions, 3));
  const skidMesh = new THREE.LineSegments(
    skidGeo,
    new THREE.LineBasicMaterial({ color: '#090b10', transparent: true, opacity: 0.65 })
  );
  scene.add(skidMesh);

  let activeTrackId = null;
  let trackObj = null;
  let carMeshes = new Map();
  let ghostMesh = null;

  function syncTrack(race) {
    if (activeTrackId === race.trackId) return;
    if (trackObj) scene.remove(trackObj.group);
    trackObj = buildTrackScene(race.track);
    scene.add(trackObj.group);
    activeTrackId = race.trackId;

    const th = race.track.def.theme;
    scene.fog = new THREE.FogExp2(th.fogColor, race.track.def.biome === 'night' ? 0.0014 : 0.0011);
    if (race.track.def.biome === 'night') {
      hemi.color.set('#7dd3fc');
      hemi.groundColor.set('#1e293b');
      hemi.intensity = 1.05;
      sunLight.color.set('#bae6fd');
      sunLight.intensity = 1.15;
    } else if (race.track.def.biome === 'alpine') {
      hemi.color.set('#e0f2fe');
      hemi.groundColor.set('#1e293b');
      hemi.intensity = 1.05;
      sunLight.color.set('#fffbeb');
      sunLight.intensity = 1.5;
    } else {
      hemi.color.set('#fed7aa');
      hemi.groundColor.set('#334155');
      hemi.intensity = 0.95;
      sunLight.color.set('#ffedd5');
      sunLight.intensity = 1.65;
    }

    for (const m of carMeshes.values()) scene.remove(m.root);
    carMeshes.clear();
  }

  function ensureCarMeshes(race) {
    const isNight = race.track.def.biome === 'night';
    for (let i = 0; i < race.cars.length; i += 1) {
      const c = race.cars[i];
      const key = `${c.id}-${c.def.id}`;
      if (!carMeshes.has(key)) {
        const mesh = createCarMesh(c.def, c.livery);
        scene.add(mesh.root);
        carMeshes.set(key, mesh);
      }
      const cm = carMeshes.get(key);
      cm.headlights.visible = isNight;
    }

    if (race.ghostPose) {
      if (!ghostMesh || ghostMesh.carId !== race.carId) {
        if (ghostMesh) scene.remove(ghostMesh.root);
        const built = createCarMesh(race.player.def, race.player.livery, { isGhost: true });
        built.carId = race.carId;
        scene.add(built.root);
        ghostMesh = built;
      }
      ghostMesh.root.visible = true;
      ghostMesh.root.position.set(
        race.ghostPose.x * WORLD_SCALE,
        race.ghostPose.z,
        race.ghostPose.y * WORLD_SCALE
      );
      ghostMesh.root.rotation.set(0, -race.ghostPose.angle, 0);
    } else if (ghostMesh) {
      ghostMesh.root.visible = false;
    }
  }

  function drawSpeedLines(w, h, player, cameraMode) {
    fxCtx.clearRect(0, 0, w, h);
    if (cameraMode === 'menu') return;
    const intensity = Math.max(0, (player.kmh - 155) / 115) + (player.boosting ? 0.5 : 0);
    if (intensity <= 0.05) return;

    const cx = w * 0.5;
    const cy = h * 0.5;
    fxCtx.strokeStyle = player.boosting
      ? `rgba(56, 189, 248, ${Math.min(0.45, intensity * 0.38)})`
      : `rgba(255, 255, 255, ${Math.min(0.28, intensity * 0.24)})`;
    fxCtx.lineWidth = 1.6;
    for (let i = 0; i < 24; i += 1) {
      const ang = (i / 24) * Math.PI * 2 + ((player.x * 0.002) % 0.3);
      const r0 = Math.min(w, h) * (0.43 + (i % 3) * 0.05);
      const r1 = r0 + 55 + intensity * 68;
      fxCtx.beginPath();
      fxCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      fxCtx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      fxCtx.stroke();
    }
  }

  return {
    camera: threeCam,
    syncTrack,
    render(race, cameraState, time) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = glCanvas.clientWidth || 1280;
      const h = glCanvas.clientHeight || 800;

      if (glCanvas.width !== Math.round(w * dpr) || glCanvas.height !== Math.round(h * dpr)) {
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        threeCam.aspect = w / h;
        threeCam.updateProjectionMatrix();
      }
      if (fxCanvas.width !== w || fxCanvas.height !== h) {
        fxCanvas.width = w;
        fxCanvas.height = h;
      }

      syncTrack(race);
      ensureCarMeshes(race);

      // Update 5-light start gantry
      if (trackObj) {
        for (let i = 0; i < 5; i += 1) {
          const mat = trackObj.gantryLights[i];
          if (race.mode === 'countdown' && i < race.lightsLit) {
            mat.color.set('#ef4444');
            mat.emissive.set('#ef4444');
            mat.emissiveIntensity = 1.6;
          } else if (race.mode === 'racing') {
            mat.color.set('#22c55e');
            mat.emissive.set('#22c55e');
            mat.emissiveIntensity = 1.4;
          } else {
            mat.color.set('#334155');
            mat.emissive.set('#334155');
            mat.emissiveIntensity = 0.2;
          }
        }
        if (trackObj.lighthouseBeam) {
          trackObj.lighthouseBeam.rotation.y = time * 0.85;
        }
      }

      // Update 3D car poses, wheel spin, steering, brake glow & nitro flames
      for (let i = 0; i < race.cars.length; i += 1) {
        const c = race.cars[i];
        const cm = carMeshes.get(`${c.id}-${c.def.id}`);
        if (!cm) continue;

        cm.root.visible = !(c.isPlayer && cameraState.mode === 'hood' && race.mode !== 'menu');
        cm.root.position.set(c.x * WORLD_SCALE, c.elev, c.y * WORLD_SCALE);
        cm.root.rotation.set(0, -c.angle, 0);

        const bodyRoll = (c.steerAngle * 0.16 + (c.drifting ? c.driftDir * 0.08 : 0)) * Math.min(1, c.speed / 300);
        const pitch = c.slope + c.weightShift * 0.055;
        cm.body.rotation.set(bodyRoll + c.bank * 0.6, 0, pitch);

        for (let wIdx = 0; wIdx < cm.frontPivots.length; wIdx += 1) {
          cm.frontPivots[wIdx].rotation.y = -c.steerAngle;
        }
        for (let wIdx = 0; wIdx < cm.wheels.length; wIdx += 1) {
          cm.wheels[wIdx].rotation.z -= c.speed * 0.0012;
        }

        cm.brakeMat.emissiveIntensity = c.braking ? 2.2 : 0.35;
        for (let f = 0; f < cm.nitroFlames.length; f += 1) {
          const cone = cm.nitroFlames[f];
          cone.visible = c.boosting;
          if (c.boosting) {
            const s = 0.85 + Math.random() * 0.45;
            cone.scale.set(1, s, 1);
          }
        }
      }

      // Update 3D particles
      const ps = race.particles;
      for (let i = 0; i < smokePool.length; i += 1) {
        const m = smokePool[i];
        if (i < ps.puffs.length) {
          const p = ps.puffs[i];
          m.visible = true;
          m.position.set(p.x * WORLD_SCALE, p.z, p.y * WORLD_SCALE);
          const sc = p.size * 0.085;
          m.scale.set(sc, sc * 0.82, sc);
          m.material.opacity = Math.max(0.05, (p.life / p.maxLife) * 0.48);
        } else {
          m.visible = false;
        }
      }

      for (let i = 0; i < sparkPool.length; i += 1) {
        const m = sparkPool[i];
        if (i < ps.sparks.length) {
          const s = ps.sparks[i];
          m.visible = true;
          m.position.set(s.x * WORLD_SCALE, s.z, s.y * WORLD_SCALE);
          m.lookAt(s.px * WORLD_SCALE, s.pz, s.py * WORLD_SCALE);
          m.material.color.set(s.life / s.maxLife > 0.5 ? '#fef08a' : '#f97316');
        } else {
          m.visible = false;
        }
      }

      for (let i = 0; i < confettiPool.length; i += 1) {
        const m = confettiPool[i];
        if (i < ps.confetti.length) {
          const cf = ps.confetti[i];
          m.visible = true;
          m.position.set(cf.x * WORLD_SCALE, cf.z, cf.y * WORLD_SCALE);
          m.rotation.set(cf.rot, cf.rot * 0.7, 0);
          m.material.color.set(cf.color);
        } else {
          m.visible = false;
        }
      }

      const skidCount = Math.min(ps.skids.length, skidMaxVerts / 2);
      for (let i = 0; i < skidCount; i += 1) {
        const sk = ps.skids[i];
        const base = i * 6;
        skidPositions[base] = sk.x1 * WORLD_SCALE;
        skidPositions[base + 1] = sk.z1 + 0.05;
        skidPositions[base + 2] = sk.y1 * WORLD_SCALE;
        skidPositions[base + 3] = sk.x2 * WORLD_SCALE;
        skidPositions[base + 4] = sk.z2 + 0.05;
        skidPositions[base + 5] = sk.y2 * WORLD_SCALE;
      }
      skidGeo.setDrawRange(0, skidCount * 2);
      skidGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, threeCam);
      drawSpeedLines(w, h, race.player, race.mode === 'menu' ? 'menu' : cameraState.mode);
    },
  };
}
