// SCENARIO 2: "Typing..." (the answer is SOCIAL ANXIETY)
//
// NIGHT  Sam wants to go to Priya's birthday drinks. Every step (the reply, the outfit,
//        the mirror, Instagram) gets torn apart by Sam's inner critic. Anxious thoughts
//        float after Sam as clouds, an imagined audience appears and whispers, a spotlight
//        follows Sam, and Sam literally shrinks. When the taxi beeps, Sam can't go: cancels,
//        hides under the duvet, and gets the "missed u!!" photo. (Can't be won.)
// FIX    Same night. Challenge the thought clouds (they pop), box breathing on the bed,
//        send an honest reply, ask to meet first, tell Mum, pick an outfit. Sam grows back
//        to full size and goes.
//
// All the words live in js/dialogue2.js.
import * as THREE from '../lib/three.module.js';
import { CONFIG } from './config.js';
import * as D from './dialogue2.js';

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');
const wait = ms => new Promise(r => setTimeout(r, ms));
const rand = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;

const NIGHT_SECONDS = 100, FIX_SECONDS = 135;
const GAME_SPAN = 25 * 60;                       // 19:50 -> 20:15
const START = { pos: V(0.2, 0, 0.8), facing: -2.2 };
const DESK_SPOT = { pos: V(3.38, 0, -1.5), facing: Math.PI / 2 };
const TYPE_CAM = { pos: V(1.85, 2.2, 0.3), look: V(3.8, 1.0, -1.6) };
const MIRROR_STAND = { pos: V(-3.5, 0, 1.85), facing: -Math.PI / 2 };
const MIRROR_CAM = { pos: V(-2.35, 1.62, 2.6), look: V(-4.4, 1.15, 1.65) };
const MIRROR_POS = V(-4.4, 1.95, 1.85);
const BED_POSE = { x: -2.6, y: 0.58, z: -2.3, rx: -Math.PI / 2, ry: 0, rz: 0 };
const BED_CAM = { pos: V(-1.2, 2.35, -0.7), look: V(-2.6, 0.6, -2.45) };
const DOOR = V(2.4, 1.95, 3.35);
const WINDOW = V(0.6, 1.7, -3.4);

const SPOTS = {
  phone: { x: -1.25, z: -2.95, r: 0.95 }, wardrobe: { x: -3.3, z: 0.85, r: 0.75 }, mirror: { x: -3.5, z: 1.85, r: 0.6 },
  computer: { x: 3.35, z: -1.5, r: 0.8 }, bed: { x: -2.6, z: -0.85, r: 0.75 }, door: { x: 2.4, z: 3.05, r: 1.25 },
  window: { x: 0.6, z: -2.85, r: 0.75 }, salt: { x: -3.6, z: 2.55, r: 0.45 }, duck: { x: 3.55, z: -2.05, r: 0.45 },
  plant: { x: 3.5, z: -2.75, r: 0.45 },
};
const MARKS = { phone: V(-1.25, 1.05, -3.16), wardrobe: V(-4.0, 2.6, 0.9), door: V(2.4, 2.45, 3.2), bed: V(-2.6, 1.35, -1.6), mirror: V(-4.3, 2.2, 1.85) };
const WATCHER_SPOTS = [[-0.2, -3.0], [2.0, -3.05], [4.0, -0.1], [3.9, 1.7], [0.6, 3.0], [-2.0, 3.0], [-3.9, -0.6], [-3.95, -2.0]];

export class Level2 {
  constructor({ room, player, input, ui, audio, camera, renderer, flow }) {
    Object.assign(this, { room, player, input, ui, audio, camera, renderer, flow });
    this.n = 2;
    this.phase = 'idle';
    room.placed.bed[0].traverse(o => { if (!this.ramp && o.isMesh && o.material.gradientMap) this.ramp = o.material.gradientMap; });
    this.cloudMat = new THREE.MeshToonMaterial({ color: 0x4a4560, gradientMap: this.ramp });
    this.clouds = [];
    this.piles = [];
    this._buildWatchers();
    this._buildLights();
    this._buildMarker();
    this._wireBreathing();
    this._reset();
  }

  // ================================================================ set-up
  activate() {
    $('meterlabel').textContent = 'Anxiety';
    $('clocklabel').textContent = "Kyle's taxi at 20:15";
    $('blackmsg').textContent = 'Staying in felt safer. But next time, it will feel even harder to go.';
    const L = this.room.lights;
    // remember the room's normal look once (activate runs again for the fix-it run, when the room is already changed)
    if (!this.lightBase) this.lightBase = { ceil: L.ceilingGlow.intensity, hemi: L.hemi.intensity, lamp: L.lampLight.intensity, hemiColor: L.hemi.color.getHex() };
    if (!this.skyOld) this.skyOld = this.room.sky.material.map;
    this.room.sky.material.map = this._duskSky(); this.room.sky.material.needsUpdate = true;
    if (!this.posterOld) this.posterOld = this.room.motivationPic.material.map;
    L.hemi.color.setHex(0xffd9c2);
  }

  deactivate() {
    this._reset();
    const L = this.room.lights;
    if (this.lightBase) {
      L.ceilingGlow.intensity = this.lightBase.ceil; L.hemi.intensity = this.lightBase.hemi; L.lampLight.intensity = this.lightBase.lamp;
      L.hemi.color.setHex(this.lightBase.hemiColor);
    }
    if (this.skyOld) { this.room.sky.material.map = this.skyOld; this.room.sky.material.needsUpdate = true; }
    if (this.posterOld) this.room.motivationPic.material.map = this.posterOld;
    this.phase = 'idle';
    hide('hud');
  }

  _reset() {
    const p = this.player;
    p.drop();
    p.reset(START.pos, START.facing, START.facing + Math.PI);
    p.stress = 0; p.happy = 0; p.size = 1; p.pose = null; p.setOutfit(); p.targetFacing = undefined;
    for (const c of this.clouds) { c.g.removeFromParent(); this.ui.unpin(c.label); }
    this.clouds = [];
    for (const pl of this.piles) pl.removeFromParent();
    this.piles = [];
    for (const w of this.watchers) { w.visible = false; w.scale.setScalar(0.01); w.userData.on = false; }
    this.spot.intensity = 0; this.headlight.intensity = 0;
    this.ui.clearFloating(); this.ui.phoneClear(); this.ui.closeChoices();
    ['thought', 'toast', 'tip', 'composer', 'breathe', 'photo', 'docview'].forEach(hide);
    document.body.classList.remove('typing');
    this.sadLoop?.stop(); this.partyLoop?.stop(); this.breathLoop?.stop(); this.sadLoop = this.partyLoop = this.breathLoop = null;
    this.audio.musicTo(1, 1);
    this.room.fox.visible = false;
    if (this.posterOld) this.room.motivationPic.material.map = this.posterOld;
    if (this.lightBase) {
      const L = this.room.lights;
      L.ceilingGlow.intensity = this.lightBase.ceil; L.hemi.intensity = this.lightBase.hemi; L.lampLight.intensity = this.lightBase.lamp;
    }
    this.renderer.domElement.style.filter = '';
    this.marker.visible = false;

    this.t = 0; this.eventIdx = 0; this.busy = false; this.ended = false; this.cloudsOn = false; this.base = undefined; this.lightsOff = false;
    this.breathing = false; this.nearby = null;
    this.anx = 0; this.spike = 0;
    this.done = { reply: false, outfit: false, breathe: false, meet: false, mum: false, pep: false };
    this.popped = 0; this.outfitIdx = 0; this.outfitTries = 0; this.replyTries = 0; this.firstOpen = true;
    this.mumPending = false; this.mumStage = 0; this.mumNext = 0;
    this.taxiAt = null; this.taxiHere = false;
    this.nextCloud = 0; this.nextWhisper = 0; this.nextBeat = 0; this.lastTick = 0; this.posterSwapped = false;
    this.duckI = 0; this.plantI = 0;
    this.hint = { key: null, since: 0, lastTip: -99 };
    this.cmsgsReset = true;
  }

  startNight() {
    this.activate();
    this._reset();
    this.mode = 'night';
    this.duration = NIGHT_SECONDS;
    this.anx = 0.15;
    this.script = [
      [2, 'thought', D.NIGHT_THOUGHTS.start],
      [4, 'group', 'reminder'],
      [12, 'clouds'],
      [18, 'group', 'whosComing'],
      [26, 'group', 'samQ', D.NIGHT_THOUGHTS.everyoneWaiting],
      [34, 'group', 'insta', D.NIGHT_THOUGHTS.thirtyTwo, 0.06],
      [44, 'group', 'taxiPlan'],
      [55, 'mum'],
      [66, 'group', 'wearing', D.NIGHT_THOUGHTS.wearing],
      [75, 'thought', D.NIGHT_THOUGHTS.dontGo],
      [85, 'taxi'],
      [92, 'horn', 'samQ2'],
    ];
    this._setObjectives([['reply', "Reply to Priya (your phone)"], ['outfit', 'Pick an outfit (wardrobe)'], ['go', "Go when the taxi beeps (door)"]]);
    show('hud');
    this.phase = 'play';
  }

  startFix() {
    this.activate();
    this._reset();
    this.mode = 'fix';
    this.duration = FIX_SECONDS;
    this.anx = 0.75;
    this.script = [
      [1.5, 'thought', D.FIX_THOUGHTS.start],
      [2, 'cloud'], [3.5, 'cloud'], [5, 'cloud'], [6.5, 'cloud'],
      [4, 'tip', 'fix'],
      [9, 'group', 'reminder'],
      [20, 'group', 'whosComing'],
      [40, 'mum'],
      [62, 'group', 'wearing'],
      [100, 'taxi'],
      [116, 'group', 'stillHere'],
    ];
    this._setObjectives([
      ['breathe', 'Calm your body: breathe (bed)'],
      ['clouds', 'Challenge anxious thoughts (0/3)'],
      ['reply', 'Reply to Priya (your phone)'],
      ['outfit', 'Pick an outfit (wardrobe)'],
      ['go', "Go when the taxi beeps (door)"],
      ['meet', 'Ask Priya to meet first (optional)', true],
      ['mum', 'Tell someone how you feel (optional)', true],
    ]);
    show('hud');
    this.phase = 'play';
  }

  // ================================================================ main loop
  update(dt) {
    const playing = this.phase === 'play';
    if (playing || this.phase === 'ending') this.player.update(dt, this.input);
    this._updateClouds(dt);
    this._updateWatchers(dt);
    this._bobMarker(dt);
    this._visuals(dt);
    if (!playing) return;

    this.t += dt;
    while (this.eventIdx < this.script.length && this.t >= this.script[this.eventIdx][0]) this._event(this.script[this.eventIdx++]);
    if (this.mode === 'night' && this.cloudsOn && this.t >= this.nextCloud && this.clouds.length < 6) {
      this._spawnCloud();
      this.nextCloud = this.t + Math.max(4.5, 9 - this.t * 0.05);
    }
    if (this.mumPending && this.t >= this.mumNext && !this.busy) this._mumNag();
    // fix-it run: if Sam is ready early, Kyle turns up early
    if (this.mode === 'fix' && !this.taxiHere && this._ready() && this.t > 30) this._taxiArrive(true);

    this._updateAnxiety(dt);
    this._updateInteract();
    this._updateHints();
    this._updateClock();

    if (!this.ended && this.t >= this.duration) {
      if (this.mode === 'night') this._endNight();
      else this._fixTimeout();
    }
  }

  _event([, type, a, b, c]) {
    if (type === 'thought') this.ui.thought(a, 3200);
    if (type === 'tip') {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      this.ui.tip(`The dark clouds are Sam's anxious thoughts. Walk up to one and ${tap} to challenge it. The bed is for slow breathing.`, 7000);
      this.hint.lastTip = this.t;
    }
    if (type === 'group') this._group(a, b, c);
    if (type === 'clouds') { this.cloudsOn = true; this.nextCloud = this.t; }
    if (type === 'cloud') this._spawnCloud();
    if (type === 'mum') this._mumArrive();
    if (type === 'taxi') this._taxiArrive(false);
    if (type === 'horn') { this._horn(); this._group(a); }
  }

  _group(key, thought, stress) {
    if (this.ended) return;
    const msgs = D.GROUP[key];
    $('phonetitle').textContent = key === 'insta' ? 'Instagram' : "Priya's Birthday 🎂";
    this.ui.phoneShow(msgs, this._clockText());
    this.audio.play('buzz', { volume: 0.6 }); this.audio.play('ping', { volume: 0.4 });
    const wp = V(-1.25, 0.9, -3.16);
    this.ui.burst('BZZT!', wp, { small: true, color: '#7fd3ff' });
    clearTimeout(this._phoneHideT);
    this._phoneHideT = setTimeout(() => { if (!this.busy) this.ui.phoneHide(); }, 3800);
    if (thought) setTimeout(() => this.ui.thought(thought, 2800), 900);
    if (stress) this._spikeUp(stress);
  }

  // ================================================================ anxiety
  _spikeUp(v) { if (this.mode === 'night') this.anx = clamp(this.anx + v, 0, 1); else this.spike = clamp(this.spike + v, 0, 0.4); }

  _updateAnxiety(dt) {
    if (this.mode === 'night') {
      let rate = 0.002 + this.clouds.length * 0.0015 + (this.mumPending ? 0.008 : 0) + (this.taxiHere ? 0.02 : 0);
      this.anx = clamp(this.anx + rate * dt, 0, 1);
      const floor = 0.15 + 0.78 * Math.pow(this.t / this.duration, 1.5);
      if (this.anx < floor) this.anx = floor;
    } else {
      const d = this.done;
      let target = 0.2 + 0.07 * this.clouds.length + (d.breathe ? 0 : 0.12) + (d.reply ? 0 : 0.1) + (d.outfit ? 0 : 0.06)
        - (d.meet ? 0.06 : 0) - (d.mum ? 0.06 : 0) - (d.pep ? 0.04 : 0) + (this.mumPending ? 0.05 : 0);
      if (this.ended) target = 0.05;
      this.spike = Math.max(0, this.spike - dt * 0.03);
      this.base = this.base ?? this.anx;
      this.base += (clamp(target, 0, 1) - this.base) * Math.min(1, dt * 0.8);
      this.anx = clamp(this.base + this.spike, 0, 1);
    }
    const p = this.player;
    p.stress = this.anx * 0.9;
    const wantSize = this.mode === 'night' ? clamp(1 - 0.55 * this.anx, 0.42, 1) : clamp(1.15 - 0.65 * this.anx, 0.6, 1);
    if (!this.ended || this.mode === 'fix') p.size += (wantSize - p.size) * Math.min(1, dt * 1.5);
    // the poster loses its confidence
    if (this.mode === 'night' && this.anx > 0.62 && !this.posterSwapped) { this.posterSwapped = true; this.room.motivationPic.material.map = this._wobblyPoster(); }
  }

  _ready() { return this.done.reply && this.done.outfit && this.anx <= 0.5; }

  // ================================================================ thought clouds
  _spawnCloud(idx) {
    const used = new Set(this.clouds.map(c => c.idx));
    const free = D.THOUGHTS.map((_, i) => i).filter(i => !used.has(i));
    if (!free.length) return;
    idx = idx ?? rand(free);
    const g = new THREE.Group();
    const blobs = [[0, 0, 0, 0.22], [0.22, 0.04, 0, 0.17], [-0.21, 0.02, 0.02, 0.16], [0.08, 0.15, -0.04, 0.16], [-0.1, -0.08, 0.08, 0.14]];
    for (const [x, y, z, r] of blobs) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), this.cloudMat); m.position.set(x, y, z); g.add(m); }
    const p = this.player.position;
    const ang = Math.random() * Math.PI * 2;
    g.position.set(clamp(p.x + Math.cos(ang) * 2.2, -4, 4), 2.2, clamp(p.z + Math.sin(ang) * 2.2, -3, 3));
    g.scale.setScalar(0.01);
    this.room.room.add(g);
    const label = document.createElement('div');
    label.className = 'cloudtext';
    label.textContent = D.THOUGHTS[idx][0];
    const cloud = { g, label, idx, ang, size: 1, grow: 0, cd: 0, popping: 0, bob: Math.random() * 6 };
    this.ui.pin(label, () => g.position.clone().add(V(0, 0.36 * g.scale.x, 0)));
    this.clouds.push(cloud);
    this.audio.play('gulp', { volume: 0.4, rate: 0.8 });
    return cloud;
  }

  _updateClouds(dt) {
    if (!this.clouds.length) return;
    const p = this.player.position, night = this.mode === 'night';
    const radius = night ? clamp(1.6 - this.anx * 0.5, 1.1, 1.6) : 1.35;
    for (const c of [...this.clouds]) {
      if (c.popping > 0) {
        c.popping -= dt;
        c.g.scale.setScalar(Math.max(0.01, c.g.scale.x + dt * 6));
        c.g.children.forEach(m => { m.material = this._popMat || (this._popMat = new THREE.MeshToonMaterial({ color: 0xfff1a8, gradientMap: this.ramp, transparent: true, opacity: 0.6 })); });
        if (c.popping <= 0) { c.g.removeFromParent(); this.ui.unpin(c.label); this.clouds = this.clouds.filter(x => x !== c); }
        continue;
      }
      if (this.phase !== 'play' && this.phase !== 'ending') continue;
      c.ang += dt * (night ? 0.35 : 0.15);
      // keep out of the way between Sam and the camera
      const cam = this.camera.position;
      const camAng = Math.atan2(cam.z - p.z, cam.x - p.x);
      const dA = Math.atan2(Math.sin(c.ang - camAng), Math.cos(c.ang - camAng));
      if (Math.abs(dA) < 1.1) c.ang += Math.sign(dA || 1) * dt * 3;
      c.bob += dt;
      const tx = clamp(p.x + Math.cos(c.ang) * radius, -4.1, 4.1), tz = clamp(p.z + Math.sin(c.ang) * radius, -3.1, 3.1);
      const k = Math.min(1, dt * (night ? 1.1 : 0.6));
      c.g.position.x += (tx - c.g.position.x) * k;
      c.g.position.z += (tz - c.g.position.z) * k;
      c.g.position.y = 1.8 + Math.sin(c.bob * 1.7) * 0.08;
      const want = c.size * (night ? 0.8 + this.anx * 0.35 : 0.85) * (1 + 0.04 * Math.sin(c.bob * 3));
      c.g.scale.setScalar(c.g.scale.x + (want - c.g.scale.x) * Math.min(1, dt * 3));
      c.g.rotation.y += dt * 0.3;
      c.cd -= dt;
      // first night: bumping into a thought makes it worse
      if (night && this.phase === 'play' && c.cd <= 0 && Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z) < 0.7) {
        c.cd = 2.5; this._spikeUp(0.04); this.audio.play('gulp', { volume: 0.7 });
        this.ui.thought(D.THOUGHTS[c.idx][0], 1800);
      }
      c.label.classList.toggle('near', this.nearby && this.nearby.cloud === c);
    }
  }

  _nearestCloud(maxD) {
    const p = this.player.position;
    let best = null, bd = maxD;
    for (const c of this.clouds) {
      if (c.popping > 0) continue;
      const d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  async _challenge(c) {
    const [anxious, balanced, unhelpful] = D.THOUGHTS[c.idx];
    const opts = shuffle([{ t: balanced, good: true }, { t: unhelpful, good: false }]);
    const pick = await this.ui.choose(`"${anxious}" ... What's a fairer way to see it?`, opts.map(o => o.t));
    if (pick < 0) return;
    const o = opts[pick];
    this.ui.speech(o.t, V(this.player.position.x, 2.1, this.player.position.z), { who: 'SAM', ms: 2400 });
    if (o.good) {
      c.popping = 0.35;
      this.audio.play('sparkle', { volume: 0.9 });
      this.ui.burst('POP!', c.g.position.clone(), { color: '#f2b134' });
      this.popped++;
      const li = document.querySelector('#objectives li[data-id="clouds"]');
      if (li) li.textContent = `Challenge anxious thoughts (${Math.min(3, this.popped)}/3)`;
      if (this.popped >= 3) this._done('clouds');
      this._progress();
    } else {
      c.size = Math.min(1.8, c.size + 0.35);
      this.spike = clamp(this.spike + 0.08, 0, 0.4);
      this.audio.play('gulp', { volume: 0.8 });
      this.ui.burst('GROW!', c.g.position.clone(), { small: true, color: '#9a8fc0' });
      setTimeout(() => this.ui.thought('...that just made it bigger.', 2200), 900);
    }
    await wait(500);
  }

  // ================================================================ the imagined audience
  _buildWatchers() {
    const body = new THREE.MeshToonMaterial({ color: 0x3d3557, gradientMap: this.ramp });
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), black = new THREE.MeshBasicMaterial({ color: 0x111111 });
    white.userData.outlineParameters = { visible: false }; black.userData.outlineParameters = { visible: false };
    this.watchers = WATCHER_SPOTS.map(([x, z]) => {
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.26, 1.05, 14), body); b.position.y = 0.53; g.add(b);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), body); h.position.y = 1.28; g.add(h);
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), white); e.position.set(s * 0.08, 1.31, 0.17); g.add(e);
        const pu = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), black); pu.position.set(s * 0.08, 1.31, 0.225); g.add(pu);
      }
      g.position.set(x, 0, z); g.visible = false; g.scale.setScalar(0.01);
      g.userData = { on: false, bob: Math.random() * 6 };
      this.room.room.add(g);
      return g;
    });
  }

  _updateWatchers(dt) {
    const active = this.phase === 'play' || this.phase === 'ending';
    const want = active && !this.ended ? clamp(Math.floor((this.anx - 0.4) / 0.07), 0, this.watchers.length) : 0;
    const p = this.player.position;
    const cam = this.camera.position;
    this.watchers.forEach((w, i) => {
      // never block the view: a watcher right next to the camera ducks out of sight
      const on = i < want && Math.hypot(w.position.x - cam.x, w.position.z - cam.z) > 1.6;
      w.userData.bob += dt;
      if (on) w.visible = true;
      const s = w.scale.x + ((on ? 1 : 0.01) - w.scale.x) * Math.min(1, dt * 3);
      w.scale.setScalar(s);
      if (!on && s < 0.03) w.visible = false;
      w.rotation.y = Math.atan2(p.x - w.position.x, p.z - w.position.z);
      w.position.y = Math.sin(w.userData.bob * 2) * 0.03;
    });
    if (active && want > 0 && this.t >= this.nextWhisper && !this.ended) {
      const w = this.watchers[Math.floor(Math.random() * want)];
      this.ui.speech(rand(D.WHISPERS), w.position.clone().add(V(0, 1.7, 0)), { who: '', style: 'whisper', key: 'w' + this.watchers.indexOf(w), ms: 2000 });
      this.audio.play('whisper_' + (1 + Math.floor(Math.random() * 3)), { volume: 0.35 });
      this.nextWhisper = this.t + Math.max(1.4, 4 - want * 0.35);
    }
  }

  // ================================================================ lights, spotlight, headlights
  _buildLights() {
    this.spot = new THREE.SpotLight(0xfff0d0, 0, 7, 0.36, 0.55, 1.2);
    this.spot.position.set(0, 2.62, 0);
    this.room.room.add(this.spot, this.spot.target);
    this.headlight = new THREE.PointLight(0xfff6d8, 0, 10, 1.6);
    this.headlight.position.set(-2, 2.3, -3.25);
    this.room.room.add(this.headlight);
    this.sweep = -1;
  }

  _visuals(dt) {
    const a = this.anx || 0, now = performance.now();
    const active = this.phase === 'play' || this.phase === 'ending';
    $('stressfill').style.width = Math.round(8 + a * 92) + '%';
    $('stressbox').classList.toggle('high', a > 0.75);
    $('vignette').style.opacity = active ? Math.max(0, (a - 0.35) / 0.65).toFixed(2) : 0;
    if (!this.lightBase) return;
    const L = this.room.lights;
    if (!this.lightsOff) {
      L.ceilingGlow.intensity = this.lightBase.ceil * (1 - 0.6 * a);
      L.hemi.intensity = this.lightBase.hemi * (1 - 0.45 * a);
    }
    // the spotlight: everyone is looking at Sam (they're not)
    const p = this.player.position;
    this.spot.position.set(p.x, 2.62, p.z); this.spot.target.position.set(p.x, 0, p.z);
    this.spot.intensity = active && !this.ended ? Math.max(0, (a - 0.35) / 0.65) * 28 : 0;
    // taxi headlights sweeping across the ceiling
    if (this.sweep >= 0) {
      this.sweep += dt / 2.4;
      const k = this.sweep;
      this.headlight.position.set(-3 + k * 7, 2.3, -3.25);
      this.headlight.intensity = Math.sin(Math.min(1, k) * Math.PI) * 14;
      if (k >= 1) { this.sweep = -1; this.headlight.intensity = 0; }
    }
    if (active && this.mode === 'night') {
      this.audio.musicTo(Math.max(0.1, 1 - 0.8 * a), 1 - 0.05 * a);
      if (a > 0.5 && this.t >= this.nextBeat && this.phase === 'play') {
        this.audio.play('heartbeat', { volume: 0.3 + a * 0.6 });
        this.nextBeat = this.t + (1.1 - 0.5 * a);
      }
      if (a > 0.7 && !this.breathLoop) this.breathLoop = this.audio.loop('breath', 0);
      if (this.breathLoop) this.breathLoop.set(this.ended ? 0 : clamp((a - 0.7) * 2, 0, 0.6), 1 + a * 0.2);
    }
  }

  // ================================================================ interacting
  _hotspots() {
    const f = this.mode === 'fix', list = [];
    const add = (id, label, short) => list.push({ id, ...SPOTS[id], label, short });
    add('phone', this.done.reply ? (f && !this.done.meet ? 'Message Priya again' : 'Look at your phone') : 'Reply to Priya', 'Phone');
    add('wardrobe', this.done.outfit ? 'Change outfit again' : 'Try on an outfit', 'Outfit');
    add('mirror', f ? 'Look in the mirror' : 'Practise what to say', 'Mirror');
    add('computer', f ? 'Check your emails' : "See who's going (Instagram)", 'Laptop');
    add('bed', f ? (this.done.breathe ? 'Sit and breathe again' : 'Sit on the bed and breathe') : 'Hide under the duvet for a bit', f ? 'Breathe' : 'Hide');
    add('door', this.mumPending ? 'Talk to Mum' : this.taxiHere ? 'Go downstairs to the taxi' : 'Go downstairs', 'Door');
    add('window', 'Look out of the window', 'Window');
    add('salt', 'What\'s that on the shelf?', 'Look');
    add('duck', 'Talk to the rubber duck', 'Duck');
    add('plant', 'Look at the plant', 'Plant');
    return list;
  }

  _updateInteract() {
    const p = this.player.position;
    let best = null, bd = Infinity;
    if (!this.busy) {
      for (const h of this._hotspots()) {
        const d = Math.hypot(p.x - h.x, p.z - h.z);
        if (d < h.r && d < bd) { best = h; bd = d; }
      }
      // thought clouds you can challenge (fix-it run)
      if (this.mode === 'fix') {
        const c = this._nearestCloud(1.85);
        if (c && (!best || bd > 0.5)) best = { id: 'cloud', cloud: c, label: 'Challenge this thought', short: 'Challenge' };
      }
    }
    this.nearby = best;
    this.ui.setPrompt(best ? best.label : null, this.input.touch, best ? best.short : 'Use');
    if (!this.input.consumeInteract() || this.busy || this.ui.choiceOpen || !best) return;
    this._use(best);
  }

  async _use(h) {
    const p = this.player;
    this.busy = true; p.mode = 'frozen';
    this._progress();
    try {
      switch (h.id) {
        case 'cloud': p.faceTowards(h.cloud.g.position.x, h.cloud.g.position.z); await this._challenge(h.cloud); break;
        case 'phone': await this._usePhone(); break;
        case 'wardrobe': await this._useOutfit(); break;
        case 'mirror': await this._useMirror(); break;
        case 'computer': await this._useComputer(); break;
        case 'bed': await this._useBed(); break;
        case 'door': await this._useDoor(); break;
        case 'window': await this._egg('window'); break;
        case 'salt': await this._egg('salt'); break;
        case 'duck': await this._egg('duck'); break;
        case 'plant': await this._egg('plant'); break;
      }
    } finally {
      this.input.consumeInteract();   // don't let a key pressed during a mini-game start something else
      if (!this.ended) {
        this.busy = false;
        p.camOverride = null; p.pose = p.pose && this.ended ? p.pose : null;
        if (p.mode === 'frozen') p.mode = 'walk';
      }
    }
  }

  // ---------------------------------------------------------------- the phone / reply
  _resetComposer() {
    $('cmsgs').innerHTML = '';
    this._msg(D.INVITE.text, 'them', D.INVITE.time);
    $('ctext').textContent = '';
    $('cstatus').textContent = 'last seen 18:03';
    this.cmsgsReset = false;
  }
  _msg(text, who, small) {
    const el = document.createElement('div');
    el.className = 'cm' + (who === 'me' ? ' me' : who === 'sys' ? ' sys' : who === 'typing' ? ' typing' : '');
    el.innerHTML = '';
    el.appendChild(document.createTextNode(text));
    if (small) { const s = document.createElement('small'); s.textContent = small; el.appendChild(s); }
    $('cmsgs').appendChild(el);
    while ($('cmsgs').children.length > 7) $('cmsgs').firstChild.remove();
    return el;
  }
  async _typeText(str) {
    const box = $('ctext');
    for (const ch of str) {
      box.textContent += ch;
      box.classList.toggle('shaky', this.anx > 0.5);
      if (ch !== ' ') this.audio.play('type_' + (1 + Math.floor(Math.random() * 3)), { volume: 0.35, rate: 1.2 });
      await wait(55 + Math.random() * 60 + this.anx * 50);
    }
  }
  async _deleteText() {
    const box = $('ctext');
    while (box.textContent.length) {
      box.textContent = box.textContent.slice(0, -1);
      if (Math.random() < 0.4) this.audio.play('type_2', { volume: 0.25, rate: 0.8 });
      await wait(28);
    }
    box.classList.remove('shaky');
  }
  async _send(text) {
    $('ctext').textContent = '';
    this._msg(text, 'me', `${this._clockText()} ✓✓`);
    this.audio.play('pop', { volume: 0.7 });
    await wait(600);
  }
  async _priyaTyping(ms, then) {
    $('cstatus').textContent = 'typing...';
    const t = this._msg('Priya is typing...', 'typing');
    await wait(ms);
    t.remove();
    $('cstatus').textContent = 'online';
    if (then) { this._msg(then, 'them', this._clockText()); this.audio.play('ping', { volume: 0.5 }); }
  }

  async _usePhone() {
    const p = this.player;
    p.faceTowards(-1.25, -3.16);
    if (this.cmsgsReset) this._resetComposer();
    this.ui.phoneHide();
    show('composer');
    $('cstatus').textContent = 'online';
    if (this.firstOpen && this.mode === 'night') { this.firstOpen = false; await wait(500); this.ui.thought(D.NIGHT_THOUGHTS.seen, 2600); this._spikeUp(0.03); }
    this.firstOpen = false;
    try {
      if (this.mode === 'night') await this._replyNight();
      else await this._replyFix();
    } finally {
      await wait(400);
      hide('composer');
    }
  }

  async _replyNight() {
    for (;;) {
      if (this.replyTries >= 3) {
        this.ui.thought("I'll reply later. When I know what to say.", 2800);
        await wait(1200);
        return;
      }
      const drafts = shuffle(D.DRAFTS).slice(0, 3);
      const c = await this.ui.choose('Reply to Priya', [...drafts.map(d => d.text), 'Put the phone down']);
      if (c < 0 || c === 3) return;
      const d = drafts[c];
      await this._typeText(d.text);
      await wait(450);
      this.ui.thought(d.critic, 3000);
      this._spikeUp(0.06);
      await wait(1900);
      await this._deleteText();
      this.replyTries++;
      if (this.replyTries === 1) {
        await this._priyaTyping(2200, null);
        this.ui.thought(D.NIGHT_THOUGHTS.stoppedTyping, 2400);
        this._spikeUp(0.03);
        await wait(1200);
      }
    }
  }

  async _replyFix() {
    if (this.done.reply) {
      if (this.done.meet) { this.ui.thought('Sorted. Priya knows I\'m coming.', 2000); await wait(900); return; }
      await this._askToMeet();
      return;
    }
    for (;;) {
      const drafts = shuffle(D.DRAFTS).slice(0, 3);
      const c = await this.ui.choose('Reply to Priya', [...drafts.map(d => d.text), 'Put the phone down']);
      if (c < 0 || c === 3) return;
      const d = drafts[c];
      await this._typeText(d.text);
      await wait(400);
      this.ui.thought(d.critic, 2800);
      await wait(900);
      const s = await this.ui.choose('Your inner critic says that. What now?', ['Delete it', "Send it. It's a normal, friendly message."], false);
      if (s === 0) {
        await this._deleteText();
        this.spike = clamp(this.spike + 0.04, 0, 0.4);
        this.ui.thought('...the critic won that one.', 2000);
        await wait(700);
        continue;
      }
      await this._send(d.text);
      await this._priyaTyping(1600, D.PRIYA_YAY);
      this.done.reply = true; this._done('reply');
      this.audio.play('sparkle', { volume: 0.6 });
      this.ui.thought("She's happy I'm coming!", 2200);
      await wait(1300);
      await this._askToMeet();
      return;
    }
  }

  async _askToMeet() {
    const c = await this.ui.choose('Nervous about walking in alone?', ['Ask Priya if you can meet her first (optional)', 'Put the phone down']);
    if (c !== 0) return;
    await this._typeText(D.MEET_ASK);
    await wait(300);
    await this._send(D.MEET_ASK);
    await this._priyaTyping(1500, D.MEET_YES);
    this.done.meet = true; this._done('meet');
    this.audio.play('sparkle', { volume: 0.6 });
    this.ui.thought("Walking in with Priya. That's SO much easier.", 2400);
    await wait(1200);
  }

  // ---------------------------------------------------------------- outfits + the mirror
  _standAtMirror() {
    const p = this.player;
    p.root.position.copy(MIRROR_STAND.pos);
    p.facing = p.targetFacing = MIRROR_STAND.facing;
    p.camOverride = { pos: MIRROR_CAM.pos, look: MIRROR_CAM.look, speed: 4 };
  }

  async _useOutfit() {
    const p = this.player, night = this.mode === 'night';
    p.faceTowards(-4.2, 0.9);
    await wait(250);
    this._standAtMirror();
    await wait(600);
    for (;;) {
      const o = D.OUTFITS[this.outfitIdx % D.OUTFITS.length];
      this.outfitIdx++; this.outfitTries++;
      this.audio.play('swish', { volume: 0.8 });
      this.ui.burst('SWISH!', V(p.position.x, 1.9 * p.size, p.position.z), { small: true, color: '#f4a3b4' });
      p.setOutfit(o.top, o.legs);
      p.squash = 1;
      if (night || this.piles.length < 3) this._spawnPile();
      await wait(650);
      this.ui.speech(o.critic, MIRROR_POS, { who: 'YOUR REFLECTION', style: 'mirror', ms: 3000 });
      this._spikeUp(night ? 0.05 : 0.03);
      await wait(1500);
      if (night && this.outfitTries >= 5) {
        this.ui.thought(D.NIGHT_THOUGHTS.nothingFits, 2600);
        this._spikeUp(0.05);
        await wait(1500);
        return;
      }
      const c = await this.ui.choose(`Wearing ${o.name}`, night ? ['Try something else', 'Leave it for now'] : ['Try something else', D.OUTFIT_OK]);
      if (c === 0) continue;
      if (!night && c === 1) {
        this.ui.speech('...fair point, actually.', MIRROR_POS, { who: 'YOUR REFLECTION', style: 'mirror', ms: 2200 });
        this.done.outfit = true; this._done('outfit');
        this.audio.play('sparkle', { volume: 0.6 });
        await wait(1200);
      }
      return;
    }
  }

  _spawnPile() {
    const src = this.room.placed.clothes_pile?.[0];
    if (!src || this.piles.length >= 7) return;
    const pile = src.clone(true);
    pile.position.set(-3.1 + Math.random() * 1.6, 0, -0.1 + Math.random() * 2.3);
    pile.rotation.y = Math.random() * 6;
    pile.scale.setScalar(0.7 + Math.random() * 0.5);
    this.room.room.add(pile);
    this.piles.push(pile);
  }

  async _useMirror() {
    this._standAtMirror();
    await wait(500);
    if (this.mode === 'night') {
      const c = await this.ui.choose('Practise what to say when you walk in', D.OPENERS.map(o => `"${o.say}"`));
      if (c < 0) return;
      const o = D.OPENERS[c];
      this.ui.speech(o.say, V(this.player.position.x, 2.0, this.player.position.z), { who: 'SAM', ms: 2000 });
      await wait(1500);
      this.ui.speech(o.reply, MIRROR_POS, { who: 'YOUR REFLECTION', style: 'mirror', ms: 3000 });
      this._spikeUp(0.05);
      await wait(2200);
    } else {
      const c = await this.ui.choose('Your reflection is looking back at you.', ['Give yourself a pep talk', 'Leave it']);
      if (c !== 0) return;
      this.ui.speech(D.PEP_TALK, MIRROR_POS, { who: 'YOUR REFLECTION', style: 'mirror', ms: 3200 });
      if (!this.done.pep) { this.done.pep = true; this.audio.play('sparkle', { volume: 0.5 }); }
      this.player.happy = 0.6; setTimeout(() => { if (!this.ended) this.player.happy = 0; }, 2500);
      await wait(2200);
    }
  }

  // ---------------------------------------------------------------- laptop
  async _useComputer() {
    const p = this.player;
    p.root.position.copy(DESK_SPOT.pos);
    p.facing = p.targetFacing = DESK_SPOT.facing;
    p.mode = 'type';
    p.camOverride = { pos: TYPE_CAM.pos, look: TYPE_CAM.look, speed: 5 };
    if (this.mode === 'night') this._drawInstagram(); else this._drawEmail();
    $('docview').appendChild(this.room.screen.canvas);
    $('docview').querySelector('.dvcap').textContent = "Sam's laptop";
    show('docview'); document.body.classList.add('typing');
    await wait(900);
    if (this.mode === 'night') { this.ui.thought(D.NIGHT_THOUGHTS.thirtyTwo, 3000); this._spikeUp(0.1); }
    else { this.ui.thought('64%! Okay. I CAN do things.', 2600); this.spike = Math.max(0, this.spike - 0.05); this.player.happy = 0.6; setTimeout(() => { this.player.happy = 0; }, 2500); }
    await wait(2800);
    hide('docview'); document.body.classList.remove('typing');
    p.mode = 'frozen';
  }

  _drawInstagram() {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#fafafa'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, 56); ctx.fillStyle = '#ddd'; ctx.fillRect(0, 56, W, 2);
    ctx.fillStyle = '#222'; ctx.font = 'bold 28px Poppins, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('Instagram', 24, 30);
    const g = ctx.createLinearGradient(60, 80, W - 60, 300); g.addColorStop(0, '#f58529'); g.addColorStop(0.5, '#dd2a7b'); g.addColorStop(1, '#8134af');
    ctx.fillStyle = g; ctx.fillRect(60, 80, W - 120, 200);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 46px Poppins, sans-serif'; ctx.fillText("PRIYA'S 20TH", W / 2, 160);
    ctx.font = 'bold 24px Poppins, sans-serif'; ctx.fillText('Tonight · 8:30 · The Crown', W / 2, 215);
    ctx.textAlign = 'left'; ctx.fillStyle = '#222'; ctx.font = 'bold 30px Poppins, sans-serif'; ctx.fillText('32 going', 70, 320);
    const cols = ['#ef6f5e', '#2a9d8f', '#f2b134', '#7b5ea7', '#3d5a8a', '#5fae58', '#f4a3b4', '#e76f51'];
    for (let i = 0; i < 24; i++) {
      const x = 90 + (i % 12) * 72, y = 380 + Math.floor(i / 12) * 80;
      ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Poppins, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ABCDEFGHJKLMNPRSTW'[i % 18], x, y + 1); ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#888'; ctx.font = '20px Poppins, sans-serif'; ctx.fillText('+ 8 more', 70, 560);
    texture.needsUpdate = true;
  }

  _drawEmail() {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height, e = D.EMAIL;
    ctx.fillStyle = '#eef1f6'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2b579a'; ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Poppins, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('Uni Mail', 24, 29);
    ctx.fillStyle = '#fff'; ctx.fillRect(60, 80, W - 120, H - 110);
    ctx.fillStyle = '#28283c'; ctx.font = 'bold 26px Poppins, sans-serif'; ctx.fillText(e.subject, 90, 130);
    ctx.fillStyle = '#777'; ctx.font = '20px Poppins, sans-serif'; ctx.fillText('From: ' + e.from, 90, 170);
    ctx.fillStyle = '#2a9d8f'; ctx.font = 'bold 110px Poppins, sans-serif'; ctx.fillText(e.grade, 90, 300);
    ctx.fillStyle = '#28283c'; ctx.font = 'bold 30px Poppins, sans-serif'; ctx.fillText('"' + e.comment + '"', 90, 410);
    ctx.fillStyle = '#9aa0ae'; ctx.font = '20px Poppins, sans-serif'; ctx.fillText('(Turns out that conclusion was worth it.)', 90, 470);
    texture.needsUpdate = true;
  }

  // ---------------------------------------------------------------- bed: hide (night) or breathe (fix)
  async _useBed() {
    const p = this.player;
    p.faceTowards(-2.6, -2.3);
    if (this.mode === 'night') {
      this._blink();
      await wait(250);
      p.pose = { ...BED_POSE };
      p.camOverride = { pos: BED_CAM.pos, look: BED_CAM.look, speed: 3 };
      this.ui.thought('See? Safer in here.', 2600);
      this.anx = Math.max(0.15, this.anx - 0.12);
      await wait(2300);
      this._skipTime(120);
      await wait(900);
      this._blink();
      await wait(250);
      p.pose = null;
      p.root.position.set(-2.6, 0, -0.85);
      this.ui.thought("Now I'm even later.", 2400);
      this._spikeUp(0.16);
      await wait(600);
      return;
    }
    const ok = await this._breathe();
    if (ok) {
      if (!this.done.breathe) { this.done.breathe = true; this._done('breathe'); }
      else this.spike = Math.max(0, this.spike - 0.1);
      this.ui.thought('Slower. Calmer. My heart\'s settling down.', 2600);
      this.audio.play('sparkle', { volume: 0.5 });
    }
  }

  // ---------------------------------------------------------------- box breathing mini-game
  _wireBreathing() {
    const btn = $('bhold');
    const down = e => { if (!this.breathing) return; e.preventDefault(); this.holding = true; btn.classList.add('pressed'); };
    const up = e => { if (!this.breathing) return; this.holding = false; btn.classList.remove('pressed'); };
    btn.addEventListener('pointerdown', down);
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (this.breathing && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) { e.preventDefault(); this.holding = true; btn.classList.add('pressed'); } });
    addEventListener('keyup', e => { if (this.breathing && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) { this.holding = false; btn.classList.remove('pressed'); } });
  }

  async _breathe() {
    const ring = $('bring'), word = $('bword'), instr = $('binstr'), dots = [...$('bdots').children];
    dots.forEach(d => d.classList.remove('on'));
    word.textContent = 'Ready?';
    instr.innerHTML = this.input.touch ? 'Press and hold the button while the circle <b>grows</b>.<br>Let go while it <b>shrinks</b>.' : 'Hold <b>SPACE</b> (or the button) while the circle <b>grows</b>.<br>Let go while it <b>shrinks</b>.';
    ring.style.width = ring.style.height = '40%';
    show('breathe'); document.body.classList.add('breathing');
    this.breathing = true; this.holding = false;
    await wait(1800);
    let good = 0, cycles = 0;
    const phase = async (name, secs, from, to, wantHold, sound) => {
      word.textContent = name;
      if (sound) this.audio.play(sound, { volume: 0.7 });
      let right = 0, total = 0;
      const t0 = performance.now();
      while (performance.now() - t0 < secs * 1000) {
        const k = (performance.now() - t0) / (secs * 1000);
        const sz = from + (to - from) * k;
        ring.style.width = ring.style.height = sz + '%';
        total++; if (this.holding === wantHold) right++;
        await wait(50);
      }
      return total ? right / total : 1;
    };
    while (good < 3 && cycles < 6) {
      cycles++;
      const a = await phase('Breathe in...', 4, 40, 100, true, 'breath_in');
      const b = await phase('Hold...', 2, 100, 100, true, null);
      const c = await phase('Breathe out...', 4, 100, 40, false, 'breath_out');
      if ((a + b) / 2 > 0.6 && c > 0.6) {
        dots[good].classList.add('on'); good++;
        this.audio.play('pop', { volume: 0.5 });
        this.spike = Math.max(0, this.spike - 0.04);
        instr.innerHTML = good < 3 ? 'Nice. Again...' : 'Lovely. Feel that?';
      } else {
        instr.innerHTML = 'Nearly! <b>Hold</b> while it grows, <b>let go</b> while it shrinks.';
      }
    }
    if (good < 3) { while (good < 3) dots[good++].classList.add('on'); instr.innerHTML = "That'll do. Even trying slows your breathing down."; }
    word.textContent = 'Calmer';
    await wait(1400);
    this.breathing = false;
    hide('breathe'); document.body.classList.remove('breathing');
    return true;
  }

  // ---------------------------------------------------------------- the door: Mum, the taxi
  async _useDoor() {
    const p = this.player;
    p.faceTowards(2.4, 3.5);
    if (this.mumPending) { await this._talkMum(); return; }
    if (!this.taxiHere) {
      this.ui.thought(this.mode === 'night' ? D.NIGHT_THOUGHTS.notReady : D.FIX_THOUGHTS.notYet, 2400);
      await wait(800);
      return;
    }
    if (this.mode === 'night') { this._endNight(); return; }
    const tap = this.input.touch ? 'tap' : 'press E';
    if (!this.done.reply) { this.ui.thought(D.FIX_THOUGHTS.needReply, 2600); this.ui.tip(`Reply to Priya first: your phone's on the table by the bed. Go and ${tap}.`); await wait(900); return; }
    if (!this.done.outfit) { this.ui.thought(D.FIX_THOUGHTS.needOutfit, 2600); this.ui.tip(`Pick an outfit at the wardrobe first, then come back.`); await wait(900); return; }
    if (this.anx > 0.5) {
      this.ui.thought(D.FIX_THOUGHTS.tooPanicky, 2600);
      this.ui.tip('Your anxiety bar needs to be under halfway. Try the breathing on the bed, or challenge more thought clouds.');
      await wait(900);
      return;
    }
    this._endFixSuccess();
  }

  _mumArrive() {
    if (this.ended) return;
    this.mumPending = true; this.mumStage = 1; this.mumNext = this.t + 13;
    this.audio.play('knock', { volume: 0.9 });
    setTimeout(() => this.audio.play('mumble_2', { volume: 0.8, rate: 0.95 }), 400);
    this.ui.burst('KNOCK KNOCK', DOOR.clone().add(V(0, 0.25, 0)), { color: '#f2b134', ms: 1100 });
    setTimeout(() => this.ui.speech(D.MUM_ASK, DOOR, { ms: 4200 }), 350);
    this._spikeUp(0.05);
  }
  _mumNag() {
    if (this.mumStage === 1) {
      this.mumStage = 2; this.mumNext = this.t + 10;
      this.audio.play('knock', { volume: 0.7 });
      this.ui.speech('SAM?', DOOR, { ms: 2000 });
    } else {
      this.mumPending = false;
      this.audio.play('mumble_1', { volume: 0.6, rate: 0.9 });
      this.ui.speech(D.MUM_LEAVES, DOOR, { ms: 2600 });
    }
  }
  async _talkMum() {
    const opts = D.MUM_ANSWERS.map(a => ({ ...a, honest: false }));
    if (this.mode === 'fix') opts.splice(Math.floor(Math.random() * 3), 0, { ...D.MUM_HONEST, honest: true });
    const c = await this.ui.choose('Talk to Mum through the door', opts.map(o => o.say));
    if (c < 0) return;
    const o = opts[c];
    this.ui.speech(o.say.replace(/"/g, ''), V(this.player.position.x, 2.2, this.player.position.z), { who: 'SAM', ms: 2000 });
    await wait(1300);
    this.mumPending = false;
    this.audio.play('mumble_' + (o.honest ? 2 : 3), { volume: 0.8, rate: o.honest ? 0.9 : 1.05 });
    this.ui.speech(o.reply, DOOR, { ms: o.honest ? 4200 : 2800 });
    if (o.honest) { this.done.mum = true; this._done('mum'); this.audio.play('sparkle', { volume: 0.5 }); }
    else this._spikeUp(0.05);
    await wait(1500);
  }

  _horn() {
    this.audio.play('horn', { volume: 0.9 });
    this.ui.burst('BEEP BEEP!', WINDOW, { color: '#f2b134', ms: 1300 });
    this.sweep = 0;
  }

  _taxiArrive(early) {
    if (this.taxiHere || this.ended) return;
    this.taxiHere = true;
    this._horn();
    setTimeout(() => this._group(early ? 'early' : this.mode === 'night' ? 'outside' : 'outsideFix'), 700);
    const li = document.querySelector('#objectives li[data-id="go"]');
    if (li) li.classList.add('now');
    if (this.mumPending) {
      // Mum hears the taxi too
      this.mumPending = false;
      setTimeout(() => this.ui.speech("IS THAT KYLE'S TAXI? GO ON, LOVE!", DOOR, { ms: 2600 }), 1500);
    }
    if (this.mode === 'night') { this._spikeUp(0.12); this._spawnCloud(); this._spawnCloud(); }
    this.hint.since = this.t - 3;
  }

  // ---------------------------------------------------------------- easter eggs
  async _egg(id) {
    const p = this.player;
    if (id === 'window') {
      p.faceTowards(0.6, -3.5);
      const first = !this.room.fox.visible;
      this.room.fox.visible = true;
      this.ui.thought(first ? D.FOX : 'The fox is still there. Living its best life.', 2600);
      if (first) this.audio.play('sparkle', { volume: 0.5 });
    }
    if (id === 'salt') { p.faceTowards(-4.33, 2.22); this.ui.thought(D.SALT, 3400); this.audio.play('sparkle', { volume: 0.4 }); }
    if (id === 'duck') {
      p.faceTowards(4.3, -1.98);
      this.ui.burst('QUACK', V(4.3, 1.1, -1.98), { small: true, color: '#ffd23f' });
      this.ui.thought(D.DUCK[this.duckI++ % D.DUCK.length], 2400);
    }
    if (id === 'plant') {
      p.faceTowards(4.05, -3.08);
      const line = D.PLANT[Math.min(this.plantI, D.PLANT.length - 1)];
      this.plantI++;
      this.ui.thought(line, 2400);
      if (this.plantI === 3) { this.audio.play('sparkle', { volume: 0.5 }); this.spike = Math.max(0, this.spike - 0.04); if (this.mode === 'night') this.anx = Math.max(0.1, this.anx - 0.03); }
    }
    await wait(700);
  }

  // ================================================================ endings
  async _endNight() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    p.mode = 'frozen'; p.camOverride = null;
    this.ui.closeChoices(); hide('tip'); hide('breathe'); this.marker.visible = false;
    this.ui.setPrompt(null); this.ui.phoneHide(); clearTimeout(this._phoneHideT);
    this.anx = 1;
    p.faceTowards(2.4, 3.5);
    this.ui.thought(D.NIGHT_THOUGHTS.cant, 2200);
    await wait(1800);
    // cancel
    if (this.cmsgsReset) this._resetComposer();
    show('composer');
    await this._typeText(D.CANCEL_TEXT);
    await wait(400);
    await this._send(D.CANCEL_TEXT);
    await this._priyaTyping(1500, D.CANCEL_REPLY);
    await wait(1300);
    hide('composer');
    // under the duvet, tiny
    this._blink();
    await wait(300);
    this._clearClouds(); this.ui.clearFloating();
    this.lightsOff = true;
    const L = this.room.lights;
    L.ceilingGlow.intensity = 0; L.hemi.intensity = this.lightBase.hemi * 0.35;
    p.pose = { ...BED_POSE };
    p.size = 0.45; p.stress = 0.3;
    p.camOverride = { pos: BED_CAM.pos, look: BED_CAM.look, speed: 2 };
    this.audio.musicTo(0, 0.8);
    this.breathLoop?.set(0);
    this.sadLoop = this.audio.loop('sad_piano', 0.55);
    await wait(2800);
    // the photo from the party
    this.audio.play('buzz', { volume: 0.6 });
    await wait(700);
    this.audio.play('shutter', { volume: 0.8 });
    this._drawPhoto(false);
    $('photocap').textContent = 'Kyle: missed u!! next time? x';
    show('photo');
    await wait(4200);
    hide('photo');
    this.ui.thought(D.NIGHT_THOUGHTS.easier, 2600);
    await wait(2800);
    this.ui.thought(D.NIGHT_THOUGHTS.isnt, 2400);
    await wait(2600);
    show('blackout');
    requestAnimationFrame(() => $('blackout').classList.add('on'));
    await wait(2600);
    $('blackmsg').classList.add('on');
    await wait(3400);
    hide('hud');
    this.sadLoop?.stop(); this.sadLoop = null;
    this.phase = 'menu';
    this.lightsOff = false;
    this.flow.questions(this);
    $('blackout').classList.remove('on'); $('blackmsg').classList.remove('on');
    await wait(800);
    hide('blackout');
  }

  async _endFixSuccess() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    p.mode = 'frozen'; this.marker.visible = false; hide('tip');
    this.ui.setPrompt(null); this.ui.phoneHide();
    this._clearClouds(); this.ui.clearFloating();
    this._done('go');
    p.happy = 1;
    this.ui.thought(D.FIX_THOUGHTS.go, 2400);
    this.audio.play('chime', { volume: 0.8 });
    await wait(2200);
    this._blink();
    await wait(400);
    this.audio.musicTo(0, 1);
    this.partyLoop = this.audio.loop('party', 0.6);
    this.audio.play('shutter', { volume: 0.8 });
    this._drawPhoto(true);
    $('photocap').textContent = 'Priya: SO glad you came!! 🥳';
    show('photo');
    await wait(5000);
    hide('photo');
    this.partyLoop?.stop(); this.partyLoop = null;
    this.audio.musicTo(1, 1);
    this.phase = 'menu'; hide('hud');
    const d = this.done, did = [];
    if (this.popped) did.push(`Challenged ${this.popped} anxious thought${this.popped > 1 ? 's' : ''} instead of believing ${this.popped > 1 ? 'them' : 'it'}`);
    if (d.breathe) did.push("Used slow breathing to calm Sam's body down");
    did.push("Sent Priya an honest reply, even though the inner critic didn't like it");
    if (d.meet) did.push('Asked to meet Priya first, so Sam didn\'t have to walk in alone');
    if (d.mum) did.push('Told Mum how Sam was really feeling');
    if (d.pep) did.push('Gave the reflection a pep talk instead of letting it criticise');
    did.push('Picked an outfit and moved on');
    did.push('Went, even though it still felt scary');
    this.flow.complete(this, did);
  }

  async _fixTimeout() {
    if (this.ended) return;
    this._group('leaving');
    this.ended = true; this.phase = 'ending'; this.busy = true;
    this.player.mode = 'frozen'; this.ui.closeChoices(); hide('breathe'); this.breathing = false;
    this.audio.play('fail', { volume: 0.5 });
    await wait(2200);
    this.phase = 'menu'; hide('hud');
    this._clearClouds(); this.ui.clearFloating();
    this.flow.retry(this);
  }

  _clearClouds() { for (const c of this.clouds) { c.g.removeFromParent(); this.ui.unpin(c.label); } this.clouds = []; }

  // ================================================================ helpers
  _blink() { const f = $('flash'); f.classList.add('dark'); f.classList.remove('hidden', 'go'); void f.offsetWidth; f.classList.add('go'); setTimeout(() => f.classList.remove('dark'), 700); }

  _skipTime(gameSecs) {
    this.t = Math.min(this.duration - 0.5, this.t + gameSecs * this.duration / GAME_SPAN);
    this.audio.play('tick', { volume: 0.9, rate: 0.7 });
    this.ui.burst(`+${Math.round(gameSecs / 60)} MINUTES?!`, V(this.player.position.x, 2.2, this.player.position.z), { small: true, color: '#ef6f5e', ms: 1500 });
    $('clockbox').classList.remove('jump'); void $('clockbox').offsetWidth; $('clockbox').classList.add('jump');
  }

  _gameSecs() { return Math.min(GAME_SPAN, this.t / this.duration * GAME_SPAN); }
  _clockText(withSecs) {
    const s = 19 * 3600 + 50 * 60 + this._gameSecs();
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = Math.floor(s % 60);
    return `${h}:${String(m).padStart(2, '0')}` + (withSecs ? `:${String(sec).padStart(2, '0')}` : '');
  }
  _updateClock() {
    $('clocktime').textContent = this._clockText(true);
    $('clocktime').classList.toggle('urgent', this.taxiHere && !this.ended);
    const s = 19 * 3600 + 50 * 60 + this._gameSecs(), c = this.room.clock;
    c.second.rotation.z = -(s % 60) / 60 * Math.PI * 2;
    c.minute.rotation.z = -((s / 60) % 60) / 60 * Math.PI * 2;
    c.hour.rotation.z = -((s / 3600) % 12) / 12 * Math.PI * 2;
    if (Math.floor(this.t) !== this.lastTick && this.mode === 'night' && this.anx > 0.5) { this.lastTick = Math.floor(this.t); this.audio.play('tick', { volume: (this.anx - 0.5) * 0.8 }); }
    const core = ['reply', 'outfit'].filter(k => this.done[k]).length;
    $('essayfill').style.width = Math.round(core / 2 * 100) + '%';
    $('essaytext').textContent = this.taxiHere ? 'The taxi is outside!' : `Ready to go: ${core} / 2`;
  }

  _setObjectives(items) {
    const ul = $('objectives'); ul.innerHTML = '';
    for (const [id, text, opt] of items) {
      const li = document.createElement('li');
      li.dataset.id = id; li.textContent = text; if (opt) li.classList.add('opt');
      ul.appendChild(li);
    }
  }
  _done(id) {
    const li = document.querySelector(`#objectives li[data-id="${id}"]`);
    if (li && !li.classList.contains('done')) { li.classList.add('done'); li.classList.remove('now'); this.audio.play('pop', { volume: 0.6 }); }
    this._progress();
  }

  // ---------------------------------------------------------------- hints for people who get stuck
  _progress() { this.hint.since = this.t; }

  _updateHints() {
    const f = this.mode === 'fix', d = this.done;
    let key = null;
    if (this.busy) key = null;
    else if (this.mumPending) key = 'mum';
    else if (this.taxiHere && (!f || this._ready())) key = 'door';
    else if (!f) key = !d.reply && this.replyTries < 2 ? 'phone' : this.outfitTries < 2 ? 'wardrobe' : null;
    else if (!d.breathe) key = 'bed';
    else if (this.clouds.length && this.popped < 3) key = 'cloud';
    else if (!d.reply) key = 'phone';
    else if (!d.outfit) key = 'wardrobe';
    else if (this.anx > 0.5) key = this.clouds.length ? 'cloud' : 'bed';
    else if (this.taxiHere) key = 'door';
    if (key !== this.hint.key) { this.hint = { key, since: this.t, lastTip: -99 }; }
    const stuck = key && this.t - this.hint.since > (f ? 7 : 6);
    const near = this.nearby && (this.nearby.id === key || (key === 'mum' && this.nearby.id === 'door') || (key === 'cloud' && this.nearby.id === 'cloud'));
    let mark = null;
    if (stuck && !near) {
      if (key === 'cloud') { const c = this._nearestCloud(99); if (c) mark = c.g.position.clone().add(V(0, 0.75, 0)); }
      else mark = MARKS[key === 'mum' ? 'door' : key];
    }
    this.marker.visible = !!mark;
    if (mark) this.markerBase = mark;
    if (stuck && this.t - this.hint.lastTip > 12) {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      const tips = {
        mum: `Mum's at the door. Walk over to it and ${tap} to answer her.`,
        door: `The taxi's here! Go to the door and ${tap}.`,
        phone: `Reply to Priya: your phone's on the little table by the bed. Go over and ${tap}.`,
        wardrobe: `Pick an outfit: go to the wardrobe on the left wall and ${tap}.`,
        bed: `Feeling panicky? Go to the bed and ${tap} to try some slow breathing.`,
        cloud: `See the dark thought clouds following you? Walk up to one and ${tap} to challenge it.`,
      };
      this.ui.tip(tips[key]);
      this.hint.lastTip = this.t;
    }
  }

  _buildMarker() {
    const mat = new THREE.MeshToonMaterial({ color: 0xf2b134, emissive: 0x5a3a00, gradientMap: this.ramp });
    const g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 4), mat); cone.rotation.x = Math.PI; g.add(cone);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.1), mat); stem.position.y = 0.22; g.add(stem);
    g.visible = false;
    this.room.room.add(g);
    this.marker = g;
  }
  _bobMarker(dt) {
    if (!this.marker.visible || !this.markerBase) return;
    const t = performance.now() / 1000;
    this.marker.position.copy(this.markerBase); this.marker.position.y += Math.abs(Math.sin(t * 4)) * 0.18;
    this.marker.rotation.y += dt * 2.5;
  }

  // ---------------------------------------------------------------- pictures drawn in code
  _duskSky() {
    if (this._dusk) return this._dusk;
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, '#5b3f8c'); g.addColorStop(0.45, '#e2687a'); g.addColorStop(0.75, '#ffb36b'); g.addColorStop(1, '#ffd59a');
    x.fillStyle = g; x.fillRect(0, 0, 512, 384);
    x.fillStyle = '#fff1c4'; x.beginPath(); x.arc(150, 300, 42, 0, Math.PI * 2); x.fill();
    let px = 0; let seed = 3; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (px < 512) {
      const w = 60 + r() * 50, h = 80 + r() * 60;
      x.fillStyle = '#3b2a4f'; x.fillRect(px, 384 - h, w, h);
      x.beginPath(); x.moveTo(px - 4, 384 - h); x.lineTo(px + w / 2, 384 - h - 40); x.lineTo(px + w + 4, 384 - h); x.fill();
      for (let wy = 384 - h + 20; wy < 364; wy += 34) for (let wx = px + 12; wx < px + w - 20; wx += 30) if (r() < 0.4) { x.fillStyle = '#ffd678'; x.fillRect(wx, wy, 14, 16); x.fillStyle = '#3b2a4f'; }
      px += w + 6;
    }
    this._dusk = new THREE.CanvasTexture(c); this._dusk.colorSpace = THREE.SRGBColorSpace;
    return this._dusk;
  }

  _wobblyPoster() {
    if (this._wobbly) return this._wobbly;
    const c = document.createElement('canvas'); c.width = 400; c.height = 300;
    const x = c.getContext('2d');
    x.fillStyle = '#b8a7d9'; x.fillRect(0, 0, 400, 300);
    x.textAlign = 'center'; x.lineJoin = 'round';
    const txt = (t, y, size, col, rot) => { x.save(); x.translate(200, y); x.rotate(rot); x.font = `bold ${size}px Poppins, sans-serif`; x.lineWidth = 10; x.strokeStyle = '#2a2430'; x.strokeText(t, 0, 0); x.fillStyle = col; x.fillText(t, 0, 0); x.restore(); };
    txt('YOU GOT...', 120, 58, '#ffffff', -0.06);
    txt('THIS?', 215, 76, '#9a8fc0', 0.08);
    this._wobbly = new THREE.CanvasTexture(c); this._wobbly.colorSpace = THREE.SRGBColorSpace;
    return this._wobbly;
  }

  // a polaroid from the party. happy = Sam is in it; otherwise there's a gap where Sam would be
  _drawPhoto(happy) {
    const cv = $('photocanvas'), x = cv.getContext('2d'), W = cv.width, H = cv.height;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a1f3d'); g.addColorStop(1, '#7a3b4f');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,${180 + Math.floor(Math.random() * 60)},120,${0.15 + Math.random() * 0.25})`; x.beginPath(); x.arc(Math.random() * W, Math.random() * H * 0.6, 8 + Math.random() * 22, 0, 7); x.fill(); }
    // bunting + banner
    for (let i = 0; i < 12; i++) { x.fillStyle = ['#f2b134', '#ef6f5e', '#2a9d8f', '#f4a3b4'][i % 4]; x.beginPath(); x.moveTo(i * 42, 18); x.lineTo(i * 42 + 40, 18); x.lineTo(i * 42 + 20, 50); x.fill(); }
    x.fillStyle = '#fff'; x.font = 'bold 26px Poppins, sans-serif'; x.textAlign = 'center'; x.fillText('HAPPY BIRTHDAY PRIYA!', W / 2, 88);
    // balloons
    [[40, 120, '#ef6f5e'], [440, 110, '#2a9d8f'], [470, 160, '#f2b134']].forEach(([bx, by, col]) => { x.strokeStyle = '#eee'; x.beginPath(); x.moveTo(bx, by + 30); x.lineTo(bx + 4, by + 110); x.stroke(); x.fillStyle = col; x.beginPath(); x.ellipse(bx, by, 22, 28, 0, 0, 7); x.fill(); });
    const person = (px, top, skin, hair, hat, smile, scale = 1) => {
      const s = scale;
      x.fillStyle = top; x.beginPath(); x.roundRect(px - 38 * s, H - 150 * s, 76 * s, 150 * s, 26 * s); x.fill();
      x.fillStyle = skin; x.beginPath(); x.roundRect(px - 34 * s, H - 230 * s, 68 * s, 70 * s, 20 * s); x.fill();
      x.fillStyle = hair; x.beginPath(); x.roundRect(px - 36 * s, H - 238 * s, 72 * s, 26 * s, 12 * s); x.fill();
      x.fillStyle = '#2a2430'; x.beginPath(); x.arc(px - 12 * s, H - 196 * s, 4 * s, 0, 7); x.arc(px + 12 * s, H - 196 * s, 4 * s, 0, 7); x.fill();
      x.strokeStyle = '#7a2e2e'; x.lineWidth = 3 * s; x.beginPath(); x.arc(px, H - 182 * s, 10 * s, smile ? 0.15 : Math.PI + 0.3, smile ? Math.PI - 0.15 : -0.3); x.stroke();
      if (hat) { x.fillStyle = '#f2b134'; x.beginPath(); x.moveTo(px - 18 * s, H - 236 * s); x.lineTo(px + 18 * s, H - 236 * s); x.lineTo(px, H - 284 * s); x.fill(); }
    };
    person(90, '#2a9d8f', '#d9a27a', '#2a1c14', false, true);           // Kyle
    person(210, '#ef6f5e', '#a8714d', '#151015', true, true, 1.08);     // Priya (birthday hat)
    person(400, '#3d5a8a', '#f2c49b', '#c99a52', false, true);          // Dan
    if (happy) {
      const top = '#' + this.player.hoodieMat.color.getHexString();
      person(305, top, '#f2c49b', '#4a3426', false, true, 1.0);          // Sam!
    } else {
      x.setLineDash([8, 8]); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3;
      x.beginPath(); x.roundRect(268, H - 236, 74, 236, 26); x.stroke(); x.setLineDash([]);
    }
    // camera flash
    $('flash').classList.remove('hidden', 'go', 'dark'); void $('flash').offsetWidth; $('flash').classList.add('go');
  }
}
