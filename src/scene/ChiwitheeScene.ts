import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MAP_LOCATIONS, MapLocation, OVERVIEW_CAMERA } from '../data/locations';
import { buildCampusModels } from './models';
import { createContactShadowTexture, createGrassPatternTexture } from './textures';

export interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  visible: boolean;
  distance: number;
}

export interface SceneCallbacks {
  onLabelsUpdate: (labels: ProjectedLabel[]) => void;
  onSelectLocation: (id: string | null) => void;
  onContextLost?: (lost: boolean) => void;
}

// Pre-allocated math helpers outside the render loop (zero GC churn)
const _projVec = new THREE.Vector3();
const _daySky = new THREE.Color(0x87cefa);
const _duskSky = new THREE.Color(0xfb923c);
const _nightSky = new THREE.Color(0x0f172a);
const _currSky = new THREE.Color();

const _dayHemiSky = new THREE.Color(0xbfe7ff);
const _nightHemiSky = new THREE.Color(0x334155);
const _dayHemiGround = new THREE.Color(0x6da34d);
const _nightHemiGround = new THREE.Color(0x16241b);

const _daySunColor = new THREE.Color(0xfff5d6);
const _duskSunColor = new THREE.Color(0xff9248);
const _nightMoonColor = new THREE.Color(0x93c5fd);

export class ChiwitheeScene {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private sunOrb: THREE.Mesh;
  private moonOrb: THREE.Mesh;
  private starsPoints: THREE.Points;
  private starsMat: THREE.PointsMaterial;
  private fireflyPoints: THREE.Points;
  private fireflyMat: THREE.PointsMaterial;

  private campus: ReturnType<typeof buildCampusModels>;
  private extraDisposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  } = { geometries: [], materials: [], textures: [] };

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;

  // Time of day in hours (0..24)
  private timeOfDay = 10.5;
  private nightFactor = 0;

  // Smooth camera transition state
  private flyActive = false;
  private desiredCamPos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
  private desiredTarget = new THREE.Vector3(...OVERVIEW_CAMERA.target);

  // Label projection cache
  private labelCache: ProjectedLabel[] = MAP_LOCATIONS.map((loc) => ({
    id: loc.id,
    x: 0,
    y: 0,
    visible: true,
    distance: 20,
  }));
  private labelWorldPositions = MAP_LOCATIONS.map((loc) => new THREE.Vector3(...loc.labelPosition));

  // Raycasting for 3D building clicks
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = { x: 0, y: 0 };
  private ndc = new THREE.Vector2();

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = _daySky.clone();
    this.fog = new THREE.FogExp2(0x87cefa, 0.0045);
    this.scene.fog = this.fog;

    // Studio environment map via RoomEnvironment on every device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.extraDisposables.textures.push(envTex);
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 280);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 72;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.flyActive = false;
    });

    // 3-Point Outdoor Lighting Rig (1 shadow caster max for clean performance)
    this.hemiLight = new THREE.HemisphereLight(_dayHemiSky, _dayHemiGround, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(_daySunColor, 1.55);
    this.sunLight.position.set(28, 42, 24);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0xc7d2fe, 0.38);
    this.fillLight.position.set(-28, 18, -22);
    this.scene.add(this.fillLight);

    // Sun & Moon Orbs in sky
    const sunOrbGeo = new THREE.SphereGeometry(2.6, 12, 10);
    const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false });
    this.sunOrb = new THREE.Mesh(sunOrbGeo, sunOrbMat);
    this.scene.add(this.sunOrb);
    this.extraDisposables.geometries.push(sunOrbGeo);
    this.extraDisposables.materials.push(sunOrbMat);

    const moonOrbGeo = new THREE.SphereGeometry(2.0, 12, 10);
    const moonOrbMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, fog: false });
    this.moonOrb = new THREE.Mesh(moonOrbGeo, moonOrbMat);
    this.scene.add(this.moonOrb);
    this.extraDisposables.geometries.push(moonOrbGeo);
    this.extraDisposables.materials.push(moonOrbMat);

    // Extended natural meadow terrain + rolling perimeter hills (never boxed in!)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const grassTex = createGrassPatternTexture(maxAniso);
    const contactTex = createContactShadowTexture();
    this.extraDisposables.textures.push(grassTex, contactTex);

    const groundGeo = new THREE.PlaneGeometry(280, 280);
    const groundMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.92,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = !this.isSoftwareGl;
    this.scene.add(ground);
    this.extraDisposables.geometries.push(groundGeo);
    this.extraDisposables.materials.push(groundMat);

    // Distant low-poly perimeter hills
    const hillGeo = new THREE.ConeGeometry(16, 7.5, 7);
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x7cb855, roughness: 0.94 });
    this.extraDisposables.geometries.push(hillGeo);
    this.extraDisposables.materials.push(hillMat);
    const hillCoords: [number, number, number][] = [
      [-64, -58, 1.4],
      [-28, -66, 1.7],
      [18, -64, 1.5],
      [58, -56, 1.3],
      [-68, -10, 1.2],
      [68, -6, 1.25],
    ];
    for (const [hx, hz, hs] of hillCoords) {
      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.position.set(hx, 3.2 * hs, hz);
      hill.scale.set(hs * 1.4, hs, hs * 1.2);
      hill.receiveShadow = !this.isSoftwareGl;
      this.scene.add(hill);
    }

    // Build all composite campus buildings & props
    this.campus = buildCampusModels(maxAniso, contactTex, !this.isSoftwareGl);
    this.scene.add(this.campus.root);

    // Night Starfield
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    let sSeed = 91;
    const sRand = () => {
      sSeed = (sSeed * 1664525 + 1013904223) % 4294967296;
      return sSeed / 4294967296;
    };
    for (let i = 0; i < starCount; i++) {
      const theta = sRand() * Math.PI * 2;
      const phi = sRand() * Math.PI * 0.42;
      const r = 105;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 8;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsMat = new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 0.9,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.starsPoints = new THREE.Points(starGeo, this.starsMat);
    this.scene.add(this.starsPoints);
    this.extraDisposables.geometries.push(starGeo);
    this.extraDisposables.materials.push(this.starsMat);

    // Night Fireflies floating above คลองไส้ไก่ & แปลงผัก
    const fireflyCount = 28;
    const ffPos = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      ffPos[i * 3] = 8 + sRand() * 16;
      ffPos[i * 3 + 1] = 0.8 + sRand() * 2.2;
      ffPos[i * 3 + 2] = -2 + sRand() * 22;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflyMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.35,
      transparent: true,
      opacity: 0,
    });
    this.fireflyPoints = new THREE.Points(ffGeo, this.fireflyMat);
    this.scene.add(this.fireflyPoints);
    this.extraDisposables.geometries.push(ffGeo);
    this.extraDisposables.materials.push(this.fireflyMat);

    // Pre-compile shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Apply initial daytime lighting
    this.setTimeOfDay(this.timeOfDay);

    // Event bindings
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.tick();
  }

  public setTimeOfDay(hour: number) {
    this.timeOfDay = Math.max(0, Math.min(24, hour));

    // Sun angle: 6:00 = sunrise (0 rad), 12:00 = zenith (PI/2), 18:00 = sunset (PI)
    const sunAngle = ((this.timeOfDay - 6) / 12) * Math.PI;
    const sunSin = Math.sin(sunAngle);
    const sunCos = Math.cos(sunAngle);

    // nightFactor: 0 = full day, 1 = deep night
    let night = 0;
    if (sunSin < 0.25) {
      night = THREE.MathUtils.clamp((0.25 - sunSin) / 0.55, 0, 1);
    }
    this.nightFactor = night;

    // Dusk warmth factor peaks around sunrise/sunset
    const dusk = THREE.MathUtils.clamp(1 - Math.abs(sunSin - 0.1) / 0.38, 0, 1);

    // Sky & fog color
    _currSky.copy(_daySky).lerp(_duskSky, dusk * 0.72).lerp(_nightSky, night);
    (this.scene.background as THREE.Color).copy(_currSky);
    this.fog.color.copy(_currSky);
    this.fog.density = THREE.MathUtils.lerp(0.0042, 0.0075, night);

    // Sun & Moon positions
    const orbitR = 65;
    this.sunOrb.position.set(sunCos * orbitR, Math.max(sunSin * orbitR, -10), -25);
    this.sunOrb.visible = sunSin > -0.15;

    this.moonOrb.position.set(-sunCos * orbitR, Math.max(-sunSin * orbitR, -10), -25);
    this.moonOrb.visible = sunSin < 0.15;

    // Directional key light tracks sun during day, soft moonlight at night
    if (night < 0.65) {
      this.sunLight.position.set(sunCos * 42, Math.max(sunSin * 46, 8), 22);
      this.sunLight.color.copy(_daySunColor).lerp(_duskSunColor, dusk * 0.85);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.55, 0.35, night / 0.65);
    } else {
      this.sunLight.position.set(-sunCos * 34, 34, -18);
      this.sunLight.color.copy(_nightMoonColor);
      this.sunLight.intensity = 0.42;
    }

    // Hemisphere fill
    this.hemiLight.color.copy(_dayHemiSky).lerp(_nightHemiSky, night);
    this.hemiLight.groundColor.copy(_dayHemiGround).lerp(_nightHemiGround, night);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.75, 0.28, night);
    this.fillLight.intensity = THREE.MathUtils.lerp(0.38, 0.16, night);

    // Stars & fireflies
    this.starsMat.opacity = THREE.MathUtils.smoothstep(night, 0.4, 0.95) * 0.92;
    this.fireflyMat.opacity = THREE.MathUtils.smoothstep(night, 0.5, 0.95) * 0.9;

    // Building windows, lanterns & street lamps ignite smoothly as night falls!
    const lampGlow = THREE.MathUtils.smoothstep(night, 0.25, 0.78);
    for (const mat of this.campus.nightRig.windowMaterials) {
      mat.emissiveIntensity = lampGlow * 1.45;
    }
    for (const mat of this.campus.nightRig.lanternMaterials) {
      mat.emissiveIntensity = 0.08 + lampGlow * 2.2;
    }
    for (const item of this.campus.nightRig.pointLights) {
      item.light.intensity = lampGlow * item.maxIntensity;
    }
  }

  public focusLocation(location: MapLocation) {
    this.desiredCamPos.set(...location.cameraPosition);
    this.desiredTarget.set(...location.targetPosition);
    this.flyActive = true;
  }

  public resetOverview() {
    this.desiredCamPos.set(...OVERVIEW_CAMERA.position);
    this.desiredTarget.set(...OVERVIEW_CAMERA.target);
    this.flyActive = true;
  }

  public zoomStep(factor: number) {
    const offset = _projVec.copy(this.camera.position).sub(this.controls.target);
    const len = offset.length();
    const nextLen = THREE.MathUtils.clamp(len * factor, this.controls.minDistance, this.controls.maxDistance);
    offset.setLength(nextLen);
    this.desiredCamPos.copy(this.controls.target).add(offset);
    this.desiredTarget.copy(this.controls.target);
    this.flyActive = true;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Was a drag, not a click

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.ndc, this.camera);
    const targets = this.campus.clickables.map((c) => c.group);
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj) {
        const found = this.campus.clickables.find((c) => c.group === obj);
        if (found) {
          const loc = MAP_LOCATIONS.find((l) => l.id === found.locationId);
          if (loc) {
            this.focusLocation(loc);
            this.callbacks.onSelectLocation(loc.id);
          }
          return;
        }
        obj = obj.parent;
      }
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost?.(false);
  };

  private updateAnimations(dt: number) {
    this.elapsed += dt;
    const t = this.elapsed;

    // Gentle pig wiggles in คอกหมู
    this.campus.animated.pigs.forEach((pig, idx) => {
      pig.position.y = 0.05 + Math.abs(Math.sin(t * 2.2 + idx * 1.4)) * 0.04;
      pig.rotation.z = Math.sin(t * 3.1 + idx) * 0.03;
    });

    // Cute frog hops in บ่อกบ
    this.campus.animated.frogs.forEach((frog, idx) => {
      const hop = Math.max(0, Math.sin(t * 1.8 + idx * 2.1));
      frog.position.y = 0.27 + Math.pow(hop, 6) * 0.25;
    });

    // Chimney smoke puffs rising above โรงเพาะเห็ด
    for (const puff of this.campus.animated.smokePuffs) {
      const cycle = (t * 0.55 + puff.offset) % 3.0;
      puff.mesh.position.y = puff.baseY + cycle * 0.75;
      const sc = 0.7 + cycle * 0.32;
      puff.mesh.scale.setScalar(sc);
    }

    // Subtle water shimmer
    this.campus.animated.waterMeshes.forEach((w, idx) => {
      w.position.y = 0.1 + Math.sin(t * 1.8 + idx) * 0.012;
    });

    // Fireflies drift gently at night
    if (this.nightFactor > 0.45) {
      const posAttr = this.fireflyPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const baseY = 1.2 + (i % 5) * 0.35;
        posAttr.setY(i, baseY + Math.sin(t * 1.7 + i * 1.3) * 0.38);
      }
      posAttr.needsUpdate = true;
    }
  }

  private updateLabelProjections() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) return;

    for (let i = 0; i < this.labelWorldPositions.length; i++) {
      _projVec.copy(this.labelWorldPositions[i]).project(this.camera);
      const behind = _projVec.z > 1;
      const x = (_projVec.x * 0.5 + 0.5) * w;
      const y = (-_projVec.y * 0.5 + 0.5) * h;
      const outOfBounds = x < -80 || x > w + 80 || y < -60 || y > h + 60;

      const entry = this.labelCache[i];
      entry.x = x;
      entry.y = y;
      entry.visible = !behind && !outOfBounds;
      entry.distance = this.camera.position.distanceTo(this.labelWorldPositions[i]);
    }
    this.callbacks.onLabelsUpdate(this.labelCache);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    // Silky-smooth exponential damping for fly-to camera transitions
    if (this.flyActive) {
      const dampLambda = 6.2;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.desiredCamPos.x, dampLambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.desiredCamPos.y, dampLambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.desiredCamPos.z, dampLambda, dt);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.desiredTarget.x, dampLambda, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.desiredTarget.y, dampLambda, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.desiredTarget.z, dampLambda, dt);

      const camDist = this.camera.position.distanceTo(this.desiredCamPos);
      const tgtDist = this.controls.target.distanceTo(this.desiredTarget);
      if (camDist < 0.08 && tgtDist < 0.05) {
        this.flyActive = false;
      }
    }

    this.controls.update();
    this.updateAnimations(dt);
    this.renderer.render(this.scene, this.camera);
    this.updateLabelProjections();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();

    for (const g of this.campus.disposables.geometries) g.dispose();
    for (const m of this.campus.disposables.materials) m.dispose();
    for (const t of this.campus.disposables.textures) t.dispose();
    for (const g of this.extraDisposables.geometries) g.dispose();
    for (const m of this.extraDisposables.materials) m.dispose();
    for (const t of this.extraDisposables.textures) t.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
