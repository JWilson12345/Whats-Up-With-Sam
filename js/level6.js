// SCENARIO 6: "Fine, Thanks" (the answer is BOTTLING IT UP, then burnout)
//
// NIGHT    Saturday morning. Everything from scenarios 1-5 is still there: the essays, the
//          friends, no sleep, money, the heavy feeling. Every time Sam says "fine, thanks",
//          that worry jumps into Sam's backpack. The bag swells, Sam slows down and the smile
//          stays painted on while the sweat pours. At the door the bag is too big to carry:
//          it bursts, and Sam is flattened. Mum: "ARE YOU OKAY?" Sam: "...Fine, thanks."
// FIX      Same morning, same overstuffed bag. Each honest answer takes a worry back out:
//          tell Priya the truth, say no to Bev, ask Dr Patel for help, write down how you feel,
//          put the phone on charge across the room. Then the hardest one: tell Mum.
//          For the first time in the game, the door opens.
//
// All the words live in js/dialogue6.js.
import * as THREE from '../lib/three.module.js';
import * as D from './dialogue6.js';

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');
const wait = ms => new Promise(r => setTimeout(r, ms));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;

const NIGHT_SECONDS = 100;
const FIX_SECONDS = 200;
const START_CLOCK = 8 * 3600 + 30 * 60;
const START = { pos: V(0.3, 0, 0.4), yaw: 0.7 };
const DESK_SPOT = { pos: V(3.38, 0, -1.5), facing: Math.PI / 2 };
const TYPE_CAM = { pos: V(1.85, 2.2, 0.3), look: V(3.8, 1.0, -1.6) };
const DOOR = V(2.4, 1.95, 3.35);
const PHONE = V(-1.25, 0.9, -3.16);
const WORRY_ORDER = ['essay', 'people', 'phone', 'money', 'low'];
const WORRY_LOOK = {
  essay: { emoji: '📚', color: '#3d5a8a', from: V(4.0, 1.1, -1.5) },
  people: { emoji: '💬', color: '#7b5ea7', from: V(-1.25, 0.8, -3.1) },
  phone: { emoji: '😴', color: '#2a9d8f', from: V(-2.6, 0.9, -2.6) },
  money: { emoji: '💷', color: '#e76f51', from: V(2.4, 0.3, 3.0) },
  low: { emoji: '🌧️', color: '#6b7280', from: V(0.6, 1.6, -3.2) },
};

const SPOTS = {
  phone: { x: -1.25, z: -2.6, r: 0.85 }, computer: { x: 3.35, z: -1.45, r: 0.75 }, notebook: { x: 3.45, z: -0.72, r: 0.5 },
  door: { x: 2.4, z: 3.0, r: 1.2 }, duck: { x: 3.55, z: -2.05, r: 0.45 }, plant: { x: 3.5, z: -2.75, r: 0.45 },
  window: { x: 0.6, z: -2.85, r: 0.75 }, books: { x: -3.65, z: 2.6, r: 0.6 },
};
const MARKS = { phone: V(-1.25, 1.1, -3.16), computer: V(4.15, 1.75, -1.5), notebook: V(3.6, 1.3, -0.72), door: V(2.4, 2.45, 3.2) };

export class Level6 {
  constructor({ room, player, input, ui, audio, camera, renderer, flow }) {
    Object.assign(this, { room, player, input, ui, audio, camera, renderer, flow });
    this.n = 6;
    this.phase = 'idle';
    room.placed.bed[0].traverse(o => { if (!this.ramp && o.isMesh && o.material.gradientMap) this.ramp = o.material.gradientMap; });
    this.phone = room.placed.phone[0];
    this.phoneHome = { parent: this.phone.parent, pos: this.phone.position.clone(), rot: this.phone.rotation.clone() };
    this.tokens = {};
    this._buildBag();
    this._buildHallway();
    this._buildMarker();
    this._reset();
  }

  // ================================================================ set-up
  activate() {
    $('meterlabel').textContent = 'Bottled up';
    $('clocklabel').textContent = 'Saturday · Work at 10:00';
    $('blackmsg').textContent = "Each problem on its own was manageable. Carrying all of them alone, and telling everyone \"fine\", wasn't.";
    const L = this.room.lights;
    if (!this.lightBase) this.lightBase = { ceil: L.ceilingGlow.intensity, hemi: L.hemi.intensity, lamp: L.lampLight.intensity, sun: L.sun.intensity, hemiColor: L.hemi.color.getHex() };
    if (!this.skyOld) this.skyOld = this.room.sky.material.map;
    const head = document.querySelector('#composer .chead');
    if (!this.cheadOld) this.cheadOld = head.innerHTML;
  }

  deactivate() {
    this._reset();
    const L = this.room.lights, b = this.lightBase;
    if (b) { L.ceilingGlow.intensity = b.ceil; L.hemi.intensity = b.hemi; L.lampLight.intensity = b.lamp; L.sun.intensity = b.sun; L.hemi.color.setHex(b.hemiColor); }
    if (this.skyOld) { this.room.sky.material.map = this.skyOld; this.room.sky.material.needsUpdate = true; }
    if (this.cheadOld) document.querySelector('#composer .chead').innerHTML = this.cheadOld;
    this.phase = 'idle';
    hide('hud');
  }

  _reset() {
    const p = this.player;
    p.drop();
    p.reset(START.pos, START.yaw + Math.PI, START.yaw);
    p.stress = 0; p.happy = 0; p.size = 1; p.pose = null; p.setOutfit(); p.targetFacing = undefined; p.speedMul = 1;
    p.extraScale = null; p.root.visible = true;
    this.bag.removeFromParent(); this.bag.scale.setScalar(1); this.bagS = 1;
    for (const st of this.straps) st.removeFromParent();
    for (const k of Object.keys(this.tokens)) this.tokens[k].removeFromParent();
    this.tokens = {};
    for (const m of this.burstBits || []) m.removeFromParent();
    this.burstBits = [];
    this.ui.clearFloating(); this.ui.phoneClear(); this.ui.closeChoices();
    ['thought', 'toast', 'tip', 'composer', 'docview', 'todo'].forEach(hide);
    document.body.classList.remove('typing');
    this.audio.musicTo(1, 1); this._mus = 1;
    this.marker.visible = false;
    // the door goes back to never opening
    const slab = this.room.doorSlab; slab.rotation.set(0, 0, 0); slab.position.set(0, 0, 0);
    this.hall.visible = false; this.hallLight.intensity = 0;
    const ph = this.phoneHome; ph.parent.add(this.phone); this.phone.position.copy(ph.pos); this.phone.rotation.copy(ph.rot);
    if (this.lightBase) {
      const L = this.room.lights, b = this.lightBase;
      L.ceilingGlow.intensity = b.ceil; L.hemi.intensity = b.hemi; L.lampLight.intensity = b.lamp; L.sun.intensity = b.sun; L.hemi.color.setHex(b.hemiColor);
    }
    $('stressbox').classList.remove('high');

    this.t = 0; this.busy = false; this.ended = false; this.eventIdx = 0; this.script = [];
    this.inBag = new Set(); this.done = {}; this.spike = 0; this.fines = 0;
    this.arrived = {}; this.answered = {};
    this.mumPending = false; this.mumStage = 0; this.mumNext = 0;
    this.duckI = 0; this.foxSeen = false; this.journal = false;
    this.hint = { key: null, since: 0, lastTip: -99 };
  }

  _morning() {
    const L = this.room.lights, b = this.lightBase;
    L.ceilingGlow.intensity = b.ceil * 0.5; L.hemi.intensity = b.hemi * 1.1; L.sun.intensity = b.sun * 1.2; L.lampLight.intensity = 0;
    L.hemi.color.setHex(0xfff4e0);
    this._setSky();
    this.player.parts.body.add(this.bag);
    for (const st of this.straps) this.player.parts.body.add(st);
  }

  startNight() {
    this.activate();
    this._reset();
    this.mode = 'night';
    this.duration = NIGHT_SECONDS;
    this._morning();
    this.script = [
      [1, 'thought', D.NIGHT_THOUGHTS.start],
      [3, 'tip'],
      [6, 'auto', 'phone'],
      [9, 'msg', 'people'],
      [18, 'msg', 'money'],
      [27, 'msg', 'essay'],
      [36, 'mum'],
      [50, 'auto', 'low'],
      [62, 'thought', D.NIGHT_THOUGHTS.smile],
      [72, 'autoreply'],
      [84, 'thought', D.NIGHT_THOUGHTS.heavy],
    ];
    this._setObjectives([['reply', 'Reply to your messages (phone)'], ['mum', 'Answer Mum (door)'], ['leave', 'Leave for work by 10:00 (door)']]);
    show('hud');
    this.phase = 'play';
  }

  startFix() {
    this.activate();
    this._reset();
    this.mode = 'fix';
    this.duration = FIX_SECONDS;
    this._morning();
    for (const k of WORRY_ORDER) { this.inBag.add(k); this._token(k, true); }
    this.bagS = this._bagTarget(); this.bag.scale.setScalar(this.bagS);
    for (const k of ['people', 'money', 'essay']) this.arrived[k] = true;
    this.script = [
      [1, 'thought', D.FIX_THOUGHTS.start],
      [3, 'tip'],
      [4, 'ping', 'people'],
      [45, 'mum'],
    ];
    this._setObjectives([
      ['people', 'Reply to Priya honestly (phone)'],
      ['money', 'Tell Bev the truth (phone)'],
      ['phone', 'Charge your phone across the room for tonight (phone)'],
      ['essay', 'Answer Dr Patel honestly (laptop)'],
      ['low', 'Write down how you really feel (notebook on the desk)'],
      ['mum', 'Talk to Mum (door)'],
    ]);
    show('hud');
    this.phase = 'play';
  }

  // ================================================================ main loop
  update(dt) {
    const playing = this.phase === 'play';
    if (playing || this.phase === 'ending') this.player.update(dt, this.input);
    this._updateBag(dt);
    this._updateTokens(dt);
    this._bobMarker(dt);
    this._visuals(dt);
    if (!playing) return;
    this.t += dt;
    while (this.eventIdx < this.script.length && this.t >= this.script[this.eventIdx][0]) this._event(this.script[this.eventIdx++]);
    if (this.mumPending && this.t >= this.mumNext && !this.busy) this._mumNag();
    this._updateInteract();
    this._updateHints();
    this._updateHud();
    if (!this.ended && this.t >= this.duration) {
      if (this.mode === 'night') this._endNight();
      else this._fixTimeout();
    }
  }

  _event([, type, a]) {
    if (this.ended) return;
    if (type === 'thought') this.ui.thought(a, 3200);
    if (type === 'tip') {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      this.ui.tip(this.mode === 'night' ? `Get Sam ready for work: reply to the messages on the phone by the bed (${tap}), then head for the door.`
        : `Sam's bag is stuffed with every worry from this term. Answer people honestly to take them out. Start with the phone by the bed (${tap}).`, 7000);
      this.hint.lastTip = this.t;
    }
    if (type === 'msg') { this.arrived[a] = true; this._ping(a); }
    if (type === 'ping') this._ping(a);
    if (type === 'auto' && this.mode === 'night') this._stuff(a, true);
    if (type === 'mum') this._mumArrive();
    if (type === 'autoreply' && this.mode === 'night') this._autoReply();
  }

  _ping(id) {
    const m = D.MESSAGES.find(x => x.id === id);
    $('phonetitle').textContent = m.title;
    this.ui.phoneShow([[m.who, m.text]], this._clockText());
    this.audio.play('buzz', { volume: 0.5 }); this.audio.play('ping', { volume: 0.4 });
    this.ui.burst('BZZT!', PHONE, { small: true, color: '#7fd3ff' });
    clearTimeout(this._phT); this._phT = setTimeout(() => { if (!this.busy) this.ui.phoneHide(); }, 3800);
  }

  // ================================================================ the backpack
  _buildBag() {
    const g = new THREE.Group();
    const cloth = new THREE.MeshToonMaterial({ color: 0x2a9d8f, gradientMap: this.ramp });
    const dark = new THREE.MeshToonMaterial({ color: 0x1f6f66, gradientMap: this.ramp });
    const zip = new THREE.MeshToonMaterial({ color: 0xf2b134, gradientMap: this.ramp });
    // everything sits behind and above the group's origin, so as the bag swells it towers up
    // behind Sam instead of swallowing Sam's head
    const main = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.46, 0.2), cloth); main.position.set(0, 0.23, -0.1); g.add(main);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.4, 12, 1, false, 0, Math.PI), cloth); top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2; top.position.set(0, 0.46, -0.1); g.add(top);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.06), dark); pocket.position.set(0, 0.13, -0.22); g.add(pocket);
    const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.02), zip); zipper.position.set(0.1, 0.21, -0.255); g.add(zipper);
    const lump = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), cloth); lump.position.set(0, 0.28, -0.14); lump.scale.set(1, 1.15, 0.8); g.add(lump);
    g.position.set(0, 0.74, -0.2);
    // shoulder straps stay on Sam (they don't swell)
    this.straps = [];
    for (const x of [-0.13, 0.13]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.36), dark); st.position.set(x, 1.2, -0.02); this.straps.push(st); }
    this.bag = g; this.bagLump = lump;
    this.bagS = 1;
  }

  _bagTarget() { return 1 + this.inBag.size * 0.25 + (this.mode === 'night' ? this.fines * 0.05 : 0); }

  _updateBag(dt) {
    if (!this.bag.parent) return;
    const tgt = this.bagS;
    const now = performance.now() / 1000;
    const cur = this.bag.scale.x + (tgt - this.bag.scale.x) * Math.min(1, dt * 4);
    const wob = this.inBag.size ? Math.sin(now * 3) * 0.02 * this.inBag.size : 0;
    this.bag.scale.set(cur * (1 + wob), cur * (1 - wob), cur);
    this.bagLump.scale.set(1 + this.inBag.size * 0.05, 1.15 + this.inBag.size * 0.04, 0.8 + this.inBag.size * 0.05);
    // a big bag would hide Sam from the camera behind, so it goes see-through while you play
    const op = this.phase === 'play' && cur > 1.45 ? 0.42 : 1;
    if (Math.abs(op - (this._bagOp ?? 1)) > 0.01) {
      this._bagOp = op;
      this.bag.traverse(o => { if (o.isMesh) { o.material.transparent = op < 1; o.material.opacity = op; o.material.depthWrite = op >= 1; o.material.needsUpdate = true; } });
    }
    if (this.phase === 'play') this.player.speedMul = Math.max(0.38, 1 - this.inBag.size * 0.12);
  }

  _tokenTex(k) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), L = WORRY_LOOK[k];
    x.fillStyle = L.color; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill();
    x.lineWidth = 8; x.strokeStyle = '#2a2430'; x.stroke();
    x.font = '64px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L.emoji, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  _token(k, inside) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: this._tokenTex(k), transparent: true, depthTest: true }));
    m.material.userData.outlineParameters = { visible: false };
    m.userData = { k, state: inside ? 'in' : 'fly', t: 0, from: WORRY_LOOK[k].from.clone() };
    m.position.copy(WORRY_LOOK[k].from);
    m.visible = !inside;
    this.room.room.add(m);
    this.tokens[k] = m;
    return m;
  }
  _bagWorld() { const v = new THREE.Vector3(); this.bag.getWorldPosition(v); return v.add(V(0, 0.15, 0)); }

  _updateTokens(dt) {
    const cam = this.camera.position;
    for (const m of Object.values(this.tokens)) {
      const u = m.userData;
      if (u.state === 'in') { m.visible = false; continue; }
      u.t += dt;
      m.lookAt(cam);
      if (u.state === 'fly') {
        const k = Math.min(1, u.t / 0.9), to = this._bagWorld();
        m.position.lerpVectors(u.from, to, k); m.position.y += Math.sin(k * Math.PI) * 0.9;
        m.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.4);
        if (k >= 1) { u.state = 'in'; m.visible = false; this.audio.play('thud', { volume: 0.5, rate: 1.3 }); }
      } else if (u.state === 'out') {
        const k = Math.min(1, u.t / 1.4);
        m.position.lerpVectors(u.from, u.to, k); m.position.y += Math.sin(k * Math.PI) * 0.6;
        m.scale.setScalar(1 + k * 0.6);
        m.material.opacity = 1 - Math.max(0, (k - 0.6) / 0.4);
        if (k >= 1) { m.removeFromParent(); delete this.tokens[u.k]; }
      } else if (u.state === 'burst') {
        u.vel.y -= dt * 6;
        m.position.addScaledVector(u.vel, dt);
        if (m.position.y < 0.2) { m.position.y = 0.2; u.vel.set(0, 0, 0); }
      }
    }
  }

  // a worry goes INTO the bag (every "fine, thanks")
  _stuff(k, auto) {
    if (this.inBag.has(k) || this.ended) return;
    this.inBag.add(k);
    const m = this._token(k, false);
    m.userData.from = WORRY_LOOK[k].from.clone();
    this.bagS = this._bagTarget();
    this.spike = Math.min(0.4, this.spike + 0.06);
    this.ui.burst(D.WORRIES[k].label.toUpperCase(), WORRY_LOOK[k].from.clone().add(V(0, 0.4, 0)), { small: true, color: WORRY_LOOK[k].color });
    this.audio.play('swish', { volume: 0.6 });
    setTimeout(() => { if (!this.ended) { this.ui.thought(D.WORRIES[k].inBag, 3000); this.audio.play('gulp', { volume: 0.5 }); } }, auto ? 300 : 1000);
    const li = document.querySelector('#objectives li[data-id="leave"]');
    if (li && this.inBag.size >= 4) li.textContent = 'Leave for work by 10:00 (door). If you can carry it all...';
  }

  // a worry comes OUT of the bag (every honest answer)
  _unstuff(k) {
    if (!this.inBag.has(k)) return;
    this.inBag.delete(k);
    const m = this.tokens[k] || this._token(k, true);
    m.userData.state = 'out'; m.userData.t = 0;
    m.userData.from = this._bagWorld(); m.userData.to = this._bagWorld().add(V((Math.random() - 0.5) * 1.2, 1.2, (Math.random() - 0.5) * 1.2));
    m.visible = true; m.material.opacity = 1;
    this.bagS = this._bagTarget();
    this.spike = Math.max(0, this.spike - 0.1);
    this.audio.play('sparkle', { volume: 0.6 });
    this.ui.burst('LIGHTER!', V(this.player.position.x, 2.3, this.player.position.z), { small: true, color: '#9de0d5', ms: 1100 });
    this.ui.toast(D.WORRIES[k].out, 2600);
    this._done(k);
    this.player.happy = 0.5; setTimeout(() => { if (!this.ended) this.player.happy = 0; }, 1500);
  }

  // ================================================================ feelings
  _bottled() { return clamp(this.inBag.size * 0.17 + this.spike + (this.mode === 'night' ? this.fines * 0.02 : 0), 0, 1); }

  _visuals(dt) {
    const active = this.phase === 'play' || this.phase === 'ending';
    const b = this._bottled();
    $('stressfill').style.width = Math.round(6 + b * 94) + '%';
    $('stressbox').classList.toggle('high', b > 0.75);
    $('vignette').style.opacity = active ? Math.max(0, (b - 0.4) / 0.6 * 0.8).toFixed(2) : 0;
    if (!active) return;
    this.spike = Math.max(0, this.spike - dt * 0.01);
    const p = this.player;
    p.stress = b;
    // the painted-on smile: in the first run Sam keeps smiling however bad it gets
    if (this.mode === 'night' && this.phase === 'play') p.happy = Math.min(1, 0.4 + b * 0.6);
    const lvl = clamp(1 - b * 0.45, 0.45, 1);
    if (Math.abs(lvl - this._mus) > 0.04) { this._mus = lvl; this.audio.musicTo(lvl, 1 - b * 0.06); }
  }

  // ================================================================ interacting
  _hotspots() {
    const list = [];
    const add = (id, label, short) => list.push({ id, ...SPOTS[id], label, short });
    add('phone', 'Use your phone', 'Phone');
    add('computer', 'Use the laptop', 'Laptop');
    if (this.mode === 'fix') add('notebook', 'Write in your notebook', 'Write');
    add('door', this.mumPending ? 'Talk to Mum' : this.mode === 'night' ? 'Leave for work' : 'Go to the door', this.mumPending ? 'Mum' : 'Door');
    add('duck', 'Look at the duck', 'Duck');
    add('plant', 'Look at the plant', 'Plant');
    add('window', 'Look out of the window', 'Window');
    add('books', 'Look at the bookshelf', 'Look');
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
        case 'computer': await this._laptop(); break;
        case 'notebook': await this._notebook(); break;
        case 'door': await this._door(); break;
        default: await this._egg(h.id);
      }
    } finally {
      this.input.consumeInteract();
      if (!this.ended) { this.busy = false; p.camOverride = null; if (p.mode === 'frozen' || p.mode === 'type') p.mode = 'walk'; }
      this.ui.phoneHide();
    }
  }

  // ---------------------------------------------------------------- phone
  async _phone() {
    this.player.faceTowards(-1.25, -3.16);
    let first = true;
    for (;;) {
      if (this.ended) return;
      const opts = [];
      for (const m of D.MESSAGES) if (m.id !== 'essay' && this.arrived[m.id] && !this.answered[m.id]) opts.push([m.id, `Reply to ${m.who}`]);
      if (this.mode === 'fix' && this.inBag.has('phone') && this.answered.people && this.answered.money) opts.push(['charge', 'Put it on charge on the desk for tonight']);
      opts.push(['down', 'Put the phone down']);
      if (opts.length === 1) { if (first) { this.ui.thought(this.mode === 'night' ? 'Nothing new. Phew.' : 'All answered.', 1800); await wait(800); } return; }
      first = false;
      const c = await this.ui.choose('Your phone', opts.map(o => o[1]));
      const id = c < 0 ? 'down' : opts[c][0];
      if (id === 'down') return;
      if (id === 'charge') { await this._charge(); return; }
      await this._reply(id);
    }
  }

  async _reply(id) {
    const m = D.MESSAGES.find(x => x.id === id);
    $('phonetitle').textContent = m.title;
    if (this.mode === 'night') {
      const c = await this.ui.choose(`Reply to ${m.who}`, m.fine);
      if (c < 0) return;
      this.ui.phoneClear();
      this.ui.phoneShow([[m.who, m.text], ['You', m.fine[c].replace(/"/g, '')]], this._clockText());
      this.audio.play('pop', { volume: 0.6 });
      await wait(1200);
      this.ui.phoneShow([[m.who, m.fineReply]], this._clockText());
      this.audio.play('ping', { volume: 0.4 });
      this.answered[id] = true; this.fines++;
      this._stuff(id);
      if (D.MESSAGES.filter(x => this.arrived[x.id]).every(x => this.answered[x.id]) && this.arrived.essay) this._done('reply');
      await wait(1600);
      return;
    }
    const opts = Math.random() < 0.5 ? [m.honest, m.fine[0]] : [m.fine[0], m.honest];
    const c = await this.ui.choose(`Reply to ${m.who}`, opts);
    if (c < 0) return;
    const honest = opts[c] === m.honest;
    this.ui.phoneClear();
    this.ui.phoneShow([[m.who, m.text], ['You', opts[c].replace(/"/g, '')]], this._clockText());
    this.audio.play('pop', { volume: 0.6 });
    await wait(1300);
    if (!honest) {
      this.ui.phoneShow([[m.who, m.fineReply]], this._clockText());
      this.ui.thought("Fine. Again. The bag didn't get any lighter...", 2800);
      this.audio.play('thud', { volume: 0.4 });
      this.spike = Math.min(0.4, this.spike + 0.08);
      await wait(1800);
      return;
    }
    await wait(1400);
    this.ui.phoneShow([[m.who, m.honestReply]], this._clockText());
    this.audio.play('ping', { volume: 0.5 });
    this.answered[id] = true;
    await wait(1000);
    this._unstuff(id);
    await wait(1600);
  }

  async _charge() {
    const p = this.player;
    this.phone.removeFromParent(); p.carry(this.phone);
    this.ui.thought("Charging across the room tonight. I need actual sleep.", 2400);
    await wait(900);
    this._blink(); await wait(250);
    p.root.position.set(3.35, 0, -1.2); p.facing = p.targetFacing = Math.PI / 2;
    const ph = p.drop(); this.phoneHome.parent.add(ph); ph.position.set(4.1, 0.765, -0.95); ph.rotation.set(0, 0.3, 0);
    this.audio.play('pop');
    await wait(500);
    this._unstuff('phone');
    await wait(900);
  }

  // ---------------------------------------------------------------- laptop: Dr Patel's email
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
    const m = D.MESSAGES.find(x => x.id === 'essay');
    if (!this.arrived.essay) { this._drawEmail(null); this._showScreen("Sam's laptop"); this.ui.thought('No new emails. Good.', 1800); await wait(2000); this._hideScreen(); return; }
    this._drawEmail(m); this._showScreen("Sam's emails");
    await wait(600);
    if (this.answered.essay) { this.ui.thought(this.mode === 'fix' ? 'Monday at 10 with Dr Patel. Sorted.' : 'Already said I\'m fine.', 2000); await wait(1800); this._hideScreen(); return; }
    const opts = this.mode === 'night' ? m.fine : (Math.random() < 0.5 ? [m.honest, m.fine[0]] : [m.fine[0], m.honest]);
    const c = await this.ui.choose('Reply to Dr Patel', opts);
    if (c < 0) { this._hideScreen(); return; }
    const honest = this.mode === 'fix' && opts[c] === m.honest;
    this._drawEmail(m, opts[c].replace(/"/g, ''));
    this.audio.play('type_1', { volume: 0.4 }); await wait(900);
    if (this.mode === 'night') {
      this.answered.essay = true; this.fines++;
      this._stuff('essay');
      if (D.MESSAGES.every(x => this.answered[x.id])) this._done('reply');
      await wait(1600); this._hideScreen(); return;
    }
    if (!honest) { this.ui.thought("That's not true. I'm miles behind.", 2600); this.spike = Math.min(0.4, this.spike + 0.08); await wait(1800); this._hideScreen(); return; }
    await wait(900);
    this._drawEmail(m, opts[c].replace(/"/g, ''), m.honestReply);
    this.audio.play('ping', { volume: 0.5 });
    this.answered.essay = true;
    await wait(1400);
    this._unstuff('essay');
    await wait(1600);
    this._hideScreen();
  }

  _drawEmail(m, mine, reply) {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#f5f6f8'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3d5a8a'; ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 28px Poppins, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText('Uni Mail', 24, 33);
    const wrap = (text, x, y, maxW, lh) => {
      const words = text.split(' '); let line = '';
      for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t; }
      if (line) ctx.fillText(line, x, y); return y + lh;
    };
    if (!m) { ctx.fillStyle = '#28283c'; ctx.font = '30px Poppins, sans-serif'; ctx.fillText('Inbox: nothing new', 40, 140); texture.needsUpdate = true; return; }
    let y = 110;
    ctx.fillStyle = '#7a7a8a'; ctx.font = '22px Poppins, sans-serif'; ctx.fillText('From: Dr Patel (Module tutor)', 40, y); y += 44;
    ctx.fillStyle = '#28283c'; ctx.font = '26px Poppins, sans-serif'; y = wrap(m.text, 40, y, W - 80, 34) + 10;
    if (mine) { ctx.fillStyle = '#dfeee3'; ctx.fillRect(30, y - 22, W - 60, 90); ctx.fillStyle = '#1d5a3e'; ctx.font = 'bold 24px Poppins, sans-serif'; ctx.fillText('You:', 46, y); ctx.font = '24px Poppins, sans-serif'; y = wrap(mine, 110, y, W - 160, 30) + 40; }
    if (reply) { ctx.fillStyle = '#e1e9f5'; ctx.fillRect(30, y - 22, W - 60, 120); ctx.fillStyle = '#28283c'; ctx.font = 'bold 24px Poppins, sans-serif'; ctx.fillText('Dr Patel:', 46, y); ctx.font = '24px Poppins, sans-serif'; wrap(reply, 46, y + 34, W - 100, 30); }
    texture.needsUpdate = true;
  }

  // ---------------------------------------------------------------- notebook: write it down
  async _notebook() {
    const p = this.player;
    p.root.position.copy(DESK_SPOT.pos); p.facing = p.targetFacing = DESK_SPOT.facing; p.mode = 'type';
    if (this.journal) { this.ui.thought("It's all written down. Still true. Still okay to say.", 2400); await wait(1400); return; }
    show('todo');
    document.querySelector('#todo .todohead').textContent = 'Saturday';
    $('todotext').innerHTML = '';
    for (const line of D.JOURNAL) {
      const el = document.createElement('div'); $('todotext').appendChild(el);
      this.audio.play('scribble', { volume: 0.5 });
      for (const w of line.split(' ')) { el.textContent += (el.textContent ? ' ' : '') + w; await wait(110); }
      await wait(260);
    }
    await wait(1200);
    hide('todo');
    document.querySelector('#todo .todohead').textContent = 'Tomorrow';
    this.journal = true;
    this._unstuff('low');
    await wait(1000);
  }

  // ---------------------------------------------------------------- Mum + the door
  _mumArrive() {
    if (this.ended || this.done.mum) return;
    this.mumPending = true; this.mumStage = 1; this.mumNext = this.t + 16;
    this.audio.play('knock', { volume: 0.8 });
    setTimeout(() => this.audio.play('mumble_2', { volume: 0.8 }), 350);
    this.ui.burst('KNOCK KNOCK', DOOR.clone().add(V(0, 0.25, 0)), { color: '#f2b134', ms: 1100 });
    setTimeout(() => this.ui.speech(D.MUM_ASK, DOOR, { ms: 3600 }), 300);
  }
  _mumNag() {
    if (this.mumStage === 1) { this.mumStage = 2; this.mumNext = this.t + 12; this.audio.play('knock', { volume: 0.5 }); this.ui.speech('SAM, LOVE?', DOOR, { ms: 1800 }); }
    else {
      this.mumPending = false;
      this.ui.speech("OKAY... I'M DOWNSTAIRS IF YOU NEED ME.", DOOR, { ms: 2400 });
      if (this.mode === 'night') { this.fines++; this.bagS = this._bagTarget(); this._done('mum'); }
    }
  }

  async _door() {
    const p = this.player;
    p.faceTowards(2.4, 3.5);
    if (this.mumPending) { await this._talkMum(); return; }
    if (this.mode === 'night') {
      // trying to leave with everything on your back
      this.audio.play('door_rattle', { volume: 0.7 });
      this.ui.thought(this.inBag.size >= 4 ? D.NIGHT_THOUGHTS.door : "Not yet. I've got to reply to everyone first. Say I'm fine.", 2400);
      if (this.inBag.size >= 4 && this.t > 40) { await wait(1200); this._endNight(); }
      else await wait(900);
      return;
    }
    if (this.inBag.size > 2) {
      this.ui.thought("Not yet. This bag's too heavy to even reach the handle. Take a few things out first.", 3000);
      this.ui.tip('Answer people honestly to take worries out of the bag (phone, laptop, notebook). Then talk to Mum.', 5000);
      await wait(1400); return;
    }
    this.ui.speech('MUM? HAVE YOU GOT A MINUTE?', V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 2000 });
    await wait(1400);
    this.audio.play('mumble_2', { volume: 0.7 });
    this.ui.speech('COMING, LOVE!', DOOR, { ms: 1600 });
    await wait(1700);
    this.mumPending = true; this.mumStage = 1; this.mumNext = this.t + 40;
    await this._talkMum();
  }

  async _talkMum() {
    const p = this.player;
    if (this.mode === 'night') {
      const c = await this.ui.choose('Mum, through the door', D.MUM_FINE);
      if (c < 0) return;
      this.ui.speech(D.MUM_FINE[c].replace(/"/g, ''), V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 1800 });
      await wait(1300);
      this.mumPending = false;
      this.audio.play('mumble_1', { volume: 0.6 });
      this.ui.speech(D.MUM_FINE_REPLY, DOOR, { ms: 2400 });
      this.fines++; this.bagS = this._bagTarget();
      this._done('mum');
      this.ui.burst('+1 "FINE"', V(p.position.x, 2.4, p.position.z), { small: true, color: '#ef6f5e' });
      await wait(1600);
      return;
    }
    const ready = this.inBag.size <= 2;
    const opts = ready ? [D.MUM_HONEST, D.MUM_FINE[0]] : [D.MUM_FINE[0]];
    if (!ready) this.ui.thought("I want to tell her. But it's all still crammed in the bag. Take some out first.", 2800);
    const c = await this.ui.choose('Mum, through the door', opts);
    if (c < 0) return;
    if (opts[c] !== D.MUM_HONEST) {
      this.ui.speech('Fine, thanks!', V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 1800 });
      await wait(1300);
      this.mumPending = false;
      this.ui.speech(D.MUM_FINE_REPLY, DOOR, { ms: 2400 });
      await wait(1400);
      return;
    }
    await this._finale();
  }

  // ================================================================ the finale: the door opens
  async _finale() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('tip'); this.marker.visible = false; this.mumPending = false;
    this._done('mum');
    setTimeout(() => hide('hud'), 1200);   // the last scene plays without the HUD
    this.ui.speech(D.MUM_HONEST.replace(/"/g, ''), V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 2600 });
    p.camOverride = { pos: V(1.2, 1.9, 0.9), look: V(2.4, 1.2, 3.4), speed: 1.6 };
    await wait(2400);
    // ...the door that never opens
    this.audio.play('door_rattle', { volume: 0.8 });
    await wait(500);
    this.hall.visible = true;
    this.audio.musicTo(0.4, 0.9);
    const slab = this.room.doorSlab, W = 0.86;
    for (let i = 1; i <= 40; i++) {
      const th = 1.45 * (1 - (1 - i / 40) ** 3);
      slab.rotation.y = th; slab.position.x = -W / 2 + (W / 2) * Math.cos(th); slab.position.z = -(W / 2) * Math.sin(th);
      this.hallLight.intensity = 6 * (i / 40);
      await wait(30);
    }
    this.audio.play('chime', { volume: 0.7 });
    this.ui.speech(D.MUM_OPEN, V(2.4, 1.8, 3.6), { ms: 3400 });
    await wait(2000);
    // the bag comes off
    for (const k of [...this.inBag]) this._unstuff(k);
    await wait(600);
    const bw = this._bagWorld();
    this.bag.removeFromParent(); this.room.room.add(this.bag);
    this.bag.position.copy(bw).add(V(0, -0.15, 0)); this.bag.scale.setScalar(1);
    for (let i = 1; i <= 12; i++) { this.bag.position.y = Math.max(0.25, this.bag.position.y - 0.08); await wait(30); }
    this.audio.play('thud', { volume: 0.6 });
    p.speedMul = 1; p.happy = 0.7;
    await wait(700);
    // Sam walks to the doorway
    const from = p.root.position.clone(), to = V(2.4, 0, 2.85);
    p.faceTowards(2.4, 3.6);
    for (let i = 1; i <= 30; i++) { p.root.position.lerpVectors(from, to, i / 30); await wait(40); }
    p.camOverride = { pos: V(1.3, 1.7, 1.0), look: V(2.4, 1.2, 3.4), speed: 1.4 };
    this.ui.speech(D.MUM_TALK[0], V(2.4, 2.25, 2.85), { who: 'SAM', ms: 4600 });
    await wait(4400);
    this.ui.speech(D.MUM_TALK[1], V(2.4, 1.8, 3.6), { ms: 4200 });
    this.audio.play('sparkle', { volume: 0.5 });
    await wait(4400);
    const f = $('flash'); f.classList.remove('dark', 'hidden', 'go'); void f.offsetWidth; f.classList.add('go');
    await wait(500);
    this.phase = 'menu'; hide('hud');
    const did = [];
    if (this.done.people) did.push('Told Priya the truth instead of "fine"');
    if (this.done.money) did.push("Told Bev no to the extra hours");
    if (this.done.essay) did.push('Asked Dr Patel for help with the essay');
    if (this.done.low) did.push('Wrote down how Sam really felt');
    if (this.done.phone) did.push('Put the phone on charge across the room for tonight');
    did.push('Opened the door and talked to Mum');
    this.flow.complete(this, did);
  }

  // ================================================================ end of the first run: the bag bursts
  async _autoReply() {
    if (this.ended) return;
    const left = D.MESSAGES.filter(m => this.arrived[m.id] && !this.answered[m.id]);
    if (!left.length) return;
    this.ui.thought('Just reply "fine" to everyone. Easier.', 2600);
    for (const m of left) {
      if (this.ended) return;
      await wait(1200);
      $('phonetitle').textContent = m.title;
      this.ui.phoneClear();
      this.ui.phoneShow([[m.who, m.text], ['You', m.fine[0].replace(/"/g, '')]], this._clockText());
      this.audio.play('pop', { volume: 0.5 });
      this.answered[m.id] = true; this.fines++;
      this._stuff(m.id, true);
    }
    this._done('reply');
    setTimeout(() => this.ui.phoneHide(), 2000);
  }

  async _endNight() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('tip'); this._hideScreen(); this.ui.phoneHide(); this.marker.visible = false;
    for (const k of WORRY_ORDER) if (!this.inBag.has(k)) { this.inBag.add(k); this._token(k, true); }
    p.camOverride = null; p.mode = 'frozen';
    this.ui.thought(D.NIGHT_THOUGHTS.burst, 2400);
    this.audio.play('drone', { volume: 0.5 });
    // the bag swells...
    for (let i = 0; i < 8; i++) {
      this.bagS = this._bagTarget() + i * 0.45;
      this.audio.play('thud', { volume: 0.3 + i * 0.06, rate: 1.4 - i * 0.08 });
      p.shake = 0.3 + i * 0.08;
      p.extraScale = { x: 1 + i * 0.02, y: 1 - i * 0.05, z: 1 + i * 0.02 };
      await wait(380);
    }
    // ...and bursts
    this.audio.play('boom', { volume: 0.9 });
    const f = $('flash'); f.classList.remove('dark', 'hidden', 'go'); void f.offsetWidth; f.classList.add('go');
    this.ui.burst('POP!', V(p.position.x, 2.2, p.position.z), { color: '#ef6f5e', ms: 1400 });
    const bw = this._bagWorld();
    this.bag.removeFromParent();
    for (const k of WORRY_ORDER) {
      const m = this.tokens[k] || this._token(k, true);
      m.visible = true; m.material.opacity = 1;
      m.position.copy(bw);
      const a = Math.random() * Math.PI * 2;
      m.userData.state = 'burst'; m.userData.vel = V(Math.cos(a) * 2.2, 3 + Math.random() * 1.5, Math.sin(a) * 2.2);
      this.ui.burst(D.WORRIES[k].label.toUpperCase(), bw.clone().add(V(Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8)), { small: true, color: WORRY_LOOK[k].color, ms: 1600 });
    }
    // Sam: flattened, cartoon-style
    for (let i = 1; i <= 8; i++) { p.extraScale = { x: 1 + i * 0.06, y: Math.max(0.18, 0.6 - i * 0.06), z: 1 + i * 0.06 }; await wait(30); }
    p.shake = 0;
    p.camOverride = { pos: V(p.position.x + 1.4, 2.2, p.position.z + 1.6), look: V(p.position.x, 0.3, p.position.z), speed: 2 };
    await wait(1800);
    this.audio.play('knock', { volume: 0.9 }); this.audio.play('bang', { volume: 0.6 });
    this.ui.speech(D.MUM_END, DOOR, { angry: true, ms: 2600 });
    await wait(2600);
    this.ui.speech(D.MUM_END_SAM, V(p.position.x, 0.9, p.position.z), { who: 'SAM', ms: 2600 });
    await wait(2800);
    show('blackout');
    requestAnimationFrame(() => $('blackout').classList.add('on'));
    await wait(2600);
    $('blackmsg').classList.add('on');
    await wait(4000);
    hide('hud');
    p.extraScale = null;
    this.phase = 'menu';
    this.flow.questions(this);
    $('blackout').classList.remove('on'); $('blackmsg').classList.remove('on');
    await wait(800);
    hide('blackout');
  }

  async _fixTimeout() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    this.ui.closeChoices(); this.ui.setPrompt(null); this._hideScreen(); hide('todo');
    this.ui.thought("It's 10:00. Off to work with the whole bag again...", 2600);
    this.audio.play('fail', { volume: 0.4 });
    await wait(2600);
    this.phase = 'menu'; hide('hud');
    this.flow.retry(this);
  }

  // ---------------------------------------------------------------- callbacks + easter eggs
  async _egg(id) {
    const p = this.player;
    if (id === 'duck') { p.faceTowards(4.3, -1.98); this.ui.burst('quack', V(4.3, 1.05, -1.98), { small: true, color: '#ffd23f' }); this.ui.thought(D.EGGS6.duck[this.duckI++ % 2], 2600); }
    if (id === 'plant') { p.faceTowards(4.05, -3.08); this.ui.thought(D.EGGS6.plant, 2400); }
    if (id === 'window') {
      p.faceTowards(0.6, -3.5); this.room.fox.visible = true;
      this.ui.thought(this.foxSeen ? D.CALLBACKS.curtains : D.EGGS6.window, 2800); this.foxSeen = true;
    }
    if (id === 'books') { p.faceTowards(-4.33, 2.6); this.ui.thought(this.mode === 'fix' ? D.CALLBACKS.photo : D.CALLBACKS.sticky, 3000); }
    await wait(700);
  }

  // ================================================================ the room + HUD
  _buildHallway() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 600;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#ffe9b8'); g.addColorStop(1, '#f5c97a');
    x.fillStyle = g; x.fillRect(0, 0, 256, 600);
    x.fillStyle = '#e8b86a'; x.fillRect(0, 470, 256, 130);                       // landing floor
    x.fillStyle = '#c98f4a'; for (let i = 0; i < 6; i++) x.fillRect(150 + i * 18, 300, 6, 170);   // banister
    x.fillRect(140, 292, 120, 10);
    x.fillStyle = '#fff6dc'; x.fillRect(30, 120, 70, 90); x.strokeStyle = '#c98f4a'; x.lineWidth = 6; x.strokeRect(30, 120, 70, 90);   // a picture frame
    x.fillStyle = '#f2b134'; x.beginPath(); x.arc(65, 165, 18, 0, 7); x.fill();
    // Mum: a soft silhouette in the warm light (still never quite seen)
    x.fillStyle = 'rgba(120,80,60,.55)';
    x.beginPath(); x.ellipse(110, 250, 38, 44, 0, 0, 7); x.fill();
    x.beginPath(); x.moveTo(52, 600); x.quadraticCurveTo(60, 300, 110, 290); x.quadraticCurveTo(160, 300, 168, 600); x.fill();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const hall = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 2.04), new THREE.MeshBasicMaterial({ map: tex }));
    hall.material.userData.outlineParameters = { visible: false };
    hall.position.set(2.4, 1.02, this.room.room ? 3.5 - 0.035 : 3.465); hall.rotation.y = Math.PI;
    hall.visible = false;
    this.room.room.add(hall);
    this.hall = hall;
    this.hallLight = new THREE.SpotLight(0xffd59a, 0, 7, 0.7, 0.6, 1.2);
    this.hallLight.position.set(2.4, 1.9, 3.6); this.hallLight.target.position.set(1.6, 0, 0.8);
    this.room.room.add(this.hallLight, this.hallLight.target);
  }

  _setSky() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#7fbde8'); g.addColorStop(0.7, '#cfe8f7'); g.addColorStop(1, '#fff1d6');
    x.fillStyle = g; x.fillRect(0, 0, 512, 384);
    x.fillStyle = 'rgba(255,255,255,.9)'; [[120, 80], [330, 60]].forEach(([cx, cy]) => { x.beginPath(); x.ellipse(cx, cy, 55, 18, 0, 0, 7); x.ellipse(cx + 30, cy - 10, 32, 16, 0, 0, 7); x.fill(); });
    let px = 0, seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (px < 512) { const w = 60 + r() * 50, h = 80 + r() * 60; x.fillStyle = '#9b8790'; x.fillRect(px, 384 - h, w, h); x.beginPath(); x.moveTo(px - 4, 384 - h); x.lineTo(px + w / 2, 384 - h - 40); x.lineTo(px + w + 4, 384 - h); x.fill(); px += w + 6; }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.room.sky.material.map = tex; this.room.sky.material.needsUpdate = true;
  }

  _clockText() {
    const s = Math.floor(START_CLOCK + this.t * (5400 / this.duration)) % 86400;
    return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
  }
  _updateHud() {
    $('clocktime').textContent = this._clockText();
    $('clocktime').classList.toggle('urgent', this.t > this.duration - 20);
    const s = START_CLOCK + this.t * (5400 / this.duration), c = this.room.clock;
    c.second.rotation.z = -(s % 60) / 60 * Math.PI * 2;
    c.minute.rotation.z = -((s / 60) % 60) / 60 * Math.PI * 2;
    c.hour.rotation.z = -((s / 3600) % 12) / 12 * Math.PI * 2;
    $('essayfill').style.width = Math.round(this.inBag.size / 5 * 100) + '%';
    $('essaytext').textContent = `In Sam's bag: ${this.inBag.size} worr${this.inBag.size === 1 ? 'y' : 'ies'}` + (this.mode === 'night' && this.fines ? ` · "fine" × ${this.fines}` : '');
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
    const phoneLeft = D.MESSAGES.some(m => m.id !== 'essay' && this.arrived[m.id] && !this.answered[m.id]) || (f && this.inBag.has('phone'));
    if (this.busy || this.ended) key = null;
    else if (this.mumPending) key = 'door';
    else if (phoneLeft) key = 'phone';
    else if (this.arrived.essay && !this.answered.essay) key = 'computer';
    else if (f && this.inBag.has('low')) key = 'notebook';
    else if (!f && this.inBag.size >= 3 && this.t > 40) key = 'door';
    else if (f && this.inBag.size <= 2) key = 'door';
    if (key !== this.hint.key) this.hint = { key, since: this.t, lastTip: -99 };
    const stuck = key && this.t - this.hint.since > (f ? 7 : 9);
    const near = this.nearby && this.nearby.id === key;
    this.marker.visible = !!(stuck && !near && MARKS[key]);
    if (this.marker.visible) this.markerBase = MARKS[key];
    if (stuck && this.t - this.hint.lastTip > 13) {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      const tips = {
        door: this.mumPending ? `Mum's at the door. Walk over and ${tap}.` : f ? `The bag's lighter. Go to the door and ${tap} to talk to Mum.` : `Time to leave for work: go to the door and ${tap}.`,
        phone: `The phone's by the bed: walk over and ${tap}.`,
        computer: `Dr Patel emailed. The laptop's on the desk: walk over and ${tap}.`,
        notebook: `Write down how Sam really feels: the notebook is on the desk, by the dishes. Walk over and ${tap}.`,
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
