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
 * Refined anatomical humanoid bust SDF matching the exact silhouette & sculptural
 * proportions of the reference image:
 *  - Clean, sleek, slightly elongated aerodynamic cranium & smooth faceless visor
 *  - Crisp jawline/chin overhang clearly separated from a graceful sculpted neck
 *  - Visible V-shaped sternocleidomastoid tendons & hollow suprasternal notch
 *  - Broad athletic pectorals, sculpted clavicles, rounded deltoids & upper arms
 */
export function evaluateBustSDF(x: number, y: number, z: number): number {
  const ax = Math.abs(x);

  // =========================================================
  // 1. HEAD (Slightly larger, refined aerodynamic sculptural proportions)
  // =========================================================
  const cranium = sdEllipsoid(x, y, z, 0.0, 1.15, -0.055, 0.285, 0.345, 0.365);
  const occiput = sdEllipsoid(x, y, z, 0.0, 1.08, -0.175, 0.25, 0.255, 0.265);
  let head = smin(cranium, occiput, 0.13);

  // Sleek aerodynamic faceless visor tapering cleanly down to a crisp sculpted chin
  const faceMask = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    1.07,
    0.085,
    0.0,
    0.705,
    0.205,
    0.245,
    0.088
  );
  head = smin(head, faceMask, 0.11);

  // Refined cheekbone fullness
  const cheek = sdEllipsoid(ax, y, z, 0.165, 0.94, 0.13, 0.105, 0.115, 0.125);
  head = smin(head, cheek, 0.085);

  // Crisp angled jawline sweeping from below ear forward to chin
  const jaw = sdTaperedCapsule(
    ax,
    y,
    z,
    0.19,
    0.85,
    -0.015,
    0.042,
    0.665,
    0.225,
    0.085,
    0.062
  );
  head = smin(head, jaw, 0.065);

  // Sculpted pointed-smooth chin
  const chin = sdEllipsoid(x, y, z, 0.0, 0.655, 0.235, 0.072, 0.058, 0.082);
  head = smin(head, chin, 0.048);

  // Clean subtle visor contour across front face
  const visorPlane = (z - (0.335 - (y - 0.96) * (y - 0.96) * 0.44)) * 0.85;
  head = smax(head, visorPlane - 0.016, 0.075);

  // Crisp recessed undercut under the jaw so head silhouette separates clearly from neck!
  const underJawCut = sdEllipsoid(x, y, z, 0.0, 0.56, 0.18, 0.20, 0.09, 0.16);
  head = smax(head, -underJawCut, 0.032);

  // Sleek sculpted ear shell (clearly readable on viewer-right in 3/4 profile)
  const earOuter = sdEllipsoid(ax, y, z, 0.285, 0.96, -0.065, 0.046, 0.098, 0.066);
  const earRecess = sdEllipsoid(ax, y, z, 0.312, 0.965, -0.055, 0.034, 0.058, 0.038);
  const ear = smax(earOuter, -earRecess, 0.016);
  head = smin(head, ear, 0.025);

  // =========================================================
  // 2. GRACEFUL SCULPTED NECK & SCM TENDONS
  // =========================================================
  const neckCore = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    0.18,
    -0.06,
    0.0,
    0.76,
    -0.055,
    0.172,
    0.145
  );

  // Iconic V-shaped sternocleidomastoid tendons catching liquid-metal highlights
  const scm = sdTaperedCapsule(
    ax,
    y,
    z,
    0.15,
    0.74,
    -0.08,
    0.046,
    0.18,
    0.16,
    0.052,
    0.044
  );
  let neck = smin(neckCore, scm, 0.048);

  // Clean trapezius transition connecting neck to broad shoulders
  const trap = sdTaperedCapsule(
    ax,
    y,
    z,
    0.125,
    0.42,
    -0.11,
    0.50,
    0.11,
    -0.095,
    0.115,
    0.145
  );
  neck = smin(neck, trap, 0.085);

  // Suprasternal hollow at throat base
  const throatHollow = sdEllipsoid(x, y, z, 0.0, 0.21, 0.215, 0.068, 0.058, 0.082);
  neck = smax(neck, -throatHollow, 0.036);

  // =========================================================
  // 3. TORSO, CLAVICLES & ATHLETIC PECTORALS
  // =========================================================
  const upperChest = sdEllipsoid(x, y, z, 0.0, -0.14, -0.055, 0.49, 0.43, 0.295);
  const midTorso = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    -0.14,
    -0.05,
    0.0,
    -1.26,
    -0.035,
    0.435,
    0.345
  );
  let torso = smin(upperChest, midTorso, 0.15);

  // Defined horizontal clavicles
  const clavicle = sdTaperedCapsule(
    ax,
    y,
    z,
    0.068,
    0.155,
    0.18,
    0.49,
    0.12,
    0.035,
    0.050,
    0.060
  );
  torso = smin(torso, clavicle, 0.055);

  // Prominent sculpted pectoralis major plates
  const pec = sdEllipsoid(ax, y, z, 0.24, -0.15, 0.165, 0.25, 0.215, 0.175);
  torso = smin(torso, pec, 0.085);

  // Upper rib/ab contour below pecs
  const upperAbs = sdEllipsoid(ax, y, z, 0.135, -0.56, 0.17, 0.145, 0.25, 0.13);
  torso = smin(torso, upperAbs, 0.10);

  // Central sternum groove
  const sternumGroove = sdTaperedCapsule(
    x,
    y,
    z,
    0.0,
    0.08,
    0.30,
    0.0,
    -0.55,
    0.30,
    0.052,
    0.062
  );
  torso = smax(torso, -sternumGroove, 0.044);

  // =========================================================
  // 4. ATHLETIC DELTOIDS & UPPER ARMS
  // =========================================================
  const deltoid = sdEllipsoid(ax, y, z, 0.58, -0.03, -0.025, 0.22, 0.255, 0.225);
  const upperArm = sdTaperedCapsule(
    ax,
    y,
    z,
    0.61,
    -0.10,
    -0.02,
    0.83,
    -1.28,
    0.065,
    0.195,
    0.158
  );
  const bicepAccent = sdEllipsoid(ax, y, z, 0.69, -0.56, 0.075, 0.155, 0.245, 0.155);
  let arm = smin(deltoid, upperArm, 0.105);
  arm = smin(arm, bicepAccent, 0.082);

  const deltopecGroove = sdTaperedCapsule(
    ax,
    y,
    z,
    0.435,
    0.07,
    0.215,
    0.495,
    -0.36,
    0.18,
    0.042,
    0.058
  );

  let body = smin(torso, arm, 0.072);
  body = smax(body, -deltopecGroove, 0.030);
  body = smin(body, neck, 0.068);
  body = smin(body, head, 0.036);

  return body;
}

function evaluateBustNormal(x: number, y: number, z: number): [number, number, number] {
  const e = 0.0022;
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
    const step = 0.036 * i;
    const d = evaluateBustSDF(x + nx * step, y + ny * step, z + nz * step);
    occ += Math.max(0.0, (step - d) * weight);
    weight *= 0.6;
  }
  return Math.max(0.18, Math.min(1.0, 1.0 - occ * 2.25));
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
 * Generates 65,536 (256 x 256) dense, front/3-quarter-weighted liquid-metal
 * particles on the sculpted bust SDF surface + rich subsurface obsidian core +
 * subtle organic edge-drift halo particles.
 */
export function generateBustParticles(textureSize = 256): BustParticleData {
  const count = textureSize * textureSize; // 65,536 real-time GPU particles
  const homePositions = new Float32Array(count * 4);
  const homeNormals = new Float32Array(count * 4);
  const particleMeta = new Float32Array(count * 4);

  const rand = createRng(918273);
  const neckPivot: [number, number, number] = [0.0, 0.44, -0.055];

  interface Zone {
    share: number;
    sampleStart: () => [number, number, number];
  }

  const zones: Zone[] = [
    // Head + Face + Jaw + Ears (29%)
    {
      share: 0.29,
      sampleStart: () => {
        const u = rand();
        const v = rand();
        const theta = u * Math.PI * 2.0;
        const cosPhi = 2.0 * v - 1.0;
        const sinPhi = Math.sqrt(Math.max(0, 1.0 - cosPhi * cosPhi));
        const r = 0.38 + rand() * 0.08;
        return [
          sinPhi * Math.cos(theta) * r * 0.96,
          1.05 + cosPhi * r * 1.18,
          0.02 + sinPhi * Math.sin(theta) * r * 1.08,
        ];
      },
    },
    // Neck + SCM + Trapezius (12%)
    {
      share: 0.12,
      sampleStart: () => {
        const theta = rand() * Math.PI * 2.0;
        const y = 0.14 + rand() * 0.65;
        const r = 0.22 + rand() * 0.17;
        return [
          Math.cos(theta) * r * (y < 0.33 ? 1.55 : 0.92),
          y,
          -0.02 + Math.sin(theta) * r * 0.94,
        ];
      },
    },
    // Dedicated Front Sternum & Mid-Chest Patch (11% — guarantees lush, seamless obsidian chest under "Enter the lab")
    {
      share: 0.11,
      sampleStart: () => [
        (rand() - 0.5) * 0.64,
        -1.16 + rand() * 1.38,
        0.26 + rand() * 0.14,
      ],
    },
    // Chest + Clavicles + Pectorals + Torso (26%)
    {
      share: 0.26,
      sampleStart: () => {
        const theta = rand() * Math.PI * 2.0;
        const y = -1.20 + rand() * 1.42;
        const r = 0.45 + rand() * 0.18;
        return [
          Math.cos(theta) * r * 1.2,
          y,
          -0.01 + Math.sin(theta) * r * 0.78,
        ];
      },
    },
    // Deltoids + Upper Arms (22%)
    {
      share: 0.22,
      sampleStart: () => {
        const side = rand() < 0.5 ? -1 : 1;
        const theta = rand() * Math.PI * 2.0;
        const t = rand();
        const y = 0.18 - t * 1.40;
        const cx = side * (0.57 + t * 0.26);
        const cz = -0.02 + t * 0.09;
        const r = 0.21 + rand() * 0.10;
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
  const maxAttempts = count * 14;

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
    for (let iter = 0; iter < 8; iter++) {
      d = evaluateBustSDF(px, py, pz);
      if (Math.abs(d) < 0.0012) {
        converged = true;
        break;
      }
      const [nx, ny, nz] = evaluateBustNormal(px, py, pz);
      const step = d * 0.85;
      px -= nx * step;
      py -= ny * step;
      pz -= nz * step;
    }

    if (!converged && Math.abs(d) > 0.012) continue;
    if (py < -1.22 || py > 1.52) continue;

    const [nx, ny, nz] = evaluateBustNormal(px, py, pz);

    // Strongly favor front, side, and 3/4-visible surfaces (reject 86% of hidden deep-back faces)
    // so the visible chest, shoulders, neck, and head achieve lush, pinhole-free liquid-metal density!
    if (nz < -0.35 && rand() < 0.86) continue;

    const ao = evaluateBustAO(px, py, pz, nx, ny, nz);

    // Smooth anatomical head-tracking influence weight (0 on torso, cubic ramp on neck, 1 on head)
    const tHead = Math.max(0.0, Math.min(1.0, (py - 0.24) / 0.42));
    const headWeight = tHead * tHead * (3.0 - 2.0 * tHead);

    // 78% Primary liquid-metal surface droplets
    // 15% Dense subsurface obsidian volume droplets (eliminates light leaks through chest!)
    // 7% Delicate loose silhouette halo particles drifting organically off the contour
    const roleRoll = rand();
    let layerType = 0.0;
    let offset = 0.0;
    let sizeScale = 1.0;

    if (roleRoll < 0.78) {
      layerType = 0.0;
      offset = (rand() - 0.48) * 0.0055;
      sizeScale = 0.76 + Math.pow(rand(), 1.35) * 0.72;
    } else if (roleRoll < 0.93) {
      layerType = 0.5;
      offset = -0.008 - rand() * 0.032;
      sizeScale = 1.05 + rand() * 0.65;
    } else {
      layerType = 1.0;
      const edgeBias = 1.0 - Math.abs(nz) * 0.72;
      offset = 0.010 + Math.pow(rand(), 2.1) * (0.055 + edgeBias * 0.042);
      sizeScale = 0.38 + rand() * 0.56;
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
