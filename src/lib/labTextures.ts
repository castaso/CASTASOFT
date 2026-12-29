import * as THREE from 'three';

/**
 * High-resolution procedural PBR CanvasTexture generators for the architectural
 * research laboratory — creating crisp, photorealistic concrete, brushed steel,
 * exterior daylight campus, server racks, and translucent neural-network glass panels.
 */

export function createConcreteFloorTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 1024;

  // Albedo canvas (polished pale warm-cool architectural concrete with subtle mottling & joints)
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0, '#dcdfe3');
  baseGrad.addColorStop(0.5, '#d2d5da');
  baseGrad.addColorStop(1, '#c7cbd1');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle multi-scale concrete mottling & trowel clouding
  let seed = 4219;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 650; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 18 + rnd() * 95;
    const dark = rnd() > 0.48;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const alpha = 0.015 + rnd() * 0.032;
    g.addColorStop(0, dark ? `rgba(148,154,164,${alpha})` : `rgba(248,250,252,${alpha})`);
    g.addColorStop(1, 'rgba(200,205,212,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine mineral micro-grain
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 7;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(imgData, 0, 0);

  // Subtle architectural expansion seams
  ctx.strokeStyle = 'rgba(130, 136, 146, 0.22)';
  ctx.lineWidth = 1.5;
  for (let gx = 256; gx < w; gx += 256) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 256; gy < h; gy += 256) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Roughness canvas (semi-polished satin concrete reflecting windows & ceiling strips)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512;
  rCanvas.height = 512;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#5a5a5a';
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const rad = 12 + rnd() * 58;
    const v = Math.floor(65 + rnd() * 55);
    const rg = rCtx.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, `rgba(${v},${v},${v},0.22)`);
    rg.addColorStop(1, 'rgba(90,90,90,0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.5, 5.0);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.5, 5.0);

  return { map, roughnessMap };
}

/**
 * Generates crisp diagonal window-frame sunlight & soft architectural shadow map
 * projected across the concrete lab floor from the left floor-to-ceiling windows.
 */
export function createFloorSunCausticsTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Soft diffused sunlight shafts streaming diagonally from left windows across floor
  ctx.save();
  ctx.filter = 'blur(14px)';

  const bands = [
    { y: 120, height: 115, alpha: 0.38 },
    { y: 270, height: 125, alpha: 0.44 },
    { y: 430, height: 135, alpha: 0.46 },
    { y: 605, height: 145, alpha: 0.42 },
    { y: 785, height: 130, alpha: 0.34 },
  ];

  for (const b of bands) {
    const grad = ctx.createLinearGradient(0, b.y, w * 0.78, b.y + 110);
    grad.addColorStop(0, `rgba(255, 253, 248, ${b.alpha})`);
    grad.addColorStop(0.55, `rgba(248, 250, 254, ${b.alpha * 0.72})`);
    grad.addColorStop(1, 'rgba(245, 248, 252, 0)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, b.y);
    ctx.lineTo(w * 0.78, b.y + 95);
    ctx.lineTo(w * 0.78, b.y + 95 + b.height);
    ctx.lineTo(0, b.y + b.height);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle horizontal mullion shadow bars cutting across the sunlit bands
  ctx.globalCompositeOperation = 'destination-out';
  ctx.filter = 'blur(8px)';
  for (let x = 150; x < w * 0.72; x += 175) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(x, 0, 14, h);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an airy, photorealistic exterior modern glass campus & sunlit trees backdrop
 * seen through the left floor-to-ceiling windows (exact palette of reference image!).
 */
export function createExteriorCampusTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Overcast bright architectural daylight sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#eef3f8');
  sky.addColorStop(0.45, '#e3ebf3');
  sky.addColorStop(1, '#d4dde7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Adjacent modern glass & concrete research campus building (visible outside left windows)
  ctx.fillStyle = '#c8d1db';
  ctx.fillRect(40, 140, 420, 620);
  ctx.fillStyle = '#d8e0e8';
  ctx.fillRect(420, 210, 460, 550);

  // Exterior building window grid reflections
  for (let row = 0; row < 7; row++) {
    const wy = 165 + row * 78;
    for (let col = 0; col < 5; col++) {
      const wx = 58 + col * 76;
      const g = ctx.createLinearGradient(wx, wy, wx + 62, wy + 58);
      g.addColorStop(0, '#b9c7d6');
      g.addColorStop(0.5, '#dae4ee');
      g.addColorStop(1, '#9fb0c2');
      ctx.fillStyle = g;
      ctx.fillRect(wx, wy, 64, 56);
    }
  }
  for (let row = 0; row < 6; row++) {
    const wy = 235 + row * 74;
    for (let col = 0; col < 5; col++) {
      const wx = 445 + col * 82;
      ctx.fillStyle = 'rgba(176, 192, 208, 0.75)';
      ctx.fillRect(wx, wy, 68, 52);
    }
  }

  // Sunlit exterior courtyard concrete walkway
  const ground = ctx.createLinearGradient(0, 720, 0, h);
  ground.addColorStop(0, '#cfd5dc');
  ground.addColorStop(1, '#bcc3cc');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 720, w, h - 720);

  // Soft sunlit ornamental trees & courtyard greenery (soft sage & sunlit olive greens)
  let seed = 8831;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Tree trunks
  const trees = [
    { x: 255, baseY: 775, topY: 310, spread: 145 },
    { x: 545, baseY: 755, topY: 380, spread: 120 },
    { x: 785, baseY: 745, topY: 430, spread: 105 },
  ];

  for (const t of trees) {
    ctx.strokeStyle = 'rgba(104, 102, 96, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(t.x, t.baseY);
    ctx.lineTo(t.x - 4, t.topY + 120);
    ctx.stroke();

    // Soft airy sunlit leaf clusters
    for (let i = 0; i < 160; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = Math.pow(rnd(), 0.7) * t.spread;
      const lx = t.x + Math.cos(ang) * rad * 0.9;
      const ly = t.topY + 115 + Math.sin(ang) * rad * 1.15;
      const r = 10 + rnd() * 24;
      const light = rnd();
      ctx.fillStyle =
        light > 0.62
          ? 'rgba(182, 198, 165, 0.42)'
          : light > 0.28
          ? 'rgba(148, 168, 134, 0.45)'
          : 'rgba(116, 136, 106, 0.42)';
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ornamental courtyard grasses along bottom strip
  for (let i = 0; i < 240; i++) {
    const gx = rnd() * w;
    const gy = 720 + rnd() * 115;
    const gr = 14 + rnd() * 28;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(176, 184, 152, 0.45)' : 'rgba(148, 160, 128, 0.42)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, gr, gr * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Diffused daylight atmospheric wash over exterior (matches airy brightness of reference)
  const haze = ctx.createRadialGradient(w * 0.25, h * 0.15, 20, w * 0.35, h * 0.35, w * 0.85);
  haze.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
  haze.addColorStop(0.5, 'rgba(244, 248, 252, 0.22)');
  haze.addColorStop(1, 'rgba(235, 241, 247, 0.08)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates vertical brushed stainless steel texture for the architectural left-center column.
 */
export function createBrushedSteelTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, '#7c828c');
  grad.addColorStop(0.22, '#cfd5dd');
  grad.addColorStop(0.36, '#f4f7fb');
  grad.addColorStop(0.50, '#9fa6b0');
  grad.addColorStop(0.68, '#6f757f');
  grad.addColorStop(0.84, '#b8bfc9');
  grad.addColorStop(1.0, '#7c828c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal brushed-metal micro-streaks
  let seed = 1091;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < h; y += 2) {
    const a = 0.02 + rnd() * 0.05;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(40,45,52,${a})`;
    ctx.fillRect(0, y, w, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates dark high-tech server rack front face texture with perforated mesh
 * and crisp cool blue/white status LED telemetry indicators.
 */
export function createServerRackTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 512;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const eCtx = eCanvas.getContext('2d')!;

  ctx.fillStyle = '#151920';
  ctx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Outer rack frame
  ctx.strokeStyle = '#29303b';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  let seed = 7731;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 18 server blades (2U slots)
  for (let u = 0; u < 18; u++) {
    const y = 20 + u * 26;
    ctx.fillStyle = u % 2 === 0 ? '#1c222b' : '#181d25';
    ctx.fillRect(16, y, w - 32, 21);

    // Subtle vent perforations
    ctx.fillStyle = '#0f1318';
    for (let vx = 24; vx < w - 70; vx += 8) {
      ctx.fillRect(vx, y + 5, 4, 11);
    }

    // Cool cyan/blue & crisp white status LEDs
    for (let l = 0; l < 4; l++) {
      if (rnd() > 0.25) {
        const lx = w - 62 + l * 10;
        const ly = y + 8;
        const isCyan = rnd() > 0.3;
        const col = isCyan ? '#58c7ff' : '#dceeff';
        ctx.fillStyle = col;
        ctx.fillRect(lx, ly, 4, 4);
        eCtx.fillStyle = col;
        eCtx.fillRect(lx - 1, ly - 1, 6, 6);
      }
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

/**
 * Generates an ultra-crisp translucent frosted-glass Neural Network Hologram Panel texture
 * matching the signature floating architectural glass displays in the reference image.
 */
export function createNeuralGlassTexture(variant: 'left' | 'right' | 'mid'): THREE.CanvasTexture {
  const w = 1024;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Subtle translucent glass body fill with diagonal specular sheen
  const glassGrad = ctx.createLinearGradient(0, 0, w, h);
  glassGrad.addColorStop(0, 'rgba(225, 240, 248, 0.22)');
  glassGrad.addColorStop(0.35, 'rgba(205, 226, 236, 0.11)');
  glassGrad.addColorStop(0.52, 'rgba(255, 255, 255, 0.24)');
  glassGrad.addColorStop(0.75, 'rgba(195, 218, 230, 0.10)');
  glassGrad.addColorStop(1, 'rgba(215, 235, 245, 0.20)');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(6, 6, w - 12, h - 12);

  // Crisp tempered glass bevel edge (cyan-tinted edge refraction like real architectural glass)
  ctx.strokeStyle = 'rgba(165, 212, 224, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Layered neural network topology matching the reference image's exact node diagrams!
  const layers =
    variant === 'left'
      ? [4, 6, 7, 6, 4]
      : variant === 'right'
      ? [3, 6, 7, 6, 5, 3]
      : [3, 5, 6, 5, 3];

  const padX = variant === 'mid' ? 170 : 145;
  const padY = variant === 'mid' ? 140 : 120;
  const spanX = w - padX * 2;
  const spanY = h - padY * 2 - (variant === 'left' ? 50 : 0);

  const nodeCoords: { x: number; y: number }[][] = [];
  for (let l = 0; l < layers.length; l++) {
    const count = layers[l];
    const x = padX + (spanX * l) / (layers.length - 1);
    const col: { x: number; y: number }[] = [];
    for (let n = 0; n < count; n++) {
      const y =
        padY +
        (count === 1 ? spanY * 0.5 : (spanY * n) / (count - 1)) +
        (variant === 'left' ? 0 : 10);
      col.push({ x, y });
    }
    nodeCoords.push(col);
  }

  // Draw crisp translucent synaptic connection edges
  ctx.lineWidth = variant === 'mid' ? 1.4 : 1.8;
  for (let l = 0; l < nodeCoords.length - 1; l++) {
    const cur = nodeCoords[l];
    const nxt = nodeCoords[l + 1];
    for (let i = 0; i < cur.length; i++) {
      for (let j = 0; j < nxt.length; j++) {
        const dist = Math.abs(i / cur.length - j / nxt.length);
        const alpha = Math.max(0.12, 0.56 - dist * 0.42);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(cur[i].x, cur[i].y);
        ctx.lineTo(nxt[j].x, nxt[j].y);
        ctx.stroke();
      }
    }
  }

  // Draw luminous crisp neural nodes with subtle concentric rings
  for (let l = 0; l < nodeCoords.length; l++) {
    for (const pt of nodeCoords[l]) {
      const glow = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, 20);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      glow.addColorStop(0.35, 'rgba(230, 245, 255, 0.45)');
      glow.addColorStop(1, 'rgba(220, 240, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, variant === 'mid' ? 5.5 : 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Minimalist diagnostic HUD annotations matching reference image panels
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.font = '500 16px monospace';

  if (variant === 'left') {
    ctx.fillText('NEURAL TOPOLOGY // 04', 42, 48);
    // 3 subtle circular diagnostic gauges in bottom-left just like reference!
    for (let k = 0; k < 3; k++) {
      const cx = 78 + k * 66;
      const cy = h - 78;
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.86)';
      ctx.beginPath();
      ctx.arc(cx, cy, 22, -Math.PI * 0.5, -Math.PI * 0.5 + (0.55 + k * 0.16) * Math.PI * 2);
      ctx.stroke();
    }
  } else if (variant === 'right') {
    ctx.fillText('SYS // LATENT GRAPH', 44, 48);
    // Subtle waveform & telemetry bars at bottom-left of right glass panel
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    for (let x = 44; x < 260; x += 6) {
      const y = h - 74 + Math.sin(x * 0.09) * 14 + Math.cos(x * 0.21) * 7;
      if (x === 44) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Small vertical bar indicators on bottom-right
    for (let b = 0; b < 8; b++) {
      const bh = 16 + ((b * 19) % 34);
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.fillRect(w - 170 + b * 16, h - 52 - bh, 9, bh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
