/**
 * Realistic 3D figure (MakeHuman CC0 models, built by scripts/blender/build_humans.py).
 *
 * The exercise poses are the same 2D side-view angles the flat figure uses
 * ([torso, head, far upper arm, far forearm, near upper arm, near forearm, far thigh, far shin,
 * near thigh, near shin, back curve]; 0° points down, 180° up, the body faces screen-right).
 * Each 3D bone is turned the shortest way from its rest pose until it points along the same
 * direction as its 2D segment, so all 1000+ poses work without per-pose data.
 *
 * One WebGL renderer is shared by every figure on screen (browsers allow only a few contexts);
 * a frame is rendered into it and copied onto the caller's 2D canvas. Until the model is loaded,
 * or without WebGL, callers keep drawing the flat figure.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Figure, Gear } from './types';
import { skeleton, type FigureModel } from './figure';

type Seg = 'hips' | 'lHand' | 'rHand' | 'lFoot' | 'rFoot' | 'spine' | 'spine1' | 'spine2' | 'neck' | 'head' | 'lArm' | 'lFore' | 'rArm' | 'rFore' | 'lThigh' | 'lShin' | 'rThigh' | 'rShin';
const BONES: Record<Seg, string> = {
  hips: 'Hips', lHand: 'LeftHand', rHand: 'RightHand', lFoot: 'LeftFoot', rFoot: 'RightFoot',
  spine: 'Spine', spine1: 'Spine1', spine2: 'Spine2', neck: 'Neck', head: 'Head',
  lArm: 'LeftArm', lFore: 'LeftForeArm', rArm: 'RightArm', rFore: 'RightForeArm',
  lThigh: 'LeftUpLeg', lShin: 'LeftLeg', rThigh: 'RightUpLeg', rShin: 'RightLeg',
};
/** Bone whose head marks where each segment ends (gives the rest direction). */
const CHILD: Record<Seg, string> = {
  hips: 'Spine', lHand: 'LeftHandMiddle1', rHand: 'RightHandMiddle1', lFoot: 'LeftToeBase', rFoot: 'RightToeBase',
  spine: 'Spine1', spine1: 'Spine2', spine2: 'Neck', neck: 'Head', head: 'Head',
  lArm: 'LeftForeArm', lFore: 'LeftHand', rArm: 'RightForeArm', rFore: 'RightHand',
  lThigh: 'LeftLeg', lShin: 'LeftFoot', rThigh: 'RightLeg', rShin: 'RightFoot',
};
/** Parents before children, so world rotations are up to date when a child is set. */
const ORDER: Seg[] = ['hips', 'spine', 'spine1', 'spine2', 'neck', 'head', 'lArm', 'lFore', 'lHand', 'rArm', 'rFore', 'rHand', 'lThigh', 'lShin', 'lFoot', 'rThigh', 'rShin', 'rFoot'];

/** 2D angle → 3D direction in model space: forward is +Z, up is +Y (canvas y points down). */
const dir = (deg: number, out = new THREE.Vector3()) => {
  const r = (deg * Math.PI) / 180;
  return out.set(0, -Math.cos(r), Math.sin(r)).normalize();
};

interface Rig {
  root: THREE.Object3D;
  meshes: THREE.SkinnedMesh[];
  bones: Record<string, THREE.Bone>;
  /** World rotation of each bone and its rest direction, in the bind pose. */
  bind: Record<Seg, { q: THREE.Quaternion; d: THREE.Vector3 }>;
  /** Sampled skin vertices of each contact region (feet, knees, hands, pelvis, back, head). */
  contactVerts: { mesh: THREE.SkinnedMesh; verts: Partial<Record<Region, number[]>> }[];
}

type Region = 'lFoot' | 'rFoot' | 'lKnee' | 'rKnee' | 'lHand' | 'rHand' | 'hips' | 'back' | 'head';
const REGION_BONES: Record<Region, RegExp> = {
  lFoot: /^Left(Foot|ToeBase)$/, rFoot: /^Right(Foot|ToeBase)$/,
  lKnee: /^LeftLeg$/, rKnee: /^RightLeg$/,
  lHand: /^LeftHand/, rHand: /^RightHand/,
  hips: /^Hips$/, back: /^Spine/, head: /^Head$|^Neck$/,
};

/** Groups the skin, clothes and shoes vertices by the bone that moves them most (every 3rd vertex). */
function contactVertices(meshes: THREE.SkinnedMesh[]): Rig['contactVerts'] {
  const out: Rig['contactVerts'] = [];
  for (const m of meshes) {
    if (!/body|base|shoes|suit/i.test(m.name)) continue;
    const idx = m.geometry.attributes.skinIndex;
    const wts = m.geometry.attributes.skinWeight;
    const names = m.skeleton.bones.map((b) => b.name.replace(/^mixamorig:?/, ''));
    const verts: Partial<Record<Region, number[]>> = {};
    // about 2.5 thousand samples per mesh, however dense it is (the body is subdivided)
    const step = Math.max(3, Math.round(idx.count / 2500));
    for (let i = 0; i < idx.count; i += step) {
      let best = 0;
      let bone = 0;
      for (let k = 0; k < 4; k++) if (wts.getComponent(i, k) > best) [best, bone] = [wts.getComponent(i, k), idx.getComponent(i, k)];
      const region = (Object.keys(REGION_BONES) as Region[]).find((r) => REGION_BONES[r].test(names[bone]));
      if (region) (verts[region] ??= []).push(i);
    }
    out.push({ mesh: m, verts });
  }
  return out;
}

const cv = new THREE.Vector3();
/** Lowest point (world y) of each requested region, measured on the posed skin. */
function regionMin(rig: Rig, regions: Region[]): Record<Region, number> {
  const out = {} as Record<Region, number>;
  for (const r of regions) out[r] = Infinity;
  for (const { mesh, verts } of rig.contactVerts) {
    if (!mesh.visible) continue;
    mesh.updateMatrixWorld();
    for (const r of regions) {
      const list = verts[r];
      if (!list) continue;
      for (const i of list) {
        mesh.getVertexPosition(i, cv);
        cv.applyMatrix4(mesh.matrixWorld);
        if (cv.y < out[r]) out[r] = cv.y;
      }
    }
  }
  return out;
}

let renderer: THREE.WebGLRenderer | null = null;
let failed = false;
const scene = new THREE.Scene();
/** Perspective camera like a filmed class: about chest height, looking slightly down. */
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
/** A loaded body: the instructor, in trainers (HIIT) or barefoot (yoga and Pilates: `${model}-barefoot`). */
type RigName = FigureModel | `${FigureModel}-barefoot`;
const rigs = new Map<RigName, Rig>();
const loading = new Map<RigName, Promise<void>>();
const listeners = new Set<() => void>();

/** Notified when a model finishes loading (thumbnails redraw). */
export function onFigure3DReady(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Small canvas texture: base colour plus fine noise (rubber grain, wood grain). */
function grainTexture(base: [number, number, number], amount: number, streaks = false, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    // wood: long soft stripes along one axis
    const stripe = streaks ? Math.sin(y * 0.35 + Math.sin(y * 0.05) * 4) * 0.5 + Math.sin(y * 1.7) * 0.15 : 0;
    for (let x = 0; x < size; x++) {
      const n = (Math.random() - 0.5) * amount + stripe * amount * 0.8;
      const i = (y * size + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, base[0] + n));
      img.data[i + 1] = Math.max(0, Math.min(255, base[1] + n));
      img.data[i + 2] = Math.max(0, Math.min(255, base[2] + n));
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

let key: THREE.DirectionalLight;
const stage = new THREE.Group();
const wall = new THREE.Mesh();
/**
 * A plain chair for chair yoga (seat 44 x 42 cm, about 46 cm high, four legs, a low backrest), built
 * facing +Z (its back towards -Z, like a body at yaw 0). Only drawn, never a support: the body sits
 * on it the way a wall sit hangs on its feet (see `feetRule.chair`).
 */
const chair = new THREE.Group();
const chairSeat = new THREE.Mesh();
const chairLegs: THREE.Mesh[] = [];
const chairBack = new THREE.Group();
const CHAIR = { w: 0.44, d: 0.42, seat: 0.03, leg: 0.028, back: 0.42 };
/**
 * HIIT equipment: a pair of hex dumbbells held in the hands, or a resistance band stretched between
 * two points of the body (hands and feet when standing on it, the two hands, or just above the knees).
 * Only drawn, never a support.
 */
const dumbbells = [new THREE.Group(), new THREE.Group()];
const bandParts = [new THREE.Mesh(), new THREE.Mesh()];

/** Yoga mat 183 × 61 cm, 5 mm thick with rounded corners, muted blue like a studio mat. */
function makeMat() {
  const L = 1.83;
  const W = 0.61;
  const r = 0.03;
  const s = new THREE.Shape();
  s.moveTo(-W / 2 + r, -L / 2);
  s.lineTo(W / 2 - r, -L / 2);
  s.quadraticCurveTo(W / 2, -L / 2, W / 2, -L / 2 + r);
  s.lineTo(W / 2, L / 2 - r);
  s.quadraticCurveTo(W / 2, L / 2, W / 2 - r, L / 2);
  s.lineTo(-W / 2 + r, L / 2);
  s.quadraticCurveTo(-W / 2, L / 2, -W / 2, L / 2 - r);
  s.lineTo(-W / 2, -L / 2 + r);
  s.quadraticCurveTo(-W / 2, -L / 2, -W / 2 + r, -L / 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 2, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2); // lie flat, length along Z
  const tex = grainTexture([60, 61, 65], 14);
  tex.repeat.set(3, 9);
  const mat = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 }));
  mat.receiveShadow = true;
  return mat;
}


/** Dark plaster, as on Down Dog's studio walls: near-black charcoal with soft, wide mottling. */
function plasterTexture(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1d1e1f';
  g.fillRect(0, 0, size, size);
  // soft blotches (drawn wrapped, so the tile repeats without seams), then a fine grain
  for (let k = 0; k < 140; k++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = size * (0.04 + Math.random() * 0.12);
    const light = Math.random() < 0.5;
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      const grd = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      grd.addColorStop(0, light ? 'rgba(70,72,74,0.16)' : 'rgba(0,0,0,0.22)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
    }
  }
  const img = g.getImageData(0, 0, size, size);
  for (let q = 0; q < img.data.length; q += 4) {
    const n = (Math.random() - 0.5) * 7;
    img.data[q] += n;
    img.data[q + 1] += n;
    img.data[q + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Frosted glass with the garden blurred behind it: pale sky above, soft green foliage shapes. */
function frostedTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, '#e9eeec');
  sky.addColorStop(0.5, '#cfd9d4');
  sky.addColorStop(1, '#a9b8ae');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 384);
  // foliage: wide, faint green shapes, mostly in the lower two thirds, melted by the frosting
  for (let k = 0; k < 36; k++) {
    const x = Math.random() * 256;
    const y = 384 * (0.25 + 0.75 * Math.pow(Math.random(), 0.6));
    const r = 45 + Math.random() * 70;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const a = 0.1 + Math.random() * 0.12;
    grd.addColorStop(0, `rgba(${70 + Math.random() * 25},${104 + Math.random() * 25},${78 + Math.random() * 15},${a})`);
    grd.addColorStop(1, 'rgba(90,120,95,0)');
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * The studio behind the teacher, as in Down Dog's videos: two dark plaster walls meeting in a corner
 * behind the mat, a pale oak floor running up to them with a light skirting line, and frosted
 * windows in thick pale-oak frames on the side wall that light the room softly.
 */
function makeRoom() {
  const room = new THREE.Group();
  const plaster = plasterTexture();
  plaster.repeat.set(4, 1.5);
  const wallMat = new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.97, metalness: 0 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), wallMat);
  back.position.set(0, 2.25, -3.6); // faces +Z
  const side = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), wallMat);
  side.rotation.y = -Math.PI / 2; // faces -X
  side.position.set(3.6, 2.25, 0);
  back.receiveShadow = side.receiveShadow = true;
  room.add(back, side);
  // pale oak: skirting along both walls and the window frames
  const oak = new THREE.MeshStandardMaterial({ color: 0xc9ab84, roughness: 0.6, metalness: 0 });
  const skirtBack = new THREE.Mesh(new THREE.BoxGeometry(12, 0.035, 0.012), oak);
  skirtBack.position.set(0, 0.0175, -3.594);
  const skirtSide = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 12), oak);
  skirtSide.position.set(3.594, 0.0175, 0);
  room.add(skirtBack, skirtSide);
  // windows on the side wall: frosted pane set in a deep frame, a soft daylight in front of each
  const glass = new THREE.MeshBasicMaterial({ map: frostedTexture(), toneMapped: false });
  const W = 1.25;
  const H = 1.9;
  const F = 0.09; // frame width
  for (const z of [1.2, -1.7]) {
    const win = new THREE.Group();
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), glass);
    pane.position.x = 0.02;
    const bar = (w: number, h: number, y: number, zz: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, w), oak);
      m.position.set(-0.02, y, zz);
      m.castShadow = m.receiveShadow = true;
      win.add(m);
    };
    bar(W + 2 * F, F, H / 2 + F / 2, 0);
    bar(W + 2 * F, F, -H / 2 - F / 2, 0);
    bar(F, H, 0, W / 2 + F / 2);
    bar(F, H, 0, -W / 2 - F / 2);
    pane.rotation.y = -Math.PI / 2;
    win.add(pane);
    win.position.set(3.56, 1.85, z);
    const daylight = new THREE.PointLight(0xeef3ff, 4, 8, 1.6);
    daylight.position.set(3.1, 2, z);
    room.add(win, daylight);
  }
  return room;
}

function setupScene() {
  scene.add(new THREE.HemisphereLight(0xfff4e8, 0x3a3028, 1.1));
  // soft key light from the front-left above, casting the body's shadow on mat and floor
  key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-2.5, 4.5, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  const sc = key.shadow.camera;
  sc.left = sc.bottom = -1.8;
  sc.right = sc.top = 1.8;
  sc.near = 0.5;
  sc.far = 12;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xcfe0ff, 1.1);
  rim.position.set(2, 3, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe8d0, 0.5);
  fill.position.set(-2, 1, 4);
  scene.add(fill);
  // warm wooden floor fading out into the background, with the mat on it
  // pale oak running all the way to the walls (Down Dog's floor is light and matte, no fade)
  const floorTex = grainTexture([196, 172, 140], 18, true);
  floorTex.repeat.set(2, 6);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8, depthWrite: false }),
  );
  // (its far edges are the two walls)
  floor.position.set(-3.4, 0, 3.4);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = -1;
  const mat = makeMat();
  mat.position.y = 0.0005;
  // soft ambient-occlusion blob right under the body: the eye reads it as "touching the mat"
  const blob = document.createElement('canvas');
  blob.width = blob.height = 128;
  const bg = blob.getContext('2d')!;
  const grd = bg.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)');
  grd.addColorStop(0.5, 'rgba(0,0,0,0.28)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  bg.fillStyle = grd;
  bg.fillRect(0, 0, 128, 128);
  contact.geometry = new THREE.PlaneGeometry(1, 1);
  contact.material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false });
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.0085; // just above the mat's top face
  contact.renderOrder = 1;
  stage.add(floor, mat, contact, makeRoom());
  scene.add(stage);
  // a painted wall for exercises that lean on one (wall sit); placed behind the back when needed
  wall.geometry = new THREE.BoxGeometry(2.6, 2.6, 0.08);
  wall.material = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.95 });
  wall.receiveShadow = true;
  wall.visible = false;
  scene.add(wall);
  // the chair of chair yoga: warm wood seat and backrest on slim dark metal legs
  const wood = new THREE.MeshStandardMaterial({ color: 0x9a7350, roughness: 0.62, metalness: 0 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x2f3236, roughness: 0.4, metalness: 0.6 });
  chairSeat.geometry = new THREE.BoxGeometry(CHAIR.w, CHAIR.seat, CHAIR.d);
  chairSeat.material = wood;
  chair.add(chairSeat);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    // unit height: scaled to the seat height every frame
    const leg = new THREE.Mesh(new THREE.BoxGeometry(CHAIR.leg, 1, CHAIR.leg), metal);
    leg.position.set(x * (CHAIR.w / 2 - 0.03), 0.5, z * (CHAIR.d / 2 - 0.03));
    chairLegs.push(leg);
    chair.add(leg);
  }
  // backrest: two posts carrying a curved-looking panel at shoulder-blade height
  for (const x of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(CHAIR.leg, CHAIR.back, CHAIR.leg), metal);
    post.position.set(x * (CHAIR.w / 2 - 0.03), CHAIR.back / 2, 0);
    chairBack.add(post);
  }
  const panel = new THREE.Mesh(new THREE.BoxGeometry(CHAIR.w - 0.02, 0.17, 0.025), wood);
  panel.position.set(0, CHAIR.back - 0.1, 0);
  chairBack.add(panel);
  chairBack.position.z = -(CHAIR.d / 2 - 0.03);
  chair.add(chairBack);
  chair.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });
  chair.visible = false;
  scene.add(chair);
  // hex dumbbells: dark rubber heads on a knurled steel handle, the handle along the group's Y axis
  const rubber = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.75 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.35, metalness: 0.8 });
  for (const db of dumbbells) {
    db.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 12), steel));
    for (const s of [-1, 1]) {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.055, 6), rubber);
      head.position.y = s * 0.09;
      db.add(head);
    }
    db.traverse((o) => ((o as THREE.Mesh).isMesh ? (o.castShadow = true) : null));
    db.visible = false;
    scene.add(db);
  }
  // resistance band: a flat coral strip, drawn as a thin cylinder stretched between its two ends
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xe8735a, roughness: 0.6 });
  for (const b of bandParts) {
    b.geometry = new THREE.CylinderGeometry(0.009, 0.009, 1, 8);
    b.material = bandMat;
    b.castShadow = true;
    b.visible = false;
    scene.add(b);
  }
  loadPhotoTextures(floor.material as THREE.MeshStandardMaterial, mat.material as THREE.MeshStandardMaterial);
}

/**
 * Photo-scanned CC0 textures from Poly Haven (public/textures, see LICENSE.txt): oak planks for
 * the floor, and the grain (normal + roughness) of a rubber surface for the mat, tinted mat-blue.
 * They replace the generated textures once loaded; until then, or offline, those stay.
 */
function loadPhotoTextures(floorMat: THREE.MeshStandardMaterial, matMat: THREE.MeshStandardMaterial) {
  const base = `${import.meta.env.BASE_URL}textures/`;
  const loader = new THREE.TextureLoader();
  const tex = (name: string, color: boolean, repeat: [number, number], rotate = false) =>
    loader.loadAsync(base + name).then((t) => {
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(...repeat);
      if (rotate) t.rotation = Math.PI / 2; // planks run along the mat
      t.anisotropy = 4;
      return t;
    });
  // floor: 14 m plane, planks about 2 m per texture tile; the scanned oak is a warm mid-brown, Down
  // Dog's floor a pale, greyish natural oak: the photo is bleached towards that once, on load
  Promise.all([tex('oak_diff.jpg', true, [7, 7], true), tex('oak_nor.jpg', false, [7, 7], true), tex('oak_rough.jpg', false, [7, 7], true)])
    .then(([map, normalMap, roughnessMap]) => {
      const img = map.image as HTMLImageElement | ImageBitmap;
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d');
      if (g) {
        g.drawImage(img, 0, 0);
        const px = g.getImageData(0, 0, c.width, c.height);
        const d = px.data;
        for (let q = 0; q < d.length; q += 4) {
          const l = 0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2];
          // keep most of the warmth, lift it towards a light honey oak
          for (let k = 0; k < 3; k++) d[q + k] = Math.min(255, (l + (d[q + k] - l) * 0.75) * 0.7 + [214, 186, 146][k] * 0.36);
        }
        g.putImageData(px, 0, 0);
        (map as THREE.Texture<unknown>).image = c;
        map.needsUpdate = true;
      }
      Object.assign(floorMat, { map, normalMap, roughnessMap, roughness: 1 });
      floorMat.color.set(0xffffff);
      floorMat.needsUpdate = true;
    })
    .catch(() => {});
  // mat: plain studio blue with the photo rubber grain (extrude UVs are in metres: ~25 cm tiles)
  Promise.all([tex('rubber_nor.jpg', false, [4, 4]), tex('rubber_rough.jpg', false, [4, 4])])
    .then(([normalMap, roughnessMap]) => {
      Object.assign(matMat, { map: null, normalMap, roughnessMap, roughness: 1 });
      matMat.normalScale.set(0.55, 0.55);
      matMat.color.set(0x3d3e42); // charcoal, like the mats in Down Dog's studio
      matMat.needsUpdate = true;
    })
    .catch(() => {});
}
const contact = new THREE.Mesh();

function getRenderer(): THREE.WebGLRenderer | null {
  if (renderer || failed) return renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    setupScene();
  } catch {
    failed = true;
  }
  return renderer;
}

const MODEL_URL = (m: RigName) => `${import.meta.env.BASE_URL}models/${m}.glb`;

/**
 * The woman's sportswear as studio teachers wear it: an off-white top and plain navy leggings
 * (the stock suit is a blue tee with orange trims over black leggings with a white side stripe).
 * The texture keeps its own shading; only the colours change. Its layout: the top's front and back
 * across the upper half, the sleeves bottom right, the leggings bottom left.
 */
function recolorSuit(m: THREE.MeshStandardMaterial) {
  const src = m.map?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!src || !src.width || typeof document === 'undefined') return;
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const W = c.width;
  const H = c.height;
  // the sheet's background: the colour in its top left corner
  const bg = [d[0], d[1], d[2]];
  const TOP = [236, 232, 225];
  const LEGS = [34, 46, 84];
  // the leggings' side stripes run down near these columns (the left and right leg pieces)
  const stripeNear = (x: number) => Math.abs(x - W * 0.195) < W * 0.02 || Math.abs(x - W * 0.615) < W * 0.03;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const px = (i / 4) % W;
    const py = Math.floor(i / 4 / W);
    const legs = py > H * 0.43 && px < W * 0.72;
    // the background stays as it is (the stripe's soft edges, as light, are cloth)
    if (Math.abs(r - bg[0]) < 4 && Math.abs(g - bg[1]) < 4 && Math.abs(b - bg[2]) < 4 && !(legs && stripeNear(px))) continue;
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    if (legs) {
      // dark cloth (and the white stripe, which goes) → navy, keeping the cloth's grain
      const k = r > 120 ? 1 : Math.min(1.25, Math.max(0.75, lum / 51));
      d[i] = LEGS[0] * k;
      d[i + 1] = LEGS[1] * k;
      d[i + 2] = LEGS[2] * k;
    } else {
      // blue cloth and its trims → off-white, the grain kept as a light shading
      const k = Math.min(1.04, Math.max(0.86, 0.86 + (lum / 92) * 0.12));
      d[i] = TOP[0] * k;
      d[i + 1] = TOP[1] * k;
      d[i + 2] = TOP[2] * k;
    }
  }
  ctx.putImageData(img, 0, 0);
  const old = m.map!;
  const t = new THREE.CanvasTexture(c);
  t.flipY = old.flipY;
  t.colorSpace = old.colorSpace;
  t.wrapS = old.wrapS;
  t.wrapT = old.wrapT;
  t.anisotropy = old.anisotropy;
  m.map = t;
  m.needsUpdate = true;
}

function load(model: RigName) {
  if (rigs.has(model) || loading.has(model) || !getRenderer()) return;
  const p = new GLTFLoader()
    .loadAsync(MODEL_URL(model))
    .then((gltf) => {
      const root = gltf.scene;
      const meshes: THREE.SkinnedMesh[] = [];
      const bones: Record<string, THREE.Bone> = {};
      root.traverse((o) => {
        if ((o as THREE.Bone).isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o as THREE.Bone;
        const sm = o as THREE.SkinnedMesh;
        if (sm.isSkinnedMesh) {
          meshes.push(sm);
          sm.frustumCulled = false;
          sm.castShadow = true;
          const mats = Array.isArray(sm.material) ? sm.material : [sm.material];
          for (const m of mats as THREE.MeshStandardMaterial[]) {
            // hair, brows, lashes and the eye's clear cornea: cut-out, never blended (blending breaks depth order)
            if (/eyebrow|eyelash|ponytail|short0|hair|high-poly/i.test(m.name)) {
              m.transparent = false;
              m.alphaTest = 0.4;
              m.depthWrite = true;
            } else {
              m.transparent = false;
              m.alphaTest = 0;
            }
            // the man's tee and shorts are single sheets: their inside shows at the hems and sleeves
            m.side = /kanga_.*suit/i.test(m.name) ? THREE.DoubleSide : THREE.FrontSide;
            if (/sportsuit/i.test(m.name)) recolorSuit(m);
          }
        }
      });
      root.updateMatrixWorld(true);
      const bind = {} as Rig['bind'];
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      for (const s of ORDER) {
        const bone = bones[BONES[s]];
        const child = bones[CHILD[s]];
        if (!bone || !child) throw new Error(`missing bone ${BONES[s]}`);
        bone.getWorldPosition(a);
        // the head has no child joint: use its own up axis
        const d = s === 'head' ? new THREE.Vector3(0, 1, 0).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion())) : child.getWorldPosition(b).sub(a).normalize();
        bind[s] = { q: bone.getWorldQuaternion(new THREE.Quaternion()), d: d.clone() };
      }
      rigs.set(model, { root, meshes, bones, bind, contactVerts: contactVertices(meshes) });
      listeners.forEach((cb) => cb());
    })
    .catch((e) => {
      // stays on the flat figure; say why, so a broken model or texture doesn't fail silently
      console.warn(`3D instructor "${model}" could not load:`, e);
    })
    .finally(() => loading.delete(model));
  loading.set(model, p);
}

/** Starts loading a model ahead of time (e.g. when the settings choose it). */
export const preloadFigure3D = (model: FigureModel) => {
  load(`${model}-barefoot`);
};
export const figure3DReady = (model: FigureModel) => rigs.has(`${model}-barefoot`);

const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const yawQ = new THREE.Quaternion();
const rollQ = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Angle of `a` relative to `b`, kept inside the joint's range [lo, hi] (degrees). The difference
 * is first unwrapped into the 360° window starting at lo, so a joint at exactly ±180° (arms in
 * line overhead) is read as the allowed +180 rather than a forbidden −180; values past hi snap
 * to whichever end is closer.
 */
function within(a: number, b: number, lo: number, hi: number): number {
  const d = ((((a - b - lo) % 360) + 360) % 360) + lo;
  if (d <= hi) return d;
  return d - hi < lo + 360 - d ? hi : lo;
}

/**
 * Keeps a pose inside human joint ranges (degrees, relative to the parent segment):
 * knees and elbows are hinges that bend one way only, the hip cannot fold the torso into the
 * thighs, shoulders and neck have their real limits. Poses facing the camera (movement in the
 * frontal plane) skip the hinge rules, since their bends are seen from the front.
 */
export function humanize(f: Figure, sideways = false): Figure {
  let [torso, head, fua, ffa, nua, nfa, fth, fsh, nth, nsh, curve = 0] = f;
  // hip flexion (thigh forward of the torso line) at most 150°: deeper folds would put the
  // torso inside the legs, so the torso is lifted forward instead
  const torsoDown = torso - 180;
  const flex = Math.max(within(fth, torsoDown, -180, 180), within(nth, torsoDown, -180, 180));
  // with the knees fully bent (child's pose, garland) the thighs tuck under the torso and the
  // hips can fold further than with straight legs
  const kneesBent = Math.min(Math.abs(within(fth, fsh, -180, 180)), Math.abs(within(nth, nsh, -180, 180))) > 110;
  // knees opened wide to the sides (happy baby, a wide squat) let the thighs come up beside the ribs
  const kneesWide = (f[13] ?? 0) >= 25;
  const maxFlex = kneesBent ? 168 : kneesWide ? 165 : 150;
  if (flex > maxFlex) torso += flex - maxFlex;
  const base = torso - 180;
  const limitThigh = (th: number) => base + within(th, base, -65, maxFlex);
  fth = limitThigh(fth);
  nth = limitThigh(nth);
  // shoulders: from 70° behind the body to just past overhead. Upside down (plow, shoulder stand)
  // the arms lie on the mat behind the back, pressed there by the body's weight: about 100°.
  const inverted = Math.abs(within(torso, 0, -180, 180)) < 50;
  const limitArm = (ua: number) => base + within(ua, base, inverted ? -105 : -70, 190);
  fua = limitArm(fua);
  nua = limitArm(nua);
  // neck: 55° either way from the torso line; upside down on the shoulders (shoulder stand, plow)
  // the chin folds onto the chest, about 90°, so the weight rests on the shoulders, not the head
  const neck = inverted ? 92 : 55;
  head = torso + within(head, torso, -neck, neck);
  if (!sideways) {
    // knee: the shin swings back from the thigh, 0–162° (a leg folded under on the mat, calf pressed to
    // the thigh, closes further than an active bend); elbow: forearm swings forward, 0–150°
    const knee = (th: number, sh: number) => th - within(th, sh, -4, 162);
    const elbow = (ua: number, fa: number) => ua + within(fa, ua, -4, 150);
    fsh = knee(fth, fsh);
    nsh = knee(nth, nsh);
    ffa = elbow(fua, ffa);
    nfa = elbow(nua, nfa);
  }
  return [torso, head, fua, ffa, nua, nfa, fth, fsh, nth, nsh, curve];
}

/**
 * Poses the rig. `yaw` turns the whole body about the vertical axis: 0 = side view (body faces
 * screen-right, the default for poses drawn from the side), 90 = body faces the camera, for
 * poses whose arms or legs move out to the sides (warrior II, jumping jacks…).
 */
function pose(rig: Rig, raw: Figure, breath: number, yaw: number, fixed?: { supports: Supports; seat: boolean; lying: boolean; headDown: boolean }) {
  const sideways = yaw > 45;
  let [torso, head, fua, ffa, nua, nfa, fth, fsh, nth, nsh, curve = 0] = humanize(raw, sideways);
  if (sideways) {
    // Drawn from the side, a symmetric pose gives both limbs the same angle (goddess knees,
    // jumping-jack arms). Seen from the front they go one to each side: mirror the far limb.
    // Limbs that already differ (warrior II arms front/back) are left as they are.
    const same = (a: number, b: number) => Math.abs(within(a, b, -180, 180)) < 20;
    if (same(fua, nua) && same(ffa, nfa) && Math.abs(within(nua, 0, -180, 180)) > 8) [fua, ffa] = [-fua, -ffa];
    // legs that simply continue the body line (side plank) stay together
    const inLine = Math.abs(within(nth, torso - 180, -180, 180)) < 25;
    if (!inLine && same(fth, nth) && same(fsh, nsh) && Math.abs(within(nth, 0, -180, 180)) > 8) [fth, fsh] = [-fth, -fsh];
  }
  // Kneeling contact: where the pose puts both knee and foot on the floor (tabletop, child's
  // pose, low lunge back leg), the shin lies flat on the mat, so knee and toes both touch.
  const s2 = skeleton([torso, head, fua, ffa, nua, nfa, fth, fsh, nth, nsh, curve]);
  const floor2D = Math.max(...Object.values(s2).map((p) => p.y));
  const onFloor = (p: { y: number }) => floor2D - p.y < 10;
  // the shin rises ~9° towards the foot: the shoe sole would otherwise hold the knee off the mat
  if (onFloor(s2.fKnee) && onFloor(s2.fFoot)) fsh = Math.sin((fsh * Math.PI) / 180) < 0 ? -99 : 99;
  if (onFloor(s2.nKnee) && onFloor(s2.nFoot)) nsh = Math.sin((nsh * Math.PI) / 180) < 0 ? -99 : 99;
  // side view sees the right side ("near" = right limbs); facing the camera, the limbs on
  // screen-right are the left ones
  const near = sideways ? { arm: 'lArm', fore: 'lFore', hand: 'lHand', thigh: 'lThigh', shin: 'lShin' } : { arm: 'rArm', fore: 'rFore', hand: 'rHand', thigh: 'rThigh', shin: 'rShin' };
  const far = sideways ? { arm: 'rArm', fore: 'rFore', hand: 'rHand', thigh: 'rThigh', shin: 'rShin' } : { arm: 'lArm', fore: 'lFore', hand: 'lHand', thigh: 'lThigh', shin: 'lShin' };
  // The pelvis follows the trunk and, partly, the thighs: it tips back when lying down, forward
  // in a forward fold. Left upright, its back would stick out and lift a lying body off the mat.
  // In a fold (down dog, forward bends, child's pose) most of the hip flexion happens at the hip
  // joint: the pelvis tilts along with the trunk. Splitting it 60/40 there left the pelvis level
  // while the spine dropped, a visible kink at the waist (a sagging back).
  const thighs = dir(fth).add(dir(nth));
  let wTrunk = 0.6;
  if (thighs.lengthSq() > 0.01) {
    const flex = (dir(torso).angleTo(thighs.clone().normalize().negate()) * 180) / Math.PI;
    const u = Math.max(0, Math.min(1, (flex - 25) / 50));
    wTrunk = 0.6 + 0.32 * u * u * (3 - 2 * u);
  }
  const pelvisV = dir(torso).multiplyScalar(wTrunk);
  if (thighs.lengthSq() > 0.01) pelvisV.addScaledVector(thighs.normalize(), -(1 - wTrunk));
  // back to an angle so it can be limited: with the legs straight down (standing folds) the
  // pelvis tilts forward at most 55°, the rest of the fold happens in the spine
  let pelvisAngle = (Math.atan2(pelvisV.z, -pelvisV.y) * 180) / Math.PI;
  // (standing folds only: in a down dog the legs angle back ~30° and the pelvis follows the trunk)
  const legsDown = Math.abs(within((fth + nth) / 2, 0, -180, 180)) < 20;
  // (with the legs angled back, as in a down dog, it can follow a trunk tipped well past horizontal)
  pelvisAngle = 180 + within(pelvisAngle, 180, legsDown ? -55 : -140, 100);
  const pelvis = dir(pelvisAngle);
  const target = {
    hips: pelvis.normalize(),
    spine: dir(torso - curve * 0.6),
    spine1: dir(torso),
    spine2: dir(torso + curve * 0.6 - breath * 2),
    neck: dir((torso + head) / 2),
    head: dir(head),
    [near.arm]: dir(nua), [near.fore]: dir(nfa), [near.hand]: dir(nfa), [far.arm]: dir(fua), [far.fore]: dir(ffa), [far.hand]: dir(ffa),
    [near.thigh]: dir(nth), [near.shin]: dir(nsh), [far.thigh]: dir(fth), [far.shin]: dir(fsh),
  } as Record<Seg, THREE.Vector3>;
  // Lying on the side (clam, side kick…): figures with a 13th value are drawn as if lying on the
  // back, seen from above, so the hips and knees can bend forward; the top (left) leg then opens
  // by figure[11] degrees, and the whole body rolls onto its right side by figure[12] × 90°.
  // Sideways opening of the legs, which a side-view drawing cannot show: figure[13] turns both
  // thighs out to their own side (cross-legged and bound-angle knees, a V with the legs up, a wide
  // straddle), figure[14] the shins (negative = in towards the other side, as when the shins cross).
  const thighOut = raw[13] ?? 0;
  const shinOut = raw[14] ?? 0;
  // figure[19], figure[20]: extra opening of the far (left) leg only — a leg crossed over the other,
  // ankle on the opposite knee (figure four): thigh turned out, shin across (negative)
  const crossThigh = raw[19] ?? 0;
  const crossShin = raw[20] ?? 0;
  // figure[28]: one knee turned out to its own side (+ the far leg, − the near one), the foot under
  // it; unlike a crossed leg it changes sides with the pose (seated warrior arms)
  const openLeg = raw[28] ?? 0;
  // figure[29]: the shin of that turned-out leg swung back in toward the other leg (negative), the
  // foot lifted against the other calf (seated tree); it follows the leg of figure[28], so it too
  // changes sides with the pose
  const openShin = openLeg ? (raw[29] ?? 0) : 0;
  if (!sideways && (thighOut || shinOut || crossThigh || crossShin || openLeg)) {
    const spread = (seg: Seg, side: 1 | -1, deg: number) => {
      if (!deg) return;
      const v = target[seg];
      const axis = new THREE.Vector3().crossVectors(v, new THREE.Vector3(side, 0, 0));
      if (axis.lengthSq() < 1e-6) return;
      target[seg] = v.clone().applyAxisAngle(axis.normalize(), (deg * Math.PI) / 180);
    };
    // side view: the near (right) leg is on the -x side, the far (left) leg on +x
    spread(near.thigh as Seg, -1, thighOut);
    spread(far.thigh as Seg, 1, thighOut);
    spread(near.shin as Seg, -1, shinOut);
    spread(far.shin as Seg, 1, shinOut);
    spread(far.thigh as Seg, 1, crossThigh);
    spread(far.shin as Seg, 1, crossShin);
    spread(far.thigh as Seg, 1, Math.max(0, openLeg));
    spread(near.thigh as Seg, -1, Math.max(0, -openLeg));
    spread((openLeg > 0 ? far.shin : near.shin) as Seg, openLeg > 0 ? 1 : -1, openShin);
  }
  // figure[15]: both legs turned over to one side about the body's long axis (knees dropping
  // to the floor in a supine twist); figure[16]: both arms opened out to their own side (a T)
  const legsSide = raw[15] ?? 0;
  const armsOut = raw[16] ?? 0;
  if (!sideways && legsSide) {
    const along = dir(torso).normalize();
    for (const sg of [near.thigh, near.shin, far.thigh, far.shin] as Seg[]) target[sg] = target[sg].clone().applyAxisAngle(along, (legsSide * Math.PI) / 180);
  }
  // figure[21]: the forearms' own opening when it differs (elbows out, hands in: hands on the hips
  // or behind the head); by default they follow the upper arms
  const foreOut = raw[21] ?? armsOut;
  if (!sideways && (armsOut || foreOut)) {
    const spreadArm = (seg: Seg, side: 1 | -1, deg = armsOut) => {
      if (!deg) return;
      const v = target[seg];
      const axis = new THREE.Vector3().crossVectors(v, new THREE.Vector3(side, 0, 0));
      if (axis.lengthSq() > 1e-6) target[seg] = v.clone().applyAxisAngle(axis.normalize(), (deg * Math.PI) / 180);
    };
    spreadArm(near.arm as Seg, -1);
    spreadArm(near.fore as Seg, -1, foreOut);
    spreadArm(near.hand as Seg, -1, foreOut);
    spreadArm(far.arm as Seg, 1);
    spreadArm(far.fore as Seg, 1, foreOut);
    spreadArm(far.hand as Seg, 1, foreOut);
  }
  // Facing the camera the drawing is the frontal plane, so knees can open sideways but not come
  // forward: for sitting cross-legged facing the camera (seated side bend, mermaid) figure[13] turns
  // the thighs and figure[14] the shins towards the front of the body (negative: the back), about the vertical axis.
  if (sideways && (thighOut || shinOut)) {
    const front = new THREE.Vector3(0, 0, 1).applyAxisAngle(UP, (-yaw * Math.PI) / 180);
    const ahead = (seg: Seg, deg: number) => {
      if (!deg) return;
      const r = (deg * Math.PI) / 180;
      const v = target[seg];
      // positive turns the segment toward the front of the body, negative toward the back (the shins
      // of a kneeling side plank, feet behind)
      const fwd = v.clone().applyAxisAngle(UP, Math.abs(r)).dot(front) >= v.clone().applyAxisAngle(UP, -Math.abs(r)).dot(front) ? Math.abs(r) : -Math.abs(r);
      const s = deg > 0 ? fwd : -fwd;
      target[seg] = v.clone().applyAxisAngle(UP, s);
    };
    ahead(near.thigh as Seg, thighOut);
    ahead(far.thigh as Seg, thighOut);
    ahead(near.shin as Seg, shinOut);
    ahead(far.shin as Seg, shinOut);
  }
  const roll = raw[12] ?? 0;
  if (roll !== 0) {
    const opening = THREE.MathUtils.degToRad(raw[11] ?? 0);
    if (opening) {
      const upperLeg = roll > 0 ? far : near;
      const thigh = target[upperLeg.thigh as Seg];
      const shin = target[upperLeg.shin as Seg];
      const outward = new THREE.Vector3(Math.sign(roll), 0, 0);
      // A clamshell opens the knee around the hip-to-ankle line, keeping the
      // heel in place. A straight side lift rotates the whole leg at the hip.
      const hinged = !!raw[25];
      const axis = hinged
        ? thigh.clone().multiplyScalar(rig.bones[CHILD[upperLeg.thigh as Seg]].position.length())
            .addScaledVector(shin, rig.bones[CHILD[upperLeg.shin as Seg]].position.length())
        : thigh.clone().cross(outward);
      if (axis.lengthSq() > 1e-8) {
        axis.normalize();
        if (axis.clone().cross(thigh).dot(outward) < 0) axis.negate();
        thigh.applyAxisAngle(axis, opening);
        shin.applyAxisAngle(axis, opening);
      }
    }
    rollQ.setFromAxisAngle(new THREE.Vector3(0, 0, 1), (roll * Math.PI) / 2);
    for (const k of Object.keys(target) as Seg[]) target[k] = target[k].clone().applyQuaternion(rollQ);
  } else rollQ.identity();
  // The drawing's plane turns with the body: a side drawing is the body's own side view, a frontal
  // one its front view (drawn at 90°). Left unturned, a trunk folding forward at three-quarters
  // pointed between the body's front and its side and rolled the shoulders (one hand off the mat).
  const planeTurn = ((-(yaw - (sideways ? 90 : 0))) * Math.PI) / 180;
  if (planeTurn) for (const k of Object.keys(target) as Seg[]) target[k] = target[k].clone().applyAxisAngle(UP, planeTurn);
  // turn the body, then reset to the bind pose and turn each bone (parents first)
  yawQ.setFromAxisAngle(UP, (-yaw * Math.PI) / 180).multiply(rollQ);
  rig.root.quaternion.copy(yawQ);
  for (const b of Object.values(rig.bones)) b.quaternion.copy((b.userData.rest ??= b.quaternion.clone()) as THREE.Quaternion);
  rig.root.updateMatrixWorld(true);
  const aim = (s: Seg, wanted: THREE.Vector3) => {
    const bone = rig.bones[BONES[s]];
    // hard joint limits, whoever asks (the pose, the floor solver, the hand IK, a transition):
    // an elbow folds to ~155° at most, a knee to ~162° — past that the shin goes through the thigh
    let to = wanted;
    const LIMB: Partial<Record<Seg, [string, string]>> = { lShin: ['LeftUpLeg', 'LeftLeg'], rShin: ['RightUpLeg', 'RightLeg'], lFore: ['LeftArm', 'LeftForeArm'], rFore: ['RightArm', 'RightForeArm'] };
    const lim = LIMB[s];
    if (lim) {
      const upper = wp(rig.bones[lim[1]]).sub(wp(rig.bones[lim[0]])).normalize();
      const fold = upper.angleTo(wanted);
      // (the knee folds further than the elbow when sitting on the heels: ~160° passively)
      const max = ((s === 'lShin' || s === 'rShin' ? 162 : 155) * Math.PI) / 180;
      if (fold > max) {
        const axis = new THREE.Vector3().crossVectors(upper, wanted);
        if (axis.lengthSq() > 1e-8) to = upper.clone().applyAxisAngle(axis.normalize(), max);
      }
    }
    const { q, d } = rig.bind[s];
    // bind data was taken with the body unturned: turn it with the body
    const restDir = tmpV.copy(d).applyQuaternion(yawQ);
    const delta = tmpQ.setFromUnitVectors(restDir, to);
    const desired = tmpQ2.copy(delta).multiply(yawQ).multiply(q);
    const parentQ = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
    bone.quaternion.copy(parentQ.invert().multiply(desired));
    bone.updateMatrixWorld(true);
  };
  // figure[22]: the trunk turned about its own axis (+ = chest towards the left), spread over the
  // three spine bones like a real spine (most of it in the thoracic part). It happens before the
  // neck and arms are aimed, so the shoulders turn with the chest and the arms still go where drawn.
  const twist = raw[22] ?? 0;
  for (const s of ORDER) {
    if (target[s]) aim(s, target[s]);
    if (s === 'spine2' && twist) {
      const base = wp(rig.bones.Spine);
      const axis = wp(rig.bones.Neck).sub(base).normalize();
      for (const [name, k] of [['Spine', 0.2], ['Spine1', 0.35], ['Spine2', 0.45]] as const) twistBone(rig.bones[name], axis, twist * k);
    }
  }
  // figure[17]: head turned to look over a shoulder (+ = to the left); figure[18]: head tilted,
  // ear towards a shoulder. Neither is visible in a side drawing; neck and head share the motion.
  const headTurn = raw[17] ?? 0;
  const headTilt = raw[18] ?? 0;
  if (headTurn || headTilt) {
    const turnBone = (bone: THREE.Object3D, axis: THREE.Vector3, deg: number) => {
      if (!deg) return;
      const parentQ = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
      const worldQ = bone.getWorldQuaternion(new THREE.Quaternion());
      const r = new THREE.Quaternion().setFromAxisAngle(axis, (deg * Math.PI) / 180).multiply(worldQ);
      bone.quaternion.copy(parentQ.invert().multiply(r));
      bone.updateMatrixWorld(true);
    };
    const headB = rig.bones[BONES.head];
    const neckB = rig.bones[BONES.neck];
    const up = wp(headB).sub(wp(neckB)).normalize();
    // the body's left-right axis (x in the side drawing), turned with the body
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(yawQ);
    const face = new THREE.Vector3().crossVectors(side, up).normalize();
    for (const [b, k] of [[neckB, 0.4], [headB, 0.6]] as const) {
      turnBone(b, up, headTurn * k);
      turnBone(b, face, headTilt * k);
    }
  }
  // supports per 3D side: which hands, knees and feet the pose puts on the floor
  // a straight leg stretched out horizontally just above the floor (pigeon, sleeping swan) lies on it
  const flatLeg = (th: number, sh: number, foot: { y: number }) =>
    Math.abs(within(th, sh, -180, 180)) < 20 && Math.abs(Math.abs(within(th, 0, -180, 180)) - 90) < 20 && floor2D - foot.y < 20;
  // a leg pointing down under the body stands on its foot even if the drawing puts the hands lower
  // (the leg nearly straight, or the shin lying back along the mat as when kneeling: a knee bending
  // to lift the foot — into tree, onto one leg — is leaving the floor)
  const straightOrFlat = (th: number, sh: number) => Math.abs(within(th, sh, -180, 180)) < 30 || Math.abs(Math.abs(within(sh, 0, -180, 180)) - 90) < 25;
  const standingLeg = (th: number, sh: number, foot: { y: number }) => Math.abs(within(th, 0, -180, 180)) < 35 && straightOrFlat(th, sh) && floor2D - foot.y < 40;
  // an arm pointing straight down with the hand close to the floor (mountain climbers, the squat of a
  // burpee, dips) is reaching for it: the drawing's limb lengths just leave it a little short
  const reaching = (ua: number, fa: number, hand: { y: number }) =>
    Math.abs(within(ua, 0, -180, 180)) < 40 && Math.abs(within(fa, 0, -180, 180)) < 40 && floor2D - hand.y < 32;
  const nearSide = sideways ? 'Left' : 'Right';
  const farSide = sideways ? 'Right' : 'Left';
  // (on a chair the hands rest on the body or the seat: only a palm really down on the floor counts)
  const reach = (ua: number, fa: number, hand: { y: number }) => !feetRule.chair && reaching(ua, fa, hand);
  const supports = {
    [nearSide]: { hand: onFloor(s2.nHand) || reach(nua, nfa, s2.nHand), knee: onFloor(s2.nKnee) && Math.abs(within(nth, nsh, -180, 180)) > 50, foot: onFloor(s2.nFoot) || flatLeg(nth, nsh, s2.nFoot) || standingLeg(nth, nsh, s2.nFoot) },
    [farSide]: { hand: onFloor(s2.fHand) || reach(fua, ffa, s2.fHand), knee: onFloor(s2.fKnee) && Math.abs(within(fth, fsh, -180, 180)) > 50, foot: onFloor(s2.fFoot) || flatLeg(fth, fsh, s2.fFoot) || standingLeg(fth, fsh, s2.fFoot) },
  } as Supports;
  // a leg lifted out to the side (fire hydrant) bears no weight, whatever the side drawing says
  if (crossThigh > 30 && Math.abs(within(fth, 0, -180, 180)) < 45) supports[farSide] = { ...supports[farSide], knee: false, foot: false };
  // a leg wrapped across the standing one (eagle): thigh over the other thigh, foot hooked behind its calf
  if (crossThigh < -8 && crossShin < -8 && supports[nearSide].foot) supports[farSide] = { ...supports[farSide], knee: false, foot: false };
  // sitting: the pelvis itself rests on the floor (staff, seated folds, easy seat, boat…)
  // side-lying (turned to the camera): the hip on the floor is part of the support
  const trunkLow = Math.abs(Math.abs(within(torso, 0, -180, 180)) - 90) < 30 && floor2D < 26;
  // side-lying, or lying with legs stretched along the floor (locust, superman): the pelvis rests on it
  // (also with the legs lifted a little off it, as in swimming: thighs out along the body line)
  const thighsOut = [fth, nth].every((th) => Math.abs(Math.abs(within(th, 0, -180, 180)) - 90) < 30);
  // sitting with the knees opened sideways (cross-legged, bound angle): the pelvis is the base, even
  // when the drawing puts the hands lower than the hips
  // (not a wide squat, where the knees open the same way but the shins stand down to the feet)
  const shinsDown = [fsh, nsh].every((sh) => Math.abs(within(sh, 0, -180, 180)) < 35);
  const openSeat = thighOut > 20 && thighsOut && Math.abs(within(torso, 0, -180, 180)) > 90 && !shinsDown;
  // pressing up on straight arms with the chest lifted (upward dog): the hips hover, only the hands
  // and the tops of the feet bear weight (cobra keeps the elbows bent and the pelvis down)
  const straightArms = Math.abs(within(nua, nfa, -180, 180)) < 20 && Math.abs(within(nua, 0, -180, 180)) < 40;
  const pressUp = straightArms && (onFloor(s2.nHand) || onFloor(s2.fHand)) && Math.abs(Math.abs(within(torso, 0, -180, 180)) - 90) > 30 && Math.abs(within(torso, 0, -180, 180)) < 160;
  // a plank on the forearms or hands: legs continue the trunk in one line and the arms hold it up
  // (either leg: one may be lifted, as in a plank leg lift or a three-point plank)
  const plankLine = (Math.abs(within(nth, torso - 180, -180, 180)) < 10 || Math.abs(within(fth, torso - 180, -180, 180)) < 10) && (onFloor(s2.nHand) || onFloor(s2.fHand));
  // (also: the pelvis near the floor with both thighs forward along it, however far the trunk folds
  // over them — head to knee, seated folds — even when a tucked foot hangs a little lower in the drawing)
  // a deep squat facing the camera (garland): knees turned forward, shins standing down to the
  // feet, pelvis hanging low between the heels but off the floor
  const squat = sideways && thighOut >= 30 && shinsDown && onFloor(s2.nFoot) && onFloor(s2.fFoot);
  // (between two poses on the floor, the animation says so: the pelvis stays down even while the
  // drawn shins swing through the vertical and briefly look like legs standing on their feet)
  const groundedSeat = feetRule.grounded && !onFloor(s2.nKnee) && !onFloor(s2.fKnee) && !onFloor(s2.shoulder);
  const seat = groundedSeat || (!pressUp && !plankLine && !squat && (floor2D < 14 || openSeat || (floor2D < 25 && thighsOut && Math.abs(within(torso, 0, -180, 180)) > 60) || (trunkLow && (sideways || thighsOut || flatLeg(fth, fsh, s2.fFoot) || flatLeg(nth, nsh, s2.nFoot)))));
  // lying flat: shoulders on the floor with the trunk near horizontal (not bridge or shoulder stand)
  const trunkFlat = Math.abs(Math.abs(within(torso, 0, -180, 180)) - 90) < 30;
  // (also face down or up resting on the hands or elbows with the pelvis and legs along the floor:
  // the trunk lies on the mat, the hands just steady it)
  const lying = trunkFlat && (onFloor(s2.shoulder) || (trunkLow && thighsOut && !pressUp && !(plankLine && (Math.abs(within(nua, 0, -180, 180)) < 30 || Math.abs(within(fua, 0, -180, 180)) < 30)) && Math.abs(within(torso, 0, -180, 180)) < 100 && Math.abs(within(torso, 0, -180, 180)) > 80));
  const headDown = onFloor(s2.headC);
  // later solver passes keep the supports read from the original drawing
  // hands only reaching for the floor: they never make the trunk fold to get there
  // (kneeling upright, as in camel; a plank-like or reclined trunk still lowers itself to the hands)
  const upright = Math.abs(within(torso, 180, -180, 180)) < 60 && (onFloor(s2.nKnee) || onFloor(s2.fKnee));
  const reachOnly = upright && ((!onFloor(s2.nHand) && reach(nua, nfa, s2.nHand)) || (!onFloor(s2.fHand) && reach(fua, ffa, s2.fHand)));
  if (Math.abs(roll) > 0.5) {
    const none = () => ({ hand: false, knee: false, foot: false });
    return { aim, reachOnly: false, supports: fixed?.supports ?? ({ Left: none(), Right: none() } as Supports), seat: true, lying: true, headDown: false };
  }
  return { aim, reachOnly, supports: fixed?.supports ?? supports, seat: fixed?.seat ?? seat, lying: fixed?.lying ?? lying, headDown: fixed?.headDown ?? headDown };
}

type Side = 'Left' | 'Right';
type Supports = Record<Side, { hand: boolean; knee: boolean; foot: boolean }>;
type Aim = (s: Seg, to: THREE.Vector3) => void;

/** Joint centres sit inside the mesh: distance from them to the skin/sole that touches the floor. */
const KNEE_R = 0.055;
const ANKLE_H = 0.085;
const TOE_H = 0.035;

/** Hip joint height above the floor when sitting on the sit bones. */
const SEAT_H = 0.11;
/** Spine2 (upper back) centre height above the floor when lying on the back or front. */
const BACK_H = 0.12;

/**
 * Turns a whole leg (thigh and shin together, knee angle unchanged) about the hip so that its
 * contact point (knee if kneeling, else the sole) lands on the floor.
 */
function swingLeg(rig: Rig, side: Side, sup: Supports[Side], floor: number, aim: Aim) {
  const B = rig.bones;
  const seg = side === 'Left' ? (['lThigh', 'lShin'] as const) : (['rThigh', 'rShin'] as const);
  const Hp = wp(B[side + 'UpLeg']);
  const K = wp(B[side + 'Leg']);
  const A = wp(B[side + 'Foot']);
  const thighDir = K.clone().sub(Hp).normalize();
  const shinDir = A.clone().sub(K).normalize();
  // the point that must touch, and how high its joint centre sits above the skin
  const P = sup.knee ? K : A;
  // how far the joint centre sits above that region's lowest skin point, right now
  // (kneeling: the lowest of knee and foot, so a foot hanging below the knee also ends on the mat)
  const lift = P.y - legContact(rig, side, sup);
  const v = P.clone().sub(Hp);
  const len = v.length();
  // out of reach: swing as far as the leg goes rather than leaving it where it was
  const dy = Math.max(-len * 0.995, Math.min(len * 0.995, floor + lift - Hp.y));
  const hz = new THREE.Vector3(v.x, 0, v.z);
  if (hz.lengthSq() < 1e-6) hz.set(0, 0, 1);
  hz.normalize().multiplyScalar(Math.sqrt(len * len - dy * dy));
  const target = hz.add(new THREE.Vector3(0, dy, 0)).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(v.normalize(), target);
  aim(seg[0], thighDir.applyQuaternion(q));
  // kneeling: the shin keeps lying back along the mat instead of turning with the thigh into it
  aim(seg[1], sup.knee ? shinDir : shinDir.applyQuaternion(q));
}

/**
 * Weight-bearing feet lie on the floor instead of following the shin (which would dig the toes
 * into the mat or lift them): standing, the foot points forward along the body; kneeling or lying
 * face down (knee also on the floor), it stretches back with the top of the foot on the mat.
 */
/** The front of the pelvis points at the floor (lying face down). */
function facingDown(rig: Rig) {
  const B = rig.bones;
  const lr = wp(B.LeftUpLeg).sub(wp(B.RightUpLeg));
  const up = wp(B.Spine).sub(wp(B.Hips));
  // …and the legs lie out behind it (not a squat or a fold, where the pelvis also tips forward)
  const thighsFlat = (['Left', 'Right'] as const).every((sd) => Math.abs(wp(B[sd + 'Leg']).sub(wp(B[sd + 'UpLeg'])).normalize().y) < 0.5);
  return thighsFlat && lr.cross(up).normalize().y < -0.5;
}

/** Rest (bind) local rotation of bones the solver turns only sometimes (toes), captured on first use. */
const restLocal = new WeakMap<THREE.Object3D, THREE.Quaternion>();
const rest = (b: THREE.Object3D) => {
  let q = restLocal.get(b);
  if (!q) restLocal.set(b, (q = b.quaternion.clone()));
  return q;
};
/** Turns a bone so that its own axis (+Y, along the bone) points along `dir` (world). */
function pointBone(bone: THREE.Object3D, dir: THREE.Vector3) {
  const wq = bone.getWorldQuaternion(new THREE.Quaternion());
  const cur = new THREE.Vector3(0, 1, 0).applyQuaternion(wq);
  const turn = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize());
  const parentQ = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(parentQ.invert().multiply(turn.multiply(wq)));
  bone.updateMatrixWorld(true);
}

/** How far a kneeling foot tips down from horizontal (as a slope) so its top rests on the mat. */
let KNEEL_DIP = 0.9;
export const setKneelDip = (v: number) => (KNEEL_DIP = v);

/** Per-solve facts about the exercise that the drawing cannot show (set by solve). */
/** `rise` is figure[26]: standing feet up on the balls of the feet, 0 (heels down) … 1 (high): calf raises. */
/** `chair`: sitting on a chair (chair yoga): the feet hold the pelvis at seat height and the hands never become supports. */
/** `ankle` is figure[27]: a lifted foot pointed (−) or flexed (+), degrees from square to the shin. */
const feetRule = { heelDown: false, pointed: false, held: false, openSeat: false, grounded: false, rise: 0, chair: false, ankle: 0 };

function placeFeet(rig: Rig, sup: Supports, aim: Aim, yaw: number) {
  const B = rig.bones;
  const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(UP, (-yaw * Math.PI) / 180);
  const prone = facingDown(rig);
  const down = new THREE.Vector3(0, -1, 0);
  for (const side of ['Left', 'Right'] as const) {
    const seg = side === 'Left' ? 'lFoot' : 'rFoot';
    const toe = B[`${side}ToeBase`];
    // toes in line with the foot unless a rule below bends them
    if (toe) {
      toe.quaternion.copy(rest(toe));
      toe.updateMatrixWorld(true);
    }
    if (!sup[side].foot) {
      // face down with the legs lifted (superman, swimming): toes pointed back, in line with the shin
      const shin = wp(B[side + 'Foot']).sub(wp(B[side + 'Leg'])).normalize();
      if (prone && Math.abs(shin.y) < 0.7) aim(seg, shin.add(new THREE.Vector3(0, -0.25, 0)).normalize());
      else if (feetRule.ankle) {
        // a lifted foot pointed or flexed (figure[27]): the toes turn from square to the shin
        // (90°) towards the shin's line (pointed) or back towards the knee (flexed)
        const axis = down.clone().cross(forward).normalize();
        aim(seg, shin.applyAxisAngle(axis, ((90 + feetRule.ankle) * Math.PI) / 180));
      }
      continue;
    }
    if (sup[side].knee) {
      const shin = wp(B[side + 'Foot']).sub(wp(B[side + 'Leg']));
      const back = new THREE.Vector3(shin.x, 0, shin.z);
      if (back.lengthSq() < 1e-6) back.copy(forward).negate();
      // kneeling (table, cat-cow, child): the top of the foot rests on the mat, toes pointed back.
      // The ankle sits a shin's thickness above the mat, so the foot points back and a little down
      aim(seg, back.normalize().add(new THREE.Vector3(0, -KNEEL_DIP, 0)).normalize());
      if (toe) {
        pointBone(toe, wp(toe).sub(wp(B[side + 'Foot'])).setY(0).normalize().add(new THREE.Vector3(0, -0.12, 0)).normalize());
      }
      continue;
    }
    const ankle = wp(B[side + 'Foot']);
    const shin = ankle.clone().sub(wp(B[side + 'Leg'])).normalize();
    const kneeAbove = wp(B[side + 'Leg']).y - ankle.y;
    const hipsAbove = wp(B.Hips).y - ankle.y;
    const flatDir = forward.clone().add(new THREE.Vector3(0, -0.2, 0)).normalize();
    if (feetRule.rise > 0 && Math.abs(shin.y) > 0.6) {
      // up on the balls of the feet (calf raise): the foot tips down from the ankle, the toes bend
      // back flat on the mat, and the body rises with it (the floor is measured from the soles)
      const tip = feetRule.rise * 0.6;
      aim(seg, forward.clone().multiplyScalar(Math.cos(tip)).add(new THREE.Vector3(0, -Math.sin(tip), 0)).normalize());
      if (toe) pointBone(toe, forward.clone().add(new THREE.Vector3(0, -0.06, 0)).normalize());
      continue;
    }
    // a leg reaching back with the knee off the floor (plank, push-up, mountain climber, the back
    // leg of a lunge, a down dog) stands on the ball of the foot: heel up, the foot about square to
    // the shin, the toes bent back flat on the mat. The steeper the shin, the lower the heel: a
    // standing leg is flat, a down dog is in between, so both feet of a pose never look different
    // just because one leg sits a degree past a threshold. Warriors and triangles keep the back heel down.
    // (face down held up on the hands or forearms, knees off the mat: a plank, however low, is on the toes)
    const reachingBack = !feetRule.heelDown && !feetRule.pointed && (kneeAbove > 0.1 || (prone && (hipsAbove > 0.2 || feetRule.held)));
    if (reachingBack) {
      const perp = down.clone().addScaledVector(shin, -down.dot(shin));
      if (perp.lengthSq() < 1e-6) perp.copy(down);
      const toesDir = perp.normalize().multiplyScalar(Math.cos(0.26)).addScaledVector(shin, Math.sin(0.26)).normalize();
      // both legs reaching back (down dog, plank): one heel height for both feet, from the legs' mean slope
      const slope = (sd: Side) => Math.abs(wp(B[sd + 'Foot']).sub(wp(B[sd + 'Leg'])).normalize().y);
      const both = sup.Left.foot && sup.Right.foot && !sup.Left.knee && !sup.Right.knee;
      const u = Math.max(0, Math.min(1, ((both ? (slope('Left') + slope('Right')) / 2 : Math.abs(shin.y)) - 0.5) / 0.35));
      const flatness = u * u * (3 - 2 * u);
      const footDir = toesDir.clone().lerp(flatDir, flatness).normalize();
      aim(seg, footDir);
      if (toe && flatness < 0.75) {
        // toes lie on the mat, pointing the way the foot points
        const flat = new THREE.Vector3(footDir.x, 0, footDir.z);
        if (flat.lengthSq() < 0.01) flat.copy(forward);
        const along = new THREE.Vector3(0, 1, 0).applyQuaternion(toe.getWorldQuaternion(new THREE.Quaternion()));
        pointBone(toe, along.lerp(flat.normalize().add(new THREE.Vector3(0, -0.08, 0)).normalize(), 1 - flatness / 0.75));
      }
    } else if (feetRule.pointed) {
      // a backbend face down with the thighs lifted (upward dog): the top of the foot presses the
      // mat, toes pointed back in line with the shin
      aim(seg, new THREE.Vector3(shin.x, 0, shin.z).normalize().add(new THREE.Vector3(0, -KNEEL_DIP, 0)).normalize());
      if (toe) pointBone(toe, wp(toe).sub(wp(B[side + 'Foot'])).setY(0).normalize().add(new THREE.Vector3(0, -0.12, 0)).normalize());
    } else if (Math.abs(shin.y) > 0.6 || feetRule.heelDown) {
      // standing, squatting, the back foot of a warrior: sole flat, toes ahead
      aim(seg, flatDir);
    } else if (prone) {
      // lying face down (superman, locust, cobra): the top of the foot on the mat, toes back
      aim(seg, new THREE.Vector3(shin.x, 0, shin.z).normalize().add(new THREE.Vector3(0, -0.15, 0)).normalize());
    } else if (feetRule.openSeat) {
      // sitting with the knees fallen open (bound angle, cross-legged): the feet rest on their
      // outer edges near the pelvis, toes forward and down, not standing up
      aim(seg, forward.clone().add(new THREE.Vector3(0, -0.35, 0)).normalize());
    } else {
      // leg along the floor: the foot stands up from the heel, toes to the ceiling
      aim(seg, new THREE.Vector3(0, 1, 0).addScaledVector(shin, 0.35).normalize());
    }
  }
}

/**
 * Arms hanging by the sides clear the hips and thighs: a real arm hangs a hand's breadth from the
 * leg, it never passes through it. Free arms whose hand ends up within ~5 cm of the thigh are opened
 * out to the side just enough.
 */
function clearThighs(rig: Rig, sup: Supports) {
  const B = rig.bones;
  const lat = wp(B.RightArm).sub(wp(B.LeftArm)).normalize();
  for (const side of ['Left', 'Right'] as const) {
    if (sup[side].hand) continue;
    const out = side === 'Right' ? lat : lat.clone().negate();
    for (let it = 0; it < 3; it++) {
      const hand = wp(B[`${side}Hand`]);
      const thigh = wp(B[`${side}UpLeg`]);
      const knee = wp(B[`${side}Leg`]);
      const ax = knee.clone().sub(thigh);
      const t = hand.clone().sub(thigh).dot(ax) / ax.lengthSq();
      if (t < -0.25 || t > 1.1) break;
      const near = thigh.clone().addScaledVector(ax, Math.max(0, Math.min(1, t)));
      const gap = hand.distanceTo(near) - 0.08;
      if (gap >= 0.05) break;
      const shoulder = wp(B[`${side}Arm`]);
      const arm = hand.clone().sub(shoulder);
      const axis = new THREE.Vector3().crossVectors(arm, out);
      if (axis.lengthSq() < 1e-8) break;
      twistBone(B[`${side}Arm`], axis.normalize(), (((0.05 - gap) / arm.length()) * 180) / Math.PI);
    }
  }
}

/**
 * A foot the rules turned into the mat (soles together lying down, a seated curl, a bridge on the
 * heels) tips up about the ankle, a few degrees at a time, until its skin is back on the floor.
 */
function liftFeet(rig: Rig, floor: number, aim: Aim) {
  const B = rig.bones;
  for (const side of ['Left', 'Right'] as const) {
    const seg = side === 'Left' ? 'lFoot' : 'rFoot';
    const reg = (side === 'Left' ? 'lFoot' : 'rFoot') as Region;
    const toe = B[`${side}ToeBase`];
    if (!toe) continue;
    for (let i = 0; i < 14; i++) {
      if (regionMin(rig, [reg])[reg] >= floor - 0.01) break;
      const d = wp(toe).sub(wp(B[`${side}Foot`])).normalize();
      const axis = new THREE.Vector3().crossVectors(d, UP);
      if (axis.lengthSq() < 1e-6) break;
      axis.normalize();
      let nd = d.clone().applyAxisAngle(axis, 0.09);
      if (nd.y < d.y) nd = d.clone().applyAxisAngle(axis, -0.09);
      aim(seg, nd);
    }
  }
}

function legContact(rig: Rig, side: Side, sup: Supports[Side]) {
  const p = side === 'Left' ? 'l' : 'r';
  const regions: Region[] = [];
  const B = rig.bones;
  // a straight leg lying along the floor touches it with the calf as well as the heel
  const along = sup.foot && Math.abs(wp(B[side + 'Foot']).sub(wp(B[side + 'UpLeg'])).normalize().y) < 0.3;
  if (sup.knee || along) regions.push((p + 'Knee') as Region);
  if (sup.foot) regions.push((p + 'Foot') as Region);
  const m = regionMin(rig, regions);
  // (the calf is soft: lying on it, it flattens a few centimetres so the bare heel touches too)
  if (along && !sup.knee) m[(p + 'Knee') as Region] += 0.045;
  return Math.min(...regions.map((r) => m[r]));
}

/**
 * Settles the legs that bear weight on one common floor. The floor is set by the support that
 * cannot come lower (a straight standing leg, the front foot of a lunge); supports that end up
 * below it are lifted: a kneeling knee by turning the thigh, a foot by bending the knee (two-bone
 * IK). Without the drawing's exact limb proportions, this is what keeps every support on the mat
 * instead of one touching and the others floating. Returns the floor, or null if no leg supports.
 */
function settleLegs(rig: Rig, sup: Supports, aim: Aim, seat: boolean, lying: boolean, headDown: boolean, forced?: number): number | null {
  const B = rig.bones;
  const sides = (['Left', 'Right'] as const).filter((sd) => sup[sd].knee || sup[sd].foot);
  // the rigid support sets the floor: the pelvis when sitting, else the leg that is lowest-reaching
  // rigid supports that cannot be lowered: the pelvis when sitting, back and head when lying
  const body: number[] = [];
  const bm = regionMin(rig, ['hips', 'back', 'head']);
  if (seat) body.push(bm.hips);
  if (lying) body.push(bm.back);
  if (headDown) body.push(bm.head);
  const bodyFloor = forced ?? (body.length ? Math.max(...body) : null);
  if (!sides.length) return bodyFloor;
  const floor = bodyFloor ?? Math.max(...sides.map((sd) => legContact(rig, sd, sup[sd])));
  for (const side of sides) {
    const gap = legContact(rig, side, sup[side]) - floor;
    if (Math.abs(gap) < 0.008 || (bodyFloor === null && gap > 0)) continue;
    // a straight leg moves as one piece from the hip; it never bends to reach the floor
    const kneeAngle = wp(B[side + 'Leg']).sub(wp(B[side + 'UpLeg'])).normalize().angleTo(wp(B[side + 'Foot']).sub(wp(B[side + 'Leg'])).normalize());
    if (gap > 0 || sup[side].knee || kneeAngle < 0.45) {
      // the whole leg swings about the hip (straight legs when sitting, kneeling thighs)
      swingLeg(rig, side, sup[side], floor, aim);
      continue;
    }
    const seg = side === 'Left' ? (['lThigh', 'lShin'] as const) : (['rThigh', 'rShin'] as const);
    const Hp = wp(B[side + 'UpLeg']);
    const K = wp(B[side + 'Leg']);
    const A = wp(B[side + 'Foot']);
    const a = Hp.distanceTo(K);
    {
      // standing foot: bend the knee until the sole is on the floor
      const b = K.distanceTo(A);
      const footReg = (side === 'Left' ? 'lFoot' : 'rFoot') as Region;
      const T = new THREE.Vector3(A.x, floor + (A.y - regionMin(rig, [footReg])[footReg]), A.z);
      const toT = T.clone().sub(Hp);
      const dist = Math.min(toT.length(), (a + b) * 0.999);
      const dirHT = toT.normalize();
      const cosA = (a * a + dist * dist - b * b) / (2 * a * dist);
      const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
      const pole = K.clone().sub(Hp);
      pole.addScaledVector(dirHT, -pole.dot(dirHT));
      if (pole.lengthSq() < 1e-6) pole.set(0, 0, 1);
      pole.normalize();
      const knee = Hp.clone().addScaledVector(dirHT, cosA * a).addScaledVector(pole, sinA * a);
      aim(seg[0], knee.clone().sub(Hp).normalize());
      aim(seg[1], Hp.clone().addScaledVector(dirHT, dist).sub(knee).normalize());
    }
  }
  return floor;
}

const wp = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3());

/** Turns a bone (and so everything it carries) about a world axis. */
function twistBone(bone: THREE.Object3D, axis: THREE.Vector3, deg: number) {
  if (!deg) return;
  const parentQ = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
  const worldQ = bone.getWorldQuaternion(new THREE.Quaternion());
  const r = new THREE.Quaternion().setFromAxisAngle(axis, (deg * Math.PI) / 180).multiply(worldQ);
  bone.quaternion.copy(parentQ.invert().multiply(r));
  bone.updateMatrixWorld(true);
}


const ALIVE_BONES = ['Spine', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'];
/** A slow, irregular wobble in −1…1 (two incommensurate sines): never repeats visibly. */
const wobble = (t: number, a: number, b: number, ph: number) => 0.62 * Math.sin(t * a + ph) + 0.38 * Math.sin(t * b + ph * 1.7);

/**
 * A filmed teacher is never perfectly still: the chest rises with each breath, the shoulders lift
 * a little, the head and free arms drift. Applied after the pose is solved (so supports stay
 * where the solver put them) and only to parts that touch nothing. Returns an undo for the frame.
 */
function alive(rig: Rig, sup: Supports, t: number, effort: number, floor: number): () => void {
  const B = rig.bones;
  const bones = ALIVE_BONES.map((n) => B[n]).filter(Boolean);
  const saved = bones.map((b) => b.quaternion.clone());
  const undo = () => {
    bones.forEach((b, i) => b.quaternion.copy(saved[i]));
    rig.root.updateMatrixWorld(true);
  };
  if (!B.Spine2 || !B.Neck || !B.LeftArm || !B.RightArm) return undo;
  // body axes from the skeleton itself, whatever the pose: lateral (left → right shoulder), along the spine, chest forward
  const lat = wp(B.RightArm).sub(wp(B.LeftArm)).normalize();
  const up = wp(B.Neck).sub(wp(B.Spine1 ?? B.Spine2)).normalize();
  const fwd = new THREE.Vector3().crossVectors(up, lat).normalize();

  // breathing: ~11 breaths a minute at rest, ~23 when working hard; inhale shorter than exhale
  const e = Math.max(0, Math.min(1, effort));
  const ph = (2 * Math.PI * t) / 5.4;
  const slow = 0.5 - 0.5 * Math.cos(ph - 0.35 * Math.sin(ph));
  const fast = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 2.6);
  const inhale = slow * (1 - e) + fast * e;
  const depth = 1 + 1.4 * e;

  const handsDown = sup.Left.hand || sup.Right.hand;
  const headDown = wp(B.Head).y - floor < 0.22;
  const together = wp(B.LeftHand).distanceTo(wp(B.RightHand)) < 0.16;
  if (!handsDown) {
    // chest opens, the neck takes it back so the gaze stays level
    twistBone(B.Spine2, lat, 1.5 * depth * inhale);
    if (!headDown) twistBone(B.Neck, lat, -1.1 * depth * inhale);
    // shoulders rise a touch on the in-breath
    for (const side of ['Left', 'Right'] as const) {
      const sh = B[`${side}Shoulder`];
      if (!sh) continue;
      const c = wp(B[`${side}Arm`]).sub(wp(sh));
      const axis = new THREE.Vector3().crossVectors(c, up);
      if (axis.lengthSq() > 1e-6) twistBone(sh, axis.normalize(), 1.6 * depth * inhale);
    }
    // standing or sitting tall, the trunk sways slightly over its base
    if (B.Spine && !headDown) {
      twistBone(B.Spine, fwd, 0.55 * wobble(t, 0.37, 0.61, 0.4));
      twistBone(B.Spine, lat, 0.4 * wobble(t, 0.29, 0.53, 2.1));
    }
  }
  if (!headDown) {
    // the head is never locked: small turns, nods and tilts
    twistBone(B.Head, up, 2.4 * wobble(t, 0.33, 0.57, 1.0));
    twistBone(B.Head, lat, 1.3 * wobble(t, 0.27, 0.47, 2.6));
    twistBone(B.Head, fwd, 0.9 * wobble(t, 0.21, 0.39, 4.2));
  }
  // free arms hang and move a little on their own (not when the hands hold each other)
  if (!together)
    for (const [side, ph0] of [['Left', 0.3], ['Right', 2.2]] as const) {
      if (sup[side].hand) continue;
      twistBone(B[`${side}Arm`], fwd, 1.1 * wobble(t, 0.41, 0.67, ph0));
      twistBone(B[`${side}Arm`], lat, 0.9 * wobble(t, 0.35, 0.59, ph0 + 1.3));
      if (B[`${side}ForeArm`]) twistBone(B[`${side}ForeArm`], lat, 1.4 * wobble(t, 0.47, 0.73, ph0 + 2.7));
    }
  rig.root.updateMatrixWorld(true);
  return undo;
}

/** How high the wrist joint sits above the mat with the palm flat on it (measured on the models). */
let WRIST_OVER_PALM = 0.035;
export const setWristOverPalm = (v: number) => (WRIST_OVER_PALM = v);

const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'] as const;

/** The hand's own frame in world space: along the fingers (wrist → middle knuckle) and out of the palm. */
function palmFrame(rig: Rig, side: Side) {
  const B = rig.bones;
  const H = wp(B[side + 'Hand']);
  const d = wp(B[side + 'HandMiddle1']).sub(H).normalize();
  // thumb side → little-finger side, the same anatomical way for both hands
  const across = wp(B[side + 'HandPinky1']).sub(wp(B[side + 'HandIndex1']));
  const n = new THREE.Vector3().crossVectors(across, d).multiplyScalar(side === 'Left' ? PALM_SIGN : -PALM_SIGN).normalize();
  return { d, n };
}
const PALM_SIGN = 1;

/** Turns a bone so that its frame (a, b) becomes (A, Bt): both pairs orthonormalised first. */
function alignFrame(bone: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, A: THREE.Vector3, Bt: THREE.Vector3) {
  const basis = (x: THREE.Vector3, y: THREE.Vector3) => {
    const X = x.clone().normalize();
    const Z = new THREE.Vector3().crossVectors(X, y).normalize();
    const Y = new THREE.Vector3().crossVectors(Z, X);
    return new THREE.Matrix4().makeBasis(X, Y, Z);
  };
  const from = basis(a, b);
  const to = basis(A, Bt);
  const r = new THREE.Quaternion().setFromRotationMatrix(to.multiply(from.transpose()));
  const parentQ = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
  const worldQ = bone.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(parentQ.invert().multiply(r.multiply(worldQ)));
  bone.updateMatrixWorld(true);
}

/**
 * A hand bearing weight lies the way a person puts it on the mat (Down Dog's teachers: tabletop,
 * plank, down dog): palm flat down, fingers long and a little spread, pointing the way the body
 * faces (towards the head on all fours, towards the feet with the hands behind), turned slightly
 * out. The forearm rolls (pronates) to get there, as a real one does, so the wrist doesn't twist;
 * then the arm reaches until the palm, not the wrist, is on the mat.
 */
/**
 * The model's fingers rest curled: each phalanx is laid along the palm instead, keeping its spread
 * (`dip` tips them a little towards the palm side, so pads touch the mat). Curls are added from here.
 */
function straightenFingers(rig: Rig, side: Side, dip = 0) {
  const B = rig.bones;
  const palm = palmFrame(rig, side);
  for (const fg of [...FINGERS, 'Thumb'] as const) {
    for (let j = 1; j <= 3; j++) {
      const bone = B[side + 'Hand' + fg + j];
      const next = B[side + 'Hand' + fg + (j + 1)] ?? null;
      if (!bone || !next) continue;
      const dir = wp(next).sub(wp(bone)).normalize();
      const flatDir = dir.clone().addScaledVector(palm.n, -dir.dot(palm.n)).addScaledVector(palm.n, dip).normalize();
      const r = new THREE.Quaternion().setFromUnitVectors(dir, flatDir);
      const parentQ = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
      const worldQ = bone.getWorldQuaternion(new THREE.Quaternion());
      bone.quaternion.copy(parentQ.invert().multiply(r.multiply(worldQ)));
      bone.updateMatrixWorld(true);
    }
  }
}

function plantHand(rig: Rig, side: Side, floor: number) {
  const B = rig.bones;
  const hand = B[side + 'Hand'];
  const fore = B[side + 'ForeArm'];
  const arm = B[side + 'Arm'];
  if (!hand || !fore || !arm || !B[side + 'HandMiddle1']) return;
  const reg = (side === 'Left' ? 'lHand' : 'rHand') as Region;
  const flat = (v: THREE.Vector3) => v.setY(0);
  // which way the fingers point
  const neck = wp(B.Neck);
  const hips = wp(B.Hips);
  const lr = wp(B.LeftUpLeg).sub(wp(B.RightUpLeg)).normalize();
  const frontDown = lr.clone().cross(wp(B.Spine).sub(hips)).normalize().y < 0;
  let F = flat(frontDown ? neck.clone().sub(hips) : hips.clone().sub(neck));
  if (F.lengthSq() < 0.01) F = flat(new THREE.Vector3().crossVectors(lr, UP));
  if (F.lengthSq() < 1e-6) return;
  F.normalize();
  // a little out to the hand's own side
  F.applyAxisAngle(UP, ((side === 'Left' ? 1 : -1) * Math.sign(new THREE.Vector3().crossVectors(F, lr).y || 1) * -12 * Math.PI) / 180);
  const N = new THREE.Vector3(0, -1, 0);
  for (let pass = 0; pass < 3; pass++) {
    // 1. roll the forearm about its own axis so the palm will come down without twisting the wrist
    const A = wp(hand).sub(wp(fore)).normalize();
    const straightN = N.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(F, A));
    const { n } = palmFrame(rig, side);
    const np = n.clone().addScaledVector(A, -n.dot(A));
    const tp = straightN.addScaledVector(A, -straightN.dot(A));
    if (pass === 0 && np.lengthSq() > 1e-6 && tp.lengthSq() > 1e-6) {
      const ang = Math.atan2(A.dot(new THREE.Vector3().crossVectors(np, tp)), np.dot(tp));
      // (only part of it: the rig has no twist bones, so a full roll would pinch the skin at the elbow;
      // the wrist takes the rest)
      twistBone(fore, A, Math.max(-45, Math.min(45, ((ang * 180) / Math.PI) * 0.5)));
    }
    // 2. the wrist bends the rest of the way: fingers forward, palm down
    const fr = palmFrame(rig, side);
    alignFrame(hand, fr.d, fr.n, F, N);
    straightenFingers(rig, side, -0.06);
    // 3. the palm, not the wrist, rests on the mat: the arm reaches up or down by the gap
    const gap = regionMin(rig, [reg])[reg] - floor;
    if (Math.abs(gap) < 0.006) break;
    const S = wp(arm);
    const E = wp(fore);
    const H = wp(hand);
    const a = S.distanceTo(E);
    const b = E.distanceTo(H);
    const T = H.clone().setY(H.y - gap);
    const toT = T.clone().sub(S);
    const dist = Math.min(toT.length(), (a + b) * 0.999);
    const dirST = toT.normalize();
    const cosA = Math.max(-1, Math.min(1, (a * a + dist * dist - b * b) / (2 * a * dist)));
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const pole = E.clone().sub(S);
    pole.addScaledVector(dirST, -pole.dot(dirST));
    if (pole.lengthSq() < 1e-6) break;
    pole.normalize();
    const elbow = S.clone().addScaledVector(dirST, cosA * a).addScaledVector(pole, sinA * a);
    pointBone(arm, elbow.clone().sub(S));
    pointBone(fore, S.clone().addScaledVector(dirST, dist).sub(elbow));
  }
  // the arm can't reach a flat palm to the mat (a fold, a triangle): the hand tips down from the
  // wrist until the finger pads touch, as a body that isn't that flexible does
  const gapNow = () => regionMin(rig, [reg])[reg] - floor;
  if (gapNow() > 0.012) {
    const tilt = (deg: number) => {
      const fr = palmFrame(rig, side);
      const axis = new THREE.Vector3().crossVectors(fr.d, fr.n).normalize();
      twistBone(hand, axis, deg);
    };
    let total = 0;
    for (let i = 0; i < 16 && gapNow() > 0.004 && total < 75; i++) {
      tilt(5);
      total += 5;
      if (gapNow() < -0.004) {
        tilt(-5);
        total -= 5;
        break;
      }
    }
  }
}
/** How much each phalanx bends when the hand closes: knuckle, middle and end joints. */
const CURL = [62, 95, 60];

/**
 * Wrist and fingers, which the drawings don't describe: figure[23] bends the wrist (+ = back of
 * the hand towards the forearm, as when the fingers are drawn back in a wrist stretch; − = palm
 * towards the forearm), figure[24] closes the fingers from 0 (open, flat) to 1 (fist). A hand that
 * is not given a value rests the way real hands do, softly curled; a hand bearing weight stays flat.
 */
function shapeHands(rig: Rig, f: Figure, sup: Supports) {
  const bend = f[23] ?? 0;
  for (const side of ['Left', 'Right'] as const) {
    const B = rig.bones;
    const hand = B[side + 'Hand'];
    const idx = B[side + 'HandIndex1'];
    const pinky = B[side + 'HandPinky1'];
    if (!hand || !idx || !pinky) continue;
    const flat = sup[side].hand;
    // fingers start from their rest shape every time (bends never pile up from one pose to the next)
    for (const fg of [...FINGERS, 'Thumb'] as const) {
      for (let j = 1; j <= 3; j++) {
        const bone = B[side + 'Hand' + fg + j];
        if (bone) bone.quaternion.copy(rest(bone));
      }
    }
    hand.updateMatrixWorld(true);
    if (flat) plantHand(rig, side, solvedFloor);
    // a free hand carries on the line of the forearm (a dropped wrist reads as a lifeless hand);
    // hanging by the side it softens a little towards the palm
    const foreDir = wp(hand).sub(wp(B[side + 'ForeArm'])).normalize();
    const raise = Math.acos(Math.max(-1, Math.min(1, -foreDir.y))); // 0 = hanging, π = overhead
    if (!flat) {
      const fr = palmFrame(rig, side);
      const n = fr.n.clone().addScaledVector(foreDir, -fr.n.dot(foreDir));
      if (n.lengthSq() > 1e-6) {
        const soften = raise < 0.8 ? 10 : 0;
        const along = foreDir.clone().applyAxisAngle(new THREE.Vector3().crossVectors(foreDir, n).normalize(), (-soften * Math.PI) / 180);
        alignFrame(hand, fr.d, fr.n, along, n.normalize());
      }
      straightenFingers(rig, side);
    }
    // how much the fingers close: given by the pose, else alive — long and active when the arm reaches
    // out or up (warriors, arms overhead), softly curled when it hangs or rests
    // (judged on the upper arm: a forearm resting forward on the knees is still a relaxed arm)
    const upper = wp(B[side + 'ForeArm']).sub(wp(B[side + 'Arm'])).normalize();
    const lift = Math.acos(Math.max(-1, Math.min(1, -upper.y)));
    const k = Math.max(0, Math.min(1, (lift - 0.9) / 0.6));
    const curl = flat ? 0 : (f[24] ?? 0.3 - 0.24 * k * k * (3 - 2 * k));
    // the knuckle line: across the hand, oriented the same way anatomically for both hands
    const across = () => (side === 'Right' ? wp(B[side + 'HandPinky1']).sub(wp(B[side + 'HandIndex1'])) : wp(B[side + 'HandIndex1']).sub(wp(B[side + 'HandPinky1']))).normalize();
    // (about the knuckle line, a negative turn closes towards the palm)
    if (bend && !flat) twistBone(hand, across(), bend);
    if (!curl) continue;
    // each finger a little more curled than the one before it, as relaxed hands are
    FINGERS.forEach((fg, i) => {
      const c = curl * [0.75, 1, 1.15, 1.3][i];
      for (let j = 1; j <= 3; j++) {
        const bone = B[side + 'Hand' + fg + j];
        if (bone) twistBone(bone, across(), -CURL[j - 1] * c);
      }
    });
    // the thumb folds in less and towards the palm
    for (let j = 2; j <= 3; j++) {
      const bone = B[side + 'HandThumb' + j];
      if (bone) twistBone(bone, across(), -35 * curl);
    }
    // a free hand lying by the body (locust, lying down) never sinks into the mat: it turns up at
    // the wrist until it rests on it
    if (!flat) {
      const reg = (side === 'Left' ? 'lHand' : 'rHand') as Region;
      for (let i = 0; i < 14 && regionMin(rig, [reg])[reg] < solvedFloor - 0.008; i++) {
        const fr = palmFrame(rig, side);
        // tip the fingers up, away from the floor, whichever way the palm faces
        const axis = new THREE.Vector3().crossVectors(fr.d, UP);
        if (axis.lengthSq() < 1e-6) break;
        twistBone(hand, axis.normalize(), 6);
      }
    }
  }
}

/**
 * Hands that bear weight in the pose (they touch the floor in the 2D drawing: plank, tabletop,
 * downward dog…) must touch the floor in 3D too. The 3D arm is a little shorter relative to the
 * legs than the flat figure's, so the hand would float: a two-bone IK bends the elbow, or
 * straightens the arm, until the wrist sits a palm's thickness above the floor.
 */
function groundHands(rig: Rig, floor: number, aim: Aim, sup: Supports, tips = true): { moved: boolean; short: number } {
  const B = rig.bones;
  let moved = false;
  let short = 0;
  for (const side of ['Left', 'Right'] as const) {
    if (!sup[side].hand) continue;
    const S = wp(B[`${side}Arm`]);
    const E = wp(B[`${side}ForeArm`]);
    const H = wp(B[`${side}Hand`]);
    const a = S.distanceTo(E);
    const b = E.distanceTo(H);
    // wrist a few cm above the floor: with the palm laid flat, the palm then rests on it
    const handReg = (side === 'Left' ? 'lHand' : 'rHand') as Region;
    // the wrist a palm's thickness above the mat: the hand is then laid flat on it (plantHand)
    void handReg;
    const T = new THREE.Vector3(H.x, floor + WRIST_OVER_PALM, H.z);
    // only hands that should be on the floor: close to it already, or hanging below the shoulder
    const toT = T.clone().sub(S);
    const need = toT.length();
    let sideShort = need - (a + b) * 0.97;
    const dist = Math.min(toT.length(), (a + b) * 0.999);
    const dirST = toT.normalize();
    // elbow angle from the law of cosines; bend in the plane of the current elbow
    const cosA = (a * a + dist * dist - b * b) / (2 * a * dist);
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const pole = E.clone().sub(S);
    pole.addScaledVector(dirST, -pole.dot(dirST));
    if (pole.lengthSq() < 1e-6) pole.set(0, 0, -1);
    pole.normalize();
    const elbow = S.clone().addScaledVector(dirST, cosA * a).addScaledVector(pole, sinA * a);
    const hand = S.clone().addScaledVector(dirST, dist);
    const seg = side === 'Left' ? (['lArm', 'lFore', 'lHand'] as const) : (['rArm', 'rFore', 'rHand'] as const);
    aim(seg[0], elbow.clone().sub(S).normalize());
    const fore = hand.clone().sub(elbow).normalize();
    aim(seg[1], fore);
    // palm flat on the mat, fingers pointing the way the forearm leans (or forward)
    const flat = new THREE.Vector3(fore.x, 0, fore.z);
    if (flat.lengthSq() < 0.01) flat.set(0, 0, 1);
    aim(seg[2], flat.normalize());
    if (tips && need > (a + b) * 0.999) {
      // too far for a flat palm (half moon, deep folds): the fingertips reach down to the mat,
      // turned just enough that they touch it without going through
      const down = new THREE.Vector3(0, -1, 0);
      const dirAt = (k: number) => flat.clone().multiplyScalar(1 - k).addScaledVector(down, k).normalize();
      const gapAt = (k: number) => {
        aim(seg[2], dirAt(k));
        return regionMin(rig, [handReg])[handReg] - floor;
      };
      let gap = gapAt(0.85);
      if (gap < 0) {
        let lo = 0;
        let hi = 0.85;
        for (let i = 0; i < 6; i++) {
          const k = (lo + hi) / 2;
          if (gapAt(k) < 0) hi = k;
          else lo = k;
        }
        gap = Math.max(0, gapAt(lo));
      }
      sideShort = gap;
    }
    short = Math.max(short, sideShort);
    moved = true;
  }
  return { moved, short };
}
const tmpV = new THREE.Vector3();

const box = new THREE.Box3();
const mb = new THREE.Box3();

export interface View3D {
  /** Body turn: 0 = profile (default), 90 = facing the camera (sideways movements). */
  yaw?: number;
  /** Camera orbit around the body in degrees: 0 = straight side view, + = towards the front. */
  orbit?: number;
  /** Camera tilt down in degrees (higher for floor work). */
  elev?: number;
  /** Show a wall right behind the back (wall sit). */
  wall?: boolean;
  /** Sitting on a chair (chair yoga): a chair is drawn under the pelvis, which the feet hold at seat height. */
  chair?: boolean;
  /** HIIT equipment drawn with the body: dumbbells in the hands, or a band (under the feet, between the hands, above the knees). */
  gear?: Gear;
  /** Seconds on a continuous clock: drives breathing and the small motions of a living body. */
  t?: number;
  /** 0…1 effort of the exercise: breathing gets faster and deeper. */
  effort?: number;
  /** Standing poses whose back heel stays on the mat (warriors, triangle, side angle, pyramid). */
  heelDown?: boolean;
  /** Kept for callers; every class is now drawn barefoot. */
  barefoot?: boolean;
  /** In a transition between two poses on the floor: the pelvis stays down. */
  grounded?: boolean;
  /** The supports change under the body here: the renderer lets it settle over a few tenths of a second. */
  settle?: boolean;
  /** Framing tighter than needed to fit the body (< 1: a closer shot), and an id that changes at each camera cut. */
  zoom?: number;
  shot?: number;
}

/** How far the back of the body reaches, along the direction it faces away from (world). */
function backMost(rig: Rig, back: THREE.Vector3, regions: Region[] = ['hips', 'back', 'head']) {
  let m = -Infinity;
  for (const { mesh, verts } of rig.contactVerts) {
    if (!mesh.visible) continue;
    for (const r of regions) {
      for (const i of verts[r] ?? []) {
        mesh.getVertexPosition(i, cv);
        cv.applyMatrix4(mesh.matrixWorld);
        m = Math.max(m, cv.dot(back));
      }
    }
  }
  return m;
}

/** Per-canvas camera state, so framing glides instead of jumping when the pose changes. */
const smooth = new WeakMap<CanvasRenderingContext2D, { d: number; t: THREE.Vector3 }>();

/** Posed bounds (skinned) in world space, into `box`. */
function measure(rig: Rig) {
  // on the sampled skin points (hands, feet, head, pelvis, back, legs: the body's extremes) rather
  // than every vertex: skinning all ~40k vertices of the subdivided body costs too much per frame
  box.makeEmpty();
  for (const { mesh, verts } of rig.contactVerts) {
    if (!mesh.visible) continue;
    mesh.updateMatrixWorld();
    for (const list of Object.values(verts)) {
      for (const i of list!) {
        mesh.getVertexPosition(i, cv);
        box.expandByPoint(cv.applyMatrix4(mesh.matrixWorld));
      }
    }
  }
  // a little margin for what the samples skip (hair, the outer side of a shoulder)
  // (not below: the lowest skin point is where the floor goes)
  box.min.x -= 0.03;
  box.min.z -= 0.03;
  box.max.addScalar(0.03);
  void mb;
}

/**
 * Poses the rig and settles it on the floor: weight-bearing legs share one floor (settleLegs),
 * weight-bearing hands reach it, tipping the torso down if the arms are too short to.
 */
let solvedFloor = 0;
/**
 * Seat height of each rig on the chair (buttocks above the floor), measured whenever both feet are
 * flat under the knees. Chair poses then keep the pelvis at that height: a lifted foot (seated
 * march, figure four) stays lifted instead of the body sinking to put it on the floor.
 */
const chairSeatH = new WeakMap<object, number>();
// (heels lifted — seated calf raises — never set the seat height: the knees rise instead; nor does a
// leg crossed or turned out, whose foot is off the floor however its angles read)
const feetUnderKnees = (f: Figure) => !((f[26] ?? 0) > 0) && !f[19] && !f[20] && !f[29] && [6, 8].every((i) => Math.abs(within(f[i], 90, -180, 180)) < 15 && Math.abs(within(f[i + 1], 0, -180, 180)) < 15);
function pinToChair(rig: Rig, f: Figure) {
  const butt = regionMin(rig, ['hips']).hips;
  if (feetUnderKnees(f)) chairSeatH.set(rig, butt - solvedFloor);
  else {
    const h = chairSeatH.get(rig);
    if (h !== undefined) solvedFloor = butt - h;
  }
}
type Solved = { q: THREE.Quaternion[]; root: THREE.Quaternion; floor: number; sup: Supports };
const solvedCache = new Map<string, Solved>();
/** For checks: forget solved poses, so the next solve of each pose runs again. */
export const clearSolveCache = () => solvedCache.clear();
/** Solving takes a few ms (skin measurements): reps loop through the same poses, so keep them. */
function solve(rig: Rig, f: Figure, breath: number, yaw: number, heelDown = false, grounded = false, onChair = false): Supports {
  const key = rig.root.uuid + '|' + yaw.toFixed(0) + '|' + breath.toFixed(1) + '|' + (heelDown ? 'H' : '') + (grounded ? 'G' : '') + (onChair ? 'C' : '') + f.map((x) => x.toFixed(0)).join(',');
  const hit = solvedCache.get(key);
  const bones = Object.values(rig.bones);
  if (hit) {
    rig.root.quaternion.copy(hit.root);
    bones.forEach((b, i) => b.quaternion.copy(hit.q[i]));
    rig.root.updateMatrixWorld(true);
    measure(rig);
    solvedFloor = hit.floor;
    return hit.sup;
  }
  feetRule.heelDown = heelDown;
  feetRule.grounded = grounded && !onChair;
  feetRule.chair = onChair;
  // (knees bent and fallen open: a straddle with long legs keeps its toes up)
  feetRule.rise = Math.max(0, Math.min(1, f[26] ?? 0));
  feetRule.ankle = f[27] ?? 0;
  // (not on a chair: there the feet stand flat under the knees whatever the thighs do)
  feetRule.openSeat = !onChair && (f[13] ?? 0) >= 40 && Math.abs(within(f[0], 180, -180, 180)) < 40 && Math.abs(within(f[6], f[7], -180, 180)) > 60;
  // chest lifted in a backbend over legs reaching back along the floor: upward dog, not a plank
  feetRule.pointed = (f[10] ?? 0) < -5 && f[0] > 100 && f[6] < -55 && f[8] < -55;
  const sup = solveNow(rig, f, breath, yaw);
  clearThighs(rig, sup);
  measure(rig);
  shapeHands(rig, f, sup);
  if (solvedCache.size > 400) solvedCache.delete(solvedCache.keys().next().value!);
  solvedCache.set(key, { q: bones.map((b) => b.quaternion.clone()), root: rig.root.quaternion.clone(), floor: solvedFloor, sup });
  return sup;
}


/** For checks: the pose the last solve settled on (after its corrections) and how many passes it took. */
let lastSolve: { fig: Figure; passes: number; seat?: boolean; lying?: boolean } = { fig: [], passes: 0 };

function solveNow(rig: Rig, f: Figure, breath: number, yaw: number): Supports {
  let fig = f;
  const sk2 = skeleton(f);
  // the pelvis low in the drawing (sitting, kneeling back, a deep squat): never a standing fold
  const seatedDrawing = Math.max(...Object.values(sk2).map((p) => p.y)) - sk2.hip.y < 25;
  let fixed: { supports: Supports; seat: boolean; lying: boolean; headDown: boolean } | undefined;
  let lifted = false;
  // hands put down by the solver (not by the drawing) only reach: the trunk never bends for them
  let handsAdded = false;
  for (let pass = 0; ; pass++) {
    lastSolve = { fig, passes: pass + 1 };
    const { aim, supports, seat, lying, headDown, reachOnly } = pose(rig, fig, breath, yaw, fixed);
    lastSolve.seat = seat;
    lastSolve.lying = lying;
    if (pass === 0 && reachOnly) handsAdded = true;
    fixed ??= { supports, seat, lying, headDown };
    feetRule.held = !lying && !seat && (supports.Left.hand || supports.Right.hand) && !supports.Left.knee && !supports.Right.knee;
    // feet flat first (the floor is measured from the soles), and again after the legs move
    placeFeet(rig, supports, aim, yaw);
    settleLegs(rig, supports, aim, seat, lying, headDown);
    placeFeet(rig, supports, aim, yaw);
    let legFloor = settleLegs(rig, supports, aim, seat, lying, headDown);
    placeFeet(rig, supports, aim, yaw);
    // pelvis, back and head cannot pass through the mat: if one dips below the floor the legs set,
    // the floor comes down to it and the legs settle again on that level
    if (legFloor !== null) {
      const bm = regionMin(rig, ['hips', 'back', 'head']);
      const low = Math.min(bm.hips, bm.back, bm.head);
      // on the feet only (folds, down dog, squats): the trunk straightens rather than the legs lifting
      const standing = !seat && !lying && (supports.Left.foot || supports.Right.foot) && !supports.Left.knee && !supports.Right.knee;
      if (standing && !seatedDrawing && low < legFloor - 0.02 && pass < 6) {
        // standing on the feet (deep folds): the head would go under the mat, so fold a little less
        const up = ((Math.asin(Math.min(1, (legFloor - low) / 0.55)) * 180) / Math.PI) * 1.1;
        const t = fig[0];
        fig = [t > 0 ? t + up : t - up, ...fig.slice(1)] as Figure;
        lifted = true;
        continue;
      }
      if (!standing && low < legFloor - 0.02) {
        legFloor = settleLegs(rig, supports, aim, seat, lying, headDown, low);
        placeFeet(rig, supports, aim, yaw);
      }
    }
    if (legFloor !== null) liftFeet(rig, legFloor, aim);
    measure(rig);
    // the floor is where the supports were settled; the mesh may dip a few mm into the mat
    // (soles, toes), which reads as contact, rather than lifting every other support off it
    solvedFloor = legFloor ?? box.min.y;
    // a knee or foot the drawing keeps off the floor but that ends up through the mat (plow,
    // pigeon's back leg, a wide jump) rests on it instead: it becomes a support and the legs settle again
    if (pass < 6 && fixed) {
      const lm = regionMin(rig, ['lKnee', 'rKnee', 'lFoot', 'rFoot']);
      let added = false;
      for (const [side, p] of [['Left', 'l'], ['Right', 'r']] as const) {
        const B = rig.bones;
        const bent = wp(B[side + 'Leg']).sub(wp(B[side + 'UpLeg'])).normalize().angleTo(wp(B[side + 'Foot']).sub(wp(B[side + 'Leg'])).normalize()) > 0.87;
        for (const part of ['knee', 'foot'] as const) {
          const reg = (p + (part === 'knee' ? 'Knee' : 'Foot')) as Region;
          // a straight leg lies on calf and heel: it rests on the foot, never on a kneeling knee
          const as = part === 'knee' && !bent ? 'foot' : part;
          // (a kneecap only counts when the knee itself is down there, not a shin standing on its foot)
          const kneeLow = part !== 'knee' || wp(B[side + 'Leg']).y < solvedFloor + 0.1;
          if (kneeLow && !fixed.supports[side][as] && lm[reg] < solvedFloor - 0.02) {
            fixed.supports[side][as] = true;
            added = true;
          }
        }
      }
      if (added) continue;
    }
    if (lying && pass < 3) {
      // the rig's neck lets a lying head drop below the back: raise it until it rests on the mat
      const m = regionMin(rig, ['head']);
      const dip = solvedFloor - m.head;
      if (dip > 0.02) {
        const up = ((Math.asin(Math.min(1, dip / 0.22)) * 180) / Math.PI) * 1.1;
        fig = [fig[0], fig[1] + (within(180, fig[1], -180, 180) >= 0 ? up : -up), ...fig.slice(2)] as Figure;
        continue;
      }
    }
    // hands that are not supports must not go through the mat either: stop them on it
    const hm = regionMin(rig, ['lHand', 'rHand']);
    // an arm hanging down with the hand just off the mat (dips, sitting, a deep squat) leans on it:
    // nobody holds a hand floating a few centimetres above the floor
    // (not on a chair: arms hanging beside it in a fold stay hanging)
    if (pass < 6 && fixed && legFloor !== null && !feetRule.chair) {
      let added = false;
      for (const [side, h] of [['Left', hm.lHand], ['Right', hm.rHand]] as const) {
        const hanging = wp(rig.bones[side + 'Arm']).y - wp(rig.bones[side + 'Hand']).y > 0.2;
        if (!fixed.supports[side].hand && hanging && h < solvedFloor + 0.06) {
          fixed.supports[side].hand = true;
          handsAdded = true;
          added = true;
        }
      }
      if (added) continue;
    }
    const stray = {
      Left: { hand: !supports.Left.hand && hm.lHand < solvedFloor - 0.015, knee: false, foot: false },
      Right: { hand: !supports.Right.hand && hm.rHand < solvedFloor - 0.015, knee: false, foot: false },
    };
    if (stray.Left.hand || stray.Right.hand) {
      groundHands(rig, solvedFloor, aim, stray);
      measure(rig);
    }
    if (!supports.Left.hand && !supports.Right.hand) return supports;
    // sitting on a chair: the body never tips over its feet towards the hands (plank, dog, folds)
    if (feetRule.chair) {
      groundHands(rig, solvedFloor, aim, supports);
      measure(rig);
      return supports;
    }
    const legless = legFloor === null;
    // hands and feet on the floor with both legs reaching back (down dog, bear): palms stay flat
    // and the feet walk back a little if the arms are short, lowering hips and shoulders
    const t = fig[0];
    const back = (th: number) => within(th, 0, -180, 180) * Math.sign(t) < -10;
    const dogLike = Math.abs(within(t, 0, -180, 180)) < 80 && !seat && !lying && supports.Left.foot && supports.Right.foot && !supports.Left.knee && !supports.Right.knee && back(fig[6]) && back(fig[8]);
    // plank and push-ups (hands and balls of the feet down, body roughly level): when the arms fall
    // short, the whole body tilts as one straight line about the feet until the palms are flat, the
    // way someone lowers into a plank, instead of the hands reaching down on their fingertips
    // (one foot is enough: mountain climbers and knee drives keep the other knee under the chest)
    const plankLike = !dogLike && !seat && !lying && supports.Left.hand && supports.Right.hand && (supports.Left.foot || supports.Right.foot) && !supports.Left.knee && !supports.Right.knee && Math.abs(within(t, 0, -180, 180)) > 55 && Math.abs(within(t, 0, -180, 180)) < 135;
    const { moved, short } = groundHands(rig, solvedFloor, aim, supports, !plankLike && (!dogLike || Math.abs(within(fig[6], f[6], -180, 180)) >= 13));
    if (moved) measure(rig);
    // only the hands on the floor (arm balances): the floor is where the palms are
    if (legless) {
      const h = regionMin(rig, ['lHand', 'rHand']);
      solvedFloor = Math.min(supports.Left.hand ? h.lHand : Infinity, supports.Right.hand ? h.rHand : Infinity);
      return supports;
    }
    if (plankLike && short >= 0.01 && pass < 8 && !handsAdded && !lifted) {
      const tip = Math.min(12, ((short / 1.3) * 180) / Math.PI);
      const sg = t > 0 ? -tip : tip;
      fig = [fig[0] + sg, fig[1] + sg, ...fig.slice(2, 6), fig[6] + sg, fig[7] + sg, fig[8] + sg, fig[9] + sg, ...fig.slice(10)] as Figure;
      continue;
    }
    if (short < 0.01 || pass >= 8 || headDown || lifted || handsAdded) return supports;
    // (at most ~14° further back in all: a down dog keeps its hips high and its head off the mat;
    // what the arms still miss, the palms reach by pressing the heels of the hands down)
    if (dogLike && Math.abs(within(fig[6], f[6], -180, 180)) < 14 && regionMin(rig, ['head']).head > solvedFloor + 0.15) {
      const th = (Math.abs(within(fig[6], 0, -180, 180)) * Math.PI) / 180;
      const d = Math.min(14 - Math.abs(within(fig[6], f[6], -180, 180)), ((short / (0.85 * Math.max(0.35, Math.sin(th)))) * 180) / Math.PI);
      const sg = t > 0 ? -d : d;
      fig = [...fig.slice(0, 6), fig[6] + sg, fig[7] + sg, fig[8] + sg, fig[9] + sg, ...fig.slice(10)] as Figure;
      continue;
    }
    if (dogLike) return supports;
    // folding further would put the head on the mat: the hands stay as close as they got
    if (regionMin(rig, ['head']).head < solvedFloor + 0.12) return supports;
    // sitting on the mat in the drawing (a seated twist with a hand behind): the trunk never folds
    // forward to bring a hand down; the arm reaches as far as it goes
    if (seatedDrawing) return supports;
    // turn the trunk towards the floor (towards 0° = pointing down) to lower the shoulders, but never
    // past straight down (a trunk folded beyond that would point back between the legs) and at most
    // 15° deeper than drawn: past that the hands reach on their fingertips, as a stiffer body does
    const budget = 15 - Math.abs(within(fig[0], f[0], -180, 180));
    const tip = Math.min(((short / 0.45) * 180) / Math.PI, Math.abs(t), budget);
    if (tip < 0.5) return supports;
    fig = [t > 0 ? t - tip : t + tip, fig[1] + (t > 0 ? -tip : tip), ...fig.slice(2)] as Figure;
  }
}

/**
 * For checks: how hands and feet sit after solving. Per side: pitch of the foot (ankle → ball) and
 * of the toes against the floor (degrees, + = pointing up), ball and ankle heights, and how far the
 * hand is from the side of the thigh (negative = inside it).
 */
export function inspectLimbs(f: Figure, model: RigName = 'female', yaw = 0, heelDown = false, breath = 0, grounded = false, onChair = false) {
  const rig = rigs.get(model);
  if (!rig) return null;
  const sup = solve(rig, f, breath, yaw, heelDown, grounded, onChair);
  const B = rig.bones;
  const pitch = (v: THREE.Vector3) => Math.round((Math.asin(Math.max(-1, Math.min(1, v.clone().normalize().y))) * 180) / Math.PI);
  const out: Record<string, unknown> = { supports: sup };
  for (const side of ['Left', 'Right'] as const) {
    const ankle = wp(B[`${side}Foot`]);
    const ball = wp(B[`${side}ToeBase`]);
    const toeDir = new THREE.Vector3(0, 1, 0).applyQuaternion(B[`${side}ToeBase`].getWorldQuaternion(new THREE.Quaternion()));
    const hand = wp(B[`${side}Hand`]);
    const thigh = wp(B[`${side}UpLeg`]);
    const knee = wp(B[`${side}Leg`]);
    // distance from the hand to the thigh's axis, minus a thigh radius of ~8 cm
    const ax = knee.clone().sub(thigh);
    const tt = Math.max(0, Math.min(1, hand.clone().sub(thigh).dot(ax) / ax.lengthSq()));
    const near = thigh.clone().addScaledVector(ax, tt);
    out[side] = { foot: pitch(ball.clone().sub(ankle)), toes: pitch(toeDir), ballH: +(ball.y - solvedFloor).toFixed(3), ankleH: +(ankle.y - solvedFloor).toFixed(3), handToThighCm: Math.round((hand.distanceTo(near) - 0.08) * 100) };
  }
  // the trunk: pitch of each piece (degrees above horizontal), head height above the mat
  const seg = (a: string, b: string) => pitch(wp(B[b]).sub(wp(B[a])));
  out.trunk = { pelvis: seg('Hips', 'Spine'), lumbar: seg('Spine', 'Spine1'), chest: seg('Spine1', 'Spine2'), upper: seg('Spine2', 'Neck'), headH: +(wp(B.Head).y - solvedFloor).toFixed(2), hipsH: +(wp(B.Hips).y - solvedFloor).toFixed(2), arm: seg('LeftArm', 'LeftHand'), solved: lastSolve.fig.slice(0, 11).map((x) => Math.round(x)), passes: lastSolve.passes, seat: lastSolve.seat, lying: lastSolve.lying };
  return out;
}

/** For checks: poses a figure and returns the world position of the named bones (metres, floor at 0). */
export function inspectBones(f: Figure, model: RigName = 'female', yaw = 0, names: string[] = []): Record<string, number[]> | null {
  const rig = rigs.get(model);
  if (!rig) return null;
  solve(rig, f, 0, yaw);
  const out: Record<string, number[]> = {};
  for (const n of names) {
    const p = wp(rig.bones[n]);
    out[n] = [p.x, p.y - solvedFloor, p.z].map((v) => +v.toFixed(2));
  }
  return out;
}

const REGIONS: Record<string, RegExp> = REGION_BONES;

/**
 * For checks: poses a figure and returns, for each body region, the height of its lowest
 * vertex above the floor (metres). A region that should rest on the mat must be ~0.
 */
export function inspectContacts(f: Figure, model: RigName = 'female', yaw = 0, onChair = false): { heights: Record<string, number>; supports: string[] } | null {
  const rig = rigs.get(model);
  if (!rig) return null;
  const sup = solve(rig, f, 0, yaw, false, false, onChair);
  const ground = solvedFloor;
  const out: Record<string, number> = {};
  const v = new THREE.Vector3();
  for (const m of rig.meshes) {
    if (!/body|base/i.test(m.name) && !/shoes|suit/i.test(m.name)) continue;
    const pos = m.geometry.attributes.position;
    const idx = m.geometry.attributes.skinIndex;
    const wts = m.geometry.attributes.skinWeight;
    for (let i = 0; i < pos.count; i += 2) {
      // region of the bone with the largest weight
      let best = 0;
      let bone = 0;
      for (let k = 0; k < 4; k++) if (wts.getComponent(i, k) > best) [best, bone] = [wts.getComponent(i, k), idx.getComponent(i, k)];
      const name = m.skeleton.bones[bone].name.replace(/^mixamorig:?/, '');
      const region = Object.keys(REGIONS).find((r) => REGIONS[r].test(name));
      if (!region) continue;
      m.getVertexPosition(i, v);
      v.applyMatrix4(m.matrixWorld);
      out[region] = Math.min(out[region] ?? Infinity, v.y - ground);
    }
  }
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 100) / 100;
  const supports: string[] = [];
  for (const sd of ['Left', 'Right'] as const) {
    const p = sd === 'Left' ? 'l' : 'r';
    if (sup[sd].hand) supports.push(p + 'Hand');
    if (sup[sd].knee) supports.push(p + 'Knee');
    if (sup[sd].foot) supports.push(p + 'Foot');
  }
  return { heights: out, supports };
}


/**
 * Continuity for a moving figure (one state per canvas). The solver poses every frame from scratch
 * and some of its choices switch at a threshold (a hand becomes a support, the floor is re-measured),
 * which shows as pops. Here the bones ease towards each solved pose (a few hundredths of a second
 * behind: invisible as lag, but no frame-to-frame jumps), the floor height eases too, and the mat is
 * held under the supports instead of being re-centred on the body's bounding box every frame, so
 * planted feet don't slide over it when the arms move.
 */
type Motion = { shot?: number; ts: number; dt: number; snap: boolean; model: RigName; q: THREE.Quaternion[]; root: THREE.Quaternion; ground: number; planted: Record<string, THREE.Vector3>; stage: THREE.Vector3; camOff: THREE.Vector3; d: number };
const motions = new WeakMap<CanvasRenderingContext2D, Motion>();
const POSE_TAU = 0.07;
const FLOOR_TAU = 0.1;

/** Where each support touches the mat now (horizontal position), keyed by side and part. */
function plantedPoints(rig: Rig, sup: Supports): Record<string, THREE.Vector3> {
  const out: Record<string, THREE.Vector3> = {};
  const bone = { foot: 'Foot', knee: 'Leg', hand: 'Hand' } as const;
  for (const side of ['Left', 'Right'] as const)
    for (const part of ['foot', 'knee', 'hand'] as const)
      if (sup[side][part]) {
        const p = wp(rig.bones[`${side}${bone[part]}`]);
        p.y = 0;
        out[`${side}.${part}`] = p;
      }
  return out;
}

function follow(ctx: CanvasRenderingContext2D, rig: Rig, model: RigName, sup: Supports, slow = false): Motion {
  const now = performance.now();
  const bones = Object.values(rig.bones);
  const centreXZ = () => new THREE.Vector3((box.min.x + box.max.x) / 2, 0, (box.min.z + box.max.z) / 2);
  let m = motions.get(ctx);
  if (!m || m.model !== model || now - m.ts > 400) {
    // first frame, another instructor, or the canvas was idle (tab hidden, seek): start from this pose
    m = { ts: now, dt: 0, snap: true, model, q: bones.map((b) => b.quaternion.clone()), root: rig.root.quaternion.clone(), ground: solvedFloor, planted: plantedPoints(rig, sup), stage: centreXZ(), camOff: new THREE.Vector3(), d: 0 };
    motions.set(ctx, m);
    return m;
  }
  m.dt = Math.min(0.1, (now - m.ts) / 1000);
  m.ts = now;
  m.snap = false;
  // moving between two poses on the floor the supports change under the body (sitting back from
  // all fours, lying down from sitting): it settles over a few tenths of a second, never in a frame
  const a = 1 - Math.exp(-m.dt / (slow ? 0.16 : POSE_TAU));
  bones.forEach((b, i) => {
    m!.q[i].slerp(b.quaternion, a);
    b.quaternion.copy(m!.q[i]);
  });
  m.root.slerp(rig.root.quaternion, a);
  rig.root.quaternion.copy(m.root);
  rig.root.updateMatrixWorld(true);
  measure(rig);
  m.ground += (solvedFloor - m.ground) * (1 - Math.exp(-m.dt / (slow ? 0.35 : FLOOR_TAU)));
  // Planted hands and feet stay put on the mat. The skeleton is solved around a fixed pelvis, so
  // when a squat lowers the hips it is the feet that move in the solver's frame: the mat moves with
  // whatever stayed planted since the last frame. A support that just landed or lifted moves nothing.
  const now2 = plantedPoints(rig, sup);
  const shift = new THREE.Vector3();
  let n = 0;
  for (const [k, p] of Object.entries(now2))
    if (m.planted[k]) {
      shift.add(p.clone().sub(m.planted[k]));
      n++;
    }
  if (n) m.stage.addScaledVector(shift, 1 / n);
  m.planted = now2;
  // keep the body on the mat: if it has drifted well off its centre (after many steps), glide back slowly
  const off = centreXZ().sub(m.stage);
  const far = off.length() - 0.4;
  if (far > 0) m.stage.addScaledVector(off.normalize(), far * (1 - Math.exp(-m.dt / 1.5)));
  return m;
}

export function drawFigure3D(ctx: CanvasRenderingContext2D, f: Figure, w: number, h: number, model: FigureModel, breath = 0, floorAt = 0.84, view: View3D = {}): boolean {
  const r = getRenderer();
  // every class is taught barefoot: the bare feet are modelled far better than the trainers
  const name: RigName = `${model}-barefoot`;
  const rig = rigs.get(name);
  if (!r || !rig) {
    load(name);
    return false;
  }
  scene.add(rig.root);
  for (const other of rigs.values()) if (other !== rig) scene.remove(other.root);
  // with a clock the breath is drawn by the living-body layer; the solve uses the same neutral chest as still pictures
  const live = view.t !== undefined;
  const sup = solve(rig, f, live ? 0 : breath, view.yaw ?? 0, !!view.heelDown, !!view.grounded && !view.chair, !!view.chair);
  if (view.chair) pinToChair(rig, f);
  // a moving figure keeps a memory of the last frame: pose, floor and room move continuously
  const mo = live ? follow(ctx, rig, name, sup, !!(view.grounded || view.settle)) : null;
  const ground = mo ? mo.ground : solvedFloor;
  contact.scale.set(Math.max(0.5, box.max.x - box.min.x) * 1.1, Math.max(0.5, box.max.z - box.min.z) * 1.1, 1);
  const centre = new THREE.Vector3((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2);
  // the floor and mat sit under the body: still images centre them, a moving body keeps them still under its supports
  const sx = mo ? mo.stage.x : centre.x;
  const sz = mo ? mo.stage.z : centre.z;
  stage.position.set(sx, ground, sz);
  key.target.position.set(sx, ground, sz);
  key.position.set(sx - 2.5, ground + 4.5, sz + 2.2);
  wall.visible = !!view.wall;
  if (view.wall) {
    // the wall touches what leans on it: the back when sitting against it (wall sit), the backs of
    // the legs when lying with the legs up it (legs up the wall), its face at their furthest point
    const lyingDown = regionMin(rig, ['back']).back - ground < 0.15;
    const back = new THREE.Vector3(0, 0, lyingDown ? 1 : -1).applyAxisAngle(UP, (-(view.yaw ?? 0) * Math.PI) / 180);
    const at = backMost(rig, back, lyingDown ? ['lKnee', 'rKnee', 'lFoot', 'rFoot', 'hips'] : undefined) + 0.04 + 0.002;
    wall.position.set(centre.x, ground + 1.3, centre.z).addScaledVector(back, at - centre.clone().dot(back));
    wall.rotation.y = (-(view.yaw ?? 0) * Math.PI) / 180;
  }
  chair.visible = !!view.chair;
  if (view.chair) {
    // the seat touches the underside of the buttocks (capped at a normal chair height, so a body
    // rising out of it never lifts it), centred a little behind the hip joints so its front edge
    // meets mid-thigh and the backrest stands behind the back, turned with the body
    const hips = wp(rig.bones.Hips);
    // (pinned seat: the same height in every chair pose, see pinToChair)
    const seatH = chairSeatH.get(rig);
    const top = Math.max(ground + 0.3, Math.min(seatH !== undefined ? ground + seatH : regionMin(rig, ['hips']).hips, ground + 0.52));
    const ry = (-(view.yaw ?? 0) * Math.PI) / 180;
    const back = new THREE.Vector3(0, 0, -1).applyAxisAngle(UP, ry);
    chair.position.set(hips.x, ground, hips.z).addScaledVector(back, 0.05);
    chair.rotation.y = ry;
    // (the chair group stands on the floor: its parts are placed by height above it)
    const h = top - ground;
    const legH = h - CHAIR.seat;
    chairSeat.position.y = h - CHAIR.seat / 2;
    for (const leg of chairLegs) {
      leg.scale.y = legH;
      leg.position.y = legH / 2;
    }
    chairBack.position.y = h;
  }

  placeGear(rig, view.gear, view.yaw ?? 0);

  // camera on a sphere around the body: orbit 0 looks along +X (right side, forward = screen-right),
  // elevation tilts it down like a camera on a tripod above chest height
  // a wall at the feet (legs up the wall) would hide the body from the usual front-side cameras:
  // look from the head side instead
  const wallAtFeet = !!view.wall && regionMin(rig, ['back']).back - ground < 0.15;
  const a = ((wallAtFeet ? -Math.abs(view.orbit ?? 0) - 20 : (view.orbit ?? 0)) * Math.PI) / 180;
  const e = ((view.elev ?? 10) * Math.PI) / 180;
  const fwd = new THREE.Vector3(Math.cos(a) * Math.cos(e), -Math.sin(e), -Math.sin(a) * Math.cos(e));
  const right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd);

  // The body must fit in the band above the floor line (6%…floorAt of the height) and 86% of the
  // width; the distance that achieves this follows from each corner of its bounding box.
  camera.aspect = w / h;
  const tanV = Math.tan(((camera.fov / 2) * Math.PI) / 180);
  const tanH = tanV * camera.aspect;
  const band = floorAt - 0.06;
  let d = 0;
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const p = tmpV.set(x, y, z).sub(centre);
    const f = p.dot(fwd);
    d = Math.max(d, f + Math.abs(p.dot(right)) / (tanH * 0.86), f + Math.abs(p.dot(up)) / (tanV * band));
  }
  // never closer than for a 1.2 m figure, so compact poses (child's pose) aren't blown up
  d = Math.max(d, 0.6 / (tanV * band) + 0.3);
  // closer shots frame the body tighter (they may crop it, as a close shot does)
  d *= Math.max(0.5, Math.min(1, view.zoom ?? 1));
  let st: { d: number; t: THREE.Vector3 };
  if (mo) {
    // a tripod in the room: it moves with the floor, never with an arm or a leg, and only reframes
    // slowly when the body changes level (standing ↔ lying); it backs away quickly if the body would leave the frame
    const off = centre.clone().sub(stage.position);
    // a cut to another shot jumps straight to its framing, like a film edit
    const cut = view.shot !== undefined && mo.shot !== undefined && view.shot !== mo.shot;
    mo.shot = view.shot;
    if (mo.snap || cut) {
      mo.camOff.copy(off);
      mo.d = d;
    } else {
      mo.camOff.lerp(off, 1 - Math.exp(-mo.dt / 1.1));
      mo.d += (d - mo.d) * (1 - Math.exp(-mo.dt / (d > mo.d * 1.04 ? 0.25 : 1.1)));
    }
    st = { d: mo.d, t: stage.position.clone().add(mo.camOff) };
  } else {
    const s = smooth.get(ctx);
    if (s && Math.abs(s.d - d) < 3) {
      s.d += (d - s.d) * 0.12;
      s.t.lerp(centre, 0.12);
    } else smooth.set(ctx, { d, t: centre.clone() });
    st = smooth.get(ctx)!;
  }
  // a closer shot crops like a camera operator does: the legs go, never the face — the aim rises until
  // the top of the body sits just inside the frame (Down Dog's close shots keep the head with room above)
  let lift = 0;
  if ((view.zoom ?? 1) < 0.98) {
    let top = 0;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) top = Math.max(top, tmpV.set(x, y, z).sub(centre).dot(up));
    lift = Math.max(0, top - 0.8 * tanV * band * st.d);
  }
  const aim = st.t.clone().addScaledVector(up, lift);
  camera.position.copy(aim).addScaledVector(fwd, -st.d);
  camera.up.copy(UP);
  camera.lookAt(aim);
  // shift the picture so the body sits in its band, leaving the floor below for subtitles
  const shift = (h * (0.06 + floorAt)) / 2 - h / 2;
  camera.setViewOffset(w, h, 0, -shift, w, h);
  camera.updateProjectionMatrix();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  const size = r.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h || r.getPixelRatio() !== dpr) {
    r.setPixelRatio(dpr);
    r.setSize(w, h, false);
  }
  const undo = live ? alive(rig, sup, view.t!, view.effort ?? 0.3, ground) : null;
  r.render(scene, camera);
  undo?.();
  ctx.drawImage(r.domElement, 0, 0, pw, ph, 0, 0, w, h);
  return true;
}


/**
 * For checks: anatomy of the solved pose. Lists what a real body cannot do: elbows or knees
 * folded past their range, knees bent backwards, the hip stretched far behind the trunk, a hand,
 * foot, elbow or knee inside the trunk. Each entry is a short code with the measured value.
 */
export function inspectAnatomy(f: Figure, model: RigName = 'female', yaw = 0, onChair = false): string[] | null {
  const rig = rigs.get(model);
  if (!rig) return null;
  solve(rig, f, 0, yaw, false, false, onChair);
  const B = rig.bones;
  const out: string[] = [];
  const deg = (r: number) => Math.round((r * 180) / Math.PI);
  const hips = wp(B.Hips);
  const neck = wp(B.Neck);
  const up = neck.clone().sub(hips).normalize();
  const lr = wp(B.LeftUpLeg).sub(wp(B.RightUpLeg)).normalize();
  const front = lr.clone().cross(up).normalize();
  // distance from a point to the trunk axis (hips → neck), and how far along it the point falls
  const toTrunk = (p: THREE.Vector3) => {
    const v = p.clone().sub(hips);
    const len = neck.distanceTo(hips);
    const t = Math.max(0, Math.min(len, v.dot(up)));
    return { d: v.sub(up.clone().multiplyScalar(t)).length(), t: t / len };
  };
  for (const side of ['Left', 'Right'] as const) {
    const s = side[0];
    const sh = wp(B[side + 'Arm']);
    const el = wp(B[side + 'ForeArm']);
    const ha = wp(B[side + 'Hand']);
    const elbow = el.clone().sub(sh).normalize().angleTo(ha.clone().sub(el).normalize());
    if (deg(elbow) > 155) out.push(`${s}Elbow>${deg(elbow)}`);
    const hp = wp(B[side + 'UpLeg']);
    const kn = wp(B[side + 'Leg']);
    const an = wp(B[side + 'Foot']);
    const thigh = kn.clone().sub(hp).normalize();
    const shin = an.clone().sub(kn).normalize();
    const knee = thigh.angleTo(shin);
    if (deg(knee) > 170) out.push(`${s}Knee>${deg(knee)}`);
    // the knee only folds backwards: the shin must not swing towards the front of the thigh
    // the kneecap faces the front of the thigh: perpendicular to it, about the hip's left-right axis
    const kneeFront = thigh.clone().cross(lr).normalize();
    if (deg(knee) > 25 && shin.dot(kneeFront) > 0.5) out.push(`${s}KneeBackwards${shin.dot(kneeFront).toFixed(2)}`);
    // hip extension: thigh behind the trunk line by more than ~50°
    const down = up.clone().negate();
    // measured in the side plane only (a leg opened sideways is not extended)
    const ext = thigh.dot(front) < 0 ? deg(Math.atan2(-thigh.dot(front), thigh.dot(down))) : 0;
    // (past ~150° the thigh runs along the trunk: that is a deep fold, i.e. flexion)
    if (ext > 72 && ext < 150) out.push(`${s}HipExt${ext}`);
    for (const [name, p, lim] of [['Hand', ha, 0.07], ['Elbow', el, 0.08], ['Foot', an, 0.08], ['Knee', kn, 0.09]] as const) {
      const { d, t } = toTrunk(p);
      if (t > 0.08 && t < 0.92 && d < lim) out.push(`${s}${name}InTrunk${d.toFixed(2)}`);
    }
  }
  return out;
}

/** Where a hand grips: between the wrist and the knuckles. */
const grip = (rig: Rig, side: 'Left' | 'Right') => {
  const B = rig.bones;
  const knuckle = B[`${side}HandMiddle1`] ?? B[`${side}Hand`];
  return wp(B[`${side}Hand`]).lerp(wp(knuckle), 0.7);
};
const stretch = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = b.clone().sub(a);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(1, Math.max(0.01, d.length()), 1);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.visible = true;
};
function placeGear(rig: Rig, gear: Gear | undefined, yaw: number) {
  for (const db of dumbbells) db.visible = gear === 'dumbbells';
  for (const b of bandParts) b.visible = false;
  if (!gear) return;
  const B = rig.bones;
  // the body's left-right axis (profile at yaw 0: the body faces +X, its sides along Z)
  const side = new THREE.Vector3(0, 0, 1).applyAxisAngle(UP, (-yaw * Math.PI) / 180);
  if (gear === 'dumbbells') {
    (['Left', 'Right'] as const).forEach((s, i) => {
      const at = grip(rig, s);
      const fore = at.clone().sub(wp(B[`${s}ForeArm`])).normalize();
      // the handle lies across the palm: the body's side axis, square to the forearm
      const axis = side.clone().addScaledVector(fore, -side.dot(fore));
      if (axis.lengthSq() < 1e-4) axis.copy(fore).cross(UP);
      dumbbells[i].position.copy(at);
      dumbbells[i].quaternion.setFromUnitVectors(UP, axis.normalize());
    });
    return;
  }
  const foot = (s: 'Left' | 'Right') => wp(B[`${s}Foot`]).lerp(wp(B[`${s}ToeBase`] ?? B[`${s}Foot`]), 0.5).setY(Math.min(wp(B[`${s}Foot`]).y, wp(B[`${s}ToeBase`] ?? B[`${s}Foot`]).y) + 0.01);
  if (gear === 'bandFeet') {
    stretch(bandParts[0], grip(rig, 'Left'), foot('Left'));
    stretch(bandParts[1], grip(rig, 'Right'), foot('Right'));
  } else if (gear === 'bandHands') {
    stretch(bandParts[0], grip(rig, 'Left'), grip(rig, 'Right'));
  } else {
    // just above the knees: a fifth of the way up the thigh
    const knee = (s: 'Left' | 'Right') => wp(B[`${s}Leg`]).lerp(wp(B[`${s}UpLeg`]), 0.2);
    stretch(bandParts[0], knee('Left'), knee('Right'));
  }
}
