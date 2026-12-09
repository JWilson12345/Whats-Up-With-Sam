// Builds the bedroom: walls, floor, furniture, lights and colliders.
import * as THREE from '../lib/three.module.js';
import { toonify } from './assets.js';
import { CollisionWorld } from './collision.js';
import { Reflector } from '../lib/addons/objects/Reflector.js';

// a frame counter so the mirror only redraws its reflection once per frame
let frameNo = 0;
export function tickFrame() { frameNo++; }

// Room size in metres. x runs left→right, z runs back(window)→front(door).
export const ROOM = { w: 9, d: 7, h: 2.7 };
const HX = ROOM.w / 2, HZ = ROOM.d / 2;

const NO_OUTLINE = { visible: false };
const PI = Math.PI;

// Where everything goes. p = position, r = rotation (radians, around Y).
// solid: true adds a collider; pad shrinks the collider a little so it feels fair.
const LAYOUT = [
  { m: 'bed',            p: [-2.6, 0, -2.32],  r: 0,        solid: true, pad: 0.02 },
  { m: 'bedside_table',  p: [-3.95, 0, -3.22], r: 0,        solid: true },
  { m: 'lamp',           p: [-3.95, 0.5, -3.22], r: 0 },
  { m: 'bedside_table',  p: [-1.25, 0, -3.22], r: 0,        solid: true },
  { m: 'cans',           p: [-1.0, 0, -2.45],  r: 0.4 },
  { m: 'headphones',     p: [-2.1, 0.7, -1.7], r: 0.6 },
  { m: 'desk',           p: [4.09, 0, -1.3],   r: -PI / 2,  solid: true },
  { m: 'computer',       p: [4.16, 0.76, -1.5], r: -PI / 2 },
  { m: 'phone',          p: [-1.25, 0.5, -3.16], r: 0.35,   name: 'phone' },
  { m: 'dirty_dishes',   p: [4.16, 0.76, -0.72], r: 0.4 },
  { m: 'desk_chair',     p: [2.95, 0, -2.6],   r: PI / 2 + 0.7, solid: true, pad: 0.08 },
  { m: 'pc_tower',       p: [4.2, 0, -2.36],   r: -PI / 2,  solid: true },
  { m: 'bin',            p: [3.3, 0, -0.25],   r: 0,        solid: true, pad: 0.05 },
  { m: 'plant',          p: [4.05, 0, -3.08],  r: 0,        solid: true, pad: 0.06 },
  { m: 'window',         p: [0.6, 0.95, -HZ],  r: 0, wall: 'back' },
  { m: 'wardrobe',       p: [-HX + 0.33, 0, 0.9], r: PI / 2, solid: true, wall: 'left' },
  { m: 'bookshelf',      p: [-HX + 0.17, 0, 2.6], r: PI / 2, solid: true, wall: 'left' },
  { m: 'drawers',        p: [-0.8, 0, HZ - 0.26], r: PI,    solid: true },
  { m: 'door',           p: [2.4, 0, HZ - 0.04], r: PI,     name: 'door', wall: 'front' },
  { m: 'laundry_basket', p: [3.95, 0, 3.0],    r: 0.3,      solid: true, pad: 0.04 },
  { m: 'beanbag',        p: [-2.3, 0, 1.5],    r: 2.3,      solid: true, pad: 0.14 },
  { m: 'clothes_pile',   p: [0.9, 0, 1.7],     r: 0.5 },
  { m: 'pizza_box',      p: [-1.3, 0, -0.6],   r: 0.3 },
  { m: 'dirty_dishes',   p: [-1.5, 0, 0.95],   r: 1.2,      solid: true, pad: 0.06 },
  { m: 'ceiling_light',  p: [0, ROOM.h, 0],    r: 0 },
];

// Plane with UVs taken from world position so wallpaper lines up across segments.
function wallRect(a0, a1, y0, y1, tile, mat) {
  const g = new THREE.PlaneGeometry(a1 - a0, y1 - y0);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const a = pos.getX(i) + (a0 + a1) / 2, y = pos.getY(i) + (y0 + y1) / 2;
    uv.setXY(i, a / tile, y / tile);
  }
  const m = new THREE.Mesh(g, mat);
  m.position.set((a0 + a1) / 2, (y0 + y1) / 2, 0);
  m.receiveShadow = true;
  return m;
}

export function buildRoom(scene, assets) {
  const { models, textures } = assets;
  const ramp = textures.toon_ramp;
  const room = new THREE.Group(); room.name = 'Room';
  scene.add(room);
  const world = new CollisionWorld();
  // things fixed to each wall: hidden when the camera swings behind that wall (dollhouse view)
  const walls = { back: [], front: [], left: [], right: [] };
  const onWall = (side, obj) => { walls[side].push(obj); return obj; };

  const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: ramp, ...opts });

  // ---------- floor & ceiling
  const floorTex = textures.floor_wood;
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(ROOM.w / 2.4, ROOM.d / 2.4);
  const floorMat = toon({ map: floorTex }); floorMat.userData.outlineParameters = NO_OUTLINE;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), floorMat);
  floor.rotation.x = -PI / 2; floor.receiveShadow = true; room.add(floor);

  // thick base under the floor so the room looks like a neat cut-away model from outside
  const base = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w + 0.3, 0.35, ROOM.d + 0.3), toon({ color: 0x5a3b2a }));
  base.material.userData.outlineParameters = NO_OUTLINE;
  base.position.y = -0.176; room.add(base);

  const ceilMat = new THREE.MeshBasicMaterial({ color: 0xd9d0c1 }); // flat, so the light doesn't make a hot spot ceilMat.userData.outlineParameters = NO_OUTLINE;
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), ceilMat);
  ceil.rotation.x = PI / 2; ceil.position.y = ROOM.h; room.add(ceil);

  // ---------- walls (planes facing inwards)
  const wpTex = textures.wallpaper;
  wpTex.wrapS = wpTex.wrapT = THREE.RepeatWrapping;
  const wallMat = toon({ map: wpTex }); wallMat.userData.outlineParameters = NO_OUTLINE;
  const tile = 1.1;

  // window opening in the back wall
  const win = { x0: 0.6 - 0.75, x1: 0.6 + 0.75, y0: 0.95, y1: 0.95 + 1.25 };
  const back = new THREE.Group(); back.position.z = -HZ; room.add(back);
  back.add(wallRect(-HX, win.x0, 0, ROOM.h, tile, wallMat));
  back.add(wallRect(win.x1, HX, 0, ROOM.h, tile, wallMat));
  back.add(wallRect(win.x0, win.x1, 0, win.y0, tile, wallMat));
  back.add(wallRect(win.x0, win.x1, win.y1, ROOM.h, tile, wallMat));

  const front = new THREE.Group(); front.position.z = HZ; front.rotation.y = PI; room.add(front);
  front.add(wallRect(-HX, HX, 0, ROOM.h, tile, wallMat));
  const left = new THREE.Group(); left.position.x = -HX; left.rotation.y = PI / 2; room.add(left);
  left.add(wallRect(-HZ, HZ, 0, ROOM.h, tile, wallMat));
  const right = new THREE.Group(); right.position.x = HX; right.rotation.y = -PI / 2; room.add(right);
  right.add(wallRect(-HZ, HZ, 0, ROOM.h, tile, wallMat));

  // window reveal (the thickness of the wall around the glass) + night view outside
  const revealMat = toon({ color: 0xf4f1ea }); revealMat.userData.outlineParameters = NO_OUTLINE;
  const depth = 0.25;
  const rv = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), revealMat); m.position.set(x, y, z); room.add(m); onWall('back', m); };
  rv(win.x1 - win.x0, 0.02, depth, 0.6, win.y0 - 0.01, -HZ - depth / 2);
  rv(win.x1 - win.x0, 0.02, depth, 0.6, win.y1 + 0.01, -HZ - depth / 2);
  rv(0.02, win.y1 - win.y0, depth, win.x0 - 0.01, (win.y0 + win.y1) / 2, -HZ - depth / 2);
  rv(0.02, win.y1 - win.y0, depth, win.x1 + 0.01, (win.y0 + win.y1) / 2, -HZ - depth / 2);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.75), new THREE.MeshBasicMaterial({ map: textures.night_sky }));
  sky.material.userData.outlineParameters = NO_OUTLINE;
  sky.position.set(0.6, 1.5, -HZ - 1.6); room.add(sky);

  // skirting boards
  const skirtMat = toon({ color: 0xffffff });
  const skirt = (side, w, x, z, ry) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.025), skirtMat);
    s.position.set(x, 0.05, z); s.rotation.y = ry; s.receiveShadow = true; room.add(s); onWall(side, s);
  };
  skirt('back', ROOM.w, 0, -HZ + 0.0125, 0);
  skirt('left', ROOM.d, -HX + 0.0125, 0, PI / 2);
  skirt('right', ROOM.d, HX - 0.0125, 0, PI / 2);
  skirt('front', 2.4 - 0.5 + HX, (-HX + 2.4 - 0.5) / 2, HZ - 0.0125, 0);  // left of door
  skirt('front', HX - 2.9, (2.9 + HX) / 2, HZ - 0.0125, 0);                // right of door

  // radiator under the window
  const radMat = toon({ color: 0xffffff });
  const rad = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.08), radMat);
    fin.position.set(-0.45 + i * 0.082, 0.42, 0); fin.castShadow = true; rad.add(fin);
  }
  rad.position.set(0.6, 0, -HZ + 0.07); room.add(rad); onWall('back', rad);
  world.addBox(0.6 - 0.5, 0.6 + 0.5, -HZ, -HZ + 0.13, 0.7, 'radiator');

  // light switch by the door
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.015), toon({ color: 0xffffff }));
  sw.position.set(1.75, 1.2, HZ - 0.008); room.add(sw); onWall('front', sw);

  // ---------- rug
  const rugMat = toon({ map: textures.rug, transparent: true, alphaTest: 0.5 });
  rugMat.userData.outlineParameters = NO_OUTLINE;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), rugMat);
  rug.rotation.x = -PI / 2; rug.position.set(-0.6, 0.006, 0.6); rug.receiveShadow = true; room.add(rug);

  // ---------- posters & corkboard
  const poster = (side, tex, w, h, pos, ry) => {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.02), toon({ color: 0x2a2430 }));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: tex }));
    pic.material.userData.outlineParameters = NO_OUTLINE;
    pic.position.z = 0.011;
    g.add(frame, pic);
    g.position.set(...pos); g.rotation.y = ry; room.add(g); onWall(side, g);
    return g;
  };
  poster('back', textures.poster_sunset, 0.58, 0.8, [-3.35, 1.72, -HZ + 0.012], 0);
  poster('back', textures.poster_planet, 0.58, 0.8, [-1.85, 1.72, -HZ + 0.012], 0);
  poster('right', textures.corkboard, 1.2, 0.84, [HX - 0.012, 1.62, -1.45], -PI / 2);
  const motivation = poster('front', textures.poster_motivation, 0.9, 0.68, [-0.8, 1.72, HZ - 0.012], PI);
  poster('left', textures.poster_planet, 0.5, 0.7, [-HX + 0.012, 1.6, -0.55], PI / 2);

  // ---------- furniture
  const placed = {};
  for (const item of LAYOUT) {
    const src = models[item.m];
    if (!src) continue;
    const obj = src.clone(true);
    toonify(obj, ramp);
    obj.position.set(...item.p);
    obj.rotation.y = item.r || 0;
    obj.name = item.name || item.m;
    room.add(obj);
    if (item.solid) world.addObject(obj, item.pad ?? 0.02, obj.name);
    if (item.wall) { onWall(item.wall, obj); if (item.solid) world.boxes.at(-1).wallMounted = true; }
    (placed[obj.name] ||= []).push(obj);
  }

  // lights shouldn't cast shadows / outlines on themselves
  placed.ceiling_light?.[0].traverse(o => { if (o.isMesh) { o.castShadow = false; } });
  // flush-mounted dome rather than a hanging ball, so it never blocks the camera
  if (placed.ceiling_light) { placed.ceiling_light[0].scale.set(1.4, 0.32, 1.4); }
  placed.window?.[0].traverse(o => { if (o.isMesh && o.name === 'Glass') o.castShadow = false; });

  // screens get unlit picture materials so they glow
  const screenMat = (tex) => { const m = new THREE.MeshBasicMaterial({ map: tex }); m.userData.outlineParameters = NO_OUTLINE; return m; };
  // the monitor shows a live canvas the level draws on (essay, word count, pop-ups)
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024; screenCanvas.height = 600;
  const screenCtx = screenCanvas.getContext('2d');
  screenCtx.drawImage(textures.monitor_screen.image, 0, 0, 1024, 600);
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;
  placed.computer?.[0].traverse(o => { if (o.name === 'Screen') o.material = screenMat(screenTex); });

  // wall clock (hands are moved by the level)
  const clockG = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), toon({ color: 0xfff4dc }));
  face.rotation.x = PI / 2; clockG.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 32), toon({ color: 0xef6f5e })); rim.position.z = 0.01; clockG.add(rim);
  const inkM = new THREE.MeshBasicMaterial({ color: 0x2a2430 }); inkM.userData.outlineParameters = NO_OUTLINE;
  for (let i = 0; i < 12; i++) {
    const tickM = new THREE.Mesh(new THREE.BoxGeometry(i % 3 ? 0.012 : 0.02, i % 3 ? 0.03 : 0.05, 0.005), inkM);
    const a = i / 12 * PI * 2; tickM.position.set(Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.025); tickM.rotation.z = -a; clockG.add(tickM);
  }
  const hand = (len, w) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.006), inkM); m.position.y = len / 2 - 0.02; g.add(m); g.position.z = 0.03; clockG.add(g); return g; };
  const hourHand = hand(0.11, 0.022), minuteHand = hand(0.17, 0.014), secondHand = hand(0.18, 0.006);
  secondHand.children[0].material = new THREE.MeshBasicMaterial({ color: 0xd64545 });
  clockG.position.set(2.7, 1.95, -HZ + 0.03); room.add(clockG);
  placed.phone?.[0].traverse(o => { if (o.name === 'PhoneScreen') o.material = screenMat(textures.phone_screen); });

  // door sign texture + door collider (the door can't be opened, so it's a wall)
  const door = placed.door[0];
  let doorSlab = null;
  door.traverse(o => {
    if (o.name === 'DoorSlab') doorSlab = o;
    if (o.name === 'DoorSign') o.material = toon({ map: textures.door_sign });
  });
  world.addBox(2.4 - 0.55, 2.4 + 0.55, HZ - 0.14, HZ, 2.2, 'door');
  world.boxes.at(-1).wallMounted = true;

  // outer walls as colliders
  const T = 0.5;
  world.addBox(-HX - T, HX + T, -HZ - T, -HZ, 9, 'wall');
  world.addBox(-HX - T, HX + T, HZ, HZ + T, 9, 'wall');
  world.addBox(-HX - T, -HX, -HZ, HZ, 9, 'wall');
  world.addBox(HX, HX + T, -HZ, HZ, 9, 'wall');

  // ---------- lights (night time, warm and cosy)
  const hemi = new THREE.HemisphereLight(0xcfdcff, 0x8a6a55, 1.35);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff0d8, 1.25); // stands in for the ceiling light's shadows
  sun.position.set(0.8, ROOM.h + 3, 1.2);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -HX - 0.5, right: HX + 0.5, top: HZ + 0.5, bottom: -HZ - 0.5, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0015;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const ceilingGlow = new THREE.PointLight(0xffe2b0, 3.2, 0, 2);
  ceilingGlow.position.set(0, ROOM.h - 0.5, 0);
  scene.add(ceilingGlow);

  const lampLight = new THREE.PointLight(0xffb366, 2.2, 4, 2);
  lampLight.position.set(-3.95, 0.95, -3.1);
  scene.add(lampLight);

  const screenLight = new THREE.PointLight(0x7fb8ff, 1.6, 3, 2);
  screenLight.position.set(3.85, 1.15, -1.5);
  scene.add(screenLight);

  // ---------- things you can interact with
  const interactables = [
    {
      id: 'door',
      label: 'Try the door',
      position: new THREE.Vector3(2.4, 1.0, HZ - 0.2),
      radius: 1.35,
      object: door,
      slab: doorSlab,
    },
  ];

  // ---------- mirror (a real reflection) between the wardrobe and the bookshelf
  const mirrorG = new THREE.Group();
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.62, 0.05), toon({ color: 0xc98a52 }));
  mirrorG.add(mirrorFrame);
  const mirror = new Reflector(new THREE.PlaneGeometry(0.5, 1.5), {
    textureWidth: 512, textureHeight: 1024, color: 0xd8e4ec, clipBias: 0.003,
  });
  mirror.material.userData.outlineParameters = NO_OUTLINE;
  mirror.position.z = 0.027;
  mirrorG.add(mirror);
  mirrorG.position.set(-HX + 0.03, 1.12, 1.85); mirrorG.rotation.y = PI / 2;
  room.add(mirrorG); onWall('left', mirrorG);
  mirror.userData.enabled = true;
  const reflect = mirror.onBeforeRender;
  let mirrorFrameDone = -1;
  mirror.onBeforeRender = function (renderer, scene, camera) {
    if (mirrorFrameDone === frameNo || !mirror.userData.enabled) return;   // once per frame, only when needed
    if (camera.position.distanceTo(mirrorG.position) > 7) return;
    mirrorFrameDone = frameNo;
    reflect.call(this, renderer, scene, camera);
  };

  // ---------- little details / easter eggs
  // rubber duck on the desk
  const duck = new THREE.Group();
  const yellow = toon({ color: 0xffd23f }), orange = toon({ color: 0xff8c1a });
  const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), yellow); dBody.scale.set(1.25, 0.85, 1); dBody.position.y = 0.047; duck.add(dBody);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), yellow); dHead.position.set(0.04, 0.105, 0); duck.add(dHead);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.03, 8), orange); beak.rotation.z = -PI / 2; beak.position.set(0.078, 0.1, 0); duck.add(beak);
  const inkM2 = new THREE.MeshBasicMaterial({ color: 0x2a2430 }); inkM2.userData.outlineParameters = NO_OUTLINE;
  for (const z of [-0.016, 0.016]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), inkM2); e.position.set(0.066, 0.115, z); duck.add(e); }
  duck.position.set(4.3, 0.76, -1.98); duck.rotation.y = PI * 0.8;
  duck.traverse(o => { if (o.isMesh) o.castShadow = true; });
  room.add(duck);

  // a tiny salt shaker hiding on the bookshelf
  const salt = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.085, 14), toon({ color: 0xffffff }));
  glass.position.y = 0.043; salt.add(glass);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.029, 14, 8, 0, PI * 2, 0, PI / 2), new THREE.MeshToonMaterial({ color: 0xb8c0c8, gradientMap: ramp }));
  cap.position.y = 0.085; salt.add(cap);
  for (const z of [-0.011, 0.011]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), inkM2); e.position.set(0.03, 0.055, z); salt.add(e); }
  salt.position.set(-4.33, 0.915, 2.22); salt.rotation.y = 0;
  room.add(salt);

  // a fox outside (hidden until someone looks out of the window in scenario 2)
  const foxCanvas = document.createElement('canvas'); foxCanvas.width = 128; foxCanvas.height = 128;
  const fx = foxCanvas.getContext('2d');
  fx.fillStyle = '#e8742a'; fx.beginPath(); fx.moveTo(20, 40); fx.lineTo(44, 4); fx.lineTo(56, 44); fx.lineTo(72, 44); fx.lineTo(84, 4); fx.lineTo(108, 40); fx.lineTo(64, 112); fx.closePath(); fx.fill();
  fx.fillStyle = '#fff4e6'; fx.beginPath(); fx.moveTo(34, 62); fx.lineTo(64, 112); fx.lineTo(94, 62); fx.lineTo(64, 78); fx.closePath(); fx.fill();
  fx.fillStyle = '#2a2430'; fx.beginPath(); fx.arc(48, 54, 6, 0, 7); fx.arc(80, 54, 6, 0, 7); fx.fill(); fx.beginPath(); fx.arc(64, 106, 7, 0, 7); fx.fill();
  const foxTex = new THREE.CanvasTexture(foxCanvas); foxTex.colorSpace = THREE.SRGBColorSpace;
  const fox = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: foxTex, transparent: true }));
  fox.material.userData.outlineParameters = NO_OUTLINE;
  fox.position.set(0.9, 0.85, -HZ - 1.2); fox.visible = false;
  room.add(fox);

  return {
    sky, motivationPic: motivation.children[1], mirror, mirrorGroup: mirrorG, duck, salt, fox,
    room, world, walls, interactables, placed, doorSlab,
    screen: { canvas: screenCanvas, ctx: screenCtx, texture: screenTex },
    clock: { hour: hourHand, minute: minuteHand, second: secondHand },
    lights: { hemi, sun, ceilingGlow, lampLight, screenLight },
  };
}
