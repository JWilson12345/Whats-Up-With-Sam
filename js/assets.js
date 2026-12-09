// Loads every model, texture and sound the game uses, with a progress callback.
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';

export const MODEL_NAMES = [
  'bed', 'desk', 'desk_chair', 'computer', 'pc_tower', 'phone', 'wardrobe', 'bookshelf', 'drawers',
  'bedside_table', 'lamp', 'beanbag', 'plant', 'laundry_basket', 'clothes_pile', 'dirty_dishes',
  'pizza_box', 'cans', 'bin', 'door', 'window', 'ceiling_light', 'headphones', 'student',
];

export const TEXTURE_NAMES = [
  'floor_wood', 'wallpaper', 'rug', 'poster_sunset', 'poster_planet', 'poster_motivation', 'corkboard',
  'monitor_screen', 'phone_screen', 'night_sky', 'door_sign', 'toon_ramp', 'shadow_blob',
];

export const SOUND_NAMES = [
  'footstep_1', 'footstep_2', 'footstep_3', 'footstep_4', 'bump', 'door_rattle', 'ui_click', 'music_lofi_loop',
  'knock', 'bang', 'buzz', 'ping', 'tick', 'heartbeat', 'type_1', 'type_2', 'type_3', 'chime', 'fail',
  'mumble_1', 'mumble_2', 'mumble_3', 'mumble_4', 'drawer', 'error', 'pop',
  'ring', 'breath', 'thud', 'drone', 'boom',
  'horn', 'whisper_1', 'whisper_2', 'whisper_3', 'swish', 'shutter', 'sparkle', 'gulp', 'breath_in', 'breath_out', 'sad_piano', 'party',
  'alarm', 'birds', 'swipe', 'click_switch', 'pageflip', 'scribble', 'zzz', 'bedtime', 'keys',
  'coin', 'declined', 'flap', 'paper', 'slide', 'cashreg',
];

// When assets/pack.js is present (the normal build) every file is embedded in it,
// so the game also works when index.html is opened straight from a folder.
function b64ToBuffer(b64) {
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
function imageFromB64(b64) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = 'data:image/png;base64,' + b64; });
}

async function loadFromPack(pack, tick) {
  const gltf = new GLTFLoader();
  const models = {}, textures = {}, sounds = {};
  await Promise.all(MODEL_NAMES.map(name => new Promise((res, rej) => {
    gltf.parse(b64ToBuffer(pack.models[name]), '', g => { models[name] = g.scene; tick(); res(); }, rej);
  })));
  await Promise.all(TEXTURE_NAMES.map(async name => {
    const t = new THREE.Texture(await imageFromB64(pack.textures[name]));
    t.needsUpdate = true; textures[name] = t; tick();
  }));
  for (const name of SOUND_NAMES) { if (pack.sounds[name]) sounds[name] = b64ToBuffer(pack.sounds[name]); tick(); }
  if (pack.font) {
    const st = document.createElement('style');
    st.textContent = "@font-face{font-family:'Poppins';font-weight:700;src:url(data:font/ttf;base64," + pack.font + ") format('truetype');}";
    document.head.appendChild(st);
  }
  return { models, textures, sounds };
}

export async function loadAll(onProgress) {
  const total = MODEL_NAMES.length + TEXTURE_NAMES.length + SOUND_NAMES.length;
  let done = 0;
  const tick = () => onProgress && onProgress(++done / total);

  if (window.ASSET_PACK) {
    const r = await loadFromPack(window.ASSET_PACK, tick);
    return finish(r);
  }

  const gltf = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const models = {};
  const textures = {};
  const sounds = {}; // raw ArrayBuffers, decoded later once audio is unlocked

  const modelJobs = MODEL_NAMES.map(name =>
    gltf.loadAsync(`assets/models/${name}.glb`).then(g => { models[name] = g.scene; tick(); }));

  const texJobs = TEXTURE_NAMES.map(name =>
    texLoader.loadAsync(`assets/textures/${name}.png`).then(t => {
      t.colorSpace = name === 'toon_ramp' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.anisotropy = 4;
      textures[name] = t; tick();
    }));

  const soundJobs = SOUND_NAMES.map(name =>
    fetch(`assets/audio/${name}.mp3`).then(r => r.arrayBuffer()).then(b => { sounds[name] = b; tick(); })
      .catch(() => { tick(); }));

  await Promise.all([...modelJobs, ...texJobs, ...soundJobs]);
  return finish({ models, textures, sounds });
}

function finish({ models, textures, sounds }) {
  for (const [name, t] of Object.entries(textures)) {
    t.colorSpace = name === 'toon_ramp' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.anisotropy = 4;
  }
  const ramp = textures.toon_ramp;
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.generateMipmaps = false;

  return { models, textures, sounds };
}

// Swap the exported "standard" materials for cartoon (toon) ones.
const toonCache = new Map();
export function toonify(root, ramp) {
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const src = o.material;
    const key = src.name + '|' + src.uuid;
    let m = toonCache.get(key);
    if (!m) {
      m = new THREE.MeshToonMaterial({
        name: src.name,
        color: src.color,
        map: src.map || null,
        gradientMap: ramp,
        emissive: src.emissive,
        emissiveIntensity: src.emissiveIntensity,
        transparent: src.transparent,
        opacity: src.opacity,
        side: src.side,
      });
      if (src.transparent) { m.depthWrite = false; m.userData.outlineParameters = { visible: false }; o.castShadow = false; }
      toonCache.set(key, m);
    }
    o.material = m;
  });
  return root;
}
