// SCENARIO 4: "Payday" (the answer is MONEY WORRIES)
//
// NIGHT    Thursday 18:00, payday is Sunday. Sam won't check the bank app, says yes to
//          everything (Dan's £35 meal, an extra shift that clashes with a seminar), dodges
//          Mum about the rent, and comfort-spends ("£0 today!"). Every letter Sam won't
//          open grows paper wings and flaps round Sam's head. More post keeps coming.
//          At the end the letters swarm and bury Sam.
// FIX      Open the letters (they turn into plain numbers, some tiny, one good news), check
//          the real balance, make a budget on the laptop, ask Mum if rent can wait till
//          payday, be honest with Dan and say no to the clashing shift. Then: payday.
//
// All the words live in js/dialogue4.js.
import * as THREE from '../lib/three.module.js';
import * as D from './dialogue4.js';

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');
const wait = ms => new Promise(r => setTimeout(r, ms));
const rand = a => a[Math.floor(Math.random() * a.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const money = v => '£' + v.toFixed(2);

const NIGHT_SECONDS = 100;
const FIX_SECONDS = 180;
const START_CLOCK = 18 * 3600;
const LETTERS_NEEDED = 4;
const START = { pos: V(0.3, 0, 0.6), facing: -2.3 };
const DESK_SPOT = { pos: V(3.38, 0, -1.5), facing: Math.PI / 2 };
const TYPE_CAM = { pos: V(1.85, 2.2, 0.3), look: V(3.8, 1.0, -1.6) };
const DOOR = V(2.4, 1.95, 3.35);
const PHONE = V(-1.25, 0.9, -3.16);

const SPOTS = {
  phone: { x: -1.25, z: -2.6, r: 0.85 }, computer: { x: 3.35, z: -1.45, r: 0.75 }, door: { x: 2.4, z: 3.0, r: 1.2 },
  beanbag: { x: -2.3, z: 1.5, r: 1.2 }, duck: { x: 3.55, z: -2.05, r: 0.45 }, plant: { x: 3.5, z: -2.75, r: 0.45 },
  window: { x: 0.6, z: -2.85, r: 0.75 },
};
const MARKS = { phone: V(-1.25, 1.1, -3.16), computer: V(4.15, 1.75, -1.5), door: V(2.4, 2.45, 3.2) };

export class Level4 {
  constructor({ room, player, input, ui, audio, camera, renderer, flow }) {
    Object.assign(this, { room, player, input, ui, audio, camera, renderer, flow });
    this.n = 4;
    this.phase = 'idle';
    room.placed.bed[0].traverse(o => { if (!this.ramp && o.isMesh && o.material.gradientMap) this.ramp = o.material.gradientMap; });
    this.letters = [];
    this.pile = [];
    this.texCache = {};
    this._buildMarker();
    this._wireBank();
    this._reset();
  }

  // ================================================================ set-up
  activate() {
    $('meterlabel').textContent = 'Money worry';
    $('clocklabel').textContent = 'Rent due tomorrow';
    $('blackmsg').textContent = "Sam didn't open the letters or tell anyone. The bills didn't go away. The worry just got bigger.";
  }

  deactivate() {
    this._reset();
    this.phase = 'idle';
    hide('hud');
  }

  _reset() {
    const p = this.player;
    p.drop();
    p.reset(START.pos, START.facing, START.facing + Math.PI);
    p.stress = 0; p.happy = 0; p.size = 1; p.pose = null; p.setOutfit(); p.targetFacing = undefined;
    for (const l of this.letters) l.g.removeFromParent();
    for (const m of this.pile) m.removeFromParent();
    this.letters = []; this.pile = [];
    this.ui.clearFloating(); this.ui.phoneClear(); this.ui.closeChoices();
    ['thought', 'toast', 'tip', 'bank', 'letter', 'docview'].forEach(hide);
    document.body.classList.remove('typing');
    this.audio.musicTo(1, 1);
    this.marker.visible = false;
    $('stressbox').classList.remove('high');

    this.t = 0; this.busy = false; this.ended = false; this.eventIdx = 0; this.script = [];
    this.worry = 0; this.spike = 0; this.balance = D.START_BALANCE;
    this.bankChecked = false; this.bankTries = 0;
    this.deck = 0; this.opened = []; this.nightPeeks = 0;
    this.arrived = { dan: false, boss: false, food: false, sale: false };
    this.replied = { dan: false, boss: false };
    this.done = {};
    this.mumPending = false; this.mumStage = 0; this.mumNext = 0; this.mumTold = false;
    this.budgetDone = false; this.satShift = false; this.saleBought = false; this.saleClosed = false;
    this.choicesMade = {}; this.adviceSent = false;
    this.beanI = 0; this.duckI = 0; this.plantI = 0; this.foxI = 0; this.duckCancelled = false;
    this.pizzaTries = 0; this.nearLetter = null;
    this.hint = { key: null, since: 0, lastTip: -99 };
  }

  startNight() {
    this.activate();
    this._reset();
    this.mode = 'night';
    this.duration = NIGHT_SECONDS;
    this.worry = 0.15;
    this.script = [
      [1, 'thought', D.NIGHT_THOUGHTS.start],
      [2.5, 'ping', D.BANK_LOW, 'Bank', D.NIGHT_THOUGHTS.notLooking, 0.04],
      [5, 'tip', 'night'],
      [9, 'post', 3, D.MUM_POST],
      [15, 'msg', 'dan'],
      [23, 'msg', 'food'],
      [31, 'msg', 'boss'],
      [38, 'mum'],
      [47, 'msg', 'sale'],
      [55, 'post', 2, D.MUM_POST2],
      [62, 'thought', D.NIGHT_THOUGHTS.doom2],
      [70, 'ping', D.PAYLATER_PING, 'PayLater', null, 0.08],
      [76, 'thought', D.NIGHT_THOUGHTS.everyone],
      [80, 'post', 3, null],
      [88, 'ping', D.BUS_FAIL, 'City Buses', D.NIGHT_THOUGHTS.bus, 0.1],
    ];
    this._setObjectives([['bank', 'Check your bank balance (phone)'], ['rent', "Sort out Mum's rent: £50 (door)"], ['dan', 'Reply to Dan about Saturday (phone)'], ['boss', 'Reply to your manager (phone)']]);
    show('hud');
    this.phase = 'play';
  }

  startFix() {
    this.activate();
    this._reset();
    this.mode = 'fix';
    this.duration = FIX_SECONDS;
    this.script = [
      [0.5, 'flock', 4],
      [1.5, 'thought', D.FIX_THOUGHTS.start],
      [3, 'tip', 'fix'],
      [5, 'msg', 'dan'],
      [9, 'msg', 'boss'],
      [26, 'post', 2, D.MUM_POST],
      [34, 'mum'],
      [44, 'msg', 'food'],
      [56, 'msg', 'sale'],
      [70, 'post', 1, D.MUM_POST2],
    ];
    this._setObjectives([
      ['letters', `Open the letters flapping round you (0/${LETTERS_NEEDED})`],
      ['bank', 'Check your bank balance (phone)'],
      ['budget', 'Make a budget (laptop)'],
      ['rent', 'Talk to Mum about the rent (door)'],
      ['dan', 'Reply to Dan honestly (phone)'],
      ['boss', 'Reply to your manager (phone)'],
      ['advice', 'Get advice from uni (optional)', true],
    ]);
    show('hud');
    this.phase = 'play';
  }

  // ================================================================ main loop
  update(dt) {
    const playing = this.phase === 'play';
    if (playing || this.phase === 'ending') this.player.update(dt, this.input);
    this._updateLetters(dt);
    this._bobMarker(dt);
    this._visuals(dt);
    if (!playing) return;
    this.t += dt;
    while (this.eventIdx < this.script.length && this.t >= this.script[this.eventIdx][0]) this._event(this.script[this.eventIdx++]);
    if (this.mumPending && this.t >= this.mumNext && !this.busy) this._mumNag();
    this._updateWorry(dt);
    this._updateInteract();
    this._updateHints();
    this._updateHud();
    if (!this.ended && this.t >= this.duration) {
      if (this.mode === 'night') this._endNight();
      else this._fixTimeout();
    }
  }

  _event([, type, a, b, c, d]) {
    if (this.ended) return;
    if (type === 'thought') this.ui.thought(a, 3200);
    if (type === 'tip') {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      this.ui.tip(a === 'night' ? `Sort out Sam's money before payday. The phone is on the little table by the bed: walk over and ${tap}.`
        : `Those flapping things are the letters Sam's been ignoring. Walk near one and ${tap} to open it.`, 7000);
      this.hint.lastTip = this.t;
    }
    if (type === 'ping') this._ping(a, b, c, d);
    if (type === 'post') this._post(a, b);
    if (type === 'flock') for (let i = 0; i < a; i++) this._spawnLetter(true);
    if (type === 'mum') this._mumArrive();
    if (type === 'msg') {
      this.arrived[a] = true;
      if (a === 'dan') this._ping(D.DAN_ASK, "Dan's Birthday 🎂", null, 0.05);
      if (a === 'boss') this._ping(D.BOSS_ASK, 'Work', null, 0.05);
      if (a === 'food') this._ping(D.FOOD_PING, 'Grubby', null, 0);
      if (a === 'sale') {
        this._ping(D.SALE_PING, 'ShopNow', this.mode === 'night' ? D.NIGHT_THOUGHTS.sale : null, 0);
        this._drawSale(); this.audio.play('chime', { volume: 0.4 });
        this.ui.burst('DING!', V(4.16, 1.3, -1.5), { small: true, color: '#f2b134' });
      }
    }
  }

  _ping(msgs, title, thought, worry) {
    if (this.ended) return;
    this._chatTitle = null;
    $('phonetitle').textContent = title;
    this.ui.phoneShow(msgs, this._clockText());
    this.audio.play('buzz', { volume: 0.6 }); this.audio.play('ping', { volume: 0.4 });
    this.ui.burst('BZZT!', PHONE, { small: true, color: '#7fd3ff' });
    clearTimeout(this._phoneHideT);
    this._phoneHideT = setTimeout(() => { if (!this.busy) this.ui.phoneHide(); }, 3800);
    if (thought) setTimeout(() => this.ui.thought(thought, 2800), 900);
    if (worry) this._spikeUp(worry);
  }

  // ================================================================ worry
  _spikeUp(v) { this.spike = clamp(this.spike + v, 0, 0.6); }

  _flying() { return this.letters.filter(l => l.state === 'fly').length; }

  _updateWorry(dt) {
    this.spike = Math.max(0, this.spike - dt * (this.mode === 'night' ? 0.004 : 0.01));
    let base;
    if (this.mode === 'night') base = 0.12 + (this.t / this.duration) * 0.28;
    else {
      const steps = ['bank', 'budget', 'rent', 'dan', 'boss'].filter(k => this.done[k]).length + Math.min(LETTERS_NEEDED, this.opened.length) * 0.5;
      base = Math.max(0.05, 0.55 - steps * 0.07);
    }
    const fly = Math.min(this.mode === 'night' ? 0.2 : 0.18, this._flying() * (this.mode === 'night' ? 0.025 : 0.03));
    const target = clamp(base + this.spike * (this.mode === 'night' ? 0.6 : 1) + fly, 0, this.phase === 'ending' ? 1 : 0.9);
    this.worry += (target - this.worry) * Math.min(1, dt * 1.5);
  }

  _visuals(dt) {
    const active = this.phase === 'play' || this.phase === 'ending';
    const w = this.worry;
    $('stressfill').style.width = Math.round(8 + w * 92) + '%';
    $('stressbox').classList.toggle('high', w > 0.75);
    $('vignette').style.opacity = active ? Math.max(0, (w - 0.35) / 0.65).toFixed(2) : 0;
    if (!active) return;
    this.player.stress = w;
    this.kick = Math.max(0, (this.kick || 0) - dt * 1.2);
    if (this.phase === 'play') this.player.shake = Math.max(w > 0.7 ? (w - 0.7) * 0.5 : 0, this.kick);
    const lvl = clamp(1 - w * 0.5, 0.4, 1), rate = 1 + Math.max(0, w - 0.5) * 0.12;
    if (Math.abs(lvl - (this._mus || 0)) > 0.04) { this._mus = lvl; this.audio.musicTo(lvl, rate); }
  }

  // ================================================================ the letters (with wings)
  _envTex(label) {
    if (this.texCache[label]) return this.texCache[label];
    const c = document.createElement('canvas'); c.width = 256; c.height = 168;
    const x = c.getContext('2d');
    x.fillStyle = '#f3e3c3'; x.fillRect(0, 0, 256, 168);
    x.strokeStyle = '#c9b48c'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(128, 80); x.lineTo(256, 0); x.stroke();
    x.fillStyle = '#ef6f5e'; x.fillRect(196, 14, 44, 52); x.fillStyle = '#fff'; x.fillRect(202, 20, 32, 40);
    x.fillStyle = '#ef6f5e'; x.font = 'bold 26px Poppins, sans-serif'; x.textAlign = 'center';
    x.save(); x.translate(128, 122); x.rotate(-0.08); x.strokeStyle = '#ef6f5e'; x.lineWidth = 4; x.strokeRect(-110, -22, 220, 44); x.fillText(label, 0, 9); x.restore();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache[label] = tex;
    return tex;
  }

  _spawnLetter(airborne) {
    const idx = this.deck++ % D.LETTERS.length;
    const info = D.LETTERS[idx];
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.185), [
      ...Array(2).fill(new THREE.MeshToonMaterial({ color: 0xe8d4ae, gradientMap: this.ramp })),
      new THREE.MeshToonMaterial({ map: this._envTex(info.scary), gradientMap: this.ramp }),
      ...Array(3).fill(new THREE.MeshToonMaterial({ color: 0xe8d4ae, gradientMap: this.ramp })),
    ]);
    g.add(body);
    const wingMat = new THREE.MeshToonMaterial({ color: 0xfff8ea, gradientMap: this.ramp, side: THREE.DoubleSide });
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.08, 0.2, 0, -0.02, 0, 0, 0.07], 3));
    wingGeo.computeVertexNormals();
    const wings = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.x = s * 0.14;
      const wm = new THREE.Mesh(wingGeo, wingMat); wm.scale.x = s; pivot.add(wm);
      g.add(pivot); wings.push(pivot);
    }
    g.scale.setScalar(1.35);
    const l = { idx, info, g, wings, ang: Math.random() * Math.PI * 2, r: 1.05 + Math.random() * 0.45, h: 1.35 + Math.random() * 0.6, ph: Math.random() * 6, speed: 0.7 + Math.random() * 0.4, boost: 0, t: 0 };
    if (airborne) {
      l.state = 'fly';
      const p = this.player.position;
      g.position.set(p.x + Math.cos(l.ang) * 2.5, 2.3, p.z + Math.sin(l.ang) * 2.5);
    } else {
      l.state = 'slide';
      l.from = V(2.15 + Math.random() * 0.5, 0.012, 3.55); l.to = V(l.from.x + (Math.random() - 0.5) * 0.4, 0.012, 2.85 + Math.random() * 0.25);
      g.position.copy(l.from); g.rotation.y = (Math.random() - 0.5) * 1.2;
    }
    this.room.room.add(g);
    this.letters.push(l);
    return l;
  }

  _post(count, line) {
    if (this.ended) return;
    if (line) setTimeout(() => this.ui.speech(line, DOOR, { ms: 2400 }), 200);
    for (let i = 0; i < count; i++) setTimeout(() => { if (this.ended) return; this._spawnLetter(false); this.audio.play('slide', { volume: 0.7 }); }, 600 + i * 450);
    if (this.mode === 'night') setTimeout(() => { if (!this.ended) this.ui.thought(count > 2 ? 'MORE?!' : 'Oh no. More letters.', 1800); }, 1800);
  }

  _updateLetters(dt) {
    const p = this.player.position, now = performance.now() / 1000;
    const camA = Math.atan2(this.camera.position.z - p.z, this.camera.position.x - p.x);
    const frenzy = this.mode === 'night' ? this.worry : 0.3;
    for (const l of this.letters) {
      l.t += dt;
      if (l.state === 'slide') {
        const k = Math.min(1, l.t / 0.6);
        l.g.position.lerpVectors(l.from, l.to, 1 - (1 - k) ** 3);
        if (l.t > 2.6) { l.state = 'fly'; this.audio.play('flap', { volume: 0.5 }); }
        continue;
      }
      if (l.state === 'pile') continue;
      // flap
      const f = Math.sin(now * (14 + frenzy * 10) + l.ph) * 0.8;
      l.wings[0].rotation.z = f; l.wings[1].rotation.z = -f;
      if (l.state === 'grab') continue;
      // orbit Sam, skipping quickly past the camera so they don't block the view
      let diff = Math.atan2(Math.sin(l.ang - camA), Math.cos(l.ang - camA));
      const nearCam = Math.abs(diff) < 0.7;
      l.boost = Math.max(0, l.boost - dt * 1.5);
      l.ang += dt * (l.speed * (1 + frenzy * 1.6) + l.boost + (nearCam ? 3 : 0));
      const r = l.r + l.boost * 0.4 + (this.phase === 'ending' ? -0.5 : 0);
      const tgt = V(p.x + Math.cos(l.ang) * r, l.h + Math.sin(now * 1.7 + l.ph) * 0.18, p.z + Math.sin(l.ang) * r);
      l.g.position.lerp(tgt, Math.min(1, dt * 3));
      l.g.rotation.set(Math.sin(now * 3 + l.ph) * 0.25, -l.ang, Math.cos(now * 2.3 + l.ph) * 0.2);
    }
  }

  _nearestLetter(maxD) {
    const p = this.player.position;
    let best = null, bd = maxD;
    for (const l of this.letters) {
      if (l.state !== 'fly' && l.state !== 'slide') continue;
      const d = Math.hypot(l.g.position.x - p.x, l.g.position.z - p.z);
      if (d < bd) { bd = d; best = l; }
    }
    return best;
  }

  async _openLetter(l) {
    const p = this.player;
    p.faceTowards(l.g.position.x, l.g.position.z);
    this.audio.play('paper', { volume: 0.8 });
    if (this.mode === 'night') {
      this.nightPeeks++;
      $('lfrom').textContent = ''; $('ltitle').textContent = l.info.scary; $('lamount').textContent = '';
      $('ldue').textContent = 'Dear Sam, we are writing to inform you that your acc—';
      $('letter').classList.add('scary'); show('letter');
      await wait(1300);
      hide('letter'); $('letter').classList.remove('scary');
      this.ui.thought(D.NIGHT_LETTER[(this.nightPeeks - 1) % D.NIGHT_LETTER.length], 2400);
      l.boost = 4; l.h = 1.6 + Math.random() * 0.5;
      this.audio.play('flap', { volume: 0.7 });
      this._spikeUp(0.06);
      await wait(600);
      return;
    }
    // fix-it run: it comes down, gets opened, and turns into a plain number
    l.state = 'grab';
    const start = l.g.position.clone();
    for (let i = 1; i <= 8; i++) { l.g.position.lerpVectors(start, V(p.x, 1.2, p.z), i / 8); await wait(30); }
    l.g.removeFromParent();
    this.letters = this.letters.filter(x => x !== l);
    const info = l.info;
    $('lfrom').textContent = info.from; $('ltitle').textContent = info.title;
    $('lamount').textContent = info.amount ? money(info.amount) : 'Nothing to pay!';
    $('lamount').classList.toggle('good', !info.amount);
    $('ldue').textContent = info.due;
    show('letter');
    this.opened.push(info);
    this.ui.burst(info.amount ? money(info.amount) : '🎉', V(p.x, 2.1, p.z), { color: info.amount ? '#fff4dc' : '#9de0d5', ms: 1300 });
    await wait(900);
    this.ui.thought(info.react, 2800);
    this.spike = Math.max(0, this.spike - 0.06);
    if (!info.amount) { p.happy = 0.6; setTimeout(() => { p.happy = 0; }, 2000); this.audio.play('sparkle', { volume: 0.6 }); }
    await wait(1700);
    hide('letter');
    const n = Math.min(LETTERS_NEEDED, this.opened.length);
    const li = document.querySelector('#objectives li[data-id="letters"]');
    if (li && !this.done.letters) li.textContent = `Open the letters flapping round you (${n}/${LETTERS_NEEDED})`;
    if (this.opened.length >= LETTERS_NEEDED && !this.done.letters) this._done('letters');
    this._progress();
  }

  // ================================================================ interacting
  _hotspots() {
    const list = [];
    const add = (id, label, short) => list.push({ id, ...SPOTS[id], label, short });
    add('phone', 'Use your phone', 'Phone');
    add('computer', this.mode === 'fix' ? 'Use the laptop' : 'Use the laptop', 'Laptop');
    add('door', this.mumPending ? 'Talk to Mum' : 'Go downstairs', this.mumPending ? 'Mum' : 'Door');
    add('beanbag', 'Search the beanbag', 'Search');
    add('duck', 'Look at the duck', 'Duck');
    add('plant', 'Look at the plant', 'Plant');
    add('window', 'Look out of the window', 'Window');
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
      if (!best) {
        const l = this._nearestLetter(2.0);
        if (l) best = { id: 'letter', letter: l, label: this.mode === 'fix' ? 'Open a letter' : 'Open a letter', short: 'Open' };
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
        case 'letter': await this._openLetter(h.letter); break;
        case 'phone': await this._usePhone(); break;
        case 'computer': await this._useLaptop(); break;
        case 'door': await this._useDoor(); break;
        default: await this._egg(h.id);
      }
    } finally {
      this.input.consumeInteract();
      if (!this.ended) { this.busy = false; p.camOverride = null; if (p.mode === 'frozen' || p.mode === 'type') p.mode = 'walk'; }
      this.ui.phoneHide();
    }
  }

  // ---------------------------------------------------------------- phone
  async _usePhone() {
    this.player.faceTowards(-1.25, -3.16);
    for (;;) {
      if (this.ended) return;
      const opts = [['bank', 'Open the banking app 🏦']];
      if (this.arrived.dan && !this.replied.dan) opts.push(['dan', 'Reply to Dan 🎂']);
      if (this.arrived.boss && !this.replied.boss) opts.push(['boss', 'Reply to Bev (work)']);
      if (this.arrived.food) opts.push(['pizza', 'Order a pizza (£14.99) 🍕']);
      opts.push(['down', 'Put the phone down']);
      const c = await this.ui.choose('Your phone', opts.map(o => o[1]));
      const id = c < 0 ? 'down' : opts[c][0];
      if (id === 'down') return;
      if (id === 'bank') { if (!(await this._bank())) return; }
      if (id === 'dan') await this._replyDan();
      if (id === 'boss') await this._replyBoss();
      if (id === 'pizza') await this._pizza();
      this.ui.phoneHide();
    }
  }

  _wireBank() {
    $('bankshow').addEventListener('click', () => this._bankGo && this._bankGo());
    addEventListener('keydown', e => {
      if (!this._bankGo || e.repeat) return;
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this._bankGo(); }
    });
  }

  // returns false if Sam bottled it and put the phone down
  async _bank() {
    $('bankbal').textContent = '£••.••'; $('bankbal').className = 'blur';
    $('bankshow').classList.remove('hidden', 'dodge');
    $('bankup').textContent = this.bankChecked ? 'Upcoming: PayLater £24.99 (Fri) · Phone £15 (1st)' : 'Upcoming: ••••••';
    show('bank');
    this.audio.play('ui_click', { volume: 0.5 });
    if (this.mode === 'night' && this.bankTries === 0 && !this.bankChecked) {
      // the first time, Sam bottles it
      this.bankTries++;
      await wait(900);
      $('bankshow').classList.add('dodge');
      await wait(700);
      this.ui.thought(rand(D.BANK_AVOID), 2600);
      await wait(900);
      hide('bank');
      this._spikeUp(0.04);
      return false;
    }
    await new Promise(r => { this._bankGo = r; setTimeout(r, 6000); });
    this._bankGo = null;
    $('bankshow').classList.add('hidden');
    const el = $('bankbal'); el.className = '';
    if (this.mode === 'night' && !this.bankChecked) {
      for (let i = 0; i < 12; i++) { el.textContent = '£' + (Math.random() * 99).toFixed(2); this.audio.play('tick', { volume: 0.3 }); await wait(70); }
      el.textContent = money(this.balance); el.className = 'shock';
      this.audio.play('boom', { volume: 0.8 }); this.kick = 0.8;
      this.ui.burst(money(this.balance) + '!', V(this.player.position.x, 2.3, this.player.position.z), { color: '#ef6f5e', ms: 1600 });
      this.ui.thought(D.BANK_SHOCK, 2600);
      this._spikeUp(0.15);
      setTimeout(() => this.ui.thought(D.NIGHT_THOUGHTS.doom1, 3000), 2800);
    } else {
      for (let i = 0; i <= 10; i++) { el.textContent = money(this.balance * i / 10); await wait(50); }
      el.className = this.mode === 'fix' ? 'calm' : 'shock';
      this.ui.thought(this.mode === 'fix' ? D.BANK_CALM : 'Yep. Still £' + this.balance.toFixed(2) + '.', 2600);
      if (this.mode === 'fix') this.spike = Math.max(0, this.spike - 0.05);
    }
    $('bankup').textContent = 'Upcoming: PayLater £24.99 (Fri) · Phone £15 (1st)';
    if (!this.bankChecked) { this.bankChecked = true; this._done('bank'); }
    await wait(2600);
    hide('bank');
    return true;
  }

  async _chat(title, msgs) {
    if (this._chatTitle !== title) { this.ui.phoneClear(); this._chatTitle = title; }
    $('phonetitle').textContent = title;
    this.ui.phoneShow(msgs, this._clockText());
    this.audio.play('pop', { volume: 0.6 });
    await wait(1400);
  }

  async _declined(thought) {
    this.audio.play('declined', { volume: 0.8 });
    this.ui.burst('DECLINED', V(this.player.position.x, 2.2, this.player.position.z), { color: '#ef6f5e', ms: 1400 });
    this.kick = 0.5;
    await wait(700);
    this.ui.thought(thought, 2800);
    await wait(1500);
  }

  async _replyDan() {
    if (this.mode === 'night') {
      const c = await this.ui.choose('Reply to Dan', D.DAN_NIGHT);
      if (c < 0) return;
      await this._chat("Dan's Birthday 🎂", [['You', D.DAN_NIGHT[c].replace(/"/g, '')]]);
      await this._chat("Dan's Birthday 🎂", D.DAN_NIGHT_REPLY);
      this.replied.dan = true; this._done('dan');
      this.ui.thought('Okay, send Dan £35...', 1600); await wait(1200);
      await this._declined(this.bankChecked ? D.NIGHT_THOUGHTS.danDeclined : D.NIGHT_THOUGHTS.danNoCheck);
      this._spikeUp(0.1);
      return;
    }
    const opts = Math.random() < 0.5 ? [D.DAN_HONEST, D.DAN_DODGE] : [D.DAN_DODGE, D.DAN_HONEST];
    const c = await this.ui.choose('Reply to Dan', opts);
    if (c < 0) return;
    const honest = opts[c] === D.DAN_HONEST;
    await this._chat("Dan's Birthday 🎂", [['You', opts[c].replace(/"/g, '')]]);
    if (honest) {
      await this._chat("Dan's Birthday 🎂", D.DAN_HONEST_REPLY);
      this.replied.dan = true; this._done('dan');
      this.ui.thought("He's skint too?! I thought it was just me.", 2600);
      this.choicesMade.meal = 0;
    } else {
      await this._chat("Dan's Birthday 🎂", D.DAN_NIGHT_REPLY);
      await this._declined("Declined. I knew I only had £11.40. Let me message him back honestly.");
      this._spikeUp(0.06);
    }
  }

  async _replyBoss() {
    if (this.mode === 'night') {
      const c = await this.ui.choose('Reply to Bev (work)', D.BOSS_NIGHT);
      if (c < 0) return;
      await this._chat('Work', [['You', D.BOSS_NIGHT[c].replace(/"/g, '')]]);
      await this._chat('Work', D.BOSS_NIGHT_REPLY);
      this.replied.boss = true; this._done('boss');
      this.ui.thought(D.BOSS_NIGHT_THOUGHT, 3000);
      this._spikeUp(0.08);
      await wait(1200);
      return;
    }
    const yes = D.BOSS_NIGHT[0];
    const opts = Math.random() < 0.5 ? [D.BOSS_HONEST, yes] : [yes, D.BOSS_HONEST];
    const c = await this.ui.choose('Reply to Bev (work)', opts);
    if (c < 0) return;
    if (opts[c] === D.BOSS_HONEST) {
      await this._chat('Work', [['You', D.BOSS_HONEST.replace(/"/g, '')]]);
      await this._chat('Work', D.BOSS_HONEST_REPLY);
      this.replied.boss = true; this._done('boss'); this.satShift = true;
      this.ui.thought("Extra money AND I don't miss my seminar. Huh. You can just... ask.", 2800);
    } else {
      this.ui.thought("Wait. 9 tomorrow is my seminar. I can't keep missing them. Let me think again.", 3000);
      await wait(1600);
    }
  }

  async _pizza() {
    this.pizzaTries++;
    this.ui.thought('Pizza will make me feel better...', 1500);
    await wait(1100);
    if (this.balance >= 14.99) { this.balance -= 14.99; this.audio.play('coin'); return; }
    await this._declined(this.mode === 'fix' ? "Declined. I KNEW I had £11.40. Toast it is." : D.PIZZA_DECLINED[(this.pizzaTries - 1) % 2]);
    this._spikeUp(this.mode === 'night' ? 0.07 : 0.03);
  }

  // ---------------------------------------------------------------- laptop
  _sitAtDesk() {
    const p = this.player;
    p.root.position.copy(DESK_SPOT.pos);
    p.facing = p.targetFacing = DESK_SPOT.facing;
    p.mode = 'type';
    p.camOverride = { pos: TYPE_CAM.pos, look: TYPE_CAM.look, speed: 5 };
  }
  _showScreen(cap) {
    $('docview').appendChild(this.room.screen.canvas);
    $('docview').querySelector('.dvcap').textContent = cap;
    show('docview'); document.body.classList.add('typing');
  }
  _hideScreen() { hide('docview'); document.body.classList.remove('typing'); }

  async _useLaptop() {
    this._sitAtDesk();
    if (this.arrived.sale && !this.saleBought && !this.saleClosed) {
      this._drawSale(); this._showScreen("Sam's laptop");
      await wait(700);
      const opts = this.mode === 'night' ? ['Buy it! (PayLater: £0 today!)', 'Close the laptop'] : ['Close the sale', 'Buy it! (PayLater: £0 today!)'];
      const c = await this.ui.choose('⚡ 70% off hoodies. Ends in 10 minutes!', opts);
      const buy = c >= 0 && opts[c].startsWith('Buy');
      if (buy) {
        this.saleBought = true;
        this.audio.play('party', { volume: 0.5 }); this.audio.play('coin', { volume: 0.6 });
        this.ui.burst('YAY! NEW HOODIE!', V(3.6, 1.8, -1.5), { color: '#f2b134', ms: 1300 });
        this.player.happy = 0.9; this.spike = Math.max(0, this.spike - 0.08);
        await wait(2200);
        this.player.happy = 0;
        this.ui.thought(D.NIGHT_THOUGHTS.saleBought, 3000);
        this._spikeUp(0.14);
        await wait(1500);
        this._hideScreen();
        return;
      }
      this.saleClosed = true;
      if (this.mode === 'fix') { this.ui.thought(D.FIX_THOUGHTS.saleNo, 2400); await wait(1300); }
      if (this.mode === 'night') { this._hideScreen(); return; }
    }
    if (this.mode === 'night') {
      this._drawSpreadsheetPanic(); this._showScreen("Sam's laptop");
      await wait(600);
      this.ui.thought(D.NIGHT_THOUGHTS.doom2, 3000);
      this._spikeUp(0.06);
      await wait(2600);
      this._hideScreen();
      return;
    }
    if (this.budgetDone) { this._drawBudget(); this._showScreen('Sam\'s budget'); this.ui.thought('Still adds up. Still okay.', 2200); await wait(2400); this._hideScreen(); return; }
    if (!this.done.letters) { this.ui.thought(D.FIX_THOUGHTS.needLetters, 2800); await wait(1600); return; }
    if (!this.bankChecked) { this.ui.thought(D.FIX_THOUGHTS.needBank, 2600); await wait(1500); return; }
    await this._makeBudget();
  }

  async _makeBudget() {
    this.budgetRows = [];
    this._showScreen("Sam's budget");
    const row = async (a, b, cls) => { this.budgetRows.push([a, b, cls]); this._drawBudget(); this.audio.play('type_' + (1 + Math.floor(Math.random() * 3)), { volume: 0.4 }); await wait(380); };
    const has = from => this.opened.some(o => o.from === from);
    await row('MONEY IN', '', 'head');
    await row('In my account now', money(this.balance));
    await row('Payday (Sunday)', money(D.PAYDAY));
    if (this.satShift) await row('Extra shift (Saturday)', '£40.00');
    await row('MUST PAY', '', 'head');
    await row('Rent to Mum (ask: pay Sunday?)', '£50.00');
    await row('Bus: day tickets Fri + Sat', '£9.00');
    await row('Bus pass (Sunday)', '£22.00');
    await row('PayLater (pay Sunday, ask to move date)', '£24.99');
    await row('Phone bill', '£15.00');
    if (has('Uni Library')) await row('Library fine', '£1.50');
    await row('DECISIONS', '', 'head');
    const mc = this.choicesMade.meal ?? await this.ui.choose(D.BUDGET.meal.title, D.BUDGET.meal.opts, false);
    this.choicesMade.meal = mc;
    await row(mc === 0 ? "Dan's birthday: drinks after" : "Dan's birthday meal", mc === 0 ? '£10.00' : '£35.00');
    if (has('Premium Duck Facts')) {
      const c = await this.ui.choose(D.BUDGET.duck.title, D.BUDGET.duck.opts, false);
      this.choicesMade.duck = c;
      if (c === 0) { this.duckCancelled = true; this.ui.burst(D.EGGS4.duckOffended, V(4.3, 1.05, -1.98), { color: '#ffd23f', ms: 1300 }); this.audio.play('pop'); }
      await row(c === 0 ? 'Duck Facts: CANCELLED' : 'Duck Facts (worth it)', c === 0 ? '£0.00' : '£4.99');
    }
    if (has('FitLife Gym')) {
      const c = await this.ui.choose(D.BUDGET.gym.title, D.BUDGET.gym.opts, false);
      this.choicesMade.gym = c;
      await row(c === 0 ? 'Gym: frozen till next term' : 'Gym (I WILL go)', c === 0 ? '£0.00' : '£19.99');
    }
    const left = this._budgetLeft();
    await row('LEFT FOR THE WEEK AFTER PAYDAY', money(left), 'total');
    this.audio.play('cashreg', { volume: 0.6 });
    this.ui.thought(`${money(left)} left. It actually... works. If Mum can wait till Sunday.`, 3200);
    await wait(2200);
    const a = await this.ui.choose(D.BUDGET.advice.title, D.BUDGET.advice.opts, false);
    if (a === 0) {
      this.adviceSent = true;
      this.audio.play('pop');
      this.ui.thought('Sent. Apparently loads of students do this.', 2400);
      setTimeout(() => { if (!this.ended) { this._ping(D.BUDGET.adviceReply, 'Uni Mail', null, 0); this._done('advice'); } }, 5000);
      await wait(1400);
    }
    this.budgetDone = true; this._done('budget');
    this._hideScreen();
  }

  _budgetLeft() {
    const has = from => this.opened.some(o => o.from === from);
    const inn = this.balance + D.PAYDAY + (this.satShift ? 40 : 0);
    const out = 50 + 9 + 22 + 24.99 + 15 + (has('Uni Library') ? 1.5 : 0) + (this.choicesMade.meal === 0 ? 10 : 35)
      + (has('Premium Duck Facts') && this.choicesMade.duck !== 0 ? 4.99 : 0) + (has('FitLife Gym') && this.choicesMade.gym !== 0 ? 19.99 : 0);
    return inn - out;
  }

  _drawBudget() {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#f4f7f2'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1d7a4e'; ctx.fillRect(0, 0, W, 54);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Poppins, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText('Budget: this week', 24, 28);
    ctx.textAlign = 'right'; ctx.font = 'bold 18px Poppins, sans-serif'; ctx.fillText('saved ✓', W - 24, 28); ctx.textAlign = 'left';
    const rows = this.budgetRows || [], rh = Math.min(32, (H - 70) / Math.max(1, rows.length));
    rows.forEach(([a, b, cls], i) => {
      const y = 72 + i * rh + rh / 2;
      if (cls === 'head') { ctx.fillStyle = '#dfeee3'; ctx.fillRect(16, y - rh / 2 + 2, W - 32, rh - 4); ctx.fillStyle = '#1d7a4e'; ctx.font = `bold ${Math.round(rh * 0.55)}px Poppins, sans-serif`; }
      else if (cls === 'total') { ctx.fillStyle = '#2a9d8f'; ctx.fillRect(16, y - rh / 2 + 1, W - 32, rh - 2); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(rh * 0.6)}px Poppins, sans-serif`; }
      else { ctx.fillStyle = '#28283c'; ctx.font = `${Math.round(rh * 0.55)}px Poppins, sans-serif`; ctx.strokeStyle = '#dde3dd'; ctx.beginPath(); ctx.moveTo(16, y + rh / 2); ctx.lineTo(W - 16, y + rh / 2); ctx.stroke(); }
      ctx.fillText(a, 30, y);
      ctx.textAlign = 'right'; ctx.fillText(b, W - 30, y); ctx.textAlign = 'left';
    });
    texture.needsUpdate = true;
  }

  _drawSpreadsheetPanic() {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#28283c'; ctx.font = 'bold 30px Poppins, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText('money.xlsx', 24, 36);
    const lines = [['Rent', '50'], ['Dan meal', '35'], ['Bus', '22'], ['PayLater', '24.99??'], ['???', '???'], ['letters', '?????']];
    ctx.font = 'bold 34px Poppins, sans-serif';
    lines.forEach(([a, b], i) => { ctx.fillStyle = i > 3 ? '#ef6f5e' : '#28283c'; ctx.fillText(a, 60 + Math.random() * 6, 110 + i * 62); ctx.fillText(b, 520 + Math.random() * 10, 110 + i * 62); });
    ctx.fillStyle = '#ef6f5e'; ctx.font = 'bold 64px Poppins, sans-serif'; ctx.fillText('TOTAL: #ERROR!', 60, 520);
    texture.needsUpdate = true;
  }

  _drawSale() {
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ef6f5e'); g.addColorStop(1, '#f2b134');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.font = 'bold 92px Poppins, sans-serif'; ctx.fillText('⚡ FLASH SALE ⚡', W / 2, 120);
    ctx.font = 'bold 150px Poppins, sans-serif'; ctx.fillText('70% OFF', W / 2, 280);
    ctx.font = 'bold 40px Poppins, sans-serif'; ctx.fillText('Hoodies · Ends in 09:59', W / 2, 410);
    ctx.fillStyle = '#28283c'; ctx.fillRect(W / 2 - 300, 470, 600, 80);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px Poppins, sans-serif'; ctx.fillText('Pay later: £0 today!', W / 2, 510);
    ctx.textAlign = 'left';
    texture.needsUpdate = true;
  }

  // ---------------------------------------------------------------- Mum
  _mumArrive() {
    if (this.ended) return;
    this.mumPending = true; this.mumStage = 1; this.mumNext = this.t + 14;
    this.audio.play('knock', { volume: 0.9 });
    setTimeout(() => this.audio.play('mumble_2', { volume: 0.8 }), 400);
    this.ui.burst('KNOCK KNOCK', DOOR.clone().add(V(0, 0.25, 0)), { color: '#f2b134', ms: 1100 });
    setTimeout(() => this.ui.speech(D.MUM_RENT, DOOR, { ms: 4200 }), 350);
    this._spikeUp(0.08);
  }
  _mumNag() {
    if (this.mumStage === 1) {
      this.mumStage = 2; this.mumNext = this.t + 12;
      this.audio.play('knock', { volume: 0.7 });
      this.ui.speech('SAM? ABOUT THE RENT?', DOOR, { ms: 2200 });
    } else {
      this.mumPending = false;
      this.audio.play('mumble_1', { volume: 0.6 });
      this.ui.speech("OKAY, LOVE. WE'LL TALK LATER.", DOOR, { ms: 2600 });
    }
  }

  async _useDoor() {
    const p = this.player;
    p.faceTowards(2.4, 3.5);
    if (this.mumPending) {
      const opts = D.MUM_NIGHT.map(o => ({ ...o, honest: false }));
      if (this.mode === 'fix') opts.splice(Math.floor(Math.random() * 3), 0, { ...D.MUM_HONEST, honest: true });
      const c = await this.ui.choose('Talk to Mum through the door', opts.map(o => o.say));
      if (c < 0) return;
      const o = opts[c];
      this.ui.speech(o.say.replace(/"/g, ''), V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 2200 });
      await wait(1400);
      this.mumPending = false;
      this.audio.play('mumble_' + (o.honest ? 2 : 3), { volume: 0.8, rate: o.honest ? 0.9 : 1.05 });
      this.ui.speech(o.reply, DOOR, { ms: o.honest ? 4400 : 2800 });
      if (o.honest) { this.mumTold = true; this._done('rent'); this.audio.play('sparkle', { volume: 0.5 }); this.spike = Math.max(0, this.spike - 0.1); }
      else { this._spikeUp(0.06); setTimeout(() => this.ui.thought(this.mode === 'night' ? "Why did I say that? I haven't GOT fifty pounds." : "That's not true though. I should tell her.", 2800), 2600); if (this.mode === 'fix') { this.mumPending = true; this.mumStage = 2; this.mumNext = this.t + 20; } }
      await wait(1500);
      return;
    }
    if (this.mode === 'fix' && !this.mumTold && this.t > 34) {
      // Mum went downstairs: Sam can go and find her
      this.ui.speech('MUM? HAVE YOU GOT A MINUTE?', V(p.position.x, 2.2, p.position.z), { who: 'SAM', ms: 2000 });
      await wait(1300);
      this.audio.play('mumble_2', { volume: 0.7 });
      this.ui.speech("COMING, LOVE!", DOOR, { ms: 1600 });
      this.mumPending = true; this.mumStage = 2; this.mumNext = this.t + 25;
      await wait(1200);
      return;
    }
    this.ui.thought(this.mode === 'night' ? "I can't face Mum right now." : 'Mum will come up soon. I\'ll sort the letters first.', 2200);
    this.audio.play('door_rattle', { volume: 0.4 });
    await wait(600);
  }

  // ---------------------------------------------------------------- easter eggs
  async _egg(id) {
    const p = this.player;
    if (id === 'beanbag') {
      p.faceTowards(-2.3, 1.5);
      this.audio.play('paper', { volume: 0.5 });
      await wait(600);
      if (this.beanI === 0) {
        this.balance += 1.2; this.audio.play('coin', { volume: 0.7 });
        this.ui.burst('+£1.20', V(-2.3, 1.2, 1.5), { color: '#f2b134', ms: 1300 });
      }
      this.ui.thought(D.EGGS4.beanbag[Math.min(this.beanI++, 1)], 2600);
    }
    if (id === 'duck') {
      p.faceTowards(4.3, -1.98);
      this.ui.burst(this.duckCancelled ? 'hmph.' : 'quack', V(4.3, 1.05, -1.98), { small: true, color: '#ffd23f' });
      this.ui.thought(this.duckCancelled ? 'The duck is still upset about the Duck Facts.' : D.EGGS4.duck[this.duckI++ % 2], 2400);
    }
    if (id === 'plant') { p.faceTowards(4.05, -3.08); this.ui.thought(D.EGGS4.plant[Math.min(this.plantI++, 1)], 2600); }
    if (id === 'window') { p.faceTowards(0.6, -3.5); this.room.fox.visible = true; this.ui.thought(D.EGGS4.window[this.foxI++ % 2], 2600); }
    await wait(700);
  }

  // ================================================================ endings
  async _endNight() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('tip'); hide('bank'); hide('letter'); this._hideScreen(); this.marker.visible = false; this.ui.phoneHide();
    p.camOverride = null; p.mode = 'frozen';
    this.ui.thought(D.NIGHT_THOUGHTS.ending, 2400);
    this.audio.play('drone', { volume: 0.6 });
    // every letter Sam ignored comes back at once
    for (let i = 0; i < 8; i++) { const l = this._spawnLetter(true); l.speed = 2; }
    for (const l of this.letters) { if (l.state === 'slide') l.state = 'fly'; l.boost = 3; }
    for (let i = 0; i < 6; i++) { this.audio.play('flap', { volume: 0.8 }); this.worry = Math.min(1, this.worry + 0.05); p.shake = 0.6 + i * 0.05; await wait(380); }
    this.ui.burst('TOO MUCH!', V(p.position.x, 2.3, p.position.z), { color: '#ef6f5e', ms: 1200 });
    await p.collapse();
    p.shake = 0.2;
    // ...and they all land on Sam
    const c = p.position.clone();
    for (const l of this.letters) l.state = 'pile';
    const mats = [new THREE.MeshToonMaterial({ color: 0xe8d4ae, gradientMap: this.ramp }), new THREE.MeshToonMaterial({ color: 0xf6efe0, gradientMap: this.ramp }), new THREE.MeshToonMaterial({ map: this._envTex('FINAL REMINDER'), gradientMap: this.ramp })];
    const geo = new THREE.BoxGeometry(0.28, 0.014, 0.185);
    const drops = [];
    for (const l of this.letters) drops.push(l.g);
    for (let i = 0; i < 46; i++) {
      const m = new THREE.Mesh(geo, i % 5 === 0 ? mats[2] : mats[i % 2]);
      this.room.room.add(m); this.pile.push(m); drops.push(m);
    }
    drops.forEach((m, i) => {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.75;
      m.userData.tgt = V(c.x + Math.cos(a) * r, Math.max(0.02, (0.75 - r) * 0.55 + Math.random() * 0.12), c.z + Math.sin(a) * r);
      m.userData.rot = new THREE.Euler((Math.random() - 0.5) * 0.6, Math.random() * 6, (Math.random() - 0.5) * 0.6);
      m.position.set(m.userData.tgt.x + (Math.random() - 0.5), 2.6 + Math.random() * 0.4, m.userData.tgt.z + (Math.random() - 0.5));
      m.userData.delay = i * 0.035;
    });
    p.camOverride = { pos: V(c.x + 1.6, 2.4, c.z + 1.4), look: V(c.x, 0.2, c.z), speed: 2 };
    const t0 = performance.now();
    await new Promise(res => {
      const step = () => {
        const s = (performance.now() - t0) / 1000;
        let all = true;
        for (const m of drops) {
          const k = clamp((s - m.userData.delay) / 0.45, 0, 1);
          if (k < 1) all = false;
          const from = m.userData.from || (m.userData.from = m.position.clone());
          m.position.lerpVectors(from, m.userData.tgt, k * k);
          m.rotation.set(m.userData.rot.x * k, m.userData.rot.y, m.userData.rot.z * k);
          if (m.children.length) for (const w of m.children) if (w.isGroup) w.rotation.z = 0;
        }
        if (Math.random() < 0.3 && !all) this.audio.play('paper', { volume: 0.3 });
        if (all) res(); else requestAnimationFrame(step);
      };
      step();
    });
    p.root.visible = false;
    this.ui.burst('BURIED.', V(c.x, 1.2, c.z), { color: '#fff4dc', ms: 1800 });
    this.audio.play('thud', { volume: 0.7 });
    await wait(1800);
    show('blackout');
    requestAnimationFrame(() => $('blackout').classList.add('on'));
    await wait(2600);
    $('blackmsg').classList.add('on');
    await wait(3600);
    hide('hud');
    p.root.visible = true;
    this.phase = 'menu';
    this.flow.questions(this);
    $('blackout').classList.remove('on'); $('blackmsg').classList.remove('on');
    await wait(800);
    hide('blackout');
  }

  _fixReady() { return ['letters', 'bank', 'budget', 'rent', 'dan', 'boss'].every(k => this.done[k]); }

  async _fixSuccess() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('tip'); this.marker.visible = false;
    p.camOverride = null; p.mode = 'frozen';
    this.ui.thought(D.FIX_THOUGHTS.done, 3000);
    p.happy = 0.6;
    // any letters still flapping get opened and filed
    for (const l of [...this.letters]) {
      this.ui.burst('sorted ✓', l.g.position.clone(), { small: true, color: '#9de0d5', ms: 900 });
      l.g.removeFromParent(); this.audio.play('pop', { volume: 0.4 }); await wait(150);
    }
    this.letters = [];
    this.spike = 0;
    const left = this._budgetLeft();
    await wait(2400);
    // jump to Sunday
    this._blink(); await wait(250);
    this.sunday = true;
    $('clocklabel').textContent = 'Sunday';
    this.audio.play('cashreg', { volume: 0.8 });
    this.balance += D.PAYDAY + (this.satShift ? 40 : 0);
    $('phonetitle').textContent = 'Bank';
    this.ui.phoneShow([['Bank', `💷 PAYDAY! +${money(D.PAYDAY)}`], ...(this.satShift ? [['Bank', '💷 Extra shift: +£40.00']] : [])], 'Sun 09:00');
    this.ui.burst('PAYDAY!', V(p.position.x, 2.3, p.position.z), { color: '#f2b134', ms: 1600 });
    for (let i = 0; i < 5; i++) { this.audio.play('coin', { volume: 0.5, rate: 1 + i * 0.08 }); await wait(160); }
    p.happy = 1;
    await wait(1400);
    this.audio.play('knock', { volume: 0.6 });
    this.ui.speech(D.MUM_PAID, DOOR, { ms: 3000 });
    this.audio.play('coin', { volume: 0.6 });
    await wait(3200);
    this.ui.phoneHide();
    this.phase = 'menu'; hide('hud');
    const did = [`Opened the letters: ${this.opened.length} of them, and they were less scary than the worry`];
    did.push('Checked the real bank balance instead of guessing');
    did.push(`Made a budget: ${money(left)} left for the week after payday`);
    did.push('Asked Mum if the rent could wait till payday (she said of course)');
    did.push('Told Dan money was tight (he was skint too)');
    did.push("Said no to the shift that clashed with uni, and offered Saturday instead");
    if (this.adviceSent) did.push("Emailed the uni's Student Money Advice team");
    if (this.saleClosed && !this.saleBought) did.push('Closed the flash sale instead of buying on PayLater');
    if (this.duckCancelled) did.push('Cancelled Premium Duck Facts (the duck has not forgiven Sam)');
    this.flow.complete(this, did);
  }

  async _fixTimeout() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('bank'); hide('letter'); this._hideScreen();
    this.ui.thought("It's getting late, and it all still feels like too much...", 2600);
    this.audio.play('fail', { volume: 0.5 });
    await wait(2600);
    this.phase = 'menu'; hide('hud');
    this.flow.retry(this);
  }

  // ================================================================ HUD
  _clockText() {
    const s = Math.floor(START_CLOCK + this.t * 60) % 86400;
    return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
  }
  _updateHud() {
    if (this.sunday) return;
    $('clocktime').textContent = this._clockText();
    $('clocktime').classList.toggle('urgent', this.mode === 'night' && this.t > this.duration - 20);
    const s = START_CLOCK + this.t * 60, c = this.room.clock;
    c.second.rotation.z = -(s % 60) / 60 * Math.PI * 2;
    c.minute.rotation.z = -((s / 60) % 60) / 60 * Math.PI * 2;
    c.hour.rotation.z = -((s / 3600) % 12) / 12 * Math.PI * 2;
    $('essaytext').textContent = this.bankChecked ? `Bank balance: ${money(this.balance)}` : 'Bank balance: £??.??';
    $('essayfill').style.width = this.bankChecked ? Math.round(clamp(this.balance / 50, 0.04, 1) * 100) + '%' : '0%';
    $('essayfill').classList.toggle('red', this.bankChecked && this.balance < 20);
    if (this.mode === 'fix' && !this.ended && this._fixReady() && !this.busy) this._fixSuccess();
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
    if (li && !li.classList.contains('done')) { li.classList.add('done'); this.audio.play('pop', { volume: 0.6 }); }
    this._progress();
  }

  _blink() { const f = $('flash'); f.classList.add('dark'); f.classList.remove('hidden', 'go'); void f.offsetWidth; f.classList.add('go'); setTimeout(() => f.classList.remove('dark'), 700); }

  // ================================================================ hints
  _progress() { this.hint.since = this.t; }

  _updateHints() {
    const f = this.mode === 'fix';
    let key = null;
    if (this.busy || this.ended) key = null;
    else if (this.mumPending) key = 'door';
    else if (f && !this.done.letters) key = 'letters';
    else if (!this.done.bank) key = 'phone';
    else if (f && !this.done.budget) key = 'computer';
    else if ((this.arrived.dan && !this.replied.dan) || (this.arrived.boss && !this.replied.boss)) key = 'phone';
    else if (f && !this.done.rent && this.t > 34) key = 'door';
    if (key !== this.hint.key) this.hint = { key, since: this.t, lastTip: -99 };
    const stuck = key && this.t - this.hint.since > (f ? 7 : 9);
    const near = this.nearby && (this.nearby.id === key || (key === 'letters' && this.nearby.id === 'letter'));
    this.marker.visible = !!(stuck && !near && MARKS[key]);
    if (this.marker.visible) this.markerBase = MARKS[key];
    if (stuck && this.t - this.hint.lastTip > 13) {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      const tips = {
        door: `Mum's at the door about the rent. Walk over and ${tap} to answer.`,
        letters: `The flapping envelopes are Sam's unopened letters. Walk close to one and ${tap} to open it.`,
        phone: !this.done.bank ? `Check the bank balance: walk to the phone by the bed and ${tap}, then open the banking app.` : `Dan and Bev are waiting for a reply. Use the phone by the bed (${tap}).`,
        computer: `Now make a budget: walk to the laptop on the desk and ${tap}.`,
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
