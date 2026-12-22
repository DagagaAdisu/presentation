import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface MaterialPalette {
  petrolDark: THREE.MeshStandardMaterial;
  petrolMid: THREE.MeshStandardMaterial;
  steelBrushed: THREE.MeshPhysicalMaterial;
  titaniumDark: THREE.MeshPhysicalMaterial;
  sitOrange: THREE.MeshPhysicalMaterial;
  sitOrangeEmissive: THREE.MeshStandardMaterial;
  mistPanel: THREE.MeshStandardMaterial;
  glassPanel: THREE.MeshPhysicalMaterial;
  buildingMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialPalette(
  tex: ProceduralTextures,
  isSoftwareGl: boolean
): MaterialPalette {
  const petrolDark = new THREE.MeshStandardMaterial({
    color: 0x0b2c33,
    roughness: 0.72,
    metalness: 0.25,
  });

  const petrolMid = new THREE.MeshStandardMaterial({
    color: 0x164a54,
    roughness: 0.45,
    metalness: 0.4,
  });

  const steelBrushed = new THREE.MeshPhysicalMaterial({
    color: 0xc9d7d9,
    metalness: 0.92,
    roughness: 0.22,
    bumpMap: tex.brushedBump,
    bumpScale: 0.012,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });

  const titaniumDark = new THREE.MeshPhysicalMaterial({
    color: 0x1b2428,
    metalness: 0.85,
    roughness: 0.32,
    bumpMap: tex.brushedBump,
    bumpScale: 0.008,
  });

  const sitOrange = new THREE.MeshPhysicalMaterial({
    color: 0xff5a1f,
    metalness: 0.25,
    roughness: 0.28,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
  });

  const sitOrangeEmissive = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff4c12,
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.15,
  });

  const mistPanel = new THREE.MeshStandardMaterial({
    color: 0xd9e5e4,
    roughness: 0.62,
    metalness: 0.08,
  });

  const glassPanel = new THREE.MeshPhysicalMaterial({
    color: 0xb7d4d6,
    metalness: 0.05,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.92,
    ior: 1.5,
    thickness: 0.35,
    depthWrite: false,
  });

  const buildingMat = new THREE.MeshStandardMaterial({
    map: tex.buildingFacade,
    roughness: 0.52,
    metalness: 0.22,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });

  return {
    petrolDark,
    petrolMid,
    steelBrushed,
    titaniumDark,
    sitOrange,
    sitOrangeEmissive,
    mistPanel,
    glassPanel,
    buildingMat,
    contactShadowMat,
    dispose: () => {
      petrolDark.dispose();
      petrolMid.dispose();
      steelBrushed.dispose();
      titaniumDark.dispose();
      sitOrange.dispose();
      sitOrangeEmissive.dispose();
      mistPanel.dispose();
      glassPanel.dispose();
      buildingMat.dispose();
      contactShadowMat.dispose();
    },
  };
}

/**
 * Helper to create a grounded circular contact shadow decal flush at y=0.02
 */
export function addContactShadow(parent: THREE.Group, radius: number, mat: THREE.MeshBasicMaterial) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  mesh.renderOrder = 1;
  parent.add(mesh);
}

/**
 * Helper to create the signature SIT 4-point concave diamond/astroid star extruded in 3D.
 */
export function createSitAstroidStar(size: number, depth: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  const r = size;
  shape.moveTo(0, r);
  shape.quadraticCurveTo(0, 0, r, 0);
  shape.quadraticCurveTo(0, 0, 0, -r);
  shape.quadraticCurveTo(0, 0, -r, 0);
  shape.quadraticCurveTo(0, 0, 0, r);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.22,
    bevelSize: size * 0.035,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Helper to create a rounded beveled plinth base flush with y = 0.
 */
function createRoundedPlinth(radius: number, height: number, mat: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const lower = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.04, radius * 1.08, height * 0.45, 32),
    mat.petrolDark
  );
  lower.position.y = height * 0.225;
  lower.receiveShadow = true;
  lower.castShadow = true;
  g.add(lower);

  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.02, 0.05, 10, 48),
    mat.steelBrushed
  );
  trim.rotation.x = Math.PI / 2;
  trim.position.y = height * 0.46;
  g.add(trim);

  const upper = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.99, height * 0.55, 32),
    mat.petrolMid
  );
  upper.position.y = height * 0.725;
  upper.receiveShadow = true;
  upper.castShadow = true;
  g.add(upper);

  addContactShadow(g, radius * 1.45, mat.contactShadowMat);
  return g;
}

/**
 * Helper to build a sleek composite 3D smartphone rig (chassis, screen, camera island, bezel).
 */
export function createPhoneMesh(
  width: number,
  height: number,
  screenTex: THREE.Texture,
  mat: MaterialPalette
): THREE.Group {
  const phone = new THREE.Group();
  const depth = width * 0.085;
  const r = width * 0.11;

  const bodyShape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  bodyShape.moveTo(-hw + r, -hh);
  bodyShape.lineTo(hw - r, -hh);
  bodyShape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  bodyShape.lineTo(hw, hh - r);
  bodyShape.quadraticCurveTo(hw, hh, hw - r, hh);
  bodyShape.lineTo(-hw + r, hh);
  bodyShape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  bodyShape.lineTo(-hw, -hh + r);
  bodyShape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const chassisGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.25,
    bevelSize: depth * 0.18,
    bevelSegments: 3,
  });
  chassisGeo.center();
  const chassis = new THREE.Mesh(chassisGeo, mat.titaniumDark);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  phone.add(chassis);

  // Anodized metal side rails accent
  const sideBtn = new THREE.Mesh(
    new THREE.BoxGeometry(depth * 0.28, height * 0.12, depth * 0.4),
    mat.sitOrange
  );
  sideBtn.position.set(hw + depth * 0.22, height * 0.18, 0);
  phone.add(sideBtn);

  // Live Screen Surface
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: 0.55,
    roughness: 0.14,
    metalness: 0.05,
  });
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.9, height * 0.94),
    screenMat
  );
  screenMesh.position.z = depth * 0.77;
  phone.add(screenMesh);

  // Rear Camera Island
  const camIsland = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.42, width * 0.42, depth * 0.35),
    mat.steelBrushed
  );
  camIsland.position.set(-width * 0.2, height * 0.27, -depth * 0.8);
  phone.add(camIsland);

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x05090b,
    roughness: 0.05,
    metalness: 0.8,
    clearcoat: 1,
  });
  for (let i = 0; i < 2; i++) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.075, width * 0.075, depth * 0.3, 18), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(-width * 0.2 + (i === 0 ? -width * 0.08 : width * 0.08), height * 0.27 + (i === 0 ? width * 0.08 : -width * 0.08), -depth * 0.92);
    phone.add(lens);
  }

  return phone;
}

/**
 * Station 0: Hero Smartphone Seismometer Rig (Title Slide)
 */
export function buildHeroStation(
  tex: ProceduralTextures,
  mat: MaterialPalette
): { group: THREE.Group; phonePivot: THREE.Group; outerRing: THREE.Mesh; innerRing: THREE.Mesh; waveLine: THREE.Line } {
  const group = new THREE.Group();
  const plinth = createRoundedPlinth(3.6, 0.7, mat);
  group.add(plinth);

  // Sculptural SIT 4-circle tangent backdrop rings
  const ringMat = mat.petrolMid;
  const ringR = 2.15;
  const offsets: [number, number][] = [
    [-ringR, ringR],
    [ringR, ringR],
    [-ringR, -ringR],
    [ringR, -ringR],
  ];
  const backdrop = new THREE.Group();
  backdrop.position.set(0, 3.6, -2.5);
  offsets.forEach(([ox, oy]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.045, 10, 64), ringMat);
    ring.position.set(ox, oy, 0);
    backdrop.add(ring);
  });
  const starBack = createSitAstroidStar(1.25, 0.28, mat.sitOrangeEmissive);
  backdrop.add(starBack);
  group.add(backdrop);

  // Gimbal Cradle Pedestal
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 1.35, 20), mat.steelBrushed);
  stem.position.y = 1.35;
  stem.castShadow = true;
  group.add(stem);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.075, 16, 64), mat.steelBrushed);
  outerRing.position.y = 3.45;
  outerRing.castShadow = true;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.045, 12, 56), mat.sitOrange);
  innerRing.position.y = 3.45;
  group.add(innerRing);

  // Pivot pins
  [-2.65, 2.65].forEach((px) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 14), mat.sitOrange);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(px, 3.45, 0);
    group.add(pin);
  });

  // Hero Smartphone
  const phonePivot = new THREE.Group();
  phonePivot.position.set(0, 3.45, 0);
  const phone = createPhoneMesh(1.85, 3.7, tex.phoneScreenTexture, mat);
  phone.rotation.y = -0.22;
  phonePivot.add(phone);
  group.add(phonePivot);

  // Orbiting Live Seismic Waveform Ribbon
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 3.4, 3.45, Math.sin(a) * 3.4));
  }
  const waveGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const waveLine = new THREE.Line(
    waveGeo,
    new THREE.LineBasicMaterial({ color: 0xff5a1f })
  );
  group.add(waveLine);

  return { group, phonePivot, outerRing, innerRing, waveLine };
}

/**
 * Station 1: Overview Atrium (4 Milestone Pylons on a Curved Arc)
 */
export function buildOverviewAtrium(mat: MaterialPalette): { group: THREE.Group; stars: THREE.Mesh[] } {
  const group = new THREE.Group();
  group.add(createRoundedPlinth(4.4, 0.5, mat));

  const stars: THREE.Mesh[] = [];
  const curvePts: THREE.Vector3[] = [];

  for (let i = 0; i < 4; i++) {
    const angle = -0.65 + i * 0.44;
    const x = Math.sin(angle) * 3.2;
    const z = Math.cos(angle) * 1.4 - 0.8;
    const h = 1.6 + i * 0.65;

    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, h, 8),
      i === 3 ? mat.steelBrushed : mat.petrolMid
    );
    col.position.set(x, 0.5 + h / 2, z);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.14, 16), mat.titaniumDark);
    cap.position.set(x, 0.5 + h + 0.07, z);
    group.add(cap);

    const star = createSitAstroidStar(0.45, 0.14, mat.sitOrangeEmissive);
    star.position.set(x, 0.5 + h + 0.72, z);
    group.add(star);
    stars.push(star);
    curvePts.push(new THREE.Vector3(x, 0.5 + h + 0.72, z));
  }

  const railCurve = new THREE.CatmullRomCurve3(curvePts);
  const railGeo = new THREE.TubeGeometry(railCurve, 48, 0.04, 8, false);
  group.add(new THREE.Mesh(railGeo, mat.steelBrushed));

  return { group, stars };
}

/**
 * Station 2 & 5: Monumental SIT Section Divider (4-circle tangent monolith + astroid)
 */
export function buildMonumentStation(mat: MaterialPalette, numberText: string): { group: THREE.Group; star: THREE.Mesh; ringGroup: THREE.Group } {
  const group = new THREE.Group();
  group.add(createRoundedPlinth(4.2, 0.6, mat));

  const ringGroup = new THREE.Group();
  ringGroup.position.set(0, 4.2, 0);
  const r = 1.9;
  const coords: [number, number][] = [
    [-r, r],
    [r, r],
    [-r, -r],
    [r, -r],
  ];
  coords.forEach(([x, y]) => {
    const torus = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 16, 56), mat.steelBrushed);
    torus.position.set(x, y, 0);
    torus.castShadow = true;
    ringGroup.add(torus);
  });

  // Precision crosshair beams
  const hBeam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.06, 0.06), mat.petrolMid);
  const vBeam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 8.8, 0.06), mat.petrolMid);
  ringGroup.add(hBeam, vBeam);

  // Monumental central SIT astroid core
  const star = createSitAstroidStar(1.38, 0.36, mat.sitOrangeEmissive);
  ringGroup.add(star);
  group.add(ringGroup);

  // Support buttresses
  [-2.1, 2.1].forEach((bx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.6, 12), mat.titaniumDark);
    leg.position.set(bx, 1.3, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  // Crisp numeral texture plaque below
  const nCanvas = document.createElement('canvas');
  nCanvas.width = 256;
  nCanvas.height = 128;
  const ctx = nCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = '#FF5A1F';
  ctx.font = '800 96px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numberText, 128, 68);
  const nTex = new THREE.CanvasTexture(nCanvas);
  nTex.colorSpace = THREE.SRGBColorSpace;
  const nPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.3),
    new THREE.MeshBasicMaterial({ map: nTex, transparent: true, side: THREE.DoubleSide })
  );
  nPlate.position.set(0, 1.3, 1.25);
  group.add(nPlate);

  return { group, star, ringGroup };
}

/**
 * Station 3: Comparison Pavilion (Left active sensor vs Right single-device boundary sphere)
 */
export function buildComparisonPavilion(tex: ProceduralTextures, mat: MaterialPalette): { group: THREE.Group; scopeSphere: THREE.Mesh; miniPhone: THREE.Group } {
  const group = new THREE.Group();
  const baseL = createRoundedPlinth(2.2, 0.65, mat);
  baseL.position.x = -2.4;
  group.add(baseL);

  const miniPhone = createPhoneMesh(1.35, 2.7, tex.phoneScreenTexture, mat);
  miniPhone.position.set(-2.4, 2.65, 0);
  miniPhone.rotation.y = 0.25;
  group.add(miniPhone);

  const baseR = createRoundedPlinth(2.2, 0.65, mat);
  baseR.position.x = 2.4;
  group.add(baseR);

  const scopeSphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.55, 1),
    new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      wireframe: true,
      roughness: 0.3,
    })
  );
  scopeSphere.position.set(2.4, 2.65, 0);
  group.add(scopeSphere);

  const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mat.steelBrushed);
  innerCore.position.set(2.4, 2.65, 0);
  group.add(innerCore);

  return { group, scopeSphere, miniPhone };
}

/**
 * Station 4: Key Idea Observatory (Expanding Intensity Rings around a Crystalline Core)
 */
export function buildKeyIdeaObservatory(mat: MaterialPalette): { group: THREE.Group; rings: THREE.Mesh[]; core: THREE.Mesh } {
  const group = new THREE.Group();
  group.add(createRoundedPlinth(4.0, 0.48, mat));

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), mat.sitOrangeEmissive);
  core.position.y = 2.6;
  core.castShadow = true;
  group.add(core);

  const glassHalo = new THREE.Mesh(new THREE.IcosahedronGeometry(1.65, 1), mat.glassPanel);
  glassHalo.position.y = 2.6;
  glassHalo.renderOrder = 3;
  group.add(glassHalo);

  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ringMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xff5a1f : 0xc9d7d9,
      emissive: i % 2 === 0 ? 0xff4c12 : 0x164a54,
      emissiveIntensity: i % 2 === 0 ? 0.55 : 0.15,
      metalness: 0.4,
      roughness: 0.25,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.4 + i * 0.9, 0.045, 10, 64),
      ringMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.72 + i * 0.05;
    group.add(ring);
    rings.push(ring);
  }

  return { group, rings, core };
}

/**
 * Station 6: Gravity Removal Physics Gimbal (3-Axis Proof Mass + Coiled Springs + Gravity vs Tremor Ribbon)
 */
export function buildPhysicsGimbal(mat: MaterialPalette): {
  group: THREE.Group;
  proofMass: THREE.Group;
  rawWave: THREE.Line;
  gravArrow: THREE.Group;
  isolatedWave: THREE.Line;
} {
  const group = new THREE.Group();
  group.add(createRoundedPlinth(3.8, 0.55, mat));

  // Frame arches
  const frame = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.11, 14, 60), mat.steelBrushed);
  frame.position.y = 3.2;
  frame.castShadow = true;
  group.add(frame);

  // Inner oscillating proof-mass core
  const proofMass = new THREE.Group();
  proofMass.position.set(0, 3.2, 0);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), mat.titaniumDark);
  sphere.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.07, 12, 32), mat.sitOrange);
  collar.rotation.x = Math.PI / 2;
  proofMass.add(sphere, collar);
  group.add(proofMass);

  // Gravity vector arrow pointing straight down (-Y)
  const gravArrow = new THREE.Group();
  gravArrow.position.set(0, 3.2, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 12), mat.mistPanel);
  shaft.position.y = -0.95;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 16), mat.mistPanel);
  head.rotation.x = Math.PI;
  head.position.y = -1.75;
  gravArrow.add(shaft, head);
  group.add(gravArrow);

  // Left & Right coiled spring tubes supporting the proof mass
  [-1, 1].forEach((side) => {
    const springPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36;
      const x = side * (0.75 + t * 1.65);
      const y = 3.2 + Math.sin(t * Math.PI * 8) * 0.16;
      const z = Math.cos(t * Math.PI * 8) * 0.16;
      springPts.push(new THREE.Vector3(x, y, z));
    }
    const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 48, 0.035, 8, false);
    group.add(new THREE.Mesh(springGeo, mat.steelBrushed));
  });

  // 3D Live Wave Ribbons (Raw vs Isolated seismic band)
  const makeLine = (color: number, zOff: number) => {
    const pts = Array.from({ length: 80 }, (_, i) => new THREE.Vector3((i / 79 - 0.5) * 6.5, 1.5, zOff));
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color })
    );
  };
  const rawWave = makeLine(0xd9e5e4, -0.6);
  const isolatedWave = makeLine(0xff5a1f, 0.8);
  group.add(rawWave, isolatedWave);

  return { group, proofMass, rawWave, gravArrow, isolatedWave };
}

/**
 * Station 7: Shake-Table Architectural City Block (Interactive MMI Tier Tester)
 */
export function buildShakeTableCity(mat: MaterialPalette): {
  group: THREE.Group;
  tableTop: THREE.Group;
  buildings: THREE.Group[];
} {
  const group = new THREE.Group();
  // Fixed lower seismic isolation bed
  const fixedBase = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.5, 7.6), mat.titaniumDark);
  fixedBase.position.y = 0.25;
  fixedBase.receiveShadow = true;
  group.add(fixedBase);
  addContactShadow(group, 5.5, mat.contactShadowMat);

  // Moving shake-table upper plate
  const tableTop = new THREE.Group();
  tableTop.position.y = 0.5;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 6.8), mat.petrolMid);
  slab.position.y = 0.175;
  slab.receiveShadow = true;
  slab.castShadow = true;
  tableTop.add(slab);

  // Subtle corner damper pads
  const damperCoords: [number, number][] = [
    [-2.8, -2.8],
    [2.8, -2.8],
    [-2.8, 2.8],
    [2.8, 2.8],
  ];
  damperCoords.forEach(([x, z]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.24, 16), mat.sitOrange);
    pad.position.set(x, -0.05, z);
    tableTop.add(pad);
  });

  // 7 composite multi-story architectural towers
  const specs: { x: number; z: number; w: number; d: number; h: number; spire?: boolean }[] = [
    { x: 0, z: 0, w: 1.5, d: 1.5, h: 5.4, spire: true },
    { x: -1.8, z: -1.1, w: 1.2, d: 1.2, h: 3.6 },
    { x: 1.9, z: -1.2, w: 1.15, d: 1.3, h: 4.3, spire: true },
    { x: -1.7, z: 1.5, w: 1.35, d: 1.1, h: 2.8 },
    { x: 1.8, z: 1.4, w: 1.25, d: 1.25, h: 3.2 },
    { x: 0.1, z: -2.2, w: 1.2, d: 0.95, h: 2.3 },
    { x: -0.2, z: 2.1, w: 1.3, d: 0.95, h: 2.1 },
  ];

  const buildings: THREE.Group[] = [];
  specs.forEach((s) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(s.x, 0.35, s.z);

    // Primary tower shaft pivoted at bottom-center
    const tower = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), mat.buildingMat);
    tower.position.y = s.h / 2;
    tower.castShadow = true;
    tower.receiveShadow = true;
    bGroup.add(tower);

    // Rooftop parapet trim
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(s.w + 0.08, 0.16, s.d + 0.08),
      mat.titaniumDark
    );
    parapet.position.y = s.h + 0.08;
    bGroup.add(parapet);

    // Secondary rooftop mechanical unit
    const hvac = new THREE.Mesh(
      new THREE.BoxGeometry(s.w * 0.48, 0.32, s.d * 0.48),
      mat.petrolDark
    );
    hvac.position.set(0, s.h + 0.32, 0);
    bGroup.add(hvac);

    // Accent antenna spire on taller towers
    if (s.spire) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 1.35, 8), mat.steelBrushed);
      mast.position.y = s.h + 1.1;
      bGroup.add(mast);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), mat.sitOrangeEmissive);
      beacon.position.y = s.h + 1.78;
      bGroup.add(beacon);
    }

    tableTop.add(bGroup);
    buildings.push(bGroup);
  });

  group.add(tableTop);
  return { group, tableTop, buildings };
}

/**
 * Station 8: 10-Stage Non-Blocking Data Pipeline with InstancedMesh traveling packets
 */
export function buildPipelineConduit(mat: MaterialPalette): {
  group: THREE.Group;
  packets: THREE.InstancedMesh;
  curve: THREE.CatmullRomCurve3;
} {
  const group = new THREE.Group();
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const x = (t - 0.5) * 11.2;
    const z = Math.sin(t * Math.PI * 1.4) * 2.2;
    const y = 1.45 + Math.cos(t * Math.PI * 2) * 0.45;
    nodes.push(new THREE.Vector3(x, y, z));

    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, y - 0.1, 12), mat.petrolMid);
    pylon.position.set(x, (y - 0.1) / 2, z);
    pylon.castShadow = true;
    group.add(pylon);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 10, 24), i % 3 === 0 ? mat.sitOrange : mat.steelBrushed);
    collar.position.set(x, y, z);
    collar.rotation.y = Math.PI / 2;
    group.add(collar);
  }

  const curve = new THREE.CatmullRomCurve3(nodes);
  const tubeGeo = new THREE.TubeGeometry(curve, 96, 0.075, 10, false);
  const tube = new THREE.Mesh(tubeGeo, mat.glassPanel);
  group.add(tube);

  // Ground rail shadow plinth
  const baseStrip = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.22, 5.8), mat.petrolDark);
  baseStrip.position.y = 0.11;
  baseStrip.receiveShadow = true;
  group.add(baseStrip);

  // InstancedMesh for 28 glowing data packets streaming along the pipeline
  const packetCount = 28;
  const packets = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.16, 0),
    mat.sitOrangeEmissive,
    packetCount
  );
  packets.frustumCulled = false;
  group.add(packets);

  return { group, packets, curve };
}

/**
 * Station 9: Triangulation Station Network & Subterranean Focus
 */
export function buildTriangulationRig(mat: MaterialPalette): {
  group: THREE.Group;
  waveRings: THREE.Mesh[];
  focusCore: THREE.Mesh;
  buildings: THREE.Group[];
} {
  const group = new THREE.Group();

  // Geological Crust Cutaway Plate
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.55, 48), mat.petrolDark);
  plate.position.y = 0.275;
  plate.receiveShadow = true;
  group.add(plate);
  addContactShadow(group, 6.8, mat.contactShadowMat);

  // Surface accent ring
  const crustRim = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.06, 10, 64), mat.steelBrushed);
  crustRim.rotation.x = Math.PI / 2;
  crustRim.position.y = 0.56;
  group.add(crustRim);

  // Epicenter Star directly above focus
  const epiStar = createSitAstroidStar(0.58, 0.18, mat.sitOrangeEmissive);
  epiStar.position.set(0, 0.9, 0);
  epiStar.rotation.x = Math.PI / 2;
  group.add(epiStar);

  // Glowing Subterranean Focus Sphere suspended below transparent slice indicator
  const focusCore = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), mat.sitOrangeEmissive);
  focusCore.position.set(0, 2.2, -3.6);
  group.add(focusCore);

  // 3 Composite Tripod Seismic Stations positioned asymmetrically around the epicenter
  const stationAngles = [0.2, 2.3, 4.4];
  stationAngles.forEach((ang, idx) => {
    const r = 3.2 + (idx % 2) * 0.85;
    const sx = Math.cos(ang) * r;
    const sz = Math.sin(ang) * r;
    const st = new THREE.Group();
    st.position.set(sx, 0.55, sz);

    // 3 tripod legs
    for (let l = 0; l < 3; l++) {
      const la = (l / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.35, 8), mat.steelBrushed);
      leg.position.set(Math.cos(la) * 0.25, 0.62, Math.sin(la) * 0.25);
      leg.rotation.z = Math.cos(la) * 0.34;
      leg.rotation.x = -Math.sin(la) * 0.34;
      st.add(leg);
    }
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 16), mat.titaniumDark);
    housing.position.y = 1.25;
    st.add(housing);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8), mat.sitOrange);
    antenna.position.y = 1.85;
    st.add(antenna);
    group.add(st);

    // Radius guide circle around each station meeting at the epicenter
    const guide = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.028, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xff7a47, transparent: true, opacity: 0.42 })
    );
    guide.rotation.x = Math.PI / 2;
    guide.position.set(sx, 0.6, sz);
    group.add(guide);
  });

  // Expanding P-Wave and S-Wave concentric rings
  const waveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.055, 10, 64),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff5a1f : 0xf4f7f7,
        transparent: true,
        opacity: 0.85,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.64;
    group.add(ring);
    waveRings.push(ring);
  }

  // Mini nearby buildings to vibrate during quake simulation
  const buildings: THREE.Group[] = [];
  const bCoords: [number, number, number][] = [
    [-1.4, -0.9, 1.8],
    [1.3, -1.0, 2.5],
    [0.8, 1.5, 1.5],
  ];
  bCoords.forEach(([x, z, h]) => {
    const bg = new THREE.Group();
    bg.position.set(x, 0.55, z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.75, h, 0.75), mat.buildingMat);
    m.position.y = h / 2;
    m.castShadow = true;
    bg.add(m);
    group.add(bg);
    buildings.push(bg);
  });

  return { group, waveRings, focusCore, buildings };
}

/**
 * Station 10: Quad-Phone Showcase & Crowdsourced Mesh Horizon (Summary Slide)
 */
export function buildMeshHorizon(tex: ProceduralTextures, mat: MaterialPalette): {
  group: THREE.Group;
  nodesMesh: THREE.InstancedMesh;
  globe: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.add(createRoundedPlinth(4.4, 0.48, mat));

  // Stylized dark-teal curved planet arc behind the phones
  const globe = new THREE.Mesh(new THREE.SphereGeometry(2.8, 36, 24), mat.petrolMid);
  globe.position.set(0, 2.9, -1.4);
  globe.castShadow = true;
  group.add(globe);

  // Subtle latitude/longitude wire shell
  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(2.86, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0x8bb8c0, wireframe: true, transparent: true, opacity: 0.2 })
  );
  wire.position.copy(globe.position);
  group.add(wire);

  // 4 floating screen mini-phones representing Live, Simulate, History, Settings
  for (let i = 0; i < 4; i++) {
    const a = -0.82 + i * 0.55;
    const p = createPhoneMesh(0.85, 1.7, tex.phoneScreenTexture, mat);
    p.position.set(Math.sin(a) * 3.1, 2.0 + (i % 2) * 0.45, Math.cos(a) * 1.8);
    p.rotation.y = a * 0.7;
    group.add(p);
  }

  // InstancedMesh crowdsourced nodes scattered across the globe surface
  const count = 42;
  const nodesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 8, 8),
    mat.sitOrangeEmissive,
    count
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 2.86;
    dummy.position.set(
      globe.position.x + r * Math.sin(phi) * Math.cos(theta),
      globe.position.y + r * Math.cos(phi),
      globe.position.z + r * Math.sin(phi) * Math.sin(theta)
    );
    dummy.scale.setScalar(0.8 + (i % 3) * 0.25);
    dummy.updateMatrix();
    nodesMesh.setMatrixAt(i, dummy.matrix);
  }
  nodesMesh.instanceMatrix.needsUpdate = true;
  nodesMesh.computeBoundingSphere();
  group.add(nodesMesh);

  return { group, nodesMesh, globe };
}
