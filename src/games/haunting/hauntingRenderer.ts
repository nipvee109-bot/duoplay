/**
 * THE HAUNTING 3.3 — 3D Renderer, Authentic Mansion Architecture & Exterior Facade
 *
 * Implements:
 * - Real Mansion Exterior: Stone Front Porch, Twin Pillars, Pediment, Pitched Slate Roof, Gables & Brick Chimneys
 * - Multi-Paned Victorian Windows with Interior/Exterior Visibility (Driveway, Willow Tree, Garden)
 * - Authentic Interior Detailing: Baseboards, Molded Archways, Ceiling Beams, Upper Gallery Balustrades
 * - Expanded 18-Zone Handcrafted Estate with Child Bedroom (Rocking Horse) & Bathroom (Clawfoot Tub)
 * - Large Unified 80m x 90m Outdoor Terrain Foundation (Zero Missing Ground)
 * - Natural Perimeter Fencing & Tree Lines
 * - 4-Tier Lighting Contrast Architecture
 * - 5 Distinct 3D Ghost Posture Rigs
 */

import * as THREE from 'three';
import {
  ESTATE_ZONES,
  ESTATE_LANDMARKS,
  ESTATE_OPEN_ARCHWAYS,
  WORLD_BOUNDS,
  EstateZone,
  EstateLandmark,
} from './hauntingMapEstate';
import { GhostArchetypeId, GhostPostureType, GHOST_ARCHETYPES } from './hauntingGhostArchetypes';
import type { HauntingPlayerState } from './hauntingEngine';

const PLAYER_HEIGHT = 1.6;
const FLASHLIGHT_RANGE = 20;
const FLASHLIGHT_ANGLE = Math.PI / 3.2;
const FOG_NEAR = 16;
const FOG_FAR = 70;

function createMaterials() {
  return {
    unifiedTerrain: new THREE.MeshStandardMaterial({
      color: 0x1a261b, // Moonlit overgrown night soil & lawn
      roughness: 0.85,
      metalness: 0.05,
    }),
    gravelDriveway: new THREE.MeshStandardMaterial({
      color: 0x334155, // Moonlit wet gravel
      roughness: 0.75,
      metalness: 0.12,
    }),
    estateFloor: new THREE.MeshStandardMaterial({
      color: 0x45271d, // Rich polished oak parquet
      roughness: 0.55,
      metalness: 0.15,
    }),
    stoneFloor: new THREE.MeshStandardMaterial({
      color: 0x334155, // Cold cellar flagstone / Porch stone
      roughness: 0.78,
      metalness: 0.15,
    }),
    bathroomTile: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0, // Victorian white-black checkered tile
      roughness: 0.35,
      metalness: 0.2,
    }),
    wallpaperWall: new THREE.MeshStandardMaterial({
      color: 0x5a4638, // Victorian patterned wallpaper with warm tone
      roughness: 0.78,
      metalness: 0.05,
    }),
    exteriorGranite: new THREE.MeshStandardMaterial({
      color: 0x374151, // Exterior granite stone foundation & facade
      roughness: 0.85,
      metalness: 0.08,
    }),
    slateRoof: new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Dark Victorian slate roof tiles
      roughness: 0.65,
      metalness: 0.25,
    }),
    chimneyBrick: new THREE.MeshStandardMaterial({
      color: 0x7c2d12, // Aged weathered red brick
      roughness: 0.88,
      metalness: 0.05,
    }),
    woodTrim: new THREE.MeshStandardMaterial({
      color: 0x2b1d14, // Dark mahogany archway moldings & baseboards
      roughness: 0.55,
      metalness: 0.18,
    }),
    agedOak: new THREE.MeshStandardMaterial({
      color: 0x23140c, // Aged dark oak / mahogany grain
      roughness: 0.38,
      metalness: 0.18,
    }),
    mansionStoneExterior: new THREE.MeshStandardMaterial({
      color: 0x475569, // Weathered warm slate stone exterior
      roughness: 0.84,
      metalness: 0.12,
    }),
    stoneQuoin: new THREE.MeshStandardMaterial({
      color: 0x64748b, // Chiseled corner limestone quoins
      roughness: 0.78,
      metalness: 0.15,
    }),
    frontDoorWood: new THREE.MeshStandardMaterial({
      color: 0x381e11, // Rich carved dark mahogany entrance door
      roughness: 0.45,
      metalness: 0.25,
    }),
    brassHardware: new THREE.MeshStandardMaterial({
      color: 0xd97706, // Antique brass handles, knockers & lantern
      roughness: 0.28,
      metalness: 0.85,
    }),
    windowFrame: new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Dark painted Victorian window frames
      roughness: 0.6,
      metalness: 0.3,
    }),
    curtainFabric: new THREE.MeshStandardMaterial({
      color: 0x450a0a, // Heavy velvet drapery inside windows
      roughness: 0.88,
      metalness: 0.05,
    }),
    crimsonVelvet: new THREE.MeshStandardMaterial({
      color: 0x4c0a13, // Deep rich burgundy velvet cushions
      roughness: 0.82,
      metalness: 0.04,
    }),
    ceiling: new THREE.MeshStandardMaterial({
      color: 0x292524,
      roughness: 0.9,
      metalness: 0,
    }),
    balustradeWood: new THREE.MeshStandardMaterial({
      color: 0x3e2723,
      roughness: 0.45,
      metalness: 0.25,
    }),
    glassWindow: new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.1,
      metalness: 0.9,
      transparent: true,
      opacity: 0.55,
    }),
    vintageGlass: new THREE.MeshStandardMaterial({
      color: 0x9cc3e8, // Translucent glass bottles & lamps
      roughness: 0.08,
      metalness: 0.92,
      transparent: true,
      opacity: 0.62,
    }),
    wineBottleGlass: new THREE.MeshStandardMaterial({
      color: 0x1d381d, // Aged green wine bottle glass
      roughness: 0.12,
      metalness: 0.75,
      transparent: true,
      opacity: 0.78,
    }),
    perimeterIron: new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Wrought iron fence
      roughness: 0.4,
      metalness: 0.85,
    }),
    castIron: new THREE.MeshStandardMaterial({
      color: 0x1a1e24, // Victorian stove & piano harp cast iron
      roughness: 0.65,
      metalness: 0.82,
    }),
    stonePillar: new THREE.MeshStandardMaterial({
      color: 0x64748b, // Weathered stone pillars & portico trim
      roughness: 0.85,
      metalness: 0.12,
    }),
    weatheredStone: new THREE.MeshStandardMaterial({
      color: 0x55606e, // Marble busts & cellar pedestals
      roughness: 0.88,
      metalness: 0.08,
    }),
    vintageCarBody: new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.5,
      metalness: 0.65,
    }),
    clockWood: new THREE.MeshStandardMaterial({
      color: 0x29180c,
      roughness: 0.42,
      metalness: 0.2,
    }),
    clockBrass: new THREE.MeshStandardMaterial({
      color: 0xca8a04,
      roughness: 0.25,
      metalness: 0.85,
    }),
    pianoWood: new THREE.MeshStandardMaterial({
      color: 0x0f0e0d, // Deep high-gloss black lacquer
      roughness: 0.22,
      metalness: 0.35,
    }),
    pianoKeys: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.35,
    }),
    ivoryKeys: new THREE.MeshStandardMaterial({
      color: 0xf3ece0, // Aged natural ivory keys
      roughness: 0.28,
      metalness: 0.15,
    }),
    ebonyKeys: new THREE.MeshStandardMaterial({
      color: 0x0b0a09, // Raised ebony black keys
      roughness: 0.22,
      metalness: 0.35,
    }),
    generatorMetal: new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.75,
    }),
    generatorEmissive: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
    }),
    porcelainTub: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.16,
      metalness: 0.28,
    }),
    rockingHorseWood: new THREE.MeshStandardMaterial({
      color: 0x854d0e,
      roughness: 0.55,
      metalness: 0.15,
    }),
    ghostShroud: new THREE.MeshStandardMaterial({
      color: 0x09060f,
      roughness: 0.75,
      metalness: 0.2,
      emissive: 0x3b0764,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.92,
    }),
    leatherChesterfield: new THREE.MeshStandardMaterial({
      color: 0x22120a, // Rich aged dark brown tufted leather
      roughness: 0.52,
      metalness: 0.14,
    }),
    leatherSaddle: new THREE.MeshStandardMaterial({
      color: 0x3e2315, // Saddle leather writing pads & trunks
      roughness: 0.56,
      metalness: 0.10,
    }),
    tuftButton: new THREE.MeshStandardMaterial({
      color: 0x0e0603, // Deep button dimples
      roughness: 0.40,
      metalness: 0.25,
    }),
    cushionPiping: new THREE.MeshStandardMaterial({
      color: 0x140a05, // Seam welt piping
      roughness: 0.60,
      metalness: 0.10,
    }),
    bankerGreenGlass: new THREE.MeshStandardMaterial({
      color: 0x047857, // Emerald green translucent banker's lamp shade
      roughness: 0.15,
      metalness: 0.8,
      transparent: true,
      opacity: 0.88,
    }),
    tarnishedBrass: new THREE.MeshStandardMaterial({
      color: 0xb45309, // Aged tarnished brass fixtures & handles
      roughness: 0.32,
      metalness: 0.88,
    }),
    goldFrame: new THREE.MeshStandardMaterial({
      color: 0xd97706, // Gilded baroque picture frames
      roughness: 0.32,
      metalness: 0.78,
    }),
    gildedGold: new THREE.MeshStandardMaterial({
      color: 0xd69926, // Ornate gilded carvings & finials
      roughness: 0.28,
      metalness: 0.84,
    }),
    portraitCanvas: new THREE.MeshStandardMaterial({
      color: 0x475569, // Aged oil painting canvas
      roughness: 0.82,
      metalness: 0.05,
    }),
    agedPaper: new THREE.MeshStandardMaterial({
      color: 0xd8caa8, // Aged parchment, ledger pages & newspapers
      roughness: 0.86,
      metalness: 0.02,
    }),
    bookSpine: new THREE.MeshStandardMaterial({
      color: 0x581c87, // Leather book spines
      roughness: 0.7,
      metalness: 0.1,
    }),
    bookSpineBurgundy: new THREE.MeshStandardMaterial({
      color: 0x4c0519,
      roughness: 0.65,
      metalness: 0.12,
    }),
    bookSpineNavy: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.65,
      metalness: 0.12,
    }),
    bookSpineEmerald: new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      roughness: 0.65,
      metalness: 0.12,
    }),
    bookSpineGold: new THREE.MeshStandardMaterial({
      color: 0xca8a04,
      roughness: 0.35,
      metalness: 0.75,
    }),
    ghostEyes: new THREE.MeshBasicMaterial({
      color: 0xff1122,
    }),
    interiorPlaster: new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.85,
      metalness: 0.05,
    }),
    debugWireframe: new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      wireframe: true,
    }),
  };
}

export class HauntingRenderer {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private flashlight: THREE.SpotLight;
  private cameraFillLight: THREE.PointLight;
  private ambientLight: THREE.AmbientLight;
  private moonlight: THREE.DirectionalLight;
  private materials: ReturnType<typeof createMaterials>;

  // 4-Tier Dynamic Point Lights
  private localLights: THREE.PointLight[] = [];

  // Scene Objects
  private zoneMeshes: Map<string, THREE.Group> = new Map();
  private landmarkMeshes: Map<string, THREE.Group> = new Map();
  private wallMeshes: THREE.Group;
  private exteriorMansionMeshes: THREE.Group;
  private perimeterFences: THREE.Group;
  private debugBoundsGroup: THREE.Group;

  // Ghost Visual Rig
  private ghostGroup: THREE.Group;
  private ghostPostureRigs: Map<GhostPostureType, THREE.Group> = new Map();
  private currentGhostPosture: GhostPostureType = 'STANDING_SLENDER';

  // Camera FX
  private baseFOV = 75;
  private targetFOV = 75;
  private currentFOV = 75;
  private headBobPhase = 0;
  private cameraShakeAmount = 0;
  private vignetteFlashAlpha = 0;
  private isChaseEmergency = false;

  // 2D Post-FX Canvas
  private overlayCanvas: HTMLCanvasElement | null = null;
  private overlayCtx: CanvasRenderingContext2D | null = null;

  constructor(container: HTMLElement, width: number, height: number) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c1322); // Deep moonlit night sky
    this.scene.fog = new THREE.Fog(0x0c1322, FOG_NEAR, FOG_FAR);

    this.camera = new THREE.PerspectiveCamera(this.baseFOV, width / height, 0.05, 110);
    this.camera.position.set(0, PLAYER_HEIGHT, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.materials = createMaterials();

    this.wallMeshes = new THREE.Group();
    this.scene.add(this.wallMeshes);

    this.exteriorMansionMeshes = new THREE.Group();
    this.scene.add(this.exteriorMansionMeshes);

    this.perimeterFences = new THREE.Group();
    this.scene.add(this.perimeterFences);

    this.debugBoundsGroup = new THREE.Group();
    this.debugBoundsGroup.visible = false;
    this.scene.add(this.debugBoundsGroup);

    // ── 4-Tier Lighting Architecture ──
    this.ambientLight = new THREE.AmbientLight(0x60a5fa, 0.65);
    this.scene.add(this.ambientLight);

    this.moonlight = new THREE.DirectionalLight(0x93c5fd, 0.98);
    this.moonlight.position.set(25, 45, -35);
    this.scene.add(this.moonlight);

    this.initZoneLocalLights();

    this.flashlight = new THREE.SpotLight(0xfff5e6, 4.5, FLASHLIGHT_RANGE, FLASHLIGHT_ANGLE, 0.68, 1.1);
    this.flashlight.position.set(0, PLAYER_HEIGHT - 0.1, 0);
    this.scene.add(this.flashlight);
    this.scene.add(this.flashlight.target);

    this.cameraFillLight = new THREE.PointLight(0xffedd5, 0.7, 5.5);
    this.camera.add(this.cameraFillLight);

    // ── Build Ghost Rigs & Handcrafted Estate Architecture ──
    this.ghostGroup = new THREE.Group();
    this.buildGhostMultiPostureRigs();
    this.scene.add(this.ghostGroup);

    this.buildHandcraftedEstate();
    this.createOverlayCanvas(container, width, height);
  }

  // ─── 4-Tier Local Interior Lights Generator ────────────────────────────────

  private initZoneLocalLights() {
    for (const zone of Object.values(ESTATE_ZONES)) {
      if (zone.pointLight) {
        const pl = new THREE.PointLight(
          zone.pointLight.color,
          zone.pointLight.intensity,
          zone.pointLight.distance,
          1.2
        );
        pl.position.set(
          zone.pointLight.pos.x,
          zone.pointLight.pos.y,
          zone.pointLight.pos.z
        );
        this.scene.add(pl);
        this.localLights.push(pl);
      }
    }
  }

  // ─── 2D Post-FX Overlay Canvas ─────────────────────────────────────────────

  private createOverlayCanvas(container: HTMLElement, width: number, height: number) {
    this.overlayCanvas = document.createElement('canvas');
    this.overlayCanvas.width = width;
    this.overlayCanvas.height = height;
    this.overlayCanvas.className = 'absolute inset-0 pointer-events-none z-10';
    this.overlayCtx = this.overlayCanvas.getContext('2d');
    container.appendChild(this.overlayCanvas);
  }

  // ─── Build Handcrafted Estate Scene with Continuous Terrain ────────────────

  private buildHandcraftedEstate() {
    // 1. Unified 80m x 90m Outdoor Terrain Ground Plane (Zero Void Gaps)
    const terrainGeo = new THREE.PlaneGeometry(80, 90);
    const terrainMesh = new THREE.Mesh(terrainGeo, this.materials.unifiedTerrain);
    terrainMesh.rotation.x = -Math.PI / 2;
    terrainMesh.position.set(0, -0.01, 2);
    terrainMesh.receiveShadow = true;
    this.scene.add(terrainMesh);

    // 2. Zone Specific Floor Materials with Open Stairwell Void
    for (const [zoneId, zone] of Object.entries(ESTATE_ZONES)) {
      const zoneGroup = new THREE.Group();
      const b = zone.bounds;
      const width = b.maxX - b.minX;
      const depth = b.maxZ - b.minZ;
      const centerX = (b.minX + b.maxX) / 2;
      const centerZ = (b.minZ + b.maxZ) / 2;

      const floorMat = zone.isOutdoor
        ? zoneId === 'zone_driveway'
          ? this.materials.gravelDriveway
          : this.materials.unifiedTerrain
        : zoneId === 'zone_bathroom'
        ? this.materials.bathroomTile
        : zone.category === 'BASEMENT'
        ? this.materials.stoneFloor
        : this.materials.estateFloor;

      // Floor Mesh
      if (zoneId === 'zone_upstairs_gallery') {
        // Upper Gallery with real Open Stairwell / Atrium Void: x: [-1.8, 1.8], z: [1.2, 6.0]
        // 1. West Gallery Wing: minX: -8.0, maxX: -1.8, minZ: -4.0, maxZ: 8.0
        const westFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 12.0), floorMat);
        westFloor.rotation.x = -Math.PI / 2;
        westFloor.position.set(-4.9, zone.floorHeight, 2.0);
        westFloor.receiveShadow = true;
        zoneGroup.add(westFloor);

        // 2. East Gallery Wing: minX: 1.8, maxX: 8.0, minZ: -4.0, maxZ: 8.0
        const eastFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 12.0), floorMat);
        eastFloor.rotation.x = -Math.PI / 2;
        eastFloor.position.set(4.9, zone.floorHeight, 2.0);
        eastFloor.receiveShadow = true;
        zoneGroup.add(eastFloor);

        // 3. North Gallery Walkway: minX: -1.8, maxX: 1.8, minZ: -4.0, maxZ: 1.2
        const northFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.2), floorMat);
        northFloor.rotation.x = -Math.PI / 2;
        northFloor.position.set(0.0, zone.floorHeight, -1.4);
        northFloor.receiveShadow = true;
        zoneGroup.add(northFloor);

        // 4. South Gallery Arrival Landing: minX: -1.8, maxX: 1.8, minZ: 6.0, maxZ: 8.0
        const southFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.0), floorMat);
        southFloor.rotation.x = -Math.PI / 2;
        southFloor.position.set(0.0, zone.floorHeight, 7.0);
        southFloor.receiveShadow = true;
        zoneGroup.add(southFloor);
        // Note: x: [-1.8, 1.8], z: [1.2, 6.0] is the REAL OPEN STAIRWELL VOID with 0 floor mesh!
      } else {
        const floorGeo = new THREE.PlaneGeometry(width, depth);
        const floorMesh = new THREE.Mesh(floorGeo, floorMat);
        floorMesh.rotation.x = -Math.PI / 2;
        floorMesh.position.set(centerX, zone.floorHeight, centerZ);
        floorMesh.receiveShadow = true;
        zoneGroup.add(floorMesh);
      }

      // Interior Ceiling
      if (!zone.isOutdoor) {
        const ceilingH = (zoneId === 'zone_grand_foyer' || zoneId === 'zone_upstairs_gallery') ? 7.6 : zone.floorHeight + zone.ceilingHeight;
        const ceilingMat = zone.category === 'BASEMENT' ? this.materials.stonePillar : this.materials.ceiling;
        const ceilingGeo = new THREE.PlaneGeometry(width, depth);
        const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
        ceilingMesh.rotation.x = Math.PI / 2;
        ceilingMesh.position.set(centerX, ceilingH, centerZ);
        zoneGroup.add(ceilingMesh);
      }

      this.scene.add(zoneGroup);
      this.zoneMeshes.set(zoneId, zoneGroup);
    }

    // 3. Build Natural Perimeter Enclosure & Fencing
    this.buildPerimeterEnclosures();

    // 4. Build Authentic Mansion Exterior (Front Porch, Portico, Slate Roof, Chimneys)
    this.buildMansionExterior();

    // 5. Build Physical Architectural Walls & Open Archways
    this.buildPhysicalEstateWalls();

    // 6. Build Walkable Grand Staircase & Upper Gallery Balcony
    this.buildWalkableGrandStaircase();

    // 7. Build 3D Landmark Props
    this.buildLandmarkProps();

    // 8. Build Debug World Boundary Box Wireframe
    this.buildDebugWorldBounds();
  }

  // ─── Authentic Mansion Exterior (Front Porch, Slate Roof, Chimneys) ─────────

  // ─── Authentic Victorian Mansion Architecture (Massing, Porch, Gables, Roof) ───

  private buildMansionExterior() {
    const ext = this.exteriorMansionMeshes;

    // 1. Front Entry Porch & 3 Tiered Stone Steps (x: [-5, 5], z: [-9.5, -6])
    const porchDeck = new THREE.Mesh(
      new THREE.BoxGeometry(10.0, 0.4, 3.4),
      this.materials.stoneFloor
    );
    porchDeck.position.set(0, 0.2, -7.5);
    ext.add(porchDeck);

    // 3 Tiered Front Steps
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.14, 0.6), this.materials.stoneFloor);
    step1.position.set(0, 0.07, -9.5);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.14, 0.6), this.materials.stoneFloor);
    step2.position.set(0, 0.21, -8.9);
    const step3 = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.14, 0.6), this.materials.stoneFloor);
    step3.position.set(0, 0.35, -8.3);
    ext.add(step1, step2, step3);

    // 4 Fluted Classical Stone Columns
    const createFlutedColumn = (px: number) => {
      const colGroup = new THREE.Group();
      colGroup.position.set(px, 0.4, -8.5);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.4, 0.65), this.materials.stonePillar);
      plinth.position.y = 0.2;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.2, 16), this.materials.stonePillar);
      shaft.position.y = 2.0;
      const capital = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.3, 0.65), this.materials.stonePillar);
      capital.position.y = 3.75;

      colGroup.add(plinth, shaft, capital);
      ext.add(colGroup);
    };
    createFlutedColumn(-3.6);
    createFlutedColumn(-1.3);
    createFlutedColumn(1.3);
    createFlutedColumn(3.6);

    // Classical Pedimented Portico Roof (with Wood Cornices & Architrave)
    const architrave = new THREE.Mesh(
      new THREE.BoxGeometry(10.4, 0.4, 3.6),
      this.materials.woodTrim
    );
    architrave.position.set(0, 4.3, -7.5);

    const pedimentFront = new THREE.Mesh(
      new THREE.ConeGeometry(5.4, 1.4, 4),
      this.materials.woodTrim
    );
    pedimentFront.rotation.y = Math.PI / 4;
    pedimentFront.position.set(0, 5.2, -8.6);

    ext.add(architrave, pedimentFront);

    // Hanging Warm Victorian Porch Lantern
    const lanternPendant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8),
      this.materials.brassHardware
    );
    lanternPendant.position.set(0, 4.0, -7.5);

    const lanternCage = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.5, 0.4),
      this.materials.brassHardware
    );
    lanternCage.position.set(0, 3.6, -7.5);

    const porchLight = new THREE.PointLight(0xfef08a, 2.4, 14);
    porchLight.position.set(0, 3.6, -7.5);

    ext.add(lanternPendant, lanternCage, porchLight);

    // Double Carved Mahogany Entrance Door with Brass Hardware & Sidelights
    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.6, 0.08), this.materials.frontDoorWood);
    leftDoor.position.set(-0.6, 1.7, -6.02);
    const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.6, 0.08), this.materials.frontDoorWood);
    rightDoor.position.set(0.6, 1.7, -6.02);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 0.12), this.materials.woodTrim);
    doorFrame.position.set(0, 1.7, -6.05);

    const knockerL = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 12), this.materials.brassHardware);
    knockerL.position.set(-0.35, 1.9, -5.96);
    const knockerR = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 12), this.materials.brassHardware);
    knockerR.position.set(0.35, 1.9, -5.96);

    const transomWindow = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.06), this.materials.glassWindow);
    transomWindow.position.set(0, 3.2, -6.02);

    ext.add(doorFrame, leftDoor, rightDoor, knockerL, knockerR, transomWindow);

    // 2. Corner Stone Quoins on Exterior Mansion Corners
    const createCornerQuoins = (cx: number, cz: number, height: number = 7.2) => {
      const numQuoins = Math.floor(height / 0.6);
      for (let i = 0; i < numQuoins; i++) {
        const qW = (i % 2 === 0) ? 0.7 : 0.45;
        const quoin = new THREE.Mesh(new THREE.BoxGeometry(qW, 0.28, qW), this.materials.stoneQuoin);
        quoin.position.set(cx, 0.3 + i * 0.55, cz);
        ext.add(quoin);
      }
    };
    createCornerQuoins(-22, -6, 7.2);
    createCornerQuoins(22, -6, 7.2);
    createCornerQuoins(-22, 18, 7.2);
    createCornerQuoins(22, 18, 7.2);
    createCornerQuoins(-8, -6, 7.6);
    createCornerQuoins(8, -6, 7.6);

    // 3. Victorian Facade Windows with Molded Trim & Interior Depth
    const createVictorianWindow = (wx: number, wy: number, wz: number, w: number, h: number) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.12), this.materials.windowFrame);
      frame.position.set(wx, wy, wz);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), this.materials.glassWindow);
      glass.position.set(wx, wy, wz);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.12, 0.22), this.materials.stoneQuoin);
      sill.position.set(wx, wy - h / 2 - 0.06, wz - 0.05);

      // Subtle Velvet Drapes visible behind glass
      const drapeL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.25, h * 0.9, 0.04), this.materials.curtainFabric);
      drapeL.position.set(wx - w * 0.38, wy, wz + 0.08);
      const drapeR = new THREE.Mesh(new THREE.BoxGeometry(w * 0.25, h * 0.9, 0.04), this.materials.curtainFabric);
      drapeR.position.set(wx + w * 0.38, wy, wz + 0.08);

      ext.add(frame, glass, sill, drapeL, drapeR);
    };

    // Ground Floor Front Windows
    createVictorianWindow(-15, 2.0, -6.1, 4.2, 2.2); // Living Room
    createVictorianWindow(15, 2.0, -6.1, 4.2, 2.2);  // Dining Hall

    // Upper Floor Front Windows
    createVictorianWindow(0, 5.2, -6.1, 3.8, 2.6);   // Foyer Upper Balcony Arched Window
    createVictorianWindow(-15, 5.4, -6.1, 3.6, 2.2); // Master Bedroom Window
    createVictorianWindow(15, 5.4, -6.1, 3.6, 2.2);  // Guest Bedroom Window

    // Side Windows (West & East Facades)
    createVictorianWindow(-22.1, 2.0, 0, 3.0, 2.2);  // Living Room West Window
    createVictorianWindow(22.1, 2.0, 0, 3.0, 2.2);   // Dining Hall East Window

    // 4. Complete Intersecting Pitched Slate Roof Structure
    // Central Grand Foyer Roof
    const centerRoof = new THREE.Mesh(
      new THREE.ConeGeometry(12, 5.2, 4),
      this.materials.slateRoof
    );
    centerRoof.rotation.y = Math.PI / 4;
    centerRoof.position.set(0, 10.2, 0);
    ext.add(centerRoof);

    // Left Wing Pitched Roof
    const leftRoof = new THREE.Mesh(
      new THREE.ConeGeometry(16.5, 4.6, 4),
      this.materials.slateRoof
    );
    leftRoof.rotation.y = Math.PI / 4;
    leftRoof.position.set(-15, 9.8, 6);
    ext.add(leftRoof);

    // Right Wing Pitched Roof
    const rightRoof = new THREE.Mesh(
      new THREE.ConeGeometry(16.5, 4.6, 4),
      this.materials.slateRoof
    );
    rightRoof.rotation.y = Math.PI / 4;
    rightRoof.position.set(15, 9.8, 6);
    ext.add(rightRoof);

    // 5. Twin Weathered Red Brick Chimneys with Stone Caps & Flue Pots
    const createChimneyStack = (cx: number, cz: number) => {
      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 7.0, 1.6),
        this.materials.chimneyBrick
      );
      chimney.position.set(cx, 10.6, cz);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.4, 1.9),
        this.materials.stonePillar
      );
      cap.position.set(cx, 14.2, cz);

      // Dual Terracotta Flue Pots
      const pot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.6, 8), this.materials.stoneQuoin);
      pot1.position.set(cx - 0.35, 14.6, cz);
      const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.6, 8), this.materials.stoneQuoin);
      pot2.position.set(cx + 0.35, 14.6, cz);

      ext.add(chimney, cap, pot1, pot2);
    };
    createChimneyStack(-16, 4);
    createChimneyStack(16, 4);
  }

  // ─── Natural Perimeter Enclosures (Iron Fences, Stone Pillars, Pine Trees) ──

  private buildPerimeterEnclosures() {
    const fenceH = 3.2;
    const pillarInterval = 6.0;

    const createFenceSection = (
      startX: number,
      startZ: number,
      endX: number,
      endZ: number
    ) => {
      const dist = Math.hypot(endX - startX, endZ - startZ);
      const angle = Math.atan2(endX - startX, endZ - startZ);
      const numPillars = Math.floor(dist / pillarInterval);

      for (let i = 0; i <= numPillars; i++) {
        const t = i / (numPillars || 1);
        const px = startX + (endX - startX) * t;
        const pz = startZ + (endZ - startZ) * t;

        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, fenceH + 0.4, 0.65),
          this.materials.stonePillar
        );
        pillar.position.set(px, (fenceH + 0.4) / 2, pz);
        this.perimeterFences.add(pillar);

        if (i % 2 === 0) {
          const treeTrunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.5, 6.0, 8),
            this.materials.exteriorGranite
          );
          const treeFoliage = new THREE.Mesh(
            new THREE.ConeGeometry(2.2, 5.5, 8),
            this.materials.unifiedTerrain
          );
          const treeOffsetZ = Math.cos(angle + Math.PI / 2) * 2.5;
          const treeOffsetX = Math.sin(angle + Math.PI / 2) * 2.5;

          treeTrunk.position.set(px + treeOffsetX, 3.0, pz + treeOffsetZ);
          treeFoliage.position.set(px + treeOffsetX, 6.5, pz + treeOffsetZ);
          this.perimeterFences.add(treeTrunk, treeFoliage);
        }
      }

      const railing = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, fenceH, dist),
        this.materials.perimeterIron
      );
      railing.position.set((startX + endX) / 2, fenceH / 2, (startZ + endZ) / 2);
      railing.rotation.y = angle;
      this.perimeterFences.add(railing);
    };

    createFenceSection(WORLD_BOUNDS.minX, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxX, WORLD_BOUNDS.minZ);
    createFenceSection(WORLD_BOUNDS.minX, WORLD_BOUNDS.maxZ, WORLD_BOUNDS.maxX, WORLD_BOUNDS.maxZ);
    createFenceSection(WORLD_BOUNDS.minX, WORLD_BOUNDS.minZ, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxZ);
    createFenceSection(WORLD_BOUNDS.maxX, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxX, WORLD_BOUNDS.maxZ);
  }

  // ─── Build Physical Estate Walls & Open Archways ───────────────────────────

  private buildPhysicalEstateWalls() {
    const wallThick = 0.3;

    // 1. Continuous Raised Stone Foundation Base (y = 0 to 0.4m)
    const foundation = new THREE.Mesh(
      new THREE.BoxGeometry(45.0, 0.4, 25.0),
      this.materials.stoneQuoin
    );
    foundation.position.set(0, 0.2, 6.0);
    this.wallMeshes.add(foundation);

    // 2. Continuous 2-Story Exterior Building Shell (Ground y = 0.4-3.6, Upper y = 3.6-7.2)
    // ── North Facade (Z = -6.0) ──
    // Ground Floor: Left of Entrance (x: [-22, -1.3]) with Living bay window
    this.createWallSegment(-11.65, 0.4, -6.0, 20.7, 3.2, wallThick, this.materials.mansionStoneExterior);
    // Ground Floor: Right of Entrance (x: [1.3, 22]) with Dining bay window
    this.createWallSegment(11.65, 0.4, -6.0, 20.7, 3.2, wallThick, this.materials.mansionStoneExterior);
    // Ground Floor: Main Door Header (x: [-1.3, 1.3], y: [3.2, 3.6])
    this.createWallSegment(0, 3.2, -6.0, 2.6, 0.4, wallThick, this.materials.mansionStoneExterior);

    // Upper Floor North Wall (y = 3.6 to 7.2, Foyer Center to 7.6)
    this.createWallSegment(-15, 3.6, -6.0, 14, 3.6, wallThick, this.materials.mansionStoneExterior); // Left Wing Upper
    this.createWallSegment(15, 3.6, -6.0, 14, 3.6, wallThick, this.materials.mansionStoneExterior);  // Right Wing Upper
    this.createWallSegment(0, 3.6, -6.0, 16, 4.0, wallThick, this.materials.mansionStoneExterior);   // Central Tower Upper

    // ── South Rear Facade (Z = 18.0) ──
    // Ground Floor: Left of Kitchen rear door (x: [-22, 13.8])
    this.createWallSegment(-4.1, 0.4, 18.0, 35.8, 3.2, wallThick, this.materials.mansionStoneExterior);
    // Ground Floor: Right of Kitchen rear door (x: [16.2, 22])
    this.createWallSegment(19.1, 0.4, 18.0, 5.8, 3.2, wallThick, this.materials.mansionStoneExterior);
    // Kitchen Rear Door Header (x: [13.8, 16.2], y: [2.8, 3.6])
    this.createWallSegment(15.0, 2.8, 18.0, 2.4, 0.8, wallThick, this.materials.mansionStoneExterior);

    // Upper Floor South Rear Wall (y = 3.6 to 7.2)
    this.createWallSegment(0, 3.6, 18.0, 44, 3.6, wallThick, this.materials.mansionStoneExterior);

    // ── West Exterior Facade (X = -22.0) ──
    // Ground Floor West Wall (z: [-6, 18])
    this.createWallSegment(-22.0, 0.4, 6.0, wallThick, 3.2, 24, this.materials.mansionStoneExterior);
    // Upper Floor West Wall (z: [-6, 18], y = 3.6 to 7.2)
    this.createWallSegment(-22.0, 3.6, 6.0, wallThick, 3.6, 24, this.materials.mansionStoneExterior);

    // ── East Exterior Facade (X = 22.0) ──
    // Ground Floor East Wall (z: [-6, 18])
    this.createWallSegment(22.0, 0.4, 6.0, wallThick, 3.2, 24, this.materials.mansionStoneExterior);
    // Upper Floor East Wall (z: [-6, 18], y = 3.6 to 7.2)
    this.createWallSegment(22.0, 3.6, 6.0, wallThick, 3.6, 24, this.materials.mansionStoneExterior);

    // 3. Complete Interior Partition Walls with Molded Archways
    const intH = 3.2;

    // Ground Floor: Foyer ↔ Living Partition (X = -8, z: [-6, 6], Archway at Z = 0)
    this.createWallSegment(-8, 0.4, -3.7, wallThick, intH, 4.6, this.materials.wallpaperWall);
    this.createWallSegment(-8, 0.4, 3.7, wallThick, intH, 4.6, this.materials.wallpaperWall);
    this.createArchwayMolding(-8, 0.4, 0, 2.8, 3.2, 'NORTH_SOUTH');

    // Ground Floor: Foyer/Stair ↔ Study Partition (X = -8, z: [6, 18], Archway at Z = 10)
    this.createWallSegment(-8, 0.4, 7.45, wallThick, intH, 2.9, this.materials.wallpaperWall);
    this.createWallSegment(-8, 0.4, 14.55, wallThick, intH, 6.9, this.materials.wallpaperWall);
    this.createArchwayMolding(-8, 0.4, 10, 2.2, 3.0, 'NORTH_SOUTH');

    // Ground Floor: Foyer ↔ Dining Partition (X = 8, z: [-6, 6], Archway at Z = 0)
    this.createWallSegment(8, 0.4, -3.7, wallThick, intH, 4.6, this.materials.wallpaperWall);
    this.createWallSegment(8, 0.4, 3.7, wallThick, intH, 4.6, this.materials.wallpaperWall);
    this.createArchwayMolding(8, 0.4, 0, 2.8, 3.2, 'NORTH_SOUTH');

    // Ground Floor: Foyer/Stair ↔ Kitchen Partition (X = 8, z: [6, 18])
    this.createWallSegment(8, 0.4, 12.0, wallThick, intH, 12.0, this.materials.wallpaperWall);

    // Ground Floor: Dining ↔ Kitchen Partition (Z = 6, from X = 8 to 22, Archway at X = 15)
    this.createWallSegment(11.2, 0.4, 6.0, 5.8, intH, wallThick, this.materials.wallpaperWall);
    this.createWallSegment(18.8, 0.4, 6.0, 5.8, intH, wallThick, this.materials.wallpaperWall);
    this.createArchwayMolding(15, 0.4, 6.0, 2.4, 3.0, 'EAST_WEST');

    // Ground Floor: Living ↔ Study Partition (Z = 6, from X = -22 to -8, Archway at X = -15)
    this.createWallSegment(-18.8, 0.4, 6.0, 5.8, intH, wallThick, this.materials.wallpaperWall);
    this.createWallSegment(-11.2, 0.4, 6.0, 5.8, intH, wallThick, this.materials.wallpaperWall);
    this.createArchwayMolding(-15, 0.4, 6.0, 2.4, 3.0, 'EAST_WEST');

    // 4. Upper Floor Partitions (y = 3.6m to 7.2m)
    // Master ↔ Child Bedroom Partition (Z = 6, X: [-22, -8], Archway at X = -15)
    this.createWallSegment(-18.8, 3.6, 6.0, 5.8, 3.6, wallThick, this.materials.wallpaperWall);
    this.createWallSegment(-11.2, 3.6, 6.0, 5.8, 3.6, wallThick, this.materials.wallpaperWall);
    this.createArchwayMolding(-15, 3.6, 6.0, 2.4, 3.0, 'EAST_WEST');

    // Guest ↔ Bathroom Partition (Z = 6, X: [8, 22], Archway at X = 15)
    this.createWallSegment(11.2, 3.6, 6.0, 5.8, 3.6, wallThick, this.materials.wallpaperWall);
    this.createWallSegment(18.8, 3.6, 6.0, 5.8, 3.6, wallThick, this.materials.wallpaperWall);
    this.createArchwayMolding(15, 3.6, 6.0, 2.4, 3.0, 'EAST_WEST');

    // Gallery ↔ Master Bedroom Wall (X = -8, z: [-4, 6], Archway at z = 0)
    this.createWallSegment(-8, 3.6, -2.6, wallThick, 3.6, 2.8, this.materials.wallpaperWall);
    this.createWallSegment(-8, 3.6, 3.6, wallThick, 3.6, 4.8, this.materials.wallpaperWall);
    this.createArchwayMolding(-8, 3.6, 0.0, 2.4, 3.0, 'NORTH_SOUTH');

    // Gallery ↔ Child Bedroom Wall (X = -8, z: [6, 18], Archway at z = 12)
    this.createWallSegment(-8, 3.6, 8.4, wallThick, 3.6, 4.8, this.materials.wallpaperWall);
    this.createWallSegment(-8, 3.6, 15.6, wallThick, 3.6, 4.8, this.materials.wallpaperWall);
    this.createArchwayMolding(-8, 3.6, 12.0, 2.4, 3.0, 'NORTH_SOUTH');

    // Gallery ↔ Guest Bedroom Wall (X = 8, z: [-4, 6], Archway at z = 0)
    this.createWallSegment(8, 3.6, -2.6, wallThick, 3.6, 2.8, this.materials.wallpaperWall);
    this.createWallSegment(8, 3.6, 3.6, wallThick, 3.6, 4.8, this.materials.wallpaperWall);
    this.createArchwayMolding(8, 3.6, 0.0, 2.4, 3.0, 'NORTH_SOUTH');

    // Gallery ↔ Upper Bathroom Wall (X = 8, z: [6, 18], Archway at z = 12)
    this.createWallSegment(8, 3.6, 8.4, wallThick, 3.6, 4.8, this.materials.wallpaperWall);
    this.createWallSegment(8, 3.6, 15.6, wallThick, 3.6, 4.8, this.materials.wallpaperWall);
    this.createArchwayMolding(8, 3.6, 12.0, 2.4, 3.0, 'NORTH_SOUTH');

    // 5. Subterranean Cellar & Generator Room Stone Walls (y = -3.5m to -0.5m)
    const cellarH = 3.0;
    // North cellar wall (z = 8, x: [-10, 20])
    this.createWallSegment(5.0, -3.5, 8.0, 30.0, cellarH, wallThick, this.materials.stonePillar);
    // South cellar wall (z = 20, x: [-10, 20])
    this.createWallSegment(5.0, -3.5, 20.0, 30.0, cellarH, wallThick, this.materials.stonePillar);
    // West cellar wall (x = -10, z: [8, 20])
    this.createWallSegment(-10.0, -3.5, 14.0, wallThick, cellarH, 12.0, this.materials.stonePillar);
    // East cellar wall (x = 20, z: [8, 20])
    this.createWallSegment(20.0, -3.5, 14.0, wallThick, cellarH, 12.0, this.materials.stonePillar);
    // Dividing Cellar Wall (x = 6, z: [8, 20] with archway at z = 14)
    this.createWallSegment(6.0, -3.5, 10.5, wallThick, cellarH, 5.0, this.materials.stonePillar);
    this.createWallSegment(6.0, -3.5, 17.5, wallThick, cellarH, 5.0, this.materials.stonePillar);
    this.createArchwayMolding(6.0, -3.5, 14.0, 2.0, 2.6, 'NORTH_SOUTH');
  }

  private createWallSegment(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material
  ) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy + h / 2, cz);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    this.wallMeshes.add(mesh);

    // Add wooden baseboards along wall bottoms
    const baseboardH = 0.16;
    const baseboard = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.04, baseboardH, d + 0.04),
      this.materials.woodTrim
    );
    baseboard.position.set(cx, cy + baseboardH / 2, cz);
    baseboard.matrixAutoUpdate = false;
    baseboard.updateMatrix();
    this.wallMeshes.add(baseboard);
  }

  private createArchwayMolding(
    cx: number,
    cy: number,
    cz: number,
    width: number,
    height: number,
    orientation: 'NORTH_SOUTH' | 'EAST_WEST'
  ) {
    const frameGeo = orientation === 'NORTH_SOUTH'
      ? new THREE.BoxGeometry(0.3, height, width)
      : new THREE.BoxGeometry(width, height, 0.3);
    const frame = new THREE.Mesh(frameGeo, this.materials.woodTrim);
    frame.position.set(cx, cy + height / 2, cz);
    this.wallMeshes.add(frame);
  }

  // ─── Walkable Grand Staircase & Upper Gallery Balcony ───────────────────────

  private buildWalkableGrandStaircase() {
    const stairGroup = new THREE.Group();

    const stepCount = 12;
    const startZ = 2.5;
    const endZ = 6.0;
    const totalDepth = endZ - startZ;
    const stepDepth = totalDepth / stepCount; // ~0.292m
    const stepHeight = 3.6 / stepCount; // 0.30m
    const stepWidth = 3.6;

    // 1. Individual Wooden Stair Steps with Tread Nosing
    for (let i = 0; i < stepCount; i++) {
      const stepY = (i + 0.5) * stepHeight;
      const stepZ = startZ + (i + 0.5) * stepDepth;

      const stepGeo = new THREE.BoxGeometry(stepWidth, stepHeight, stepDepth + 0.04);
      const stepMesh = new THREE.Mesh(stepGeo, this.materials.balustradeWood);
      stepMesh.position.set(0, stepY, stepZ);
      stepMesh.receiveShadow = true;
      stepMesh.castShadow = true;
      stairGroup.add(stepMesh);
    }

    // 2. Side Stringers & Angled Handrails (Left x = -1.8, Right x = 1.8)
    const railLength = Math.hypot(totalDepth, 3.6);
    const railAngle = Math.atan2(3.6, totalDepth);

    // Left Handrail
    const leftRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.14, railLength),
      this.materials.balustradeWood
    );
    leftRail.position.set(-1.8, 1.8 + 0.9, (startZ + endZ) / 2);
    leftRail.rotation.x = railAngle;
    stairGroup.add(leftRail);

    // Right Handrail
    const rightRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.14, railLength),
      this.materials.balustradeWood
    );
    rightRail.position.set(1.8, 1.8 + 0.9, (startZ + endZ) / 2);
    rightRail.rotation.x = railAngle;
    stairGroup.add(rightRail);

    // 3. Ornate Newell Posts (2 Bottom, 2 Top)
    const newellGeo = new THREE.BoxGeometry(0.22, 1.1, 0.22);
    const postBL = new THREE.Mesh(newellGeo, this.materials.balustradeWood);
    postBL.position.set(-1.8, 0.55, startZ);
    const postBR = new THREE.Mesh(newellGeo, this.materials.balustradeWood);
    postBR.position.set(1.8, 0.55, startZ);

    const postTL = new THREE.Mesh(newellGeo, this.materials.balustradeWood);
    postTL.position.set(-1.8, 3.6 + 0.55, endZ);
    const postTR = new THREE.Mesh(newellGeo, this.materials.balustradeWood);
    postTR.position.set(1.8, 3.6 + 0.55, endZ);
    stairGroup.add(postBL, postBR, postTL, postTR);

    // 4. Upper Balcony Railings overlooking Foyer (Left Wing & Right Wing, Center OPEN)
    // West Balustrade: from x = -8.0 to x = -1.8 (width = 6.2m)
    const balustradeWest = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 1.0, 0.15),
      this.materials.balustradeWood
    );
    balustradeWest.position.set(-4.9, 4.1, 1.2);
    stairGroup.add(balustradeWest);

    // East Balustrade: from x = 1.8 to x = 8.0 (width = 6.2m)
    const balustradeEast = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 1.0, 0.15),
      this.materials.balustradeWood
    );
    balustradeEast.position.set(4.9, 4.1, 1.2);
    stairGroup.add(balustradeEast);

    this.scene.add(stairGroup);
  }

  // ─── 3D Landmark Props & Complete Interior Set Dressing ───────────────────

  private buildLandmarkProps() {
    // 1. Build Landmarks defined in ESTATE_LANDMARKS
    for (const [id, lm] of Object.entries(ESTATE_LANDMARKS)) {
      const g = new THREE.Group();
      g.position.set(lm.pos.x, lm.pos.y, lm.pos.z);
      g.rotation.y = lm.rotY;

      switch (lm.type) {
        case 'CAR': {
          // Vintage Coupe: Streamlined Chassis, Cabin, Curved Fenders, Chrome Grille & Hood Ornament
          const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 4.2), this.materials.vintageCarBody);
          body.position.y = 0.65;
          g.add(body);

          const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 2.2), this.materials.vintageCarBody);
          cabin.position.set(0, 1.35, -0.2);
          g.add(cabin);

          // Chrome Radiator Grille & Hood Ornament
          const grille = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.15), this.materials.brassHardware);
          grille.position.set(0, 0.68, -2.15);
          const ornament = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.18, 6), this.materials.gildedGold);
          ornament.position.set(0, 1.15, -2.05);
          g.add(grille, ornament);

          // 4 Spoke Tires with Chrome Hubcaps
          const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.22, 16);
          tireGeo.rotateZ(Math.PI / 2);
          const flTire = new THREE.Mesh(tireGeo, this.materials.castIron);
          flTire.position.set(-1.15, 0.38, -1.4);
          const frTire = new THREE.Mesh(tireGeo, this.materials.castIron);
          frTire.position.set(1.15, 0.38, -1.4);
          const blTire = new THREE.Mesh(tireGeo, this.materials.castIron);
          blTire.position.set(-1.15, 0.38, 1.4);
          const brTire = new THREE.Mesh(tireGeo, this.materials.castIron);
          brTire.position.set(1.15, 0.38, 1.4);

          // Chrome hubcaps
          const capGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12);
          capGeo.rotateZ(Math.PI / 2);
          const capFL = new THREE.Mesh(capGeo, this.materials.brassHardware);
          capFL.position.set(-1.15, 0.38, -1.4);
          const capFR = new THREE.Mesh(capGeo, this.materials.brassHardware);
          capFR.position.set(1.15, 0.38, -1.4);
          const capBL = new THREE.Mesh(capGeo, this.materials.brassHardware);
          capBL.position.set(-1.15, 0.38, 1.4);
          const capBR = new THREE.Mesh(capGeo, this.materials.brassHardware);
          capBR.position.set(1.15, 0.38, 1.4);
          g.add(flTire, frTire, blTire, brTire, capFL, capFR, capBL, capBR);

          // Headlights with Brass Bezels
          const hlMat = new THREE.MeshBasicMaterial({ color: 0xffeeaa });
          const hlL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), hlMat);
          hlL.position.set(-0.75, 0.7, -2.15);
          const hlR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), hlMat);
          hlR.position.set(0.75, 0.7, -2.15);
          g.add(hlL, hlR);
          break;
        }

        case 'CLOCK': {
          // Grandfather Clock: Swan-Neck Pediment, Finial, Glazed Door, Weights, Pendulum & Ornate Dial
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.5, 0.52), this.materials.clockWood);
          base.position.y = 0.25;
          const waist = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.4, 0.44), this.materials.clockWood);
          waist.position.y = 1.2;
          const hood = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.65, 0.52), this.materials.clockWood);
          hood.position.y = 2.15;

          // Swan-Neck Pediment Crown & Gilded Brass Finial
          const pediment = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.54), this.materials.clockWood);
          pediment.position.y = 2.52;
          const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.18, 8), this.materials.gildedGold);
          finial.position.set(0, 2.67, 0.1);
          g.add(base, waist, hood, pediment, finial);

          // Glazed Glass Waist Door
          const glassDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 1.25), this.materials.vintageGlass);
          glassDoor.position.set(0, 1.2, 0.23);
          g.add(glassDoor);

          // Dual Brass Driving Weights
          const weightL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), this.materials.clockBrass);
          weightL.position.set(-0.12, 1.45, 0.08);
          const weightR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), this.materials.clockBrass);
          weightR.position.set(0.12, 1.35, 0.08);
          g.add(weightL, weightR);

          // Swinging Brass Pendulum
          const pendulumRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 8), this.materials.clockBrass);
          pendulumRod.position.set(0, 1.15, 0.12);
          const pendulumBob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), this.materials.clockBrass);
          pendulumBob.rotation.x = Math.PI / 2;
          pendulumBob.position.set(0, 0.82, 0.12);
          g.add(pendulumRod, pendulumBob);

          // Clock Face, Bezel & Hands
          const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 18), this.materials.clockBrass);
          dial.rotation.x = Math.PI / 2;
          dial.position.set(0, 2.15, 0.27);
          const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.21, 18), this.materials.agedPaper);
          dialFace.position.set(0, 2.15, 0.30);

          // Hour & Minute Hands
          const handH = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.11, 0.01), this.materials.ebonyKeys);
          handH.position.set(0.03, 2.18, 0.31);
          handH.rotation.z = -0.6;
          const handM = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.16, 0.01), this.materials.ebonyKeys);
          handM.position.set(-0.02, 2.22, 0.31);
          handM.rotation.z = 0.4;
          g.add(dial, dialFace, handH, handM);
          break;
        }

        case 'PIANO': {
          // Victorian Grand Piano: Curved Rim, Propped Lid, Cast Iron Harp, Music Desk, Keys, Pedals
          const pianoBody = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.48, 2.2), this.materials.pianoWood);
          pianoBody.position.y = 0.85;
          g.add(pianoBody);

          // Open Propped Lid with Beveled Lip
          const lid = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.04, 2.15), this.materials.pianoWood);
          lid.rotation.x = -0.35;
          lid.position.set(0, 1.25, 0.15);
          const propStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), this.materials.agedOak);
          propStick.position.set(0.65, 1.15, -0.4);
          g.add(lid, propStick);

          // Cast Iron String Soundboard Harp inside Piano Body
          const harp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 1.6), this.materials.castIron);
          harp.position.set(0, 0.95, -0.2);
          const stringBridge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.03), this.materials.gildedGold);
          stringBridge.position.set(0, 0.98, -0.4);
          g.add(harp, stringBridge);

          // Music Stand / Desk with Sheet Music
          const musicDesk = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.25, 0.03), this.materials.pianoWood);
          musicDesk.rotation.x = -0.25;
          musicDesk.position.set(0, 1.18, 0.85);
          const sheetMusic = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.22), this.materials.agedPaper);
          sheetMusic.rotation.x = -0.25;
          sheetMusic.position.set(0, 1.19, 0.87);
          g.add(musicDesk, sheetMusic);

          // 3 Massive Turned Legs with Brass Spade Casters
          const legGeo = new THREE.CylinderGeometry(0.07, 0.045, 0.65, 10);
          const legFL = new THREE.Mesh(legGeo, this.materials.pianoWood);
          legFL.position.set(-0.65, 0.325, 0.85);
          const legFR = new THREE.Mesh(legGeo, this.materials.pianoWood);
          legFR.position.set(0.65, 0.325, 0.85);
          const legRear = new THREE.Mesh(legGeo, this.materials.pianoWood);
          legRear.position.set(0, 0.325, -0.9);
          g.add(legFL, legFR, legRear);

          // Keyboard Bed with Individual Ivory & Ebony Keys
          const keyBed = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.35), this.materials.pianoWood);
          keyBed.position.set(0, 0.80, 1.15);
          g.add(keyBed);

          // White Ivory Keys
          const whiteKeyGeo = new THREE.BoxGeometry(0.05, 0.03, 0.28);
          for (let k = 0; k < 18; k++) {
            const wk = new THREE.Mesh(whiteKeyGeo, this.materials.ivoryKeys);
            wk.position.set(-0.55 + k * 0.065, 0.85, 1.15);
            g.add(wk);
          }

          // Raised Black Ebony Keys
          const blackKeyGeo = new THREE.BoxGeometry(0.032, 0.04, 0.18);
          const blackIndices = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12, 14, 15];
          for (const idx of blackIndices) {
            const bk = new THREE.Mesh(blackKeyGeo, this.materials.ebonyKeys);
            bk.position.set(-0.52 + idx * 0.065, 0.88, 1.08);
            g.add(bk);
          }

          // Pedal Lyre & 3 Brass Pedals
          const pedalLyre = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.35, 0.08), this.materials.pianoWood);
          pedalLyre.position.set(0, 0.22, 0.2);
          for (let p = -1; p <= 1; p++) {
            const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.14), this.materials.tarnishedBrass);
            pedal.position.set(p * 0.07, 0.06, 0.25);
            g.add(pedal);
          }
          g.add(pedalLyre);
          break;
        }

        case 'TOYS': {
          // Handcrafted Victorian Rocking Horse: Carved Mane, Leather Bridle, Saddle with Stirrups, Steam-Bent Runners
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 1.1), this.materials.rockingHorseWood);
          body.position.y = 0.72;
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.45, 0.38), this.materials.rockingHorseWood);
          head.position.set(0, 1.12, -0.42);

          // Glass Eyes & Carved Mane
          const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
          const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
          eyeL.position.set(-0.145, 1.18, -0.45);
          const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
          eyeR.position.set(0.145, 1.18, -0.45);
          g.add(eyeL, eyeR);

          // Leather Bridle & Brass Bit
          const bridle = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.04, 0.35), this.materials.leatherSaddle);
          bridle.position.set(0, 1.10, -0.42);
          g.add(bridle);

          // Padded Velvet Saddle with Brass Stirrups
          const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.10, 0.38), this.materials.crimsonVelvet);
          saddle.position.set(0, 0.99, 0.05);
          const stirrupL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), this.materials.tarnishedBrass);
          stirrupL.position.set(-0.28, 0.82, 0.05);
          const stirrupR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), this.materials.tarnishedBrass);
          stirrupR.position.set(0.28, 0.82, 0.05);
          g.add(saddle, stirrupL, stirrupR);

          // 4 Turned Legs
          const legGeo = new THREE.CylinderGeometry(0.04, 0.03, 0.55, 8);
          const fl = new THREE.Mesh(legGeo, this.materials.rockingHorseWood);
          fl.position.set(-0.22, 0.38, -0.38);
          const fr = new THREE.Mesh(legGeo, this.materials.rockingHorseWood);
          fr.position.set(0.22, 0.38, -0.38);
          const bl = new THREE.Mesh(legGeo, this.materials.rockingHorseWood);
          bl.position.set(-0.22, 0.38, 0.38);
          const br = new THREE.Mesh(legGeo, this.materials.rockingHorseWood);
          br.position.set(0.22, 0.38, 0.38);
          g.add(fl, fr, bl, br);

          // 2 Curved Rockers with End Scroll Finials
          const runnerGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.6, 10);
          const runnerL = new THREE.Mesh(runnerGeo, this.materials.rockingHorseWood);
          runnerL.rotation.x = Math.PI / 2;
          runnerL.position.set(-0.28, 0.12, 0);
          const runnerR = new THREE.Mesh(runnerGeo, this.materials.rockingHorseWood);
          runnerR.rotation.x = Math.PI / 2;
          runnerR.position.set(0.28, 0.12, 0);
          g.add(body, head, runnerL, runnerR);
          break;
        }

        case 'TUB': {
          // Victorian Clawfoot Bathtub: Rolled-Rim Porcelain Body, 4 Eagle Claw Feet, Telephone Faucet & Drain
          const tub = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 2.2), this.materials.porcelainTub);
          tub.position.y = 0.52;

          // Rolled Porcelain Rim
          const rimN = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.08), this.materials.porcelainTub);
          rimN.position.set(0, 0.86, -1.1);
          const rimS = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.08), this.materials.porcelainTub);
          rimS.position.set(0, 0.86, 1.1);
          const rimW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.28), this.materials.porcelainTub);
          rimW.position.set(-0.62, 0.86, 0);
          const rimE = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.28), this.materials.porcelainTub);
          rimE.position.set(0.62, 0.86, 0);
          g.add(rimN, rimS, rimW, rimE);

          // 4 Cast Brass Eagle-Claw Feet Gripping Spheres
          const clawGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.20, 8);
          const clawFL = new THREE.Mesh(clawGeo, this.materials.tarnishedBrass);
          clawFL.position.set(-0.48, 0.10, 0.85);
          const clawFR = new THREE.Mesh(clawGeo, this.materials.tarnishedBrass);
          clawFR.position.set(0.48, 0.10, 0.85);
          const clawBL = new THREE.Mesh(clawGeo, this.materials.tarnishedBrass);
          clawBL.position.set(-0.48, 0.10, -0.85);
          const clawBR = new THREE.Mesh(clawGeo, this.materials.tarnishedBrass);
          clawBR.position.set(0.48, 0.10, -0.85);

          // Telephone Faucet Mixer with Porcelain Levers
          const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.35, 8), this.materials.tarnishedBrass);
          faucetStem.position.set(0, 0.98, -1.05);
          const faucetSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), this.materials.tarnishedBrass);
          faucetSpout.rotation.x = Math.PI / 3;
          faucetSpout.position.set(0, 1.10, -0.98);
          const leverH = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), this.materials.porcelainTub);
          leverH.rotation.z = Math.PI / 2;
          leverH.position.set(-0.08, 1.12, -1.05);
          const leverC = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), this.materials.porcelainTub);
          leverC.rotation.z = Math.PI / 2;
          leverC.position.set(0.08, 1.12, -1.05);
          g.add(tub, clawFL, clawFR, clawBL, clawBR, faucetStem, faucetSpout, leverH, leverC);
          break;
        }

        case 'GENERATOR': {
          // Industrial Diesel Generator: Engine Block with Cooling Fins, Copper Conduits, Dial Gauge
          const gen = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), this.materials.generatorMetal);
          gen.position.y = 0.6;

          // Cooling Fins
          for (let f = 0; f < 5; f++) {
            const fin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.03, 1.25), this.materials.castIron);
            fin.position.set(0, 0.3 + f * 0.16, 0);
            g.add(fin);
          }

          const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 8), this.materials.castIron);
          exhaust.position.set(0.6, 1.4, -0.3);
          const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12), this.materials.tarnishedBrass);
          gauge.rotation.x = Math.PI / 2;
          gauge.position.set(-0.3, 0.9, 0.62);
          const panel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.05), this.materials.generatorEmissive);
          panel.position.set(0.3, 0.8, 0.61);
          g.add(gen, exhaust, gauge, panel);
          break;
        }

        case 'MIRROR': {
          const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 0.6), this.materials.agedOak);
          table.position.y = 0.38;
          g.add(table);

          // Gilded Baroque Mirror Frame & Glass
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.32, 0.06), this.materials.gildedGold);
          frame.position.set(0, 1.4, 0.28);
          const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), this.materials.vintageGlass);
          mirrorGlass.position.set(0, 1.4, 0.315);

          // Small Apothecary Perfume Bottles on Dressing Table
          const bot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 8), this.materials.vintageGlass);
          bot1.position.set(-0.45, 0.83, 0.15);
          const bot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.18, 8), this.materials.wineBottleGlass);
          bot2.position.set(-0.35, 0.85, 0.18);
          g.add(frame, mirrorGlass, bot1, bot2);
          break;
        }

        case 'TREE': {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, 5.0, 10), this.materials.exteriorGranite);
          trunk.position.y = 2.5;
          g.add(trunk);
          break;
        }

        default:
          break;
      }

      this.scene.add(g);
      this.landmarkMeshes.set(id, g);
    }

    // 2. Comprehensive Interior Set Dressing (Furniture, Props & Storytelling)
    this.buildInteriorSetDressing();
  }

  private buildInteriorSetDressing() {
    const dGroup = new THREE.Group();

    // ── Grand Foyer (Entrance Rug, Console Table with Marble Bust, Chandelier) ──
    const foyerRug = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 3.2), this.materials.curtainFabric);
    foyerRug.rotation.x = -Math.PI / 2;
    foyerRug.position.set(0, 0.02, -1.8);
    dGroup.add(foyerRug);

    // Foyer Console Table against west wall
    dGroup.add(this.createConsoleTable(-6.5, 0, -2.0, true));

    // ── Living Room (Chesterfield Sofa, 2 Armchairs, Coffee Table, Bookshelf) ──
    dGroup.add(this.createChesterfieldSofa(-15, 0, 1.8, 0));
    dGroup.add(this.createArmchair(-18, 0, 0.0, Math.PI * 0.25));
    dGroup.add(this.createArmchair(-12, 0, 0.0, -Math.PI * 0.25));
    dGroup.add(this.createCoffeeTable(-15, 0, 0.2));
    dGroup.add(this.createDetailedBookshelf(-21.5, 0, 0.0, 0.6, 2.8, 3.2, Math.PI / 2));

    // ── Dining Hall (Long Dining Table, 8 Multi-Part Chairs, Sideboard) ──
    dGroup.add(this.createBanquetTable(15, 0, 0));
    dGroup.add(this.createSideboard(21.2, 0, 0, -Math.PI / 2));

    // 8 Detailed Dining Chairs
    for (let i = 0; i < 4; i++) {
      const zOffset = -2.0 + i * 1.3;
      dGroup.add(this.createDiningChair(13.6, 0, zOffset, Math.PI / 2));
      // Make chair #3 slightly pushed back / askew for environmental storytelling
      const xR = (i === 2) ? 16.8 : 16.4;
      const rotR = (i === 2) ? -Math.PI / 2 + 0.3 : -Math.PI / 2;
      dGroup.add(this.createDiningChair(xR, 0, zOffset, rotR));
    }

    // ── Kitchen (Prep Island, Detailed Stove, Pantry Shelving) ──
    dGroup.add(this.createKitchenIsland(15, 0, 11));
    dGroup.add(this.createKitchenStove(10, 0, 17.2));
    dGroup.add(this.createDetailedBookshelf(21.5, 0, 11, 0.5, 2.4, 3.2, -Math.PI / 2));

    // ── Study / Library (Executive Mahogany Desk, Desk Chair, Bookshelves) ──
    dGroup.add(this.createExecutiveDesk(-15, 0, 11, 0));
    dGroup.add(this.createArmchair(-15, 0, 12.4, Math.PI));
    dGroup.add(this.createDetailedBookshelf(-21.5, 0, 11, 0.6, 3.0, 5.2, Math.PI / 2));

    // ── Upper Gallery (West, East & North Rugs — STAIR VOID 100% OPEN) ──
    // West Gallery Runner Rug
    const westRug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 9.0), this.materials.curtainFabric);
    westRug.rotation.x = -Math.PI / 2;
    westRug.position.set(-4.9, 3.62, 2.0);
    dGroup.add(westRug);

    // East Gallery Runner Rug
    const eastRug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 9.0), this.materials.curtainFabric);
    eastRug.rotation.x = -Math.PI / 2;
    eastRug.position.set(4.9, 3.62, 2.0);
    dGroup.add(eastRug);

    // North Gallery Walkway Rug
    const northRug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.0), this.materials.curtainFabric);
    northRug.rotation.x = -Math.PI / 2;
    northRug.position.set(0.0, 3.62, -1.4);
    dGroup.add(northRug);

    dGroup.add(this.createConsoleTable(-4.9, 3.6, 6.5, true));
    dGroup.add(this.createArmchair(-4.9, 3.6, -2.5, Math.PI / 2));
    dGroup.add(this.createArmchair(4.9, 3.6, -2.5, -Math.PI / 2));

    // Vanich Family Portrait Gallery along Upper Gallery Walls
    dGroup.add(this.createPortraitFrame(-7.8, 3.6 + 1.8, -2.5, 1.2, 1.6, Math.PI / 2));
    dGroup.add(this.createPortraitFrame(-7.8, 3.6 + 1.8, 3.8, 1.4, 1.8, Math.PI / 2));
    dGroup.add(this.createPortraitFrame(7.8, 3.6 + 1.8, -2.5, 1.2, 1.6, -Math.PI / 2));
    dGroup.add(this.createPortraitFrame(7.8, 3.6 + 1.8, 3.8, 1.4, 1.8, -Math.PI / 2, true)); // Missing picture frame!

    // ── Master Bedroom (Four-Poster Canopy Bed, Wardrobe, Nightstands) ──
    dGroup.add(this.createFourPosterBed(-15, 3.6, -1.5, 0));
    dGroup.add(this.createWardrobe(-21.2, 3.6, 3.0));
    dGroup.add(this.createNightstand(-17.2, 3.6, -1.5));
    dGroup.add(this.createNightstand(-12.8, 3.6, -1.5));

    // ── Guest Bedroom (Wrought-Iron Bed, Leather Trunk) ──
    dGroup.add(this.createGuestBed(15, 3.6, -1.5));
    dGroup.add(this.createLeatherTrunk(15, 3.6, 1.2));
    dGroup.add(this.createNightstand(17.2, 3.6, -1.5));

    // ── Child Bedroom (Child Bed, Toybox) ──
    dGroup.add(this.createChildBed(-15, 3.6, 9));
    dGroup.add(this.createToybox(-18, 3.6, 15));

    // ── Wine Cellar (Lattice Wine Racks, Oak Barrels) ──
    dGroup.add(this.createWineRacksAndBarrels(15, -3.5, 16));

    // ── Garage (Carpenter Workbench, Tire Stacks, Metal Shelving) ──
    dGroup.add(this.createCarpenterWorkbench(-25, 0, 14));

    this.scene.add(dGroup);
  }

  // ─── Procedural Multi-Part Furniture Constructors ───────────────────────────

  private createChesterfieldSofa(x: number, y: number, z: number, rotY: number = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // 1. Molded Base Plinth Reveal
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.14, 1.02), this.materials.agedOak);
    base.position.y = 0.07;
    g.add(base);

    // 2. 4 Turned Victorian Bun Feet with Brass Collars
    const footGeo = new THREE.CylinderGeometry(0.065, 0.045, 0.12, 10);
    const fl = new THREE.Mesh(footGeo, this.materials.agedOak);
    fl.position.set(-1.05, 0.06, 0.4);
    const fr = new THREE.Mesh(footGeo, this.materials.agedOak);
    fr.position.set(1.05, 0.06, 0.4);
    const bl = new THREE.Mesh(footGeo, this.materials.agedOak);
    bl.position.set(-1.05, 0.06, -0.4);
    const br = new THREE.Mesh(footGeo, this.materials.agedOak);
    br.position.set(1.05, 0.06, -0.4);
    g.add(fl, fr, bl, br);

    // 3. 3 Plush Crowned Seat Cushions with Seam Piping & Slight Asymmetric Compression
    for (let i = 0; i < 3; i++) {
      const cY = (i === 1) ? 0.23 : 0.245; // Center cushion slightly depressed from use
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.17, 0.74), this.materials.leatherChesterfield);
      cushion.position.set(-0.72 + i * 0.72, cY, 0.06);
      // Piping welt edge
      const piping = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.02, 0.76), this.materials.cushionPiping);
      piping.position.set(-0.72 + i * 0.72, cY + 0.08, 0.06);
      g.add(cushion, piping);
    }

    // 4. Deep-Tufted Backrest with Diamond Grid of 12 Button Studs
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.60, 0.30), this.materials.leatherChesterfield);
    back.position.set(0, 0.55, -0.36);
    g.add(back);

    // 12 Diamond Tuft Buttons
    const btnGeo = new THREE.SphereGeometry(0.022, 6, 6);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        const btn = new THREE.Mesh(btnGeo, this.materials.tuftButton);
        const xOffset = -0.9 + col * 0.36 + (row % 2 === 1 ? 0.18 : 0);
        if (xOffset > -1.05 && xOffset < 1.05) {
          btn.position.set(xOffset, 0.42 + row * 0.22, -0.20);
          g.add(btn);
        }
      }
    }

    // 5. Rolled Armrests with Front Brass Nailhead Studs
    const armGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.96, 12);
    const armL = new THREE.Mesh(armGeo, this.materials.leatherChesterfield);
    armL.rotation.x = Math.PI / 2;
    armL.position.set(-1.14, 0.48, 0.02);
    const armR = new THREE.Mesh(armGeo, this.materials.leatherChesterfield);
    armR.rotation.x = Math.PI / 2;
    armR.position.set(1.14, 0.48, 0.02);

    // Brass Nailhead Trim along front faces of arms
    const tackGeo = new THREE.SphereGeometry(0.015, 6, 6);
    for (let t = 0; t < 5; t++) {
      const tackL = new THREE.Mesh(tackGeo, this.materials.tarnishedBrass);
      tackL.position.set(-1.14 + Math.sin(t * 0.6) * 0.12, 0.38 + t * 0.07, 0.51);
      const tackR = new THREE.Mesh(tackGeo, this.materials.tarnishedBrass);
      tackR.position.set(1.14 - Math.sin(t * 0.6) * 0.12, 0.38 + t * 0.07, 0.51);
      g.add(tackL, tackR);
    }
    g.add(armL, armR);

    return g;
  }

  private createArmchair(x: number, y: number, z: number, rotY: number = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // 1. Molded Mahogany Base & 4 Fluted Legs with Brass Casters
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 0.92), this.materials.agedOak);
    base.position.y = 0.06;
    g.add(base);

    const legGeo = new THREE.CylinderGeometry(0.05, 0.035, 0.14, 8);
    const fl = new THREE.Mesh(legGeo, this.materials.agedOak);
    fl.position.set(-0.4, 0.07, 0.35);
    const fr = new THREE.Mesh(legGeo, this.materials.agedOak);
    fr.position.set(0.4, 0.07, 0.35);
    const bl = new THREE.Mesh(legGeo, this.materials.agedOak);
    bl.position.set(-0.4, 0.07, -0.35);
    const br = new THREE.Mesh(legGeo, this.materials.agedOak);
    br.position.set(0.4, 0.07, -0.35);

    // Brass casters on legs
    const casterGeo = new THREE.SphereGeometry(0.02, 6, 6);
    const cFL = new THREE.Mesh(casterGeo, this.materials.tarnishedBrass);
    cFL.position.set(-0.4, 0.02, 0.35);
    const cFR = new THREE.Mesh(casterGeo, this.materials.tarnishedBrass);
    cFR.position.set(0.4, 0.02, 0.35);
    g.add(fl, fr, bl, br, cFL, cFR);

    // 2. Thick Padded Saddle Leather Seat Cushion with Welt Piping
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.18, 0.70), this.materials.leatherSaddle);
    cushion.position.set(0, 0.24, 0.05);
    const piping = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.02, 0.72), this.materials.cushionPiping);
    piping.position.set(0, 0.32, 0.05);
    g.add(cushion, piping);

    // 3. High-Wing Tufted Backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.68, 0.24), this.materials.leatherSaddle);
    back.position.set(0, 0.58, -0.34);
    g.add(back);

    // 6 Button Tufts on Backrest
    const btnGeo = new THREE.SphereGeometry(0.02, 6, 6);
    for (let r = 0; r < 2; r++) {
      for (let c = -1; c <= 1; c++) {
        const btn = new THREE.Mesh(btnGeo, this.materials.tuftButton);
        btn.position.set(c * 0.24, 0.48 + r * 0.20, -0.21);
        g.add(btn);
      }
    }

    // 4. Curved Padded Armrests with Carved Scroll Knuckles
    const armGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.86, 10);
    const armL = new THREE.Mesh(armGeo, this.materials.leatherSaddle);
    armL.rotation.x = Math.PI / 2;
    armL.position.set(-0.48, 0.46, 0.02);
    const armR = new THREE.Mesh(armGeo, this.materials.leatherSaddle);
    armR.rotation.x = Math.PI / 2;
    armR.position.set(0.48, 0.46, 0.02);
    g.add(armL, armR);

    return g;
  }

  private createCoffeeTable(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Beveled Mahogany Tabletop
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.8), this.materials.agedOak);
    top.position.y = 0.44;
    // Lower Storage Shelf
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.65), this.materials.agedOak);
    shelf.position.y = 0.18;
    g.add(top, shelf);

    // 4 Turned Baluster Legs
    const legGeo = new THREE.CylinderGeometry(0.045, 0.03, 0.42, 8);
    const fl = new THREE.Mesh(legGeo, this.materials.agedOak);
    fl.position.set(-0.7, 0.21, 0.32);
    const fr = new THREE.Mesh(legGeo, this.materials.agedOak);
    fr.position.set(0.7, 0.21, 0.32);
    const bl = new THREE.Mesh(legGeo, this.materials.agedOak);
    bl.position.set(-0.7, 0.21, -0.32);
    const br = new THREE.Mesh(legGeo, this.materials.agedOak);
    br.position.set(0.7, 0.21, -0.32);
    g.add(fl, fr, bl, br);

    // Crystal Decanter & Silver Tray
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.32), this.materials.tarnishedBrass);
    tray.position.set(-0.25, 0.48, 0);
    const decanter = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.22, 8), this.materials.vintageGlass);
    decanter.position.set(-0.25, 0.60, 0);
    g.add(tray, decanter);

    // Antique Newspaper Prop on Table
    const news = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.25), this.materials.agedPaper);
    news.rotation.x = -Math.PI / 2;
    news.rotation.z = 0.2;
    news.position.set(0.28, 0.472, 0.08);
    g.add(news);

    return g;
  }

  private createBanquetTable(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // 2.5-inch thick beveled dark oak top (6.5m long)
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.10, 6.5), this.materials.agedOak);
    top.position.y = 0.78;
    // Molded perimeter apron
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 6.4), this.materials.woodTrim);
    apron.position.y = 0.67;
    g.add(top, apron);

    // Damask Tablecloth Runner
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6.4), this.materials.ivoryKeys);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.832, 0);
    g.add(runner);

    // 4 Massive Turned Baluster Legs
    const legGeo = new THREE.CylinderGeometry(0.10, 0.06, 0.74, 10);
    const fl = new THREE.Mesh(legGeo, this.materials.agedOak);
    fl.position.set(-0.95, 0.37, 2.9);
    const fr = new THREE.Mesh(legGeo, this.materials.agedOak);
    fr.position.set(0.95, 0.37, 2.9);
    const bl = new THREE.Mesh(legGeo, this.materials.agedOak);
    bl.position.set(-0.95, 0.37, -2.9);
    const br = new THREE.Mesh(legGeo, this.materials.agedOak);
    br.position.set(0.95, 0.37, -2.9);
    g.add(fl, fr, bl, br);

    // Center Stretcher Joinery
    const stretcher = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 5.8), this.materials.agedOak);
    stretcher.position.set(0, 0.2, 0);
    g.add(stretcher);

    // Ornate 5-Arm Silver Candelabra with Wax Candles in Table Center
    const candelabraStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 0.50, 8), this.materials.tarnishedBrass);
    candelabraStem.position.set(0, 1.08, 0);
    const candleCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.25, 6), this.materials.ivoryKeys);
    candleCenter.position.set(0, 1.45, 0);
    g.add(candelabraStem, candleCenter);

    // Porcelain Dining Plates & Wine Glasses
    for (let p = 0; p < 4; p++) {
      const zP = -2.0 + p * 1.3;
      // Left place setting
      const plateL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12), this.materials.porcelainTub);
      plateL.position.set(-0.7, 0.84, zP);
      const glassL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.14, 8), this.materials.vintageGlass);
      glassL.position.set(-0.85, 0.90, zP - 0.15);
      // Right place setting
      const plateR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12), this.materials.porcelainTub);
      plateR.position.set(0.7, 0.84, zP);
      const glassR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.14, 8), this.materials.vintageGlass);
      glassR.position.set(0.85, 0.90, zP - 0.15);
      g.add(plateL, glassL, plateR, glassR);
    }

    return g;
  }

  private createDiningChair(x: number, y: number, z: number, rotY: number = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // Padded Velvet Seat Cushion with Piped Seam
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.48), this.materials.crimsonVelvet);
    seat.position.y = 0.45;
    g.add(seat);

    // 4 Turned Mahogany Legs
    const legGeo = new THREE.CylinderGeometry(0.035, 0.025, 0.44, 8);
    const fl = new THREE.Mesh(legGeo, this.materials.agedOak);
    fl.position.set(-0.2, 0.22, 0.2);
    const fr = new THREE.Mesh(legGeo, this.materials.agedOak);
    fr.position.set(0.2, 0.22, 0.2);
    const bl = new THREE.Mesh(legGeo, this.materials.agedOak);
    bl.position.set(-0.2, 0.22, -0.2);
    const br = new THREE.Mesh(legGeo, this.materials.agedOak);
    br.position.set(0.2, 0.22, -0.2);
    g.add(fl, fr, bl, br);

    // Balloon Backrest with Carved Pierced Splats
    const backPostL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.04), this.materials.agedOak);
    backPostL.position.set(-0.2, 0.72, -0.22);
    const backPostR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.04), this.materials.agedOak);
    backPostR.position.set(0.2, 0.72, -0.22);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.04), this.materials.agedOak);
    topRail.position.set(0, 0.95, -0.22);
    const midSlat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.02), this.materials.agedOak);
    midSlat.position.set(0, 0.70, -0.22);
    g.add(backPostL, backPostR, topRail, midSlat);

    return g;
  }

  private createSideboard(x: number, y: number, z: number, rotY: number = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // Beveled Mahogany Top
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 3.3), this.materials.agedOak);
    top.position.y = 1.05;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.95, 3.2), this.materials.agedOak);
    body.position.y = 0.55;
    g.add(top, body);

    // 3 Recessed Cabinet Doors & Drop-Bail Brass Handles
    for (let i = 0; i < 3; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.65, 0.85), this.materials.woodTrim);
      panel.position.set(-0.31, 0.50, -0.9 + i * 0.9);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), this.materials.tarnishedBrass);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(-0.33, 0.68, -0.9 + i * 0.9);
      g.add(panel, handle);
    }

    return g;
  }

  private createConsoleTable(x: number, y: number, z: number, withBust: boolean = false): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Beveled Marble/Mahogany Tabletop
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.55), this.materials.agedOak);
    top.position.y = 0.82;
    g.add(top);

    // 4 Fluted Legs with Brass Ferrules
    const legGeo = new THREE.CylinderGeometry(0.04, 0.025, 0.78, 8);
    const fl = new THREE.Mesh(legGeo, this.materials.agedOak);
    fl.position.set(-0.9, 0.39, 0.22);
    const fr = new THREE.Mesh(legGeo, this.materials.agedOak);
    fr.position.set(0.9, 0.39, 0.22);
    const bl = new THREE.Mesh(legGeo, this.materials.agedOak);
    bl.position.set(-0.9, 0.39, -0.22);
    const br = new THREE.Mesh(legGeo, this.materials.agedOak);
    br.position.set(0.9, 0.39, -0.22);
    g.add(fl, fr, bl, br);

    if (withBust) {
      // Classical Carved Weathered Marble Bust
      const bustPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.12, 8), this.materials.weatheredStone);
      bustPedestal.position.set(0, 0.92, 0);
      const bustBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.42, 8), this.materials.weatheredStone);
      bustBody.position.set(0, 1.15, 0);
      const bustHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), this.materials.weatheredStone);
      bustHead.position.set(0, 1.42, 0);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.32, 8), this.materials.tarnishedBrass);
      candle.position.set(0.7, 1.02, 0);
      g.add(bustPedestal, bustBody, bustHead, candle);
    }

    return g;
  }

  private createExecutiveDesk(x: number, y: number, z: number, rotY: number = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // Beveled Mahogany Desktop
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.2), this.materials.agedOak);
    top.position.y = 0.82;
    // Inset Gold-Tooled Saddle Leather Writing Blotter
    const blotter = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), this.materials.leatherSaddle);
    blotter.rotation.x = -Math.PI / 2;
    blotter.position.set(0, 0.862, 0.05);
    g.add(top, blotter);

    // Left & Right Pedestals with 6 Recessed Drawers
    const pedL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.74, 1.1), this.materials.agedOak);
    pedL.position.set(-0.85, 0.41, 0);
    const pedR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.74, 1.1), this.materials.agedOak);
    pedR.position.set(0.85, 0.41, 0);
    const modesty = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.04), this.materials.agedOak);
    modesty.position.set(0, 0.48, -0.45);
    g.add(pedL, pedR, modesty);

    // Antique Brass Bail Pull Handles
    for (let i = 0; i < 3; i++) {
      const hL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), this.materials.tarnishedBrass);
      hL.rotation.z = Math.PI / 2;
      hL.position.set(-0.85, 0.2 + i * 0.22, 0.56);
      const hR = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), this.materials.tarnishedBrass);
      hR.rotation.z = Math.PI / 2;
      hR.position.set(0.85, 0.2 + i * 0.22, 0.56);
      g.add(hL, hR);
    }

    // Emerald Green Translucent Banker's Lamp with Brass Stem
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.08, 0.35, 8), this.materials.tarnishedBrass);
    lampStem.position.set(-0.8, 1.04, 0.2);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.22, 8), this.materials.bankerGreenGlass);
    lampShade.rotation.z = Math.PI / 2;
    lampShade.position.set(-0.8, 1.22, 0.2);
    g.add(lampStem, lampShade);

    // Thick Bound Leather Ledger with Layered Pages
    const ledgerCover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.32), this.materials.leatherSaddle);
    ledgerCover.rotation.y = 0.15;
    ledgerCover.position.set(0.2, 0.88, 0.1);
    const ledgerPages = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.28), this.materials.agedPaper);
    ledgerPages.rotation.y = 0.15;
    ledgerPages.position.set(0.2, 0.89, 0.1);
    // Brass Inkwell & Quill Pen
    const inkwell = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.06, 8), this.materials.tarnishedBrass);
    inkwell.position.set(0.55, 0.89, 0.25);
    const quill = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.01, 0.25, 4), this.materials.ivoryKeys);
    quill.rotation.z = -0.4;
    quill.position.set(0.58, 0.98, 0.25);
    g.add(ledgerCover, ledgerPages, inkwell, quill);

    return g;
  }

  private createDetailedBookshelf(x: number, y: number, z: number, w: number, h: number, d: number, rotY: number = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // Bookshelf Outer Solid Oak Casing
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.materials.agedOak);
    frame.position.y = h / 2;
    g.add(frame);

    // Layered Crown Cornice Molding
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), this.materials.woodTrim);
    crown.position.y = h + 0.08;
    g.add(crown);

    // 4 Shelves with Multicolored Individual Book Spines & Tilted Volumes
    const spineMaterials = [
      this.materials.bookSpineBurgundy,
      this.materials.bookSpineNavy,
      this.materials.bookSpineEmerald,
      this.materials.bookSpineGold,
      this.materials.bookSpine,
    ];

    const shelfCount = 4;
    for (let s = 0; s < shelfCount; s++) {
      const shelfY = (s + 0.35) * (h / shelfCount);
      // Generate 6 individual book volumes per shelf
      for (let b = 0; b < 6; b++) {
        const mat = spineMaterials[(s * 6 + b) % spineMaterials.length];
        const bW = 0.04 + (b % 3) * 0.015;
        const bH = (h / shelfCount) * (0.65 + (b % 4) * 0.06);
        const bD = d * 0.78;
        const book = new THREE.Mesh(new THREE.BoxGeometry(bW, bH, bD), mat);
        // Tilt book #4 slightly
        if (b === 4) {
          book.rotation.z = 0.18;
          book.position.set(0.04, shelfY + bH * 0.45, -d * 0.35 + b * (d * 0.14));
        } else {
          book.position.set(0.04, shelfY + bH * 0.50, -d * 0.35 + b * (d * 0.14));
        }
        g.add(book);
      }
    }

    return g;
  }

  private createFourPosterBed(x: number, y: number, z: number, rotY: number = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // Carved Bed Frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 2.4), this.materials.agedOak);
    frame.position.y = 0.25;
    g.add(frame);

    // 2-Tier Mattress (Box spring + Damask Mattress)
    const boxSpring = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.18, 2.25), this.materials.woodTrim);
    boxSpring.position.y = 0.34;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 2.2), this.materials.ivoryKeys);
    mattress.position.y = 0.55;
    // Folded Crimson Satin Blanket with Turnover
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.10, 1.4), this.materials.crimsonVelvet);
    blanket.position.set(0, 0.68, 0.35);
    g.add(boxSpring, mattress, blanket);

    // 4 Soft Plump Pillows
    const pillowGeo = new THREE.BoxGeometry(0.65, 0.14, 0.42);
    const p1 = new THREE.Mesh(pillowGeo, this.materials.ivoryKeys);
    p1.position.set(-0.55, 0.72, -0.75);
    p1.rotation.x = -0.2;
    const p2 = new THREE.Mesh(pillowGeo, this.materials.ivoryKeys);
    p2.position.set(0.55, 0.72, -0.75);
    p2.rotation.x = -0.2;
    g.add(p1, p2);

    // 4 Tall Turned Fluted Posts (2.8m height) with Acorn Finials
    const postGeo = new THREE.CylinderGeometry(0.065, 0.065, 2.8, 10);
    const fl = new THREE.Mesh(postGeo, this.materials.agedOak);
    fl.position.set(-1.15, 1.4, 1.15);
    const fr = new THREE.Mesh(postGeo, this.materials.agedOak);
    fr.position.set(1.15, 1.4, 1.15);
    const bl = new THREE.Mesh(postGeo, this.materials.agedOak);
    bl.position.set(-1.15, 1.4, -1.15);
    const br = new THREE.Mesh(postGeo, this.materials.agedOak);
    br.position.set(1.15, 1.4, -1.15);
    g.add(fl, fr, bl, br);

    // Overhead Canopy Frame with Cornice & Gathered Valance
    const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.12, 2.48), this.materials.agedOak);
    canopyTop.position.y = 2.8;
    const valance = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.22, 2.45), this.materials.crimsonVelvet);
    valance.position.y = 2.68;
    g.add(canopyTop, valance);

    // Arched Button-Tufted Velvet Headboard
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.10), this.materials.crimsonVelvet);
    headboard.position.set(0, 0.95, -1.1);
    g.add(headboard);

    return g;
  }

  private createWardrobe(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.65), this.materials.agedOak);
    body.position.y = 1.2;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.14, 0.72), this.materials.woodTrim);
    crown.position.y = 2.44;
    g.add(body, crown);

    // Twin Carved Panel Doors & Brass Keyholes
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.80, 2.1, 0.04), this.materials.woodTrim);
    doorL.position.set(-0.43, 1.18, 0.33);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.80, 2.1, 0.04), this.materials.woodTrim);
    doorR.position.set(0.43, 1.18, 0.33);

    // Antique Brass Handles
    const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), this.materials.tarnishedBrass);
    h1.position.set(-0.10, 1.2, 0.37);
    const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), this.materials.tarnishedBrass);
    h2.position.set(0.10, 1.2, 0.37);
    g.add(doorL, doorR, h1, h2);

    return g;
  }

  private createNightstand(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.65, 0.6), this.materials.agedOak);
    body.position.y = 0.325;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.66), this.materials.woodTrim);
    top.position.y = 0.67;

    // Brass Kerosene Lamp with Glass Chimney
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 0.18, 8), this.materials.tarnishedBrass);
    lampBase.position.set(0, 0.78, 0);
    const lampChimney = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.24, 8), this.materials.vintageGlass);
    lampChimney.position.set(0, 0.96, 0);
    g.add(body, top, lampBase, lampChimney);

    return g;
  }

  private createGuestBed(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Wrought-Iron Bed Frame with Spherical Brass Finials
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 2.2), this.materials.perimeterIron);
    frame.position.y = 0.2;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.08), this.materials.perimeterIron);
    headboard.position.set(0, 0.75, -1.05);

    const finialGeo = new THREE.SphereGeometry(0.04, 8, 8);
    const fL = new THREE.Mesh(finialGeo, this.materials.tarnishedBrass);
    fL.position.set(-0.8, 1.22, -1.05);
    const fR = new THREE.Mesh(finialGeo, this.materials.tarnishedBrass);
    fR.position.set(0.8, 1.22, -1.05);

    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 2.1), this.materials.ivoryKeys);
    mattress.position.y = 0.44;
    g.add(frame, headboard, fL, fR, mattress);

    return g;
  }

  private createLeatherTrunk(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Saddle Leather Steamer Trunk with Brass Corner Brackets & Straps
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 0.6), this.materials.leatherSaddle);
    trunk.position.y = 0.275;
    const straps = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.57, 0.12), this.materials.tarnishedBrass);
    straps.position.y = 0.275;
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.04), this.materials.tarnishedBrass);
    lock.position.set(0, 0.35, 0.32);
    g.add(trunk, straps, lock);

    return g;
  }

  private createChildBed(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 1.8), this.materials.rockingHorseWood);
    frame.position.y = 0.2;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 1.7), this.materials.ivoryKeys);
    mattress.position.y = 0.42;
    g.add(frame, mattress);

    return g;
  }

  private createToybox(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.7), this.materials.rockingHorseWood);
    box.position.y = 0.275;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.75), this.materials.rockingHorseWood);
    lid.rotation.x = -0.35; // Ajar lid
    lid.position.set(0, 0.65, -0.1);
    g.add(box, lid);

    return g;
  }

  private createKitchenIsland(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 2.6), this.materials.agedOak);
    base.position.y = 0.425;
    // Marble Preparation Top
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 2.8), this.materials.porcelainTub);
    top.position.y = 0.88;
    g.add(base, top);

    return g;
  }

  private createKitchenStove(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Victorian Cast Iron Stove with Brass Warming Shelf
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.95, 1.0), this.materials.castIron);
    body.position.y = 0.475;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), this.materials.tarnishedBrass);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 0.75, 0.52);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.04, 0.35), this.materials.tarnishedBrass);
    shelf.position.set(0, 1.15, -0.3);
    g.add(body, handle, shelf);

    return g;
  }

  private createWineRacksAndBarrels(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // 2 Diamond Lattice Wine Racks with Dusty Bottles
    const rack1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, 4.0), this.materials.agedOak);
    rack1.position.set(0, 1.2, 2.0);
    const rack2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, 3.5), this.materials.agedOak);
    rack2.position.set(3.5, 1.2, -4.0);
    g.add(rack1, rack2);

    // Green glass bottle props in rack
    for (let i = 0; i < 6; i++) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8), this.materials.wineBottleGlass);
      bottle.rotation.x = Math.PI / 2;
      bottle.position.set(0.05, 0.5 + (i % 3) * 0.6, 0.5 + i * 0.5);
      g.add(bottle);
    }

    // 3 Oak Barrels with Iron Hoops & Wood Bung
    for (let b = 0; b < 3; b++) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.9, 12), this.materials.balustradeWood);
      barrel.position.set(-6.0 + b * 1.0, 0.45, 0);
      const hoop1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 12), this.materials.castIron);
      hoop1.position.set(-6.0 + b * 1.0, 0.25, 0);
      const hoop2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 12), this.materials.castIron);
      hoop2.position.set(-6.0 + b * 1.0, 0.65, 0);
      g.add(barrel, hoop1, hoop2);
    }

    return g;
  }

  private createCarpenterWorkbench(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Heavy Butcher Block Top
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.9), this.materials.agedOak);
    top.position.y = 0.88;
    // 4 Steel Legs
    const legGeo = new THREE.BoxGeometry(0.08, 0.82, 0.08);
    const fl = new THREE.Mesh(legGeo, this.materials.castIron);
    fl.position.set(-1.1, 0.41, 0.38);
    const fr = new THREE.Mesh(legGeo, this.materials.castIron);
    fr.position.set(1.1, 0.41, 0.38);
    const bl = new THREE.Mesh(legGeo, this.materials.castIron);
    bl.position.set(-1.1, 0.41, -0.38);
    const br = new THREE.Mesh(legGeo, this.materials.castIron);
    br.position.set(1.1, 0.41, -0.38);
    g.add(top, fl, fr, bl, br);

    // Bench Vise
    const vise = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, 0.25), this.materials.castIron);
    vise.position.set(-1.05, 1.02, 0.4);
    g.add(vise);

    // Stack of 3 Spare Tires
    for (let t = 0; t < 3; t++) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 12), this.materials.castIron);
      tire.position.set(-2.0, 0.1 + t * 0.21, -6.0);
      g.add(tire);
    }

    return g;
  }

  private createPortraitFrame(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotY: number = 0,
    isMissing: boolean = false
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // Gilded Frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), this.materials.goldFrame);
    g.add(frame);

    // Portrait canvas (or empty wall stain if missing)
    const canvasMat = isMissing ? this.materials.interiorPlaster : this.materials.portraitCanvas;
    const canvas = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.15, h - 0.15), canvasMat);
    canvas.position.z = 0.032;
    g.add(canvas);

    return g;
  }

  // ─── Debug World Boundary Box Wireframe ────────────────────────────────────

  private buildDebugWorldBounds() {
    const w = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const d = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
    const cx = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) / 2;
    const cz = (WORLD_BOUNDS.minZ + WORLD_BOUNDS.maxZ) / 2;

    const boxGeo = new THREE.BoxGeometry(w, 8.0, d);
    const boxMesh = new THREE.Mesh(boxGeo, this.materials.debugWireframe);
    boxMesh.position.set(cx, 4.0, cz);
    this.debugBoundsGroup.add(boxMesh);
  }

  public setShowWorldBounds(show: boolean) {
    this.debugBoundsGroup.visible = show;
  }

  // ─── 5 Distinct 3D Ghost Posture Rigs ──────────────────────────────────────

  private buildGhostMultiPostureRigs() {
    // 1. Standing Slender / Stalker Rig (1.85m)
    const standingGroup = new THREE.Group();
    const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), this.materials.ghostShroud);
    sHead.position.y = 1.7;

    const sEyesL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), this.materials.ghostEyes);
    sEyesL.position.set(-0.08, 1.72, -0.2);
    const sEyesR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), this.materials.ghostEyes);
    sEyesR.position.set(0.08, 1.72, -0.2);

    const sTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 1.3, 12), this.materials.ghostShroud);
    sTorso.position.y = 0.95;

    const sArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.1, 8), this.materials.ghostShroud);
    sArmL.position.set(-0.35, 1.1, 0);
    sArmL.rotation.z = Math.PI * 0.1;

    const sArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.1, 8), this.materials.ghostShroud);
    sArmR.position.set(0.35, 1.1, 0);
    sArmR.rotation.z = -Math.PI * 0.1;

    standingGroup.add(sHead, sEyesL, sEyesR, sTorso, sArmL, sArmR);
    this.ghostPostureRigs.set('STANDING_SLENDER', standingGroup);
    this.ghostGroup.add(standingGroup);

    // 2. Hunched Sprinter / Runner Rig (1.7m aggressive forward lean)
    const hunchedGroup = new THREE.Group();
    const hHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), this.materials.ghostShroud);
    hHead.position.set(0, 1.45, -0.35);

    const hEyesL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), this.materials.ghostEyes);
    hEyesL.position.set(-0.08, 1.47, -0.55);
    const hEyesR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), this.materials.ghostEyes);
    hEyesR.position.set(0.08, 1.47, -0.55);

    const hTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.2, 12), this.materials.ghostShroud);
    hTorso.position.set(0, 0.9, -0.15);
    hTorso.rotation.x = -Math.PI * 0.22;

    hunchedGroup.add(hHead, hEyesL, hEyesR, hTorso);
    this.ghostPostureRigs.set('HUNCHED_SPRINTER', hunchedGroup);
    this.ghostGroup.add(hunchedGroup);
    hunchedGroup.visible = false;

    // 3. Low Horizontal Crawl Rig (0.45m ground height)
    const crawlGroup = new THREE.Group();
    const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), this.materials.ghostShroud);
    cHead.position.set(0, 0.35, -0.55);

    const cEyesL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), this.materials.ghostEyes);
    cEyesL.position.set(-0.07, 0.38, -0.74);
    const cEyesR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), this.materials.ghostEyes);
    cEyesR.position.set(0.07, 0.38, -0.74);

    const cTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.1, 10), this.materials.ghostShroud);
    cTorso.position.set(0, 0.25, 0);
    cTorso.rotation.x = Math.PI / 2;

    crawlGroup.add(cHead, cEyesL, cEyesR, cTorso);
    this.ghostPostureRigs.set('HORIZONTAL_CRAWL', crawlGroup);
    this.ghostGroup.add(crawlGroup);
    crawlGroup.visible = false;

    // 4. Inverted Ceiling Hang Rig
    const hangingGroup = new THREE.Group();
    const iHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), this.materials.ghostShroud);
    iHead.position.set(0, 2.1, 0);

    const iTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.18, 1.2, 12), this.materials.ghostShroud);
    iTorso.position.set(0, 2.7, 0);

    hangingGroup.add(iHead, iTorso);
    this.ghostPostureRigs.set('INVERTED_CEILING_HANG', hangingGroup);
    this.ghostGroup.add(hangingGroup);
    hangingGroup.visible = false;

    // 5. Tall Watcher Rig (2.6m imposing height)
    const tallGroup = new THREE.Group();
    const tHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), this.materials.ghostShroud);
    tHead.position.set(0, 2.5, 0);

    const tEyesL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), this.materials.ghostEyes);
    tEyesL.position.set(-0.09, 2.52, -0.25);
    const tEyesR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), this.materials.ghostEyes);
    tEyesR.position.set(0.09, 2.52, -0.25);

    const tTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.45, 2.0, 12), this.materials.ghostShroud);
    tTorso.position.set(0, 1.35, 0);

    tallGroup.add(tHead, tEyesL, tEyesR, tTorso);
    this.ghostPostureRigs.set('TALL_WATCHER', tallGroup);
    this.ghostGroup.add(tallGroup);
    tallGroup.visible = false;
  }

  // ─── Set Ghost Posture Rig ─────────────────────────────────────────────────

  public setGhostPosture(posture: GhostPostureType) {
    if (this.currentGhostPosture === posture) return;
    this.currentGhostPosture = posture;

    this.ghostPostureRigs.forEach((rig, key) => {
      rig.visible = key === posture;
    });
  }

  // ─── Update Ghost 3D Position & Sinuous Animation ─────────────────────────

  public updateGhost(
    posX: number,
    posZ: number,
    posY: number = 0,
    isVisible: boolean = true,
    rotY: number = 0
  ) {
    this.ghostGroup.position.set(posX, posY, posZ);
    this.ghostGroup.rotation.y = rotY;
    this.ghostGroup.visible = isVisible;

    const time = Date.now() * 0.003;
    const activeRig = this.ghostPostureRigs.get(this.currentGhostPosture);
    if (activeRig && isVisible) {
      activeRig.position.y = Math.sin(time * 2.5) * 0.04;
      activeRig.rotation.z = Math.sin(time * 1.8) * 0.03;
    }

    // Dynamic Atmospheric Anomaly: Gentle Rocking Horse motion
    const rockingHorse = this.landmarkMeshes.get('LANDMARK_ROCKING_HORSE');
    if (rockingHorse) {
      rockingHorse.rotation.z = Math.sin(time * 1.4) * 0.06;
    }
  }

  // ─── 3D Jumpscare Visual Trigger ──────────────────────────────────────────

  public trigger3DJumpscareVisual(
    ghostPos: { x: number; z: number },
    playerPos: { x: number; z: number },
    intensity: number = 1.0
  ) {
    this.cameraShakeAmount = 0.28 * intensity;
    this.vignetteFlashAlpha = 0.85 * intensity;
    this.targetFOV = this.baseFOV - 14 * intensity;

    setTimeout(() => {
      this.targetFOV = this.baseFOV;
    }, 450);
  }

  public setChaseEmergency(isChase: boolean) {
    this.isChaseEmergency = isChase;
  }

  // ─── Camera & Viewmodel Update Loop ───────────────────────────────────────

  public updateCamera(
    player: HauntingPlayerState,
    moving: boolean,
    screenShakeEnabled: boolean = true
  ) {
    if (moving && !player.isDowned) {
      this.headBobPhase += 0.16;
    } else {
      this.headBobPhase *= 0.88;
    }
    const bobY = Math.sin(this.headBobPhase) * 0.032;
    const bobX = Math.cos(this.headBobPhase * 0.5) * 0.015;

    const shake = screenShakeEnabled ? this.cameraShakeAmount : 0;
    this.cameraShakeAmount *= 0.9;
    const shakeX = (Math.random() - 0.5) * shake;
    const shakeY = (Math.random() - 0.5) * shake;

    const eyeY = player.isDowned ? 0.35 : PLAYER_HEIGHT + (player.posY || 0);

    this.camera.position.set(
      player.posX + bobX + shakeX,
      eyeY + bobY + shakeY,
      player.posZ + shakeX
    );

    this.currentFOV += (this.targetFOV - this.currentFOV) * 0.2;
    this.camera.fov = this.currentFOV;
    this.camera.updateProjectionMatrix();

    const euler = new THREE.Euler(player.rotX, player.rotY, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);

    this.flashlight.position.copy(this.camera.position);
    this.flashlight.position.y -= 0.15;

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.flashlight.target.position.copy(this.camera.position).add(dir.multiplyScalar(8));

    const isLightOn = player.flashlightOn && player.flashlightBattery > 0 && !player.isDowned;
    this.flashlight.visible = isLightOn;
    this.flashlight.intensity = isLightOn ? 4.5 + player.flashlightBattery * 0.015 : 0;
    this.cameraFillLight.visible = isLightOn;
  }

  // ─── Post-Processing Canvas Overlay ───────────────────────────────────────

  private renderOverlay(fearLevel: number) {
    if (!this.overlayCtx || !this.overlayCanvas) return;
    const ctx = this.overlayCtx;
    const w = this.overlayCanvas.width;
    const h = this.overlayCanvas.height;

    ctx.clearRect(0, 0, w, h);

    const fearVignette = Math.max(0, fearLevel / 100) * 0.45;
    if (fearVignette > 0.01) {
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${fearVignette})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    if (this.vignetteFlashAlpha > 0.01) {
      ctx.fillStyle = `rgba(180, 0, 0, ${this.vignetteFlashAlpha})`;
      ctx.fillRect(0, 0, w, h);
      this.vignetteFlashAlpha *= 0.86;
    }

    if (this.isChaseEmergency) {
      const strobe = (Math.sin(Date.now() * 0.012) + 1) * 0.08;
      ctx.fillStyle = `rgba(220, 20, 20, ${strobe})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  public render(fearLevel: number) {
    this.renderer.render(this.scene, this.camera);
    this.renderOverlay(fearLevel);
  }

  public resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.overlayCanvas) {
      this.overlayCanvas.width = width;
      this.overlayCanvas.height = height;
    }
  }

  public dispose() {
    this.renderer.dispose();
    this.scene.clear();
    Object.values(this.materials).forEach((m) => m.dispose());
    this.zoneMeshes.clear();
    this.landmarkMeshes.clear();
    this.ghostPostureRigs.clear();
    this.localLights = [];
    this.renderer.domElement.remove();
    this.overlayCanvas?.remove();
  }
}
