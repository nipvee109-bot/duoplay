/**
 * DUOPLAY 3D MINI ARENA 🥊
 * Three.js Low-Poly Stylized 3D Rendering Engine & Character Animation System
 */

import * as THREE from 'three';
import { Arena3DPlayer, Arena3DMap, Arena3DParticle } from './arena3dTypes';

export interface CharacterMeshNode {
  group: THREE.Group;
  body: THREE.Mesh;
  head: THREE.Mesh;
  leftHand: THREE.Mesh;
  rightHand: THREE.Mesh;
  shadow: THREE.Mesh;
  chargeAura: THREE.Mesh;
  nameSprite: THREE.Sprite;
  currentAnim: string;
  animTime: number;
}

export class Arena3DRenderer {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private arenaGroup: THREE.Group;
  private characterNodes: Map<string, CharacterMeshNode> = new Map();
  private particleGroup: THREE.Group;
  private debugGroup: THREE.Group;
  private activeParticles: Arena3DParticle[] = [];

  constructor(container: HTMLElement) {
    this.container = container;

    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090d16');
    this.scene.fog = new THREE.FogExp2('#090d16', 0.025);

    // 2. Camera setup (Elevated Third Person)
    const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.5, 100);
    this.camera.position.set(0, 14, 16);
    this.camera.lookAt(0, 0, 0);

    // 3. Renderer setup
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // 4. Lighting
    this.setupLighting();

    // 5. Arena, Particle & Debug Groups
    this.arenaGroup = new THREE.Group();
    this.scene.add(this.arenaGroup);

    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    this.debugGroup = new THREE.Group();
    this.scene.add(this.debugGroup);

    // Handle Window & Fullscreen Resize
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    document.addEventListener('fullscreenchange', this.onResize);
    document.addEventListener('webkitfullscreenchange', this.onResize);
  }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight('#94a3b8', 0.8);
    this.scene.add(ambient);

    const dirLight = new THREE.DirectionalLight('#ffffff', 1.4);
    dirLight.position.set(12, 24, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    const d = 16;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);

    // Subtle blue rim light
    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.6);
    rimLight.position.set(-15, 10, -15);
    this.scene.add(rimLight);
  }

  public setArenaMap(map: Arena3DMap): void {
    // Clear old arena geometry
    while (this.arenaGroup.children.length > 0) {
      const obj = this.arenaGroup.children[0];
      this.arenaGroup.remove(obj);
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    }

    // Platform Main Floor
    const floorGeo = new THREE.CylinderGeometry(
      map.radius,
      map.radius + 0.5,
      map.height,
      map.shape === 'octagon' ? 8 : 32
    );
    const floorMat = new THREE.MeshStandardMaterial({
      color: map.floorColor,
      roughness: 0.4,
      metalness: 0.2,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -map.height / 2;
    floorMesh.receiveShadow = true;
    this.arenaGroup.add(floorMesh);

    // Glowing Ring Perimeter Edge
    const edgeGeo = new THREE.TorusGeometry(map.radius, 0.15, 8, map.shape === 'octagon' ? 8 : 48);
    const edgeMat = new THREE.MeshBasicMaterial({
      color: map.ringBorderColor,
    });
    const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
    edgeMesh.rotation.x = Math.PI / 2;
    edgeMesh.position.y = 0.05;
    this.arenaGroup.add(edgeMesh);

    // Obstacles
    if (map.obstacles) {
      map.obstacles.forEach((obs) => {
        if (obs.type === 'cylinder' && obs.radius) {
          const colGeo = new THREE.CylinderGeometry(obs.radius, obs.radius, 3.0, 16);
          const colMat = new THREE.MeshStandardMaterial({
            color: obs.color,
            roughness: 0.5,
            metalness: 0.3,
          });
          const colMesh = new THREE.Mesh(colGeo, colMat);
          colMesh.position.set(obs.position.x, 1.5, obs.position.z);
          colMesh.castShadow = true;
          colMesh.receiveShadow = true;
          this.arenaGroup.add(colMesh);

          // Column neon accent ring
          const ringGeo = new THREE.TorusGeometry(obs.radius + 0.05, 0.08, 8, 24);
          const ringMat = new THREE.MeshBasicMaterial({ color: map.ringBorderColor });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(obs.position.x, 1.5, obs.position.z);
          this.arenaGroup.add(ring);
        }
      });
    }
  }

  public updatePlayers(players: Arena3DPlayer[], localPlayerId: string, dt: number): void {
    const activePlayerIds = new Set(players.map((p) => p.playerId));

    // Remove deleted players
    this.characterNodes.forEach((node, id) => {
      if (!activePlayerIds.has(id)) {
        this.scene.remove(node.group);
        this.characterNodes.delete(id);
      }
    });

    // Update / Create Character Meshes
    players.forEach((p) => {
      let node = this.characterNodes.get(p.playerId);
      if (!node) {
        node = this.createCharacterNode(p);
        this.characterNodes.set(p.playerId, node);
        this.scene.add(node.group);
      }

      // Position & Rotation
      node.group.position.set(p.position.x, p.position.y, p.position.z);
      node.group.rotation.y = p.rotation;

      // Animate character
      this.animateCharacter(node, p, dt);

      // Charge Aura
      if (p.isCharging && p.chargePower > 0.05) {
        node.chargeAura.visible = true;
        const scale = 0.8 + p.chargePower * 1.4;
        node.chargeAura.scale.set(scale, scale, scale);
      } else {
        node.chargeAura.visible = false;
      }
    });

    // Smooth Camera Follow Local Player
    const local = players.find((p) => p.playerId === localPlayerId);
    if (local && local.alive) {
      const targetCamX = local.position.x * 0.4;
      const targetCamZ = local.position.z * 0.4 + 14.5;
      const targetCamY = 12.0;

      this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1.0, 5.0 * dt);
      this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(1.0, 5.0 * dt);
      this.camera.position.y += (targetCamY - this.camera.position.y) * Math.min(1.0, 5.0 * dt);
    }
  }

  public getMeshPosition(playerId: string): { x: number; y: number; z: number } | null {
    const node = this.characterNodes.get(playerId);
    if (!node) return null;
    return { x: node.group.position.x, y: node.group.position.y, z: node.group.position.z };
  }

  public getMeshDiagnostics(playerId: string): {
    localPos: { x: number; y: number; z: number };
    worldPos: { x: number; y: number; z: number };
    screenPos: { x: number; y: number };
    cameraPos: { x: number; y: number; z: number };
    isAttached: boolean;
    isVisible: boolean;
  } | null {
    const node = this.characterNodes.get(playerId);
    if (!node) return null;

    node.group.updateMatrixWorld(true);
    const worldV = new THREE.Vector3();
    node.group.getWorldPosition(worldV);

    const projV = worldV.clone();
    projV.project(this.camera);

    const width = this.container ? this.container.clientWidth : 800;
    const height = this.container ? Math.max(this.container.clientHeight, 1) : 600;

    return {
      localPos: { x: node.group.position.x, y: node.group.position.y, z: node.group.position.z },
      worldPos: { x: worldV.x, y: worldV.y, z: worldV.z },
      screenPos: { x: (projV.x + 1) * 0.5 * width, y: (1 - projV.y) * 0.5 * height },
      cameraPos: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z },
      isAttached: Boolean(node.group.parent === this.scene),
      isVisible: Boolean(node.group.visible),
    };
  }

  public getFistDiagnostics(playerId: string): {
    fistWorldPos: { x: number; y: number; z: number };
    bodyWorldPos: { x: number; y: number; z: number };
    attackOrigin: { x: number; y: number; z: number };
    originDifference: number;
  } | null {
    const node = this.characterNodes.get(playerId);
    if (!node) return null;
    node.group.updateMatrixWorld(true);
    node.rightHand.updateMatrixWorld(true);
    node.body.updateMatrixWorld(true);

    const fistV = new THREE.Vector3();
    node.rightHand.getWorldPosition(fistV);

    const bodyV = new THREE.Vector3();
    node.body.getWorldPosition(bodyV);

    const pushDirX = Math.sin(node.group.rotation.y);
    const pushDirZ = Math.cos(node.group.rotation.y);
    const originX = node.group.position.x + pushDirX * 0.35;
    const originY = node.group.position.y + 0.8;
    const originZ = node.group.position.z + pushDirZ * 0.35;

    return {
      fistWorldPos: { x: fistV.x, y: fistV.y, z: fistV.z },
      bodyWorldPos: { x: bodyV.x, y: bodyV.y, z: bodyV.z },
      attackOrigin: { x: originX, y: originY, z: originZ },
      originDifference: Math.hypot(fistV.x - originX, fistV.z - originZ),
    };
  }

  public updateDebugVisuals(
    showDebug: boolean,
    attacker?: Arena3DPlayer,
    target?: Arena3DPlayer
  ): void {
    while (this.debugGroup.children.length > 0) {
      const child = this.debugGroup.children[0];
      this.debugGroup.remove(child);
    }
    if (!showDebug || !attacker) return;

    const pushDirX = Math.sin(attacker.rotation);
    const pushDirZ = Math.cos(attacker.rotation);
    const originX = attacker.position.x + pushDirX * 0.35;
    const originY = attacker.position.y + 0.8;
    const originZ = attacker.position.z + pushDirZ * 0.35;

    // 1. Attacker Attack Origin = Red Dot
    const originGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const originMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const originMesh = new THREE.Mesh(originGeo, originMat);
    originMesh.position.set(originX, originY, originZ);
    this.debugGroup.add(originMesh);

    // 2. Forward Direction = Red Line
    const rayGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(originX, originY, originZ),
      new THREE.Vector3(originX + pushDirX * 2.5, originY, originZ + pushDirZ * 2.5),
    ]);
    const rayMat = new THREE.LineBasicMaterial({ color: '#ef4444', linewidth: 2 });
    const rayLine = new THREE.Line(rayGeo, rayMat);
    this.debugGroup.add(rayLine);

    // 3. Attack Cone = Red Translucent Cone Outline & Surface
    const arcPoints: THREE.Vector3[] = [];
    const maxArc = (100 * Math.PI) / 180 / 2;
    for (let a = -maxArc; a <= maxArc; a += 0.08) {
      const angle = attacker.rotation + a;
      arcPoints.push(
        new THREE.Vector3(
          attacker.position.x + Math.sin(angle) * 2.5,
          originY,
          attacker.position.z + Math.cos(angle) * 2.5
        )
      );
    }
    if (arcPoints.length > 1) {
      const coneGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(originX, originY, originZ),
        ...arcPoints,
        new THREE.Vector3(originX, originY, originZ),
      ]);
      const coneMat = new THREE.LineBasicMaterial({ color: '#ef4444' });
      const coneLine = new THREE.Line(coneGeo, coneMat);
      this.debugGroup.add(coneLine);
    }

    // 4. Target Body = Blue Cylinder / Sphere & Effective Hit Radius = Yellow Outline
    if (target) {
      // Blue Body Cylinder
      const targetBodyGeo = new THREE.CylinderGeometry(0.45, 0.45, 1.6, 12);
      const targetBodyMat = new THREE.MeshBasicMaterial({
        color: '#3b82f6',
        transparent: true,
        opacity: 0.5,
        wireframe: false,
      });
      const targetBodyMesh = new THREE.Mesh(targetBodyGeo, targetBodyMat);
      targetBodyMesh.position.set(target.position.x, target.position.y + 0.8, target.position.z);
      this.debugGroup.add(targetBodyMesh);

      // Yellow Effective Hit Radius Outline (Radius 0.75m)
      const targetSphereGeo = new THREE.SphereGeometry(0.75, 12, 12);
      const targetSphereMat = new THREE.MeshBasicMaterial({
        color: '#facc15',
        wireframe: true,
        transparent: true,
        opacity: 0.85,
      });
      const targetSphereMesh = new THREE.Mesh(targetSphereGeo, targetSphereMat);
      targetSphereMesh.position.set(target.position.x, target.position.y + 0.8, target.position.z);
      this.debugGroup.add(targetSphereMesh);
    }
  }

  private createCharacterNode(player: Arena3DPlayer): CharacterMeshNode {
    const group = new THREE.Group();

    // 1. Torso
    const bodyGeo = new THREE.CylinderGeometry(0.4, 0.45, 0.75, 12);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: player.color,
      roughness: 0.3,
      metalness: 0.4,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.65;
    body.castShadow = true;
    group.add(body);

    // Glowing Chest Core
    const coreGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(0, 0.68, 0.4);
    group.add(core);

    // 2. Head
    const headGeo = new THREE.SphereGeometry(0.38, 14, 14);
    const headMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.2,
      metalness: 0.1,
    });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 1.25;
    head.castShadow = true;
    group.add(head);

    // Visor / Eyes
    const visorGeo = new THREE.BoxGeometry(0.4, 0.14, 0.18);
    const visorMat = new THREE.MeshBasicMaterial({ color: player.color });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 1.25, 0.3);
    group.add(visor);

    // 3. Hands / Gloves
    const handGeo = new THREE.SphereGeometry(0.22, 10, 10);
    const handMat = new THREE.MeshStandardMaterial({
      color: player.color,
      roughness: 0.2,
      metalness: 0.5,
    });

    const leftHand = new THREE.Mesh(handGeo, handMat);
    leftHand.position.set(-0.55, 0.55, 0.35);
    leftHand.castShadow = true;
    group.add(leftHand);

    const rightHand = new THREE.Mesh(handGeo, handMat);
    rightHand.position.set(0.55, 0.55, 0.35);
    rightHand.castShadow = true;
    group.add(rightHand);

    // 4. Shadow Blob
    const shadowGeo = new THREE.CircleGeometry(0.65, 16);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.35,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);

    // 5. Charge Aura Ring
    const auraGeo = new THREE.TorusGeometry(0.85, 0.06, 8, 24);
    const auraMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.8,
    });
    const chargeAura = new THREE.Mesh(auraGeo, auraMat);
    chargeAura.rotation.x = Math.PI / 2;
    chargeAura.position.y = 0.1;
    chargeAura.visible = false;
    group.add(chargeAura);

    // 6. Name Sprite
    const nameSprite = this.createNameSprite(player.name, player.color);
    nameSprite.position.set(0, 1.9, 0);
    group.add(nameSprite);

    return {
      group,
      body,
      head,
      leftHand,
      rightHand,
      shadow,
      chargeAura,
      nameSprite,
      currentAnim: 'idle',
      animTime: Math.random() * 10,
    };
  }

  private createNameSprite(name: string, color: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    // Background capsule
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(16, 8, 224, 48, 24);
    ctx.fill();

    // Border
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name.slice(0, 10), 128, 32);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(1.8, 0.45, 1);
    return sprite;
  }

  private animateCharacter(node: CharacterMeshNode, player: Arena3DPlayer, dt: number): void {
    node.animTime += dt;
    const t = node.animTime;

    switch (player.animState) {
      case 'walk':
        node.body.position.y = 0.65 + Math.abs(Math.sin(t * 12)) * 0.1;
        node.body.rotation.x = 0.05;
        node.head.position.y = 1.25 + Math.abs(Math.sin(t * 12)) * 0.08;
        node.head.rotation.x = 0;
        node.leftHand.position.z = 0.35 + Math.sin(t * 12) * 0.25;
        node.rightHand.position.z = 0.35 - Math.sin(t * 12) * 0.25;
        node.group.rotation.x = 0;
        node.group.rotation.z = Math.sin(t * 12) * 0.06;
        node.shadow.visible = true;
        break;

      case 'charging':
        // Low squatting vibrating charge pose
        node.body.position.y = 0.5 + (Math.random() - 0.5) * 0.04;
        node.body.rotation.x = 0.1;
        node.head.position.y = 1.05 + (Math.random() - 0.5) * 0.04;
        node.head.rotation.x = 0.05;
        node.leftHand.position.set(-0.4, 0.45, 0.5 + (Math.random() - 0.5) * 0.06);
        node.rightHand.position.set(0.4, 0.45, 0.5 + (Math.random() - 0.5) * 0.06);
        node.group.rotation.x = 0;
        node.group.rotation.z = (Math.random() - 0.5) * 0.05;
        node.shadow.visible = true;
        break;

      case 'push':
      case 'strong-push':
        // Forward punching lunging thrust
        node.body.position.y = 0.6;
        node.body.rotation.x = 0.15;
        node.head.rotation.x = 0.1;
        node.leftHand.position.set(-0.35, 0.6, 0.85);
        node.rightHand.position.set(0.35, 0.6, 0.85);
        node.group.rotation.x = 0;
        node.group.rotation.z = 0;
        node.shadow.visible = true;
        break;

      case 'stagger':
        // Recoil backward tilt on body and head, while keeping root grounded and shadow flat
        node.body.position.y = 0.62;
        node.body.rotation.x = -0.22;
        node.head.position.y = 1.20;
        node.head.rotation.x = -0.3;
        node.leftHand.position.set(-0.55, 0.55, 0.1);
        node.rightHand.position.set(0.55, 0.55, 0.1);
        node.group.rotation.x = 0;
        node.group.rotation.z = 0;
        node.shadow.visible = true;
        break;

      case 'falling':
        // Rapid spinning & tumbling downwards into abyss
        node.group.rotation.x += 8.0 * dt;
        node.group.rotation.z += 6.0 * dt;
        node.shadow.visible = false;
        break;

      case 'idle':
      default:
        node.body.position.y = 0.65 + Math.sin(t * 3.5) * 0.03;
        node.body.rotation.x = 0;
        node.head.position.y = 1.25 + Math.sin(t * 3.5) * 0.02;
        node.head.rotation.x = 0;
        node.leftHand.position.set(-0.55, 0.55 + Math.sin(t * 3.5) * 0.02, 0.35);
        node.rightHand.position.set(0.55, 0.55 + Math.sin(t * 3.5) * 0.02, 0.35);
        node.group.rotation.z = 0;
        node.group.rotation.x = 0;
        node.shadow.visible = true;
        break;
    }
  }

  public render(particles: Arena3DParticle[] = []): void {
    // Update Particles
    while (this.particleGroup.children.length > 0) {
      const p = this.particleGroup.children[0] as THREE.Mesh;
      this.particleGroup.remove(p);
      p.geometry.dispose();
      (p.material as THREE.Material).dispose();
    }

    particles.forEach((p) => {
      const geo = new THREE.SphereGeometry(p.size, 4, 4);
      const mat = new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: p.alpha });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.x, p.y, p.z);
      this.particleGroup.add(mesh);
    });

    this.renderer.render(this.scene, this.camera);
  }

  public onResize = (): void => {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public dispose(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    document.removeEventListener('fullscreenchange', this.onResize);
    document.removeEventListener('webkitfullscreenchange', this.onResize);
    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
