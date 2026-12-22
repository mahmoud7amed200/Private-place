import * as THREE from 'three';
import {
  createOakFloorTextures,
  createPlasterTexture,
  createSoftGlowTexture,
  createPlaqueTexture,
  createWingSignTexture,
  createMilestoneBoardTexture,
  createFinaleScreenTexture,
  createPlaceholderTexture,
} from './artwork.js';
import { createAvatar } from './avatars.js';

const GALLERY_W = 16;
const GALLERY_L = 26;
const GALLERY_H = 5.8;

// "Fav Moments" wing: a corridor beside the entrance (east wall) leading to a second room
const DOOR = { z0: 10.2, z1: 12.8, h: 3.6 };
const FAV = { x0: 11.4, x1: 25.4, z0: -1, z1: 13 };
const AREAS = [
  { x0: -GALLERY_W / 2, x1: GALLERY_W / 2, z0: -GALLERY_L / 2, z1: GALLERY_L / 2, door: false },
  { x0: GALLERY_W / 2 - 1.2, x1: FAV.x0 + 1.2, z0: DOOR.z0, z1: DOOR.z1, door: true },
  { x0: FAV.x0, x1: FAV.x1, z0: FAV.z0, z1: FAV.z1, door: false },
];

/** Closest walkable point (inside the main hall, the corridor or the Fav room) */
function clampToAreas(x, z, pad) {
  let best = null;
  for (const a of AREAS) {
    const cx = THREE.MathUtils.clamp(x, a.x0 + pad, a.x1 - pad);
    const cz = THREE.MathUtils.clamp(z, a.z0 + pad, a.z1 - pad);
    const d = (cx - x) ** 2 + (cz - z) ** 2;
    if (!best || d < best.d) best = { x: cx, z: cz, d };
  }
  return best;
}

const FRAME_COLORS = {
  walnut: 0x5c3f28,
  brass: 0xc29c5a,
  black: 0x1e1c1c,
};

const LIGHTING_MOODS = [
  {
    name: 'Daylight Gallery',
    bg: 0xded9d2,
    fog: 0xebe6df,
    hemiSky: 0xfffaf2,
    hemiGround: 0x8f7a64,
    hemiInt: 1.05,
    dirColor: 0xfff1dc,
    dirInt: 0.72,
    spotInt: 16,
    ambientInt: 0.35,
  },
  {
    name: 'Golden Sunset',
    bg: 0x6e4e47,
    fog: 0x5d433e,
    hemiSky: 0xffc899,
    hemiGround: 0x4f382f,
    hemiInt: 0.78,
    dirColor: 0xffa66b,
    dirInt: 0.9,
    spotInt: 26,
    ambientInt: 0.25,
  },
  {
    name: 'Candlelit Evening',
    bg: 0x1e1a22,
    fog: 0x1b171f,
    hemiSky: 0x6c6582,
    hemiGround: 0x2a201c,
    hemiInt: 0.42,
    dirColor: 0xb9b0d6,
    dirInt: 0.28,
    spotInt: 40,
    ambientInt: 0.14,
  },
];

export class MuseumEngine {
  constructor(canvas, config, callbacks = {}) {
    this.canvas = canvas;
    this.config = config;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 100);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.running = false;
    this.rafId = null;

    this.moodIndex = 0;
    this.spotLights = [];
    this.colliders = []; // { minX, maxX, minZ, maxZ }
    this.exhibitMeshes = new Map(); // id -> { hitMesh, artMesh, frameMesh, plaqueMesh, videoEl, texture, dataURL, viewPos, lookAt, exhibit }
    this.benches = [];
    this.hearts = [];
    this.interactiveTargets = [];

    // Camera & Input state
    this.yaw = Math.PI; // looking toward -Z (into the gallery)
    this.pitch = 0.22;
    this.camDist = 5.4;
    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointer = { x: 0, y: 0 };
    this.keys = new Set();
    this.joystickVec = { x: 0, y: 0 };
    this.walkTarget = null;
    this.camOverride = null; // { pos, lookAt } when inspecting or touring
    this.hoveredTarget = null;

    // Sitting / kneeling / speech state
    this.activeBench = null;
    this.speechTimer = 0;
    this.isKneeling = false;
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    // Shared scratch vectors
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();

    this.buildLighting();
    this.buildArchitecture();
    this.buildDecor();
    this.buildBenches();
    this.buildMilestoneBoard();
    this.buildExhibits();
    this.buildFinaleScreen();
    this.buildAvatars();
    this.buildDustMotes();
    this.buildWalkRipple();
    this.applyMood(0);
    this.bindEvents();

    // Position camera nicely on initial frame
    this.snapCameraBehindPlayer();
  }

  buildLighting() {
    this.ambientLight = new THREE.AmbientLight(0xfff8ee, 0.35);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xfffaf2, 0x8f7a64, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1dc, 0.72);
    this.sunLight.position.set(5, 11, 7);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 36;
    const sc = 15;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  buildArchitecture() {
    const floorTex = createOakFloorTextures();
    const plasterTex = createPlasterTexture();

    // Oak plank floor
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex.map,
      roughnessMap: floorTex.roughnessMap,
      roughness: 0.62,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(GALLERY_W, GALLERY_L), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.floorMesh = floor;

    // Warm plaster gallery walls
    const wallMat = new THREE.MeshStandardMaterial({
      map: plasterTex,
      roughness: 0.92,
      metalness: 0.0,
    });

    const addWall = (w, h, d, x, y, z, mat = wallMat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      m.castShadow = false;
      this.scene.add(m);
      return m;
    };

    const t = 0.4;
    // West, East, North, South perimeter walls
    addWall(t, GALLERY_H, GALLERY_L, -GALLERY_W / 2 - t / 2, GALLERY_H / 2, 0);
    const eastX = GALLERY_W / 2 + t / 2;
    const span = (z0, z1, x) => addWall(t, GALLERY_H, z1 - z0, x, GALLERY_H / 2, (z0 + z1) / 2);
    span(-GALLERY_L / 2, DOOR.z0, eastX);
    span(DOOR.z1, GALLERY_L / 2, eastX);
    addWall(t, GALLERY_H - DOOR.h, DOOR.z1 - DOOR.z0, eastX, (GALLERY_H + DOOR.h) / 2, (DOOR.z0 + DOOR.z1) / 2);

    // Corridor
    const corX = (GALLERY_W / 2 + FAV.x0) / 2;
    const corL = FAV.x0 - GALLERY_W / 2;
    addWall(corL, DOOR.h, t, corX, DOOR.h / 2, DOOR.z0 - t / 2);
    addWall(corL, DOOR.h, t, corX, DOOR.h / 2, DOOR.z1 + t / 2);

    // Fav Moments room
    const rw = FAV.x1 - FAV.x0;
    const rl = FAV.z1 - FAV.z0;
    const rx = (FAV.x0 + FAV.x1) / 2;
    const rz = (FAV.z0 + FAV.z1) / 2;
    span(FAV.z0, DOOR.z0, FAV.x0 - t / 2);
    span(DOOR.z1, FAV.z1, FAV.x0 - t / 2);
    addWall(t, GALLERY_H - DOOR.h, DOOR.z1 - DOOR.z0, FAV.x0 - t / 2, (GALLERY_H + DOOR.h) / 2, (DOOR.z0 + DOOR.z1) / 2);
    span(FAV.z0, FAV.z1, FAV.x1 + t / 2);
    addWall(rw, GALLERY_H, t, rx, GALLERY_H / 2, FAV.z0 - t / 2);
    addWall(rw, GALLERY_H, t, rx, GALLERY_H / 2, FAV.z1 + t / 2);

    this.extraFloors = [[rw, rl, rx, rz], [corL, DOOR.z1 - DOOR.z0, corX, (DOOR.z0 + DOOR.z1) / 2]].map(([w, l, x, z]) => {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w, l), floorMat);
      f.rotation.x = -Math.PI / 2;
      f.position.set(x, 0, z);
      f.receiveShadow = true;
      this.scene.add(f);
      return f;
    });

    for (const x of [rx - 3.5, rx + 3.5]) {
      const lamp = new THREE.PointLight(0xffe7c2, 22, 14, 1.4);
      lamp.position.set(x, 4.8, rz);
      this.scene.add(lamp);
    }

    // Signs over both sides of the doorway
    const cv = document.createElement('canvas');
    cv.width = 640;
    cv.height = 160;
    const c = cv.getContext('2d');
    c.fillStyle = '#2b2226';
    c.fillRect(0, 0, 640, 160);
    c.fillStyle = '#f6dfae';
    c.font = 'italic 70px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Fav Moments ♥', 320, 82);
    const signTex = new THREE.CanvasTexture(cv);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    for (const [x, ry] of [[GALLERY_W / 2 - 0.02, -Math.PI / 2], [FAV.x0 + 0.02, Math.PI / 2]]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), signMat);
      sign.position.set(x, DOOR.h + 0.5, (DOOR.z0 + DOOR.z1) / 2);
      sign.rotation.y = ry;
      this.scene.add(sign);
    }
    addWall(GALLERY_W + t * 2, GALLERY_H, t, 0, GALLERY_H / 2, -GALLERY_L / 2 - t / 2);
    addWall(GALLERY_W + t * 2, GALLERY_H, t, 0, GALLERY_H / 2, GALLERY_L / 2 + t / 2);

    // Subtle oak baseboard trim along perimeter
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x514033, roughness: 0.7 });
    const bh = 0.16;
    const bt = 0.06;
    addWall(bt, bh, GALLERY_L, -GALLERY_W / 2 + bt / 2, bh / 2, 0, baseMat);
    addWall(bt, bh, GALLERY_L, GALLERY_W / 2 - bt / 2, bh / 2, 0, baseMat);
    addWall(GALLERY_W, bh, bt, 0, bh / 2, -GALLERY_L / 2 + bt / 2, baseMat);
    addWall(GALLERY_W, bh, bt, 0, bh / 2, GALLERY_L / 2 - bt / 2, baseMat);

    // Architectural dark charcoal ceiling (like Video 1 & 2!)
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x242327, roughness: 0.92 });
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(GALLERY_W + 0.5, GALLERY_L + 0.5), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = GALLERY_H;
    this.scene.add(ceil);

    // Skylight luminous panels running down the center atrium
    const skylightMat = new THREE.MeshBasicMaterial({ color: 0xfff7ea });
    for (const sz of [7.5, 0, -7.5]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.8), skylightMat);
      panel.rotation.x = Math.PI / 2;
      panel.position.set(0, GALLERY_H - 0.03, sz);
      this.scene.add(panel);
      // Skylight frame rim
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(3.65, 0.14, 4.05),
        new THREE.MeshStandardMaterial({ color: 0x18171a, roughness: 0.7 })
      );
      rim.position.set(0, GALLERY_H - 0.05, sz);
      this.scene.add(rim);
    }

    // Track lighting rails along East & West sides
    const railMat = new THREE.MeshStandardMaterial({ color: 0x161518, metalness: 0.5, roughness: 0.4 });
    for (const rx of [-5.2, 5.2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, GALLERY_L - 3), railMat);
      rail.position.set(rx, GALLERY_H - 0.34, 0);
      this.scene.add(rail);
      // Suspension rods
      for (const rz of [-9, -3, 3, 9]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), railMat);
        rod.position.set(rx, GALLERY_H - 0.17, rz);
        this.scene.add(rod);
      }
    }

    // Dramatic charcoal centerpiece accent wall (Video 2 signature look!)
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x222024, roughness: 0.88 });
    const accentW = 5.4;
    const accentH = 4.25;
    const accentD = 0.45;
    const accentWall = addWall(accentW, accentH, accentD, 0, accentH / 2, 1.8, accentMat);
    accentWall.castShadow = true;
    this.colliders.push({ minX: -2.95, maxX: 2.95, minZ: 1.3, maxZ: 2.35 });

    // Wooden double entrance doors on the South wall (z = +12.95)
    const doorWood = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.6 });
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 3.6, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x2b1e16, roughness: 0.7 })
    );
    doorFrame.position.set(0, 1.8, GALLERY_L / 2 - 0.08);
    this.scene.add(doorFrame);

    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.38, 3.38, 0.12), doorWood);
      leaf.position.set(side * 0.72, 1.72, GALLERY_L / 2 - 0.12);
      this.scene.add(leaf);
      // Brass door handle
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.46, 10),
        new THREE.MeshStandardMaterial({ color: 0xd4b06a, metalness: 0.82, roughness: 0.25 })
      );
      handle.position.set(side * 0.18, 1.35, GALLERY_L / 2 - 0.22);
      this.scene.add(handle);
    }

    // Museum Wing sign above doors
    this.wingSignTex = createWingSignTexture(this.config.museumTitle, this.config.recipientName);
    this.wingSignMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.8),
      new THREE.MeshStandardMaterial({ map: this.wingSignTex, roughness: 0.55 })
    );
    this.wingSignMesh.position.set(0, 4.25, GALLERY_L / 2 - 0.06);
    this.wingSignMesh.rotation.y = Math.PI;
    this.scene.add(this.wingSignMesh);
  }

  /** Freestanding Entrance Milestone Dashboard in the gallery entrance corridor */
  buildMilestoneBoard() {
    const x = -2.85;
    const z = 7.35;
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = 0.28; // angled warmly toward entering avatars

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc29c5a, metalness: 0.78, roughness: 0.3 });
    const darkBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e191c, roughness: 0.65, metalness: 0.2 });

    // Solid weighted museum plinth base
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.62), darkBaseMat);
    base.position.y = 0.07;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Two slim brass upright posts
    for (const px of [-0.66, 0.66]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.38, 12), brassMat);
      post.position.set(px, 0.82, 0);
      post.castShadow = true;
      group.add(post);
    }

    // Brass framed display board
    const boardW = 1.56;
    const boardH = 1.95;
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.12, boardH + 0.12, 0.08), brassMat);
    boardFrame.position.y = 1.9;
    boardFrame.castShadow = true;
    group.add(boardFrame);

    // Back panel so it looks finished from behind too
    const backPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(boardW + 0.02, boardH + 0.02),
      new THREE.MeshStandardMaterial({ color: 0x20191e, roughness: 0.85 })
    );
    backPanel.position.set(0, 1.9, -0.044);
    backPanel.rotation.y = Math.PI;
    group.add(backPanel);

    this.milestoneBoardTex = createMilestoneBoardTexture(this.config);
    const boardFaceMat = new THREE.MeshStandardMaterial({
      map: this.milestoneBoardTex,
      emissive: 0x2a1b28,
      emissiveMap: this.milestoneBoardTex,
      emissiveIntensity: 0.22,
      roughness: 0.42,
    });
    const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), boardFaceMat);
    boardFace.position.set(0, 1.9, 0.046);
    boardFace.userData = { type: 'milestones' };
    group.add(boardFace);

    this.scene.add(group);
    this.milestoneBoardMesh = boardFace;
    this.interactiveTargets.push(boardFace);
    this.milestoneAnchor = new THREE.Vector3(x, 3.12, z);
    this.colliders.push({ minX: x - 0.96, maxX: x + 0.96, minZ: z - 0.48, maxZ: z + 0.48 });
  }

  buildDecor() {
    // Minimalist potted olive / fiddle-leaf plants in the four corners
    const potMat = new THREE.MeshStandardMaterial({ color: 0xd8cec0, roughness: 0.78 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.95 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4331, roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x4b6345, roughness: 0.75 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x5f7852, roughness: 0.72 });

    const plantCoords = [
      [-6.5, 11.4],
      [-6.6, -11.3],
      [6.6, -11.3],
    ];

    for (const [px, pz] of plantCoords) {
      const g = new THREE.Group();
      g.position.set(px, 0, pz);

      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.72, 16), potMat);
      pot.position.y = 0.36;
      pot.castShadow = true;
      pot.receiveShadow = true;
      g.add(pot);

      const soil = new THREE.Mesh(new THREE.CircleGeometry(0.39, 16), soilMat);
      soil.rotation.x = -Math.PI / 2;
      soil.position.y = 0.71;
      g.add(soil);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.35, 10), trunkMat);
      trunk.position.y = 1.35;
      trunk.castShadow = true;
      g.add(trunk);

      const foliagePos = [
        [0, 2.25, 0, 0.56, leafMat1],
        [-0.28, 1.92, 0.16, 0.38, leafMat2],
        [0.26, 2.02, -0.14, 0.4, leafMat2],
        [0.08, 2.55, 0.12, 0.34, leafMat1],
      ];
      for (const [fx, fy, fz, fr, fm] of foliagePos) {
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(fr, 1), fm);
        crown.position.set(fx, fy, fz);
        crown.scale.set(1, 0.88, 1);
        crown.castShadow = true;
        g.add(crown);
      }

      this.scene.add(g);
      this.colliders.push({ minX: px - 0.52, maxX: px + 0.52, minZ: pz - 0.52, maxZ: pz + 0.52 });
    }

    // Sleek museum display pedestal on the back side of the accent wall (toward the finale room)
    const pedMat = new THREE.MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.55 });
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.05, 0.7), pedMat);
    ped.position.set(-1.6, 0.525, 0.25);
    ped.castShadow = true;
    ped.receiveShadow = true;
    this.scene.add(ped);

    // Subtle glass heart sculpture on the pedestal
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.18);
    heartShape.bezierCurveTo(0.24, -0.02, 0.24, 0.22, 0.08, 0.24);
    heartShape.bezierCurveTo(0.01, 0.25, 0, 0.17, 0, 0.14);
    heartShape.bezierCurveTo(0, 0.17, -0.01, 0.25, -0.08, 0.24);
    heartShape.bezierCurveTo(-0.24, 0.22, -0.24, -0.02, 0, -0.18);
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    heartGeo.center();
    this.sculpture = new THREE.Mesh(
      heartGeo,
      new THREE.MeshStandardMaterial({ color: 0xc24967, roughness: 0.18, metalness: 0.35 })
    );
    this.sculpture.position.set(-1.6, 1.42, 0.25);
    this.sculpture.castShadow = true;
    this.scene.add(this.sculpture);
    this.colliders.push({ minX: -2.05, maxX: -1.15, minZ: -0.2, maxZ: 0.7 });
  }

  buildBenches() {
    const slatMat = new THREE.MeshStandardMaterial({ color: 0xb58d63, roughness: 0.6 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x201e1d, roughness: 0.5, metalness: 0.4 });

    const configs = [
      { id: 'bench-hero', x: 0, z: 5.5, rotY: Math.PI, label: 'Hero Bench' }, // facing Hero frame (-Z)
      { id: 'bench-finale', x: 2.35, z: -9.3, rotY: Math.PI, label: 'Finale Bench' }, // facing Finale screen (-Z)
    ];

    for (const cfg of configs) {
      const g = new THREE.Group();
      g.position.set(cfg.x, 0, cfg.z);
      g.rotation.y = cfg.rotY;

      // Slatted oak seat top
      for (let i = -2; i <= 2; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.065, 0.12), slatMat);
        slat.position.set(0, 0.48, i * 0.145);
        slat.castShadow = true;
        slat.receiveShadow = true;
        g.add(slat);
      }

      // Matte black steel legs
      for (const lx of [-0.95, 0.95]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.62), legMat);
        leg.position.set(lx, 0.23, 0);
        leg.castShadow = true;
        g.add(leg);
      }

      this.scene.add(g);
      this.benches.push({
        ...cfg,
        mesh: g,
        seatY: 0.51,
        facingYaw: Math.PI, // looking toward -Z
        // World seats (side by side)
        danahSeat: new THREE.Vector3(cfg.x - 0.42, 0, cfg.z),
        partnerSeat: new THREE.Vector3(cfg.x + 0.42, 0, cfg.z),
      });
      this.colliders.push({ minX: cfg.x - 1.28, maxX: cfg.x + 1.28, minZ: cfg.z - 0.45, maxZ: cfg.z + 0.45 });
    }
  }

  getExhibitTransform(exhibit) {
    if (exhibit.wall === 'fav') {
      // 5 on the far wall, 5 on the right, 5 on the left, 2 beside the doorway
      const i = exhibit.slotIndex;
      const k = i % 5;
      let x, z, rotY, n;
      if (i < 5) [x, z, rotY, n] = [FAV.x1 - 0.06, 0.8 + k * 2.6, -Math.PI / 2, [-1, 0, 0]];
      else if (i < 10) [x, z, rotY, n] = [13.2 + k * 2.6, FAV.z0 + 0.06, 0, [0, 0, 1]];
      else if (i < 15) [x, z, rotY, n] = [13.2 + k * 2.6, FAV.z1 - 0.06, Math.PI, [0, 0, -1]];
      else [x, z, rotY, n] = [FAV.x0 + 0.06, 2 + (i - 15) * 4, Math.PI / 2, [1, 0, 0]];
      return { pos: new THREE.Vector3(x, 2.2, z), rotY, w: 1.7, h: 2.35, normal: new THREE.Vector3(...n) };
    }
    const westZ = [8.2, 3.3, -1.8, -6.8];
    const eastZ = [8.2, 3.3, -1.8, -6.8];
    if (exhibit.wall === 'west') {
      const z = westZ[exhibit.slotIndex] ?? 0;
      return { pos: new THREE.Vector3(-GALLERY_W / 2 + 0.05, 2.25, z), rotY: Math.PI / 2, w: 1.95, h: 2.45, normal: new THREE.Vector3(1, 0, 0) };
    }
    if (exhibit.wall === 'east') {
      const z = eastZ[exhibit.slotIndex] ?? 0;
      return { pos: new THREE.Vector3(GALLERY_W / 2 - 0.05, 2.25, z), rotY: -Math.PI / 2, w: 1.95, h: 2.45, normal: new THREE.Vector3(-1, 0, 0) };
    }
    if (exhibit.wall === 'hero') {
      return { pos: new THREE.Vector3(0, 2.25, 2.06), rotY: 0, w: 2.35, h: 2.85, normal: new THREE.Vector3(0, 0, 1) };
    }
    // north-left wide showcase
    return { pos: new THREE.Vector3(-3.8, 2.3, -GALLERY_L / 2 + 0.06), rotY: 0, w: 3.4, h: 2.05, normal: new THREE.Vector3(0, 0, 1) };
  }

  buildExhibits() {
    const glowTex = createSoftGlowTexture('255, 234, 190');

    for (const ex of this.config.exhibits) {
      const tr = this.getExhibitTransform(ex);
      const group = new THREE.Group();
      group.position.copy(tr.pos);
      group.rotation.y = tr.rotY;

      // Outer bevelled frame
      const frameColor = FRAME_COLORS[ex.frameStyle] || FRAME_COLORS.walnut;
      const frameMat = new THREE.MeshStandardMaterial({
        color: frameColor,
        roughness: ex.frameStyle === 'brass' ? 0.3 : 0.55,
        metalness: ex.frameStyle === 'brass' ? 0.75 : 0.08,
      });
      const frameDepth = 0.1;
      const framePad = 0.16;
      const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(tr.w + framePad, tr.h + framePad, frameDepth), frameMat);
      frameMesh.castShadow = true;
      frameMesh.receiveShadow = true;
      group.add(frameMesh);

      // Soft museum mat board
      const matBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(tr.w + 0.02, tr.h + 0.02),
        new THREE.MeshStandardMaterial({ color: 0xfbf7f1, roughness: 0.85 })
      );
      matBoard.position.z = frameDepth / 2 + 0.008;
      group.add(matBoard);

      // Artwork / photo / live video plane
      const artW = tr.w - 0.18;
      const artH = tr.h - 0.18;
      const placeholder = createPlaceholderTexture(ex);
      // Fav room art is unlit (no per-frame spotlight), which keeps phones fast
      const fav = ex.wall === 'fav';
      const artMat = fav
        ? new THREE.MeshBasicMaterial({ map: placeholder.texture, toneMapped: false })
        : new THREE.MeshStandardMaterial({ map: placeholder.texture, roughness: 0.52, metalness: 0.02 });
      const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), artMat);
      artMesh.position.z = frameDepth / 2 + 0.014;
      artMesh.userData = { type: 'exhibit', exhibitId: ex.id };
      group.add(artMesh);

      // Wall plaque beside the frame
      const plaqueTex = createPlaqueTexture(ex);
      const plaqueMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.3),
        new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.6 })
      );
      plaqueMesh.position.set(tr.w / 2 + 0.56, -0.58, 0.02);
      if (ex.wall === 'hero') {
        plaqueMesh.position.set(0, -tr.h / 2 - 0.36, 0.02);
      }
      if (!fav) group.add(plaqueMesh);

      // Subtle glowing spotlight fixture angled down from above
      const fixturePos = new THREE.Vector3(0, tr.h / 2 + 0.9, 1.35);
      if (!fav) {
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 0.22, 12),
        new THREE.MeshStandardMaterial({ color: 0x1a181c, metalness: 0.5, roughness: 0.4 })
      );
      lamp.position.copy(fixturePos);
      lamp.rotation.x = 0.72;
      group.add(lamp);

      const spot = new THREE.SpotLight(0xffe7c2, 16, 10, Math.PI / 4.2, 0.65, 1.4);
      spot.position.copy(fixturePos);
      spot.target = artMesh;
      group.add(spot);
      this.spotLights.push(spot);
      }

      // Soft warm glow pool on the wall behind the frame
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(tr.w * 1.45, tr.h * 1.35),
        new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.28, depthWrite: false })
      );
      glow.position.z = 0.002;
      group.add(glow);

      this.scene.add(group);
      this.interactiveTargets.push(artMesh);

      const viewPos = tr.pos.clone().addScaledVector(tr.normal, ex.wall === 'north-left' ? 4.2 : 3.5);
      viewPos.y = tr.pos.y - 0.1;

      this.exhibitMeshes.set(ex.id, {
        exhibit: ex,
        group,
        artMesh,
        frameMesh,
        matBoard,
        plaqueMesh,
        texture: placeholder.texture,
        dataURL: placeholder.dataURL,
        videoEl: null,
        viewPos,
        lookAt: tr.pos.clone(),
        anchorWorld: tr.pos.clone().add(new THREE.Vector3(0, tr.h / 2 + 0.35, 0)),
      });
    }
  }

  buildFinaleScreen() {
    const pos = new THREE.Vector3(2.35, 2.55, -GALLERY_L / 2 + 0.09);
    const w = 4.6;
    const h = 2.6;

    const group = new THREE.Group();
    group.position.copy(pos);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1c191b, roughness: 0.45, metalness: 0.35 })
    );
    frame.castShadow = true;
    group.add(frame);

    this.finaleScreenTex = createFinaleScreenTexture(this.config.recipientName, this.config.finale.question);
    const screenMat = new THREE.MeshStandardMaterial({
      map: this.finaleScreenTex,
      emissive: 0xfff0e4,
      emissiveMap: this.finaleScreenTex,
      emissiveIntensity: 0.18,
      roughness: 0.4,
    });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
    screenMesh.position.z = 0.082;
    screenMesh.userData = { type: 'finale' };
    group.add(screenMesh);

    const spot = new THREE.SpotLight(0xffe6d0, 22, 12, Math.PI / 3.4, 0.55, 1.3);
    spot.position.set(0, 2.3, 2.4);
    spot.target = screenMesh;
    group.add(spot);
    this.spotLights.push(spot);

    this.scene.add(group);
    this.finaleScreenMesh = screenMesh;
    this.interactiveTargets.push(screenMesh);
    this.finaleView = {
      viewPos: new THREE.Vector3(2.35, 2.35, -7.8),
      lookAt: pos.clone(),
      anchorWorld: new THREE.Vector3(pos.x, pos.y + h / 2 + 0.35, pos.z),
    };
  }

  buildAvatars() {
    this.player = createAvatar({ variant: 'danah' });
    this.player.root.position.set(-0.55, 0, 10.2);
    this.player.root.rotation.y = Math.PI;
    this.scene.add(this.player.root);

    this.partner = createAvatar({ variant: 'partner' });
    this.partner.root.position.set(0.65, 0, 10.2);
    this.partner.root.rotation.y = Math.PI;
    this.scene.add(this.partner.root);

    // Clickable invisible hitbox around the boy avatar so clicking him shows "love you forever"
    const hitGeo = new THREE.CylinderGeometry(0.45, 0.45, 1.95, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.partnerHitbox = new THREE.Mesh(hitGeo, hitMat);
    this.partnerHitbox.position.y = 0.98;
    this.partnerHitbox.userData = { type: 'partner' };
    this.partner.root.add(this.partnerHitbox);
    this.interactiveTargets.push(this.partnerHitbox);
    this.customSpeechText = null;
  }

  buildDustMotes() {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * (GALLERY_W - 1.5);
      positions[i * 3 + 1] = 0.8 + Math.random() * (GALLERY_H - 1.2);
      positions[i * 3 + 2] = (Math.random() - 0.5) * (GALLERY_L - 1.5);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffe8bd,
      size: 0.055,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  buildWalkRipple() {
    const geo = new THREE.RingGeometry(0.18, 0.24, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd9b57a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.ripple = new THREE.Mesh(geo, mat);
    this.ripple.position.y = 0.02;
    this.scene.add(this.ripple);
    this.rippleAge = 99;
  }

  /** Apply lighting mood */
  applyMood(index) {
    this.moodIndex = index % LIGHTING_MOODS.length;
    const m = LIGHTING_MOODS[this.moodIndex];
    this.scene.background = new THREE.Color(m.bg);
    this.scene.fog = new THREE.Fog(m.fog, 14, 38);
    this.hemiLight.color.setHex(m.hemiSky);
    this.hemiLight.groundColor.setHex(m.hemiGround);
    this.hemiLight.intensity = m.hemiInt;
    this.sunLight.color.setHex(m.dirColor);
    this.sunLight.intensity = m.dirInt;
    this.ambientLight.intensity = m.ambientInt;
    this.spotLights.forEach((s) => (s.intensity = m.spotInt));
    return m.name;
  }

  cycleMood() {
    return this.applyMood(this.moodIndex + 1);
  }

  /** Update exhibit photo/video/text live from Curator Studio */
  updateExhibit(exhibit, mediaObjectURL = null, mediaType = null) {
    const entry = this.exhibitMeshes.get(exhibit.id);
    if (!entry) return;
    entry.exhibit = exhibit;

    // Refresh plaque
    const oldPlaque = entry.plaqueMesh.material.map;
    entry.plaqueMesh.material.map = createPlaqueTexture(exhibit);
    entry.plaqueMesh.material.needsUpdate = true;
    oldPlaque?.dispose();

    // Update frame style
    const fc = FRAME_COLORS[exhibit.frameStyle] || FRAME_COLORS.walnut;
    entry.frameMesh.material.color.setHex(fc);

    const src = mediaObjectURL || exhibit.mediaSrc;
    this.fitFrame(entry, 0, 0);
    const isVideo = mediaType ? mediaType.startsWith('video') : exhibit.kind === 'video';

    if (src && isVideo) {
      if (entry.videoEl) {
        entry.videoEl.pause();
        entry.videoEl.removeAttribute('src');
      }
      const video = document.createElement('video');
      video.src = src;
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.onloadedmetadata = () => this.fitFrame(entry, video.videoWidth, video.videoHeight);
      video.preload = 'none';
      const vTex = new THREE.VideoTexture(video);
      vTex.colorSpace = THREE.SRGBColorSpace;
      // Show a small still first; the video only downloads when you walk up to it
      const poster = new Image();
      poster.onload = () => {
        this.fitFrame(entry, poster.naturalWidth, poster.naturalHeight);
        const pTex = new THREE.Texture(poster);
        pTex.colorSpace = THREE.SRGBColorSpace;
        pTex.needsUpdate = true;
        if (video.readyState < 2) {
          entry.artMesh.material.map = pTex;
          entry.artMesh.material.needsUpdate = true;
        }
      };
      poster.src = src.replace(/\.mp4$/, '.poster.jpg');
      video.onplaying = () => {
        entry.artMesh.material.map = vTex;
        entry.artMesh.material.needsUpdate = true;
      };
      entry.videoEl = video;
      entry.texture = vTex;
      entry.liveURL = src;
      entry.liveType = 'video';
    } else if (src && !isVideo) {
      if (entry.videoEl) {
        entry.videoEl.pause();
        entry.videoEl = null;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.fitFrame(entry, img.naturalWidth, img.naturalHeight);
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        entry.artMesh.material.map = tex;
        entry.artMesh.material.needsUpdate = true;
        entry.texture = tex;
      };
      img.src = src;
      entry.liveURL = src;
      entry.liveType = 'image';
    } else {
      if (entry.videoEl) {
        entry.videoEl.pause();
        entry.videoEl = null;
      }
      const placeholder = createPlaceholderTexture(exhibit);
      entry.artMesh.material.map = placeholder.texture;
      entry.artMesh.material.needsUpdate = true;
      entry.texture = placeholder.texture;
      entry.dataURL = placeholder.dataURL;
      entry.liveURL = null;
      entry.liveType = exhibit.kind;
    }
  }

  /** Reshape picture + frame to the media's own proportions (no stretching) */
  fitFrame(entry, mw, mh) {
    const art = entry.artMesh.geometry.parameters;
    const box = entry.frameMesh.geometry.parameters;
    let w = art.width;
    let h = art.height;
    if (mw && mh) {
      const aspect = mw / mh;
      if (aspect < w / h) w = h * aspect;
      else h = w / aspect;
    }
    entry.artMesh.scale.set(w / art.width, h / art.height, 1);
    const mat = entry.matBoard.geometry.parameters;
    entry.matBoard.scale.set(
      (w + mat.width - art.width) / mat.width,
      (h + mat.height - art.height) / mat.height,
      1
    );
    entry.frameMesh.scale.set(
      (w + box.width - art.width) / box.width,
      (h + box.height - art.height) / box.height,
      1
    );
  }

  refreshBranding(config) {
    this.config = config;
    const oldSign = this.wingSignMesh.material.map;
    this.wingSignMesh.material.map = createWingSignTexture(config.museumTitle, config.recipientName);
    this.wingSignMesh.material.needsUpdate = true;
    oldSign?.dispose();

    const oldFinale = this.finaleScreenMesh.material.map;
    const newFinale = createFinaleScreenTexture(config.recipientName, config.finale.question);
    this.finaleScreenMesh.material.map = newFinale;
    this.finaleScreenMesh.material.emissiveMap = newFinale;
    this.finaleScreenMesh.material.needsUpdate = true;
    oldFinale?.dispose();

    if (this.milestoneBoardMesh) {
      const oldMs = this.milestoneBoardMesh.material.map;
      const newMs = createMilestoneBoardTexture(config);
      this.milestoneBoardMesh.material.map = newMs;
      this.milestoneBoardMesh.material.emissiveMap = newMs;
      this.milestoneBoardMesh.material.needsUpdate = true;
      oldMs?.dispose();
    }
  }

  getExhibitMedia(exhibitId) {
    const e = this.exhibitMeshes.get(exhibitId);
    if (!e) return { url: null, type: 'image' };
    return {
      url: e.liveURL || e.dataURL,
      type: e.liveURL ? e.liveType : 'image',
    };
  }

  /** Smooth camera glide (for lightbox zoom or guided tour) */
  focusExhibit(exhibitId) {
    const entry = this.exhibitMeshes.get(exhibitId);
    if (!entry) return;
    this.camOverride = { pos: entry.viewPos.clone(), lookAt: entry.lookAt.clone() };
  }

  focusFinale() {
    this.camOverride = {
      pos: this.finaleView.viewPos.clone(),
      lookAt: this.finaleView.lookAt.clone(),
    };
  }

  clearCameraOverride() {
    this.camOverride = null;
  }

  jumpToExhibit(exhibitId) {
    const entry = this.exhibitMeshes.get(exhibitId);
    if (!entry) return;
    this.standUp();
    this.isKneeling = false;
    this.player.root.position.set(entry.viewPos.x, 0, entry.viewPos.z);
    this.partner.root.position.set(entry.viewPos.x + 0.9, 0, entry.viewPos.z);
    this.facePoint(this.player.root, entry.lookAt);
    this.facePoint(this.partner.root, entry.lookAt);
    this.focusExhibit(exhibitId);
  }

  /** Jump between the Fav Moments room and the main hall; returns true when now in the room */
  toggleFavRoom() {
    const goIn = this.player.root.position.x < GALLERY_W / 2;
    this.standUp();
    this.isKneeling = false;
    this.clearCameraOverride();
    this.walkTarget = null;
    const [x, z, dir] = goIn ? [15, 6.5, 1] : [-0.55, 10.2, 0];
    this.player.root.position.set(x, 0, z);
    this.partner.root.position.set(x + (goIn ? 0 : 1.2), 0, z + (goIn ? 1.1 : 0));
    this.yaw = dir ? Math.PI / 2 : Math.PI;
    this.player.root.rotation.y = this.partner.root.rotation.y = this.yaw;
    this.snapCameraBehindPlayer();
    return goIn;
  }

  /** Spawn floating 3D rose/gold hearts above both avatars */
  burstHearts(count = 16) {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.07);
    shape.bezierCurveTo(0.09, 0, 0.09, 0.09, 0.03, 0.1);
    shape.bezierCurveTo(0, 0.1, 0, 0.07, 0, 0.05);
    shape.bezierCurveTo(0, 0.07, 0, 0.1, -0.03, 0.1);
    shape.bezierCurveTo(-0.09, 0.09, -0.09, 0, 0, -0.07);
    const geo = new THREE.ShapeGeometry(shape);
    const colors = [0xe05272, 0xf28ba4, 0xf0c980];

    for (let i = 0; i < count; i++) {
      const origin = i % 2 === 0 ? this.player.root.position : this.partner.root.position;
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.9,
        1.7 + Math.random() * 0.6,
        origin.z + (Math.random() - 0.5) * 0.9
      );
      mesh.scale.setScalar(0.8 + Math.random() * 0.9);
      this.scene.add(mesh);
      this.hearts.push({
        mesh,
        vy: 0.7 + Math.random() * 0.7,
        vx: (Math.random() - 0.5) * 0.35,
        age: 0,
        life: 2.0 + Math.random() * 1.1,
      });
    }
  }

  triggerEmote(emote) {
    if (emote === 'sit') {
      if (this.activeBench) this.standUp();
      else this.trySitNearest();
      return;
    }
    if (emote === 'wave') {
      this.standUp();
      this.isKneeling = false;
      this.player.setMode('wave', 2.4);
      this.partner.setMode('wave', 2.6);
      return;
    }
    if (emote === 'dance') {
      this.standUp();
      this.isKneeling = false;
      this.player.setMode('dance', 4.0);
      this.partner.setMode('dance', 4.0);
      return;
    }
    if (emote === 'heart') {
      this.burstHearts(20);
      return;
    }
    if (emote === 'kneel') {
      this.standUp();
      this.isKneeling = !this.isKneeling;
      if (this.isKneeling) {
        // Partner steps in front of Danah and drops to one knee!
        const dir = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this.partner.root.position.copy(this.player.root.position).addScaledVector(dir, 1.35);
        this.facePoint(this.partner.root, this.player.root.position);
        this.facePoint(this.player.root, this.partner.root.position);
        this.partner.setMode('kneel', 0);
        this.speechTimer = 5.5;
        this.burstHearts(10);
      } else {
        this.partner.setMode('idle', 0);
        this.speechTimer = 0;
      }
    }
  }

  celebrateYes() {
    this.standUp();
    this.isKneeling = false;
    this.speechTimer = 0;
    this.player.setMode('celebrate', 5.0);
    this.partner.setMode('celebrate', 5.0);
    this.burstHearts(44);
  }

  findNearestBench(maxDist = 3.2) {
    let best = null;
    let bestD = maxDist;
    for (const b of this.benches) {
      const d = Math.hypot(this.player.root.position.x - b.x, this.player.root.position.z - b.z);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  trySitNearest() {
    const bench = this.findNearestBench(4.5) || this.benches[0];
    if (!bench) return;
    this.walkTarget = null;
    this.isKneeling = false;
    this.speechTimer = 0;
    this.activeBench = bench;
    this.player.root.position.copy(bench.danahSeat);
    this.player.root.rotation.y = bench.facingYaw;
    this.player.setMode('sit', 0);
    this.partner.root.position.copy(bench.partnerSeat);
    this.partner.root.rotation.y = bench.facingYaw;
    this.partner.setMode('sit', 0);
    this.callbacks.onSitChange?.(true);
  }

  standUp() {
    if (!this.activeBench) return;
    this.player.root.position.z += 0.95;
    this.partner.root.position.z += 0.95;
    this.player.setMode('idle', 0);
    this.partner.setMode('idle', 0);
    this.activeBench = null;
    this.callbacks.onSitChange?.(false);
  }

  facePoint(obj, target) {
    obj.rotation.y = Math.atan2(target.x - obj.position.x, target.z - obj.position.z);
  }

  snapCameraBehindPlayer() {
    const pos = this.player.root.position;
    this.camera.position.set(
      pos.x - Math.sin(this.yaw) * this.camDist,
      2.6,
      pos.z - Math.cos(this.yaw) * this.camDist
    );
    this.camera.lookAt(pos.x, 1.5, pos.z);
  }

  resolveCollisions(pos) {
    const pad = 0.55;
    const p = clampToAreas(pos.x, pos.z, pad);
    pos.x = p.x;
    pos.z = p.z;

    for (const c of this.colliders) {
      if (pos.x > c.minX - 0.25 && pos.x < c.maxX + 0.25 && pos.z > c.minZ - 0.25 && pos.z < c.maxZ + 0.25) {
        const dxL = Math.abs(pos.x - (c.minX - 0.25));
        const dxR = Math.abs(c.maxX + 0.25 - pos.x);
        const dzT = Math.abs(pos.z - (c.minZ - 0.25));
        const dzB = Math.abs(c.maxZ + 0.25 - pos.z);
        const m = Math.min(dxL, dxR, dzT, dzB);
        if (m === dxL) pos.x = c.minX - 0.25;
        else if (m === dxR) pos.x = c.maxX + 0.25;
        else if (m === dzT) pos.z = c.minZ - 0.25;
        else pos.z = c.maxZ + 0.25;
      }
    }
  }

  setJoystick(x, y) {
    this.joystickVec.x = x;
    this.joystickVec.y = y;
  }

  bindEvents() {
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea')) return;
      this.keys.add(e.code);
      if (e.code === 'KeyE') {
        this.callbacks.onContextKey?.();
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      this.updateHover(e.clientX, e.clientY);
      if (!this.isDragging || this.camOverride) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      if (Math.hypot(dx, dy) > 3) this.dragMoved = true;
      this.yaw -= dx * 0.0055;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.05, 0.65);
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      const wasClick = !this.dragMoved;
      this.isDragging = false;
      if (wasClick && this.running) this.handleClick(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('wheel', (e) => {
      if (this.camOverride) return;
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.004, 3.2, 8.6);
    }, { passive: true });
  }

  updateHover(clientX, clientY) {
    if (!this.running || this.camOverride) {
      this.hoveredTarget = null;
      this.canvas.classList.remove('pointer-hover');
      return;
    }
    this.pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    this.pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveTargets, false);
    if (hits.length > 0) {
      this.hoveredTarget = hits[0].object.userData;
      this.canvas.classList.add('pointer-hover');
    } else {
      this.hoveredTarget = null;
      this.canvas.classList.remove('pointer-hover');
    }
  }

  handleClick(clientX, clientY) {
    this.pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    this.pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObjects(this.interactiveTargets, false);
    if (hits.length > 0) {
      const data = hits[0].object.userData;
      if (data.type === 'exhibit') {
        this.callbacks.onExhibitClick?.(data.exhibitId);
        return;
      }
      if (data.type === 'finale') {
        this.callbacks.onFinaleClick?.();
        return;
      }
      if (data.type === 'milestones') {
        this.callbacks.onMilestonesClick?.();
        return;
      }
      if (data.type === 'partner') {
        this.customSpeechText = 'love you forever';
        this.speechTimer = 4.5;
        this.facePoint(this.partner.root, this.player.root.position);
        this.callbacks.onPartnerClick?.();
        return;
      }
    }

    // Otherwise click-to-walk on the floor!
    if (this.camOverride) return;
    const floorHits = this.raycaster.intersectObjects([this.floorMesh, ...this.extraFloors], false);
    if (floorHits.length > 0) {
      if (this.activeBench) this.standUp();
      this.isKneeling = false;
      this.speechTimer = 0;
      const pt = floorHits[0].point.clone();
      this.resolveCollisions(pt);
      this.walkTarget = pt;
      this.ripple.position.set(pt.x, 0.025, pt.z);
      this.rippleAge = 0;
    }
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    const tick = () => {
      if (!this.running) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };
    tick();
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  projectToScreen(worldPos) {
    this._v1.copy(worldPos).project(this.camera);
    const visible = this._v1.z < 1 && this._v1.z > -1;
    return {
      x: (this._v1.x * 0.5 + 0.5) * window.innerWidth,
      y: (-this._v1.y * 0.5 + 0.5) * window.innerHeight,
      visible,
    };
  }

  update(dt) {
    this.elapsed += dt;

    // 1. Player Movement (WASD / Arrows / Joystick / Click-to-walk)
    let moveX = 0;
    let moveZ = 0;
    if (!this.camOverride) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      moveX += this.joystickVec.x;
      moveZ -= this.joystickVec.y;
    }

    let playerSpeed = 0;
    if (Math.hypot(moveX, moveZ) > 0.1) {
      if (this.activeBench) this.standUp();
      this.isKneeling = false;
      this.speechTimer = 0;
      this.walkTarget = null;
      const len = Math.hypot(moveX, moveZ);
      moveX /= Math.max(1, len);
      moveZ /= Math.max(1, len);

      const fwdX = Math.sin(this.yaw);
      const fwdZ = Math.cos(this.yaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;

      const vx = fwdX * moveZ + rightX * moveX;
      const vz = fwdZ * moveZ + rightZ * moveX;
      const spd = 4.2;
      this.player.root.position.x += vx * spd * dt;
      this.player.root.position.z += vz * spd * dt;
      this.resolveCollisions(this.player.root.position);
      const targetRot = Math.atan2(vx, vz);
      this.player.root.rotation.y = lerpAngle(this.player.root.rotation.y, targetRot, dt * 10);
      playerSpeed = spd;
    } else if (this.walkTarget && !this.camOverride) {
      const dx = this.walkTarget.x - this.player.root.position.x;
      const dz = this.walkTarget.z - this.player.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.18) {
        const spd = 3.9;
        this.player.root.position.x += (dx / d) * spd * dt;
        this.player.root.position.z += (dz / d) * spd * dt;
        this.resolveCollisions(this.player.root.position);
        const targetRot = Math.atan2(dx, dz);
        this.player.root.rotation.y = lerpAngle(this.player.root.rotation.y, targetRot, dt * 10);
        playerSpeed = spd;
      } else {
        this.walkTarget = null;
      }
    }

    // 2. Partner companion gently follows beside Danah (unless sitting/kneeling/dancing)
    let partnerSpeed = 0;
    if (!this.activeBench && !this.isKneeling && this.partner.state.mode !== 'celebrate' && this.partner.state.mode !== 'dance') {
      const sideX = Math.cos(this.player.root.rotation.y);
      const sideZ = -Math.sin(this.player.root.rotation.y);
      const followTargetX = this.player.root.position.x + sideX * 1.05 - Math.sin(this.player.root.rotation.y) * 0.45;
      const followTargetZ = this.player.root.position.z + sideZ * 1.05 - Math.cos(this.player.root.rotation.y) * 0.45;
      const dx = followTargetX - this.partner.root.position.x;
      const dz = followTargetZ - this.partner.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.35) {
        const spd = Math.min(4.0, d * 2.1);
        this.partner.root.position.x += (dx / d) * spd * dt;
        this.partner.root.position.z += (dz / d) * spd * dt;
        this.resolveCollisions(this.partner.root.position);
        const targetRot = Math.atan2(dx, dz);
        this.partner.root.rotation.y = lerpAngle(this.partner.root.rotation.y, targetRot, dt * 8);
        partnerSpeed = spd;
      }
    }

    this.player.update(dt, this.elapsed, playerSpeed);
    this.partner.update(dt, this.elapsed, partnerSpeed);

    // 3. Camera smooth spring follow or exhibit focus override
    if (this.camOverride) {
      this.camera.position.lerp(this.camOverride.pos, Math.min(1, dt * 4.5));
      this._v2.copy(this.camOverride.lookAt);
      this.camera.lookAt(this._v2);
    } else {
      const p = this.player.root.position;
      const horiz = Math.cos(this.pitch) * this.camDist;
      const desiredX = p.x - Math.sin(this.yaw) * horiz;
      const desiredZ = p.z - Math.cos(this.yaw) * horiz;
      const desiredY = Math.max(1.2, 1.5 + Math.sin(this.pitch) * this.camDist);
      // Pull the camera in toward the player so it never ends up behind a wall
      let clampedX = p.x;
      let clampedZ = p.z;
      for (let i = 1; i <= 24; i++) {
        const x = p.x + ((desiredX - p.x) * i) / 24;
        const z = p.z + ((desiredZ - p.z) * i) / 24;
        if (clampToAreas(x, z, 0.4).d > 1e-6) break;
        clampedX = x;
        clampedZ = z;
      }
      this.camera.position.lerp(this._v2.set(clampedX, desiredY, clampedZ), Math.min(1, dt * 7));
      this.camera.lookAt(p.x, 1.45, p.z);
    }

    // Videos play (and download) only when you are close to them
    for (const e of this.exhibitMeshes.values()) {
      const v = e.videoEl;
      if (!v) continue;
      const near = this.player.root.position.distanceTo(e.viewPos.clone().setY(0)) < 4.5;
      if (near && v.paused) v.play().catch(() => {});
      else if (!near && !v.paused) v.pause();
    }

    // 4. Subtle animated sculpture, dust motes, walk ripple, floating 3D hearts
    if (this.sculpture) {
      this.sculpture.rotation.y = this.elapsed * 0.65;
      this.sculpture.position.y = 1.42 + Math.sin(this.elapsed * 1.6) * 0.04;
    }
    if (this.dustPoints) {
      this.dustPoints.rotation.y = Math.sin(this.elapsed * 0.08) * 0.03;
      this.dustPoints.position.y = Math.sin(this.elapsed * 0.35) * 0.08;
    }
    if (this.rippleAge < 0.75) {
      this.rippleAge += dt;
      const t = this.rippleAge / 0.75;
      this.ripple.scale.setScalar(0.8 + t * 2.4);
      this.ripple.material.opacity = (1 - t) * 0.7;
    } else {
      this.ripple.material.opacity = 0;
    }
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.age += dt;
      h.mesh.position.y += h.vy * dt;
      h.mesh.position.x += Math.sin(this.elapsed * 3 + i) * 0.18 * dt + h.vx * dt;
      h.mesh.quaternion.copy(this.camera.quaternion);
      h.mesh.material.opacity = Math.max(0, 1 - h.age / h.life);
      if (h.age >= h.life) {
        this.scene.remove(h.mesh);
        h.mesh.material.dispose();
        this.hearts.splice(i, 1);
      }
    }

    if (this.speechTimer > 0) this.speechTimer -= dt;

    // 5. Push projected HUD label coordinates & proximity context prompt
    const nearBench = this.findNearestBench(3.0);
    const distFinale = Math.hypot(
      this.player.root.position.x - 2.35,
      this.player.root.position.z - (-11.2)
    );

    let hoverInfo = null;
    if (this.hoveredTarget) {
      if (this.hoveredTarget.type === 'exhibit') {
        const ex = this.exhibitMeshes.get(this.hoveredTarget.exhibitId);
        if (ex) {
          hoverInfo = {
            title: ex.exhibit.title,
            hint: ex.exhibit.kind === 'video' ? 'Click to watch video' : 'Click to inspect memory',
            screen: this.projectToScreen(ex.anchorWorld),
          };
        }
      } else if (this.hoveredTarget.type === 'finale') {
        hoverInfo = {
          title: 'A Surprise For You',
          hint: 'Click to open',
          screen: this.projectToScreen(this.finaleView.anchorWorld),
        };
      } else if (this.hoveredTarget.type === 'milestones') {
        hoverInfo = {
          title: 'Our Timeline',
          hint: 'Click to edit dates',
          screen: this.projectToScreen(this.milestoneAnchor),
        };
      } else if (this.hoveredTarget.type === 'partner') {
        hoverInfo = {
          title: this.config.senderName || 'Me',
          hint: 'Click me',
          screen: this.projectToScreen(this.partner.getLabelAnchor(this._v1)),
        };
      }
    }

    if (this.speechTimer <= 0 && !this.isKneeling) {
      this.customSpeechText = null;
    }

    this.callbacks.onFrameHUD?.({
      danahLabel: this.projectToScreen(this.player.getLabelAnchor(this._v1)),
      partnerLabel: this.projectToScreen(this.partner.getLabelAnchor(this._v2)),
      showSpeech: this.speechTimer > 0 || this.isKneeling,
      speechText: this.customSpeechText || this.config.speechBubble,
      hoverInfo,
      contextAction: this.activeBench
        ? { type: 'stand', label: 'Stand up' }
        : distFinale < 4.3 && !this.camOverride
          ? { type: 'finale', label: 'Open surprise for ' + this.config.recipientName }
          : nearBench && !this.camOverride
            ? { type: 'sit', label: 'Sit together' }
            : null,
    });
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}
