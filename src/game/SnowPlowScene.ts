import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ABILITY_SLOT_HOTKEYS,
  getAbilityById,
  isAbilityUnlocked,
  type AbilityId,
  type AbilityRuntimeSlot,
} from './abilitySystem';
import { CozyAudioSynth } from './audio';
import { getLevelConfig, type LevelConfig } from './levelConfig';
import {
  applyTruckUpgradesVisual,
  createBuildingGroup,
  createCobblestoneTexture,
  createLamppost,
  createPickupMesh,
  createRadialSoftTexture,
  createSnowBumpTexture,
  createSnowplowTruck,
  type TruckRig,
} from './models';
import {
  completeLevelAndUpdateProfile,
  createLevelFailedOutcome,
  evaluateOptionalObjective,
  getPlayerLevelInfo,
  purchaseProfileUpgrade,
  purchaseProfileVehicle,
  selectProfileVehicle,
  toggleAbilityInLoadout,
  type LevelCompleteOutcome,
  type LevelFailedOutcome,
  type PlayerProfile,
} from './progression';
import {
  COMBO_WINDOW_SEC,
  FEVER_DURATION_SEC,
  GRID_SIZE,
  HALF_WORLD,
  INITIAL_ARCADE_TIME,
  SHIFT_CLEAR_TARGET,
  applyPlowSweep,
  computeTruckStats,
  generateShiftLayout,
  getComboMultiplier,
  type GameMode,
  type GamePhase,
  type HudSnapshot,
  type ShiftLayout,
  type UpgradeKey,
  type UpgradeState,
} from './rules';
import {
  createDefaultProfile,
  loadPlayerProfile,
  savePlayerProfile,
} from './saveSystem';
import { getVehicleById, type VehicleId } from './vehicleSystem';
import { ytPlayables } from './ytPlayables';

export interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

export interface SceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPopup: (popup: FloatingPopup) => void;
  onShiftBanner: (title: string, subtitle: string) => void;
  onProfileUpdate: (profile: PlayerProfile) => void;
  onLevelComplete: (outcome: LevelCompleteOutcome) => void;
  onLevelFailed: (outcome: LevelFailedOutcome) => void;
}

interface ParticleItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  isGold: boolean;
}

interface FlakeItem {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
  scale: number;
}

// Pre-allocated scratch math objects (zero GC inside render loop)
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();
const _proj = new THREE.Vector3();

const SNOW_PARTICLE_CAP = 120;
const FALLING_FLAKE_CAP = 120;

export class SnowPlowScene {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private audio = new CozyAudioSynth();

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;

  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private elapsed = 0;

  // Persistent Profile & Level State
  private profile: PlayerProfile = createDefaultProfile();
  private currentLevelConfig: LevelConfig = getLevelConfig(1);
  private levelResolved = false;

  // Game state
  private phase: GamePhase = 'title';
  private mode: GameMode = 'arcade';
  private shiftIndex = 1;
  private layout!: ShiftLayout;
  private upgrades: UpgradeState = { blade: 1, engine: 1, heater: 1, magnet: 1 };
  private score = 0;
  private bestScore = 0;
  private inLevelCoins = 0;
  private starsCollected = 0;
  private abilitiesUsedCount = 0;
  private snowCellsClearedInRun = 0;
  private clearedCount = 0;
  private shiftsCompleted = 0;
  private timeRemaining = INITIAL_ARCADE_TIME;
  private abilitySlots: AbilityRuntimeSlot[] = [];

  // Combo & Fever
  private comboCount = 0;
  private comboTimer = 0;
  private peakCombo = 1;
  private feverTimer = 0;
  private feverCharge = 0;

  // Truck kinematics
  private truckX = 0;
  private truckZ = 7.5;
  private truckYaw = 0;
  private truckSpeed = 0;
  private boostEnergy = 100;
  private wheelSpin = 0;
  private steerAngle = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private popupIdSeq = 1;
  private lastHudPushTime = 0;

  // Camera smooth targets
  private camPos = new THREE.Vector3(18, 22, 24);
  private camLook = new THREE.Vector3(0, 0.5, 2);

  // Scene dynamic groups
  private shadowTex!: THREE.CanvasTexture;
  private truckRig!: TruckRig;
  private worldPropsGroup = new THREE.Group();
  private pickupMeshes = new Map<number, THREE.Group>();
  private snowInstanced!: THREE.InstancedMesh;
  private sprayInstanced!: THREE.InstancedMesh;
  private flakeInstanced!: THREE.InstancedMesh;
  private snowGeo!: THREE.BufferGeometry;
  private snowMat!: THREE.MeshStandardMaterial;

  // Particle pools
  private sprayPool: ParticleItem[] = [];
  private sprayCursor = 0;
  private flakes: FlakeItem[] = [];

  // Unified input state
  private keysHeld = new Set<string>();
  private boostBtnHeld = false;
  private pointerActive = false;
  private pointerOriginX = 0;
  private pointerOriginY = 0;
  private pointerDirX = 0;
  private pointerDirY = 0;
  private resizeObserver: ResizeObserver | null = null;
  private viewportW = 1280;
  private viewportH = 720;
  private ytUnsub: (() => void) | null = null;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.initRendererAndScene();
    this.initEnvironmentProps();
    this.initPools();
    this.syncRuntimeFromProfile();
    this.loadShift(1, this.currentLevelConfig);
    this.bindEvents();

    // Load saved v2 profile (or safely migrate v1 save)
    void loadPlayerProfile().then((loadedProfile) => {
      if (this.disposed) return;
      this.profile = loadedProfile;
      this.bestScore = loadedProfile.bestScore;
      this.upgrades = { ...loadedProfile.upgrades };
      this.currentLevelConfig = getLevelConfig(loadedProfile.highestUnlockedLevel);
      this.syncRuntimeFromProfile();
      this.rebuildTruckRig();
      if (this.phase === 'title') {
        this.loadShift(this.currentLevelConfig.levelNumber, this.currentLevelConfig);
      }
      this.callbacks.onProfileUpdate(this.profile);
      this.pushHud(true);
    });

    const initialAudio = ytPlayables.isAudioEnabled();
    this.audio.setMuted(!initialAudio);

    this.ytUnsub = ytPlayables.subscribeLifecycle({
      onAudioEnabledChange: (enabled) => {
        this.audio.setMuted(!enabled);
        this.pushHud(true);
      },
      onPause: () => {
        if (this.phase === 'playing') {
          this.setPaused(true);
        }
      },
      onResume: () => {
        // Keep pause modal until user resumes
      },
    });

    this.callbacks.onProfileUpdate(this.profile);
    this.pushHud(true);
    this.startLoop();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    const rect = this.container.getBoundingClientRect();
    this.viewportW = Math.max(320, rect.width || window.innerWidth);
    this.viewportH = Math.max(240, rect.height || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.viewportW, this.viewportH);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x15233a);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0x15233a, 0.009);

    // Mandatory studio environment map for PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Isometric perspective camera framed to show truck, streets, cabins & pines
    this.camera = new THREE.PerspectiveCamera(
      32,
      this.viewportW / this.viewportH,
      0.5,
      190,
    );
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Warm sunset key vs cool twilight hemisphere contrast
    const hemi = new THREE.HemisphereLight(0x74aae0, 0x1d2b40, 0.92);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffd299, 1.6);
    keyLight.position.set(24, 34, 20);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 90;
    const d = 28;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6db9ff, 0.65);
    rimLight.position.set(-22, 16, -24);
    this.scene.add(rimLight);
  }

  private initEnvironmentProps(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const cobbleTex = createCobblestoneTexture(maxAniso);
    const snowBump = createSnowBumpTexture();
    this.shadowTex = createRadialSoftTexture('rgba(10, 18, 32, 0.72)', 'rgba(10, 18, 32, 0)');

    // Expansive snowy valley terrain beyond the playable street grid
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 220),
      new THREE.MeshStandardMaterial({
        color: 0xdce8f7,
        roughness: 0.9,
        bumpMap: snowBump,
        bumpScale: 0.08,
      }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Cobblestone town plaza ground (offset by >= 0.04 so zero Z-fighting)
    const plazaSize = HALF_WORLD * 2 + 1.2;
    const plaza = new THREE.Mesh(
      new THREE.PlaneGeometry(plazaSize, plazaSize),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: cobbleTex,
        roughness: 0.76,
        metalness: 0.08,
      }),
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.0;
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Cozy timber curb border framing the village square
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2a, roughness: 0.85 });
    const curbLen = plazaSize + 0.6;
    const curbOffsets: Array<[number, number, number, number]> = [
      [0, -HALF_WORLD - 0.8, curbLen, 0.55],
      [0, HALF_WORLD + 0.8, curbLen, 0.55],
      [-HALF_WORLD - 0.8, 0, 0.55, curbLen],
      [HALF_WORLD + 0.8, 0, 0.55, curbLen],
    ];
    for (const [cx, cz, cw, cd] of curbOffsets) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.36, cd), curbMat);
      curb.position.set(cx, 0.16, cz);
      curb.castShadow = true;
      curb.receiveShadow = true;
      this.scene.add(curb);
    }

    // Distant rolling snow mounds around the valley horizon
    const hillGeo = new THREE.SphereGeometry(14, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const hillMat = new THREE.MeshStandardMaterial({ color: 0xcfe0f5, roughness: 0.92 });
    const hillRing = [
      [-48, -52, 1.3],
      [0, -58, 1.6],
      [52, -46, 1.4],
      [-55, 8, 1.35],
      [56, 14, 1.45],
      [-44, 54, 1.25],
      [48, 52, 1.3],
    ];
    for (const [hx, hz, hs] of hillRing) {
      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.position.set(hx, -0.4, hz);
      hill.scale.set(hs * 1.4, hs * 0.55, hs);
      this.scene.add(hill);
    }

    // Hero Snowplow Truck
    this.truckRig = createSnowplowTruck(
      this.shadowTex,
      getVehicleById(this.profile.selectedVehicle),
    );
    this.scene.add(this.truckRig.root);

    // Dynamic snow cells InstancedMesh (lightweight 7-sided cushions for seamless plush snow blanket)
    this.snowGeo = new THREE.CylinderGeometry(0.84, 1.12, 0.92, 7, 1);
    this.snowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.0,
      bumpMap: snowBump,
      bumpScale: 0.05,
    });
    this.snowInstanced = new THREE.InstancedMesh(
      this.snowGeo,
      this.snowMat,
      GRID_SIZE * GRID_SIZE,
    );
    this.snowInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.snowInstanced.castShadow = !this.isSoftwareGl;
    this.snowInstanced.receiveShadow = true;
    this.snowInstanced.frustumCulled = false;
    this.scene.add(this.snowInstanced);

    this.scene.add(this.worldPropsGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initPools(): void {
    // 1. Pooled snow spray burst particles
    const sprayGeo = new THREE.TetrahedronGeometry(0.24, 0);
    const sprayMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
      metalness: 0.05,
    });
    this.sprayInstanced = new THREE.InstancedMesh(sprayGeo, sprayMat, SNOW_PARTICLE_CAP);
    this.sprayInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sprayInstanced.frustumCulled = false;
    this.scene.add(this.sprayInstanced);

    for (let i = 0; i < SNOW_PARTICLE_CAP; i++) {
      this.sprayPool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.6,
        scale: 0,
        isGold: false,
      });
      _pos.set(0, -50, 0);
      _scale.setScalar(0);
      _quat.identity();
      _mat4.compose(_pos, _quat, _scale);
      this.sprayInstanced.setMatrixAt(i, _mat4);
      this.sprayInstanced.setColorAt(i, _color.setHex(0xf4f8ff));
    }
    this.sprayInstanced.instanceMatrix.needsUpdate = true;
    if (this.sprayInstanced.instanceColor) {
      this.sprayInstanced.instanceColor.needsUpdate = true;
    }

    // 2. Ambient falling snowflakes
    const flakeGeo = new THREE.TetrahedronGeometry(0.12, 0);
    const flakeMat = new THREE.MeshBasicMaterial({
      color: 0xf0f7ff,
      transparent: true,
      opacity: 0.75,
    });
    this.flakeInstanced = new THREE.InstancedMesh(flakeGeo, flakeMat, FALLING_FLAKE_CAP);
    this.flakeInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.flakeInstanced.frustumCulled = false;
    this.scene.add(this.flakeInstanced);

    for (let i = 0; i < FALLING_FLAKE_CAP; i++) {
      this.flakes.push({
        x: (Math.random() - 0.5) * 60,
        y: Math.random() * 20,
        z: (Math.random() - 0.5) * 60,
        speed: 1.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        scale: 0.65 + Math.random() * 0.7,
      });
    }
  }

  private syncRuntimeFromProfile(): void {
    this.upgrades = { ...this.profile.upgrades };
    this.bestScore = Math.max(this.bestScore, this.profile.bestScore);
    this.abilitySlots = this.profile.abilityLoadout.slice(0, 4).map((id, idx) => {
      const spec = getAbilityById(id);
      return {
        id,
        hotkey: ABILITY_SLOT_HOTKEYS[idx] ?? 'Q',
        activeRemaining: 0,
        cooldownRemaining: 0,
        durationSec: spec.durationSec,
        cooldownSec: spec.cooldownSec,
      };
    });
  }

  private getActiveAbilities(): AbilityId[] {
    const active: AbilityId[] = [];
    for (const slot of this.abilitySlots) {
      if (slot.activeRemaining > 0) active.push(slot.id);
    }
    return active;
  }

  private rebuildTruckRig(): void {
    if (this.truckRig) {
      this.scene.remove(this.truckRig.root);
    }
    this.truckRig = createSnowplowTruck(
      this.shadowTex,
      getVehicleById(this.profile.selectedVehicle),
    );
    this.truckRig.root.position.set(this.truckX, 0, this.truckZ);
    this.truckRig.root.rotation.y = this.truckYaw;
    applyTruckUpgradesVisual(
      this.truckRig,
      this.upgrades,
      this.getActiveAbilities(),
      this.feverTimer > 0,
    );
    this.scene.add(this.truckRig.root);
  }

  private loadShift(index: number, levelConfig?: LevelConfig): void {
    this.shiftIndex = index;
    this.layout = generateShiftLayout(index, levelConfig);
    this.clearedCount = 0;

    // Clear previous shift props
    while (this.worldPropsGroup.children.length > 0) {
      const child = this.worldPropsGroup.children[0];
      this.worldPropsGroup.remove(child);
    }
    this.pickupMeshes.clear();

    // Add buildings
    for (const b of this.layout.buildings) {
      this.worldPropsGroup.add(createBuildingGroup(b));
    }

    // Add instanced frosted pines (3 draw calls total for all trees!)
    const treeCount = this.layout.trees.length;
    if (treeCount > 0) {
      const trunkInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.2, 0.28, 1.1, 7),
        new THREE.MeshStandardMaterial({ color: 0x5c3a24, roughness: 0.9 }),
        treeCount,
      );
      const coneInst = new THREE.InstancedMesh(
        new THREE.ConeGeometry(1.0, 1.0, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
        treeCount * 3,
      );
      const snowCapInst = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.76, 0.52, 8),
        new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.8 }),
        treeCount * 3,
      );
      trunkInst.castShadow = !this.isSoftwareGl;
      coneInst.castShadow = !this.isSoftwareGl;
      coneInst.receiveShadow = true;

      const tiers = [
        { y: 1.45, r: 1.35, h: 1.5 },
        { y: 2.35, r: 1.05, h: 1.35 },
        { y: 3.15, r: 0.72, h: 1.15 },
      ];

      this.layout.trees.forEach((t, ti) => {
        _pos.set(t.x, 0.55 * t.scale, t.z);
        _quat.identity();
        _scale.setScalar(t.scale);
        _mat4.compose(_pos, _quat, _scale);
        trunkInst.setMatrixAt(ti, _mat4);

        _color.setHSL(0.41 + t.tint * 0.04, 0.45, 0.22 + t.tint * 0.06);
        tiers.forEach((tier, k) => {
          const idx = ti * 3 + k;
          _pos.set(t.x, tier.y * t.scale, t.z);
          _scale.set(tier.r * t.scale, tier.h * t.scale, tier.r * t.scale);
          _mat4.compose(_pos, _quat, _scale);
          coneInst.setMatrixAt(idx, _mat4);
          coneInst.setColorAt(idx, _color);

          _pos.set(t.x, (tier.y + tier.h * 0.26) * t.scale, t.z);
          _mat4.compose(_pos, _quat, _scale);
          snowCapInst.setMatrixAt(idx, _mat4);
        });
      });

      trunkInst.instanceMatrix.needsUpdate = true;
      coneInst.instanceMatrix.needsUpdate = true;
      if (coneInst.instanceColor) coneInst.instanceColor.needsUpdate = true;
      snowCapInst.instanceMatrix.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      coneInst.computeBoundingSphere();
      snowCapInst.computeBoundingSphere();
      this.worldPropsGroup.add(trunkInst, coneInst, snowCapInst);
    }

    // Add cozy lampposts
    const lampGlowTex = createRadialSoftTexture(
      'rgba(255, 198, 105, 0.36)',
      'rgba(255, 198, 105, 0)',
    );
    for (const l of this.layout.lamps) {
      const lamp = createLamppost(lampGlowTex);
      lamp.position.set(l.x, 0, l.z);
      this.worldPropsGroup.add(lamp);
    }

    // Add collectible pickups
    for (const p of this.layout.pickups) {
      const mesh = createPickupMesh(p.kind);
      mesh.position.set(p.x, 0.15, p.z);
      this.worldPropsGroup.add(mesh);
      this.pickupMeshes.set(p.id, mesh);
    }

    // Populate snow InstancedMesh transforms & colors
    for (let i = 0; i < this.layout.cells.length; i++) {
      const cell = this.layout.cells[i];
      if (cell.cleared) {
        _pos.set(cell.x, -5, cell.z);
        _scale.setScalar(0);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        this.snowInstanced.setMatrixAt(i, _mat4);
        this.snowInstanced.setColorAt(i, _color.setHex(0xffffff));
      } else {
        const yScale = cell.kind === 'deep' ? 0.68 : cell.kind === 'golden' ? 0.56 : 0.38;
        const xzScale = cell.kind === 'deep' ? 1.24 : cell.kind === 'golden' ? 1.18 : 1.14;
        _pos.set(cell.x, yScale * 0.28, cell.z);
        _euler.set(0, ((cell.gx * 37 + cell.gz * 19) % 7) * 0.45, 0);
        _quat.setFromEuler(_euler);
        _scale.set(xzScale, yScale, xzScale);
        _mat4.compose(_pos, _quat, _scale);
        this.snowInstanced.setMatrixAt(i, _mat4);

        if (cell.kind === 'golden') {
          _color.setHex(0xffd166);
        } else if (cell.kind === 'deep') {
          _color.setHex(0xa8d4ff);
        } else {
          _color.setHex(0xeef5ff);
        }
        this.snowInstanced.setColorAt(i, _color);
      }
    }
    this.snowInstanced.instanceMatrix.needsUpdate = true;
    if (this.snowInstanced.instanceColor) {
      this.snowInstanced.instanceColor.needsUpdate = true;
    }
    this.snowInstanced.computeBoundingSphere();

    // Reset truck to spawn lane facing north (-Z)
    this.truckX = this.layout.spawnX;
    this.truckZ = this.layout.spawnZ;
    this.truckYaw = 0; // Local -Z forward
    this.truckSpeed = 0;
    this.steerAngle = 0;
    this.truckRig.root.position.set(this.truckX, 0, this.truckZ);
    this.truckRig.root.rotation.y = this.truckYaw;
    applyTruckUpgradesVisual(
      this.truckRig,
      this.upgrades,
      this.getActiveAbilities(),
      this.feverTimer > 0,
    );
  }

  // ---- Public API for React Game Shell ----

  public startLevel(levelNumber: number, fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    const clampedLevel = Math.max(
      1,
      Math.min(Math.round(levelNumber), this.profile.highestUnlockedLevel),
    );
    const cfg = getLevelConfig(clampedLevel);
    this.currentLevelConfig = cfg;
    this.mode = 'arcade';
    this.phase = 'playing';
    this.levelResolved = false;

    this.score = 0;
    this.inLevelCoins = 0;
    this.starsCollected = 0;
    this.abilitiesUsedCount = 0;
    this.snowCellsClearedInRun = 0;
    this.shiftsCompleted = 0;

    this.syncRuntimeFromProfile();
    const stats = computeTruckStats(this.upgrades, this.profile.selectedVehicle);

    this.comboCount = 0;
    this.comboTimer = 0;
    this.peakCombo = 1;
    this.feverTimer = 0;
    this.feverCharge = 0;
    this.boostEnergy = stats.boostCapacity;
    this.timeRemaining = cfg.timeLimit;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.clearInputs();

    this.loadShift(cfg.levelNumber, cfg);
    document.body.dataset.state = 'playing';
    this.callbacks.onShiftBanner(
      `LEVEL ${cfg.levelNumber} · ${cfg.name.toUpperCase()}`,
      `Clear ${Math.round(cfg.targetRatio * 100)}% snow within ${cfg.timeLimit}s!`,
    );
    this.pushHud(true);
  }

  public startZenMode(fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    this.mode = 'zen';
    this.phase = 'playing';
    this.levelResolved = false;
    this.currentLevelConfig = getLevelConfig(1);

    this.score = 0;
    this.inLevelCoins = 0;
    this.starsCollected = 0;
    this.abilitiesUsedCount = 0;
    this.snowCellsClearedInRun = 0;
    this.shiftsCompleted = 0;

    this.syncRuntimeFromProfile();
    const stats = computeTruckStats(this.upgrades, this.profile.selectedVehicle);

    this.comboCount = 0;
    this.comboTimer = 0;
    this.peakCombo = 1;
    this.feverTimer = 0;
    this.feverCharge = 0;
    this.boostEnergy = stats.boostCapacity;
    this.timeRemaining = INITIAL_ARCADE_TIME;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.clearInputs();

    this.loadShift(1);
    document.body.dataset.state = 'playing';
    this.callbacks.onShiftBanner(
      `ZEN PLOW · ${this.layout.shiftName.toUpperCase()}`,
      'Relax & clear snow at your own pace (No ranked XP)',
    );
    this.pushHud(true);
  }

  public startNewRun(mode: GameMode, fromUserGesture = true): void {
    if (mode === 'zen') {
      this.startZenMode(fromUserGesture);
    } else {
      this.startLevel(this.profile.highestUnlockedLevel, fromUserGesture);
    }
  }

  public restartCurrentRun(): void {
    if (this.mode === 'zen') {
      this.startZenMode(true);
    } else {
      this.startLevel(this.currentLevelConfig.levelNumber, true);
    }
  }

  public setPaused(paused: boolean): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.phase = paused ? 'paused' : 'playing';
    this.clearInputs();
    if (paused) {
      this.audio.updateContinuous(0, 0, false);
    }
    document.body.dataset.state = this.phase;
    this.pushHud(true);
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.levelResolved = false;
    this.clearInputs();
    this.audio.updateContinuous(0, 0, false);
    this.syncRuntimeFromProfile();
    this.currentLevelConfig = getLevelConfig(this.profile.highestUnlockedLevel);
    this.loadShift(this.currentLevelConfig.levelNumber, this.currentLevelConfig);
    document.body.dataset.state = 'title';
    this.pushHud(true);
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.pushHud(true);
  }

  public buyUpgrade(key: UpgradeKey): boolean {
    this.audio.unlock();
    const res = purchaseProfileUpgrade(this.profile, key);
    if (!res.purchased) return false;
    this.profile = res.profile;
    this.upgrades = { ...res.profile.upgrades };
    applyTruckUpgradesVisual(
      this.truckRig,
      this.upgrades,
      this.getActiveAbilities(),
      this.feverTimer > 0,
    );
    this.audio.playUpgrade();
    if (this.phase === 'playing') {
      this.trauma = Math.min(1, this.trauma + 0.25);
      this.spawnWorldPopup(
        this.truckX,
        2.4,
        this.truckZ,
        `${key.toUpperCase()} LV.${this.upgrades[key]}!`,
        '#fde047',
      );
    }
    void savePlayerProfile(this.profile);
    this.callbacks.onProfileUpdate(this.profile);
    this.pushHud(true);
    return true;
  }

  public buyVehicle(vehicleId: VehicleId): boolean {
    this.audio.unlock();
    const res = purchaseProfileVehicle(this.profile, vehicleId);
    if (!res.purchased) return false;
    this.profile = res.profile;
    this.rebuildTruckRig();
    this.audio.playUpgrade();
    void savePlayerProfile(this.profile);
    this.callbacks.onProfileUpdate(this.profile);
    this.pushHud(true);
    return true;
  }

  public selectVehicle(vehicleId: VehicleId): void {
    this.audio.unlock();
    const next = selectProfileVehicle(this.profile, vehicleId);
    if (next === this.profile) return;
    this.profile = next;
    this.rebuildTruckRig();
    void savePlayerProfile(this.profile);
    this.callbacks.onProfileUpdate(this.profile);
    this.pushHud(true);
  }

  public toggleAbilitySlot(abilityId: AbilityId): void {
    this.audio.unlock();
    const next = toggleAbilityInLoadout(this.profile, abilityId);
    if (next === this.profile) return;
    this.profile = next;
    if (this.phase !== 'playing') {
      this.syncRuntimeFromProfile();
    }
    void savePlayerProfile(this.profile);
    this.callbacks.onProfileUpdate(this.profile);
    this.pushHud(true);
  }

  public activateAbility(slotIndex: number): void {
    if (this.phase !== 'playing') return;
    const slot = this.abilitySlots[slotIndex];
    if (!slot) return;
    if (slot.cooldownRemaining > 0) return;
    if (!isAbilityUnlocked(slot.id, this.profile.playerLevel)) return;

    this.audio.unlock();
    slot.activeRemaining = slot.durationSec;
    slot.cooldownRemaining = slot.cooldownSec;
    this.abilitiesUsedCount += 1;

    const active = this.getActiveAbilities();
    const stats = computeTruckStats(this.upgrades, this.profile.selectedVehicle, active);

    if (slot.id === 'nitro_boost' || slot.id === 'turbo_recharge') {
      this.boostEnergy = stats.boostCapacity;
      this.audio.playBoost();
    } else if (slot.id === 'golden_fever') {
      this.feverTimer = Math.max(this.feverTimer, slot.durationSec);
      this.audio.playGoldenBurst();
    } else if (slot.id === 'super_sweep') {
      this.triggerSuperSweepShockwave(stats);
      this.audio.playGoldenBurst();
    } else {
      this.audio.playAbilityActivate();
    }

    const spec = getAbilityById(slot.id);
    this.trauma = Math.min(1, this.trauma + 0.22);
    this.spawnWorldPopup(this.truckX, 2.5, this.truckZ, `${spec.name.toUpperCase()}!`, spec.accentColor);
    applyTruckUpgradesVisual(this.truckRig, this.upgrades, active, this.feverTimer > 0);
    this.pushHud(true);
  }

  private triggerSuperSweepShockwave(stats: ReturnType<typeof computeTruckStats>): void {
    const fwdX = -Math.sin(this.truckYaw);
    const fwdZ = -Math.cos(this.truckYaw);
    const radius = 5.4;
    let clearedNow = 0;

    for (const cell of this.layout.cells) {
      if (cell.cleared || cell.kind === 'obstacle') continue;
      if (Math.hypot(cell.x - this.truckX, cell.z - this.truckZ) <= radius) {
        cell.amount = 0;
        cell.cleared = true;
        clearedNow++;
        this.emitSpray(
          cell.x,
          0.5,
          cell.z,
          (cell.x - this.truckX) * 1.1 + fwdX * 1.4,
          3.2 + Math.random() * 2.2,
          (cell.z - this.truckZ) * 1.1 + fwdZ * 1.4,
          true,
        );
      }
    }

    if (clearedNow > 0) {
      this.clearedCount += clearedNow;
      this.snowCellsClearedInRun += clearedNow;
      this.comboCount += clearedNow;
      this.comboTimer = COMBO_WINDOW_SEC;
      const mult = getComboMultiplier(this.comboCount);
      if (mult > this.peakCombo) this.peakCombo = mult;
      this.inLevelCoins += Math.round(clearedNow * 2 * stats.coinMultiplier);
      this.score += Math.round(clearedNow * 18 * mult);
      if (this.score > this.bestScore) this.bestScore = this.score;
    }
  }

  public setBoostHeld(held: boolean): void {
    if (held) this.audio.unlock();
    this.boostBtnHeld = held;
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
  }

  // ---- Input & Lifecycle ----

  private modalOpen = false;

  private clearInputs(): void {
    this.keysHeld.clear();
    this.boostBtnHeld = false;
    this.pointerActive = false;
    this.pointerDirX = 0;
    this.pointerDirY = 0;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (this.phase === 'playing') {
        e.preventDefault();
      }
    }

    if (this.phase === 'title') {
      if (!this.modalOpen && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        this.startLevel(this.profile.highestUnlockedLevel);
      }
      return;
    }

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if ((code === 'Escape' || code === 'KeyP') && !e.repeat && !this.modalOpen) {
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
      return;
    }

    if (code === 'KeyR' && !e.repeat && (this.phase === 'playing' || this.phase === 'paused')) {
      this.restartCurrentRun();
      return;
    }

    if (this.phase === 'playing' && !e.repeat) {
      if (code === 'Digit1') this.buyUpgrade('blade');
      if (code === 'Digit2') this.buyUpgrade('engine');
      if (code === 'Digit3') this.buyUpgrade('heater');
      if (code === 'Digit4') this.buyUpgrade('magnet');
      if (code === 'KeyQ') this.activateAbility(0);
      if (code === 'KeyE') this.activateAbility(1);
      if (code === 'KeyF') this.activateAbility(2);
      if (code === 'KeyC') this.activateAbility(3);
      if (code === 'Space' && this.boostEnergy > 15) {
        this.audio.playBoost();
      }
    }

    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.audio.unlock();
    this.pointerActive = true;
    this.pointerOriginX = e.clientX;
    this.pointerOriginY = e.clientY;
    this.pointerDirX = 0;
    this.pointerDirY = 0;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.pointerActive || this.phase !== 'playing') return;
    const dx = e.clientX - this.pointerOriginX;
    const dy = e.clientY - this.pointerOriginY;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      this.pointerDirX = dx / dist;
      this.pointerDirY = dy / dist;
    } else {
      this.pointerDirX = 0;
      this.pointerDirY = 0;
    }
  };

  private handlePointerUp = (): void => {
    this.pointerActive = false;
    this.pointerDirX = 0;
    this.pointerDirY = 0;
  };

  private handleBlur = (): void => {
    this.clearInputs();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
      this.audio.updateContinuous(0, 0, false);
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.round(entry.contentRect.width));
        const h = Math.max(240, Math.round(entry.contentRect.height));
        if (w !== this.viewportW || h !== this.viewportH) {
          this.viewportW = w;
          this.viewportH = h;
          this.camera.aspect = w / h;
          this.camera.updateProjectionMatrix();
          this.renderer.setSize(w, h);
          this.renderer.render(this.scene, this.camera);
        }
      }
    });
    this.resizeObserver.observe(this.container);
  }

  // ---- Main Loop & Software-WebGL Pacing ----

  private startLoop(): void {
    this.lastTimeMs = performance.now();
    let firstFrameNotified = false;

    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const rawDt = Math.max(0.001, (now - this.lastTimeMs) / 1000);
      this.lastTimeMs = now;

      if (this.isSoftwareGl) {
        // Sub-step physics safely up to 0.25s elapsed so software WebGL keeps real-time pace
        const clampedTotal = Math.min(rawDt, 0.25);
        const steps = Math.max(1, Math.ceil(clampedTotal / 0.04));
        const subDt = clampedTotal / steps;
        for (let s = 0; s < steps; s++) {
          this.update(subDt, now);
        }
      } else {
        const dt = Math.min(rawDt, 0.05);
        this.update(dt, now);
      }
      this.renderer.render(this.scene, this.camera);

      if (!firstFrameNotified) {
        firstFrameNotified = true;
        ytPlayables.notifyFirstFrameReady();
        ytPlayables.notifyGameReady();
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 0);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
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

  private update(dt: number, nowMs: number): void {
    this.elapsed += dt;

    // Ambient falling snow updates in all phases except paused
    if (this.phase !== 'paused') {
      this.updateFallingFlakes(dt);
      this.updateSprayParticles(dt);
      this.updateSnowCellAnimations(dt);
      this.updatePickupsVisual(dt);
    }

    if (this.phase === 'title') {
      // Cozy live-world camera pan showcasing cabins, pines, lamps, and truck
      const angle = 0.65 + this.elapsed * 0.14;
      const targetCamX = Math.sin(angle) * 24.5;
      const targetCamZ = Math.cos(angle) * 24.5;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, targetCamX, 3, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, 19.5, 3, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, targetCamZ, 3, dt);
      this.camLook.set(0, 1.4, 0.5);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);

      // Gentle idle truck suspension pulse
      this.truckRig.bodyGroup.position.y = Math.sin(this.elapsed * 5.2) * 0.014;
      this.audio.updateContinuous(0, 0, false);
      return;
    }

    if (
      this.phase === 'paused' ||
      this.phase === 'gameover' ||
      this.phase === 'level_complete' ||
      this.phase === 'level_failed'
    ) {
      this.audio.updateContinuous(0, 0, false);
      return;
    }

    // ---- Active Playing Simulation ----
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateCameraFollow(dt);
      return;
    }

    // Tick ability cooldowns and durations
    let visualNeedsSync = false;
    for (const slot of this.abilitySlots) {
      if (slot.activeRemaining > 0) {
        slot.activeRemaining = Math.max(0, slot.activeRemaining - dt);
        if (slot.activeRemaining === 0) visualNeedsSync = true;
      }
      if (slot.cooldownRemaining > 0) {
        slot.cooldownRemaining = Math.max(0, slot.cooldownRemaining - dt);
      }
    }

    const activeAbilities = this.getActiveAbilities();

    // Arcade countdown timer
    if (this.mode === 'arcade') {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.resolveLevelFailed();
        return;
      }
    }

    // Combo & Fever timers
    if (activeAbilities.includes('super_sweep') && this.comboCount > 0) {
      this.comboTimer = Math.max(this.comboTimer, COMBO_WINDOW_SEC * 0.8);
    } else if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      if (this.feverTimer === 0) visualNeedsSync = true;
    }
    const isFever = this.feverTimer > 0 || activeAbilities.includes('golden_fever');
    if (visualNeedsSync) {
      applyTruckUpgradesVisual(this.truckRig, this.upgrades, activeAbilities, isFever);
    }

    // Truck stats combining selected vehicle + upgrades + active abilities
    const stats = computeTruckStats(
      this.upgrades,
      this.profile.selectedVehicle,
      activeAbilities,
    );

    // Input direction (screen-relative isometric mapping)
    let inputScreenX = 0;
    let inputScreenY = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inputScreenY -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inputScreenY += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inputScreenX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inputScreenX += 1;

    if (inputScreenX === 0 && inputScreenY === 0 && this.pointerActive) {
      inputScreenX = this.pointerDirX;
      inputScreenY = this.pointerDirY;
    }

    const inputMag = Math.hypot(inputScreenX, inputScreenY);
    const hasMoveInput = inputMag > 0.05;

    // Isometric camera sits along (+1, +1) diagonal, so:
    // screen right (+X) -> world (+1, -1) / sqrt(2)
    // screen down (+Y) -> world (+1, +1) / sqrt(2)
    let worldDirX = 0;
    let worldDirZ = 0;
    if (hasMoveInput) {
      const sx = inputScreenX / inputMag;
      const sy = inputScreenY / inputMag;
      worldDirX = (sx + sy) * Math.SQRT1_2;
      worldDirZ = (-sx + sy) * Math.SQRT1_2;
    }

    // Turbo boost handling
    const wantsBoost = (this.keysHeld.has('Space') || this.boostBtnHeld) && hasMoveInput;
    const isBoosting = (wantsBoost && this.boostEnergy > 4) || isFever;
    if (wantsBoost && !isFever) {
      this.boostEnergy = Math.max(0, this.boostEnergy - 38 * dt);
    } else {
      this.boostEnergy = Math.min(stats.boostCapacity, this.boostEnergy + stats.boostRechargeRate * dt);
    }

    const speedMult = isBoosting ? 1.48 : 1.0;
    const targetSpeed = hasMoveInput ? stats.maxSpeed * speedMult : 0;
    this.truckSpeed = THREE.MathUtils.damp(
      this.truckSpeed,
      targetSpeed,
      hasMoveInput ? 8.5 : 6.0,
      dt,
    );

    if (hasMoveInput) {
      // Forward vector of truck is (-sin(yaw), -cos(yaw))
      const targetYaw = Math.atan2(-worldDirX, -worldDirZ);
      let diff = targetYaw - this.truckYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnRate = 9.5;
      this.truckYaw += diff * Math.min(1, turnRate * dt);
      this.steerAngle = THREE.MathUtils.damp(
        this.steerAngle,
        THREE.MathUtils.clamp(diff, -0.55, 0.55),
        12,
        dt,
      );
    } else {
      this.steerAngle = THREE.MathUtils.damp(this.steerAngle, 0, 10, dt);
    }

    const fwdX = -Math.sin(this.truckYaw);
    const fwdZ = -Math.cos(this.truckYaw);

    const nextX = this.truckX + fwdX * this.truckSpeed * dt;
    const nextZ = this.truckZ + fwdZ * this.truckSpeed * dt;

    // Resolve smooth sliding collisions against buildings, lamps, and plaza curbs
    const resolved = this.resolveTruckCollisions(nextX, nextZ);
    this.truckX = resolved.x;
    this.truckZ = resolved.z;

    // Update truck visual transform & secondary animation
    this.truckRig.root.position.set(this.truckX, 0, this.truckZ);
    this.truckRig.root.rotation.y = this.truckYaw;
    this.truckRig.bodyGroup.position.y =
      Math.sin(this.elapsed * (6 + this.truckSpeed * 1.1)) * 0.016;
    this.truckRig.bodyGroup.rotation.z = THREE.MathUtils.damp(
      this.truckRig.bodyGroup.rotation.z,
      -this.steerAngle * 0.14,
      10,
      dt,
    );
    this.truckRig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      this.truckRig.bodyGroup.rotation.x,
      isBoosting ? 0.04 : 0,
      8,
      dt,
    );

    if (this.truckRig.beaconGroup.visible) {
      this.truckRig.beaconSpin.rotation.y += dt * 4.5;
    }

    this.wheelSpin += (this.truckSpeed * dt) / 0.36;
    for (const w of this.truckRig.wheels) {
      w.rotation.x = -this.wheelSpin;
    }
    for (const fp of this.truckRig.frontWheelPivots) {
      fp.rotation.y = this.steerAngle * 0.65;
    }

    // Plow blade sweep in front of truck
    const bladeX = this.truckX + fwdX * stats.bladeForwardReach;
    const bladeZ = this.truckZ + fwdZ * stats.bladeForwardReach;
    const comboMult = getComboMultiplier(this.comboCount);

    const sweep = applyPlowSweep(
      this.layout,
      bladeX,
      bladeZ,
      fwdX,
      fwdZ,
      stats,
      comboMult,
      isFever,
      dt,
    );

    let plowActivity = 0;
    if (sweep.newlyClearedCells.length > 0 || sweep.snowAmountScooped > 0.01) {
      plowActivity = Math.min(1, sweep.snowAmountScooped * 0.65 + (this.truckSpeed > 1 ? 0.25 : 0));
    }

    if (sweep.newlyClearedCells.length > 0) {
      this.clearedCount += sweep.newlyClearedCells.length;
      this.snowCellsClearedInRun += sweep.newlyClearedCells.length;
      this.inLevelCoins += sweep.coinsEarned;
      this.score += sweep.scoreEarned;
      if (this.score > this.bestScore) this.bestScore = this.score;

      this.comboCount += sweep.newlyClearedCells.length;
      this.comboTimer = COMBO_WINDOW_SEC;
      const newMult = getComboMultiplier(this.comboCount);
      if (newMult > this.peakCombo) this.peakCombo = newMult;

      // Build fever charge
      if (!isFever) {
        this.feverCharge = Math.min(1, this.feverCharge + sweep.newlyClearedCells.length * 0.015);
        if (this.feverCharge >= 1) {
          this.feverCharge = 0;
          this.feverTimer = FEVER_DURATION_SEC;
          this.audio.playGoldenBurst();
          this.spawnWorldPopup(this.truckX, 2.6, this.truckZ, 'SNOW FEVER x2!', '#fde047');
        }
      }

      const hasDeep = sweep.newlyClearedCells.some((c) => c.kind === 'deep');
      this.audio.playSnowChime(newMult, hasDeep);

      // Spawn snow spray particles at each cleared cell
      const sprayCount = Math.min(10, sweep.newlyClearedCells.length * 2);
      for (let i = 0; i < sprayCount; i++) {
        const cell = sweep.newlyClearedCells[i % sweep.newlyClearedCells.length];
        const sideDir = i % 2 === 0 ? 1 : -1;
        this.emitSpray(
          cell.x,
          0.4,
          cell.z,
          (-fwdZ * sideDir * (2.5 + Math.random() * 2.5)) + fwdX * 1.6,
          2.6 + Math.random() * 2.4,
          (fwdX * sideDir * (2.5 + Math.random() * 2.5)) + fwdZ * 1.6,
          cell.kind === 'golden' || isFever,
        );
      }

      if (sweep.hitGoldenDrift) {
        this.hitstopTimer = 0.038;
        this.trauma = Math.min(1, this.trauma + 0.36);
        this.feverTimer = Math.max(this.feverTimer, FEVER_DURATION_SEC * 0.75);
        this.audio.playGoldenBurst();
        this.spawnWorldPopup(
          bladeX,
          2.2,
          bladeZ,
          `GOLDEN DRIFT +${sweep.scoreEarned}!`,
          '#fde047',
        );
      }
    }

    // Collect Pickups within magnet radius
    for (const p of this.layout.pickups) {
      if (p.collected) continue;
      const dist = Math.hypot(p.x - this.truckX, p.z - this.truckZ);
      if (dist <= stats.magnetRadius) {
        // Pull pickup smoothly toward truck
        const pullSpeed = 14 + stats.magnetRadius * 1.5;
        const dx = this.truckX - p.x;
        const dz = this.truckZ - p.z;
        const len = Math.max(0.001, dist);
        p.x += (dx / len) * pullSpeed * dt;
        p.z += (dz / len) * pullSpeed * dt;
        const mesh = this.pickupMeshes.get(p.id);
        if (mesh) {
          mesh.position.x = p.x;
          mesh.position.z = p.z;
        }
      }

      if (Math.hypot(p.x - this.truckX, p.z - this.truckZ) < 1.85) {
        p.collected = true;
        const mesh = this.pickupMeshes.get(p.id);
        if (mesh) mesh.visible = false;

        if (p.kind === 'cocoa') {
          const bonusCoins = Math.round(25 * stats.coinMultiplier);
          this.inLevelCoins += bonusCoins;
          this.score += 180 * comboMult;
          this.comboTimer = COMBO_WINDOW_SEC;
          if (this.mode === 'arcade') {
            this.timeRemaining += 5;
          }
          this.audio.playCocoaPickup();
          this.spawnWorldPopup(
            this.truckX,
            2.3,
            this.truckZ,
            this.mode === 'arcade' ? `COCOA +5s · +${bonusCoins}` : `HOT COCOA +${bonusCoins}`,
            '#fb923c',
          );
        } else {
          this.starsCollected += 1;
          const bonusCoins = Math.round(40 * stats.coinMultiplier);
          this.inLevelCoins += bonusCoins;
          this.score += 300 * comboMult;
          this.comboTimer = COMBO_WINDOW_SEC;
          this.audio.playGoldenBurst();
          this.spawnWorldPopup(this.truckX, 2.3, this.truckZ, `STAR +${bonusCoins}!`, '#fde047');
        }
        if (this.score > this.bestScore) this.bestScore = this.score;
      }
    }

    // Check Level Completion (Arcade) or Zen District Rotation
    const clearRatio =
      this.layout.clearableCount > 0 ? this.clearedCount / this.layout.clearableCount : 0;

    if (this.mode === 'arcade' && !this.levelResolved) {
      if (clearRatio >= this.currentLevelConfig.targetRatio && this.timeRemaining > 0) {
        this.resolveLevelComplete(clearRatio);
        return;
      }
    } else if (this.mode === 'zen' && clearRatio >= SHIFT_CLEAR_TARGET) {
      this.rotateZenDistrict();
    }

    // Update audio & camera
    this.audio.updateContinuous(this.truckSpeed / stats.maxSpeed, plowActivity, true);
    this.updateCameraFollow(dt);

    // Throttle React HUD updates to <= 12Hz
    if (nowMs - this.lastHudPushTime > 85) {
      this.lastHudPushTime = nowMs;
      this.pushHud(false);
    }
  }

  private resolveTruckCollisions(nx: number, nz: number): { x: number; z: number } {
    const limit = HALF_WORLD - 1.1;
    let x = THREE.MathUtils.clamp(nx, -limit, limit);
    let z = THREE.MathUtils.clamp(nz, -limit, limit);

    const truckRadius = 1.25;
    for (const b of this.layout.buildings) {
      const halfW = b.width * 0.5 + truckRadius;
      const halfD = b.depth * 0.5 + truckRadius;
      const dx = x - b.x;
      const dz = z - b.z;
      if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
        const penX = halfW - Math.abs(dx);
        const penZ = halfD - Math.abs(dz);
        if (penX < penZ) {
          x += dx >= 0 ? penX : -penX;
        } else {
          z += dz >= 0 ? penZ : -penZ;
        }
      }
    }

    for (const l of this.layout.lamps) {
      const dx = x - l.x;
      const dz = z - l.z;
      const dist = Math.hypot(dx, dz);
      const minD = 1.4;
      if (dist > 0.001 && dist < minD) {
        x = l.x + (dx / dist) * minD;
        z = l.z + (dz / dist) * minD;
      }
    }

    return { x, z };
  }

  private rotateZenDistrict(): void {
    this.shiftsCompleted += 1;
    this.audio.playShiftComplete();
    this.trauma = 0.35;
    const nextIdx = this.shiftIndex + 1;
    this.loadShift(nextIdx);
    this.callbacks.onShiftBanner(
      `ZEN PLOW · ${this.layout.shiftName.toUpperCase()}`,
      'Fresh snowfall! Enjoy cozy plowing.',
    );
    this.pushHud(true);
  }

  private resolveLevelComplete(clearRatio: number): void {
    if (this.levelResolved) return;
    this.levelResolved = true;
    this.phase = 'level_complete';
    this.clearInputs();
    this.audio.updateContinuous(0, 0, false);
    this.audio.playShiftComplete();

    const result = completeLevelAndUpdateProfile(this.profile, {
      levelConfig: this.currentLevelConfig,
      achievedRatio: clearRatio,
      timeRemaining: this.timeRemaining,
      runScore: Math.round(this.score),
      inLevelCoins: Math.round(this.inLevelCoins),
      snowCellsClearedInRun: this.snowCellsClearedInRun,
      peakCombo: this.peakCombo,
      starsCollected: this.starsCollected,
      abilitiesUsedCount: this.abilitiesUsedCount,
    });

    this.profile = result.profile;
    this.bestScore = this.profile.bestScore;
    if (result.outcome.leveledUp) {
      this.audio.playLevelUp();
    }

    ytPlayables.sendScore(Math.round(this.score));
    void savePlayerProfile(this.profile);

    document.body.dataset.state = 'level_complete';
    this.callbacks.onProfileUpdate(this.profile);
    this.callbacks.onLevelComplete(result.outcome);
    this.pushHud(true);
  }

  private resolveLevelFailed(): void {
    if (this.levelResolved) return;
    this.levelResolved = true;
    this.phase = 'level_failed';
    this.clearInputs();
    this.audio.updateContinuous(0, 0, false);
    this.audio.playShiftEnd();

    const clearable = Math.max(1, this.layout.clearableCount);
    const achievedRatio = Math.min(1, this.clearedCount / clearable);
    const failedOutcome = createLevelFailedOutcome(
      this.currentLevelConfig,
      achievedRatio,
      Math.round(this.score),
    );

    document.body.dataset.state = 'level_failed';
    this.callbacks.onLevelFailed(failedOutcome);
    this.pushHud(true);
  }

  private updateCameraFollow(dt: number): void {
    const fwdX = -Math.sin(this.truckYaw);
    const fwdZ = -Math.cos(this.truckYaw);
    const leadX = this.truckX + fwdX * 1.4;
    const leadZ = this.truckZ + fwdZ * 1.4;

    const desiredPosX = leadX + 21.5;
    const desiredPosY = 23.5;
    const desiredPosZ = leadZ + 21.5;

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredPosX, 6.2, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredPosY, 6.2, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredPosZ, 6.2, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, leadX, 7.5, dt);
    this.camLook.y = 0.7;
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, leadZ, 7.5, dt);

    this.camera.position.copy(this.camPos);
    if (this.trauma > 0) {
      const shake = this.trauma * this.trauma * 0.42;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
      this.trauma = Math.max(0, this.trauma - dt * 1.9);
    }
    this.camera.lookAt(this.camLook);
  }

  private updateSnowCellAnimations(dt: number): void {
    let dirty = false;
    for (let i = 0; i < this.layout.cells.length; i++) {
      const cell = this.layout.cells[i];
      if (cell.cleared && cell.visualScale > 0) {
        dirty = true;
        cell.visualScale = THREE.MathUtils.damp(cell.visualScale, 0, 20, dt);
        if (cell.visualScale < 0.03) {
          cell.visualScale = 0;
        }
        const yScale =
          (cell.kind === 'deep' ? 0.68 : cell.kind === 'golden' ? 0.56 : 0.38) *
          cell.visualScale;
        const xzScale = (cell.kind === 'deep' ? 1.24 : cell.kind === 'golden' ? 1.18 : 1.14) * cell.visualScale;
        _pos.set(cell.x, yScale * 0.28, cell.z);
        _euler.set(0, ((cell.gx * 37 + cell.gz * 19) % 7) * 0.45, 0);
        _quat.setFromEuler(_euler);
        _scale.set(xzScale, yScale, xzScale);
        _mat4.compose(_pos, _quat, _scale);
        this.snowInstanced.setMatrixAt(i, _mat4);
      }
    }
    if (dirty) {
      this.snowInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  private updatePickupsVisual(dt: number): void {
    for (const p of this.layout.pickups) {
      if (p.collected) continue;
      const mesh = this.pickupMeshes.get(p.id);
      if (!mesh) continue;
      mesh.rotation.y += dt * 1.8;
      mesh.position.y = 0.16 + Math.sin(this.elapsed * 3.2 + p.bobPhase) * 0.14;
    }
  }

  private emitSpray(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    isGold: boolean,
  ): void {
    const p = this.sprayPool[this.sprayCursor];
    this.sprayCursor = (this.sprayCursor + 1) % SNOW_PARTICLE_CAP;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = 0;
    p.maxLife = 0.45 + Math.random() * 0.25;
    p.scale = 0.8 + Math.random() * 0.6;
    p.isGold = isGold;
  }

  private updateSprayParticles(dt: number): void {
    let anyActive = false;
    for (let i = 0; i < SNOW_PARTICLE_CAP; i++) {
      const p = this.sprayPool[i];
      if (!p.active) continue;
      anyActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _pos.set(0, -50, 0);
        _scale.setScalar(0);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        this.sprayInstanced.setMatrixAt(i, _mat4);
        continue;
      }

      p.vy -= 9.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      _pos.set(p.x, Math.max(0.05, p.y), p.z);
      _scale.setScalar(p.scale * t);
      _quat.identity();
      _mat4.compose(_pos, _quat, _scale);
      this.sprayInstanced.setMatrixAt(i, _mat4);
      this.sprayInstanced.setColorAt(i, _color.setHex(p.isGold ? 0xffd166 : 0xf4f8ff));
    }

    if (anyActive) {
      this.sprayInstanced.instanceMatrix.needsUpdate = true;
      if (this.sprayInstanced.instanceColor) {
        this.sprayInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateFallingFlakes(dt: number): void {
    for (let i = 0; i < FALLING_FLAKE_CAP; i++) {
      const f = this.flakes[i];
      f.y -= f.speed * dt;
      f.x += Math.sin(this.elapsed * 0.9 + f.phase) * 0.4 * dt;
      if (f.y < 0.1) {
        f.y = 18 + Math.random() * 4;
        f.x = this.truckX + (Math.random() - 0.5) * 56;
        f.z = this.truckZ + (Math.random() - 0.5) * 56;
      }
      _pos.set(f.x, f.y, f.z);
      _scale.setScalar(f.scale);
      _quat.identity();
      _mat4.compose(_pos, _quat, _scale);
      this.flakeInstanced.setMatrixAt(i, _mat4);
    }
    this.flakeInstanced.instanceMatrix.needsUpdate = true;
  }

  private spawnWorldPopup(wx: number, wy: number, wz: number, text: string, color: string): void {
    _proj.set(wx, wy, wz).project(this.camera);
    if (_proj.z < -1 || _proj.z > 1) return;
    const screenX = (_proj.x * 0.5 + 0.5) * this.viewportW;
    const screenY = (-_proj.y * 0.5 + 0.5) * this.viewportH;
    this.callbacks.onPopup({
      id: this.popupIdSeq++,
      x: screenX,
      y: screenY,
      text,
      color,
    });
  }

  private pushHud(force: boolean): void {
    if (force) {
      this.lastHudPushTime = performance.now();
    }
    const activeAbilities = this.getActiveAbilities();
    const stats = computeTruckStats(
      this.upgrades,
      this.profile.selectedVehicle,
      activeAbilities,
    );
    const clearable = Math.max(1, this.layout.clearableCount);
    const clearRatio = Math.min(1, this.clearedCount / clearable);
    const targetRatio =
      this.mode === 'zen' ? SHIFT_CLEAR_TARGET : this.currentLevelConfig.targetRatio;
    const levelInfo = getPlayerLevelInfo(this.profile.xp);

    const objDone =
      this.mode === 'arcade' &&
      evaluateOptionalObjective(this.currentLevelConfig, {
        levelConfig: this.currentLevelConfig,
        achievedRatio: clearRatio,
        timeRemaining: this.timeRemaining,
        runScore: Math.round(this.score),
        inLevelCoins: Math.round(this.inLevelCoins),
        snowCellsClearedInRun: this.snowCellsClearedInRun,
        peakCombo: this.peakCombo,
        starsCollected: this.starsCollected,
        abilitiesUsedCount: this.abilitiesUsedCount,
      });

    this.callbacks.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      shiftIndex: this.shiftIndex,
      shiftName: this.layout.shiftName,
      levelNumber: this.currentLevelConfig.levelNumber,
      levelName: this.currentLevelConfig.name,
      difficultyTier: this.currentLevelConfig.difficultyTier,
      score: Math.round(this.score),
      bestScore: Math.round(this.profile.bestScore),
      coins: Math.round(this.profile.coins),
      inLevelCoins: Math.round(this.inLevelCoins),
      clearedCount: this.clearedCount,
      clearableCount: clearable,
      clearRatio,
      targetRatio,
      timeRemaining: Math.ceil(this.timeRemaining),
      comboCount: this.comboCount,
      comboMultiplier: getComboMultiplier(this.comboCount),
      comboTimerRatio: this.comboTimer / COMBO_WINDOW_SEC,
      peakCombo: this.peakCombo,
      feverRatio:
        this.feverTimer > 0 ? this.feverTimer / FEVER_DURATION_SEC : this.feverCharge,
      isFever: this.feverTimer > 0 || activeAbilities.includes('golden_fever'),
      boostRatio: Math.min(1, this.boostEnergy / stats.boostCapacity),
      upgrades: { ...this.upgrades },
      muted: this.audio.isMuted(),
      outcome:
        this.phase === 'level_complete'
          ? 'level_complete'
          : this.phase === 'level_failed'
            ? 'level_failed'
            : this.phase === 'gameover'
              ? 'gameover'
              : 'none',
      shiftsCompleted: this.shiftsCompleted,
      playerLevel: levelInfo.level,
      playerXp: levelInfo.totalXp,
      currentLevelXp: levelInfo.currentLevelXp,
      xpForNextLevel: levelInfo.xpForNextLevel,
      xpProgressRatio: levelInfo.progressRatio,
      selectedVehicleId: this.profile.selectedVehicle,
      abilitySlots: this.abilitySlots.map((s) => ({ ...s })),
      starsCollected: this.starsCollected,
      abilitiesUsedCount: this.abilitiesUsedCount,
      optionalObjectiveLabel: this.currentLevelConfig.optionalObjective.label,
      optionalObjectiveDone: objDone,
      highestUnlockedLevel: this.profile.highestUnlockedLevel,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.resizeObserver?.disconnect();
    this.ytUnsub?.();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
