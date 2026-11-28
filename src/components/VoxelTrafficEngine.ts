import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  ActiveChallenge,
  BotVehicleKind,
  GameModeId,
  StreetTrackId,
  StreetTrackSpec,
  VehicleSpec,
} from '../types/game';
import {
  buildVoxelBillboard,
  buildVoxelFlyoverPillar,
  buildVoxelHelicopter,
  buildVoxelJerseyBarrier,
  buildVoxelPalmTree,
  buildVoxelPatwalEscort,
  buildVoxelPowerUpPickup,
  buildVoxelRpCoin,
  buildVoxelSkyscraper,
  buildVoxelStreetLamp,
  buildVoxelTollGantry,
  buildVoxelWarehouse,
  createBotVoxelModel,
  createPlayerVoxelModel,
  createVoxelMesh,
} from './voxelVehicleFactory';

// Simulation state interface matching TrafficGameCanvas simRef
export interface VoxelSimState {
  lane: number;
  visualX: number;
  speedKmh: number;
  brakePressed: boolean;
  gasPressed: boolean;
  distanceMeters: number;
  roadOffset: number;
  sceneryOffset: number;
  activePowerUp: 'police' | 'helicopter' | 'teleport' | null;
  powerUpTimer: number;
  gridlockActive: boolean;
  bots: Array<{
    id: number;
    lane: number;
    visualX: number;
    y: number;
    speedKmh: number;
    vehicleKind?: BotVehicleKind;
    trailerColor?: string;
    isMogok?: boolean;
    isPowerBot?: boolean;
    wrecked?: boolean;
    vx?: number;
    vy?: number;
    spinRad?: number;
    flyScale?: number;
    width: number;
    height: number;
    color: string;
  }>;
  coins: Array<{
    id: number;
    lane: number;
    y: number;
    collected: boolean;
  }>;
  powerUpPickups: Array<{
    id: number;
    kind: 'police' | 'helicopter' | 'teleport';
    lane: number;
    y: number;
    collected: boolean;
  }>;
  zebraCrosses?: Array<{
    id: number;
    y: number;
  }>;
  zebraCrossings?: Array<{
    id: number;
    y: number;
  }>;
}

interface VoxelParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotVx: number;
  rotVy: number;
  rotVz: number;
  life: number;
  maxLife: number;
}

export class VoxelTrafficEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private isSoftwareGl: boolean;

  // Lighting
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private ambientLight: THREE.AmbientLight;

  // Road & Scenery Groups
  private roadGroup: THREE.Group;
  private roadBaseMesh: THREE.Mesh | null = null;
  private shoulderLeftMesh: THREE.Mesh | null = null;
  private shoulderRightMesh: THREE.Mesh | null = null;
  private laneDashesGroup: THREE.Group;
  private zebraCrossingsGroup: THREE.Group;
  private sceneryGroup: THREE.Group;

  // Player & Entities
  private playerGroup: THREE.Group;
  private currentPlayerCarId = '';
  private currentPlayerColor = '';
  private currentPlayerAccent = '';
  private playerModel: THREE.Group | null = null;
  private heliOverlay: THREE.Group | null = null;
  private patwalEscort: THREE.Group | null = null;
  private teleportAura: THREE.Mesh | null = null;

  // Bot Pool
  private botPool = new Map<
    number,
    {
      group: THREE.Group;
      kind: string;
      color: string;
      isPowerBot: boolean;
      lastSeenFrame: number;
    }
  >();

  // Collectibles Pool
  private coinPool = new Map<number, THREE.Group>();
  private pickupPool = new Map<number, THREE.Group>();
  private zebraPool = new Map<number, THREE.Group>();

  // Scenery props cache per street
  private currentStreetId: StreetTrackId | null = null;

  // Particles
  private particles: VoxelParticle[] = [];
  private lastParticleSpawnTime = 0;

  // Frustum & Layout parameters
  private frustumSize = 64;
  private readonly ROAD_SCALE = 0.12;
  private readonly PLAYER_CANVAS_Y = 530;
  private readonly CANVAS_CENTER_X = 195;

  private frameCount = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // Detect software WebGL per skill guidelines
    this.isSoftwareGl = (() => {
      if (typeof document === 'undefined') return true;
      const gl =
        canvas.getContext('webgl2') ||
        document.createElement('canvas').getContext('webgl2') ||
        document.createElement('canvas').getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 1. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 2. Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7DD3FC); // Vibrant Jakarta sky blue
    this.scene.fog = new THREE.Fog(0x7DD3FC, 70, 160);

    // Studio Environment map via RoomEnvironment for crisp PBR reflections
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Graceful fallback if PMREM not available in headless
    }

    // 3. Exact Crossy Road 45-degree Orthographic Camera
    const aspect = this.canvas.width / this.canvas.height;
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      1,
      350
    );

    // Crossy Road classic angle: positioned diagonally to view lanes flowing across the screen
    this.camera.position.set(38, 52, 34);
    this.camera.lookAt(0, 0, -8);
    this.camera.updateProjectionMatrix();

    // 4. Lighting Rig (Warm Key Directional + Cool Sky Fill)
    this.dirLight = new THREE.DirectionalLight(0xFFFBEB, 1.85);
    this.dirLight.position.set(32, 54, 22);
    if (!this.isSoftwareGl) {
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.width = 2048;
      this.dirLight.shadow.mapSize.height = 2048;
      this.dirLight.shadow.camera.near = 5;
      this.dirLight.shadow.camera.far = 130;
      const d = 42;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.bias = -0.0006;
      this.dirLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.dirLight);

    this.hemiLight = new THREE.HemisphereLight(0xBAE6FD, 0x334155, 0.85);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xFFFFFF, 0.35);
    this.scene.add(this.ambientLight);

    // 5. Structure Groups
    this.roadGroup = new THREE.Group();
    this.roadGroup.name = 'road_group';
    this.scene.add(this.roadGroup);

    this.laneDashesGroup = new THREE.Group();
    this.laneDashesGroup.name = 'lane_dashes_group';
    this.roadGroup.add(this.laneDashesGroup);

    this.zebraCrossingsGroup = new THREE.Group();
    this.zebraCrossingsGroup.name = 'zebra_crossings_group';
    this.roadGroup.add(this.zebraCrossingsGroup);

    this.sceneryGroup = new THREE.Group();
    this.sceneryGroup.name = 'scenery_group';
    this.scene.add(this.sceneryGroup);

    this.playerGroup = new THREE.Group();
    this.playerGroup.name = 'player_group';
    this.scene.add(this.playerGroup);

    this.buildBaseRoad();
  }

  // -------------------------------------------------------------------
  // Road & Sidewalk Setup
  // -------------------------------------------------------------------
  private buildBaseRoad() {
    const roadW = 44.0; // 4 lanes (~10.8 units each)
    const roadL = 220.0;
    const roadH = 1.0;

    // Asphalt Road Slab
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x1E293B,
      roughness: 0.85,
      metalness: 0.1,
      flatShading: true,
    });
    this.roadBaseMesh = new THREE.Mesh(new THREE.BoxGeometry(roadW, roadH, roadL), roadMat);
    this.roadBaseMesh.position.set(0, -roadH / 2, -30);
    this.roadBaseMesh.receiveShadow = true;
    this.roadGroup.add(this.roadBaseMesh);

    // Left Sidewalk / Shoulder
    const swW = 12.0;
    const swH = 1.4;
    const swMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.9,
      flatShading: true,
    });
    this.shoulderLeftMesh = new THREE.Mesh(new THREE.BoxGeometry(swW, swH, roadL), swMat);
    this.shoulderLeftMesh.position.set(-roadW / 2 - swW / 2, -roadH / 2 + (swH - roadH) / 2, -30);
    this.shoulderLeftMesh.receiveShadow = true;
    this.roadGroup.add(this.shoulderLeftMesh);

    // Right Sidewalk / Shoulder
    this.shoulderRightMesh = new THREE.Mesh(new THREE.BoxGeometry(swW, swH, roadL), swMat.clone());
    this.shoulderRightMesh.position.set(roadW / 2 + swW / 2, -roadH / 2 + (swH - roadH) / 2, -30);
    this.shoulderRightMesh.receiveShadow = true;
    this.roadGroup.add(this.shoulderRightMesh);

    // Curbstones along road edges
    const curbW = 0.8;
    const curbH = 0.5;
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.7, flatShading: true });
    const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(curbW, curbH, roadL), curbMat);
    leftCurb.position.set(-roadW / 2 + curbW / 2, 0.2, -30);
    leftCurb.receiveShadow = true;
    this.roadGroup.add(leftCurb);

    const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(curbW, curbH, roadL), curbMat);
    rightCurb.position.set(roadW / 2 - curbW / 2, 0.2, -30);
    rightCurb.receiveShadow = true;
    this.roadGroup.add(rightCurb);

    // Pre-populate lane dashes
    this.rebuildLaneDashes();
  }

  private rebuildLaneDashes() {
    while (this.laneDashesGroup.children.length > 0) {
      const c = this.laneDashesGroup.children[0];
      this.laneDashesGroup.remove(c);
    }

    const dashW = 0.6;
    const dashH = 0.08;
    const dashL = 3.2;
    const dashSpacing = 6.4;
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xF8FAFC });
    const geo = new THREE.BoxGeometry(dashW, dashH, dashL);

    // 3 dividing lines between 4 lanes (lanes at -16.2, -5.4, 5.4, 16.2 -> dividers at -10.8, 0, 10.8)
    const dividerX = [-10.8, 0, 10.8];
    for (const dx of dividerX) {
      for (let z = -120; z <= 60; z += dashSpacing) {
        const dash = new THREE.Mesh(geo, dashMat);
        dash.position.set(dx, 0.05, z);
        this.laneDashesGroup.add(dash);
      }
    }
  }

  // -------------------------------------------------------------------
  // Roadside Scenery Chunks per Street Track
  // -------------------------------------------------------------------
  private buildStreetScenery(street: StreetTrackId) {
    if (this.currentStreetId === street && this.sceneryGroup.children.length > 0) {
      return;
    }
    this.currentStreetId = street;

    // Clear previous scenery
    while (this.sceneryGroup.children.length > 0) {
      const child = this.sceneryGroup.children[0];
      this.sceneryGroup.remove(child);
    }

    // Set atmosphere color tailored to street corridor
    if (street === 'street_1') {
      // Sudirman: Bright modern CBD
      this.scene.background = new THREE.Color(0x38BDF8);
      this.scene.fog = new THREE.Fog(0x38BDF8, 80, 180);
      if (this.roadBaseMesh) (this.roadBaseMesh.material as THREE.MeshStandardMaterial).color.set(0x1E293B);
      if (this.shoulderLeftMesh) (this.shoulderLeftMesh.material as THREE.MeshStandardMaterial).color.set(0x0F766E);
      if (this.shoulderRightMesh) (this.shoulderRightMesh.material as THREE.MeshStandardMaterial).color.set(0x0F766E);

      // Sudirman: Skyscrapers, Palm Trees & Modern Street Lamps
      for (let z = -110; z <= 50; z += 24) {
        // Left Towers
        const leftTower = buildVoxelSkyscraper(Math.abs(z), 20 + (Math.abs(z) % 18));
        leftTower.position.set(-36, 0, z);
        this.sceneryGroup.add(leftTower);

        // Right Towers
        const rightTower = buildVoxelSkyscraper(Math.abs(z) + 1, 24 + ((Math.abs(z) * 3) % 16));
        rightTower.position.set(36, 0, z + 12);
        this.sceneryGroup.add(rightTower);

        // Palm Trees on Sidewalks
        const leftPalm = buildVoxelPalmTree();
        leftPalm.position.set(-25, 0.4, z + 8);
        this.sceneryGroup.add(leftPalm);

        const rightPalm = buildVoxelPalmTree();
        rightPalm.position.set(25, 0.4, z - 4);
        this.sceneryGroup.add(rightPalm);

        // Street Lamps
        const leftLamp = buildVoxelStreetLamp();
        leftLamp.position.set(-23, 0.4, z);
        this.sceneryGroup.add(leftLamp);

        const rightLamp = buildVoxelStreetLamp();
        rightLamp.rotation.y = Math.PI;
        rightLamp.position.set(23, 0.4, z + 12);
        this.sceneryGroup.add(rightLamp);
      }
    } else if (street === 'street_2') {
      // Gatot Subroto: Dense Arterial Corridor with Elevated Flyover Overpass
      this.scene.background = new THREE.Color(0x60A5FA);
      this.scene.fog = new THREE.Fog(0x60A5FA, 75, 175);
      if (this.roadBaseMesh) (this.roadBaseMesh.material as THREE.MeshStandardMaterial).color.set(0x1F2937);
      if (this.shoulderLeftMesh) (this.shoulderLeftMesh.material as THREE.MeshStandardMaterial).color.set(0x374151);
      if (this.shoulderRightMesh) (this.shoulderRightMesh.material as THREE.MeshStandardMaterial).color.set(0x374151);

      for (let z = -110; z <= 50; z += 26) {
        // Left: Elevated concrete flyover overpass pillars
        const flyover = buildVoxelFlyoverPillar();
        flyover.position.set(-32, 0, z);
        this.sceneryGroup.add(flyover);

        // Right: Highway Billboards
        const billboard = buildVoxelBillboard(Math.abs(z) % 4);
        billboard.position.set(32, 0, z + 8);
        this.sceneryGroup.add(billboard);

        // Urban commercial buildings
        const bldg = buildVoxelSkyscraper(Math.abs(z) + 2, 14 + (Math.abs(z) % 12));
        bldg.position.set(44, 0, z - 6);
        this.sceneryGroup.add(bldg);

        const leftLamp = buildVoxelStreetLamp();
        leftLamp.position.set(-23, 0.4, z + 6);
        this.sceneryGroup.add(leftLamp);
      }
    } else {
      // JORR (Jakarta Outer Ring Road): High-Speed Ring Tollway with Warehouses & Gantries
      this.scene.background = new THREE.Color(0x93C5FD);
      this.scene.fog = new THREE.Fog(0x93C5FD, 85, 190);
      if (this.roadBaseMesh) (this.roadBaseMesh.material as THREE.MeshStandardMaterial).color.set(0x111827);
      if (this.shoulderLeftMesh) (this.shoulderLeftMesh.material as THREE.MeshStandardMaterial).color.set(0x1E293B);
      if (this.shoulderRightMesh) (this.shoulderRightMesh.material as THREE.MeshStandardMaterial).color.set(0x1E293B);

      // Overhead Highway Electronic Toll Collection Gantry at z = -40
      const gantry = buildVoxelTollGantry();
      gantry.position.set(0, 0, -42);
      this.sceneryGroup.add(gantry);

      for (let z = -110; z <= 50; z += 18) {
        // Heavy Concrete Jersey Barriers along both sides
        const leftBarrier = buildVoxelJerseyBarrier();
        leftBarrier.position.set(-22.8, 0.4, z);
        this.sceneryGroup.add(leftBarrier);

        const rightBarrier = buildVoxelJerseyBarrier();
        rightBarrier.position.set(22.8, 0.4, z);
        this.sceneryGroup.add(rightBarrier);

        // Industrial Warehouses
        if (Math.abs(z) % 36 === 0) {
          const whLeft = buildVoxelWarehouse();
          whLeft.position.set(-38, 0, z);
          this.sceneryGroup.add(whLeft);

          const whRight = buildVoxelWarehouse();
          whRight.position.set(38, 0, z + 18);
          this.sceneryGroup.add(whRight);
        }
      }
    }
  }

  // -------------------------------------------------------------------
  // Player Model & Power-Up Overlays
  // -------------------------------------------------------------------
  private syncPlayerModel(selectedCar: VehicleSpec) {
    if (
      this.playerModel &&
      this.currentPlayerCarId === selectedCar.id &&
      this.currentPlayerColor === selectedCar.color &&
      this.currentPlayerAccent === selectedCar.accentColor
    ) {
      return;
    }

    this.currentPlayerCarId = selectedCar.id;
    this.currentPlayerColor = selectedCar.color;
    this.currentPlayerAccent = selectedCar.accentColor;

    // Remove old player model
    if (this.playerModel) {
      this.playerGroup.remove(this.playerModel);
      this.playerModel = null;
    }

    this.playerModel = createPlayerVoxelModel(selectedCar.id, selectedCar.color, selectedCar.accentColor);
    this.playerGroup.add(this.playerModel);
  }

  private syncPowerUpOverlays(activePowerUp: 'police' | 'helicopter' | 'teleport' | null, now: number) {
    // 1. Helicopter Airlift
    if (activePowerUp === 'helicopter') {
      if (!this.heliOverlay) {
        this.heliOverlay = buildVoxelHelicopter();
        this.playerGroup.add(this.heliOverlay);
      }
      this.heliOverlay.visible = true;
      this.heliOverlay.position.set(0, 7.8, 0);

      // Spin main and tail rotors
      const mainRotor = this.heliOverlay.getObjectByName('main_rotor');
      if (mainRotor) mainRotor.rotation.y = now * 0.04;
      const tailRotor = this.heliOverlay.getObjectByName('tail_rotor');
      if (tailRotor) tailRotor.rotation.x = now * 0.05;
    } else if (this.heliOverlay) {
      this.heliOverlay.visible = false;
    }

    // 2. Patwal Escort
    if (activePowerUp === 'police') {
      if (!this.patwalEscort) {
        this.patwalEscort = buildVoxelPatwalEscort();
        this.playerGroup.add(this.patwalEscort);
      }
      this.patwalEscort.visible = true;
      // Position escort cruiser riding ahead on left
      this.patwalEscort.position.set(-6.8, 0, -8.2);

      // Flash police strobe lights
      const flash = Math.floor(now / 100) % 2 === 0;
      const rStrobe = this.patwalEscort.getObjectByName('strobe_red') as THREE.Mesh;
      const bStrobe = this.patwalEscort.getObjectByName('strobe_blue') as THREE.Mesh;
      if (rStrobe && rStrobe.material) {
        (rStrobe.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 3.0 : 0.2;
      }
      if (bStrobe && bStrobe.material) {
        (bStrobe.material as THREE.MeshStandardMaterial).emissiveIntensity = !flash ? 3.0 : 0.2;
      }
    } else if (this.patwalEscort) {
      this.patwalEscort.visible = false;
    }

    // 3. Teleport Warp Ring
    if (activePowerUp === 'teleport') {
      if (!this.teleportAura) {
        const ringGeo = new THREE.TorusGeometry(3.6, 0.3, 8, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xA855F7,
          wireframe: true,
        });
        this.teleportAura = new THREE.Mesh(ringGeo, ringMat);
        this.teleportAura.rotation.x = Math.PI / 2;
        this.playerGroup.add(this.teleportAura);
      }
      this.teleportAura.visible = true;
      this.teleportAura.position.set(0, 1.2 + Math.sin(now * 0.01) * 0.4, 0);
      this.teleportAura.rotation.z = now * 0.005;
    } else if (this.teleportAura) {
      this.teleportAura.visible = false;
    }
  }

  // -------------------------------------------------------------------
  // Voxel Particles (Collision debris, skid smoke, mogok smoke)
  // -------------------------------------------------------------------
  public spawnCollisionDebris(x: number, z: number, primaryColor = 0xEF4444) {
    if (this.isSoftwareGl) return; // Keep software GL light
    const count = 16;
    for (let i = 0; i < count; i++) {
      const size = 0.35 + Math.random() * 0.4;
      const geo = new THREE.BoxGeometry(size, size, size);
      const color = i % 2 === 0 ? primaryColor : 0x0F172A;
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 2, 1.2 + Math.random() * 1.5, z + (Math.random() - 0.5) * 2);
      mesh.castShadow = true;
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 14,
        vy: 4 + Math.random() * 12,
        vz: (Math.random() - 0.5) * 14,
        rotVx: (Math.random() - 0.5) * 12,
        rotVy: (Math.random() - 0.5) * 12,
        rotVz: (Math.random() - 0.5) * 12,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.6,
      });
    }
  }

  private spawnSkidSmoke(x: number, z: number) {
    if (this.isSoftwareGl || this.particles.length > 50) return;
    const size = 0.35;
    const mesh = createVoxelMesh(size, size, size, 0xE2E8F0, x, 0.2, z, {
      transparent: true,
      opacity: 0.6,
    });
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 1.2,
      vy: 1.5 + Math.random() * 1.5,
      vz: 2.0 + Math.random() * 2.0,
      rotVx: 2,
      rotVy: 2,
      rotVz: 2,
      life: 0,
      maxLife: 0.5,
    });
  }

  private updateParticles(dt: number) {
    const gravity = -24;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        if (Array.isArray(p.mesh.material)) {
          p.mesh.material.forEach((m) => m.dispose());
        } else {
          p.mesh.material.dispose();
        }
        this.particles.splice(i, 1);
        continue;
      }

      p.vy += gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      // Bounce on road asphalt
      if (p.mesh.position.y < 0.2) {
        p.mesh.position.y = 0.2;
        p.vy = -p.vy * 0.45;
        p.vx *= 0.7;
        p.vz *= 0.7;
      }

      p.mesh.rotation.x += p.rotVx * dt;
      p.mesh.rotation.y += p.rotVy * dt;
      p.mesh.rotation.z += p.rotVz * dt;

      // Scale down before death
      const prog = p.life / p.maxLife;
      const scale = Math.max(0.01, 1 - prog * 0.85);
      p.mesh.scale.set(scale, scale, scale);
    }
  }

  // -------------------------------------------------------------------
  // Main Render Frame
  // -------------------------------------------------------------------
  public renderFrame(
    sim: VoxelSimState,
    selectedCar: VehicleSpec,
    selectedStreet: StreetTrackId,
    selectedMode: GameModeId,
    gameState: 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | string,
    now: number,
    dt: number
  ) {
    this.frameCount++;

    // 1. Build & Sync Street Scenery
    this.buildStreetScenery(selectedStreet);

    // 2. Scroll Lane Dividers with Road Velocity
    // sim.roadOffset moves 0 to 180 -> map to 3D Z offset
    const dashOffsetZ = ((sim.roadOffset * this.ROAD_SCALE) % 6.4) - 3.2;
    this.laneDashesGroup.position.z = dashOffsetZ;

    // 3. Scroll Roadside Scenery smoothly
    const sceneryOffsetZ = (sim.sceneryOffset * this.ROAD_SCALE) % 24;
    this.sceneryGroup.position.z = sceneryOffsetZ;

    // 4. Sync Player Vehicle
    this.syncPlayerModel(selectedCar);
    const playerX3D = (sim.visualX - this.CANVAS_CENTER_X) * this.ROAD_SCALE;
    const isHeli = sim.activePowerUp === 'helicopter';
    const playerY3D = isHeli ? 3.6 + Math.sin(now * 0.006) * 0.35 : 0;
    this.playerGroup.position.set(playerX3D, playerY3D, 0);

    // Steer bank tilt when turning
    const targetRoll = ((sim.visualX - this.CANVAS_CENTER_X) / 140) * -0.06;
    this.playerGroup.rotation.z = THREE.MathUtils.damp(this.playerGroup.rotation.z, targetRoll, 10, dt);

    // Dynamic Taillight Braking Flare
    if (this.playerModel) {
      const leftTl = this.playerModel.getObjectByName('taillight_left') as THREE.Mesh;
      const rightTl = this.playerModel.getObjectByName('taillight_right') as THREE.Mesh;
      const flare = sim.brakePressed ? 2.4 : 0.7;
      if (leftTl && leftTl.material) {
        (leftTl.material as THREE.MeshStandardMaterial).emissiveIntensity = flare;
      }
      if (rightTl && rightTl.material) {
        (rightTl.material as THREE.MeshStandardMaterial).emissiveIntensity = flare;
      }
    }

    // Skid smoke when braking hard at speed
    if (sim.brakePressed && sim.speedKmh > 35 && now - this.lastParticleSpawnTime > 80) {
      this.lastParticleSpawnTime = now;
      this.spawnSkidSmoke(playerX3D - 1.6, 2.6);
      this.spawnSkidSmoke(playerX3D + 1.6, 2.6);
    }

    // Power-Up Overlays (Patwal, Heli, Teleport)
    this.syncPowerUpOverlays(sim.activePowerUp, now);

    // 5. Sync Bot Vehicles
    const currentFrame = this.frameCount;
    for (const b of sim.bots) {
      const bx = (b.visualX - this.CANVAS_CENTER_X) * this.ROAD_SCALE;
      const bz = (b.y - this.PLAYER_CANVAS_Y) * this.ROAD_SCALE;

      let botEntry = this.botPool.get(b.id);
      const isPower = Boolean(b.isPowerBot);
      const kind = b.vehicleKind || 'hatchback';

      // If not yet in pool or archetype changed, construct 3D voxel model
      if (!botEntry || botEntry.kind !== kind || botEntry.color !== b.color || botEntry.isPowerBot !== isPower) {
        if (botEntry) {
          this.scene.remove(botEntry.group);
        }
        const group = createBotVoxelModel(kind, b.color, b.trailerColor, isPower);
        this.scene.add(group);
        botEntry = {
          group,
          kind,
          color: b.color,
          isPowerBot: isPower,
          lastSeenFrame: currentFrame,
        };
        this.botPool.set(b.id, botEntry);
      } else {
        botEntry.lastSeenFrame = currentFrame;
      }

      const botGroup = botEntry.group;
      botGroup.visible = true;

      if (b.wrecked) {
        // Physical tumble & launch when wrecked
        const flyH = b.flyScale ? (b.flyScale - 1) * 22 : 0;
        botGroup.position.set(bx, flyH + 0.4, bz);
        botGroup.rotation.y = (b.spinRad || 0) * 2;
        botGroup.rotation.x = Math.sin((b.spinRad || 0) * 3) * 1.2;
        botGroup.rotation.z = Math.cos((b.spinRad || 0) * 3) * 1.2;
      } else {
        botGroup.position.set(bx, 0, bz);
        // Facing direction: regular is forward (-Z, rotation.y = 0), Wrong Way is opposite (+Z, rotation.y = PI)
        botGroup.rotation.set(0, selectedMode === 'wrong_way' ? Math.PI : 0, 0);

        // Mogok hazard blinking & smoke
        if (b.isMogok) {
          const blink = Math.floor(now / 150) % 2 === 0;
          const tlL = botGroup.getObjectByName('taillight_left') as THREE.Mesh;
          const tlR = botGroup.getObjectByName('taillight_right') as THREE.Mesh;
          if (tlL && tlL.material) {
            (tlL.material as THREE.MeshStandardMaterial).emissiveIntensity = blink ? 2.5 : 0.2;
          }
          if (tlR && tlR.material) {
            (tlR.material as THREE.MeshStandardMaterial).emissiveIntensity = blink ? 2.5 : 0.2;
          }
        }
      }
    }

    // Clean up expired bots from pool
    for (const [id, entry] of this.botPool.entries()) {
      if (entry.lastSeenFrame !== currentFrame) {
        this.scene.remove(entry.group);
        this.botPool.delete(id);
      }
    }

    // 6. Sync 3D Voxel Rp Coins
    const activeCoinIds = new Set<number>();
    for (const coin of sim.coins) {
      if (coin.collected) continue;
      activeCoinIds.add(coin.id);

      let coinMesh = this.coinPool.get(coin.id);
      if (!coinMesh) {
        coinMesh = buildVoxelRpCoin();
        this.scene.add(coinMesh);
        this.coinPool.set(coin.id, coinMesh);
      }

      // 4 lanes: -16.2, -5.4, 5.4, 16.2
      const cx = (-16.2 + coin.lane * 10.8);
      const cz = (coin.y - this.PLAYER_CANVAS_Y) * this.ROAD_SCALE;
      const bob = Math.sin(now * 0.005 + coin.id) * 0.4;
      coinMesh.position.set(cx, 2.0 + bob, cz);
      coinMesh.rotation.y = now * 0.003 + coin.id;
    }
    for (const [id, mesh] of this.coinPool.entries()) {
      if (!activeCoinIds.has(id)) {
        this.scene.remove(mesh);
        this.coinPool.delete(id);
      }
    }

    // 7. Sync 3D Power-Up Pickups
    const activePickupIds = new Set<number>();
    for (const p of sim.powerUpPickups) {
      if (p.collected) continue;
      activePickupIds.add(p.id);

      let pickupMesh = this.pickupPool.get(p.id);
      if (!pickupMesh) {
        pickupMesh = buildVoxelPowerUpPickup(p.kind);
        this.scene.add(pickupMesh);
        this.pickupPool.set(p.id, pickupMesh);
      }

      const px = -16.2 + p.lane * 10.8;
      const pz = (p.y - this.PLAYER_CANVAS_Y) * this.ROAD_SCALE;
      const bob = Math.sin(now * 0.006 + p.id) * 0.5;
      pickupMesh.position.set(px, 2.4 + bob, pz);
      pickupMesh.rotation.y = now * 0.004;
    }
    for (const [id, mesh] of this.pickupPool.entries()) {
      if (!activePickupIds.has(id)) {
        this.scene.remove(mesh);
        this.pickupPool.delete(id);
      }
    }

    // 8. Sync Zebra Crossings
    const activeZebraIds = new Set<number>();
    const zebraList = sim.zebraCrosses || sim.zebraCrossings || [];
    for (const zc of zebraList) {
      activeZebraIds.add(zc.id);
      let zMesh = this.zebraPool.get(zc.id);
      if (!zMesh) {
        zMesh = new THREE.Group();
        // 4 lanes of white/black striped pedestrian crossing slabs
        for (let bx = -20; bx <= 20; bx += 3.2) {
          const stripe = createVoxelMesh(1.6, 0.06, 6.0, 0xF8FAFC, bx, 0.06, 0);
          zMesh.add(stripe);
        }
        this.zebraCrossingsGroup.add(zMesh);
        this.zebraPool.set(zc.id, zMesh);
      }
      const zz = (zc.y - this.PLAYER_CANVAS_Y) * this.ROAD_SCALE;
      zMesh.position.set(0, 0, zz);
    }
    for (const [id, mesh] of this.zebraPool.entries()) {
      if (!activeZebraIds.has(id)) {
        this.zebraCrossingsGroup.remove(mesh);
        this.zebraPool.delete(id);
      }
    }

    // 9. Update Voxel Particles
    this.updateParticles(dt);

    // 10. Render 3D Scene
    this.renderer.render(this.scene, this.camera);
  }

  // -------------------------------------------------------------------
  // Resize & Cleanup
  // -------------------------------------------------------------------
  public resize(width: number, height: number) {
    this.renderer.setSize(width, height, false);
    const aspect = width / height;
    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
  }

  public dispose() {
    this.renderer.dispose();
  }
}
