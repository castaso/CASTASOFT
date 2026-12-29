import * as THREE from 'three';
import {
  createBrushedSteelTexture,
  createConcreteFloorTextures,
  createExteriorCampusTexture,
  createFloorSunCausticsTexture,
  createNeuralGlassTexture,
  createServerRackTexture,
} from './labTextures';

export interface LabEnvironmentHandle {
  group: THREE.Group;
  hologramPanels: THREE.Mesh[];
  update: (time: number) => void;
  dispose: () => void;
}

/**
 * Refined 3D Architectural AI Research Laboratory scene with exact reference
 * proportions, airy bright backdrop behind the central figure, slimmer brushed
 * steel column, crisp glass server room on the right, and floating neural monoliths.
 */
export function buildLabEnvironment(): LabEnvironmentHandle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const hologramPanels: THREE.Mesh[] = [];

  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  // =========================================================================
  // LIGHTING (High-key architectural daylight from left windows + clean overhead fill)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xf6f9fd, 0xd4d9e0, 1.48);
  group.add(hemiLight);

  const windowKeyLight = new THREE.DirectionalLight(0xfffdf9, 1.55);
  windowKeyLight.position.set(-8.5, 5.8, 3.4);
  group.add(windowKeyLight);

  const fillLight = new THREE.DirectionalLight(0xe4ecf6, 0.62);
  fillLight.position.set(5.5, 4.5, 4.2);
  group.add(fillLight);

  // =========================================================================
  // SHARED ARCHITECTURAL MATERIALS
  // =========================================================================
  const matteWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe8ebef,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const brightWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf3f5f8,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  const ceilingSoffitMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xebedf1,
      roughness: 0.84,
      metalness: 0.03,
    })
  );

  const shadowTrackMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8a919b,
      roughness: 0.72,
      metalness: 0.22,
    })
  );

  const mullionMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8f97a2,
      roughness: 0.34,
      metalness: 0.58,
    })
  );

  const sleekGlassSeamMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9fa8b3,
      roughness: 0.3,
      metalness: 0.65,
    })
  );

  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x454c57,
      roughness: 0.42,
      metalness: 0.6,
    })
  );

  const ledEmissiveMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  const archGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcebf2,
      transparent: true,
      opacity: 0.20,
      roughness: 0.07,
      metalness: 0.04,
      reflectivity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  // =========================================================================
  // 1. POLISHED CONCRETE FLOOR + DIAGONAL WINDOW SUNLIGHT SHAFTS
  // =========================================================================
  const { map: floorMap, roughnessMap: floorRough } = createConcreteFloorTextures();
  track(floorMap);
  track(floorRough);

  const floorGeo = track(new THREE.PlaneGeometry(20, 28));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorMap,
      roughnessMap: floorRough,
      roughness: 0.40,
      metalness: 0.08,
      color: 0xe9ecef,
    })
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -4.5);
  group.add(floor);

  const sunCausticsTex = track(createFloorSunCausticsTexture());
  const causticsGeo = track(new THREE.PlaneGeometry(12.2, 17.5));
  const causticsMat = track(
    new THREE.MeshBasicMaterial({
      map: sunCausticsTex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const floorCaustics = new THREE.Mesh(causticsGeo, causticsMat);
  floorCaustics.rotation.x = -Math.PI / 2;
  floorCaustics.position.set(-0.4, 0.008, -1.6);
  group.add(floorCaustics);

  // =========================================================================
  // 2. EXTERIOR SUNLIT CAMPUS & TREES + LEFT FLOOR-TO-CEILING GRID WINDOWS
  // =========================================================================
  const exteriorTex = track(createExteriorCampusTexture());
  const exteriorGeo = track(new THREE.PlaneGeometry(26, 10.2));
  const exteriorMat = track(new THREE.MeshBasicMaterial({ map: exteriorTex }));
  const exteriorBackdrop = new THREE.Mesh(exteriorGeo, exteriorMat);
  exteriorBackdrop.rotation.y = Math.PI / 2;
  exteriorBackdrop.position.set(-7.6, 3.1, -2.2);
  group.add(exteriorBackdrop);

  const extSkyGeo = track(new THREE.PlaneGeometry(6.5, 24));
  const extSkyMat = track(new THREE.MeshBasicMaterial({ color: 0xf5f9fd }));
  const extSky = new THREE.Mesh(extSkyGeo, extSkyMat);
  extSky.rotation.x = Math.PI / 2;
  extSky.position.set(-6.4, 6.2, -2.5);
  group.add(extSky);

  const winWallX = -5.1;
  const vPostGeo = track(new THREE.BoxGeometry(0.14, 5.8, 0.11));
  const zPosts = [4.5, 2.75, 1.0, -0.75, -2.5, -4.25, -6.0, -7.8];
  for (const zp of zPosts) {
    const post = new THREE.Mesh(vPostGeo, mullionMat);
    post.position.set(winWallX, 2.8, zp);
    group.add(post);
  }

  const hTransomGeo = track(new THREE.BoxGeometry(0.12, 0.085, 14.8));
  const yTransoms = [0.07, 1.32, 2.68, 4.02, 5.25];
  for (const yt of yTransoms) {
    const transom = new THREE.Mesh(hTransomGeo, mullionMat);
    transom.position.set(winWallX, yt, -1.6);
    group.add(transom);
  }

  const leftGlassGeo = track(new THREE.PlaneGeometry(14.8, 5.6));
  const leftGlass = new THREE.Mesh(leftGlassGeo, archGlassMat);
  leftGlass.rotation.y = Math.PI / 2;
  leftGlass.position.set(winWallX + 0.05, 2.75, -1.6);
  group.add(leftGlass);

  const sillGeo = track(new THREE.BoxGeometry(0.42, 0.14, 15.0));
  const sill = new THREE.Mesh(sillGeo, matteWallMat);
  sill.position.set(winWallX + 0.12, 0.07, -1.6);
  group.add(sill);

  // =========================================================================
  // 3. SLIM BRUSHED STAINLESS STEEL COLUMN (Refined proportion matching reference!)
  // =========================================================================
  const steelTex = track(createBrushedSteelTexture());
  const colGeo = track(new THREE.CylinderGeometry(0.20, 0.20, 5.6, 36));
  const colMat = track(
    new THREE.MeshStandardMaterial({
      map: steelTex,
      roughness: 0.22,
      metalness: 0.80,
      color: 0xecf0f5,
    })
  );
  const steelColumn = new THREE.Mesh(colGeo, colMat);
  steelColumn.position.set(-3.05, 2.8, -2.35);
  group.add(steelColumn);

  // =========================================================================
  // 4. CEILING COFFERS & CONVERGING LINEAR LED LIGHT STRIPS
  // =========================================================================
  const mainCeilingGeo = track(new THREE.PlaneGeometry(14.0, 21.0));
  const mainCeiling = new THREE.Mesh(mainCeilingGeo, ceilingSoffitMat);
  mainCeiling.rotation.x = Math.PI / 2;
  mainCeiling.position.set(0.2, 5.38, -2.5);
  group.add(mainCeiling);

  const sideBeamGeo = track(new THREE.BoxGeometry(2.8, 0.28, 15.2));
  const leftCeilingBeam = new THREE.Mesh(sideBeamGeo, brightWallMat);
  leftCeilingBeam.position.set(-3.9, 5.26, -1.8);
  group.add(leftCeilingBeam);

  const rightCeilingBeam = new THREE.Mesh(sideBeamGeo, brightWallMat);
  rightCeilingBeam.position.set(4.15, 5.26, -1.8);
  group.add(rightCeilingBeam);

  // Slim sleek architectural shadow reveals (much cleaner & subtler)
  const revealGeo = track(new THREE.BoxGeometry(0.065, 0.09, 13.5));
  for (const rx of [-2.42, -1.52, 1.52, 2.42]) {
    const rev = new THREE.Mesh(revealGeo, shadowTrackMat);
    rev.position.set(rx, 5.35, -1.5);
    group.add(rev);
  }

  // Crisp converging linear ceiling LED strips
  const longLedGeo = track(new THREE.BoxGeometry(0.055, 0.025, 12.6));
  const ledLeft = new THREE.Mesh(longLedGeo, ledEmissiveMat);
  ledLeft.position.set(-1.92, 5.36, -1.2);
  group.add(ledLeft);

  const ledRight = new THREE.Mesh(longLedGeo, ledEmissiveMat);
  ledRight.position.set(1.92, 5.36, -1.2);
  group.add(ledRight);

  const crossLedGeo = track(new THREE.BoxGeometry(2.95, 0.025, 0.05));
  const ledCross = new THREE.Mesh(crossLedGeo, ledEmissiveMat);
  ledCross.position.set(0.0, 5.36, -5.8);
  group.add(ledCross);

  // =========================================================================
  // 5. CENTRAL UPPER ARCHITECTURAL WALL BAY (Clean bright backdrop for Typography!)
  // =========================================================================
  const headerBayGeo = track(new THREE.BoxGeometry(7.2, 2.75, 0.55));
  const headerBay = new THREE.Mesh(headerBayGeo, brightWallMat);
  headerBay.position.set(0.0, 4.02, -7.2);
  group.add(headerBay);

  const pierGeo = track(new THREE.BoxGeometry(1.1, 2.7, 0.65));
  const leftPier = new THREE.Mesh(pierGeo, matteWallMat);
  leftPier.position.set(-3.15, 1.35, -7.15);
  group.add(leftPier);

  const rightPier = new THREE.Mesh(pierGeo, matteWallMat);
  rightPier.position.set(3.15, 1.35, -7.15);
  group.add(rightPier);

  // =========================================================================
  // 6. UPPER-RIGHT GLASS-RAILED MEZZANINE BALCONY
  // =========================================================================
  const mezzSlabGeo = track(new THREE.BoxGeometry(3.5, 0.40, 14.2));
  const mezzSlab = new THREE.Mesh(mezzSlabGeo, brightWallMat);
  mezzSlab.position.set(4.8, 3.0, -1.1);
  group.add(mezzSlab);

  const mezzLedGeo = track(new THREE.BoxGeometry(0.06, 0.045, 13.8));
  const mezzLed = new THREE.Mesh(mezzLedGeo, ledEmissiveMat);
  mezzLed.position.set(3.08, 2.81, -1.1);
  group.add(mezzLed);

  const mezzGlassGeo = track(new THREE.PlaneGeometry(13.8, 1.12));
  const mezzGlass = new THREE.Mesh(mezzGlassGeo, archGlassMat);
  mezzGlass.rotation.y = -Math.PI / 2;
  mezzGlass.position.set(3.12, 3.76, -1.1);
  group.add(mezzGlass);

  const handrailGeo = track(new THREE.BoxGeometry(0.045, 0.04, 14.0));
  const handrail = new THREE.Mesh(handrailGeo, darkMetalMat);
  handrail.position.set(3.12, 4.33, -1.1);
  group.add(handrail);

  const railPostGeo = track(new THREE.BoxGeometry(0.028, 1.12, 0.028));
  for (const rz of [4.2, 2.1, 0.0, -2.1, -4.2, -6.3]) {
    const rp = new THREE.Mesh(railPostGeo, sleekGlassSeamMat);
    rp.position.set(3.12, 3.76, rz);
    group.add(rp);
  }

  const mezzWallGeo = track(new THREE.PlaneGeometry(14.6, 2.8));
  const mezzWall = new THREE.Mesh(mezzWallGeo, matteWallMat);
  mezzWall.rotation.y = -Math.PI / 2;
  mezzWall.position.set(6.2, 4.15, -1.1);
  group.add(mezzWall);

  // =========================================================================
  // 7. RIGHT GLASS-WALLED SERVER ROOM & FOREGROUND LAB BENCH
  // =========================================================================
  const rightGlassWallGeo = track(new THREE.PlaneGeometry(12.4, 2.78));
  const rightGlassWall = new THREE.Mesh(rightGlassWallGeo, archGlassMat);
  rightGlassWall.rotation.y = -Math.PI / 2;
  rightGlassWall.position.set(3.15, 1.39, -0.7);
  group.add(rightGlassWall);

  // Sleek thin stainless architectural glass seams (no chunky dark bars!)
  const glassSeamGeo = track(new THREE.BoxGeometry(0.022, 2.78, 0.022));
  for (const gz of [4.2, 2.1, 0.0, -2.1, -4.2, -6.3]) {
    const seam = new THREE.Mesh(glassSeamGeo, sleekGlassSeamMat);
    seam.position.set(3.15, 1.39, gz);
    group.add(seam);
  }

  const rightBackWallGeo = track(new THREE.PlaneGeometry(14.0, 2.9));
  const rightBackWall = new THREE.Mesh(rightBackWallGeo, matteWallMat);
  rightBackWall.rotation.y = -Math.PI / 2;
  rightBackWall.position.set(6.2, 1.45, -1.2);
  group.add(rightBackWall);

  const { map: rackMap, emissiveMap: rackEmissive } = createServerRackTexture();
  track(rackMap);
  track(rackEmissive);

  const rackGeo = track(new THREE.BoxGeometry(0.68, 1.98, 0.78));
  const rackMat = track(
    new THREE.MeshStandardMaterial({
      map: rackMap,
      emissiveMap: rackEmissive,
      emissive: new THREE.Color(0x6ad0ff),
      emissiveIntensity: 0.9,
      roughness: 0.42,
      metalness: 0.55,
    })
  );
  const rackSideMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1b2029,
      roughness: 0.5,
      metalness: 0.45,
    })
  );

  // Recessed server racks neatly inside right glass data-center room (matching reference!)
  const rackMats = [rackSideMat, rackMat, rackSideMat, rackSideMat, rackMat, rackSideMat];
  for (let r = 0; r < 4; r++) {
    const rack = new THREE.Mesh(rackGeo, rackMats);
    rack.position.set(4.35 + (r % 2) * 0.78, 0.99, -5.0 + Math.floor(r / 2) * 1.1);
    group.add(rack);
  }

  // Server room ceiling linear lights
  const srvLedGeo = track(new THREE.BoxGeometry(1.5, 0.022, 0.045));
  for (const sz of [-5.2, -3.4, -1.6, 0.4]) {
    const sled = new THREE.Mesh(srvLedGeo, ledEmissiveMat);
    sled.position.set(4.55, 2.77, sz);
    group.add(sled);
  }

  // Sleek white lab workbench & glassware on far right foreground
  const benchGeo = track(new THREE.BoxGeometry(1.35, 0.90, 2.6));
  const bench = new THREE.Mesh(benchGeo, brightWallMat);
  bench.position.set(5.15, 0.45, 1.85);
  group.add(bench);

  const beakerGeo = track(new THREE.CylinderGeometry(0.07, 0.075, 0.24, 16));
  const beaker1 = new THREE.Mesh(beakerGeo, archGlassMat);
  beaker1.position.set(4.7, 1.04, 1.4);
  group.add(beaker1);
  const beaker2 = new THREE.Mesh(beakerGeo, archGlassMat);
  beaker2.position.set(4.8, 1.02, 1.8);
  group.add(beaker2);

  // =========================================================================
  // 8. BRIGHT, AIRY REAR CORRIDOR (High-key pale contrast behind dark liquid-metal head!)
  // =========================================================================
  const rearWallGeo = track(new THREE.PlaneGeometry(11.0, 5.5));
  const rearWall = new THREE.Mesh(rearWallGeo, brightWallMat);
  rearWall.position.set(0.0, 2.6, -13.4);
  group.add(rearWall);

  const rearSideGeo = track(new THREE.PlaneGeometry(6.5, 3.2));
  const rearLeftWall = new THREE.Mesh(rearSideGeo, brightWallMat);
  rearLeftWall.rotation.y = Math.PI / 2;
  rearLeftWall.position.set(-4.4, 1.6, -10.2);
  group.add(rearLeftWall);

  const rearRightWall = new THREE.Mesh(rearSideGeo, brightWallMat);
  rearRightWall.rotation.y = -Math.PI / 2;
  rearRightWall.position.set(4.4, 1.6, -10.2);
  group.add(rearRightWall);

  // Soft pale architectural lab cabinets far back (subtle texture without darkening behind head!)
  const paleCabinetMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcad0d8,
      roughness: 0.55,
      metalness: 0.25,
    })
  );
  const paleCabGeo = track(new THREE.BoxGeometry(0.7, 1.9, 0.7));
  for (const bx of [-2.45, -1.65, 1.65, 2.45]) {
    const cab = new THREE.Mesh(paleCabGeo, paleCabinetMat);
    cab.position.set(bx, 0.95, -11.6);
    group.add(cab);
  }

  // Clean distant white lab desk & slim monitors
  const deskGeo = track(new THREE.BoxGeometry(2.6, 0.055, 0.85));
  const desk = new THREE.Mesh(deskGeo, brightWallMat);
  desk.position.set(0.0, 0.78, -9.8);
  group.add(desk);

  const deskLegGeo = track(new THREE.BoxGeometry(0.05, 0.78, 0.7));
  for (const dx of [-1.2, 1.2]) {
    const leg = new THREE.Mesh(deskLegGeo, sleekGlassSeamMat);
    leg.position.set(dx, 0.39, -9.8);
    group.add(leg);
  }

  const monitorGeo = track(new THREE.BoxGeometry(0.54, 0.32, 0.03));
  const softMonMat = track(
    new THREE.MeshStandardMaterial({ color: 0x7c8490, roughness: 0.4, metalness: 0.4 })
  );
  for (const mx of [-0.65, 0.65]) {
    const mon = new THREE.Mesh(monitorGeo, softMonMat);
    mon.position.set(mx, 1.07, -9.85);
    group.add(mon);
  }

  const rearLedGeo = track(new THREE.BoxGeometry(3.4, 0.03, 0.06));
  for (const rz of [-8.8, -10.6]) {
    const rled = new THREE.Mesh(rearLedGeo, ledEmissiveMat);
    rled.position.set(0.0, 2.75, rz);
    group.add(rled);
  }

  // =========================================================================
  // 9. INDEPENDENT FLOATING GLASS NEURAL-NETWORK HOLOGRAM PANELS
  // =========================================================================
  const leftHoloTex = track(createNeuralGlassTexture('left'));
  const rightHoloTex = track(createNeuralGlassTexture('right'));
  const midHoloTex = track(createNeuralGlassTexture('mid'));

  const addHologramPanel = (
    tex: THREE.CanvasTexture,
    w: number,
    h: number,
    pos: [number, number, number],
    rotY: number,
    withFloorStand: boolean,
    opacity = 0.86
  ) => {
    const panelGroup = new THREE.Group();
    panelGroup.position.set(pos[0], pos[1], pos[2]);
    panelGroup.rotation.y = rotY;

    const geo = track(new THREE.PlaneGeometry(w, h));
    const mat = track(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.baseOpacity = opacity;
    mesh.userData.phase = pos[0] * 1.3 + pos[2];
    panelGroup.add(mesh);
    hologramPanels.push(mesh);

    // Ultra-slim brushed-aluminum architectural floor shoe (subtle & refined!)
    if (withFloorStand) {
      const standBaseGeo = track(new THREE.BoxGeometry(w * 0.96, 0.022, 0.08));
      const standBase = new THREE.Mesh(standBaseGeo, sleekGlassSeamMat);
      standBase.position.set(0, -h * 0.5 - 0.015, 0);
      panelGroup.add(standBase);

      const clampGeo = track(new THREE.BoxGeometry(0.06, 0.07, 0.04));
      for (const cx of [-w * 0.36, w * 0.36]) {
        const clamp = new THREE.Mesh(clampGeo, sleekGlassSeamMat);
        clamp.position.set(cx, -h * 0.5 + 0.02, 0);
        panelGroup.add(clamp);
      }
    }

    group.add(panelGroup);
  };

  addHologramPanel(leftHoloTex, 2.35, 1.56, [-2.68, 0.86, 0.65], 0.98, true, 0.88);
  addHologramPanel(rightHoloTex, 2.25, 1.46, [2.88, 1.24, 0.85], -0.98, false, 0.86);
  addHologramPanel(midHoloTex, 1.65, 1.06, [-1.92, 1.15, -4.4], 0.05, false, 0.55);
  addHologramPanel(midHoloTex, 1.65, 1.06, [1.92, 1.15, -4.4], -0.05, false, 0.55);

  return {
    group,
    hologramPanels,
    update(time: number) {
      for (const panel of hologramPanels) {
        const mat = panel.material as THREE.MeshBasicMaterial;
        const base = (panel.userData.baseOpacity as number) ?? 0.84;
        const phase = (panel.userData.phase as number) ?? 0;
        mat.opacity = base * (0.94 + 0.06 * Math.sin(time * 0.85 + phase));
      }
    },
    dispose() {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
