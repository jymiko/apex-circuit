import * as THREE from '../vendor/three.module.min.js';

function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

export function createCarMesh(carDef, livery, options = {}) {
  const isGhost = Boolean(options.isGhost);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const primaryMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#06b6d4',
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.42,
      })
    : new THREE.MeshStandardMaterial({ color: livery.primary, roughness: 0.34, metalness: 0.25 });

  const secondaryMat = isGhost
    ? primaryMat
    : new THREE.MeshStandardMaterial({ color: livery.secondary, roughness: 0.4, metalness: 0.15 });

  const accentMat = isGhost
    ? primaryMat
    : new THREE.MeshStandardMaterial({ color: livery.accent, roughness: 0.35, metalness: 0.3 });

  const darkMat = isGhost
    ? primaryMat
    : new THREE.MeshStandardMaterial({ color: '#141821', roughness: 0.6, metalness: 0.2 });

  const glassMat = isGhost
    ? primaryMat
    : new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.75 });

  const tireMat = isGhost
    ? primaryMat
    : new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.85, metalness: 0.05 });

  const brakeMat = new THREE.MeshStandardMaterial({
    color: '#991b1b',
    emissive: '#ef4444',
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.9,
  });

  // Soft grounded contact shadow
  if (!isGhost) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 2.8),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.42, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.04;
    root.add(shadow);
  }

  const sil = carDef.silhouette;

  if (sil === 'formula') {
    // Open-wheel sprint car: pointed nose, sidepods, open cockpit, wide front/rear aero wings
    addBox(body, 2.8, 0.44, 0.86, primaryMat, -0.35, 0.52, 0);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.9, 6), primaryMat);
    nose.rotation.z = -Math.PI * 0.5;
    nose.position.set(1.85, 0.48, 0);
    body.add(nose);
    addBox(body, 1.5, 0.36, 1.5, primaryMat, -0.45, 0.46, 0);
    addBox(body, 2.2, 0.08, 0.34, secondaryMat, 0.2, 0.75, 0);
    addBox(body, 0.46, 0.08, 2.35, darkMat, 2.4, 0.28, 0);
    addBox(body, 0.46, 0.08, 2.25, darkMat, -2.15, 1.18, 0);
    addBox(body, 0.14, 0.65, 0.08, darkMat, -2.05, 0.85, -0.45);
    addBox(body, 0.14, 0.65, 0.08, darkMat, -2.05, 0.85, 0.45);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), accentMat);
    helmet.position.set(-0.25, 0.92, 0);
    body.add(helmet);
  } else if (sil === 'rally') {
    // Muscular rally hatch: wide fenders, roof scoop, front 4-lamp rally pod
    addBox(body, 4.35, 0.68, 2.22, primaryMat, 0, 0.62, 0);
    addBox(body, 2.15, 0.56, 1.72, glassMat, -0.25, 1.2, 0);
    addBox(body, 1.65, 0.1, 1.62, primaryMat, -0.35, 1.48, 0);
    addBox(body, 4.38, 0.1, 0.46, secondaryMat, 0, 0.97, 0);
    addBox(body, 0.5, 0.16, 0.5, darkMat, -0.1, 1.56, 0);
    addBox(body, 0.38, 0.1, 1.88, darkMat, -1.95, 1.55, 0);
    const podMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 0.9 });
    addBox(body, 0.2, 0.22, 1.1, podMat, 1.72, 1.0, 0);
  } else if (sil === 'coupe') {
    // Drift coupe: chiseled fastback + ducktail spoiler + front splitter
    addBox(body, 4.55, 0.56, 2.16, primaryMat, 0, 0.56, 0);
    addBox(body, 4.68, 0.1, 2.24, darkMat, 0.08, 0.24, 0);
    addBox(body, 2.1, 0.48, 1.64, glassMat, -0.22, 1.06, 0);
    addBox(body, 1.2, 0.1, 1.52, primaryMat, -0.28, 1.31, 0);
    addBox(body, 4.56, 0.08, 0.42, secondaryMat, 0, 0.85, 0);
    addBox(body, 0.34, 0.26, 2.02, secondaryMat, -2.12, 0.94, 0, 0, 0, -0.35);
  } else {
    // Widebody GT supercar: sloped wedge nose, cabin, twin-pillar rear wing
    addBox(body, 4.7, 0.54, 2.26, primaryMat, 0, 0.54, 0);
    addBox(body, 1.25, 0.22, 2.16, primaryMat, 1.75, 0.64, 0, 0, 0, -0.16);
    addBox(body, 2.0, 0.46, 1.62, glassMat, -0.18, 1.02, 0);
    addBox(body, 1.2, 0.08, 1.52, primaryMat, -0.25, 1.26, 0);
    addBox(body, 4.72, 0.07, 0.44, secondaryMat, 0, 0.82, 0);
    addBox(body, 0.42, 0.08, 2.34, darkMat, -2.18, 1.18, 0);
    addBox(body, 0.18, 0.44, 0.08, darkMat, -2.1, 0.94, -0.68);
    addBox(body, 0.18, 0.44, 0.08, darkMat, -2.1, 0.94, 0.68);
  }

  // Twin glowing rear brake lights
  const tailL = addBox(body, 0.12, 0.2, 0.54, brakeMat, -2.32, 0.64, -0.66);
  const tailR = addBox(body, 0.12, 0.2, 0.54, brakeMat, -2.32, 0.64, 0.66);

  // Twin exhaust tips & nitro jet cones
  addBox(body, 0.24, 0.14, 0.16, darkMat, -2.36, 0.36, -0.42);
  addBox(body, 0.24, 0.14, 0.16, darkMat, -2.36, 0.36, 0.42);

  const nitroFlames = [];
  for (const zOff of [-0.42, 0.42]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.35, 8), flameMat);
    cone.rotation.z = Math.PI * 0.5;
    cone.position.set(-3.05, 0.36, zOff);
    cone.visible = false;
    body.add(cone);
    nitroFlames.push(cone);
  }

  // Volumetric headlight cones (activated on Kuro Docks Night)
  const headlights = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fef9c3',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const zOff of [-0.65, 0.65]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.4, 16, 12, 1, true), beamMat);
    beam.rotation.z = -Math.PI * 0.5;
    beam.position.set(10.2, 0.45, zOff);
    headlights.add(beam);
  }
  headlights.visible = false;
  body.add(headlights);

  // Wheels (front wheels mounted on steering pivots)
  const wheelW = sil === 'formula' ? 0.52 : 0.36;
  const wheelR = sil === 'formula' ? 0.44 : 0.4;
  const zTrack = sil === 'formula' ? 1.24 : 1.06;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 14);
  wheelGeo.rotateX(Math.PI * 0.5);

  const wheels = [];
  const frontPivots = [];

  for (const [wx, wz, isFront] of [
    [1.42, -zTrack, true],
    [1.42, zTrack, true],
    [-1.42, -zTrack, false],
    [-1.42, zTrack, false],
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelR, wz);
    const wMesh = new THREE.Mesh(wheelGeo, tireMat);
    pivot.add(wMesh);
    root.add(pivot);
    wheels.push(wMesh);
    if (isFront) frontPivots.push(pivot);
  }

  return {
    root,
    body,
    wheels,
    frontPivots,
    brakeMat,
    tailL,
    tailR,
    nitroFlames,
    headlights,
  };
}
