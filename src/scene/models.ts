import * as THREE from 'three';
import {
  createCollegeSubSignTexture,
  createGateMainSignTexture,
  createRestroomSignTexture,
  createSmallPlaqueTexture,
} from './textures';

export interface NightLightRig {
  windowMaterials: THREE.MeshStandardMaterial[];
  lanternMaterials: THREE.MeshStandardMaterial[];
  pointLights: { light: THREE.PointLight; maxIntensity: number }[];
}

export interface AnimatedPropRefs {
  pigs: THREE.Group[];
  frogs: THREE.Group[];
  smokePuffs: { mesh: THREE.Mesh; baseY: number; offset: number }[];
  waterMeshes: THREE.Mesh[];
  fairyBulbs: THREE.Mesh[];
}

export interface ClickableEntry {
  locationId: string;
  group: THREE.Group;
}

export interface CampusBuildResult {
  root: THREE.Group;
  nightRig: NightLightRig;
  animated: AnimatedPropRefs;
  clickables: ClickableEntry[];
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export function buildCampusModels(
  maxAnisotropy: number,
  contactShadowTex: THREE.Texture,
  enableShadows: boolean,
): CampusBuildResult {
  const root = new THREE.Group();
  const nightRig: NightLightRig = {
    windowMaterials: [],
    lanternMaterials: [],
    pointLights: [],
  };
  const animated: AnimatedPropRefs = {
    pigs: [],
    frogs: [],
    smokePuffs: [],
    waterMeshes: [],
    fairyBulbs: [],
  };
  const clickables: ClickableEntry[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const setShadows = (obj: THREE.Object3D, cast = true, receive = true) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = enableShadows && cast;
        child.receiveShadow = enableShadows && receive;
      }
    });
  };

  const addContactShadow = (parent: THREE.Group, sx: number, sz: number) => {
    const geo = trackGeo(new THREE.PlaneGeometry(sx, sz));
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      }),
    );
    const plane = new THREE.Mesh(geo, mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0.02;
    parent.add(plane);
  };

  const makeWindowMat = (tint = 0x93c5fd) => {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: tint,
        roughness: 0.14,
        metalness: 0.15,
        emissive: new THREE.Color(0xffb84d),
        emissiveIntensity: 0,
      }),
    );
    nightRig.windowMaterials.push(mat);
    return mat;
  };

  const makeLanternMat = (color = 0xfff3c4) => {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.2,
        metalness: 0.05,
        emissive: new THREE.Color(0xffca57),
        emissiveIntensity: 0.05,
      }),
    );
    nightRig.lanternMaterials.push(mat);
    return mat;
  };

  const addNightLight = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    maxIntensity: number,
    distance = 14,
    color = 0xffbe5c,
  ) => {
    const pt = new THREE.PointLight(color, 0, distance, 1.6);
    pt.position.set(x, y, z);
    parent.add(pt);
    nightRig.pointLights.push({ light: pt, maxIntensity });
    return pt;
  };

  // Shared materials with crisp roughness contrast
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.85, metalness: 0.02 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3618, roughness: 0.88, metalness: 0.02 }));
  const lightWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.78, metalness: 0.02 }));
  const whiteFenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52, metalness: 0.02 }));
  const creamWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72, metalness: 0.02 }));
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9, metalness: 0.02 }));
  const metalDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.75 }));
  const terracottaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.76, metalness: 0.04 }));
  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.96, metalness: 0.0 }));
  const pathStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe7d8bd, roughness: 0.88, metalness: 0.02 }));

  // =========================================================================
  // 0. PATHWAYS & STEPPING STONES
  // =========================================================================
  const pathsGroup = new THREE.Group();
  const mainWalkGeo = trackGeo(new THREE.BoxGeometry(3.6, 0.06, 22));
  const mainWalk = new THREE.Mesh(mainWalkGeo, pathStoneMat);
  mainWalk.position.set(0, 0.03, 14.5);
  mainWalk.receiveShadow = enableShadows;
  pathsGroup.add(mainWalk);

  // Branch paths to left buildings & right garden
  const leftWalkGeo = trackGeo(new THREE.BoxGeometry(18, 0.055, 2.4));
  const leftWalk = new THREE.Mesh(leftWalkGeo, pathStoneMat);
  leftWalk.position.set(-10.5, 0.028, 12);
  leftWalk.receiveShadow = enableShadows;
  pathsGroup.add(leftWalk);

  const leftNorthWalkGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.055, 38));
  const leftNorthWalk = new THREE.Mesh(leftNorthWalkGeo, pathStoneMat);
  leftNorthWalk.position.set(-16.2, 0.028, -5);
  leftNorthWalk.receiveShadow = enableShadows;
  pathsGroup.add(leftNorthWalk);

  const rightWalkGeo = trackGeo(new THREE.BoxGeometry(13, 0.055, 2.4));
  const rightWalk = new THREE.Mesh(rightWalkGeo, pathStoneMat);
  rightWalk.position.set(6.5, 0.028, 9.5);
  rightWalk.receiveShadow = enableShadows;
  pathsGroup.add(rightWalk);

  // Cute stepping stones from center arch north toward big tree
  const stoneStepGeo = trackGeo(new THREE.CylinderGeometry(0.65, 0.72, 0.07, 7));
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(stoneStepGeo, stoneMat);
    s.position.set((i % 2 === 0 ? -0.45 : 0.45), 0.035, 1.5 - i * 2.4);
    s.receiveShadow = enableShadows;
    pathsGroup.add(s);
  }
  root.add(pathsGroup);

  // =========================================================================
  // 1. FRONT / SOUTH: ENTRANCE GATE & SCHOOL SIGN ("ชีวถี") + WHITE FENCE
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 23);
  addContactShadow(gateGroup, 10.5, 4.5);

  const pillarCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b87d, roughness: 0.65, metalness: 0.04 }));
  const pillarCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, metalness: 0.05 }));

  for (const side of [-1, 1]) {
    const px = side * 3.8;
    // Base plinth
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.7, 1.5)), pillarCapMat);
    plinth.position.set(px, 0.35, 0);
    gateGroup.add(plinth);
    // Main column
    const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 4.5, 1.05)), pillarCreamMat);
    col.position.set(px, 2.95, 0);
    gateGroup.add(col);
    // Column collar
    const collar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.35, 1.35)), pillarCapMat);
    collar.position.set(px, 5.2, 0);
    gateGroup.add(collar);
    // Gate post lantern
    const lampStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 6)), metalDarkMat);
    lampStem.position.set(px, 5.55, 0);
    gateGroup.add(lampStem);
    const bulbMat = makeLanternMat(0xfffbeb);
    const bulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), bulbMat);
    bulb.position.set(px, 5.9, 0);
    gateGroup.add(bulb);
    const lampHat = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.48, 0.28, 6)), metalDarkMat);
    lampHat.position.set(px, 6.22, 0);
    gateGroup.add(lampHat);
  }

  // Upper lintel beam
  const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.85, 0.7)), creamWallMat);
  lintel.position.set(0, 5.25, 0);
  gateGroup.add(lintel);

  const lintelRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.1, 0.28, 1.15)), pillarCapMat);
  lintelRoof.position.set(0, 6.25, 0);
  gateGroup.add(lintelRoof);

  // Main upper signboard ("ชีวถี · ศูนย์การเรียนรู้เศรษฐกิจพอเพียง")
  const mainSignTex = trackTex(createGateMainSignTexture(maxAnisotropy));
  const mainSignMat = trackMat(new THREE.MeshStandardMaterial({ map: mainSignTex, roughness: 0.45, metalness: 0.05 }));
  const mainSignFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 1.55)), mainSignMat);
  mainSignFront.position.set(0, 5.25, 0.37);
  gateGroup.add(mainSignFront);
  const mainSignBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 1.55)), mainSignMat);
  mainSignBack.position.set(0, 5.25, -0.37);
  mainSignBack.rotation.y = Math.PI;
  gateGroup.add(mainSignBack);

  // Hanging dark-wood sub-sign ("วิทยาลัยเกษตรและเทคโนโลยีพะเยา")
  const subSignTex = trackTex(createCollegeSubSignTexture(maxAnisotropy));
  const subSignMat = trackMat(new THREE.MeshStandardMaterial({ map: subSignTex, roughness: 0.5, metalness: 0.05 }));
  const subSignBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 1.15, 0.14)), darkWoodMat);
  subSignBoard.position.set(0, 3.55, 0);
  gateGroup.add(subSignBoard);
  const subSignFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.45, 1.05)), subSignMat);
  subSignFace.position.set(0, 3.55, 0.08);
  gateGroup.add(subSignFace);
  const subSignFaceBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.45, 1.05)), subSignMat);
  subSignFaceBack.position.set(0, 3.55, -0.08);
  subSignFaceBack.rotation.y = Math.PI;
  gateGroup.add(subSignFaceBack);

  // Hanging chains
  for (const cx of [-1.6, 1.6]) {
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 6)), metalDarkMat);
    chain.position.set(cx, 4.25, 0);
    gateGroup.add(chain);
  }

  addNightLight(gateGroup, 0, 5.4, 1.5, 5.5, 16, 0xffcc70);
  addNightLight(gateGroup, -3.8, 6.0, 0, 3.5, 12, 0xffcc70);
  addNightLight(gateGroup, 3.8, 6.0, 0, 3.5, 12, 0xffcc70);

  setShadows(gateGroup, true, true);
  root.add(gateGroup);
  clickables.push({ locationId: 'gate', group: gateGroup });

  // Southern White Picket Fence (InstancedMesh for crisp performance)
  const picketCountLeft = 24;
  const picketCountRight = 24;
  const totalPickets = picketCountLeft + picketCountRight;
  const picketGeo = trackGeo(new THREE.BoxGeometry(0.42, 1.75, 0.14));
  const picketInst = new THREE.InstancedMesh(picketGeo, whiteFenceMat, totalPickets);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  for (let i = 0; i < picketCountLeft; i++) {
    dummy.position.set(-5.2 - i * 0.95, 0.88, 23.4);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    picketInst.setMatrixAt(pIdx++, dummy.matrix);
  }
  for (let i = 0; i < picketCountRight; i++) {
    dummy.position.set(5.2 + i * 0.95, 0.88, 23.4);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    picketInst.setMatrixAt(pIdx++, dummy.matrix);
  }
  picketInst.instanceMatrix.needsUpdate = true;
  picketInst.computeBoundingSphere();
  picketInst.castShadow = enableShadows;
  picketInst.receiveShadow = enableShadows;
  root.add(picketInst);

  // Horizontal fence rails left & right
  for (const [rx, rw] of [
    [-16.1, 22.8],
    [16.1, 22.8],
  ]) {
    for (const ry of [0.5, 1.35]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, 0.12, 0.1)), whiteFenceMat);
      rail.position.set(rx, ry, 23.36);
      rail.castShadow = enableShadows;
      root.add(rail);
    }
  }

  // Flowering green hedge along left-front fence (matching reference map!)
  const hedgeLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8c2a, roughness: 0.85 }));
  const hedgeFlowerPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.6 }));
  const hedgeFlowerCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 }));
  const hedgeGroup = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const hx = -6.0 - i * 1.25;
    const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.65, 0)), hedgeLeafMat);
    bush.position.set(hx, 0.55, 22.2);
    bush.scale.set(1.15, 0.95, 0.95);
    hedgeGroup.add(bush);
    const fl = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.16, 0)),
      i % 2 === 0 ? hedgeFlowerPinkMat : hedgeFlowerCreamMat,
    );
    fl.position.set(hx + 0.1, 0.95, 22.5);
    hedgeGroup.add(fl);
  }
  setShadows(hedgeGroup, true, true);
  root.add(hedgeGroup);

  // =========================================================================
  // 2. CENTER: FLOWER ARCH ("ซุ้มดอกไม้") + 6 POTTED PLANTS
  // =========================================================================
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, 5);
  addContactShadow(archGroup, 7.2, 4.0);

  // Four wooden posts
  for (const sx of [-1.75, 1.75]) {
    for (const sz of [-0.75, 0.75]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 3.6, 7)), woodMat);
      post.position.set(sx, 1.8, sz);
      archGroup.add(post);
    }
    // Side lattice crossbars
    for (const y of [1.2, 2.2, 3.1]) {
      const sideBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.12, 1.7)), lightWoodMat);
      sideBar.position.set(sx, y, 0);
      archGroup.add(sideBar);
    }
  }

  // Curved top arch rafters
  for (const sz of [-0.75, 0, 0.75]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.22, 0.22)), woodMat);
    beam.position.set(0, 3.7, sz);
    archGroup.add(beam);
  }
  const archPeak = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 1.9, 6)), lightWoodMat);
  archPeak.rotation.x = Math.PI / 2;
  archPeak.position.set(0, 4.3, 0);
  archGroup.add(archPeak);

  for (const side of [-1, 1]) {
    const rafter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.16, 1.8)), lightWoodMat);
    rafter.position.set(side * 0.95, 4.0, 0);
    rafter.rotation.z = -side * 0.32;
    archGroup.add(rafter);
  }

  // Climbing vines & pink/rose blossoms
  const vineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 }));
  const roseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 }));
  const blossomYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.55 }));

  const vineOffsets: [number, number, number][] = [
    [-1.75, 1.6, 0.6],
    [-1.75, 2.5, -0.3],
    [-1.5, 3.5, 0.4],
    [-0.7, 4.0, 0.6],
    [0, 4.35, 0.5],
    [0.75, 4.0, -0.5],
    [1.55, 3.4, 0.3],
    [1.75, 2.3, 0.6],
    [1.75, 1.4, -0.4],
  ];
  vineOffsets.forEach(([vx, vy, vz], idx) => {
    const leaf = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.38, 0)), vineMat);
    leaf.position.set(vx, vy, vz);
    archGroup.add(leaf);

    const flower = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.2, 0)),
      idx % 3 === 0 ? blossomYellowMat : roseMat,
    );
    flower.position.set(vx + (vx < 0 ? 0.2 : -0.2), vy + 0.15, vz + 0.18);
    archGroup.add(flower);

    // Fairy light bulb on the arch for night sparkle!
    const fairyMat = makeLanternMat(0xfff0b3);
    const fairy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), fairyMat);
    fairy.position.set(vx, vy - 0.18, vz + 0.24);
    archGroup.add(fairy);
    animated.fairyBulbs.push(fairy);
  });

  // 3 Potted Plants on Left & 3 on Right (matching the reference poster!)
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const px = side * 3.4;
      const pz = -1.6 + row * 1.6;
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.26, 0.55, 8)), terracottaMat);
      pot.position.set(px, 0.28, pz);
      archGroup.add(pot);

      const foliage = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.46, 0)), vineMat);
      foliage.position.set(px, 0.85, pz);
      archGroup.add(foliage);

      const bloom = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), roseMat);
      bloom.position.set(px + 0.12, 1.2, pz + 0.12);
      archGroup.add(bloom);
    }
  }

  addNightLight(archGroup, 0, 3.6, 0, 4.5, 13, 0xffb3d9);
  setShadows(archGroup, true, true);
  root.add(archGroup);
  clickables.push({ locationId: 'flower_arch', group: archGroup });

  // =========================================================================
  // 3. LEFT ZONE (SOUTH -> NORTH)
  // =========================================================================

  // 3A. ซุ้มรับรอง (Reception Pavilion) at (-20, 0, 17)
  const receptionGroup = new THREE.Group();
  receptionGroup.position.set(-20, 0, 17);
  receptionGroup.rotation.y = 0.2;
  addContactShadow(receptionGroup, 7.6, 6.4);

  const recDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.35, 4.6)), woodMat);
  recDeck.position.y = 0.175;
  receptionGroup.add(recDeck);

  const recBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 2.6, 4.0)), creamWallMat);
  recBody.position.y = 1.65;
  receptionGroup.add(recBody);

  // Pitched brown roof (4-sided cone/prism style)
  const recRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78 }));
  const recRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.2, 2.2, 4)), recRoofMat);
  recRoof.position.y = 4.05;
  recRoof.rotation.y = Math.PI / 4;
  receptionGroup.add(recRoof);

  // Door & glowing windows
  const recDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 1.8, 0.14)), darkWoodMat);
  recDoor.position.set(1.1, 1.25, 2.02);
  receptionGroup.add(recDoor);

  const recWinMat = makeWindowMat(0x93c5fd);
  for (const wx of [-1.2, -0.1]) {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.14)), darkWoodMat);
    frame.position.set(wx, 1.75, 2.02);
    receptionGroup.add(frame);
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.75, 0.75)), recWinMat);
    pane.position.set(wx, 1.75, 2.1);
    receptionGroup.add(pane);
  }
  // Side windows
  for (const sx of [-2.62, 2.62]) {
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.0, 0.8)), recWinMat);
    pane.position.set(sx, 1.75, 0);
    pane.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    receptionGroup.add(pane);
  }
  // Porch lantern
  const recLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 8, 6)), makeLanternMat());
  recLantern.position.set(1.9, 2.35, 2.25);
  receptionGroup.add(recLantern);
  addNightLight(receptionGroup, 1.9, 2.2, 2.9, 4.0, 12);

  setShadows(receptionGroup, true, true);
  root.add(receptionGroup);
  clickables.push({ locationId: 'reception', group: receptionGroup });

  // 3B. โรงเพาะชำ (Plant Nursery) at (-21, 0, 7.5)
  const nurseryGroup = new THREE.Group();
  nurseryGroup.position.set(-21, 0, 7.5);
  addContactShadow(nurseryGroup, 7.4, 6.2);

  const barnRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.78 }));
  const barnTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.68 }));

  const nurBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.25, 4.4)), stoneMat);
  nurBase.position.y = 0.125;
  nurseryGroup.add(nurBase);

  const nurBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 2.6, 3.8)), barnRedMat);
  nurBody.position.y = 1.55;
  nurseryGroup.add(nurBody);

  const nurRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.0, 2.0, 4)), darkWoodMat);
  nurRoof.position.y = 3.85;
  nurRoof.rotation.y = Math.PI / 4;
  nurseryGroup.add(nurRoof);

  // Open doorway facing right (+X toward walkway)
  const nurDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.0, 1.6)), darkWoodMat);
  nurDoor.position.set(2.5, 1.25, 0);
  nurseryGroup.add(nurDoor);

  // Seedling benches outside front (+X) with tiny terracotta pots & green sprouts
  const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.65, 3.0)), lightWoodMat);
  bench.position.set(3.25, 0.35, 0);
  nurseryGroup.add(bench);

  for (let i = 0; i < 4; i++) {
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.14, 0.28, 7)), terracottaMat);
    pot.position.set(3.25, 0.82, -1.0 + i * 0.66);
    nurseryGroup.add(pot);
    const sprout = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.32, 6)), vineMat);
    sprout.position.set(3.25, 1.1, -1.0 + i * 0.66);
    nurseryGroup.add(sprout);
  }

  // Nursery glowing window & lantern
  const nurWin = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.0, 0.8)), makeWindowMat(0xfef08a));
  nurWin.position.set(2.52, 2.05, 1.25);
  nurWin.rotation.y = Math.PI / 2;
  nurseryGroup.add(nurWin);

  const nurLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), makeLanternMat());
  nurLantern.position.set(2.75, 2.6, 0);
  nurseryGroup.add(nurLantern);
  addNightLight(nurseryGroup, 3.4, 2.4, 0, 3.8, 11);

  setShadows(nurseryGroup, true, true);
  root.add(nurseryGroup);
  clickables.push({ locationId: 'nursery', group: nurseryGroup });

  // 3C. คอกหมู (Pigpen + 3 Cute Low-Poly Pigs) at (-21, 0, -1.5)
  const pigpenGroup = new THREE.Group();
  pigpenGroup.position.set(-21, 0, -1.5);
  addContactShadow(pigpenGroup, 8.2, 6.2);

  // Barn shelter (back-left)
  const pigShelter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.3, 3.8)), barnRedMat);
  pigShelter.position.set(-1.1, 1.15, 0);
  pigpenGroup.add(pigShelter);

  const pigRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.1, 1.75, 4)), barnTrimMat);
  pigRoof.position.set(-1.1, 3.15, 0);
  pigRoof.rotation.y = Math.PI / 4;
  pigpenGroup.add(pigRoof);

  // Paddock mud/straw floor
  const paddockFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.08, 4.2)), lightWoodMat);
  paddockFloor.position.set(2.1, 0.04, 0);
  pigpenGroup.add(paddockFloor);

  // Wooden paddock fence posts & rails
  const fenceCoords: [number, number][] = [
    [0.6, -2.0],
    [2.2, -2.0],
    [3.8, -2.0],
    [3.8, 0],
    [3.8, 2.0],
    [2.2, 2.0],
    [0.6, 2.0],
  ];
  for (const [fx, fz] of fenceCoords) {
    const fPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.11, 1.05, 6)), woodMat);
    fPost.position.set(fx, 0.52, fz);
    pigpenGroup.add(fPost);
  }
  // Top & mid rails around paddock
  for (const ry of [0.42, 0.85]) {
    const rNorth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.3, 0.09, 0.09)), woodMat);
    rNorth.position.set(2.2, ry, -2.0);
    pigpenGroup.add(rNorth);
    const rSouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.3, 0.09, 0.09)), woodMat);
    rSouth.position.set(2.2, ry, 2.0);
    pigpenGroup.add(rSouth);
    const rEast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.09, 4.0)), woodMat);
    rEast.position.set(3.8, ry, 0);
    pigpenGroup.add(rEast);
  }

  // Feeding trough
  const trough = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.3, 1.4)), metalDarkMat);
  trough.position.set(1.2, 0.18, 1.1);
  pigpenGroup.add(trough);

  // 3 Cute Low-Poly Pigs!
  const pigPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.65 }));
  const pigSnoutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.58 }));
  const pigEyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 }));

  const createPig = (px: number, pz: number, rotY: number, scale = 1) => {
    const pig = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.52, 0.54)), pigPinkMat);
    body.position.y = 0.4;
    pig.add(body);
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.4, 0.42)), pigPinkMat);
    head.position.set(0.45, 0.48, 0);
    pig.add(head);
    const snout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.13, 0.14, 7)), pigSnoutMat);
    snout.rotation.z = Math.PI / 2;
    snout.position.set(0.68, 0.44, 0);
    pig.add(snout);
    for (const ez of [-0.12, 0.12]) {
      const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.16, 4)), pigSnoutMat);
      ear.position.set(0.42, 0.73, ez);
      pig.add(ear);
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 6, 5)), pigEyeMat);
      eye.position.set(0.64, 0.56, ez);
      pig.add(eye);
    }
    for (const lx of [-0.26, 0.26]) {
      for (const lz of [-0.16, 0.16]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.24, 6)), pigPinkMat);
        leg.position.set(lx, 0.12, lz);
        pig.add(leg);
      }
    }
    pig.position.set(px, 0.05, pz);
    pig.rotation.y = rotY;
    pig.scale.setScalar(scale);
    pigpenGroup.add(pig);
    animated.pigs.push(pig);
  };

  createPig(2.3, -0.7, 0.4, 1.0);
  createPig(2.7, 0.8, -0.9, 0.92);
  createPig(1.65, 0.25, 0.15, 0.72); // cute piglet

  const pigLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), makeLanternMat());
  pigLantern.position.set(0.65, 2.15, 0);
  pigpenGroup.add(pigLantern);
  addNightLight(pigpenGroup, 1.6, 2.2, 0, 3.6, 11);

  setShadows(pigpenGroup, true, true);
  root.add(pigpenGroup);
  clickables.push({ locationId: 'pigpen', group: pigpenGroup });

  // 3D. โรงเพาะเห็ด (Mushroom House) at (-21, 0, -10.5)
  const mushGroup = new THREE.Group();
  mushGroup.position.set(-21, 0, -10.5);
  addContactShadow(mushGroup, 7.6, 6.2);

  const mushWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.85 }));
  const mushRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x432818, roughness: 0.9 }));

  const mushBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 2.1, 4.0)), mushWallMat);
  mushBase.position.y = 1.05;
  mushGroup.add(mushBase);

  // Steep witch-hat / A-frame thatched roof matching the reference map
  const mushRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.6, 3.5, 4)), mushRoofMat);
  mushRoof.position.y = 3.8;
  mushRoof.rotation.y = Math.PI / 4;
  mushGroup.add(mushRoof);

  // Chimney + gentle steam puffs
  const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 1.4, 0.55)), stoneMat);
  chimney.position.set(-0.9, 4.4, -0.6);
  mushGroup.add(chimney);

  const puffMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, transparent: true, opacity: 0.65 }),
  );
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24 + i * 0.06, 0)), puffMat);
    puff.position.set(-0.9, 5.2 + i * 0.5, -0.6);
    mushGroup.add(puff);
    animated.smokePuffs.push({ mesh: puff, baseY: 5.2, offset: i * 1.1 });
  }

  // Glowing cozy windows & mushroom cap decorations outside
  const mushWinMat = makeWindowMat(0xfde68a);
  const mushWin = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.9, 0.9)), mushWinMat);
  mushWin.position.set(2.22, 1.35, 0.8);
  mushWin.rotation.y = Math.PI / 2;
  mushGroup.add(mushWin);

  const mushDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.65, 1.0)), darkWoodMat);
  mushDoor.position.set(2.22, 0.825, -0.65);
  mushGroup.add(mushDoor);

  // Cute giant decorative mushroom clusters outside
  const mushStemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.75 }));
  const mushCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.65 }));
  for (let i = 0; i < 3; i++) {
    const mx = 2.9 + (i % 2) * 0.45;
    const mz = -1.2 + i * 0.9;
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.45, 7)), mushStemMat);
    stem.position.set(mx, 0.22, mz);
    mushGroup.add(stem);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 0.28, 7)), mushCapMat);
    cap.position.set(mx, 0.5, mz);
    mushGroup.add(cap);
  }
  addNightLight(mushGroup, 2.8, 1.8, 0.5, 3.6, 11);

  setShadows(mushGroup, true, true);
  root.add(mushGroup);
  clickables.push({ locationId: 'mushroom_house', group: mushGroup });

  // 3E. บ้านพัก (Staff House + Mini Back Garden) at (-20, 0, -19)
  const houseGroup = new THREE.Group();
  houseGroup.position.set(-20, 0, -19);
  addContactShadow(houseGroup, 7.6, 6.2);

  const houseBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.25, 4.2)), stoneMat);
  houseBase.position.y = 0.125;
  houseGroup.add(houseBase);

  const houseBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 2.4, 3.8)), creamWallMat);
  houseBody.position.y = 1.45;
  houseGroup.add(houseBody);

  const houseRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 }));
  const houseRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.85, 2.1, 4)), houseRoofMat);
  houseRoof.position.y = 3.7;
  houseRoof.rotation.y = Math.PI / 4;
  houseGroup.add(houseRoof);

  // Blue-framed windows & wooden door (matching top-left cottage in the map!)
  const blueFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.55 }));
  const houseWinMat = makeWindowMat(0xbae6fd);

  for (const wz of [-0.95, 0.95]) {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.9)), blueFrameMat);
    frame.position.set(2.42, 1.7, wz);
    houseGroup.add(frame);
    const glass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.7, 0.7)), houseWinMat);
    glass.position.set(2.5, 1.7, wz);
    glass.rotation.y = Math.PI / 2;
    houseGroup.add(glass);
  }
  const houseDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.65, 0.95)), woodMat);
  houseDoor.position.set(2.42, 1.07, 0);
  houseGroup.add(houseDoor);

  const houseLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), makeLanternMat());
  houseLantern.position.set(2.7, 2.2, 0);
  houseGroup.add(houseLantern);
  addNightLight(houseGroup, 3.2, 2.2, 0, 4.0, 12);

  setShadows(houseGroup, true, true);
  root.add(houseGroup);
  clickables.push({ locationId: 'house', group: houseGroup });

  // Extra top-left raised vegetable bed (visible next to บ้านพัก in the reference map)
  const topLeftPlot = new THREE.Group();
  topLeftPlot.position.set(-10.5, 0, -17.5);
  const tlBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.45, 4.4)), woodMat);
  tlBox.position.y = 0.225;
  topLeftPlot.add(tlBox);
  const tlSoil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 0.48, 4.0)), soilMat);
  tlSoil.position.y = 0.24;
  topLeftPlot.add(tlSoil);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const crop = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.32, 0)),
        r === 1 ? blossomYellowMat : vineMat,
      );
      crop.position.set(-1.8 + c * 1.2, 0.65, -1.2 + r * 1.2);
      topLeftPlot.add(crop);
    }
  }
  setShadows(topLeftPlot, true, true);
  root.add(topLeftPlot);

  // 3F. ห้องน้ำ (Restroom) at (-21, 0, -26.5)
  const restroomGroup = new THREE.Group();
  restroomGroup.position.set(-21, 0, -26.5);
  addContactShadow(restroomGroup, 7.2, 5.2);

  const tileBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 }));
  const tileWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 }));

  const restBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 2.5, 3.4)), tileWhiteMat);
  restBody.position.y = 1.25;
  restroomGroup.add(restBody);

  const restRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.0, 1.5, 4)), tileBlueMat);
  restRoof.position.y = 3.25;
  restRoof.rotation.y = Math.PI / 4;
  restroomGroup.add(restRoof);

  // Two doors (male / female) facing south/east
  for (const dz of [-0.8, 0.8]) {
    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.75, 0.9)), tileBlueMat);
    door.position.set(2.62, 0.88, dz);
    restroomGroup.add(door);
  }
  // Restroom gender sign on roof fascia
  const restSignTex = trackTex(createRestroomSignTexture(maxAnisotropy));
  const restSignMat = trackMat(new THREE.MeshStandardMaterial({ map: restSignTex, roughness: 0.4 }));
  const restSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.2, 1.1)), restSignMat);
  restSign.position.set(2.64, 2.25, 0);
  restSign.rotation.y = Math.PI / 2;
  restroomGroup.add(restSign);

  const restWin = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 0.4)), makeWindowMat(0xe0f2fe));
  restWin.position.set(0, 2.05, 1.72);
  restroomGroup.add(restWin);

  const restLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), makeLanternMat());
  restLantern.position.set(2.8, 2.65, 0);
  restroomGroup.add(restLantern);
  addNightLight(restroomGroup, 3.3, 2.5, 0, 3.8, 11, 0xe0f2fe);

  setShadows(restroomGroup, true, true);
  root.add(restroomGroup);
  clickables.push({ locationId: 'restroom', group: restroomGroup });

  // 3G. บ่อกบ 3 บ่อ (3 Frog Ponds) at (-10.5, 0, 2)
  const pondsGroup = new THREE.Group();
  pondsGroup.position.set(-10.5, 0, 2);

  const pondRimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.85 }));
  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const lilyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 }));
  const frogGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 }));

  for (let i = 0; i < 3; i++) {
    const pz = -3.8 + i * 3.8;
    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 3.6, 0.22, 10)), pondRimMat);
    rim.scale.set(1.35, 1, 0.45);
    rim.position.set(0, 0.08, pz);
    pondsGroup.add(rim);

    const water = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.1, 3.1, 0.24, 10)), waterMat);
    water.scale.set(1.32, 1, 0.41);
    water.position.set(0, 0.11, pz);
    pondsGroup.add(water);
    animated.waterMeshes.push(water);

    // Lily pads & tiny cute frogs
    for (const lx of [-1.6, 1.4]) {
      const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 8)), lilyMat);
      pad.position.set(lx, 0.25, pz + (lx > 0 ? 0.2 : -0.2));
      pondsGroup.add(pad);

      if (lx < 0) {
        const lotus = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.2, 6)), roseMat);
        lotus.position.set(lx + 0.15, 0.36, pz - 0.15);
        pondsGroup.add(lotus);
      } else {
        const frog = new THREE.Group();
        const fBody = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.16, 0)), frogGreenMat);
        fBody.position.y = 0.1;
        frog.add(fBody);
        const fEyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 6, 5)), blossomYellowMat);
        fEyeL.position.set(0.08, 0.22, -0.08);
        frog.add(fEyeL);
        const fEyeR = fEyeL.clone();
        fEyeR.position.z = 0.08;
        frog.add(fEyeR);
        frog.position.set(lx, 0.27, pz + 0.2);
        pondsGroup.add(frog);
        animated.frogs.push(frog);
      }
    }
  }

  // Rustic wooden fences framing top & bottom of the 3 frog ponds (just like the reference image)
  for (const fz of [-6.0, 6.0]) {
    for (let px = -4.2; px <= 4.2; px += 2.1) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 1.15, 6)), woodMat);
      post.position.set(px, 0.55, fz);
      pondsGroup.add(post);
    }
    for (const ry of [0.45, 0.9]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.8, 0.12, 0.1)), lightWoodMat);
      rail.position.set(0, ry, fz);
      pondsGroup.add(rail);
    }
  }

  setShadows(pondsGroup, true, true);
  root.add(pondsGroup);
  clickables.push({ locationId: 'frog_ponds', group: pondsGroup });

  // =========================================================================
  // 4. RIGHT ZONE: VEGETABLE GARDEN ("แปลงผัก") & CANAL ("คลองไส้ไก่")
  // =========================================================================

  // 4A. แปลงผัก 3 แปลง (Vegetable Garden with 3 Distinct Raised Beds) at (15.5, 0, 3)
  const vegGroup = new THREE.Group();
  vegGroup.position.set(15.5, 0, 3);

  // Perimeter low wooden picket enclosure (with open entry on the west side)
  const vegBorderCoords: { x: number; z: number }[] = [];
  for (let x = -7; x <= 7; x += 1.4) {
    vegBorderCoords.push({ x, z: -5.4 }, { x, z: 5.4 });
  }
  for (let z = -4.2; z <= 4.2; z += 1.4) {
    vegBorderCoords.push({ x: 7.2, z });
    if (Math.abs(z) > 1.8) vegBorderCoords.push({ x: -7.2, z }); // Leave gateway gap on left
  }
  for (const pt of vegBorderCoords) {
    const picket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 1.05, 0.12)), lightWoodMat);
    picket.position.set(pt.x, 0.52, pt.z);
    vegGroup.add(picket);
  }

  // Helper to build raised bed box
  const makeRaisedBed = (bx: number, bz: number, bw: number, bd: number) => {
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, 0.52, bd)), woodMat);
    box.position.set(bx, 0.26, bz);
    vegGroup.add(box);
    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw - 0.3, 0.55, bd - 0.3)), soilMat);
    soil.position.set(bx, 0.275, bz);
    vegGroup.add(soil);
  };

  // แปลงที่ 1 (Left Bed): กะหล่ำปลี & ผักใบเขียว
  makeRaisedBed(-4.2, 0.2, 3.2, 7.6);
  const cabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.72 }));
  const darkLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 }));
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 2; c++) {
      const cx = -4.85 + c * 1.3;
      const cz = -2.6 + r * 1.4;
      if (r < 2) {
        const leafy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.42, 0.85, 6)), darkLeafMat);
        leafy.position.set(cx, 0.9, cz);
        vegGroup.add(leafy);
      } else {
        const cab = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.48, 0)), cabMat);
        cab.position.set(cx, 0.82, cz);
        vegGroup.add(cab);
      }
    }
  }

  // แปลงที่ 2 (Center Bed): มะเขือเทศบนค้างไม้
  makeRaisedBed(0.0, 0.2, 3.2, 7.6);
  const tomatoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
  for (let r = 0; r < 4; r++) {
    const tz = -2.3 + r * 1.65;
    for (const tx of [-0.75, 0.75]) {
      const stake = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.15, 5)), lightWoodMat);
      stake.position.set(tx, 1.35, tz);
      vegGroup.add(stake);
      for (let h = 0; h < 3; h++) {
        const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.42, 0)), vineMat);
        bush.position.set(tx, 0.85 + h * 0.48, tz + (h % 2 === 0 ? 0.14 : -0.14));
        vegGroup.add(bush);
        const tom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 7, 6)), tomatoMat);
        tom.position.set(tx + (tx < 0 ? -0.25 : 0.25), 0.9 + h * 0.45, tz + 0.28);
        vegGroup.add(tom);
      }
    }
  }

  // แปลงที่ 3 (Right Bed): ทานตะวัน (ด้านหลัง) + ต้นหอมและแครอท (ด้านหน้า)
  makeRaisedBed(4.2, 0.2, 3.2, 7.6);
  const sunGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
  const sunCenterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.85 }));
  const carrotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }));

  for (let i = 0; i < 4; i++) {
    const sx = 3.55 + (i % 2) * 1.3;
    const sz = -2.5 + Math.floor(i / 2) * 1.45;
    const stalk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 2.2, 6)), vineMat);
    stalk.position.set(sx, 1.45, sz);
    vegGroup.add(stalk);
    const petalDisk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 9)), sunGoldMat);
    petalDisk.rotation.x = Math.PI / 2;
    petalDisk.position.set(sx, 2.55, sz);
    vegGroup.add(petalDisk);
    const center = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 8, 6)), sunCenterMat);
    center.position.set(sx, 2.55, sz + 0.06);
    vegGroup.add(center);
  }
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const cx = 3.55 + c * 1.3;
      const cz = 0.65 + r * 1.25;
      const carrotTop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.19, 0.32, 6)), carrotMat);
      carrotTop.rotation.x = Math.PI;
      carrotTop.position.set(cx, 0.58, cz);
      vegGroup.add(carrotTop);
      const greens = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.25, 0.58, 5)), cabMat);
      greens.position.set(cx, 0.92, cz);
      vegGroup.add(greens);
    }
  }

  // Cute Garden Sign & Watering Can
  const vegSignTex = trackTex(createSmallPlaqueTexture('แปลงผัก 3 แปลง', '#fef3c7', '#166534', maxAnisotropy));
  const vegSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.6, 0.72)),
    trackMat(new THREE.MeshStandardMaterial({ map: vegSignTex, roughness: 0.45 })),
  );
  vegSign.position.set(-5.8, 1.55, 4.7);
  vegSign.rotation.y = -0.35;
  vegGroup.add(vegSign);
  const signPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6)), woodMat);
  signPost.position.set(-5.8, 0.8, 4.7);
  vegGroup.add(signPost);

  // Cute sage-green watering can
  const canMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.35, metalness: 0.35 }));
  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.55, 8)), canMat);
  canBody.position.set(6.4, 0.28, 5.5);
  vegGroup.add(canBody);
  const spout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.09, 0.55, 6)), canMat);
  spout.position.set(6.05, 0.4, 5.5);
  spout.rotation.z = 0.85;
  vegGroup.add(spout);

  addNightLight(vegGroup, 0, 3.2, 0, 3.4, 15, 0xffe4a0);
  setShadows(vegGroup, true, true);
  root.add(vegGroup);
  clickables.push({ locationId: 'veg_garden', group: vegGroup });

  // 4B. คลองไส้ไก่ (Meandering Swale Canal + Footbridge) at (16, 0, 17)
  const canalGroup = new THREE.Group();
  canalGroup.position.set(16, 0, 17);

  // Build meandering S-curve water channel & lush grass embankments using Tube/Ribbon segments
  const canalPoints = [
    new THREE.Vector3(-8.2, 0.05, 2.1),
    new THREE.Vector3(-4.2, 0.05, 0.2),
    new THREE.Vector3(0.0, 0.05, 1.6),
    new THREE.Vector3(4.5, 0.05, -0.6),
    new THREE.Vector3(8.5, 0.05, -2.3),
  ];
  const canalCurve = new THREE.CatmullRomCurve3(canalPoints);
  const bankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.9 }));

  // Sculpted embankment + water stream along curve samples
  const samples = 24;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = canalCurve.getPoint(t);
    const bank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 2.05, 0.22, 8)), bankMat);
    bank.position.set(pt.x, 0.06, pt.z);
    canalGroup.add(bank);

    const streamSeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.18, 0.26, 8)), waterMat);
    streamSeg.position.set(pt.x, 0.09, pt.z);
    canalGroup.add(streamSeg);
    if (i % 4 === 0) animated.waterMeshes.push(streamSeg);
  }

  // Wooden check-dam stakes & smooth river stones
  const stakeOffsets = [0.22, 0.72];
  for (const st of stakeOffsets) {
    const p = canalCurve.getPoint(st);
    const stake = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.1, 6)), darkWoodMat);
    stake.position.set(p.x - 0.9, 0.5, p.z + 0.9);
    stake.rotation.z = 0.14;
    canalGroup.add(stake);
  }

  // Cute arched wooden footbridge spanning the center of the canal
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 0.25, 1.5);
  bridgeGroup.rotation.y = -0.25;
  const bridgeDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.16, 3.8)), lightWoodMat);
  bridgeDeck.position.y = 0.45;
  bridgeGroup.add(bridgeDeck);
  for (const bx of [-0.82, 0.82]) {
    for (const bz of [-1.6, 0, 1.6]) {
      const bPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 1.0, 6)), woodMat);
      bPost.position.set(bx, 0.75, bz);
      bridgeGroup.add(bPost);
    }
    const handrail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 3.5)), woodMat);
    handrail.position.set(bx, 1.2, 0);
    bridgeGroup.add(handrail);
  }
  canalGroup.add(bridgeGroup);

  setShadows(canalGroup, true, true);
  root.add(canalGroup);
  clickables.push({ locationId: 'canal', group: canalGroup });

  // =========================================================================
  // 5. STREET / PATHWAY LAMP POSTS (Light up at night!)
  // =========================================================================
  const lampLocations: [number, number][] = [
    [-2.4, 15.5],
    [2.4, 15.5],
    [-2.4, 9.5],
    [2.4, 9.5],
    [-14.5, 13.5],
    [-14.5, 2.0],
    [-14.5, -10.0],
    [-14.5, -21.0],
    [8.0, 10.5],
    [13.5, 12.0],
  ];

  for (const [lx, lz] of lampLocations) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const poleBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.4, 6)), metalDarkMat);
    poleBase.position.y = 0.2;
    lamp.add(poleBase);
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.1, 3.1, 6)), metalDarkMat);
    pole.position.y = 1.75;
    lamp.add(pole);
    const headBulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), makeLanternMat(0xfffbeb));
    headBulb.position.y = 3.4;
    lamp.add(headBulb);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.42, 0.25, 6)), metalDarkMat);
    cap.position.y = 3.68;
    lamp.add(cap);

    addNightLight(lamp, 0, 3.3, 0, 4.2, 13, 0xffc66d);
    setShadows(lamp, true, false);
    root.add(lamp);
  }

  // =========================================================================
  // 6. HERO SHADE TREES & NATURAL NORTH FOREST BACKDROP
  // =========================================================================
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 }));
  const canopyGreenA = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 }));
  const canopyGreenB = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));

  const createHeroTree = (
    tx: number,
    tz: number,
    scale: number,
    parentGroup: THREE.Group = root,
    warmCanopy = false,
  ) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    addContactShadow(tGroup, 6.2 * scale, 6.2 * scale);

    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45 * scale, 0.85 * scale, 4.2 * scale, 7)), trunkMat);
    trunk.position.y = 2.1 * scale;
    tGroup.add(trunk);

    const puffs: [number, number, number, number][] = [
      [0, 5.2 * scale, 0, 2.2 * scale],
      [-1.4 * scale, 4.5 * scale, 0.8 * scale, 1.65 * scale],
      [1.5 * scale, 4.6 * scale, -0.7 * scale, 1.7 * scale],
      [0.3 * scale, 4.7 * scale, 1.3 * scale, 1.5 * scale],
      [-0.5 * scale, 6.1 * scale, -0.5 * scale, 1.45 * scale],
    ];
    puffs.forEach(([px, py, pz, pr], idx) => {
      const mat = warmCanopy && idx % 2 === 1 ? blossomYellowMat : idx % 2 === 0 ? canopyGreenA : canopyGreenB;
      const c = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(pr, 0)), mat);
      c.position.set(px, py, pz);
      tGroup.add(c);
    });

    setShadows(tGroup, true, true);
    parentGroup.add(tGroup);
    return tGroup;
  };

  // Left & Giant Central Banyan Tree
  createHeroTree(-6.5, -21, 1.05);
  createHeroTree(3.5, -23.5, 1.55);

  // Right-Zone Tree Grove (clickable landmark behind & around แปลงผัก)
  const rightTreesGroup = new THREE.Group();
  createHeroTree(20.5, -14.5, 1.25, rightTreesGroup);
  createHeroTree(12.5, -12.5, 0.92, rightTreesGroup);
  createHeroTree(25.5, -8.5, 0.88, rightTreesGroup, true);
  createHeroTree(25.5, 10.5, 0.82, rightTreesGroup);

  // Garden bench & night lamp under the right-zone shade trees
  const treeBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.45, 0.8)), lightWoodMat);
  treeBench.position.set(17.5, 0.225, -10.2);
  rightTreesGroup.add(treeBench);
  const treeLampBulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), makeLanternMat(0xfffbeb));
  treeLampBulb.position.set(19.2, 2.9, -10.5);
  rightTreesGroup.add(treeLampBulb);
  const treeLampPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 2.8, 6)), metalDarkMat);
  treeLampPole.position.set(19.2, 1.4, -10.5);
  rightTreesGroup.add(treeLampPole);
  addNightLight(rightTreesGroup, 19.2, 2.8, -10.5, 4.0, 14, 0xffd27d);

  setShadows(rightTreesGroup, true, true);
  root.add(rightTreesGroup);
  clickables.push({ locationId: 'right_trees', group: rightTreesGroup });

  // Bamboo / Lemongrass clumps around the giant central tree
  const reedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 }));
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const rad = 2.4 + (i % 3) * 0.6;
    const blade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 2.4 + (i % 3) * 0.6, 5)), reedMat);
    blade.position.set(3.5 + Math.cos(angle) * rad, 1.1, -23.5 + Math.sin(angle) * rad);
    blade.rotation.z = Math.cos(angle) * 0.25;
    blade.rotation.x = Math.sin(angle) * 0.25;
    root.add(blade);
  }

  // Instanced background forest trees wrapping the North, East, and West natural horizon
  const forestCount = 54;
  const coneGeo = trackGeo(new THREE.ConeGeometry(1.7, 4.6, 6));
  const forestTrunksGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }));
  const forestCrowns = new THREE.InstancedMesh(coneGeo, foliageMat, forestCount);
  const forestTrunks = new THREE.InstancedMesh(forestTrunksGeo, trunkMat, forestCount);

  const autumnPalette = [
    new THREE.Color(0x2e8b57),
    new THREE.Color(0x4d9e3d),
    new THREE.Color(0x65a30d),
    new THREE.Color(0xd97706),
    new THREE.Color(0xeab308),
  ];

  let fSeed = 137;
  const fRand = () => {
    fSeed = (fSeed * 1664525 + 1013904223) % 4294967296;
    return fSeed / 4294967296;
  };

  for (let i = 0; i < forestCount; i++) {
    let fx = 0;
    let fz = 0;
    if (i < 34) {
      // Northern forest ridge
      fx = -36 + (i / 33) * 72 + (fRand() - 0.5) * 2.5;
      fz = -32 - fRand() * 11;
    } else if (i < 44) {
      // Far West grove
      fx = -33 - fRand() * 8;
      fz = -26 + ((i - 34) / 10) * 46;
    } else {
      // Far East grove
      fx = 31 + fRand() * 8;
      fz = -26 + ((i - 44) / 10) * 46;
    }
    const sc = 0.85 + fRand() * 0.65;

    dummy.position.set(fx, 1.1 * sc, fz);
    dummy.rotation.set(0, fRand() * Math.PI, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    forestTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(fx, 4.1 * sc, fz);
    dummy.scale.set(sc, sc * (0.95 + fRand() * 0.3), sc);
    dummy.updateMatrix();
    forestCrowns.setMatrixAt(i, dummy.matrix);
    forestCrowns.setColorAt(i, autumnPalette[i % autumnPalette.length]);
  }
  forestTrunks.instanceMatrix.needsUpdate = true;
  forestCrowns.instanceMatrix.needsUpdate = true;
  if (forestCrowns.instanceColor) forestCrowns.instanceColor.needsUpdate = true;
  forestTrunks.computeBoundingSphere();
  forestCrowns.computeBoundingSphere();
  forestTrunks.castShadow = enableShadows;
  forestCrowns.castShadow = enableShadows;
  forestCrowns.receiveShadow = enableShadows;
  root.add(forestTrunks);
  root.add(forestCrowns);

  return {
    root,
    nightRig,
    animated,
    clickables,
    disposables: { geometries, materials, textures },
  };
}
