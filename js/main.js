// Entry point: renderer, assets, the room, and switching between scenarios.
import * as THREE from '../lib/three.module.js';
import { OutlineEffect } from '../lib/addons/effects/OutlineEffect.js';
import { loadAll } from './assets.js';
import { buildRoom, tickFrame } from './room.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { Flow } from './flow.js';
import { Level1 } from './level1.js';
import { Level2 } from './level2.js';
import { Level3 } from './level3.js';
import { Level4 } from './level4.js';
import { Level5 } from './level5.js';
import { Level6 } from './level6.js';

const $ = id => document.getElementById(id);

// ---------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const isTouch = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);

// cartoon ink outlines around every object
const outline = new OutlineEffect(renderer, { defaultThickness: 0.0035, defaultColor: [0.12, 0.1, 0.15], defaultAlpha: 1 });

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c1a2e);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 60);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.userData.baseFov = innerWidth < innerHeight ? 78 : 62; // wider view in portrait
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

async function boot() {
  const assets = await loadAll(p => { $('loadbar').style.width = Math.round(p * 100) + '%'; });
  const audio = new Audio(assets.sounds);
  const room = buildRoom(scene, assets);
  const input = new Input(renderer.domElement);
  const player = new Player(scene, assets, room.world, camera, audio);
  const ui = new UI(camera, audio);

  let current = null;
  const flow = new Flow({
    audio,
    play: async n => {
      await audio.unlock();
      audio.play('ui_click');
      audio.startMusic();
      const next = levels[n];
      if (current && current !== next) current.deactivate();
      current = next;
      current.startNight();
      renderer.domElement.focus();
    },
  });
  const ctx = { room, player, input, ui, audio, camera, renderer, flow };
  const levels = { 1: new Level1(ctx), 2: new Level2(ctx), 3: new Level3(ctx), 4: new Level4(ctx), 5: new Level5(ctx), 6: new Level6(ctx) };
  current = levels[1];

  // first frame behind the menu
  player.update(0, input);
  outline.render(scene, camera);
  $('loading').classList.add('hidden');
  flow.showMenu();
  // unlock audio on the first click anywhere (menus make sounds)
  addEventListener('pointerdown', () => audio.unlock(), { once: true });

  // buttons & keys
  $('muteBtn').classList.toggle('off', audio.muted);
  $('muteBtn').addEventListener('click', () => $('muteBtn').classList.toggle('off', audio.toggleMute()));
  $('fsBtn').addEventListener('click', () => {
    const el = document.documentElement;
    if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
    else document.exitFullscreen?.();
  });
  input.onKey = code => {
    if (code === 'KeyH') $('help').classList.toggle('hidden');
    if (code === 'KeyM') $('muteBtn').classList.toggle('off', audio.toggleMute());
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));

  // loop
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 1 / 20);
    tickFrame();
    input.update();
    current.update(dt);
    outline.render(scene, camera);
    ui.update();
  }
  frame();

  window.__game = { scene, camera, player, room, input, audio, levels, flow, get level() { return current; }, ui };
}

boot().catch(err => {
  console.error(err);
  const card = document.querySelector('#loading .card');
  if (card) card.innerHTML = '<h1>Oops</h1><p style="font-size:14px">The game could not start:<br>' + String(err && err.message || err) + '</p>';
});
