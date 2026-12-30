'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { generateBustParticles } from '@/lib/bustGeometry';
import { buildLabEnvironment } from '@/lib/labEnvironment';
import {
  RENDER_PARTICLE_FRAG,
  RENDER_PARTICLE_VERT,
  SIM_POSITION_FRAG,
  SIM_QUAD_VERT,
  SIM_VELOCITY_FRAG,
} from '@/shaders/particleShaders';

export interface HeroStageController {
  triggerLabPulse: () => void;
}

interface HeroCanvasStageProps {
  children?: React.ReactNode;
  controllerRef?: React.MutableRefObject<HeroStageController | null>;
  onReady?: () => void;
}

// Exact bust placement & proportions showcasing the pretty 3/4 facial profile,
// proportional swan neck, voluptuous bust, slender hourglass waist & sweeping hips
const BUST_POS = new THREE.Vector3(0.01, 0.93, 2.22);
const BUST_SCALE = 0.72;

// Graceful feminine 3/4 profile pose (clearly reveals pretty nose/lips/chin profile & hourglass curves!)
const REST_HEAD_YAW = 0.56;
const REST_HEAD_PITCH = -0.03;
const REST_TORSO_YAW = 0.32;
const REST_TORSO_PITCH = 0.0;

// Camera matching 1-point architectural lab perspective
const CAM_BASE_POS = new THREE.Vector3(0.0, 1.54, 5.38);
const CAM_LOOK_AT = new THREE.Vector3(0.0, 1.48, -9.5);

const INIT_POS_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D tHome;
  uniform vec3 uNeckPivot;
  uniform vec2 uHeadRot;
  uniform vec2 uTorsoRot;
  varying vec2 vUv;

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

  void main() {
    vec4 homeData = texture2D(tHome, vUv);
    vec3 p = homeData.xyz;
    float hw = homeData.w;
    vec3 rel = p - uNeckPivot;
    mat3 mHead = rotY(uHeadRot.x * hw) * rotX(uHeadRot.y * hw) * rotZ(-uHeadRot.x * 0.12 * hw);
    p = uNeckPivot + mHead * rel;
    mat3 mTorso = rotY(uTorsoRot.x) * rotX(uTorsoRot.y);
    p = mTorso * p;
    gl_FragColor = vec4(p, 0.0);
  }
`;

export default function HeroCanvasStage({
  children,
  controllerRef,
  onReady,
}: HeroCanvasStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labCanvasRef = useRef<HTMLCanvasElement>(null);
  const figureCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const labCanvas = labCanvasRef.current;
    const figureCanvas = figureCanvasRef.current;
    if (!container || !labCanvas || !figureCanvas) return;

    const getSize = () => ({
      width: Math.max(container.clientWidth, 1),
      height: Math.max(container.clientHeight, 1),
    });
    const { width, height } = getSize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // =========================================================================
    // 1. LAYER 1: 3D ARCHITECTURAL RESEARCH LAB RENDERER (Behind Typography)
    // =========================================================================
    const labRenderer = new THREE.WebGLRenderer({
      canvas: labCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    labRenderer.setPixelRatio(dpr);
    labRenderer.setSize(width, height, false);
    labRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    labRenderer.toneMappingExposure = 1.08;
    labRenderer.outputColorSpace = THREE.SRGBColorSpace;

    const labScene = new THREE.Scene();
    labScene.background = new THREE.Color(0xe3e7ec);
    // Subtle airy architectural atmospheric depth fog inside the lab
    labScene.fog = new THREE.FogExp2(0xe4e8ee, 0.036);

    const labCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    labCamera.position.copy(CAM_BASE_POS);
    labCamera.lookAt(CAM_LOOK_AT);

    const labEnv = buildLabEnvironment();
    labScene.add(labEnv.group);

    // =========================================================================
    // 2. LAYER 3: GPU-ACCELERATED LIQUID METAL PARTICLE FIGURE RENDERER
    //    (Transparent canvas composited cleanly IN FRONT OF Hero Typography!)
    // =========================================================================
    const figRenderer = new THREE.WebGLRenderer({
      canvas: figureCanvas,
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });
    figRenderer.setPixelRatio(dpr);
    figRenderer.setSize(width, height, false);
    figRenderer.setClearColor(0x000000, 0);
    figRenderer.outputColorSpace = THREE.SRGBColorSpace;

    const figScene = new THREE.Scene();
    const figCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    figCamera.position.copy(CAM_BASE_POS);
    figCamera.lookAt(CAM_LOOK_AT);

    // Detect float FBO texture precision cleanly for broad WebGL2 GPU compatibility
    const gl = figRenderer.getContext();
    const hasFloatFBO = !!gl.getExtension('EXT_color_buffer_float');
    const hasHalfFloatFBO = !!gl.getExtension('EXT_color_buffer_half_float');
    const simTexType = hasFloatFBO
      ? THREE.FloatType
      : hasHalfFloatFBO
      ? THREE.HalfFloatType
      : THREE.UnsignedByteType;

    // Generate 65,536 (256 x 256) anatomical bust surface + subsurface + edge halo particles
    const TEX_SIZE = 256;
    const bustData = generateBustParticles(TEX_SIZE);

    const makeDataTex = (data: Float32Array) => {
      const tex = new THREE.DataTexture(
        data,
        TEX_SIZE,
        TEX_SIZE,
        THREE.RGBAFormat,
        THREE.FloatType
      );
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      return tex;
    };

    const homeTex = makeDataTex(bustData.homePositions);
    const homeNormalTex = makeDataTex(bustData.homeNormals);
    const metaTex = makeDataTex(bustData.particleMeta);

    const makeSimTarget = () =>
      new THREE.WebGLRenderTarget(TEX_SIZE, TEX_SIZE, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        format: THREE.RGBAFormat,
        type: simTexType,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false,
      });

    const posTargets = [makeSimTarget(), makeSimTarget()];
    const velTargets = [makeSimTarget(), makeSimTarget()];

    const simScene = new THREE.Scene();
    const simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const simQuadGeo = new THREE.PlaneGeometry(2, 2);

    const neckPivotVec = new THREE.Vector3(...bustData.neckPivot);

    // One-shot initialization shader so particles begin cleanly in resting 3/4 pose on frame 0
    const initPosMat = new THREE.ShaderMaterial({
      vertexShader: SIM_QUAD_VERT,
      fragmentShader: INIT_POS_FRAG,
      uniforms: {
        tHome: { value: homeTex },
        uNeckPivot: { value: neckPivotVec },
        uHeadRot: { value: new THREE.Vector2(REST_HEAD_YAW, REST_HEAD_PITCH) },
        uTorsoRot: { value: new THREE.Vector2(REST_TORSO_YAW, REST_TORSO_PITCH) },
      },
    });
    const simQuad = new THREE.Mesh(simQuadGeo, initPosMat);
    simScene.add(simQuad);

    // Initialize both position targets & zero velocity targets
    figRenderer.setRenderTarget(posTargets[0]);
    figRenderer.render(simScene, simCamera);
    figRenderer.setRenderTarget(posTargets[1]);
    figRenderer.render(simScene, simCamera);

    figRenderer.setRenderTarget(velTargets[0]);
    figRenderer.setClearColor(0x000000, 0);
    figRenderer.clear();
    figRenderer.setRenderTarget(velTargets[1]);
    figRenderer.clear();
    figRenderer.setRenderTarget(null);

    // GPGPU Velocity & Position Simulation Materials
    const velUniforms = {
      tPosition: { value: posTargets[0].texture },
      tVelocity: { value: velTargets[0].texture },
      tHome: { value: homeTex },
      tMeta: { value: metaTex },
      uTime: { value: 0 },
      uDelta: { value: 0.016 },
      uNeckPivot: { value: neckPivotVec },
      uHeadRot: { value: new THREE.Vector2(REST_HEAD_YAW, REST_HEAD_PITCH) },
      uTorsoRot: { value: new THREE.Vector2(REST_TORSO_YAW, REST_TORSO_PITCH) },
      uRayOrigin: { value: new THREE.Vector3(0, 0, 10) },
      uRayDir: { value: new THREE.Vector3(0, 0, -1) },
      uCursorVel: { value: new THREE.Vector3(0, 0, 0) },
      uCursorSpeed: { value: 0 },
      uCursorActive: { value: 0 },
      uPulseStrength: { value: 0 },
    };

    const velMat = new THREE.ShaderMaterial({
      vertexShader: SIM_QUAD_VERT,
      fragmentShader: SIM_VELOCITY_FRAG,
      uniforms: velUniforms,
    });

    const posUniforms = {
      tPosition: { value: posTargets[0].texture },
      tVelocity: { value: velTargets[1].texture },
      tHome: { value: homeTex },
      tMeta: { value: metaTex },
      uTime: { value: 0 },
      uDelta: { value: 0.016 },
      uNeckPivot: { value: neckPivotVec },
      uHeadRot: { value: new THREE.Vector2(REST_HEAD_YAW, REST_HEAD_PITCH) },
      uTorsoRot: { value: new THREE.Vector2(REST_TORSO_YAW, REST_TORSO_PITCH) },
    };

    const posMat = new THREE.ShaderMaterial({
      vertexShader: SIM_QUAD_VERT,
      fragmentShader: SIM_POSITION_FRAG,
      uniforms: posUniforms,
    });

    // Particle Geometry (50,176 vertices referencing texel UVs)
    const particleGeo = new THREE.BufferGeometry();
    const dummyPositions = new Float32Array(bustData.count * 3);
    const refUvs = new Float32Array(bustData.count * 2);
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const i = y * TEX_SIZE + x;
        refUvs[i * 2] = (x + 0.5) / TEX_SIZE;
        refUvs[i * 2 + 1] = (y + 0.5) / TEX_SIZE;
      }
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(dummyPositions, 3));
    particleGeo.setAttribute('aRefUv', new THREE.BufferAttribute(refUvs, 2));

    const computePointSizeBase = (viewHeight: number) => {
      // Crisp, densely packed velvety liquid-metal droplets scaling cleanly across resolutions
      return Math.max(10.8, Math.min(19.0, (viewHeight / 900) * 15.0));
    };

    const renderUniforms = {
      tPosition: { value: posTargets[0].texture },
      tVelocity: { value: velTargets[0].texture },
      tHome: { value: homeTex },
      tHomeNormal: { value: homeNormalTex },
      tMeta: { value: metaTex },
      uPixelRatio: { value: dpr },
      uPointSizeBase: { value: computePointSizeBase(height) },
      uHeadRot: { value: new THREE.Vector2(REST_HEAD_YAW, REST_HEAD_PITCH) },
      uTorsoRot: { value: new THREE.Vector2(REST_TORSO_YAW, REST_TORSO_PITCH) },
      uCamPos: { value: CAM_BASE_POS.clone() },
      uTime: { value: 0 },
    };

    const renderMat = new THREE.ShaderMaterial({
      vertexShader: RENDER_PARTICLE_VERT,
      fragmentShader: RENDER_PARTICLE_FRAG,
      uniforms: renderUniforms,
      transparent: true,
      depthWrite: true,
      depthTest: true,
    });

    const particlePoints = new THREE.Points(particleGeo, renderMat);
    particlePoints.position.copy(BUST_POS);
    particlePoints.scale.setScalar(BUST_SCALE);
    particlePoints.frustumCulled = false;
    figScene.add(particlePoints);

    // =========================================================================
    // 3. POINTER, VELOCITY, HEAD LOOK-AT & CAMERA PARALLAX TRACKING
    // =========================================================================
    const pointerNdc = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    let pointerInside = false;
    let pointerHasMoved = false;
    let cursorActiveSmooth = 0;

    const raycaster = new THREE.Raycaster();
    const localRayOrigin = new THREE.Vector3();
    const localRayDir = new THREE.Vector3();
    const prevLocalHit = new THREE.Vector3();
    const currLocalHit = new THREE.Vector3();
    const smoothCursorVel = new THREE.Vector3();
    let hasPrevHit = false;
    let pulseStrength = 0;

    // Live smoothed pose angles
    const currentHeadRot = new THREE.Vector2(REST_HEAD_YAW, REST_HEAD_PITCH);
    const currentTorsoRot = new THREE.Vector2(REST_TORSO_YAW, REST_TORSO_PITCH);

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = -(((clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      pointerNdc.set(
        Math.max(-1.2, Math.min(1.2, nx)),
        Math.max(-1.2, Math.min(1.2, ny))
      );
      pointerInside = true;
      pointerHasMoved = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      pointerInside = false;
      hasPrevHit = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchEnd = () => {
      pointerInside = false;
      hasPrevHit = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);

    if (controllerRef) {
      controllerRef.current = {
        triggerLabPulse: () => {
          pulseStrength = 1.0;
        },
      };
    }

    // Expose inspection hook for automated visual/interaction verification
    (window as unknown as Record<string, unknown>).__HERO_DEBUG__ = {
      particleCount: bustData.count,
      hasFloatFBO,
      triggerPulse: () => {
        pulseStrength = 1.0;
      },
      setVirtualPointer: (nx: number, ny: number, active = true) => {
        pointerNdc.set(nx, ny);
        pointerInside = active;
        pointerHasMoved = active;
      },
      resetPose: () => {
        pointerInside = false;
        pointerHasMoved = false;
        hasPrevHit = false;
      },
    };

    // =========================================================================
    // 4. RESPONSIVE RESIZE HANDLER
    // =========================================================================
    const handleResize = () => {
      const { width: w, height: h } = getSize();
      const newDpr = Math.min(window.devicePixelRatio || 1, 2);
      const aspect = w / h;

      labCamera.aspect = aspect;
      labCamera.updateProjectionMatrix();
      labRenderer.setPixelRatio(newDpr);
      labRenderer.setSize(w, h, false);

      figCamera.aspect = aspect;
      figCamera.updateProjectionMatrix();
      figRenderer.setPixelRatio(newDpr);
      figRenderer.setSize(w, h, false);

      // Keep bust nicely framed on narrow/mobile viewports too
      const responsiveScale = aspect < 1.0 ? BUST_SCALE * Math.max(0.76, aspect * 0.92) : BUST_SCALE;
      particlePoints.scale.setScalar(responsiveScale);
      renderUniforms.uPixelRatio.value = newDpr;
      renderUniforms.uPointSizeBase.value = computePointSizeBase(h);
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // =========================================================================
    // 5. LOCKED-60FPS DUAL-CANVAS ANIMATION & GPGPU SIMULATION LOOP
    // =========================================================================
    let rafId = 0;
    let ping = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let notifiedReady = false;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // Smooth pointer & activation envelope
      const ptrLerp = 1.0 - Math.exp(-dt * 9.5);
      if (pointerInside) {
        smoothPointer.lerp(pointerNdc, ptrLerp);
      } else {
        smoothPointer.lerp(new THREE.Vector2(0, 0), 1.0 - Math.exp(-dt * 2.5));
      }

      const targetActive = pointerInside ? 1.0 : 0.0;
      cursorActiveSmooth += (targetActive - cursorActiveSmooth) * (1.0 - Math.exp(-dt * 10.0));

      // Subtle synchronized 3D camera parallax (gives independent depth between lab, holograms & bust!)
      const camX = CAM_BASE_POS.x + smoothPointer.x * 0.14;
      const camY = CAM_BASE_POS.y + smoothPointer.y * 0.07;
      labCamera.position.set(camX, camY, CAM_BASE_POS.z);
      labCamera.lookAt(CAM_LOOK_AT);
      figCamera.position.copy(labCamera.position);
      figCamera.quaternion.copy(labCamera.quaternion);
      figCamera.updateMatrixWorld();

      // Articulated Head Look-At (Aller.mp4 reference!)
      // At idle/before pointer interaction: holds iconic 3/4 profile from reference image.
      // When pointer moves: face smoothly rotates to look toward mouse direction!
      let targetHeadYaw = REST_HEAD_YAW;
      let targetHeadPitch = REST_HEAD_PITCH;
      let targetTorsoYaw = REST_TORSO_YAW;
      let targetTorsoPitch = REST_TORSO_PITCH;

      if (pointerHasMoved && pointerInside) {
        // GLSL column-major rotY: +yaw turns left (-X), -yaw turns right (+X)
        targetHeadYaw = -smoothPointer.x * 0.64 + 0.06;
        targetHeadPitch = smoothPointer.y * 0.28 - 0.03;
        targetTorsoYaw = -smoothPointer.x * 0.22 + 0.14;
        targetTorsoPitch = smoothPointer.y * 0.07;
      }

      const headLerp = 1.0 - Math.exp(-dt * 6.5);
      const torsoLerp = 1.0 - Math.exp(-dt * 3.8);
      currentHeadRot.x += (targetHeadYaw - currentHeadRot.x) * headLerp;
      currentHeadRot.y += (targetHeadPitch - currentHeadRot.y) * headLerp;
      currentTorsoRot.x += (targetTorsoYaw - currentTorsoRot.x) * torsoLerp;
      currentTorsoRot.y += (targetTorsoPitch - currentTorsoRot.y) * torsoLerp;

      // Compute exact 3D cursor ray & velocity in bust local space
      raycaster.setFromCamera(pointerNdc, figCamera);
      const curScale = particlePoints.scale.x;
      localRayOrigin
        .copy(raycaster.ray.origin)
        .sub(particlePoints.position)
        .divideScalar(curScale);
      localRayDir.copy(raycaster.ray.direction).normalize();

      // Intersect ray with bust front-interaction plane (z = 0.16 in local bust coords)
      if (Math.abs(localRayDir.z) > 1e-4) {
        const tHit = (0.16 - localRayOrigin.z) / localRayDir.z;
        currLocalHit.copy(localRayOrigin).addScaledVector(localRayDir, tHit);

        if (pointerInside && hasPrevHit && dt > 0.0001) {
          const rawVx = (currLocalHit.x - prevLocalHit.x) / dt;
          const rawVy = (currLocalHit.y - prevLocalHit.y) / dt;
          const rawVz = (currLocalHit.z - prevLocalHit.z) / dt;
          const velLerp = 1.0 - Math.exp(-dt * 14.0);
          smoothCursorVel.x += (THREE.MathUtils.clamp(rawVx, -12, 12) - smoothCursorVel.x) * velLerp;
          smoothCursorVel.y += (THREE.MathUtils.clamp(rawVy, -12, 12) - smoothCursorVel.y) * velLerp;
          smoothCursorVel.z += (THREE.MathUtils.clamp(rawVz, -12, 12) - smoothCursorVel.z) * velLerp;
        } else {
          smoothCursorVel.multiplyScalar(Math.pow(0.84, dt * 60));
        }
        prevLocalHit.copy(currLocalHit);
        if (pointerInside) hasPrevHit = true;
      }

      if (pulseStrength > 0.001) {
        pulseStrength *= Math.pow(0.84, dt * 60);
      } else {
        pulseStrength = 0;
      }

      // ---- GPGPU PASS 1: VELOCITY UPDATE ----
      const readIdx = ping;
      const writeIdx = 1 - ping;

      velUniforms.tPosition.value = posTargets[readIdx].texture;
      velUniforms.tVelocity.value = velTargets[readIdx].texture;
      velUniforms.uTime.value = elapsed;
      velUniforms.uDelta.value = dt;
      velUniforms.uHeadRot.value.copy(currentHeadRot);
      velUniforms.uTorsoRot.value.copy(currentTorsoRot);
      velUniforms.uRayOrigin.value.copy(localRayOrigin);
      velUniforms.uRayDir.value.copy(localRayDir);
      velUniforms.uCursorVel.value.copy(smoothCursorVel);
      velUniforms.uCursorSpeed.value = smoothCursorVel.length();
      velUniforms.uCursorActive.value = cursorActiveSmooth;
      velUniforms.uPulseStrength.value = pulseStrength;

      simQuad.material = velMat;
      figRenderer.setRenderTarget(velTargets[writeIdx]);
      figRenderer.render(simScene, simCamera);

      // ---- GPGPU PASS 2: POSITION & WARM EXCITATION UPDATE ----
      posUniforms.tPosition.value = posTargets[readIdx].texture;
      posUniforms.tVelocity.value = velTargets[writeIdx].texture;
      posUniforms.uTime.value = elapsed;
      posUniforms.uDelta.value = dt;
      posUniforms.uHeadRot.value.copy(currentHeadRot);
      posUniforms.uTorsoRot.value.copy(currentTorsoRot);

      simQuad.material = posMat;
      figRenderer.setRenderTarget(posTargets[writeIdx]);
      figRenderer.render(simScene, simCamera);

      // ---- PASS 3: RENDER LAYER 1 (3D LAB) & LAYER 3 (LIQUID METAL PARTICLES) ----
      figRenderer.setRenderTarget(null);

      labEnv.update(elapsed);
      labRenderer.render(labScene, labCamera);

      renderUniforms.tPosition.value = posTargets[writeIdx].texture;
      renderUniforms.tVelocity.value = velTargets[writeIdx].texture;
      renderUniforms.uHeadRot.value.copy(currentHeadRot);
      renderUniforms.uTorsoRot.value.copy(currentTorsoRot);
      renderUniforms.uCamPos.value.copy(figCamera.position);
      renderUniforms.uTime.value = elapsed;

      figRenderer.render(figScene, figCamera);

      ping = writeIdx;

      if (!notifiedReady) {
        notifiedReady = true;
        onReady?.();
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', handleResize);

      labEnv.dispose();
      homeTex.dispose();
      homeNormalTex.dispose();
      metaTex.dispose();
      posTargets[0].dispose();
      posTargets[1].dispose();
      velTargets[0].dispose();
      velTargets[1].dispose();
      simQuadGeo.dispose();
      initPosMat.dispose();
      velMat.dispose();
      posMat.dispose();
      particleGeo.dispose();
      renderMat.dispose();
      labRenderer.dispose();
      figRenderer.dispose();
    };
  }, [controllerRef, onReady]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      {/* LAYER 1: Independent 3D Architectural Research Lab + Glass Holograms */}
      <canvas
        ref={labCanvasRef}
        className="pointer-events-none absolute inset-0 z-10 block h-full w-full"
        aria-hidden="true"
      />

      {/* LAYER 2: Independent Hero Architectural Typography (Sandwiched cleanly behind particle figure!) */}
      <div className="pointer-events-none absolute inset-0 z-20">{children}</div>

      {/* LAYER 3: Independent Interactive 3D GPGPU Liquid-Metal Particle Humanoid Figure */}
      <canvas
        ref={figureCanvasRef}
        className="pointer-events-none absolute inset-0 z-30 block h-full w-full"
        aria-label="Interactive liquid metal humanoid particle figure"
      />
    </div>
  );
}
