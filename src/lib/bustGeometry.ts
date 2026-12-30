export interface BustParticleData {
  count: number;
  textureSize: number;
  /** RGBA Float32: xyz = local rest position, w = headInfluence (0..1) */
  homePositions: Float32Array;
  /** RGBA Float32: xyz = local rest surface normal, w = ao */
  homeNormals: Float32Array;
  /** RGBA Float32: x = sizeScale, y = seed, z = layerType (0=core, 0.5=subsurface, 1=halo), w = ao */
  particleMeta: Float32Array;
  /** Neck pivot point in local bust space */
  neckPivot: [number, number, number];
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0.0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function sdEllipsoid(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number
): number {
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  const k0 = Math.sqrt(
    (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) + (dz * dz) / (rz * rz)
  );
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.sqrt(
    (dx * dx) / (rx * rx * rx * rx) +
      (dy * dy) / (ry * ry * ry * ry) +
      (dz * dz) / (rz * rz * rz * rz)
  );
  return (k0 * (k0 - 1.0)) / k1;
}

function sdTaperedCapsule(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  r1: number,
  r2: number
): number {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const baDot = bax * bax + bay * bay + baz * baz;
  const h = Math.max(
    0.0,
    Math.min(1.0, (pax * bax + pay * bay + paz * baz) / baDot)
  );
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  const r = r1 + (r2 - r1) * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}

/**
 * Classical haute-couture liquid-metal female sculpture Signed Distance Field (SDF):
 *  - Natural, balanced 8-head classical feminine proportions (NO giraffe neck!).
 *  - Pretty, smooth, graceful facial profile: balanced oval head, silky forehead sweep,
 *    delicate sculpted nose, soft sculpted lips, high cheekbones, petite feminine chin,
 *    and an ultra-sleek sculpted swept-back liquid-metal hair/chignon silhouette.
 *  - Graceful slender neck flowing seamlessly into delicate clavicles & rounded shoulders.
 *  - Voluptuous, seamless, continuous hourglass female body frame: full natural teardrop bust,
 *    smooth continuous ribcage/midriff, defined slender cinched waist, sweeping voluptuous
 *    hips, and slender feminine arms framing the hourglass silhouette cleanly.
 *
 * Coordinate space:
 *   Crown ~ +1.36 | Chin ~ +0.72 | Clavicles ~ +0.44 | Bust ~ +0.04 | Waist ~ -0.46 | Hips ~ -0.96
 */
export function evaluateBustSDF(x: number, y: number, z: number): number {
  const ax = Math.abs(x);

  // =========================================================
  // 1. BEAUTIFUL CLASSICAL FEMININE HEAD, FACE & SLEEK HAIR SILHOUETTE
  // =========================================================
  // Balanced, smooth classical oval cranium (pretty from front AND 3/4 profile!)
  const cranium = sdEllipsoid(x, y, z, 0.0, 1.07, -0.02, 0.252, 0.295, 0.295);

  // Smooth heart-shaped facial plane tapering gently into a soft, petite chin
  const faceVolume = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    1.03,
    0.075,
    0.0,
    0.745,
    0.155,
    0.205,
    0.072
  );
  let head = smin(cranium, faceVolume, 0.11);

  // Silky smooth feminine forehead
  const forehead = sdEllipsoid(x, y, z, 0.0, 1.11, 0.125, 0.185, 0.125, 0.145);
  head = smin(head, forehead, 0.075);

  // Very gentle, natural orbital shading (soft, never bumpy or hollowed out!)
  const eyeShade = sdEllipsoid(ax, y, z, 0.088, 0.995, 0.242, 0.056, 0.036, 0.046);
  head = smax(head, -eyeShade, 0.035);

  // High, soft, sculptural feminine cheekbones
  const cheek = sdEllipsoid(ax, y, z, 0.135, 0.92, 0.148, 0.098, 0.092, 0.112);
  head = smin(head, cheek, 0.072);

  // Delicate, pretty Grecian/editorial feminine nose bridge & softly rounded petite tip
  const noseBridge = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    1.022,
    0.238,
    0.0,
    0.922,
    0.296,
    0.019,
    0.022
  );
  const noseTip = sdEllipsoid(x, y, z, 0.0, 0.924, 0.300, 0.025, 0.020, 0.028);
  const noseWing = sdEllipsoid(ax, y, z, 0.025, 0.910, 0.268, 0.020, 0.016, 0.022);
  let nose = smin(noseBridge, noseTip, 0.018);
  nose = smin(nose, noseWing, 0.015);
  head = smin(head, nose, 0.028);

  // Soft graceful curve between brow and nose bridge
  const nasionDip = sdEllipsoid(x, y, z, 0.0, 1.032, 0.278, 0.032, 0.020, 0.026);
  head = smax(head, -nasionDip, 0.016);

  // Full, graceful, pretty sculpted lips (smoothly blended!)
  const upperLip = sdEllipsoid(x, y, z, 0.0, 0.844, 0.264, 0.058, 0.019, 0.034);
  const lowerLip = sdEllipsoid(x, y, z, 0.0, 0.816, 0.260, 0.052, 0.022, 0.034);
  let lips = smin(upperLip, lowerLip, 0.012);
  head = smin(head, lips, 0.022);

  // Delicate indent under lower lip & petite rounded feminine chin
  const chinDip = sdEllipsoid(x, y, z, 0.0, 0.785, 0.276, 0.048, 0.017, 0.024);
  head = smax(head, -chinDip, 0.018);

  const chin = sdEllipsoid(x, y, z, 0.0, 0.742, 0.232, 0.054, 0.048, 0.064);
  head = smin(head, chin, 0.042);

  // Smooth soft feminine jawline sweeping cleanly from beneath ear to chin
  const jaw = sdTaperedCapsule(
    ax,
    y,
    z,
    0.158,
    0.885,
    -0.01,
    0.036,
    0.745,
    0.205,
    0.068,
    0.048
  );
  head = smin(head, jaw, 0.058);

  // Subtle clean under-jaw definition separating chin from neck
  const underJawCut = sdEllipsoid(x, y, z, 0.0, 0.655, 0.175, 0.165, 0.072, 0.140);
  head = smax(head, -underJawCut, 0.028);

  // Sleek, haute-couture swept-back liquid-metal hair silhouette!
  // Smooth volume sweeping over the crown & temples into a sleek, timeless sculptural chignon
  // at the back of the head — keeps the silhouette effortlessly refined & feminine from every angle!
  const hairCrown = sdEllipsoid(x, y, z, 0.0, 1.135, -0.072, 0.264, 0.278, 0.298);
  const hairSides = sdTaperedCapsule(
    ax,
    y,
    z,
    0.188,
    1.10,
    -0.025,
    0.128,
    0.91,
    -0.215,
    0.108,
    0.095
  );
  const chignon = sdEllipsoid(x, y, z, 0.0, 0.96, -0.335, 0.132, 0.122, 0.138);
  let hair = smin(hairCrown, hairSides, 0.095);
  hair = smin(hair, chignon, 0.068);
  head = smin(head, hair, 0.068);

  // Delicate ears tucked softly along the swept hair line
  const ear = sdEllipsoid(ax, y, z, 0.245, 0.955, -0.045, 0.034, 0.068, 0.048);
  head = smin(head, ear, 0.022);

  // =========================================================
  // 2. GRACEFUL, PROPORTIONAL FEMININE NECK & COLLARBONES
  //    (Natural classical length: chin +0.74 to clavicles +0.44!)
  // =========================================================
  const neckCore = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    0.42,
    -0.045,
    0.0,
    0.78,
    -0.045,
    0.136,
    0.122
  );

  // Soft natural neck-to-shoulder trapezius transition (smooth, graceful curve!)
  const shoulderSlope = sdTaperedCapsule(
    ax,
    y,
    z,
    0.105,
    0.52,
    -0.07,
    0.42,
    0.34,
    -0.055,
    0.095,
    0.118
  );
  let neck = smin(neckCore, shoulderSlope, 0.095);

  // =========================================================
  // 3. LUSH, CONTINUOUS, VOLUPTUOUS HOURGLASS FEMALE TORSO
  //    (Seamless solid core — ZERO gaps or holes under bust or waist!)
  // =========================================================
  // Upper chest & smooth décolletage
  const upperChest = sdEllipsoid(x, y, z, 0.0, 0.16, -0.045, 0.375, 0.33, 0.235);

  // Delicate sculpted collarbones
  const clavicle = sdTaperedCapsule(
    ax,
    y,
    z,
    0.055,
    0.425,
    0.115,
    0.415,
    0.375,
    0.015,
    0.038,
    0.048
  );

  // Continuous tapered mid-ribcage bridging bust seamlessly down into waist!
  const midRibcage = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    0.12,
    -0.045,
    0.0,
    -0.46,
    -0.038,
    0.325,
    0.258
  );

  // Slender, defined, smooth hourglass waist (narrowest cleanly around y = -0.46!)
  const waistCore = sdEllipsoid(x, y, z, 0.0, -0.46, -0.035, 0.268, 0.32, 0.205);

  // Continuous lower torso widening voluptuously into full curved feminine hips!
  const hipBridge = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    -0.46,
    -0.035,
    0.0,
    -1.02,
    -0.015,
    0.255,
    0.395
  );

  // Sweeping voluptuous lateral hip & sensual glute S-curve fullness!
  const hipCurve = sdEllipsoid(ax, y, z, 0.245, -0.98, -0.025, 0.255, 0.355, 0.265);
  const lowerBelly = sdEllipsoid(x, y, z, 0.0, -0.82, 0.095, 0.235, 0.255, 0.165);
  const gluteSweep = sdEllipsoid(ax, y, z, 0.195, -1.04, -0.155, 0.245, 0.335, 0.255);

  let torso = smin(upperChest, midRibcage, 0.14);
  torso = smin(torso, clavicle, 0.052);
  torso = smin(torso, waistCore, 0.14);
  torso = smin(torso, hipBridge, 0.15);
  torso = smin(torso, hipCurve, 0.145);
  torso = smin(torso, lowerBelly, 0.12);
  torso = smin(torso, gluteSweep, 0.14);

  // Gentle side-waist contour sculpting (subtle, smooth hourglass curve — never pinches holes!)
  const waistIndent = sdEllipsoid(ax, y, z, 0.435, -0.46, -0.02, 0.165, 0.195, 0.32);
  torso = smax(torso, -waistIndent, 0.085);

  // VOLUPTUOUS, FULL, NATURALLY TEARDROP-SCULPTED BUST
  // Smooth organic décolletage slope + full lush lower-outer curvature, blended seamlessly into ribcage!
  const bustMain = sdEllipsoid(ax, y, z, 0.192, 0.015, 0.195, 0.208, 0.202, 0.228);
  const bustSlope = sdTaperedCapsule(
    ax,
    y,
    z,
    0.165,
    0.295,
    0.105,
    0.192,
    0.025,
    0.205,
    0.098,
    0.185
  );
  const bustFullness = sdEllipsoid(ax, y, z, 0.200, -0.035, 0.215, 0.198, 0.152, 0.205);
  let bust = smin(bustMain, bustSlope, 0.095);
  bust = smin(bust, bustFullness, 0.082);

  // Soft natural cleavage depression (never gouges a hole in the sternum!)
  const cleavageSoft = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    0.20,
    0.375,
    0.0,
    -0.14,
    0.370,
    0.038,
    0.044
  );
  bust = smax(bust, -cleavageSoft, 0.032);

  // Smooth natural union of voluptuous bust onto continuous chest & ribcage
  torso = smin(torso, bust, 0.072);

  // =========================================================
  // 4. GRACEFUL ROUNDED FEMININE SHOULDERS & SLENDER ARMS
  // =========================================================
  const shoulderCap = sdEllipsoid(ax, y, z, 0.455, 0.27, -0.042, 0.142, 0.160, 0.152);

  // Slender feminine upper arms angled gracefully outward to reveal clean hourglass waist curves
  const upperArm = sdTaperedCapsule(
    ax,
    y,
    z,
    0.485,
    0.21,
    -0.042,
    0.665,
    -0.54,
    -0.015,
    0.122,
    0.098
  );
  const forearm = sdTaperedCapsule(
    ax,
    y,
    z,
    0.665,
    -0.54,
    -0.015,
    0.785,
    -1.28,
    0.065,
    0.094,
    0.076
  );
  let arm = smin(shoulderCap, upperArm, 0.085);
  arm = smin(arm, forearm, 0.065);

  let body = smin(torso, arm, 0.088);
  body = smin(body, neck, 0.070);
  body = smin(body, head, 0.032);

  return body;
}

function evaluateBustNormal(x: number, y: number, z: number): [number, number, number] {
  const e = 0.0020;
  const dx = evaluateBustSDF(x + e, y, z) - evaluateBustSDF(x - e, y, z);
  const dy = evaluateBustSDF(x, y + e, z) - evaluateBustSDF(x, y - e, z);
  const dz = evaluateBustSDF(x, y, z + e) - evaluateBustSDF(x, y, z - e);
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1.0;
  return [dx / len, dy / len, dz / len];
}

function evaluateBustAO(
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number
): number {
  let occ = 0.0;
  let weight = 1.0;
  for (let i = 1; i <= 4; i++) {
    const step = 0.032 * i;
    const d = evaluateBustSDF(x + nx * step, y + ny * step, z + nz * step);
    occ += Math.max(0.0, (step - d) * weight);
    weight *= 0.6;
  }
  return Math.max(0.20, Math.min(1.0, 1.0 - occ * 2.1));
}

function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates 65,536 (256 x 256) dense, velvety liquid-metal particles evenly sampled
 * across the pretty feminine face, sleek sculpted hair silhouette, proportional neck,
 * voluptuous bust, continuous midriff/cinched hourglass waist, sweeping hips & slender arms.
 */
export function generateBustParticles(textureSize = 256): BustParticleData {
  const count = textureSize * textureSize; // 65,536 real-time GPU particles
  const homePositions = new Float32Array(count * 4);
  const homeNormals = new Float32Array(count * 4);
  const particleMeta = new Float32Array(count * 4);

  const rand = createRng(824619);
  // Anatomical neck pivot right at mid-lower neck
  const neckPivot: [number, number, number] = [0.0, 0.56, -0.045];

  interface Zone {
    share: number;
    sampleStart: () => [number, number, number];
  }

  const zones: Zone[] = [
    // 1. Cranium & Sleek Sculpted Hair Silhouette (18%)
    {
      share: 0.18,
      sampleStart: () => {
        const u = rand();
        const v = rand();
        const theta = u * Math.PI * 2.0;
        const cosPhi = 2.0 * v - 1.0;
        const sinPhi = Math.sqrt(Math.max(0, 1.0 - cosPhi * cosPhi));
        const r = 0.36 + rand() * 0.10;
        return [
          sinPhi * Math.cos(theta) * r * 0.92,
          1.04 + cosPhi * r * 1.05,
          -0.06 + sinPhi * Math.sin(theta) * r * 1.15,
        ];
      },
    },
    // 2. Dedicated High-Density Facial Beauty Stratum (13% — silky forehead, nose, lips, cheeks & chin!)
    {
      share: 0.13,
      sampleStart: () => [
        (rand() - 0.5) * 0.44,
        0.71 + rand() * 0.48,
        0.22 + rand() * 0.15,
      ],
    },
    // 3. Proportional Graceful Neck, Collarbones & Décolletage (11%)
    {
      share: 0.11,
      sampleStart: () => {
        const theta = rand() * Math.PI * 2.0;
        const y = 0.30 + rand() * 0.46;
        const r = 0.18 + rand() * 0.16;
        return [
          Math.cos(theta) * r * (y < 0.46 ? 1.85 : 0.95),
          y,
          -0.02 + Math.sin(theta) * r * 0.95,
        ];
      },
    },
    // 4. Dedicated Front Voluptuous Bust & Upper Sternum Patch (18%)
    {
      share: 0.18,
      sampleStart: () => [
        (rand() - 0.5) * 0.78,
        -0.22 + rand() * 0.64,
        0.24 + rand() * 0.24,
      ],
    },
    // 5. Dedicated Continuous Midriff, Cinched Hourglass Waist & Lower Belly Patch (15%)
    //    (Eliminates any transparency behind "Enter the lab"!)
    {
      share: 0.15,
      sampleStart: () => [
        (rand() - 0.5) * 0.64,
        -1.08 + rand() * 0.92,
        0.16 + rand() * 0.18,
      ],
    },
    // 6. Full Hourglass Torso, Waist & Sweeping Voluptuous Hips Wrap (13%)
    {
      share: 0.13,
      sampleStart: () => {
        const theta = rand() * Math.PI * 2.0;
        const y = -1.24 + rand() * 1.56;
        const r = 0.42 + rand() * 0.16;
        return [
          Math.cos(theta) * r * 1.15,
          y,
          -0.02 + Math.sin(theta) * r * 0.88,
        ];
      },
    },
    // 7. Rounded Feminine Shoulders & Slender Arms (12%)
    {
      share: 0.12,
      sampleStart: () => {
        const side = rand() < 0.5 ? -1 : 1;
        const theta = rand() * Math.PI * 2.0;
        const t = rand();
        const y = 0.40 - t * 1.66;
        const cx = side * (0.46 + t * 0.32);
        const cz = -0.04 + t * 0.10;
        const r = 0.13 + rand() * 0.08;
        return [cx + Math.cos(theta) * r, y, cz + Math.sin(theta) * r];
      },
    },
  ];

  const zoneThresholds: number[] = [];
  let acc = 0;
  for (const z of zones) {
    acc += z.share;
    zoneThresholds.push(acc);
  }

  let idx = 0;
  let attempts = 0;
  const maxAttempts = count * 18;

  while (idx < count && attempts < maxAttempts) {
    attempts++;
    const pick = rand();
    let zoneIdx = zones.length - 1;
    for (let k = 0; k < zoneThresholds.length; k++) {
      if (pick <= zoneThresholds[k]) {
        zoneIdx = k;
        break;
      }
    }

    let [px, py, pz] = zones[zoneIdx].sampleStart();

    let d = 0;
    let converged = false;
    for (let iter = 0; iter < 9; iter++) {
      d = evaluateBustSDF(px, py, pz);
      if (Math.abs(d) < 0.0010) {
        converged = true;
        break;
      }
      const [nx, ny, nz] = evaluateBustNormal(px, py, pz);
      const step = d * 0.82;
      px -= nx * step;
      py -= ny * step;
      pz -= nz * step;
    }

    if (!converged && Math.abs(d) > 0.011) continue;
    if (py < -1.26 || py > 1.44) continue;

    const [nx, ny, nz] = evaluateBustNormal(px, py, pz);

    // Strongly favor front, side, and 3/4-visible curves for rich, gap-free obsidian density
    if (nz < -0.38 && rand() < 0.86) continue;

    const ao = evaluateBustAO(px, py, pz, nx, ny, nz);

    // Smooth anatomical head-tracking weight (0 on chest/bust, smooth ramp on neck y: 0.44..0.76, 1 on head)
    const tHead = Math.max(0.0, Math.min(1.0, (py - 0.44) / 0.32));
    const headWeight = tHead * tHead * (3.0 - 2.0 * tHead);

    const isFaceRegion = py > 0.70 && pz > 0.08;

    // 77% Primary liquid-metal surface droplets
    // 17% Dense subsurface obsidian core droplets (ensures seamless velvety solid feel with zero pinholes!)
    // 6% Delicate loose silhouette halo particles drifting organically off the contour
    const roleRoll = rand();
    let layerType = 0.0;
    let offset = 0.0;
    let sizeScale = 1.0;

    if (roleRoll < 0.77) {
      layerType = 0.0;
      offset = (rand() - 0.48) * (isFaceRegion ? 0.0018 : 0.0044);
      sizeScale = isFaceRegion
        ? 0.66 + Math.pow(rand(), 1.35) * 0.54
        : 0.78 + Math.pow(rand(), 1.3) * 0.72;
    } else if (roleRoll < 0.94) {
      layerType = 0.5;
      offset = -0.006 - rand() * 0.024;
      sizeScale = 1.08 + rand() * 0.62;
    } else {
      layerType = 1.0;
      const edgeBias = 1.0 - Math.abs(nz) * 0.72;
      const haloSpread = isFaceRegion ? 0.024 : 0.048;
      offset = 0.010 + Math.pow(rand(), 2.2) * (haloSpread + edgeBias * 0.032);
      sizeScale = 0.34 + rand() * 0.48;
    }

    const fx = px + nx * offset;
    const fy = py + ny * offset;
    const fz = pz + nz * offset;

    const i4 = idx * 4;
    homePositions[i4] = fx;
    homePositions[i4 + 1] = fy;
    homePositions[i4 + 2] = fz;
    homePositions[i4 + 3] = headWeight;

    homeNormals[i4] = nx;
    homeNormals[i4 + 1] = ny;
    homeNormals[i4 + 2] = nz;
    homeNormals[i4 + 3] = ao;

    particleMeta[i4] = sizeScale;
    particleMeta[i4 + 1] = rand();
    particleMeta[i4 + 2] = layerType;
    particleMeta[i4 + 3] = ao;

    idx++;
  }

  while (idx < count) {
    const src = (idx % Math.max(1, idx)) * 4;
    const i4 = idx * 4;
    homePositions[i4] = homePositions[src];
    homePositions[i4 + 1] = homePositions[src + 1];
    homePositions[i4 + 2] = homePositions[src + 2];
    homePositions[i4 + 3] = homePositions[src + 3];
    homeNormals[i4] = homeNormals[src];
    homeNormals[i4 + 1] = homeNormals[src + 1];
    homeNormals[i4 + 2] = homeNormals[src + 2];
    homeNormals[i4 + 3] = homeNormals[src + 3];
    particleMeta[i4] = particleMeta[src];
    particleMeta[i4 + 1] = rand();
    particleMeta[i4 + 2] = particleMeta[src + 2];
    particleMeta[i4 + 3] = particleMeta[src + 3];
    idx++;
  }

  return {
    count,
    textureSize,
    homePositions,
    homeNormals,
    particleMeta,
    neckPivot,
  };
}
