// Custom WebGL2 GLSL Shaders for GPGPU Liquid-Metal Particle Simulation & Rendering

export const SIM_QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const GLSL_SHARED_HELPERS = /* glsl */ `
  vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  vec3 curlNoise(vec3 p) {
    const float e = 0.08;
    float n1 = snoise(p + vec3(0.0, e, 0.0));
    float n2 = snoise(p - vec3(0.0, e, 0.0));
    float n3 = snoise(p + vec3(0.0, 0.0, e));
    float n4 = snoise(p - vec3(0.0, 0.0, e));
    float n5 = snoise(p + vec3(e, 0.0, 0.0));
    float n6 = snoise(p - vec3(e, 0.0, 0.0));
    float a = (n1 - n2) - (n3 - n4);
    float b = (n3 - n4) - (n5 - n6);
    float c = (n5 - n6) - (n1 - n2);
    return vec3(a, b, c) / (2.0 * e);
  }

  mat3 rotY(float a) {
    float s = sin(a), c = cos(a);
    return mat3(c, 0.0, s,  0.0, 1.0, 0.0,  -s, 0.0, c);
  }

  mat3 rotX(float a) {
    float s = sin(a), c = cos(a);
    return mat3(1.0, 0.0, 0.0,  0.0, c, -s,  0.0, s, c);
  }

  mat3 rotZ(float a) {
    float s = sin(a), c = cos(a);
    return mat3(c, -s, 0.0,  s, c, 0.0,  0.0, 0.0, 1.0);
  }

  vec3 computeAnimatedTarget(
    vec3 restPos,
    float headWeight,
    vec3 neckPivot,
    vec2 headRot,
    vec2 torsoRot,
    float time
  ) {
    float breath = sin(time * 1.15) * 0.007;
    vec3 p = restPos;
    p.y += breath * (0.4 + 0.6 * headWeight);
    p.z += breath * 0.6 * (1.0 - headWeight) * smoothstep(-0.8, 0.1, p.y);

    vec3 relHead = p - neckPivot;
    float hYaw = headRot.x * headWeight;
    float hPitch = headRot.y * headWeight;
    float hRoll = -headRot.x * 0.11 * headWeight;
    mat3 mHead = rotY(hYaw) * rotX(hPitch) * rotZ(hRoll);
    p = neckPivot + mHead * relHead;

    mat3 mTorso = rotY(torsoRot.x) * rotX(torsoRot.y);
    p = mTorso * p;
    return p;
  }

  vec3 computeAnimatedNormal(
    vec3 restNormal,
    float headWeight,
    vec2 headRot,
    vec2 torsoRot
  ) {
    float hYaw = headRot.x * headWeight;
    float hPitch = headRot.y * headWeight;
    float hRoll = -headRot.x * 0.11 * headWeight;
    mat3 mHead = rotY(hYaw) * rotX(hPitch) * rotZ(hRoll);
    mat3 mTorso = rotY(torsoRot.x) * rotX(torsoRot.y);
    return normalize(mTorso * mHead * restNormal);
  }
`;

export const SIM_VELOCITY_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D tPosition;
  uniform sampler2D tVelocity;
  uniform sampler2D tHome;
  uniform sampler2D tMeta;

  uniform float uTime;
  uniform float uDelta;
  uniform vec3 uNeckPivot;
  uniform vec2 uHeadRot;
  uniform vec2 uTorsoRot;

  uniform vec3 uRayOrigin;
  uniform vec3 uRayDir;
  uniform vec3 uCursorVel;
  uniform float uCursorSpeed;
  uniform float uCursorActive;
  uniform float uPulseStrength;

  varying vec2 vUv;

  ${GLSL_SHARED_HELPERS}

  void main() {
    vec4 posData = texture2D(tPosition, vUv);
    vec4 velData = texture2D(tVelocity, vUv);
    vec4 homeData = texture2D(tHome, vUv);
    vec4 metaData = texture2D(tMeta, vUv);

    vec3 pos = posData.xyz;
    vec3 vel = velData.xyz;

    vec3 restPos = homeData.xyz;
    float headWeight = homeData.w;
    float seed = metaData.y;
    float layerType = metaData.z;

    float dt = min(uDelta, 0.033);

    // 1. Animated target pose (smooth head tracking + subtle breathing)
    vec3 targetPos = computeAnimatedTarget(
      restPos,
      headWeight,
      uNeckPivot,
      uHeadRot,
      uTorsoRot,
      uTime
    );

    // 2. Continuous subtle idle organic liquid turbulence & contour drift
    float isHalo = step(0.75, layerType);

    vec3 flowSamplePos = targetPos * (1.7 + isHalo * 0.8) + vec3(
      uTime * 0.14 + seed * 3.1,
      -uTime * 0.21,
      uTime * 0.10
    );
    vec3 idleCurl = curlNoise(flowSamplePos);

    // Keep subtle idle curl ultra-refined on the face so delicate nose/lips/jawline stay crisp & pretty!
    float faceCrispness = mix(1.0, 0.42, smoothstep(0.55, 0.95, headWeight) * (1.0 - isHalo));
    float idleAmp = mix(0.0075, 0.044, isHalo) * faceCrispness * (0.7 + 0.6 * seed);
    vec3 organicTarget = targetPos + idleCurl * idleAmp;
    if (isHalo > 0.5) {
      float drift = sin(uTime * (0.65 + seed * 0.85) + seed * 6.2831);
      organicTarget += vec3(drift * 0.020, cos(uTime * 0.5 + seed * 9.0) * 0.022, drift * 0.014);
    }

    // 3. Spring-based return force with organic inertia
    vec3 toTarget = organicTarget - pos;
    float distHome = length(toTarget);
    // Crisp high stiffness when close so head tracking follows cleanly without lagging or falsely glowing
    float stiffness = mix(15.5, 6.2, isHalo) * (0.82 + seed * 0.36);
    float nonLinearReturn = stiffness / (1.0 + distHome * 0.85);
    vec3 force = toTarget * nonLinearReturn;

    if (distHome > 0.04) {
      vec3 returnCurl = curlNoise(pos * 2.4 + vec3(uTime * 0.65, -uTime * 0.4, seed * 4.0));
      force += returnCurl * min(distHome * 1.4, 0.85);
    }

    // 4. Localized Cursor Scatter, Vortex Swirl & Velocity Wake (scattering.mp4 physics!)
    // Store direct cursor excitation impulse in vel.w so ONLY cursor-disturbed regions heat up!
    float cursorImpulse = 0.0;

    if (uCursorActive > 0.01) {
      vec3 op = pos - uRayOrigin;
      float tProj = dot(op, uRayDir);
      vec3 closestPt = uRayOrigin + uRayDir * tProj;
      vec3 toPart = pos - closestPt;
      float distRay = length(toPart);

      // Localized radius expands modestly with fast cursor swipes
      float radius = 0.30 + min(uCursorSpeed * 0.095, 0.22);
      float normDist = clamp(1.0 - distRay / radius, 0.0, 1.0);
      float influence = normDist * normDist * (3.0 - 2.0 * normDist) * uCursorActive;

      if (influence > 0.001) {
        vec3 radialDir = distRay > 0.0001 ? (toPart / distRay) : normalize(vec3(seed - 0.5, 0.5, 0.2));
        vec3 swirlDir = cross(uRayDir, radialDir);
        float swirlLen = length(swirlDir);
        if (swirlLen > 0.0001) swirlDir /= swirlLen;

        vec3 scatterCurl = curlNoise(pos * 3.1 + vec3(uTime * 1.35, seed * 5.0, -uTime * 0.9));

        float speedBoost = clamp(uCursorSpeed, 0.0, 4.0);
        float particleMass = 0.70 + seed * 0.65;

        vec3 wakeForce = uCursorVel * influence * (3.1 + speedBoost * 0.72) / particleMass;
        float swirlSign = mix(1.0, -0.75, step(0.68, seed));
        vec3 vortexForce = swirlDir * influence * (4.2 + speedBoost * 4.6) * swirlSign / particleMass;
        vec3 pushForce = radialDir * influence * (4.8 + speedBoost * 4.9) / particleMass;
        vec3 eddyForce = scatterCurl * influence * (3.6 + speedBoost * 3.6);
        vec3 depthBillow = uRayDir * (seed - 0.42) * influence * (2.4 + speedBoost * 2.6);

        force += wakeForce + vortexForce + pushForce + eddyForce + depthBillow;

        // Heat excitation comes strictly from cursor interaction proximity + velocity!
        cursorImpulse = clamp(influence * (0.65 + speedBoost * 0.55), 0.0, 1.0);
      }
    }

    if (uPulseStrength > 0.001) {
      vec3 outward = normalize(pos - vec3(0.0, 0.1, 0.0) + 1e-4);
      vec3 pCurl = curlNoise(pos * 2.5 + uTime);
      force += (outward * 6.2 + pCurl * 4.5) * uPulseStrength * (0.7 + seed * 0.6);
      cursorImpulse = max(cursorImpulse, uPulseStrength * 0.85);
    }

    vel += force * dt;
    float damping = pow(mix(0.835, 0.88, isHalo), dt * 60.0);
    vel *= damping;

    float spd = length(vel);
    if (spd > 7.0) {
      vel = (vel / spd) * 7.0;
    }

    // Pass cursorImpulse cleanly in vel.w to position/heat integrator
    gl_FragColor = vec4(vel, cursorImpulse);
  }
`;

export const SIM_POSITION_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D tPosition;
  uniform sampler2D tVelocity;
  uniform sampler2D tHome;
  uniform sampler2D tMeta;

  uniform float uTime;
  uniform float uDelta;
  uniform vec3 uNeckPivot;
  uniform vec2 uHeadRot;
  uniform vec2 uTorsoRot;

  varying vec2 vUv;

  ${GLSL_SHARED_HELPERS}

  void main() {
    vec4 posData = texture2D(tPosition, vUv);
    vec4 velData = texture2D(tVelocity, vUv);
    vec4 homeData = texture2D(tHome, vUv);

    vec3 pos = posData.xyz;
    float heat = posData.w;
    vec3 vel = velData.xyz;
    float cursorImpulse = velData.w;

    float dt = min(uDelta, 0.033);
    vec3 newPos = pos + vel * dt;

    vec3 targetPos = computeAnimatedTarget(
      homeData.xyz,
      homeData.w,
      uNeckPivot,
      uHeadRot,
      uTorsoRot,
      uTime
    );

    vec3 offset = newPos - targetPos;
    float dist = length(offset);
    if (dist > 1.85) {
      newPos = targetPos + (offset / dist) * 1.85;
      dist = 1.85;
    }

    // Heat rises ONLY when energized by cursor interaction (or sustained large scatter),
    // NEVER during smooth idle head-tracking rotation!
    float sustainedScatter = smoothstep(0.14, 0.65, dist) * step(0.05, heat);
    float targetHeat = clamp(max(cursorImpulse * 1.15, sustainedScatter * 0.92), 0.0, 1.0);

    float riseRate = 1.0 - exp(-dt * 20.0);
    float coolRate = 1.0 - exp(-dt * 3.1);
    float rate = targetHeat > heat ? riseRate : coolRate;
    float newHeat = mix(heat, targetHeat, rate);
    if (newHeat < 0.004) newHeat = 0.0;

    gl_FragColor = vec4(newPos, clamp(newHeat, 0.0, 1.0));
  }
`;

export const RENDER_PARTICLE_VERT = /* glsl */ `
  precision highp float;

  attribute vec2 aRefUv;

  uniform sampler2D tPosition;
  uniform sampler2D tVelocity;
  uniform sampler2D tHome;
  uniform sampler2D tHomeNormal;
  uniform sampler2D tMeta;

  uniform float uPixelRatio;
  uniform float uPointSizeBase;
  uniform vec2 uHeadRot;
  uniform vec2 uTorsoRot;
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vHeat;
  varying float vSeed;
  varying float vLayerType;
  varying float vAO;

  ${GLSL_SHARED_HELPERS}

  void main() {
    vec4 posData = texture2D(tPosition, aRefUv);
    vec4 homeData = texture2D(tHome, aRefUv);
    vec4 normData = texture2D(tHomeNormal, aRefUv);
    vec4 metaData = texture2D(tMeta, aRefUv);

    vec3 localPos = posData.xyz;
    float heat = posData.w;
    float headWeight = homeData.w;

    float sizeScale = metaData.x;
    float seed = metaData.y;
    float layerType = metaData.z;
    float ao = metaData.w;

    vec3 animNormal = computeAnimatedNormal(normData.xyz, headWeight, uHeadRot, uTorsoRot);

    vec4 worldPosition = modelMatrix * vec4(localPos, 1.0);
    vec4 mvPosition = viewMatrix * worldPosition;

    vWorldPos = worldPosition.xyz;
    vNormal = normalize(mat3(modelMatrix) * animNormal);
    vHeat = heat;
    vSeed = seed;
    vLayerType = layerType;
    vAO = ao;

    float microPulse = 0.95 + 0.05 * sin(uTime * 1.8 + seed * 18.0);
    float scatterScale = mix(1.0, 0.82, smoothstep(0.15, 0.9, heat));
    float perspectiveSize = (uPointSizeBase * sizeScale * microPulse * scatterScale) / max(-mvPosition.z, 0.8);

    gl_PointSize = clamp(perspectiveSize * uPixelRatio, 1.4, 15.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const RENDER_PARTICLE_FRAG = /* glsl */ `
  precision highp float;

  uniform vec3 uCamPos;
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vHeat;
  varying float vSeed;
  varying float vLayerType;
  varying float vAO;

  // Photorealistic architectural lab environment map for BLACK LIQUID METAL (obsidian mercury!)
  // Produces deep mirror-obsidian shadows with crisp curved white window-grid specular ribbons
  // on the left crown, temple, cheekbone, neck SCM, and chest — matching the reference image!
  vec3 sampleLabEnvironment(vec3 R) {
    vec3 d = normalize(R);

    // Rich dark interior ambient baseline (keeps liquid metal unmistakably BLACK obsidian!)
    vec3 env = mix(vec3(0.03, 0.035, 0.045), vec3(0.14, 0.16, 0.20), smoothstep(-0.2, 0.78, d.y));

    // 1. CRISP LEFT WINDOW-GRID DAYLIGHT REFLECTION (Iconic reference specular pattern!)
    float leftFacing = smoothstep(-0.18, -0.75, d.x);
    float windowVert = smoothstep(-0.26, 0.10, d.y) * smoothstep(0.86, 0.56, d.y);
    float windowMask = leftFacing * windowVert;

    if (windowMask > 0.001) {
      float invX = 1.0 / max(-d.x, 0.18);
      vec2 winUv = vec2(d.z * invX, d.y * invX);
      // Dark architectural window mullions dividing bright sunlit sky panes
      float vBar = smoothstep(0.075, 0.125, abs(fract(winUv.x * 1.5 + 0.22) - 0.5));
      float hBar = smoothstep(0.065, 0.11, abs(fract(winUv.y * 2.0 + 0.15) - 0.5));
      float paneOpen = vBar * hBar;

      vec3 daylight = mix(vec3(0.86, 0.90, 0.96), vec3(1.18, 1.22, 1.28), smoothstep(-0.05, 0.65, d.y));
      vec3 mullion = vec3(0.025, 0.03, 0.04);
      env = mix(env, mix(mullion, daylight, paneOpen), windowMask * 0.94);
    }

    // 2. CONVERGING LINEAR CEILING LED STRIPS (+Y crown & shoulder highlights)
    float ceilMask = smoothstep(0.55, 0.88, d.y);
    if (ceilMask > 0.001) {
      float invY = 1.0 / max(d.y, 0.22);
      vec2 ceilUv = vec2(d.x * invY, d.z * invY);
      float stripL = smoothstep(0.09, 0.02, abs(ceilUv.x + 0.52));
      float stripR = smoothstep(0.09, 0.02, abs(ceilUv.x - 0.52));
      float led = clamp(stripL + stripR, 0.0, 1.0);
      env += vec3(1.1, 1.13, 1.18) * led * ceilMask * 0.95;
    }

    // 3. TIGHT SPECULAR KEY & RIM HIGHLIGHTS (Sleek curved chrome-black highlights)
    vec3 keyDir = normalize(vec3(-0.62, 0.56, 0.54));
    float specTight = pow(max(dot(d, keyDir), 0.0), 42.0);
    env += vec3(0.95, 0.98, 1.0) * specTight * 0.92;

    vec3 rimDir = normalize(vec3(0.75, 0.42, 0.50));
    float rimSpec = pow(max(dot(d, rimDir), 0.0), 28.0);
    env += vec3(0.62, 0.68, 0.78) * rimSpec * 0.48;

    return env;
  }

  void main() {
    vec2 pt = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(pt, pt);
    if (r2 > 1.0) discard;

    float isHalo = step(0.75, vLayerType);
    float isSub = step(0.25, vLayerType) * (1.0 - isHalo);

    float edgeSoftness = mix(0.66, 0.36, isHalo);
    float alpha = 1.0 - smoothstep(edgeSoftness, 1.0, sqrt(r2));

    // Coherent liquid-metal surface normal with gentle 10% micro-droplet curvature
    // (preserves smooth continuous obsidian reflections without salt-and-pepper noise!)
    vec3 dropletNormal = vec3(pt.x, -pt.y, sqrt(max(0.0, 1.0 - r2)));
    vec3 N = normalize(mix(normalize(vNormal), dropletNormal, 0.10));
    vec3 V = normalize(uCamPos - vWorldPos);

    float NdotV = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - NdotV, 3.8);
    float fresnelRim = pow(1.0 - NdotV, 5.4);

    vec3 R = reflect(-V, N);
    vec3 envRefl = sampleLabEnvironment(R);

    // Rich, deep obsidian black liquid-metal core (matching reference black chrome figure!)
    float grainTone = 0.90 + vSeed * 0.20;
    vec3 obsidianBase = vec3(0.012, 0.014, 0.019) * grainTone;

    // Strong contrast between deep velvet-black core and crisp curved white window reflections
    float envLum = dot(envRefl, vec3(0.299, 0.587, 0.114));
    float windowHighlight = smoothstep(0.45, 1.08, envLum);

    float reflWeight = mix(0.14, 0.78, fresnel) * (0.48 + 0.52 * vAO);
    vec3 liquidMetalCol = obsidianBase
      + envRefl * (reflWeight * 0.62 + windowHighlight * 0.72 * vAO);

    // Crisp cool steel-mercury edge rim along silhouette curves
    liquidMetalCol += vec3(0.56, 0.62, 0.72) * fresnelRim * 0.42 * vAO;

    // Subtle micro-bead depth cue so individual liquid grains remain subtly readable up close
    float microCue = 0.90 + 0.14 * max(dot(dropletNormal, normalize(vec3(-0.45, 0.65, 0.6))), 0.0);
    liquidMetalCol *= microCue;

    // Subsurface core particles anchor deep pitch-black obsidian density (zero chest pinholes!)
    liquidMetalCol = mix(liquidMetalCol, vec3(0.018, 0.021, 0.028), isSub * 0.85);

    // =========================================================================
    // WARM INTERACTIVE PARTICLE REACTION (scattering.mp4 inspired)
    // Strictly localized to cursor-disturbed particles: smoothly shifts into
    // lighter, warmer satin-champagne / sunlit-amber metallic shades!
    // =========================================================================
    float heatCurve = smoothstep(0.05, 0.92, vHeat);
    vec3 warmMid = vec3(0.72, 0.58, 0.44);
    vec3 warmHigh = vec3(0.96, 0.85, 0.67);
    vec3 warmTone = mix(warmMid, warmHigh, smoothstep(0.20, 0.94, heatCurve));

    float warmShade = 0.80 + 0.28 * max(dot(dropletNormal, normalize(vec3(-0.4, 0.6, 0.7))), 0.0);
    vec3 excitedCol = warmTone * warmShade + vec3(0.08, 0.05, 0.02) * vSeed;

    vec3 finalCol = mix(liquidMetalCol, excitedCol, heatCurve * 0.92);

    float baseOpacity = mix(0.98, 0.54, isHalo);
    baseOpacity = mix(baseOpacity, 0.96, isSub);
    float finalAlpha = alpha * mix(baseOpacity, 0.93, heatCurve * 0.65);

    finalCol = finalCol / (1.0 + finalCol * 0.12);
    gl_FragColor = vec4(finalCol, finalAlpha);
  }
`;
