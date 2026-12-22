export type SlideArchetype =
  | 'title'
  | 'overview'
  | 'divider'
  | 'comparison'
  | 'key-idea'
  | 'equation'
  | 'figure-mmi'
  | 'pipeline'
  | 'experiment'
  | 'simulator'
  | 'admin-sim'
  | 'summary'
  | 'closing';

export type SceneMood = 'dark' | 'mist' | 'light';

export interface CameraSpec {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  arcLift?: number;
}

export interface SlideDefinition {
  id: string;
  index: number;
  shortLabel: string;
  sectionTag: string;
  archetype: SlideArchetype;
  mood: SceneMood;
  title: string;
  subtitle?: string;
  sectionNumber?: string;
  stationPos: [number, number, number];
  camera: CameraSpec;
  panelSide: 'left' | 'right' | 'center' | 'split' | 'bottom-left';
  presenterNote: string;
}

export interface TeamMember {
  name: string;
  id: string;
}

export interface HistoricalQuake {
  id: string;
  name: string;
  year: number;
  category: 'Largest' | 'Deadliest';
  magnitude: number;
  region: string;
  lat: string;
  lon: string;
  depthKm: number;
  pgaG: number;
  frequencyHz: number;
  durationSec: number;
}

export const TEAM_MEMBERS: TeamMember[] = [
  { name: 'Akmel Seid Kebede', id: 'SIT-ST-2030-00035' },
  { name: 'Biniyam Dido Daro', id: 'SIT-ST-2030-00108' },
  { name: 'Dagaga Adisu Debela', id: 'SIT-ST-2030-00079' },
  { name: 'Dawit Getachew Tariku', id: 'SIT-ST-2030-00180' },
  { name: 'Ermiyas Mitiku Wolde', id: 'SIT-ST-2030-00216' },
  { name: 'Khalid Shamsudin Yusuf', id: 'SIT-ST-2030-00017' },
  { name: 'Meseret Addis Muse', id: 'SIT-ST-2030-00092' },
  { name: 'Muhammed Seid Sani', id: 'SIT-ST-2030-00122' },
  { name: 'Nimona Nega Kebede', id: 'SIT-ST-2030-00196' },
  { name: 'Zufan Hadush Desta', id: 'SIT-ST-2030-00167' },
];

export const HISTORICAL_QUAKES: HistoricalQuake[] = [
  {
    id: 'valdivia-1960',
    name: 'Valdivia Earthquake',
    year: 1960,
    category: 'Largest',
    magnitude: 9.5,
    region: 'Chile',
    lat: '38.14° S',
    lon: '73.41° W',
    depthKm: 33,
    pgaG: 1.0,
    frequencyHz: 1.2,
    durationSec: 28,
  },
  {
    id: 'alaska-1964',
    name: 'Great Alaska Earthquake',
    year: 1964,
    category: 'Largest',
    magnitude: 9.2,
    region: 'USA',
    lat: '61.02° N',
    lon: '147.65° W',
    depthKm: 25,
    pgaG: 0.85,
    frequencyHz: 1.5,
    durationSec: 24,
  },
  {
    id: 'tohoku-2011',
    name: 'Tōhoku Earthquake',
    year: 2011,
    category: 'Largest',
    magnitude: 9.1,
    region: 'Japan',
    lat: '38.30° N',
    lon: '142.37° E',
    depthKm: 29,
    pgaG: 0.9,
    frequencyHz: 2.1,
    durationSec: 22,
  },
  {
    id: 'tangshan-1976',
    name: 'Tangshan Earthquake',
    year: 1976,
    category: 'Deadliest',
    magnitude: 7.6,
    region: 'China',
    lat: '39.63° N',
    lon: '118.18° E',
    depthKm: 16,
    pgaG: 0.62,
    frequencyHz: 3.4,
    durationSec: 18,
  },
  {
    id: 'shaanxi-1556',
    name: 'Shaanxi Earthquake',
    year: 1556,
    category: 'Deadliest',
    magnitude: 8.0,
    region: 'China',
    lat: '34.50° N',
    lon: '109.70° E',
    depthKm: 20,
    pgaG: 0.72,
    frequencyHz: 2.8,
    durationSec: 20,
  },
];

export const COURSE_ADVISOR = 'Prof. Billign Solomon';
export const REPORT_DATE = 'December 22, 2026';

export interface ExperimentalRound {
  round: number;
  pgaG: number;
  pgaCmS2: number;
  mmiShown: number;
  mmiCalc: number;
  diff: number;
}

// Exact measured rounds from Report Table 4 (TECNO SPARK 40 Pro+, resting baseline 0.0010 g)
export const EXPERIMENTAL_ROUNDS: ExperimentalRound[] = [
  { round: 1, pgaG: 0.0794, pgaCmS2: 77.9, mmiShown: 5.1, mmiCalc: 5.3, diff: 0.2 },
  { round: 2, pgaG: 0.1556, pgaCmS2: 152.6, mmiShown: 6.3, mmiCalc: 6.3, diff: 0.0 },
  { round: 3, pgaG: 0.0487, pgaCmS2: 47.8, mmiShown: 4.4, mmiCalc: 4.5, diff: 0.1 },
  { round: 4, pgaG: 0.2482, pgaCmS2: 243.4, mmiShown: 7.1, mmiCalc: 7.1, diff: 0.0 },
  { round: 5, pgaG: 0.3456, pgaCmS2: 338.9, mmiShown: 7.6, mmiCalc: 7.6, diff: 0.0 },
];

export const MMI_LADDER = [
  { pgaG: 0.002, roman: 'III', level: 3, label: 'Weak', experience: 'Not damaging; gently felt indoors' },
  { pgaG: 0.05, roman: 'V', level: 5, label: 'Moderate', experience: 'Very light damage possible' },
  { pgaG: 0.2, roman: 'VII', level: 7, label: 'Very strong', experience: 'Moderate damage to structures' },
  { pgaG: 0.5, roman: 'IX', level: 9, label: 'Violent', experience: 'Heavy damage across buildings' },
];

// Report Table 3 — STMicroelectronics LSM6DSO specifications reported by test device
export const SENSOR_SPECS = [
  { label: 'Test device', value: 'TECNO SPARK 40 Pro+ (Android 15)' },
  { label: 'Sensor', value: 'LSM6DSO MEMS accelerometer' },
  { label: 'Max range', value: '78.45 m/s² (≈ 8 g)' },
  { label: 'Resolution', value: '0.0012 m/s² (≈ 0.00012 g)' },
  { label: 'Rest baseline', value: '0.0010 g (flat ceramic floor)' },
];

export const REFERENCES_SHORT = [
  'Wald et al. (1999) — Earthquake Spectra (PGA–MMI)',
  'Worden et al. (2012) — BSSA (ground-motion intensity)',
  'Kong et al. (2016) — MyShake, Science Advances',
  'USGS & STMicroelectronics LSM6DSO datasheet',
];

// 12 Curated Stations arranged along a grand curved spatial arc in the 3D observatory world.
// Camera positions frame each 3D hero cleanly beside/behind the crisp SIT slide layout.
export const SLIDES: SlideDefinition[] = [
  {
    id: 'title',
    index: 0,
    shortLabel: 'Title',
    sectionTag: 'Department of Physics · SIT · 2026',
    archetype: 'title',
    mood: 'dark',
    title: 'Cost-Effective Seismometer',
    subtitle: 'A smartphone-based seismic sensing and simulation platform grounded in classical mechanics',
    stationPos: [0, 0, 0],
    camera: { position: [-4.5, 3.2, 13.5], target: [2.2, 2.0, 0], fov: 46, arcLift: 3 },
    panelSide: 'left',
    presenterNote:
      'Open with the physics question: specialised seismometers are expensive, yet modern phones carry MEMS accelerometers sensitive enough to observe vibration. Introduce the course advisor Prof. Billign Solomon and our Physics Department team.',
  },
  {
    id: 'overview',
    index: 1,
    shortLabel: 'Outcomes',
    sectionTag: 'Physics Roadmap',
    archetype: 'overview',
    mood: 'light',
    title: 'What we will present',
    subtitle: 'From Newton’s laws and signal filtering to real experiments and structural swaying.',
    stationPos: [28, 0, -8],
    camera: { position: [22.5, 4.6, 5.5], target: [30.2, 1.8, -8], fov: 46, arcLift: 6 },
    panelSide: 'left',
    presenterNote:
      'Walk through the physics progression: inertia and F = ma in MEMS sensing, separating gravity from shaking with a 2 Hz high-pass filter, logarithmic PGA-to-MMI intensity math, our 5-round experiment, and live earthquake resonance simulation.',
  },
  {
    id: 'sec-01',
    index: 2,
    shortLabel: '01 Theory',
    sectionTag: 'Section Divider',
    archetype: 'divider',
    mood: 'dark',
    sectionNumber: '01',
    title: 'Seismic Waves & Inertia',
    subtitle: 'How crustal stress release becomes measurable acceleration inside a pocket sensor.',
    stationPos: [54, 0, -24],
    camera: { position: [49.0, 4.0, -9.5], target: [51.0, 2.8, -24], fov: 46, arcLift: 7 },
    panelSide: 'right',
    presenterNote:
      'Earthquakes release stored crustal stress as primary (P), secondary (S), and surface waves. Every seismometer—professional or smartphone—detects this ground motion through inertia.',
  },
  {
    id: 'comparison',
    index: 3,
    shortLabel: 'Principles',
    sectionTag: '01 · Classical Mechanics',
    archetype: 'comparison',
    mood: 'light',
    title: 'Inertia (F = ma) vs. Magnitude & Intensity',
    stationPos: [72, 0, -48],
    camera: { position: [62.0, 5.2, -32.5], target: [73.5, 2.0, -48], fov: 46, arcLift: 5 },
    panelSide: 'left',
    presenterNote:
      'Inside a MEMS accelerometer, a tiny proof mass on flexible supports lags behind sudden motion (Newton’s 1st law) and converts that force (F = ma) into an electrical reading. Clarify early: magnitude measures energy at the source; intensity describes shaking at one site.',
  },
  {
    id: 'key-idea',
    index: 4,
    shortLabel: 'Key Idea',
    sectionTag: '01 · Fundamental Limit',
    archetype: 'key-idea',
    mood: 'mist',
    title: 'Magnitude measures energy at the source — Intensity measures shaking where you stand.',
    subtitle:
      'Magnitude is logarithmic: +1 step means 10× wave amplitude and ≈ 32× released energy. One phone can estimate local intensity (MMI), never earthquake magnitude.',
    stationPos: [68, 0, -78],
    camera: { position: [57.5, 4.4, -66.5], target: [70.2, 2.2, -78], fov: 45, arcLift: 5 },
    panelSide: 'left',
    presenterNote:
      'Highlight the factor of 32× energy per whole-number magnitude step (USGS). Emphasize why reporting local intensity instead of claiming single-phone magnitude is scientifically honest.',
  },
  {
    id: 'sec-02',
    index: 5,
    shortLabel: '02 Math',
    sectionTag: 'Section Divider',
    archetype: 'divider',
    mood: 'dark',
    sectionNumber: '02',
    title: 'Mathematical Model',
    subtitle: 'Removing gravity, scaling Peak Ground Acceleration, and deriving intensity.',
    stationPos: [44, 0, -98],
    camera: { position: [38.0, 4.2, -83.5], target: [41.5, 2.8, -98], fov: 46, arcLift: 8 },
    panelSide: 'right',
    presenterNote:
      'Now we walk through the exact equations from our technical report: vector separation of gravity, the discrete low-pass/high-pass filter at α = 0.8, PGA, and the Wald et al. (1999) / Worden et al. (2012) intensity relation.',
  },
  {
    id: 'equation',
    index: 6,
    shortLabel: 'Gravity Filter',
    sectionTag: '02 · Equations (2)–(4)',
    archetype: 'equation',
    mood: 'light',
    title: 'Isolating shaking from gravity',
    subtitle:
      'A resting phone reads g ≈ 9.8 m/s². Subtracting a slow moving average removes tilts below ≈ 2 Hz while letting seismic motion pass.',
    stationPos: [14, 0, -104],
    camera: { position: [20.5, 3.8, -91.5], target: [12.0, 2.3, -104], fov: 45, arcLift: 5 },
    panelSide: 'left',
    presenterNote:
      'Toggle between Raw + Gravity, Gravity Only, and Isolated Shaking. Point to the frequency-response curve (Figure 1): with α = 0.8 and ~50 readings/second, motion slower than about 2 Hz is strongly weakened.',
  },
  {
    id: 'mmi-figure',
    index: 7,
    shortLabel: 'PGA to MMI',
    sectionTag: '02 · Equations (5)–(7)',
    archetype: 'figure-mmi',
    mood: 'light',
    title: 'From peak acceleration to MMI',
    subtitle: 'Tap any intensity tier to shake the 3D buildings using the Wald et al. (1999) scale.',
    stationPos: [-18, 0, -96],
    camera: { position: [-8.5, 5.2, -82.0], target: [-19.5, 1.9, -96], fov: 46, arcLift: 5 },
    panelSide: 'right',
    presenterNote:
      'Walk through the unit conversion: 1 g = 980.665 cm/s². Show the worked example from our report: 0.1556 g × 980.665 = 152.6 cm/s², which gives MMI = 3.66·log10(152.6) − 1.66 = 6.3 (Strong).',
  },
  {
    id: 'experiment',
    index: 8,
    shortLabel: 'Experiment',
    sectionTag: '03 · Methodology & Results',
    archetype: 'experiment',
    mood: 'light',
    title: 'Measured data vs. Equation 6',
    subtitle:
      'Five rounds on a flat ceramic-floor chair (baseline 0.0010 g) using the LSM6DSO MEMS sensor.',
    stationPos: [-42, 0, -72],
    camera: { position: [-30.0, 6.2, -57.5], target: [-43.2, 2.1, -72], fov: 46, arcLift: 7 },
    panelSide: 'left',
    presenterNote:
      'Present Table 4 and Figure 6 clearly. The weakest round (0.0487 g) was 49× rest, and the strongest (0.3456 g) was 346× rest. Three rounds matched hand calculations exactly; average difference was 0.06 MMI. Remind reviewers honestly: matching Eq. 6 confirms the arithmetic, not calibrated accuracy.',
  },
  {
    id: 'simulator',
    index: 9,
    shortLabel: 'Wave Model',
    sectionTag: '04 · Equations (8)–(9)',
    archetype: 'simulator',
    mood: 'dark',
    title: 'Wave envelope, resonance & simulation',
    subtitle:
      'One magnitude step multiplies PGA by √10 ≈ 3.2×. Shaking near a building’s natural frequency causes resonance.',
    stationPos: [-46, 0, -40],
    camera: { position: [-32.5, 6.6, -24.5], target: [-47.5, 1.6, -40], fov: 46, arcLift: 7 },
    panelSide: 'left',
    presenterNote:
      'Point out the subtle math in Equation 9: for M6.0 (T = 15 s, f = 2 Hz, 30 cycles), the Gaussian envelope peaks at μ = 6 s where sin(24π) = 0, so the maximum ±0.150 g swings occur a quarter-period off at 5.875 s and 6.125 s. Longer duration means more damaging cycles.',
  },
  {
    id: 'admin-sim',
    index: 10,
    shortLabel: 'SIT Admin',
    sectionTag: '04 · Structural Resonance',
    archetype: 'admin-sim',
    mood: 'dark',
    title: 'SIT Administration Building',
    subtitle:
      'Monolithic reinforced-concrete frame (no hollow blockets). Damped harmonic oscillator: T₁ ≈ 0.55 s (f₁ ≈ 1.82 Hz), ζ = 5%.',
    stationPos: [-106, 0, -18],
    camera: { position: [-110.0, 9.2, 16.5], target: [-101.0, 6.2, -18.0], fov: 46, arcLift: 12 },
    panelSide: 'left',
    presenterNote:
      'Connect the wave math directly to our campus building: notice how driving frequencies close to f₁ ≈ 1.82 Hz excite larger upper-story modal drift. Toggle RC X-Ray to inspect the bending-moment stress rising near the base columns and cantilever.',
  },
  {
    id: 'summary',
    index: 11,
    shortLabel: 'Limits',
    sectionTag: '05 · Discussion & Conclusion',
    archetype: 'summary',
    mood: 'light',
    title: 'Conclusion, honest limits & references',
    subtitle: 'Briefly: a four-tab Android app (Live, Simulate, History, Settings) runs the equations at ~50 Hz.',
    stationPos: [-32, 0, -10],
    camera: { position: [-21.5, 4.8, 4.5], target: [-33.5, 2.0, -10], fov: 46, arcLift: 6 },
    panelSide: 'left',
    presenterNote:
      'Keep the app note short (only one sentence: 4 tabs running the equations at ~50 Hz). Spend your closing time on physics honesty: no reference calibration yet, vertical-axis chair rocking differs from solid ground, gravity filter weakens < 2 Hz waves, and future work should record all 3 axes and network multiple phones like MyShake.',
  },
  {
    id: 'closing',
    index: 12,
    shortLabel: 'Questions',
    sectionTag: 'Department of Physics · SIT',
    archetype: 'closing',
    mood: 'dark',
    title: 'Questions?',
    subtitle: 'Course Advisor: Prof. Billign Solomon · December 22, 2026',
    stationPos: [0, 0, 26],
    camera: { position: [0, 26.0, 58.0], target: [-18.0, 1.5, -30.0], fov: 50, arcLift: 14 },
    panelSide: 'left',
    presenterNote:
      'Thank Prof. Billign Solomon and the audience. Invite questions about the equations, experimental findings, or the 3D SIT Administration Building resonance model.',
  },
];

export type AdminCameraAngle = 'front' | 'rear' | 'cantilever' | 'aerial';

// Relative to SIT Admin Building world anchor [-106, 0, -18]
export const ADMIN_CAMERA_ANGLES: Record<AdminCameraAngle, { label: string; spec: CameraSpec }> = {
  front: {
    label: 'Front Gate',
    spec: { position: [-110.0, 9.2, 16.5], target: [-101.0, 6.2, -18.0], fov: 46, arcLift: 6 },
  },
  rear: {
    label: 'Sunset Rear',
    spec: { position: [-104.0, 7.8, -48.5], target: [-109.0, 6.8, -18.0], fov: 46, arcLift: 8 },
  },
  cantilever: {
    label: 'Cantilever',
    spec: { position: [-131.5, 4.8, -6.0], target: [-117.5, 5.8, -18.0], fov: 48, arcLift: 5 },
  },
  aerial: {
    label: 'Aerial',
    spec: { position: [-82.0, 29.0, 22.0], target: [-108.0, 5.0, -18.0], fov: 48, arcLift: 10 },
  },
};

export const WORLD_OVERVIEW_CAMERA: CameraSpec = {
  position: [-14, 96, 62],
  target: [-16, 0, -44],
  fov: 52,
  arcLift: 12,
};
