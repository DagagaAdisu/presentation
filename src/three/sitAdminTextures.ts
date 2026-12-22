import * as THREE from 'three';

export interface SitAdminTextures {
  terracottaConcrete: THREE.CanvasTexture;
  curtainGlassFront: THREE.CanvasTexture;
  curtainGlassFrontEmissive: THREE.CanvasTexture;
  louverRearFacade: THREE.CanvasTexture;
  cobblestone: THREE.CanvasTexture;
  lawn: THREE.CanvasTexture;
  gateStone: THREE.CanvasTexture;
  fenceLogoPanel: THREE.CanvasTexture;
  rooftopSign: THREE.CanvasTexture;
  gateSign: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates all 100% procedural textures inspired directly by the two SIT Administration
 * Building photographs (sunset wavy louver facade + illuminated night front curtain wall).
 */
export function createSitAdminTextures(maxAnisotropy: number): SitAdminTextures {
  // 1. Terracotta-red monolithic architectural concrete cladding (smooth precast panels, NO blockets!)
  const tcCanvas = document.createElement('canvas');
  tcCanvas.width = 512;
  tcCanvas.height = 512;
  const tc = tcCanvas.getContext('2d')!;
  tc.fillStyle = '#B8472E';
  tc.fillRect(0, 0, 512, 512);

  // Subtle architectural formwork panel variation
  for (let py = 0; py < 4; py++) {
    for (let px = 0; px < 4; px++) {
      const shade = ((px * 7 + py * 13) % 5) * 4 - 8;
      tc.fillStyle = `rgb(${184 + shade}, ${71 + Math.round(shade * 0.6)}, ${46 + Math.round(shade * 0.5)})`;
      tc.fillRect(px * 128 + 2, py * 128 + 2, 124, 124);
    }
  }
  // Fine subtle aggregate grain
  for (let i = 0; i < 1600; i++) {
    const gx = (i * 97) % 512;
    const gy = (i * 193) % 512;
    tc.fillStyle = i % 2 === 0 ? 'rgba(255,220,200,0.04)' : 'rgba(60,18,10,0.05)';
    tc.fillRect(gx, gy, 2, 2);
  }
  // Subtle crisp expansion joints (architectural cast concrete)
  tc.strokeStyle = 'rgba(72, 22, 14, 0.35)';
  tc.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    tc.beginPath();
    tc.moveTo(i, 0);
    tc.lineTo(i, 512);
    tc.moveTo(0, i);
    tc.lineTo(512, i);
    tc.stroke();
  }
  const terracottaConcrete = new THREE.CanvasTexture(tcCanvas);
  terracottaConcrete.colorSpace = THREE.SRGBColorSpace;
  terracottaConcrete.wrapS = THREE.RepeatWrapping;
  terracottaConcrete.wrapT = THREE.RepeatWrapping;
  terracottaConcrete.anisotropy = maxAnisotropy;

  // 2. Iconic Curved Front Curtain Wall (Photo 2 — glowing teal/cyan office bays & dark mullions)
  const cgCanvas = document.createElement('canvas');
  cgCanvas.width = 1024;
  cgCanvas.height = 512;
  const cg = cgCanvas.getContext('2d')!;
  cg.fillStyle = '#0D262D';
  cg.fillRect(0, 0, 1024, 512);

  const cgEmCanvas = document.createElement('canvas');
  cgEmCanvas.width = 1024;
  cgEmCanvas.height = 512;
  const cge = cgEmCanvas.getContext('2d')!;
  cge.fillStyle = '#000000';
  cge.fillRect(0, 0, 1024, 512);

  const floors = 5;
  const bays = 26;
  const fh = 512 / floors;
  const bw = 1024 / bays;

  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    // Concrete floor slab spandrel band
    cg.fillStyle = '#08181D';
    cg.fillRect(0, y, 1024, 18);

    for (let b = 0; b < bays; b++) {
      const x = b * bw;
      const hash = (b * 31 + f * 17) % 13;
      const litStrength = hash === 0 ? 0.1 : hash < 4 ? 0.92 : hash < 9 ? 0.62 : 0.34;
      const isWarm = hash === 5;

      // Glass pane base gradient
      const grad = cg.createLinearGradient(x, y + 18, x, y + fh - 4);
      if (isWarm) {
        grad.addColorStop(0, `rgba(225, 240, 232, ${0.45 + litStrength * 0.4})`);
        grad.addColorStop(1, `rgba(110, 155, 148, ${0.35 + litStrength * 0.4})`);
      } else {
        grad.addColorStop(0, `rgba(130, 224, 232, ${0.28 + litStrength * 0.52})`);
        grad.addColorStop(0.65, `rgba(42, 138, 152, ${0.3 + litStrength * 0.45})`);
        grad.addColorStop(1, `rgba(16, 62, 74, 0.85)`);
      }
      cg.fillStyle = grad;
      cg.fillRect(x + 2, y + 19, bw - 4, fh - 23);

      // Emissive office interior light map (for dramatic night glow!)
      if (litStrength > 0.25) {
        const eGrad = cge.createLinearGradient(x, y + 18, x, y + fh - 4);
        const a = Math.min(0.95, litStrength * 0.9);
        if (isWarm) {
          eGrad.addColorStop(0, `rgba(245, 222, 180, ${a})`);
          eGrad.addColorStop(1, `rgba(90, 125, 118, ${a * 0.45})`);
        } else {
          eGrad.addColorStop(0, `rgba(125, 228, 236, ${a})`);
          eGrad.addColorStop(0.55, `rgba(54, 158, 172, ${a * 0.72})`);
          eGrad.addColorStop(1, `rgba(18, 60, 72, ${a * 0.25})`);
        }
        cge.fillStyle = eGrad;
        cge.fillRect(x + 3, y + 20, bw - 6, fh - 25);

        // Subtle interior ceiling strip lights
        cge.fillStyle = `rgba(235, 255, 255, ${a * 0.8})`;
        cge.fillRect(x + 6, y + 24, bw - 12, 4);
      }

      // Interior desk silhouette hint
      cg.fillStyle = 'rgba(8, 26, 32, 0.45)';
      cg.fillRect(x + 3, y + fh - 20, bw - 6, 16);

      // Vertical mullion
      cg.fillStyle = '#071418';
      cg.fillRect(x, y, 3, fh);
    }
    // Horizontal mid-transom bar
    cg.fillStyle = 'rgba(7, 20, 24, 0.75)';
    cg.fillRect(0, y + fh * 0.56, 1024, 2.5);
  }

  const curtainGlassFront = new THREE.CanvasTexture(cgCanvas);
  curtainGlassFront.colorSpace = THREE.SRGBColorSpace;
  curtainGlassFront.anisotropy = maxAnisotropy;

  const curtainGlassFrontEmissive = new THREE.CanvasTexture(cgEmCanvas);
  curtainGlassFrontEmissive.colorSpace = THREE.SRGBColorSpace;
  curtainGlassFrontEmissive.anisotropy = maxAnisotropy;

  // 3. Rear Facade Wavy Parametric Louver Screen over Mirror Glass (Photo 1!)
  const lvCanvas = document.createElement('canvas');
  lvCanvas.width = 1024;
  lvCanvas.height = 512;
  const lv = lvCanvas.getContext('2d')!;

  // Reflective sunset-warmed silver/sky glass base grid
  const skyGrad = lv.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0, '#5A768C');
  skyGrad.addColorStop(0.55, '#C4A28B');
  skyGrad.addColorStop(1, '#E6AD6B');
  lv.fillStyle = skyGrad;
  lv.fillRect(0, 0, 1024, 512);

  // Crisp curtain-wall grid lines
  lv.strokeStyle = 'rgba(22, 32, 38, 0.55)';
  lv.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 32) {
    lv.beginPath();
    lv.moveTo(x, 0);
    lv.lineTo(x, 512);
    lv.stroke();
  }
  for (let y = 0; y <= 512; y += 36) {
    lv.beginPath();
    lv.moveTo(0, y);
    lv.lineTo(1024, y);
    lv.stroke();
  }

  // Sweeping sinusoidal charcoal-bronze horizontal louvers (exact sculptural wave from Photo 1!)
  const numLouvers = 36;
  for (let row = 0; row < numLouvers; row++) {
    const ry = 18 + (row / numLouvers) * 476;
    const normY = row / numLouvers; // 0 = top, 1 = bottom
    lv.fillStyle = '#1B1D22';
    for (let seg = 0; seg < 64; seg++) {
      const sx = (seg / 64) * 1024;
      const u = seg / 64;
      // Sculptural double-crest wave threshold opening lower windows
      const waveTop =
        0.58 +
        0.24 * Math.sin(u * Math.PI * 2.2 + 0.5) -
        0.16 * Math.cos(u * Math.PI * 4.2);
      if (normY < waveTop) {
        lv.fillRect(sx, ry, 17, 7);
        lv.fillStyle = 'rgba(255,210,165,0.18)';
        lv.fillRect(sx, ry + 7, 17, 2);
        lv.fillStyle = '#1B1D22';
      }
    }
  }
  const louverRearFacade = new THREE.CanvasTexture(lvCanvas);
  louverRearFacade.colorSpace = THREE.SRGBColorSpace;
  louverRearFacade.anisotropy = maxAnisotropy;

  // 4. Cobblestone Driveway Pavers (Photo 2 foreground)
  const cbCanvas = document.createElement('canvas');
  cbCanvas.width = 512;
  cbCanvas.height = 512;
  const cb = cbCanvas.getContext('2d')!;
  cb.fillStyle = '#1F2329';
  cb.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 17; col++) {
      const x = col * 32 + offset;
      const y = row * 32;
      const v = 52 + ((row * 17 + col * 29) % 24);
      cb.fillStyle = `rgb(${v}, ${v + 2}, ${v + 6})`;
      cb.fillRect(x + 2, y + 2, 28, 28);
      cb.fillStyle = 'rgba(255,255,255,0.06)';
      cb.fillRect(x + 2, y + 2, 28, 4);
    }
  }
  const cobblestone = new THREE.CanvasTexture(cbCanvas);
  cobblestone.colorSpace = THREE.SRGBColorSpace;
  cobblestone.wrapS = THREE.RepeatWrapping;
  cobblestone.wrapT = THREE.RepeatWrapping;
  cobblestone.repeat.set(16, 4);
  cobblestone.anisotropy = maxAnisotropy;

  // 5. Lush Trimmed Campus Lawn
  const lnCanvas = document.createElement('canvas');
  lnCanvas.width = 256;
  lnCanvas.height = 256;
  const ln = lnCanvas.getContext('2d')!;
  ln.fillStyle = '#2B4B24';
  ln.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const gx = (i * 53) % 256;
    const gy = (i * 101) % 256;
    ln.fillStyle = i % 3 === 0 ? '#3E6530' : '#213B1C';
    ln.fillRect(gx, gy, 3, 5);
  }
  const lawn = new THREE.CanvasTexture(lnCanvas);
  lawn.colorSpace = THREE.SRGBColorSpace;
  lawn.wrapS = THREE.RepeatWrapping;
  lawn.wrapT = THREE.RepeatWrapping;
  lawn.repeat.set(10, 8);
  lawn.anisotropy = maxAnisotropy;

  // 6. Stacked Stone Entrance Gatehouse Texture (Photo 2 right!)
  const gsCanvas = document.createElement('canvas');
  gsCanvas.width = 512;
  gsCanvas.height = 256;
  const gs = gsCanvas.getContext('2d')!;
  gs.fillStyle = '#4A3E33';
  gs.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 10; row++) {
    let x = 0;
    const y = row * 26;
    while (x < 512) {
      const w = 36 + ((row * 19 + x) % 42);
      const tone = 68 + ((row * 23 + x * 7) % 46);
      gs.fillStyle = `rgb(${tone + 18}, ${tone + 6}, ${tone - 10})`;
      gs.fillRect(x + 1, y + 1, w - 2, 24);
      x += w;
    }
  }
  const gateStone = new THREE.CanvasTexture(gsCanvas);
  gateStone.colorSpace = THREE.SRGBColorSpace;
  gateStone.wrapS = THREE.RepeatWrapping;
  gateStone.wrapT = THREE.RepeatWrapping;
  gateStone.anisotropy = maxAnisotropy;

  // 7. Blue Illuminated Fence Decorative SIT Starburst Panel (Photo 2 left!)
  const fpCanvas = document.createElement('canvas');
  fpCanvas.width = 256;
  fpCanvas.height = 512;
  const fp = fpCanvas.getContext('2d')!;
  const fpGrad = fp.createLinearGradient(0, 0, 0, 512);
  fpGrad.addColorStop(0, '#1B3A7A');
  fpGrad.addColorStop(1, '#2D1D5E');
  fp.fillStyle = fpGrad;
  fp.fillRect(0, 0, 256, 512);
  // Central glowing SIT starburst lotus
  fp.save();
  fp.translate(128, 256);
  fp.fillStyle = '#E8F7FF';
  for (let a = -2; a <= 2; a++) {
    fp.save();
    fp.rotate(a * 0.42);
    fp.beginPath();
    fp.ellipse(0, -34, 13, 34, 0, 0, Math.PI * 2);
    fp.fill();
    fp.restore();
  }
  fp.restore();
  const fenceLogoPanel = new THREE.CanvasTexture(fpCanvas);
  fenceLogoPanel.colorSpace = THREE.SRGBColorSpace;

  // 8. Rooftop Illuminated SIT Logo Sign (Photo 1 & 2 crown!)
  const rsCanvas = document.createElement('canvas');
  rsCanvas.width = 512;
  rsCanvas.height = 192;
  const rs = rsCanvas.getContext('2d')!;
  rs.clearRect(0, 0, 512, 192);
  // Starburst petals
  rs.save();
  rs.translate(125, 118);
  rs.fillStyle = '#FFFFFF';
  for (let a = -2; a <= 2; a++) {
    rs.save();
    rs.rotate(a * 0.45);
    rs.beginPath();
    rs.ellipse(0, -36, 14, 34, 0, 0, Math.PI * 2);
    rs.fill();
    rs.restore();
  }
  rs.restore();
  rs.fillStyle = '#FFFFFF';
  rs.font = '800 118px "Plus Jakarta Sans", sans-serif';
  rs.textBaseline = 'middle';
  rs.fillText('SIT', 218, 102);
  const rooftopSign = new THREE.CanvasTexture(rsCanvas);
  rooftopSign.colorSpace = THREE.SRGBColorSpace;
  rooftopSign.anisotropy = maxAnisotropy;

  // 9. Gatehouse Gold Sign
  const gtCanvas = document.createElement('canvas');
  gtCanvas.width = 512;
  gtCanvas.height = 192;
  const gt = gtCanvas.getContext('2d')!;
  gt.fillStyle = '#24201C';
  gt.fillRect(0, 0, 512, 192);
  gt.fillStyle = '#E5C38A';
  gt.font = '800 92px "Plus Jakarta Sans", sans-serif';
  gt.textAlign = 'center';
  gt.textBaseline = 'middle';
  gt.fillText('SIT', 256, 86);
  gt.font = '500 18px "DM Sans", sans-serif';
  gt.fillStyle = '#C9A874';
  gt.fillText('SHAGGAR INSTITUTE OF TECHNOLOGY', 256, 146);
  const gateSign = new THREE.CanvasTexture(gtCanvas);
  gateSign.colorSpace = THREE.SRGBColorSpace;

  return {
    terracottaConcrete,
    curtainGlassFront,
    curtainGlassFrontEmissive,
    louverRearFacade,
    cobblestone,
    lawn,
    gateStone,
    fenceLogoPanel,
    rooftopSign,
    gateSign,
    dispose: () => {
      terracottaConcrete.dispose();
      curtainGlassFront.dispose();
      curtainGlassFrontEmissive.dispose();
      louverRearFacade.dispose();
      cobblestone.dispose();
      lawn.dispose();
      gateStone.dispose();
      fenceLogoPanel.dispose();
      rooftopSign.dispose();
      gateSign.dispose();
    },
  };
}
