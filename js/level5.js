// SCENARIO 5: "Quiet Week" (the answer is LOW MOOD / DEPRESSION)
//
// NIGHT    Wednesday 14:00. Sam's in bed, curtains shut, the room is grey and a little rain
//          cloud hangs over Sam's head. Getting up takes mashing E against a bar that keeps
//          sinking. Everything costs energy Sam hasn't got: the curtains are "too bright", food
//          is "not hungry", the reply gets typed and deleted, the seminar is "what's the point".
//          When energy runs out, Sam lies back down and hours vanish. The laptop asks "Are you
//          still watching?". The day just... goes. At night Mum asks if Sam's okay. "I'm fine."
//          Nothing dramatic happens, and that's the point.
// FIX      Small steps first. Curtains, water, food and a clean hoodie each give back a bit of
//          energy and colour, and the cloud shrinks. Then the bigger ones: an honest reply to
//          Priya, telling Mum, and booking a wellbeing/GP appointment.
//
// All the words live in js/dialogue5.js.
import * as THREE from '../lib/three.module.js';
import * as D from './dialogue5.js';

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');
const wait = ms => new Promise(r => setTimeout(r, ms));
const rand = a => a[Math.floor(Math.random() * a.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;

const NIGHT_SECONDS = 100;
const FIX_SECONDS = 200;
const START_CLOCK = 14 * 3600;
const BED_POSE = { x: -2.6, y: 0.58, z: -2.3, rx: -Math.PI / 2, ry: 0, rz: 0 };
const BED_CAM = { pos: V(-1.2, 2.35, -0.7), look: V(-2.6, 0.6, -2.45) };
const OUT_OF_BED = { pos: V(-1.6, 0, -0.45), yaw: 0.5 };   // camera ends up over the open floor, not squashed against the bed
const DESK_SPOT = { pos: V(3.38, 0, -1.5), facing: Math.PI / 2 };
const TYPE_CAM = { pos: V(1.85, 2.2, 0.3), look: V(3.8, 1.0, -1.6) };
const DOOR = V(2.4, 1.95, 3.35);
const PHONE = V(-1.25, 0.9, -3.16);
const GLASS = V(-3.7, 0.5, -3.08);

const SPOTS = {
  phone: { x: -1.25, z: -2.6, r: 0.8 }, water: { x: -3.85, z: -2.6, r: 0.6 }, curtains: { x: 0.6, z: -2.85, r: 0.85 },
  pizza: { x: -1.3, z: -0.6, r: 0.55 }, drawers: { x: -0.8, z: 2.85, r: 0.7 }, wardrobe: { x: -3.55, z: 0.9, r: 0.7 },
  computer: { x: 3.35, z: -1.45, r: 0.75 }, door: { x: 2.4, z: 3.0, r: 1.2 }, bed: { x: -2.6, z: -0.85, r: 0.7 },
  duck: { x: 3.55, z: -2.05, r: 0.45 }, plant: { x: 3.5, z: -2.75, r: 0.45 },
};
const MARKS = {
  curtains: V(0.6, 2.45, -3.3), water: V(-3.7, 0.95, -3.08), drawers: V(-0.8, 1.3, 3.2), wardrobe: V(-3.9, 2.3, 0.9),
  phone: V(-1.25, 1.1, -3.16), computer: V(4.15, 1.75, -1.5), door: V(2.4, 2.45, 3.2), bed: V(-2.6, 1.35, -1.6),
};
// what each thing costs (night) or gives back (fix-it run)
const COST = { curtains: 0.12, water: 0.06, food: 0.1, wardrobe: 0.16, reply: 0.18, seminar: 0.12 };
const GIVE = { up: 0.04, curtains: 0.12, water: 0.08, food: 0.12, wardrobe: 0.1, plant: 0.03, reply: 0.06, mum: 0.1, appt: 0.08 };
const NEED = { reply: 0.42, mum: 0.48, appt: 0.52 };

export class Level5 {
  constructor({ room, player, input, ui, audio, camera, renderer, flow }) {
    Object.assign(this, { room, player, input, ui, audio, camera, renderer, flow });
    this.n = 5;
    this.phase = 'idle';
    room.placed.bed[0].traverse(o => { if (!this.ramp && o.isMesh && o.material.gradientMap) this.ramp = o.material.gradientMap; });
    this._setupCurtains();
    this._buildCloud();
    this._buildGlass();
    this._buildMarker();
    this.sunLight = new THREE.SpotLight(0xfff0c0, 0, 9, 0.6, 0.6, 1.2);
    this.sunLight.position.set(0.6, 2.4, -4.6); this.sunLight.target.position.set(-0.4, 0, 0.4);
    room.room.add(this.sunLight, this.sunLight.target);
    this._reset();
  }

  // ================================================================ set-up
  activate() {
    $('meterlabel').textContent = 'Energy';
    $('clocklabel').textContent = 'Wednesday';
    $('blackmsg').textContent = "Nothing dramatic happened. That's what made it hard to spot. Sam wasn't lazy. Sam had been feeling low for weeks, and hadn't told anyone.";
    const L = this.room.lights;
    if (!this.lightBase) this.lightBase = { ceil: L.ceilingGlow.intensity, hemi: L.hemi.intensity, lamp: L.lampLight.intensity, sun: L.sun.intensity, hemiColor: L.hemi.color.getHex() };
    if (!this.skyOld) this.skyOld = this.room.sky.material.map;
    const head = document.querySelector('#composer .chead');
    if (!this.cheadOld) this.cheadOld = head.innerHTML;
    head.innerHTML = '<span class="cav" style="background:#7b5ea7">U</span><span><b>Uni Group Chat</b><small id="cstatus">Priya, Kyle, Dan</small></span>';
  }

  deactivate() {
    this._reset();
    const L = this.room.lights, b = this.lightBase;
    if (b) { L.ceilingGlow.intensity = b.ceil; L.hemi.intensity = b.hemi; L.lampLight.intensity = b.lamp; L.sun.intensity = b.sun; L.hemi.color.setHex(b.hemiColor); }
    if (this.skyOld) { this.room.sky.material.map = this.skyOld; this.room.sky.material.needsUpdate = true; }
    if (this.cheadOld) document.querySelector('#composer .chead').innerHTML = this.cheadOld;
    this._setCurtains(0);
    this.phase = 'idle';
    hide('hud');
  }

  _reset() {
    const p = this.player;
    p.drop();
    p.reset(OUT_OF_BED.pos, OUT_OF_BED.yaw + Math.PI, OUT_OF_BED.yaw);
    p.stress = 0; p.happy = 0; p.size = 1; p.pose = null; p.setOutfit(); p.targetFacing = undefined; p.speedMul = 1;
    this.ui.clearFloating(); this.ui.phoneClear(); this.ui.closeChoices();
    ['thought', 'toast', 'tip', 'composer', 'docview'].forEach(hide);
    document.body.classList.remove('typing');
    this.renderer.domElement.style.filter = '';
    this.audio.musicTo(1, 1); this._mus = 1;
    this.droneLoop?.stop(); this.droneLoop = null;
    this.birdLoop?.stop(); this.birdLoop = null;
    this.marker.visible = false; this.cloud.visible = false;
    this.sunLight.intensity = 0;
    this.glass.visible = false;
    if (this.lightBase) {
      const L = this.room.lights, b = this.lightBase;
      L.ceilingGlow.intensity = b.ceil; L.hemi.intensity = b.hemi; L.lampLight.intensity = b.lamp; L.sun.intensity = b.sun; L.hemi.color.setHex(b.hemiColor);
    }
    $('stressbox').classList.remove('high');
    $('essayfill').classList.remove('red');

    this.t = 0; this.busy = false; this.ended = false; this.eventIdx = 0; this.script = [];
    this.energy = 0.3; this.colour = 0; this.clockAdd = 0;
    this.inBed = false; this.upP = 0; this.lastMash = 0;
    this.done = {}; this.curtainsOpen = false; this.unread = D.UNREAD_START;
    this.mumPending = false; this.mumNext = 0; this.mumStage = 0; this.mumAutoAt = 0;
    this.showCount = 0; this.pizzaI = 0; this.duckI = 0; this.plantI = 0; this.foxI = 0; this.thoughtI = 0;
    this.nextThought = 8; this.lieDowns = 0; this.apptChoice = null; this.replied = false;
    this.hint = { key: null, since: 0, lastTip: -99 };
  }

  _gloom() {
    const L = this.room.lights, b = this.lightBase;
    L.ceilingGlow.intensity = 0; L.hemi.intensity = b.hemi * 0.55; L.lampLight.intensity = b.lamp; L.sun.intensity = b.sun * 0.3;
    L.hemi.color.setHex(0xc8ccd8);
    this._setSky('grey');
    this._setCurtains(1);
    this.glass.visible = true;
    this.cloud.visible = true;
    this.droneLoop = this.audio.loop('drone', 0.08);
  }

  startNight() {
    this.activate();
    this._reset();
    this.mode = 'night';
    this.duration = NIGHT_SECONDS;
    this._gloom();
    this.energy = 0.3;
    this.script = [
      [1, 'thought', D.NIGHT_THOUGHTS[0]],
      [2.5, 'tip', 'up'],
      [14, 'ping', [D.GROUP[0]], 4],
      [30, 'mumfood'],
      [44, 'ping', [D.GROUP[1]], 3],
      [58, 'ping', [D.GROUP[2]], 6],
      [72, 'sky', 'dusk'],
      [86, 'sky', 'night'],
      [93, 'mumnight'],
    ];
    this._setObjectives([['up', 'Get out of bed'], ['curtains', 'Open the curtains'], ['food', 'Eat something'], ['reply', 'Reply to the group chat (phone)'], ['seminar', 'Get to your 3pm seminar (door)']]);
    this._enterBed(true);
    show('hud');
    this.phase = 'play';
  }

  startFix() {
    this.activate();
    this._reset();
    this.mode = 'fix';
    this.duration = FIX_SECONDS;
    this._gloom();
    this.energy = 0.3;
    this.script = [
      [1, 'thought', D.FIX_THOUGHTS.start],
      [2.5, 'tip', 'up'],
      [12, 'ping', [D.GROUP[0]], 4],
      [40, 'mumfood'],
      [70, 'mumcheck'],
    ];
    this._setObjectives([
      ['up', 'Get out of bed'],
      ['curtains', 'Open the curtains (small step)'],
      ['water', 'Drink some water (small step)'],
      ['food', 'Eat something (small step)'],
      ['reply', 'Reply to ONE friend, honestly (phone)'],
      ['mum', 'Tell Mum how you really feel (door)'],
      ['appt', 'Book an appointment for help (laptop)'],
      ['wardrobe', 'Put on a clean hoodie (optional)', true],
    ]);
    this._enterBed(true);
    show('hud');
    this.phase = 'play';
  }

  // ================================================================ main loop
  update(dt) {
    const playing = this.phase === 'play';
    if (playing || this.phase === 'ending') this.player.update(dt, this.input);
    this._updateCloud(dt);
    this._bobMarker(dt);
    this._visuals(dt);
    if (!playing) return;
    this.t += dt;
    while (this.eventIdx < this.script.length && this.t >= this.script[this.eventIdx][0]) this._event(this.script[this.eventIdx++]);
    if (this.mumPending && this.t >= this.mumNext && !this.busy) this._mumNag();
    if (this.mode === 'night' && this.mumPending && this.inBed && !this.busy && this.t >= (this.mumAutoAt || 0) && this.mumAutoAt) { this.mumAutoAt = 0; this._talkMum(); }
    if (this.inBed) this._updateBed(dt);
    else {
      // being up drains energy (slowly in the fix-it run)
      if (!this.busy) this.energy = Math.max(0, this.energy - dt * (this.mode === 'night' ? 0.0045 : 0.0012));
      if (this.mode === 'night' && this.energy <= 0.001 && !this.busy) this._lieDown();
      if (this.mode === 'night' && this.t >= this.nextThought && !this.busy) { this.nextThought = this.t + 13; this.ui.thought(D.NIGHT_THOUGHTS[1 + (this.thoughtI++ % (D.NIGHT_THOUGHTS.length - 1))], 3000); }
      this._updateInteract();
    }
    this._updateHints();
    this._updateHud();
    if (!this.ended && this.t >= this.duration) {
      if (this.mode === 'night') this._endNight();
      else this._fixTimeout();
    }
  }

  _event([, type, a, b]) {
    if (this.ended) return;
    if (type === 'thought') this.ui.thought(a, 3000);
    if (type === 'tip') { this.ui.tip(this.input.touch ? "Sam's in bed. Keep tapping the yellow button to get up." : "Sam's in bed. Keep pressing E (again and again) to get up.", 7000); this.hint.lastTip = this.t; }
    if (type === 'ping') {
      this.unread += b;
      $('phonetitle').textContent = 'Uni Group Chat';
      this.ui.phoneShow(a, this._clockText());
      this.audio.play('buzz', { volume: 0.4 });
      this.ui.burst(`${this.unread} unread`, PHONE, { small: true, color: '#9aa3ad' });
      clearTimeout(this._phT); this._phT = setTimeout(() => { if (!this.busy) this.ui.phoneHide(); }, 3500);
      if (this.mode === 'night') setTimeout(() => this.ui.thought(this.unread > 30 ? "I'll reply later." : "Can't face it.", 2200), 1200);
    }
    if (type === 'mumfood') { this.audio.play('knock', { volume: 0.6 }); this.ui.speech(D.FOOD.mum, DOOR, { ms: 3200 }); }
    if (type === 'mumcheck') this._mumArrive(D.MUM_CHECK);
    if (type === 'sky') {
      this._setSky(a);
      if (a === 'night') { const L = this.room.lights; L.hemi.intensity = this.lightBase.hemi * 0.4; L.sun.intensity = this.lightBase.sun * 0.2; }
    }
    if (type === 'mumnight') this._mumArrive(D.MUM_NIGHT);
  }

  // ================================================================ bed + getting up
  _enterBed(start) {
    const p = this.player;
    if (!start) this._blink();
    p.drop(); p.pose = { ...BED_POSE }; p.mode = 'frozen';
    p.camOverride = { pos: BED_CAM.pos, look: BED_CAM.look, speed: start ? 50 : 3 };
    this.inBed = true; this.upP = 0;
    const li = document.querySelector('#objectives li[data-id="up"]');
    if (li && this.mode === 'night') li.classList.remove('done');
  }

  _getUp() {
    const p = this.player;
    this._blink();
    this.inBed = false;
    p.reset(OUT_OF_BED.pos, OUT_OF_BED.yaw + Math.PI, OUT_OF_BED.yaw);
    p.mode = 'walk'; p.targetFacing = undefined;
    if (this.done.wardrobe) p.setOutfit(0x2a9d8f);
    p.speedMul = this.mode === 'night' ? 0.5 : 0.6 + this.colour * 0.4;
    this.ui.setPrompt(null); hide('tip');
    this._done('up');
    if (this.mode === 'fix') this._give('up');
    this.ui.thought(this.mode === 'night' ? D.GET_UP.nightUp : D.GET_UP.fixUp, 2800);
    this._progress();
  }

  _updateBed(dt) {
    if (this.busy) return;
    const night = this.mode === 'night';
    this.upP = Math.max(0, this.upP - dt * (night ? 0.3 : 0.18));
    this.ui.setPrompt(this.upP > 0.05 ? 'Keep going...' : D.GET_UP.prompt, this.input.touch, 'Up');
    if (this.input.consumeInteract()) {
      this.upP += night ? 0.13 : 0.17;
      this.audio.play('thud', { volume: 0.15, rate: 1.5 + this.upP });
      this.player.pose = { ...BED_POSE, rx: BED_POSE.rx + this.upP * 0.9, y: BED_POSE.y + this.upP * 0.15 };
      if (night && this.upP > 0.55 && this.upP < 0.64 && Math.random() < 0.5) { this.upP = 0.2; this.ui.thought(rand(D.GET_UP.nightFail), 1800); this.audio.play('breath', { volume: 0.4 }); }
      if (this.upP >= 1) this._getUp();
      this._progress();
    } else if (this.player.pose && this.upP < 0.02) this.player.pose = { ...BED_POSE };
    else if (this.player.pose) this.player.pose = { ...BED_POSE, rx: BED_POSE.rx + this.upP * 0.9, y: BED_POSE.y + this.upP * 0.15 };
    // lying in bed: time slips away (first run)
    if (night) this.clockAdd += dt * 40;
  }

  async _lieDown() {
    if (this.busy || this.ended) return;
    this.busy = true;
    this.ui.thought(rand(D.GET_UP.lieDown), 2000);
    this.audio.play('breath', { volume: 0.5 });
    await wait(1400);
    this._enterBed(false);
    this.lieDowns++;
    // hours vanish
    const jump = 5400 + Math.random() * 1800;
    for (let i = 0; i < 20; i++) { this.clockAdd += jump / 20; this._updateHud(); await wait(45); }
    this.ui.toast(`${(jump / 3600).toFixed(1)} hours later...`, 2200);
    this.energy = 0.24;
    this.busy = false;
  }

  // ================================================================ energy + colour
  _cost(k) { this.energy = Math.max(0, this.energy - (COST[k] || 0.05)); }
  _give(k) {
    this.energy = Math.min(1, this.energy + (GIVE[k] || 0.04));
    this.colour = Math.min(1, this.colour + 0.12);
    this.player.speedMul = 0.6 + this.colour * 0.4;
    this.ui.burst('+ energy', V(this.player.position.x, 2.2, this.player.position.z), { small: true, color: '#9de0d5', ms: 1100 });
    this.audio.play('sparkle', { volume: 0.4 });
  }

  _visuals(dt) {
    const active = this.phase === 'play' || this.phase === 'ending';
    const e = this.energy;
    $('stressfill').style.width = Math.round(4 + e * 96) + '%';
    $('stressbox').classList.toggle('high', e < 0.12);
    $('vignette').style.opacity = active ? clamp(0.55 - this.colour * 0.5, 0, 0.6).toFixed(2) : 0;
    if (!active) return;
    this.player.stress = 0;
    const sat = this.mode === 'night' ? 0.35 : 0.35 + this.colour * 0.65;
    const bri = this.mode === 'night' ? 0.92 : 0.92 + this.colour * 0.08;
    this.renderer.domElement.style.filter = sat > 0.98 ? '' : `saturate(${sat.toFixed(2)}) brightness(${bri.toFixed(2)})`;
    const lvl = this.mode === 'night' ? 0.45 : 0.45 + this.colour * 0.55;
    if (Math.abs(lvl - this._mus) > 0.04) { this._mus = lvl; this.audio.musicTo(lvl, 0.85 + (lvl - 0.45) * 0.27); }
    if (this.droneLoop) this.droneLoop.set(this.mode === 'night' ? 0.08 : 0.08 * (1 - this.colour));
  }

  // ================================================================ the rain cloud
  _buildCloud() {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x8a92a0, gradientMap: this.ramp });
    for (const [x, y, z, r] of [[0, 0, 0, 0.2], [0.18, -0.03, 0.02, 0.15], [-0.18, -0.02, -0.02, 0.16], [0.07, 0.1, -0.04, 0.14], [-0.08, 0.08, 0.06, 0.13]]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), mat); s.position.set(x, y, z); g.add(s);
    }
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x8fb7e0 });
    dropMat.userData.outlineParameters = { visible: false };
    this.drops = [];
    for (let i = 0; i < 12; i++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.012), dropMat);
      d.position.set((Math.random() - 0.5) * 0.4, -Math.random() * 0.7, (Math.random() - 0.5) * 0.2);
      g.add(d); this.drops.push(d);
    }
    g.visible = false;
    this.room.room.add(g);
    this.cloud = g;
    this.cloudPos = V(0, 2.3, 0);
  }

  _updateCloud(dt) {
    if (!this.cloud.visible) return;
    const p = this.player.position, now = performance.now() / 1000;
    const tgt = this.inBed ? V(-2.6, 1.55, -2.55) : V(p.x, 2.05, p.z);
    this.cloudPos.lerp(tgt, Math.min(1, dt * 3));
    this.cloud.position.copy(this.cloudPos); this.cloud.position.y += Math.sin(now * 1.3) * 0.04;
    const size = this.mode === 'night' ? 1.15 : 1.15 * (1 - this.colour * 0.8);
    const s = THREE.MathUtils.lerp(this.cloud.scale.x, Math.max(0.05, size), Math.min(1, dt * 2));
    this.cloud.scale.setScalar(s);
    for (const d of this.drops) { d.position.y -= dt * 1.4; if (d.position.y < -0.75) d.position.y = -0.1; }
  }

  // ================================================================ curtains, sky, glass
  _setupCurtains() {
    this.curtains = [];
    this.room.placed.window[0].traverse(o => { if (o.name === 'Curtain' && !o.isMesh) this.curtains.push(o); });
    const box = new THREE.Box3();
    for (const c of this.curtains) {
      c.userData.open = { pos: c.position.clone(), scale: c.scale.clone() };
      box.setFromObject(c);
      const w = box.max.x - box.min.x, left = (box.min.x + box.max.x) / 2 < 0.6;
      const f = 0.82 / Math.max(0.05, w);
      c.scale.x *= f;
      c.updateMatrixWorld(true);
      box.setFromObject(c);
      const dx = left ? 0.62 - box.max.x : 0.58 - box.min.x;
      const ws = new THREE.Vector3(); c.parent.getWorldScale(ws);
      c.position.x += dx / ws.x;
      c.userData.closed = { pos: c.position.clone(), scale: c.scale.clone() };
      c.position.copy(c.userData.open.pos); c.scale.copy(c.userData.open.scale);
    }
  }
  _setCurtains(k) {
    for (const c of this.curtains) {
      c.position.lerpVectors(c.userData.open.pos, c.userData.closed.pos, k);
      c.scale.lerpVectors(c.userData.open.scale, c.userData.closed.scale, k);
    }
  }
  async _animCurtains(from, to, ms) {
    const steps = Math.max(1, Math.round(ms / 30));
    for (let i = 1; i <= steps; i++) { this._setCurtains(from + (to - from) * (i / steps)); await wait(30); }
  }

  _setSky(kind) {
    if (kind === 'night') { this.room.sky.material.map = this.skyOld; this.room.sky.material.needsUpdate = true; return; }
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 384);
    if (kind === 'grey') { g.addColorStop(0, '#8d96a3'); g.addColorStop(1, '#c4c9cf'); }
    else if (kind === 'dusk') { g.addColorStop(0, '#3b3f63'); g.addColorStop(1, '#a58a9a'); }
    else { g.addColorStop(0, '#5fb0ee'); g.addColorStop(0.7, '#bfe3ff'); g.addColorStop(1, '#fff3c8'); }
    x.fillStyle = g; x.fillRect(0, 0, 512, 384);
    if (kind === 'sun') { x.fillStyle = '#fff6c0'; x.beginPath(); x.arc(380, 90, 40, 0, 7); x.fill(); }
    if (kind !== 'dusk') {
      x.fillStyle = kind === 'grey' ? 'rgba(235,238,242,.8)' : 'rgba(255,255,255,.9)';
      [[110, 70], [260, 110], [420, 60]].forEach(([cx, cy]) => { x.beginPath(); x.ellipse(cx, cy, 60, 20, 0, 0, 7); x.ellipse(cx + 34, cy - 12, 36, 18, 0, 0, 7); x.fill(); });
    }
    let px = 0, seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (px < 512) {
      const w = 60 + r() * 50, h = 80 + r() * 60;
      x.fillStyle = kind === 'sun' ? '#a08a8a' : kind === 'dusk' ? '#2c2840' : '#7f7f88'; x.fillRect(px, 384 - h, w, h);
      x.beginPath(); x.moveTo(px - 4, 384 - h); x.lineTo(px + w / 2, 384 - h - 40); x.lineTo(px + w + 4, 384 - h); x.fill();
      px += w + 6;
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.room.sky.material.map = tex; this.room.sky.material.needsUpdate = true;
  }

  _buildGlass() {
    const g = new THREE.Group();
    const glassMat = new THREE.MeshToonMaterial({ color: 0xcfe8f5, gradientMap: this.ramp, transparent: true, opacity: 0.75 });
    const waterMat = new THREE.MeshToonMaterial({ color: 0x7fb8e0, gradientMap: this.ramp });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.12, 12, 1, true), glassMat); cup.position.y = 0.06;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.08, 12), waterMat); water.position.y = 0.045;
    g.add(cup, water);
    g.position.copy(GLASS);
    g.visible = false;
    this.room.room.add(g);
    this.glass = g; this.glassWater = water;
  }

  // ================================================================ interacting
  _hotspots() {
    const f = this.mode === 'fix', list = [];
    const add = (id, label, short) => list.push({ id, ...SPOTS[id], label, short });
    add('phone', 'Look at your phone', 'Phone');
    if (!this.done.water || !f) add('water', 'Drink some water', 'Drink');
    add('curtains', this.curtainsOpen ? 'Look out of the window' : 'Open the curtains', this.curtainsOpen ? 'Window' : 'Curtains');
    add('pizza', 'Eat the cold pizza', 'Eat');
    add('drawers', f ? 'Find a cereal bar in the drawers' : 'Look in the drawers', 'Drawers');
    add('wardrobe', 'Get dressed', 'Dress');
    add('computer', 'Use the laptop', 'Laptop');
    add('door', this.mumPending ? 'Talk to Mum' : f ? 'Go to the door' : 'Leave for your seminar', 'Door');
    add('bed', 'Lie down', 'Bed');
    add('duck', 'Look at the duck', 'Duck');
    add('plant', f ? 'Water the plant' : 'Look at the plant', 'Plant');
    return list;
  }

  _updateInteract() {
    const p = this.player.position;
    let best = null, bd = Infinity;
    if (!this.busy) for (const h of this._hotspots()) {
      const d = Math.hypot(p.x - h.x, p.z - h.z);
      if (d < h.r && d < bd) { best = h; bd = d; }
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
        case 'phone': await this._phone(); break;
        case 'water': await this._water(); break;
        case 'curtains': await this._curtains(); break;
        case 'pizza': await this._food('pizza'); break;
        case 'drawers': await this._food('drawers'); break;
        case 'wardrobe': await this._wardrobe(); break;
        case 'computer': await this._laptop(); break;
        case 'door': await this._door(); break;
        case 'bed': this.busy = false; this._enterBed(false); return;
        default: await this._egg(h.id);
      }
    } finally {
      this.input.consumeInteract();
      if (!this.ended && !this.inBed) { this.busy = false; p.camOverride = null; if (p.mode === 'frozen' || p.mode === 'type') p.mode = 'walk'; }
      else if (!this.ended) this.busy = false;
      this.ui.phoneHide();
    }
  }

  async _curtains() {
    const p = this.player;
    p.faceTowards(0.6, -3.5);
    if (this.curtainsOpen) { this.ui.thought(this.mode === 'fix' ? D.EGGS5.window[this.foxI++ % 2] : 'Grey.', 2400); if (this.mode === 'fix') this.room.fox.visible = true; await wait(600); return; }
    this.audio.play('swish', { volume: 0.7 });
    if (this.mode === 'night') {
      await this._animCurtains(1, 0.55, 400);
      $('flash').classList.remove('dark', 'hidden', 'go'); void $('flash').offsetWidth; $('flash').classList.add('go');
      this.ui.thought(D.CURTAINS.night, 2400);
      await wait(1100);
      this.audio.play('swish', { volume: 0.5 });
      await this._animCurtains(0.55, 1, 400);
      this._cost('curtains');
      return;
    }
    await this._animCurtains(1, 0, 900);
    this.curtainsOpen = true;
    this._setSky('sun');
    const L = this.room.lights;
    L.hemi.intensity = this.lightBase.hemi * 0.9; L.sun.intensity = this.lightBase.sun; L.hemi.color.setHex(0xfff4e0);
    this.sunLight.intensity = 3.5;
    this.birdLoop = this.audio.loop('birds', 0.25);
    this.ui.thought(D.CURTAINS.fix, 2600);
    this._done('curtains'); this._give('curtains');
    await wait(900);
  }

  async _water() {
    const p = this.player;
    p.faceTowards(GLASS.x, GLASS.z);
    if (this.mode === 'night') { this.ui.thought(D.WATER.night, 2000); this._cost('water'); await wait(700); return; }
    p.carry(this.glass);
    this.audio.play('gulp', { volume: 0.7 });
    await wait(900);
    this.glassWater.visible = false;
    p.drop(); this.room.room.add(this.glass); this.glass.position.copy(GLASS);
    this.ui.thought(D.WATER.fix, 2600);
    this._done('water'); this._give('water');
    await wait(600);
  }

  async _food(where) {
    const p = this.player;
    if (where === 'pizza') {
      p.faceTowards(-1.3, -0.6);
      this.ui.thought(D.FOOD.pizza[Math.min(this.pizzaI++, 1)], 2400);
      if (this.mode === 'fix') setTimeout(() => this.ui.tip('Try the drawers by the door: there might be something better than Monday\'s pizza.', 4000), 1800);
      else this._cost('food');
      await wait(800); return;
    }
    p.faceTowards(-0.8, 3.5);
    this.audio.play('drawer', { volume: 0.7 });
    await wait(500);
    if (this.mode === 'night') { this.ui.thought(D.FOOD.drawersNight, 2600); this._cost('food'); await wait(600); return; }
    if (this.done.food) { this.ui.thought('Saving the other one for later.', 2000); await wait(500); return; }
    this.audio.play('paper', { volume: 0.6 });
    await wait(700);
    this.audio.play('gulp', { volume: 0.5 });
    this.ui.thought(D.FOOD.fix, 2800);
    this._done('food'); this._give('food');
    await wait(900);
  }

  async _wardrobe() {
    const p = this.player;
    p.faceTowards(-4.3, 0.9);
    if (this.mode === 'night') { this.ui.thought(D.WARDROBE.night, 2600); this._cost('wardrobe'); await wait(700); return; }
    if (this.done.wardrobe) { this.ui.thought('Already in the clean hoodie.', 1800); await wait(400); return; }
    this.audio.play('swish', { volume: 0.6 });
    this._blink(); await wait(250);
    p.setOutfit(0x2a9d8f);
    this.ui.thought(D.WARDROBE.fix, 2600);
    this._done('wardrobe'); this._give('wardrobe');
    await wait(800);
  }

  // ---------------------------------------------------------------- phone
  async _phone() {
    const p = this.player;
    p.faceTowards(-1.25, -3.16);
    this.audio.play('ui_click', { volume: 0.5 });
    $('cmsgs').innerHTML = '';
    for (const [who, text] of D.GROUP) this._msg(text, 'them', who);
    if (this.unread > D.UNREAD_START) this._msg(`+ ${this.unread - 3} more`, 'sys');
    $('ctext').textContent = '';
    show('composer');
    await wait(900);
    if (this.mode === 'night') {
      for (const d of D.DRAFTS) {
        await this._typeText(d);
        await wait(600);
        await this._deleteText();
        await wait(300);
      }
      this.ui.thought(D.DRAFT_GIVEUP, 2800);
      this._cost('reply');
      await wait(1600);
      hide('composer');
      this.audio.play('thud', { volume: 0.3 });
      this.ui.burst('*face down*', PHONE, { small: true, color: '#9aa3ad' });
      return;
    }
    if (this.replied) { this.ui.thought("Priya's coming at 11 tomorrow.", 2000); await wait(1400); hide('composer'); return; }
    if (this.energy < NEED.reply) {
      await this._typeText('hey');
      await wait(500); await this._deleteText();
      this.ui.thought(D.BOOK.needEnergy, 2800);
      this.ui.tip('Big steps need a bit more energy. Try the small steps first: the curtains, some water, something to eat.', 5000);
      await wait(1600); hide('composer'); return;
    }
    for (;;) {
      const c = await this.ui.choose('Reply to Priya', D.REPLY_OPTIONS.map(o => o.say));
      if (c < 0) { hide('composer'); return; }
      const o = D.REPLY_OPTIONS[c];
      await this._typeText(o.say.replace(/"/g, ''));
      await wait(300);
      if (!o.honest) { this.ui.thought(o.think, 2800); await wait(1200); await this._deleteText(); continue; }
      $('ctext').textContent = '';
      this._msg(o.say.replace(/"/g, ''), 'me', `${this._clockText()} ✓✓`);
      this.audio.play('pop', { volume: 0.7 });
      await wait(1400);
      const tp = this._msg('Priya is typing...', 'typing');
      await wait(1600);
      tp.remove();
      this._msg(D.PRIYA_REPLY[0][1], 'them', 'Priya');
      this.audio.play('ping', { volume: 0.5 });
      this.replied = true;
      this._done('reply'); this._give('reply');
      await wait(1200);
      this.ui.thought('She actually wants to see me.', 2400);
      await wait(1600);
      hide('composer');
      return;
    }
  }

  _msg(text, who, small) {
    const el = document.createElement('div');
    el.className = 'cm' + (who === 'me' ? ' me' : who === 'sys' ? ' sys' : who === 'typing' ? ' typing' : '');
    if (small && who === 'them') { const b = document.createElement('b'); b.textContent = small + ': '; el.appendChild(b); }
    el.appendChild(document.createTextNode(text));
    if (small && who === 'me') { const s = document.createElement('small'); s.textContent = small; el.appendChild(s); }
    $('cmsgs').appendChild(el);
    while ($('cmsgs').children.length > 7) $('cmsgs').firstChild.remove();
    return el;
  }
  async _typeText(str) {
    const box = $('ctext');
    for (const ch of str) {
      box.textContent += ch;
      if (ch !== ' ') this.audio.play('type_' + (1 + Math.floor(Math.random() * 3)), { volume: 0.3, rate: 0.9 });
      await wait(this.mode === 'night' ? 120 + Math.random() * 90 : 60 + Math.random() * 40);   // slow, heavy typing
    }
  }
  async _deleteText() {
    const box = $('ctext');
    while (box.textContent.length) { box.textContent = box.textContent.slice(0, -1); await wait(30); }
  }

  // ---------------------------------------------------------------- laptop
  _sitAtDesk() {
    const p = this.player;
    p.root.position.copy(DESK_SPOT.pos); p.facing = p.targetFacing = DESK_SPOT.facing;
    p.mode = 'type'; p.camOverride = { pos: TYPE_CAM.pos, look: TYPE_CAM.look, speed: 5 };
  }
  _showScreen(cap) {
    $('docview').appendChild(this.room.screen.canvas);
    $('docview').querySelector('.dvcap').textContent = cap;
    show('docview'); document.body.classList.add('typing');
  }
  _hideScreen() { hide('docview'); document.body.classList.remove('typing'); }

  async _laptop() {
    this._sitAtDesk();
    if (this.mode === 'night') {
      for (;;) {
        this.showCount++;
        this._drawShow(true); this._showScreen("Sam's laptop");
        const c = await this.ui.choose(`${D.SHOW.still} (Episode ${6 + this.showCount} of 10)`, ['Next episode', 'Close the laptop']);
        if (c !== 0) { this.ui.thought('...and do what instead?', 2200); await wait(1200); break; }
        this._drawShow(false);
        this.ui.thought(D.SHOW.night[(this.showCount - 1) % D.SHOW.night.length], 2200);
        for (let i = 0; i < 15; i++) { this.clockAdd += 2700 / 15; this._updateHud(); await wait(60); }
        this.ui.toast('45 minutes later...', 1500);
        await wait(900);
        if (this.showCount >= 4 || this.ended) break;
      }
      this._hideScreen();
      return;
    }
    if (this.done.appt) { this._drawBooked(); this._showScreen("Sam's laptop"); this.ui.thought('Booked. It\'s in the diary.', 2000); await wait(2200); this._hideScreen(); return; }
    this._drawShow(true); this._showScreen("Sam's laptop");
    await wait(600);
    this.ui.thought(D.SHOW.fixLine, 2400);
    await wait(1400);
    if (this.energy < NEED.appt) {
      this.ui.thought(D.BOOK.needEnergy, 2800);
      this.ui.tip('Booking help is a big step. Do a few small ones first (curtains, water, food), then come back.', 5000);
      await wait(1800); this._hideScreen(); return;
    }
    this._drawBook(); this.audio.play('ui_click', { volume: 0.5 });
    await wait(500);
    const c = await this.ui.choose(D.BOOK.title, [...D.BOOK.opts, 'Not right now']);
    if (c < 0 || c === 2) { this._hideScreen(); return; }
    this.apptChoice = c;
    this._drawBooked();
    this.audio.play('chime', { volume: 0.6 });
    this.ui.thought(D.BOOK.done, 2800);
    this._done('appt'); this._give('appt');
    await wait(2400);
    this._hideScreen();
  }

  _drawShow(prompt) {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#0d0d12'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2b2d42'); g.addColorStop(1, '#1b1b26');
    ctx.fillStyle = g; ctx.fillRect(40, 40, W - 80, H - 140);
    ctx.fillStyle = '#9aa3ad'; ctx.font = 'bold 30px Poppins, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`Some Show · S2 E${6 + this.showCount}`, 60, H - 60);
    ctx.fillStyle = '#ef6f5e'; ctx.fillRect(40, H - 100, (W - 80) * 0.97, 8);
    if (prompt) {
      ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 54px Poppins, sans-serif';
      ctx.fillText(D.SHOW.still, W / 2, H / 2 - 40);
      ctx.fillStyle = '#ef6f5e'; ctx.fillRect(W / 2 - 180, H / 2 + 20, 360, 70);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 34px Poppins, sans-serif'; ctx.fillText('Yes, next episode', W / 2, H / 2 + 56);
      ctx.textAlign = 'left';
    }
    texture.needsUpdate = true;
  }
  _drawBook() {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#f4f7fb'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3d5a8a'; ctx.fillRect(0, 0, W, 70);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px Poppins, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('Book an appointment', 30, 36);
    ctx.fillStyle = '#28283c'; ctx.font = 'bold 30px Poppins, sans-serif';
    ctx.fillText('How are you feeling?', 40, 130);
    ctx.font = '26px Poppins, sans-serif';
    ctx.fillText('Low for a few weeks. Tired all the time.', 40, 180);
    ctx.fillText('Not going to lectures. Not eating much.', 40, 220);
    ctx.font = 'bold 28px Poppins, sans-serif';
    ctx.fillText('Pick a time:', 40, 300);
    [['Uni Wellbeing Service', 'Thu 11:00'], ['GP (doctor)', 'Fri 09:20']].forEach(([a, b], i) => {
      ctx.fillStyle = '#e1e9f5'; ctx.fillRect(40, 340 + i * 90, W - 80, 70);
      ctx.fillStyle = '#28283c'; ctx.fillText(a, 64, 375 + i * 90); ctx.textAlign = 'right'; ctx.fillText(b, W - 64, 375 + i * 90); ctx.textAlign = 'left';
    });
    texture.needsUpdate = true;
  }
  _drawBooked() {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#eaf6f1'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2a9d8f'; ctx.font = 'bold 120px Poppins, sans-serif'; ctx.fillText('✓', W / 2, 180);
    ctx.fillStyle = '#28283c'; ctx.font = 'bold 46px Poppins, sans-serif'; ctx.fillText('Appointment booked', W / 2, 310);
    ctx.font = '32px Poppins, sans-serif';
    ctx.fillText(this.apptChoice === 1 ? 'GP (doctor) · Friday 09:20' : 'Uni Wellbeing Service · Thursday 11:00', W / 2, 380);
    ctx.font = '26px Poppins, sans-serif'; ctx.fillStyle = '#5a6a6a';
    ctx.fillText("You've done the hard bit by booking.", W / 2, 450);
    ctx.textAlign = 'left';
    texture.needsUpdate = true;
  }

  // ---------------------------------------------------------------- door + Mum
  async _door() {
    const p = this.player;
    p.faceTowards(2.4, 3.5);
    if (this.mumPending) { await this._talkMum(); return; }
    if (this.mode === 'night') {
      this.ui.thought(D.SEMINAR.night, 3000);
      this._cost('seminar');
      await wait(1600);
      return;
    }
    if (!this.done.mum) {
      if (this.energy < NEED.mum) {
        this.ui.thought("I want to tell Mum. I just... haven't got it in me yet.", 2800);
        this.ui.tip('Telling someone is a big step. A few small ones first (curtains, water, food) will give Sam the energy.', 5000);
        await wait(1500); return;
      }
      this.ui.speech('MUM? HAVE YOU GOT A MINUTE?', V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 2000 });
      await wait(1400);
      this.audio.play('mumble_2', { volume: 0.7 });
      this.ui.speech("COMING, LOVE!", DOOR, { ms: 1600 });
      await wait(1600);
      this.mumPending = true; this.mumStage = 1; this.mumNext = this.t + 30;
      await this._talkMum();
      return;
    }
    this.ui.thought(D.SEMINAR.fix, 2600);
    await wait(800);
  }

  _mumArrive(line) {
    if (this.ended) return;
    if (this.mode === 'fix' && this.done.mum) return;
    this.mumPending = true; this.mumStage = 1; this.mumNext = this.t + (this.mode === 'night' ? 30 : 18);
    this.audio.play('knock', { volume: 0.7 });
    setTimeout(() => this.audio.play('mumble_2', { volume: 0.7 }), 350);
    this.ui.burst('knock knock', DOOR.clone().add(V(0, 0.25, 0)), { small: true, color: '#f2b134' });
    setTimeout(() => this.ui.speech(line, DOOR, { ms: 4000 }), 300);
    this.mumAutoAt = this.t + 1.8;   // first run: if Sam's in bed, Sam answers from bed
  }
  _mumNag() {
    if (this.mumStage === 1) {
      this.mumStage = 2; this.mumNext = this.t + 12;
      this.audio.play('knock', { volume: 0.5 });
      this.ui.speech('SAM, LOVE?', DOOR, { ms: 1800 });
    } else {
      this.mumPending = false;
      this.ui.speech(this.mode === 'night' ? D.MUM_NIGHT_REPLY : "OKAY... I'M DOWNSTAIRS IF YOU NEED ME, LOVE.", DOOR, { ms: 2400 });
      if (this.mode === 'night' && !this.ended) this._endNight();
    }
  }

  async _talkMum() {
    const p = this.player;
    this.busy = true;
    try {
      if (this.mode === 'night') {
        const c = await this.ui.choose('Mum, through the door', D.MUM_NIGHT_OPTS, false);
        const say = D.MUM_NIGHT_OPTS[c].replace(/"/g, '');
        this.ui.speech(say, this.inBed ? V(-2.6, 1.3, -2.4) : V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 2000 });
        await wait(1500);
        this.mumPending = false;
        this.audio.play('mumble_1', { volume: 0.6, rate: 0.9 });
        this.ui.speech(D.MUM_NIGHT_REPLY, DOOR, { ms: 2400 });
        await wait(2400);
        this._endNight();
        return;
      }
      if (this.energy < NEED.mum) {
        this.ui.thought("I can't say it yet. Not enough in the tank.", 2400);
        const c = await this.ui.choose('Mum, through the door', ['"I\'m fine."']);
        this.ui.speech("I'm fine.", V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 1800 });
        await wait(1200);
        this.ui.speech('OKAY, LOVE... SHOUT IF YOU NEED ME.', DOOR, { ms: 2400 });
        this.mumPending = false;
        this.ui.tip('Telling someone is a big step. Do some small ones first, then go to the door and call Mum.', 5000);
        return c;
      }
      for (;;) {
        const c = await this.ui.choose('Mum, through the door', D.MUM_FIX_OPTS.map(o => o.say));
        if (c < 0) return;
        const o = D.MUM_FIX_OPTS[c];
        this.ui.speech(o.say.replace(/"/g, ''), V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: o.honest ? 3200 : 1800 });
        await wait(o.honest ? 2400 : 1300);
        this.audio.play('mumble_2', { volume: 0.7, rate: o.honest ? 0.9 : 1 });
        this.ui.speech(o.reply, DOOR, { ms: o.honest ? 5200 : 2000 });
        if (!o.honest) { await wait(1600); this.ui.thought("That's what I've said all week. It's not true.", 2600); await wait(1800); continue; }
        this.mumPending = false;
        this._done('mum'); this._give('mum');
        await wait(2600);
        this.ui.thought("I thought she'd be cross. She wasn't.", 2600);
        await wait(1400);
        return;
      }
    } finally { this.busy = false; }
  }

  async _egg(id) {
    const p = this.player;
    if (id === 'duck') { p.faceTowards(4.3, -1.98); this.ui.burst('quack', V(4.3, 1.05, -1.98), { small: true, color: '#ffd23f' }); this.ui.thought(D.EGGS5.duck[this.duckI++ % 2], 2400); }
    if (id === 'plant') {
      p.faceTowards(4.05, -3.08);
      if (this.mode === 'fix') { this.ui.thought(D.EGGS5.plant[Math.min(this.plantI++, 1)], 2600); if (this.plantI === 1) this._give('plant'); }
      else this.ui.thought("The plant's drooping. Same.", 2200);
    }
    await wait(700);
  }

  // ================================================================ endings
  async _endNight() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('tip'); hide('composer'); this._hideScreen(); this.marker.visible = false;
    if (!this.inBed) { this.ui.thought('Might as well go to bed.', 2000); await wait(1500); this._enterBed(false); }
    p.camOverride = { pos: V(-0.6, 2.5, 0.2), look: V(-2.6, 0.6, -2.4), speed: 1.2 };
    await wait(1500);
    this.ui.phoneClear();
    $('phonetitle').textContent = 'Kyle';
    this.ui.phoneShow(D.KYLE_LATE, '23:04');
    this.audio.play('buzz', { volume: 0.4 });
    this.ui.burst(`${this.unread + 1} unread`, PHONE, { small: true, color: '#9aa3ad' });
    await wait(2600);
    this.ui.phoneHide();
    this.ui.thought("I'll reply tomorrow.", 2400);
    await wait(2200);
    this.audio.play('click_switch', { volume: 0.7 });
    this.room.lights.lampLight.intensity = 0;
    this.ui.thought('Same again tomorrow.', 2600);
    await wait(2600);
    show('blackout');
    requestAnimationFrame(() => $('blackout').classList.add('on'));
    await wait(2600);
    $('blackmsg').classList.add('on');
    await wait(4200);
    hide('hud');
    this.renderer.domElement.style.filter = '';
    this.phase = 'menu';
    this.flow.questions(this);
    $('blackout').classList.remove('on'); $('blackmsg').classList.remove('on');
    await wait(800);
    hide('blackout');
  }

  _fixReady() { return ['up', 'curtains', 'food', 'reply', 'mum', 'appt'].every(k => this.done[k]); }

  async _fixSuccess() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('tip'); this.marker.visible = false;
    this.colour = 1;
    this.ui.thought(D.FIX_THOUGHTS.done, 3600);
    // Sam sits in the sunshine by the window
    this._blink(); await wait(250);
    p.root.position.set(0.6, 0, -2.3); p.facing = p.targetFacing = Math.PI; p.mode = 'frozen';
    p.camOverride = { pos: V(-0.9, 1.9, -0.4), look: V(0.6, 1.1, -3.0), speed: 1.5 };
    this.cloud.visible = false;
    this.ui.burst('☀', V(0.6, 2.3, -2.6), { color: '#f2b134', ms: 1600 });
    this.audio.play('sparkle', { volume: 0.6 });
    p.happy = 0.5;
    await wait(2600);
    this.audio.play('knock', { volume: 0.5 });
    this.ui.speech("BREW'S OUTSIDE THE DOOR, LOVE. PROUD OF YOU.", DOOR, { ms: 3000 });
    await wait(3400);
    this.phase = 'menu'; hide('hud');
    this.renderer.domElement.style.filter = '';
    const did = ['Started tiny: got up, then opened the curtains and let the daylight in'];
    if (this.done.water) did.push('Drank some water');
    did.push('Ate something (not Monday\'s pizza)');
    if (this.done.wardrobe) did.push('Put on a clean hoodie');
    did.push('Replied honestly to ONE friend: Priya is coming round tomorrow');
    did.push('Told Mum how low things have been (she was kind about it)');
    did.push(this.apptChoice === 1 ? 'Booked a GP appointment for Friday' : 'Booked a chat with the uni Wellbeing Service for Thursday');
    if (this.plantI) did.push('Watered the plant. You\'re both trying.');
    this.flow.complete(this, did);
  }

  async _fixTimeout() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('composer'); this._hideScreen();
    this.ui.thought('The day slipped away again...', 2600);
    this.audio.play('fail', { volume: 0.4 });
    await wait(2600);
    this.phase = 'menu'; hide('hud');
    this.renderer.domElement.style.filter = '';
    this.flow.retry(this);
  }

  // ================================================================ HUD
  _clockSecs() { return START_CLOCK + this.t * (this.mode === 'night' ? 150 : 60) + this.clockAdd; }
  _clockText() {
    const s = Math.floor(this._clockSecs()) % 86400;
    return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
  }
  _updateHud() {
    $('clocktime').textContent = this._clockText();
    const s = this._clockSecs(), c = this.room.clock;
    c.second.rotation.z = -(s % 60) / 60 * Math.PI * 2;
    c.minute.rotation.z = -((s / 60) % 60) / 60 * Math.PI * 2;
    c.hour.rotation.z = -((s / 3600) % 12) / 12 * Math.PI * 2;
    if (this.inBed && !this.ended) {
      $('essayfill').style.width = Math.round(this.upP * 100) + '%';
      $('essaytext').textContent = 'Getting up...';
    } else {
      $('essayfill').style.width = Math.min(100, this.unread) + '%';
      $('essaytext').textContent = this.replied ? 'Messages: replied ✓' : `Unread messages: ${this.unread}`;
    }
    if (this.mode === 'fix' && !this.ended && !this.busy && this._fixReady()) this._fixSuccess();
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
    this.done[id] = true;
    const li = document.querySelector(`#objectives li[data-id="${id}"]`);
    if (li && !li.classList.contains('done')) { li.classList.add('done'); this.audio.play('pop', { volume: 0.5 }); }
    this._progress();
  }

  _blink() { const f = $('flash'); f.classList.add('dark'); f.classList.remove('hidden', 'go'); void f.offsetWidth; f.classList.add('go'); setTimeout(() => f.classList.remove('dark'), 700); }

  // ================================================================ hints
  _progress() { this.hint.since = this.t; }

  _updateHints() {
    const f = this.mode === 'fix';
    let key = null;
    if (this.busy || this.ended) key = null;
    else if (this.inBed) key = 'up';
    else if (this.mumPending) key = 'door';
    else if (f) {
      if (!this.done.curtains) key = 'curtains';
      else if (!this.done.water) key = 'water';
      else if (!this.done.food) key = 'drawers';
      else if (!this.done.reply && this.energy >= NEED.reply) key = 'phone';
      else if (!this.done.mum && this.energy >= NEED.mum) key = 'door';
      else if (!this.done.appt && this.energy >= NEED.appt) key = 'computer';
      else if (!this.done.wardrobe) key = 'wardrobe';
      else key = !this.done.reply ? 'phone' : !this.done.mum ? 'door' : 'computer';
    } else {
      if (!this.done.curtains) key = 'curtains';
      else key = 'phone';
    }
    if (key !== this.hint.key) this.hint = { key, since: this.t, lastTip: -99 };
    const stuck = key && this.t - this.hint.since > (key === 'up' ? 5 : f ? 7 : 10);
    const near = this.nearby && this.nearby.id === key;
    this.marker.visible = !!(stuck && !near && MARKS[key] && key !== 'up');
    if (this.marker.visible) this.markerBase = MARKS[key];
    if (stuck && this.t - this.hint.lastTip > 13) {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      const tips = {
        up: this.input.touch ? 'Keep tapping the yellow button, fast, to get Sam out of bed.' : 'Keep pressing E, fast, to get Sam out of bed.',
        door: `Mum's at the door. Walk over and ${tap}.`,
        curtains: `Start small: open the curtains. Walk to the window and ${tap}.`,
        water: `Small step: the glass of water is on the table by the lamp. Walk over and ${tap}.`,
        drawers: `Small step: there's a cereal bar in the drawers by the door. Walk over and ${tap}.`,
        phone: `Reply to one friend: the phone is by the bed. Walk over and ${tap}.`,
        computer: `Book an appointment on the laptop (desk). Walk over and ${tap}.`,
        wardrobe: `Optional small step: a clean hoodie from the wardrobe.`,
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
}
