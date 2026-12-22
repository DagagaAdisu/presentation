import * as THREE from 'three';
import { SitAdminTextures } from './sitAdminTextures';
import { synthesizeSeismicSample } from '../utils/seismic';

export interface AdminTelemetry {
  groundAccelG: number;
  roofDriftCm: number;
  driftPercent: number;
  statusLabel: string;
  severity: 'safe' | 'moderate' | 'high' | 'critical';
}

export interface SitAdminRig {
  group: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    quakeActive: boolean,
    quakeElapsedSec: number,
    quakeDurationSec: number,
    quakePgaG: number,
    quakeFreqHz: number,
    xray: boolean,
    campusMood: 'night' | 'sunset'
  ) => AdminTelemetry;
  dispose: () => void;
}

const STORY_COUNT = 5;
const STORY_HEIGHT = 2.6; // ~3.8m real-world equivalent scaled for 3D scene
const TOTAL_HEIGHT = STORY_COUNT * STORY_HEIGHT; // 13.0 units (~19m real height)
const BUILDING_WIDTH = 34;
const BUILDING_DEPTH = 10.5;
const CURVE_SAG = 2.6; // Graceful inward arc matching both SIT photos!

/**
 * Computes the front curve Z offset along x in [-width/2, width/2].
 * Gives the iconic concave sweeping arc of the SIT Administration Building.
 */
function frontArcZ(x: number, halfW: number): number {
  const u = x / halfW; // -1..1
  return BUILDING_DEPTH / 2 - CURVE_SAG * (1 - u * u);
}

/**
 * Builds the entire Shaggar Institute of Technology Administration Building & Campus World:
 *  - Monolithic standard reinforced-concrete frame (no hollow blockets!)
 *  - Terracotta-red shear-wall end wings + cantilevered left wing on red cylindrical RC columns
 *  - Curved 5-story glowing cyan-teal curtain wall (front, Photo 2)
 *  - Sculptural wavy dark louver brise-soleil glass screen (rear, Photo 1)
 *  - Internal RC structural skeleton revealed in X-Ray mode with live bending stress color
 *  - Rooftop illuminated SIT starburst sign
 *  - Campus foreground: cobblestone driveway, green lawn, wrought-iron fence with glowing uplight piers,
 *    stacked-stone SIT gatehouse, streetlights, young campus trees, and seismic dust/wave rings!
 */
export function buildSitAdminWorld(tex: SitAdminTextures): SitAdminRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // Shared Architectural Materials
  const terracottaMat = new THREE.MeshStandardMaterial({
    map: tex.terracottaConcrete,
    roughness: 0.72,
    metalness: 0.08,
    transparent: true,
    opacity: 1.0,
  });
  const concreteGreyMat = new THREE.MeshStandardMaterial({
    color: 0xb9b4ac,
    roughness: 0.85,
    metalness: 0.05,
  });
  const rcRedColMat = new THREE.MeshStandardMaterial({
    color: 0xa63e28,
    roughness: 0.65,
    metalness: 0.12,
  });
  const curtainFrontMat = new THREE.MeshPhysicalMaterial({
    map: tex.curtainGlassFront,
    emissive: 0xffffff,
    emissiveMap: tex.curtainGlassFrontEmissive,
    emissiveIntensity: 1.05,
    roughness: 0.14,
    metalness: 0.42,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 1.0,
  });
  const rearLouverMat = new THREE.MeshPhysicalMaterial({
    map: tex.louverRearFacade,
    roughness: 0.28,
    metalness: 0.55,
    clearcoat: 0.6,
    transparent: true,
    opacity: 1.0,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x161b20,
    roughness: 0.38,
    metalness: 0.82,
  });
  const signEmissiveMat = new THREE.MeshBasicMaterial({
    map: tex.rooftopSign,
    transparent: true,
    side: THREE.DoubleSide,
  });

  // Dedicated RC Structural Frame Materials (colored dynamically by drift stress in X-ray mode!)
  const rcFrameMats: THREE.MeshStandardMaterial[] = [];
  for (let s = 0; s < STORY_COUNT; s++) {
    const m = new THREE.MeshStandardMaterial({
      color: 0xc8c3ba,
      emissive: 0x000000,
      emissiveIntensity: 0.0,
      roughness: 0.78,
      metalness: 0.1,
    });
    rcFrameMats.push(m);
    disposables.push(m);
  }
  disposables.push(
    terracottaMat,
    concreteGreyMat,
    rcRedColMat,
    curtainFrontMat,
    rearLouverMat,
    darkMetalMat,
    signEmissiveMat
  );

  // --- 1. CAMPUS GROUND, LAWN & COBBLESTONE FORECOURT ---
  const lawnMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 56),
    new THREE.MeshStandardMaterial({ map: tex.lawn, roughness: 0.95, metalness: 0.0 })
  );
  lawnMesh.rotation.x = -Math.PI / 2;
  lawnMesh.position.set(0, 0.03, 2);
  lawnMesh.receiveShadow = true;
  group.add(lawnMesh);

  // Raised concrete building podium terrace
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(BUILDING_WIDTH + 7, 0.36, BUILDING_DEPTH + 9),
    new THREE.MeshStandardMaterial({ color: 0x5d6266, roughness: 0.88 })
  );
  podium.position.set(0, 0.18, 0);
  podium.receiveShadow = true;
  group.add(podium);

  // Cobblestone driveway across foreground (Photo 2)
  const driveway = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 13),
    new THREE.MeshStandardMaterial({ map: tex.cobblestone, roughness: 0.68, metalness: 0.18 })
  );
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(0, 0.05, 19.5);
  driveway.receiveShadow = true;
  group.add(driveway);

  // Concrete curb separating lawn and cobblestone
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(76, 0.22, 0.36),
    concreteGreyMat
  );
  curb.position.set(0, 0.11, 13.0);
  curb.receiveShadow = true;
  group.add(curb);

  // --- 2. MULTI-STORY REINFORCED CONCRETE SIT ADMINISTRATION BUILDING ---
  // Each story is its own THREE.Group so we can apply realistic cantilever/frame modal bending!
  const buildingRoot = new THREE.Group();
  buildingRoot.position.set(0, 0.36, 0);
  group.add(buildingRoot);

  const storyGroups: THREE.Group[] = [];
  const halfW = BUILDING_WIDTH / 2;

  for (let s = 0; s < STORY_COUNT; s++) {
    const sg = new THREE.Group();
    // Each story sits cleanly atop the one below
    sg.position.y = s * STORY_HEIGHT;
    buildingRoot.add(sg);
    storyGroups.push(sg);

    const isGround = s === 0;
    const isRoof = s === STORY_COUNT - 1;
    const frameMat = rcFrameMats[s];

    // Floor Slab Diaphragm (curved front edge following Photo 2!)
    const slabShape = new THREE.Shape();
    const segs = 20;
    slabShape.moveTo(-halfW, -BUILDING_DEPTH / 2);
    slabShape.lineTo(halfW, -BUILDING_DEPTH / 2);
    for (let i = segs; i >= 0; i--) {
      const u = (i / segs) * 2 - 1;
      const x = u * halfW;
      const z = frontArcZ(x, halfW);
      slabShape.lineTo(x, z);
    }
    slabShape.closePath();

    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.32,
      bevelEnabled: false,
    });
    slabGeo.rotateX(Math.PI / 2); // Shape XY -> XZ horizontal slab
    const slabMesh = new THREE.Mesh(slabGeo, frameMat);
    slabMesh.position.y = 0.32;
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;
    sg.add(slabMesh);

    // Interior Monolithic Reinforced-Concrete Columns & Beams (no hollow blockets!)
    const colPositionsX = [-14.2, -9.8, -5.2, 0, 5.2, 9.8, 14.2];
    colPositionsX.forEach((cx, ci) => {
      // Front arcade column (tall red cylindrical RC pilotis on ground floor left wing!)
      const fz = frontArcZ(cx, halfW) - 0.85;
      const rCol = isGround && ci <= 1 ? 0.42 : 0.28;
      const frontCol = new THREE.Mesh(
        new THREE.CylinderGeometry(rCol, rCol, STORY_HEIGHT, 16),
        isGround && ci <= 2 ? rcRedColMat : frameMat
      );
      frontCol.position.set(cx, STORY_HEIGHT / 2, fz);
      frontCol.castShadow = true;
      frontCol.receiveShadow = true;
      sg.add(frontCol);

      // Rear interior column
      const rearCol = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, STORY_HEIGHT, 0.46),
        frameMat
      );
      rearCol.position.set(cx, STORY_HEIGHT / 2, -BUILDING_DEPTH / 2 + 1.1);
      rearCol.castShadow = true;
      sg.add(rearCol);
    });

    // Horizontal continuous RC tie beams
    const rearBeam = new THREE.Mesh(
      new THREE.BoxGeometry(BUILDING_WIDTH - 1.2, 0.38, 0.42),
      frameMat
    );
    rearBeam.position.set(0, STORY_HEIGHT - 0.19, -BUILDING_DEPTH / 2 + 1.1);
    sg.add(rearBeam);

    // --- MONOLITHIC TERRACOTTA SHEAR WALL END WINGS (Photo 1 & 2) ---
    // Dramatic soaring wing height slight upward tilt toward the left edge (matching Photo 2!)
    const wingExtraLeft = isRoof ? 1.55 : 0;
    const wingExtraRight = isRoof ? 0.45 : 0;

    // Left cantilever wing stays open underneath on ground floor (iconic pilotis from Photo 1 & 2!)
    if (!isGround) {
      const leftWing = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, STORY_HEIGHT + wingExtraLeft, BUILDING_DEPTH + 0.3),
        terracottaMat
      );
      leftWing.position.set(-halfW + 1.8, (STORY_HEIGHT + wingExtraLeft) / 2, 0);
      leftWing.castShadow = true;
      leftWing.receiveShadow = true;
      sg.add(leftWing);
    } else {
      // Ground floor recessed terracotta core shear wall set back behind the red pilotis columns
      const recessedLobby = new THREE.Mesh(
        new THREE.BoxGeometry(22.0, STORY_HEIGHT, 1.0),
        terracottaMat
      );
      recessedLobby.position.set(2.8, STORY_HEIGHT / 2, 2.2);
      recessedLobby.castShadow = true;
      sg.add(recessedLobby);

      // Vertical terracotta slot-window fins (signature lower-level texture in Photo 1 & 2!)
      for (let k = -5; k <= 6; k++) {
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, STORY_HEIGHT - 0.2, 0.8),
          terracottaMat
        );
        fin.position.set(k * 1.9 + 1.2, STORY_HEIGHT / 2, frontArcZ(k * 1.9 + 1.2, halfW) - 0.4);
        fin.castShadow = true;
        sg.add(fin);
      }

      // Warm illuminated glass entrance atrium behind pilotis
      const lobbyGlass = new THREE.Mesh(
        new THREE.BoxGeometry(28.5, STORY_HEIGHT - 0.2, 5.2),
        new THREE.MeshStandardMaterial({
          color: 0xdff5f5,
          emissive: 0xffe4b8,
          emissiveIntensity: 0.42,
          roughness: 0.2,
          metalness: 0.3,
        })
      );
      lobbyGlass.position.set(1.5, STORY_HEIGHT / 2, -0.4);
      sg.add(lobbyGlass);
    }

    // Right shear wall wing
    const rightWing = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, STORY_HEIGHT + wingExtraRight, BUILDING_DEPTH + 0.3),
      terracottaMat
    );
    rightWing.position.set(halfW - 1.8, (STORY_HEIGHT + wingExtraRight) / 2, 0);
    rightWing.castShadow = true;
    rightWing.receiveShadow = true;
    sg.add(rightWing);

    // Core central elevator/stair RC shear shaft
    const shearCore = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, STORY_HEIGHT, 3.8),
      frameMat
    );
    shearCore.position.set(-2.0, STORY_HEIGHT / 2, -1.6);
    sg.add(shearCore);

    // --- CURVED FRONT GLASS CURTAIN WALL PANEL (Floors 2–5, Photo 2) ---
    if (!isGround) {
      const spanW = BUILDING_WIDTH - 7.2;
      const paneSegs = 20;
      const paneGeo = new THREE.PlaneGeometry(spanW, STORY_HEIGHT, paneSegs, 1);
      const posAttr = paneGeo.attributes.position as THREE.BufferAttribute;
      const uvAttr = paneGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const vz = frontArcZ(vx, halfW);
        posAttr.setXYZ(i, vx, vy + STORY_HEIGHT / 2, vz);
        // Slice UV cleanly by story height
        const u = (vx + spanW / 2) / spanW;
        const vLocal = (vy + STORY_HEIGHT / 2) / STORY_HEIGHT;
        const v = (s + vLocal) / STORY_COUNT;
        uvAttr.setXY(i, u, v);
      }
      paneGeo.computeVertexNormals();
      const frontGlass = new THREE.Mesh(paneGeo, curtainFrontMat);
      frontGlass.castShadow = false;
      sg.add(frontGlass);

      // --- REAR WAVY LOUVER SCREEN FACADE (Photo 1!) ---
      const rearGeo = new THREE.PlaneGeometry(spanW, STORY_HEIGHT, 12, 1);
      const rUv = rearGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < rUv.count; i++) {
        const u = rUv.getX(i);
        const vLocal = rUv.getY(i);
        rUv.setXY(i, 1 - u, (s + vLocal) / STORY_COUNT);
      }
      rearGeo.rotateY(Math.PI);
      const rearGlass = new THREE.Mesh(rearGeo, rearLouverMat);
      rearGlass.position.set(0, STORY_HEIGHT / 2, -BUILDING_DEPTH / 2 - 0.08);
      sg.add(rearGlass);
    }

    // --- Iconic Sweeping Roof Crown Parapet, Rooftop Penthouse & Illuminated SIT Sign ---
    if (isRoof) {
      // Curved overhanging red fascia slab along the entire front skyline (sweeps up on the left!)
      const crownGeo = new THREE.BoxGeometry(BUILDING_WIDTH + 0.6, 1.05, BUILDING_DEPTH + 0.8);
      const cPos = crownGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < cPos.count; i++) {
        const vx = cPos.getX(i);
        const vy = cPos.getY(i);
        const vz = cPos.getZ(i);
        const u = vx / halfW; // -1..1
        // Gentle sweeping upward arch toward the left cantilever (exact silhouette of Photo 2!)
        const liftY = 0.85 * Math.pow(Math.max(0, -u), 1.4) + 0.3 * (u * u);
        const arcZ = vz > 0 ? frontArcZ(vx, halfW) + 0.25 : vz;
        cPos.setXYZ(i, vx, vy + liftY, arcZ);
      }
      crownGeo.computeVertexNormals();
      const crown = new THREE.Mesh(crownGeo, terracottaMat);
      crown.position.y = STORY_HEIGHT + 0.5;
      crown.castShadow = true;
      sg.add(crown);

      // Rooftop mechanical stairwell penthouse box
      const pent = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.7, 3.6), concreteGreyMat);
      pent.position.set(-4.2, STORY_HEIGHT + 1.85, -1.6);
      pent.castShadow = true;
      sg.add(pent);

      // Glowing Rooftop SIT Steel Truss + Double-Sided Sign (Photo 1 & 2!)
      const signMount = new THREE.Group();
      signMount.position.set(0.2, STORY_HEIGHT + 2.45, 2.35);
      const trussL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), darkMetalMat);
      trussL.position.set(-2.6, -0.8, -0.2);
      const trussR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), darkMetalMat);
      trussR.position.set(2.6, -0.8, -0.2);
      const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.55), signEmissiveMat);
      signMount.add(trussL, trussR, signPlane);
      sg.add(signMount);
    }
  }

  // --- 3. FOREGROUND CAMPUS: PERIMETER FENCE, UPLIGHT PIERS, SIT GATEHOUSE & LIGHTS (Photo 2!) ---
  const fenceZ = 12.6;
  const gateGroup = new THREE.Group();
  gateGroup.position.set(17.5, 0, fenceZ - 0.8);
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.gateStone, roughness: 0.9, metalness: 0.06 });
  // Stacked-stone SIT security gatehouse & crenelated arch
  const gateLeft = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.2, 2.4), stoneMat);
  gateLeft.position.set(-3.2, 2.6, 0);
  gateLeft.castShadow = true;
  const gateRight = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.2, 2.4), stoneMat);
  gateRight.position.set(3.2, 2.6, 0);
  gateRight.castShadow = true;
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.3, 2.6), stoneMat);
  gateLintel.position.set(0, 4.6, 0);
  gateLintel.castShadow = true;
  const gateFace = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.2),
    new THREE.MeshStandardMaterial({
      map: tex.gateSign,
      emissive: 0xffe0aa,
      emissiveMap: tex.gateSign,
      emissiveIntensity: 0.45,
    })
  );
  gateFace.position.set(-5.8, 2.1, 1.05);
  const signWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.2, 0.8), darkMetalMat);
  signWall.position.set(-5.8, 1.6, 0.6);
  signWall.castShadow = true;
  gateGroup.add(gateLeft, gateRight, gateLintel, signWall, gateFace);
  group.add(gateGroup);

  // Fence Piers + Glowing Floral SIT Logo Panel + Wrought-Iron Railings
  const pierXs = [-21, -14, -7, 0, 7];
  const warmGlowLights: THREE.Mesh[] = [];
  pierXs.forEach((px, i) => {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 3.2, 0.9),
      i === 1 ? rcRedColMat : darkMetalMat
    );
    pier.position.set(px, 1.6, fenceZ);
    pier.castShadow = true;
    group.add(pier);

    // Subtle warm uplight sconces on piers (matching Photo 2!)
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.25, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xffd088 })
    );
    bulb.position.set(px, 1.9, fenceZ + 0.48);
    group.add(bulb);
    warmGlowLights.push(bulb);

    // Iconic illuminated blue SIT starburst cutout panel beside pier 0
    if (i === 0) {
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 3.1, 0.22),
        new THREE.MeshStandardMaterial({
          map: tex.fenceLogoPanel,
          emissive: 0x70b8ff,
          emissiveMap: tex.fenceLogoPanel,
          emissiveIntensity: 0.72,
          roughness: 0.25,
        })
      );
      panel.position.set(px + 1.8, 1.55, fenceZ);
      group.add(panel);
    }

    // Iron fence bars between piers
    if (i < pierXs.length - 1) {
      const startX = px + 0.6;
      const endX = pierXs[i + 1] - 0.6;
      const segW = endX - startX;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.08, 0.08), darkMetalMat);
      topBar.position.set((startX + endX) / 2, 2.5, fenceZ);
      const lowWall = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.7, 0.4), concreteGreyMat);
      lowWall.position.set((startX + endX) / 2, 0.35, fenceZ);
      group.add(topBar, lowWall);
      for (let rx = startX + 0.35; rx < endX; rx += 0.45) {
        const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.85, 6), darkMetalMat);
        picket.position.set(rx, 1.6, fenceZ);
        group.add(picket);
      }
    }
  });

  // Campus Streetlamps + Subtle Light Halos
  const lampGroups: THREE.Group[] = [];
  const lampCoords: [number, number][] = [
    [-23, 8],
    [-16, 10],
    [-6, 9],
    [4, 9],
    [13, 10],
    [-20, -9],
    [0, -11],
    [18, -9],
  ];
  lampCoords.forEach(([lx, lz]) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 5.2, 8), darkMetalMat);
    pole.position.y = 2.6;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.08), darkMetalMat);
    arm.position.set(0.35, 5.15, 0);
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.12, 0.25),
      new THREE.MeshBasicMaterial({ color: 0xeef8ff })
    );
    head.position.set(0.68, 5.08, 0);
    lg.add(pole, arm, head);
    group.add(lg);
    lampGroups.push(lg);
  });

  // Young landscaped campus trees (composite trunk + multi-tuft foliage swaying in earthquakes!)
  const treeGroups: THREE.Group[] = [];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x355f2a, roughness: 0.85 });
  const treeCoords: [number, number, number][] = [
    [-19, 10.6, 1.0],
    [-11, 10.2, 0.85],
    [-2.5, 10.6, 0.92],
    [9, 10.4, 1.05],
    [-22, -7.5, 1.2],
    [-14, -9.5, 1.0],
    [12, -9.0, 1.1],
    [21, -7.0, 1.25],
  ];
  treeCoords.forEach(([tx, tz, sc]) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 2.2, 8), trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), leafMat);
    c1.position.set(0, 2.65, 0);
    c1.scale.set(1.0, 1.35, 1.0);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 1), leafMat);
    c2.position.set(0.35, 2.25, 0.25);
    const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 1), leafMat);
    c3.position.set(-0.32, 2.35, -0.2);
    tg.add(trunk, c1, c2, c3);
    group.add(tg);
    treeGroups.push(tg);
  });

  // Campus Ground PointLight (subtle cool glow on night front plaza)
  const plazaLight = new THREE.PointLight(0x88e6f0, 38, 46, 1.5);
  plazaLight.position.set(0, 10, 12);
  group.add(plazaLight);

  // Expanding Seismic Surface Wave Rings across the campus plaza during earthquakes!
  const waveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.0, 0.14, 10, 72),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff5a1f : 0xf4f7f7,
        transparent: true,
        opacity: 0,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;
    group.add(ring);
    waveRings.push(ring);
  }

  // Subtle ambient concrete stress dust particles (appear only during heavy shaking!)
  const dustCount = 48;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = ((i * 7.3) % 32) - 16;
    dustPos[i * 3 + 1] = 0.4 + (i % 5) * 0.6;
    dustPos[i * 3 + 2] = ((i * 3.9) % 12) - 6;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xe6dcd0,
    size: 0.42,
    transparent: true,
    opacity: 0,
  });
  const dustCloud = new THREE.Points(dustGeo, dustMat);
  group.add(dustCloud);

  // --- 4. REINFORCED-CONCRETE MODAL OSCILLATOR STATE (Standard RC Frame, zeta = 5%, T1 = 0.55s) ---
  let driftX = 0;
  let velX = 0;
  let driftZ = 0;
  let velZ = 0;
  let xrayMix = 0;
  const tmpColor = new THREE.Color();

  const update = (
    dt: number,
    elapsed: number,
    quakeActive: boolean,
    quakeElapsedSec: number,
    quakeDurationSec: number,
    quakePgaG: number,
    quakeFreqHz: number,
    xray: boolean,
    campusMood: 'night' | 'sunset'
  ): AdminTelemetry => {
    // 1. Sample seismic excitation
    let gx = 0;
    let gz = 0;
    if (quakeActive) {
      gx = synthesizeSeismicSample(quakeElapsedSec, quakeDurationSec, quakePgaG, quakeFreqHz, 0.9);
      gz = synthesizeSeismicSample(quakeElapsedSec, quakeDurationSec, quakePgaG * 0.55, quakeFreqHz * 0.88, 3.1);
    }

    // 2. Damped SDOF oscillator for standard monolithic RC frame (natural freq ~1.8 Hz, damping zeta = 0.05)
    const omega = 2 * Math.PI * 1.82;
    const zeta = 0.055;
    const safeDt = Math.min(0.03, dt);
    const subSteps = 3;
    const h = safeDt / subSteps;
    for (let i = 0; i < subSteps; i++) {
      const accX = -gx * 9.81 * 0.52 - 2 * zeta * omega * velX - omega * omega * driftX;
      velX += accX * h;
      driftX += velX * h;

      const accZ = -gz * 9.81 * 0.42 - 2 * zeta * omega * velZ - omega * omega * driftZ;
      velZ += accZ * h;
      driftZ += velZ * h;
    }

    // Clamp visual displacement to physically sensible scale
    const maxVisDrift = 1.65;
    const visRoofX = THREE.MathUtils.clamp(driftX * 0.65, -maxVisDrift, maxVisDrift);
    const visRoofZ = THREE.MathUtils.clamp(driftZ * 0.45, -maxVisDrift * 0.7, maxVisDrift * 0.7);

    // Subtle real-time ambient drift vs. active quake ground acceleration
    const groundAccelG = Math.abs(gx);
    // Estimate real-world equivalent roof drift (cm) assuming 19 m standard concrete building height
    const roofDriftCm = Math.hypot(driftX, driftZ) * 14.5;
    const driftPercent = (roofDriftCm / 1900) * 100; // H = 1900 cm

    let statusLabel = 'Elastic · Intact';
    let severity: AdminTelemetry['severity'] = 'safe';
    if (driftPercent >= 1.5) {
      statusLabel = 'Severe Drift · Check RC Joints';
      severity = 'critical';
    } else if (driftPercent >= 0.85) {
      statusLabel = 'Ductile Yielding · Concrete Flex';
      severity = 'high';
    } else if (driftPercent >= 0.25) {
      statusLabel = 'Light Sway · Within Code';
      severity = 'moderate';
    }

    // 3. Apply Realistic Multi-Story Cantilever / Moment-Frame Mode Shape!
    // Bottom foundation translates subtly with ground wave; upper floors whip further!
    const baseSlideX = gx * 0.35;
    const baseSlideZ = gz * 0.2;
    buildingRoot.position.x = baseSlideX;
    buildingRoot.position.z = baseSlideZ;

    storyGroups.forEach((sg, idx) => {
      const hNorm = (idx + 0.65) / STORY_COUNT;
      const modeShape = Math.sin((Math.PI / 2) * Math.pow(hNorm, 0.92));
      sg.position.x = visRoofX * modeShape;
      sg.position.z = visRoofZ * modeShape;
      sg.rotation.z = -visRoofX * 0.018 * hNorm;
      sg.rotation.x = visRoofZ * 0.014 * hNorm;

      // Stress heat-map on concrete skeleton (highest bending moment near base columns!)
      const baseMoment = (1 - idx / STORY_COUNT) * Math.min(1, driftPercent / 1.4);
      const fm = rcFrameMats[idx];
      if (xrayMix > 0.05) {
        if (baseMoment > 0.62) tmpColor.setHex(0xff3d1a);
        else if (baseMoment > 0.28) tmpColor.setHex(0xffa03b);
        else tmpColor.setHex(0x6bd4db);
        fm.emissive.lerp(tmpColor, 0.25);
        fm.emissiveIntensity = THREE.MathUtils.lerp(fm.emissiveIntensity, 0.25 + baseMoment * 0.85, 0.2);
      } else {
        fm.emissiveIntensity = THREE.MathUtils.lerp(fm.emissiveIntensity, 0.0, 0.2);
      }
    });

    // 4. Smooth X-Ray Cladding Transparency Fade (reveals pure RC concrete frame!)
    xrayMix = THREE.MathUtils.damp(xrayMix, xray ? 1 : 0, 5.5, dt);
    terracottaMat.opacity = 1 - xrayMix * 0.84;
    terracottaMat.depthWrite = xrayMix < 0.25;
    curtainFrontMat.opacity = 1 - xrayMix * 0.88;
    curtainFrontMat.depthWrite = xrayMix < 0.25;
    rearLouverMat.opacity = 1 - xrayMix * 0.85;
    rearLouverMat.depthWrite = xrayMix < 0.25;

    // 5. Campus Environment Mood (Night Photo 2 vs Sunset Photo 1!)
    const targetEm = campusMood === 'night' ? 1.15 : 0.25;
    curtainFrontMat.emissiveIntensity = THREE.MathUtils.damp(
      curtainFrontMat.emissiveIntensity,
      targetEm,
      4.0,
      dt
    );
    plazaLight.intensity = THREE.MathUtils.damp(
      plazaLight.intensity,
      campusMood === 'night' ? 42 : 8,
      4.0,
      dt
    );

    // 6. Sway campus trees & streetlamps with seismic wave
    const swayAmt = quakeActive ? Math.min(0.28, groundAccelG * 0.35 + Math.abs(driftX) * 0.08) : 0.012;
    treeGroups.forEach((tg, i) => {
      tg.rotation.z = Math.sin(elapsed * (quakeActive ? 11.5 : 1.3) + i) * swayAmt;
      tg.rotation.x = Math.cos(elapsed * (quakeActive ? 9.8 : 1.1) + i) * swayAmt * 0.7;
    });
    lampGroups.forEach((lg, i) => {
      lg.rotation.z = Math.sin(elapsed * (quakeActive ? 14.0 : 0.8) + i * 0.7) * swayAmt * 0.45;
    });

    // 7. Expanding seismic wave rings & stress dust puffs
    waveRings.forEach((ring, i) => {
      const mat = ring.material as THREE.MeshBasicMaterial;
      if (quakeActive) {
        const p = (elapsed * (0.45 + quakePgaG * 0.4) + i * 0.33) % 1;
        ring.scale.setScalar(1.0 + p * 7.8);
        mat.opacity = (1 - p) * 0.72;
      } else {
        mat.opacity = THREE.MathUtils.damp(mat.opacity, 0, 5.0, dt);
      }
    });

    const targetDustOpacity = quakeActive && quakePgaG > 0.25 ? Math.min(0.55, (groundAccelG - 0.1) * 0.8) : 0;
    dustMat.opacity = THREE.MathUtils.damp(dustMat.opacity, Math.max(0, targetDustOpacity), 3.0, dt);
    if (dustMat.opacity > 0.02) {
      dustCloud.position.x = baseSlideX * 1.4;
      dustCloud.position.y = Math.sin(elapsed * 2.5) * 0.2;
    }

    return {
      groundAccelG,
      roofDriftCm,
      driftPercent,
      statusLabel,
      severity,
    };
  };

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
