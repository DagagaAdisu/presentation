import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  SLIDES,
  WORLD_OVERVIEW_CAMERA,
  ADMIN_CAMERA_ANGLES,
  AdminCameraAngle,
  SceneMood,
} from '../data/slides';
import { createProceduralTextures, updatePhoneScreen } from './textures';
import { createSitAdminTextures } from './sitAdminTextures';
import { buildSitAdminWorld, AdminTelemetry, SitAdminRig } from './sitAdminBuilding';
import {
  createMaterialPalette,
  buildHeroStation,
  buildOverviewAtrium,
  buildMonumentStation,
  buildComparisonPavilion,
  buildKeyIdeaObservatory,
  buildPhysicsGimbal,
  buildShakeTableCity,
  buildPipelineConduit,
  buildTriangulationRig,
  buildMeshHorizon,
} from './models';
import { computeMmiFromPgaG, synthesizeSeismicSample } from '../utils/seismic';

export type GravityFilterView = 'raw' | 'gravity' | 'isolated';

export interface WorldControlState {
  slideIndex: number;
  overviewMode: boolean;
  filterView: GravityFilterView;
  mmiTestPga: number;
  simActive: boolean;
  simMagnitude: number;
  simPga: number;
  simFreqHz: number;
  simDurationSec: number;
  simStartTime: number;
  adminXray: boolean;
  adminMood: 'night' | 'sunset';
  adminAngle: AdminCameraAngle;
  adminQuakeActive: boolean;
  adminQuakePga: number;
  adminQuakeFreq: number;
  adminQuakeDur: number;
  adminQuakeStartTime: number;
}

export interface WorldManagerCallbacks {
  onSelectStation: (slideIndex: number) => void;
  onProjectedStations?: (positions: { index: number; x: number; y: number; visible: boolean }[]) => void;
  onAdminTelemetry?: (telemetry: AdminTelemetry) => void;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _flightMid = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();
const _colorTargetBg = new THREE.Color();
const _colorTargetHemiSky = new THREE.Color();
const _colorTargetHemiGround = new THREE.Color();
const _dummyObj = new THREE.Object3D();

const MOOD_COLORS: Record<
  SceneMood,
  { bg: number; hemiSky: number; hemiGround: number; fogDensity: number; keyInt: number; floorEmissive: number }
> = {
  dark: {
    bg: 0x061c21,
    hemiSky: 0x5c8b96,
    hemiGround: 0x081e22,
    fogDensity: 0.0082,
    keyInt: 2.35,
    floorEmissive: 0.0,
  },
  mist: {
    bg: 0x163940,
    hemiSky: 0xcfe0de,
    hemiGround: 0x224349,
    fogDensity: 0.007,
    keyInt: 2.55,
    floorEmissive: 0.08,
  },
  light: {
    bg: 0x0f2f36,
    hemiSky: 0xaad0d4,
    hemiGround: 0x14333a,
    fogDensity: 0.0074,
    keyInt: 2.7,
    floorEmissive: 0.05,
  },
};

function detectSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class ObservatoryWorldManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private lastScreenDraw = 0;
  private lastProjReport = 0;
  private lastAdminReport = 0;
  private adminRig!: SitAdminRig;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private state: WorldControlState;
  private callbacks: WorldManagerCallbacks;

  // Camera flight state
  private flightActive = false;
  private flightT = 1;
  private flightDuration = 1.35;
  private flightStartPos = new THREE.Vector3();
  private flightEndPos = new THREE.Vector3();
  private flightStartTarget = new THREE.Vector3();
  private flightEndTarget = new THREE.Vector3();
  private flightArcLift = 5;
  private currentLookAt = new THREE.Vector3(2.2, 2.0, 0);
  private targetFov = 46;
  private rollAngle = 0;

  // Gentle user drag orbit offset around active station
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private dragYawOffset = 0;
  private dragPitchOffset = 0;
  private dragYawTarget = 0;
  private dragPitchTarget = 0;

  // Raycasting for clicking stations in overview
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private stationHitProxies: THREE.Mesh[] = [];

  // Animated 3D refs
  private cleanupFns: (() => void)[] = [];
  private heroRefs!: ReturnType<typeof buildHeroStation>;
  private overviewRefs!: ReturnType<typeof buildOverviewAtrium>;
  private mon1Refs!: ReturnType<typeof buildMonumentStation>;
  private mon2Refs!: ReturnType<typeof buildMonumentStation>;
  private compareRefs!: ReturnType<typeof buildComparisonPavilion>;
  private keyIdeaRefs!: ReturnType<typeof buildKeyIdeaObservatory>;
  private physicsRefs!: ReturnType<typeof buildPhysicsGimbal>;
  private cityRefs!: ReturnType<typeof buildShakeTableCity>;
  private pipelineRefs!: ReturnType<typeof buildPipelineConduit>;
  private triRefs!: ReturnType<typeof buildTriangulationRig>;
  private meshHorizonRefs!: ReturnType<typeof buildMeshHorizon>;
  private textures!: ReturnType<typeof createProceduralTextures>;
  private floorMat!: THREE.MeshStandardMaterial;

  constructor(
    container: HTMLElement,
    initialState: WorldControlState,
    callbacks: WorldManagerCallbacks
  ) {
    this.container = container;
    this.state = { ...initialState };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // Scene + Fog
    const initMood = MOOD_COLORS[SLIDES[initialState.slideIndex]?.mood ?? 'dark'];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(initMood.bg);
    this.fog = new THREE.FogExp2(initMood.bg, initMood.fogDensity);
    this.scene.fog = this.fog;

    // Mandatory RoomEnvironment PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    const startCam = SLIDES[initialState.slideIndex].camera;
    this.camera = new THREE.PerspectiveCamera(startCam.fov, aspect, 0.25, 320);
    this.camera.position.set(...startCam.position);
    this.currentLookAt.set(...startCam.target);
    this.camera.lookAt(this.currentLookAt);

    // 3-Point Warm/Cool Studio Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(initMood.hemiSky, initMood.hemiGround, 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, initMood.keyInt);
    this.keyLight.position.set(28, 42, 34);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 160;
    const d = 65;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xff7847, 0.85);
    this.rimLight.position.set(-45, 22, -65);
    this.scene.add(this.rimLight);

    // Procedural Textures & Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    const mat = createMaterialPalette(this.textures, this.isSoftwareGl);
    this.cleanupFns.push(() => {
      this.textures.dispose();
      mat.dispose();
    });

    // Infinite Architectural Observatory Ground Deck
    const floorGeo = new THREE.PlaneGeometry(420, 420);
    floorGeo.rotateX(-Math.PI / 2);
    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.floorColor,
      roughnessMap: this.textures.floorRoughness,
      roughness: 0.78,
      metalness: 0.28,
      emissive: 0x0b353e,
      emissiveIntensity: initMood.floorEmissive,
    });
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Build Atmospheric Floating Dust Motes / Starlight Points (Instanced aesthetic)
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 180;
      starPos[i * 3 + 1] = 2 + Math.abs(Math.sin(i * 78.233)) * 34;
      starPos[i * 3 + 2] = -40 + (Math.cos(i * 39.425) * 2413.21 % 1) * 150;
    }
    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const ptsMat = new THREE.PointsMaterial({
      color: 0xd9eceb,
      size: 0.38,
      transparent: true,
      opacity: 0.45,
      sizeAttenuation: true,
    });
    this.scene.add(new THREE.Points(ptsGeo, ptsMat));

    // Build all 12 curated spatial stations along the world curve
    this.heroRefs = buildHeroStation(this.textures, mat);
    this.heroRefs.group.position.set(...SLIDES[0].stationPos);
    this.scene.add(this.heroRefs.group);

    this.overviewRefs = buildOverviewAtrium(mat);
    this.overviewRefs.group.position.set(...SLIDES[1].stationPos);
    this.scene.add(this.overviewRefs.group);

    this.mon1Refs = buildMonumentStation(mat, '01');
    this.mon1Refs.group.position.set(...SLIDES[2].stationPos);
    this.mon1Refs.group.rotation.y = -0.35;
    this.scene.add(this.mon1Refs.group);

    this.compareRefs = buildComparisonPavilion(this.textures, mat);
    this.compareRefs.group.position.set(...SLIDES[3].stationPos);
    this.compareRefs.group.rotation.y = -0.55;
    this.scene.add(this.compareRefs.group);

    this.keyIdeaRefs = buildKeyIdeaObservatory(mat);
    this.keyIdeaRefs.group.position.set(...SLIDES[4].stationPos);
    this.scene.add(this.keyIdeaRefs.group);

    this.mon2Refs = buildMonumentStation(mat, '02');
    this.mon2Refs.group.position.set(...SLIDES[5].stationPos);
    this.mon2Refs.group.rotation.y = 0.2;
    this.scene.add(this.mon2Refs.group);

    this.physicsRefs = buildPhysicsGimbal(mat);
    this.physicsRefs.group.position.set(...SLIDES[6].stationPos);
    this.physicsRefs.group.rotation.y = 0.38;
    this.scene.add(this.physicsRefs.group);

    this.cityRefs = buildShakeTableCity(mat);
    this.cityRefs.group.position.set(...SLIDES[7].stationPos);
    this.cityRefs.group.rotation.y = 0.45;
    this.scene.add(this.cityRefs.group);

    this.pipelineRefs = buildPipelineConduit(mat);
    this.pipelineRefs.group.position.set(...SLIDES[8].stationPos);
    this.pipelineRefs.group.rotation.y = 0.65;
    this.scene.add(this.pipelineRefs.group);

    this.triRefs = buildTriangulationRig(mat);
    this.triRefs.group.position.set(...SLIDES[9].stationPos);
    this.triRefs.group.rotation.y = 0.72;
    this.scene.add(this.triRefs.group);

    // Flagship Station 10: Shaggar Institute of Technology Administration Building Digital Twin!
    const adminTex = createSitAdminTextures(maxAniso);
    this.adminRig = buildSitAdminWorld(adminTex);
    this.adminRig.group.position.set(...SLIDES[10].stationPos);
    this.scene.add(this.adminRig.group);
    this.cleanupFns.push(() => {
      adminTex.dispose();
      this.adminRig.dispose();
    });

    this.meshHorizonRefs = buildMeshHorizon(this.textures, mat);
    this.meshHorizonRefs.group.position.set(...SLIDES[11].stationPos);
    this.meshHorizonRefs.group.rotation.y = 0.48;
    this.scene.add(this.meshHorizonRefs.group);

    // Connecting luminous transit arcs linking all stations into ONE cohesive 3D world
    const routePts = SLIDES.slice(0, 12).map((s) => new THREE.Vector3(s.stationPos[0], 0.14, s.stationPos[2]));
    const routeCurve = new THREE.CatmullRomCurve3(routePts, false);
    const routeTube = new THREE.Mesh(
      new THREE.TubeGeometry(routeCurve, 220, 0.14, 8, false),
      mat.sitOrangeEmissive
    );
    this.scene.add(routeTube);

    // Soft secondary guide rail
    const railPts = SLIDES.slice(0, 12).map((s) => new THREE.Vector3(s.stationPos[0], 0.08, s.stationPos[2]));
    const railCurve = new THREE.CatmullRomCurve3(railPts, false);
    this.scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(railCurve, 220, 0.45, 6, false),
        mat.petrolMid
      )
    );

    // Clickable invisible proxy spheres for World Overview raycasting
    const proxyGeo = new THREE.SphereGeometry(5.5, 10, 10);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    SLIDES.forEach((s, idx) => {
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.position.set(s.stationPos[0], 2.5, s.stationPos[2]);
      proxy.userData.slideIndex = idx;
      proxy.layers.enable(1);
      this.scene.add(proxy);
      this.stationHitProxies.push(proxy);
    });
    this.raycaster.layers.set(1);

    // Pre-warm shaders on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event bindings
    this.bindEvents();

    // Start loop
    this.lastTime = performance.now();
    this.tick();
  }

  public updateState(next: WorldControlState): void {
    const slideChanged = next.slideIndex !== this.state.slideIndex;
    const overviewChanged = next.overviewMode !== this.state.overviewMode;
    const adminAngleChanged = next.adminAngle !== this.state.adminAngle;
    this.state = { ...next };

    if (slideChanged || overviewChanged || (adminAngleChanged && !next.overviewMode && next.slideIndex === 10)) {
      const dest = next.overviewMode
        ? WORLD_OVERVIEW_CAMERA
        : next.slideIndex === 10
        ? ADMIN_CAMERA_ANGLES[next.adminAngle].spec
        : SLIDES[next.slideIndex].camera;
      this.startFlight(dest.position, dest.target, dest.fov, dest.arcLift ?? 6);
    }
  }

  private startFlight(
    pos: [number, number, number],
    target: [number, number, number],
    fov: number,
    arcLift: number
  ): void {
    this.flightStartPos.copy(this.camera.position);
    this.flightEndPos.set(...pos);
    this.flightStartTarget.copy(this.currentLookAt);
    this.flightEndTarget.set(...target);
    this.flightArcLift = arcLift;
    this.targetFov = fov;
    this.flightT = 0;
    this.flightDuration = this.isSoftwareGl ? 0.85 : 1.28;
    this.flightActive = true;
    // Gently center drag offset during a deliberate slide transition
    this.dragYawTarget = 0;
    this.dragPitchTarget = 0;
  }

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;

    // Gentle orbit feel without ever fighting scripted navigation
    this.dragYawTarget = THREE.MathUtils.clamp(this.dragYawTarget - dx * 0.004, -0.75, 0.75);
    this.dragPitchTarget = THREE.MathUtils.clamp(this.dragPitchTarget + dy * 0.003, -0.22, 0.48);
  };

  private onPointerUp = (e: PointerEvent): void => {
    const wasClick =
      Math.abs(e.clientX - this.pointerDownX) < 5 &&
      Math.abs(e.clientY - this.pointerDownY) < 5;
    this.isDragging = false;
    if (wasClick && this.state.overviewMode) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.stationHitProxies, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.slideIndex;
        if (typeof idx === 'number') {
          this.callbacks.onSelectStation(idx);
        }
      }
    }
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private onContextRestored = (): void => {
    this.lastTime = performance.now();
    this.tick();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.06, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;
    const t = this.elapsed;

    // 1. Compute active seismic vibration (either Simulator or MMI Test Ladder)
    let activePga = 0.04;
    let simElapsed = 0;
    if (this.state.simActive) {
      simElapsed = (now - this.state.simStartTime) / 1000;
      const sample = synthesizeSeismicSample(
        simElapsed,
        this.state.simDurationSec,
        this.state.simPga,
        this.state.simFreqHz,
        1.7
      );
      activePga = Math.max(0.02, Math.abs(sample));
    } else if (this.state.slideIndex === 7) {
      activePga = this.state.mmiTestPga;
    }

    // 2. Smooth Mood Atmospheric Color Interpolation (supports Admin Sunset & Starlit Night!)
    const onAdminSlide = !this.state.overviewMode && this.state.slideIndex === 10;
    const baseMood = this.state.overviewMode
      ? MOOD_COLORS.dark
      : MOOD_COLORS[SLIDES[this.state.slideIndex]?.mood ?? 'dark'];

    const targetBgHex = onAdminSlide
      ? this.state.adminMood === 'sunset'
        ? 0x3b2c40
        : 0x050c1b
      : baseMood.bg;
    const targetSkyHex = onAdminSlide
      ? this.state.adminMood === 'sunset'
        ? 0xffb36c
        : 0x3f618c
      : baseMood.hemiSky;
    const targetGroundHex = onAdminSlide
      ? this.state.adminMood === 'sunset'
        ? 0x2c211d
        : 0x0b1622
      : baseMood.hemiGround;
    const targetKeyInt = onAdminSlide
      ? this.state.adminMood === 'sunset'
        ? 3.1
        : 1.45
      : baseMood.keyInt;
    const targetFogDensity = onAdminSlide ? 0.0046 : baseMood.fogDensity;

    const colorLambda = 1 - Math.exp(-3.2 * dt);
    _colorTargetBg.setHex(targetBgHex);
    (this.scene.background as THREE.Color).lerp(_colorTargetBg, colorLambda);
    this.fog.color.lerp(_colorTargetBg, colorLambda);
    this.fog.density = THREE.MathUtils.damp(this.fog.density, targetFogDensity, 3.0, dt);

    _colorTargetHemiSky.setHex(targetSkyHex);
    _colorTargetHemiGround.setHex(targetGroundHex);
    this.hemiLight.color.lerp(_colorTargetHemiSky, colorLambda);
    this.hemiLight.groundColor.lerp(_colorTargetHemiGround, colorLambda);
    this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, targetKeyInt, 3.2, dt);
    this.floorMat.emissiveIntensity = THREE.MathUtils.damp(
      this.floorMat.emissiveIntensity,
      baseMood.floorEmissive,
      3.0,
      dt
    );

    // 3. God-Tier Camera Flight (Hermite Arc + Speed-based FOV dilation + subtle Roll Bank)
    const dampK = 1 - Math.exp(-6.5 * dt);
    this.dragYawOffset = THREE.MathUtils.lerp(this.dragYawOffset, this.dragYawTarget, dampK);
    this.dragPitchOffset = THREE.MathUtils.lerp(this.dragPitchOffset, this.dragPitchTarget, dampK);

    let speedFovBoost = 0;
    let targetRoll = 0;

    if (this.flightActive) {
      this.flightT = Math.min(1, this.flightT + dt / this.flightDuration);
      // Cubic ease-in-out
      const e =
        this.flightT < 0.5
          ? 4 * this.flightT * this.flightT * this.flightT
          : 1 - Math.pow(-2 * this.flightT + 2, 3) / 2;

      const bell = Math.sin(this.flightT * Math.PI);
      const dist = this.flightStartPos.distanceTo(this.flightEndPos);
      speedFovBoost = Math.min(10, dist * 0.14) * bell;
      targetRoll = THREE.MathUtils.clamp((this.flightEndPos.x - this.flightStartPos.x) * 0.0014, -0.055, 0.055) * bell;

      // Quadratic Bezier curved swooping flight path
      _flightMid
        .addVectors(this.flightStartPos, this.flightEndPos)
        .multiplyScalar(0.5);
      _flightMid.y += this.flightArcLift + Math.min(10, dist * 0.08);

      const inv = 1 - e;
      _camPos
        .set(0, 0, 0)
        .addScaledVector(this.flightStartPos, inv * inv)
        .addScaledVector(_flightMid, 2 * inv * e)
        .addScaledVector(this.flightEndPos, e * e);

      _camTarget.lerpVectors(this.flightStartTarget, this.flightEndTarget, e);
      this.camera.position.copy(_camPos);
      this.currentLookAt.copy(_camTarget);

      if (this.flightT >= 1) {
        this.flightActive = false;
      }
    } else {
      const dest = this.state.overviewMode
        ? WORLD_OVERVIEW_CAMERA
        : this.state.slideIndex === 10
        ? ADMIN_CAMERA_ANGLES[this.state.adminAngle].spec
        : SLIDES[this.state.slideIndex].camera;
      _camPos.set(...dest.position);
      _camTarget.set(...dest.target);

      // Gentle orbital breathing + user drag offset
      _tmpVec.subVectors(_camPos, _camTarget);
      const radius = _tmpVec.length();
      const baseYaw = Math.atan2(_tmpVec.x, _tmpVec.z);
      const basePitch = Math.asin(THREE.MathUtils.clamp(_tmpVec.y / Math.max(0.1, radius), -0.95, 0.95));

      const breatheYaw = this.state.overviewMode ? Math.sin(t * 0.15) * 0.08 : Math.sin(t * 0.25) * 0.035;
      const yaw = baseYaw + this.dragYawOffset + breatheYaw;
      const pitch = THREE.MathUtils.clamp(basePitch + this.dragPitchOffset, 0.08, 1.38);

      _tmpVec2.set(
        _camTarget.x + Math.sin(yaw) * Math.cos(pitch) * radius,
        _camTarget.y + Math.sin(pitch) * radius,
        _camTarget.z + Math.cos(yaw) * Math.cos(pitch) * radius
      );

      this.camera.position.lerp(_tmpVec2, 1 - Math.exp(-5.0 * dt));
      this.currentLookAt.lerp(_camTarget, 1 - Math.exp(-5.5 * dt));
    }

    // Subtle camera tremor during active earthquake simulation on Slide 10
    let shakeX = 0;
    let shakeY = 0;
    if (this.state.simActive && this.state.slideIndex === 9) {
      const shakeAmp = Math.min(0.28, activePga * 0.28);
      shakeX = Math.sin(t * 43) * shakeAmp;
      shakeY = Math.cos(t * 37) * shakeAmp * 0.65;
    }

    this.camera.lookAt(this.currentLookAt.x + shakeX, this.currentLookAt.y + shakeY, this.currentLookAt.z);
    this.rollAngle = THREE.MathUtils.damp(this.rollAngle, targetRoll, 6.0, dt);
    this.camera.rotation.z += this.rollAngle;

    const desiredFov = this.targetFov + speedFovBoost;
    if (Math.abs(this.camera.fov - desiredFov) > 0.02) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 7.0, dt);
      this.camera.updateProjectionMatrix();
    }

    // 4. Animate Live 3D Station Mechanisms
    // Hero Phone Rig
    this.heroRefs.outerRing.rotation.y = t * 0.25;
    this.heroRefs.innerRing.rotation.x = t * 0.4;
    this.heroRefs.phonePivot.rotation.z = Math.sin(t * 1.4) * 0.05;
    this.heroRefs.phonePivot.position.y = 3.45 + Math.sin(t * 1.1) * 0.08;
    const waveAttr = this.heroRefs.waveLine.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      const amp = 0.28 + Math.sin(a * 5 + t * 2.5) * 0.14;
      const wy = 3.45 + Math.sin(a * 12 - t * 6.0) * amp;
      waveAttr.setXYZ(i, Math.cos(a) * 3.4, wy, Math.sin(a) * 3.4);
    }
    waveAttr.needsUpdate = true;

    // Overview stars gently spin
    this.overviewRefs.stars.forEach((s, i) => {
      s.rotation.y = t * 0.8 + i * 0.6;
    });

    // Monuments slowly rotate their SIT astroid cores
    this.mon1Refs.star.rotation.z = Math.sin(t * 0.6) * 0.12;
    this.mon1Refs.ringGroup.rotation.y = Math.sin(t * 0.22) * 0.18;
    this.mon2Refs.star.rotation.z = -Math.sin(t * 0.6) * 0.12;
    this.mon2Refs.ringGroup.rotation.y = -Math.sin(t * 0.22) * 0.18;

    // Comparison scope sphere
    this.compareRefs.scopeSphere.rotation.y = t * 0.35;
    this.compareRefs.scopeSphere.rotation.x = t * 0.2;
    this.compareRefs.miniPhone.rotation.y = 0.25 + Math.sin(t * 0.7) * 0.12;

    // Key Idea expanding rings
    this.keyIdeaRefs.core.rotation.y = t * 0.55;
    this.keyIdeaRefs.rings.forEach((r, i) => {
      const phase = (t * 0.55 + i * 0.25) % 1;
      r.scale.setScalar(0.85 + phase * 1.35);
      (r.material as THREE.MeshStandardMaterial).opacity = 1 - phase;
    });

    // Physics Gimbal (responds live to Raw / Gravity / Isolated filter mode!)
    const fMode = this.state.filterView;
    this.physicsRefs.gravArrow.visible = fMode !== 'isolated';
    this.physicsRefs.rawWave.visible = fMode !== 'isolated';
    this.physicsRefs.isolatedWave.visible = fMode !== 'gravity';
    const tremorY = fMode === 'gravity' ? 0 : Math.sin(t * 14.0) * 0.22;
    const tiltDrift = fMode === 'isolated' ? 0 : Math.sin(t * 1.1) * 0.32;
    this.physicsRefs.proofMass.position.y = 3.2 + tremorY + tiltDrift;
    this.physicsRefs.gravArrow.rotation.z = Math.sin(t * 1.1) * 0.22;

    const rawAttr = this.physicsRefs.rawWave.geometry.attributes.position as THREE.BufferAttribute;
    const isoAttr = this.physicsRefs.isolatedWave.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 80; i++) {
      const u = i / 79;
      const x = (u - 0.5) * 6.5;
      const slowG = Math.sin(u * 4.0 - t * 1.4) * 0.45;
      const fastS = Math.sin(u * 26.0 - t * 10.5) * 0.22;
      rawAttr.setXYZ(i, x, 1.5 + slowG + (fMode === 'gravity' ? 0 : fastS), -0.6);
      isoAttr.setXYZ(i, x, 1.5 + fastS, 0.8);
    }
    rawAttr.needsUpdate = true;
    isoAttr.needsUpdate = true;

    // Shake-Table Architectural City (responds live to selected MMI tier!)
    const shakeFactor = this.state.slideIndex === 7 ? this.state.mmiTestPga : 0.015;
    const amp = Math.min(0.42, shakeFactor * 0.85);
    const freq = 5 + Math.min(18, shakeFactor * 26);
    this.cityRefs.tableTop.position.x = Math.sin(t * freq) * amp;
    this.cityRefs.tableTop.position.z = Math.cos(t * freq * 0.82) * amp * 0.65;
    this.cityRefs.buildings.forEach((b, i) => {
      const sway = Math.sin(t * (freq * 0.72) + i * 0.6) * amp * 0.16;
      b.rotation.z = sway;
      b.rotation.x = Math.cos(t * (freq * 0.68) + i * 0.8) * amp * 0.1;
    });

    // 10-Stage Pipeline InstancedMesh traveling packets
    const pCount = this.pipelineRefs.packets.count;
    for (let i = 0; i < pCount; i++) {
      const u = (i / pCount + t * 0.14) % 1;
      this.pipelineRefs.curve.getPointAt(u, _tmpVec);
      _dummyObj.position.copy(_tmpVec);
      _dummyObj.rotation.set(t * 2 + i, t * 1.5, 0);
      _dummyObj.scale.setScalar(0.85 + Math.sin(t * 5 + i) * 0.18);
      _dummyObj.updateMatrix();
      this.pipelineRefs.packets.setMatrixAt(i, _dummyObj.matrix);
    }
    this.pipelineRefs.packets.instanceMatrix.needsUpdate = true;

    // Triangulation P/S Wave expanding rings
    const ringSpeed = this.state.simActive ? 0.55 + this.state.simPga * 0.5 : 0.25;
    this.triRefs.waveRings.forEach((r, i) => {
      const p = (t * ringSpeed + i * 0.25) % 1;
      r.scale.setScalar(0.35 + p * 5.2);
      (r.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (this.state.simActive ? 0.92 : 0.45);
    });
    this.triRefs.focusCore.scale.setScalar(1 + Math.sin(t * (this.state.simActive ? 14 : 3)) * 0.14);
    const triShake = this.state.simActive ? Math.min(0.22, activePga * 0.3) : 0;
    this.triRefs.buildings.forEach((b, i) => {
      b.rotation.z = Math.sin(t * 19 + i) * triShake;
      b.rotation.x = Math.cos(t * 15 + i) * triShake * 0.7;
    });

    // Summary globe slow rotation
    this.meshHorizonRefs.globe.rotation.y = t * 0.18;
    this.meshHorizonRefs.nodesMesh.rotation.y = t * 0.18;

    // SIT Administration Building reinforced-concrete seismic modal oscillator!
    const adminElapsed = this.state.adminQuakeActive
      ? (now - this.state.adminQuakeStartTime) / 1000
      : 0;
    const adminTelemetry = this.adminRig.update(
      dt,
      t,
      this.state.adminQuakeActive,
      adminElapsed,
      this.state.adminQuakeDur,
      this.state.adminQuakePga,
      this.state.adminQuakeFreq,
      this.state.adminXray,
      this.state.adminMood
    );

    if (onAdminSlide && this.callbacks.onAdminTelemetry && now - this.lastAdminReport > 110) {
      this.lastAdminReport = now;
      this.callbacks.onAdminTelemetry(adminTelemetry);
    }

    // Subtle camera tremor during SIT Admin Building earthquake!
    if (onAdminSlide && this.state.adminQuakeActive) {
      const aShake = Math.min(0.32, adminTelemetry.groundAccelG * 0.34);
      this.camera.position.x += Math.sin(t * 41) * aShake;
      this.camera.position.y += Math.cos(t * 35) * aShake * 0.55;
    }

    // Periodically refresh dynamic 3D phone screen canvas (~12 fps to stay super fast)
    if (now - this.lastScreenDraw > 85) {
      this.lastScreenDraw = now;
      const mmi = computeMmiFromPgaG(activePga);
      updatePhoneScreen(this.textures.phoneScreenCtx, t, activePga, mmi, this.state.simActive);
      this.textures.phoneScreenTexture.needsUpdate = true;
    }

    // Periodically project station positions when in World Overview mode
    if (this.state.overviewMode && this.callbacks.onProjectedStations && now - this.lastProjReport > 60) {
      this.lastProjReport = now;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const projected = SLIDES.map((s, idx) => {
        _tmpVec.set(s.stationPos[0], 5.2, s.stationPos[2]);
        _tmpVec.project(this.camera);
        return {
          index: idx,
          x: (_tmpVec.x * 0.5 + 0.5) * w,
          y: (-_tmpVec.y * 0.5 + 0.5) * h,
          visible: _tmpVec.z < 1 && _tmpVec.z > -1,
        };
      });
      this.callbacks.onProjectedStations(projected);
    }

    // Render frame
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.onResize);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const m = (obj as THREE.Mesh).material;
      if (Array.isArray(m)) m.forEach((item) => item.dispose());
      else if (m) m.dispose();
    });
    this.cleanupFns.forEach((fn) => fn());
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
