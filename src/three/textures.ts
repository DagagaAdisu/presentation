import * as THREE from 'three';

export interface ProceduralTextures {
  floorColor: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  buildingFacade: THREE.CanvasTexture;
  brushedBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  phoneScreenCanvas: HTMLCanvasElement;
  phoneScreenCtx: CanvasRenderingContext2D;
  phoneScreenTexture: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Architectural Observatory Floor Grid (SIT petrol teal + crisp hairline tangent rings)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  fCtx.fillStyle = '#09252B';
  fCtx.fillRect(0, 0, 512, 512);

  // Subtle tonal quadrant shading
  fCtx.fillStyle = '#0A2930';
  fCtx.fillRect(0, 0, 256, 256);
  fCtx.fillRect(256, 256, 256, 256);

  // Fine sub-grid lines
  fCtx.strokeStyle = 'rgba(130, 185, 192, 0.08)';
  fCtx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 512);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(512, i);
    fCtx.stroke();
  }

  // Major crosshairs
  fCtx.strokeStyle = 'rgba(180, 215, 220, 0.16)';
  fCtx.lineWidth = 2;
  fCtx.strokeRect(0, 0, 512, 512);
  fCtx.beginPath();
  fCtx.moveTo(256, 0);
  fCtx.lineTo(256, 512);
  fCtx.moveTo(0, 256);
  fCtx.lineTo(512, 256);
  fCtx.stroke();

  // Tiny orange coordinate intersections
  fCtx.fillStyle = 'rgba(255, 90, 31, 0.45)';
  fCtx.fillRect(253, 253, 6, 6);

  const floorColor = new THREE.CanvasTexture(floorCanvas);
  floorColor.colorSpace = THREE.SRGBColorSpace;
  floorColor.wrapS = THREE.RepeatWrapping;
  floorColor.wrapT = THREE.RepeatWrapping;
  floorColor.repeat.set(22, 22);
  floorColor.anisotropy = maxAnisotropy;

  // 2. Floor roughness data map (linear space)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#9E9E9E';
  rCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#6A6A6A';
  rCtx.fillRect(0, 0, 128, 128);
  rCtx.fillRect(128, 128, 128, 128);
  rCtx.strokeStyle = '#D5D5D5';
  rCtx.lineWidth = 3;
  rCtx.strokeRect(0, 0, 256, 256);
  const floorRoughness = new THREE.CanvasTexture(roughCanvas);
  floorRoughness.wrapS = THREE.RepeatWrapping;
  floorRoughness.wrapT = THREE.RepeatWrapping;
  floorRoughness.repeat.set(22, 22);
  floorRoughness.anisotropy = maxAnisotropy;

  // 3. Architectural Building Window Facade for Shake-Table City
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#D6DFDF';
  bCtx.fillRect(0, 0, 256, 512);
  // Subtle concrete horizontal bands
  for (let y = 0; y < 512; y += 32) {
    bCtx.fillStyle = '#BDCACA';
    bCtx.fillRect(0, y, 256, 4);
    for (let x = 14; x < 242; x += 34) {
      const lit = (x * 13 + y * 7) % 11 === 0;
      bCtx.fillStyle = lit ? '#FF7A47' : '#133A42';
      bCtx.fillRect(x, y + 9, 20, 16);
      bCtx.fillStyle = 'rgba(255,255,255,0.14)';
      bCtx.fillRect(x, y + 9, 20, 4);
    }
  }
  const buildingFacade = new THREE.CanvasTexture(bCanvas);
  buildingFacade.colorSpace = THREE.SRGBColorSpace;
  buildingFacade.wrapS = THREE.RepeatWrapping;
  buildingFacade.wrapT = THREE.RepeatWrapping;
  buildingFacade.anisotropy = maxAnisotropy;

  // 4. Brushed metal linear bump texture
  const mCanvas = document.createElement('canvas');
  mCanvas.width = 256;
  mCanvas.height = 256;
  const mCtx = mCanvas.getContext('2d')!;
  mCtx.fillStyle = '#808080';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 110 + ((y * 37) % 36);
    mCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    mCtx.fillRect(0, y, 256, 1);
  }
  const brushedBump = new THREE.CanvasTexture(mCanvas);
  brushedBump.wrapS = THREE.RepeatWrapping;
  brushedBump.wrapT = THREE.RepeatWrapping;
  brushedBump.anisotropy = maxAnisotropy;

  // 5. Soft radial contact shadow decal
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 10, 14, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 10, 14, 0.28)');
  grad.addColorStop(1, 'rgba(0, 10, 14, 0.0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(sCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 6. Dynamic live smartphone screen canvas texture
  const phoneScreenCanvas = document.createElement('canvas');
  phoneScreenCanvas.width = 512;
  phoneScreenCanvas.height = 1024;
  const phoneScreenCtx = phoneScreenCanvas.getContext('2d')!;
  const phoneScreenTexture = new THREE.CanvasTexture(phoneScreenCanvas);
  phoneScreenTexture.colorSpace = THREE.SRGBColorSpace;
  phoneScreenTexture.anisotropy = maxAnisotropy;
  updatePhoneScreen(phoneScreenCtx, 0, 0.08, 5, false);
  phoneScreenTexture.needsUpdate = true;

  return {
    floorColor,
    floorRoughness,
    buildingFacade,
    brushedBump,
    contactShadow,
    phoneScreenCanvas,
    phoneScreenCtx,
    phoneScreenTexture,
    dispose: () => {
      floorColor.dispose();
      floorRoughness.dispose();
      buildingFacade.dispose();
      brushedBump.dispose();
      contactShadow.dispose();
      phoneScreenTexture.dispose();
    },
  };
}

/**
 * Redraws the 3D smartphone screen with a live SIT Seismometer UI
 * (strictly honoring the project's warm charcoal + crisp white + vermilion orange palette — no green/blue!).
 */
export function updatePhoneScreen(
  ctx: CanvasRenderingContext2D,
  time: number,
  pgaG: number,
  mmiLevel: number,
  isSimulating: boolean
): void {
  const w = 512;
  const h = 1024;
  ctx.fillStyle = '#121213';
  ctx.fillRect(0, 0, w, h);

  // Subtle top bar
  ctx.fillStyle = '#A8A8AD';
  ctx.font = '600 22px "DM Sans", sans-serif';
  ctx.fillText(isSimulating ? 'SIMULATING' : 'LISTENING · 50 Hz', 38, 66);

  ctx.fillStyle = '#FF5A1F';
  ctx.fillRect(w - 110, 46, 72, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 14px "DM Sans", sans-serif';
  ctx.fillText('LIVE', w - 90, 63);

  // Waveform box
  const chartX = 34;
  const chartY = 120;
  const chartW = w - 68;
  const chartH = 380;
  ctx.fillStyle = '#1B1B1D';
  ctx.fillRect(chartX, chartY, chartW, chartH);
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 2;
  ctx.strokeRect(chartX, chartY, chartW, chartH);

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gy = chartY + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(chartX, gy);
    ctx.lineTo(chartX + chartW, gy);
    ctx.stroke();
  }

  // Live waveform stroke
  const ampScale = Math.min(1, 0.14 + pgaG * 1.15);
  const midY = chartY + chartH / 2;
  ctx.strokeStyle = '#FF5A1F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let px = 0; px <= chartW; px += 4) {
    const norm = px / chartW;
    const env = Math.sin(norm * Math.PI);
    const wave =
      Math.sin(norm * 24 - time * 9.5) * 0.65 +
      Math.sin(norm * 53 - time * 14.2) * 0.35;
    const y = midY + wave * env * (chartH * 0.44 * ampScale);
    if (px === 0) ctx.moveTo(chartX + px, y);
    else ctx.lineTo(chartX + px, y);
  }
  ctx.stroke();

  // Current big reading
  ctx.fillStyle = '#8F8F95';
  ctx.font = '500 22px "DM Sans", sans-serif';
  ctx.fillText('CURRENT ACCELERATION', 38, 578);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 108px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${pgaG.toFixed(3)}`, 34, 692);
  ctx.fillStyle = '#FF5A1F';
  ctx.font = '600 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('g', 360, 692);

  // Two bottom tiles (Peak PGA & Intensity MMI)
  ctx.fillStyle = '#1B1B1D';
  ctx.fillRect(34, 748, 212, 168);
  ctx.fillRect(266, 748, 212, 168);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeRect(34, 748, 212, 168);
  ctx.strokeRect(266, 748, 212, 168);

  ctx.fillStyle = '#8F8F95';
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillText('PEAK PGA', 56, 796);
  ctx.fillText('INTENSITY', 288, 796);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${Math.max(pgaG, 0.042).toFixed(2)} g`, 56, 868);
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  ctx.fillStyle = '#FF5A1F';
  ctx.fillText(`MMI ${romans[Math.min(11, Math.max(0, Math.round(mmiLevel) - 1))]}`, 288, 868);

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('SIT SEISMOMETER · ANDROID', 38, 974);
}
