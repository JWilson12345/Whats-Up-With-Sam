// SCENARIO 3: "Just One More" (the answer is POOR SLEEP, from late-night phone use)
//
// NIGHT    00:40, a 9am presentation. Sam is scrolling. "Next" is huge, "put phone down" is
//          tiny, each video eats 6-12 minutes and the comparison posts sour Sam's mood. While
//          the phone is in reach, Sam's hand keeps reaching for it. In bed: racing thoughts.
//          The clock races, birds sing at 4:30, the eyelids droop. Alarm at 8:00.
// MORNING  (short) Sluggish, blurry, snappy with Mum, can't find the keys, screen-time
//          shock, face-down on the desk.
// FIX      Charge the phone across the room (Bedtime mode), wind down (book, podcast, or
//          write tomorrow's list), lamp off, bed. Ignore the "check your phone?" urges and
//          Sam falls asleep. A bright, good morning.
//
// All the words live in js/dialogue3.js.
import * as THREE from '../lib/three.module.js';
import * as D from './dialogue3.js';

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');
const wait = ms => new Promise(r => setTimeout(r, ms));
const rand = a => a[Math.floor(Math.random() * a.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;

const START_CLOCK = 40 * 60;                     // 00:40
const DOZE_CLOCK = 4 * 3600 + 47 * 60;           // 04:47
const BIRDS_CLOCK = 4 * 3600 + 30 * 60;          // 04:30
const MORNING_CLOCK = 8 * 3600;                  // 08:00
const START = { pos: V(0.4, 0, 0.4), facing: -2.4 };
const BED_POSE = { x: -2.6, y: 0.58, z: -2.3, rx: -Math.PI / 2, ry: 0, rz: 0 };
const BED_CAM = { pos: V(-1.25, 2.3, -0.75), look: V(-2.6, 0.6, -2.45) };
const DESK_SPOT = { pos: V(3.38, 0, -1.5), facing: Math.PI / 2 };
const SLUMP_POSE = { x: 3.3, y: -0.05, z: -1.5, rx: 0.65, ry: Math.PI / 2, rz: 0 };

const SPOTS = {
  desk: { x: 3.35, z: -1.4, r: 0.75 }, bedside: { x: -1.25, z: -2.75, r: 0.8 }, lamp: { x: -3.95, z: -2.65, r: 0.65 },
  bed: { x: -2.6, z: -0.85, r: 0.75 }, books: { x: -3.65, z: 2.6, r: 0.6 }, podcast: { x: -1.5, z: -1.7, r: 0.6 },
  notebook: { x: 3.45, z: -0.72, r: 0.5 }, door: { x: 2.4, z: 3.05, r: 1.25 }, window: { x: 0.6, z: -2.85, r: 0.75 },
  duck: { x: 3.55, z: -2.05, r: 0.45 }, plant: { x: 3.5, z: -2.75, r: 0.45 },
  keysLaundry: { x: 3.4, z: 2.55, r: 0.75 }, keysDesk: { x: 3.45, z: -1.05, r: 0.6 },
};
const MARKS = {
  desk: V(4.2, 1.6, -1.2), bedside: V(-1.25, 1.1, -3.16), lamp: V(-3.95, 1.35, -3.22), bed: V(-2.6, 1.35, -1.6),
  books: V(-4.2, 2.05, 2.6), door: V(2.4, 2.45, 3.2), keysLaundry: V(3.95, 1.25, 3.0), keysDesk: V(4.15, 1.4, -0.95),
};
const PHONE_SPOT = { bedside: V(-1.25, 0.505, -3.16), desk: V(4.1, 0.765, -0.95) };

export class Level3 {
  constructor({ room, player, input, ui, audio, camera, renderer, flow }) {
    Object.assign(this, { room, player, input, ui, audio, camera, renderer, flow });
    this.n = 3;
    this.phase = 'idle';
    room.placed.bed[0].traverse(o => { if (!this.ramp && o.isMesh && o.material.gradientMap) this.ramp = o.material.gradientMap; });
    this.phone = room.placed.phone[0];
    this.phoneHome = { parent: this.phone.parent, pos: this.phone.position.clone(), rot: this.phone.rotation.clone(), scale: this.phone.scale.clone() };
    this.headphones = room.placed.headphones[0];
    this.hpHome = { parent: this.headphones.parent, pos: this.headphones.position.clone(), rot: this.headphones.rotation.clone(), scale: this.headphones.scale.clone() };
    room.placed.lamp[0].traverse(o => { if (!this.lampShade && o.isMesh && /shade/i.test(o.name)) this.lampShade = o; });
    if (this.lampShade) { this.lampShade.material = this.lampShade.material.clone(); this.shadeGlow = this.lampShade.material.emissiveIntensity || 0; if (!this.lampShade.material.emissive.getHex()) this.lampShade.material.emissive.setHex(0x553311); this.shadeOn = Math.max(this.shadeGlow, 0.45); }
    this.glow = new THREE.PointLight(0x8ab8ff, 0, 3.5, 2);   // the phone's blue glow on Sam's face
    room.room.add(this.glow);
    this._buildKeys();
    this._buildBook();
    this._buildMarker();
    this._wireFeed();
    this._reset();
  }

  // ================================================================ set-up
  activate() {
    $('meterlabel').textContent = 'Tiredness';
    $('clocklabel').textContent = 'Presentation at 9:00';
    $('blackmsg').textContent = 'Sam got three hours of sleep. Everything felt harder, sadder and more annoying than it really was.';
    const L = this.room.lights;
    // remember the room's normal look once (activate runs again for the fix-it run, when the room is already changed)
    if (!this.lightBase) this.lightBase = { ceil: L.ceilingGlow.intensity, hemi: L.hemi.intensity, lamp: L.lampLight.intensity, sun: L.sun.intensity, hemiColor: L.hemi.color.getHex() };
    if (!this.skyOld) this.skyOld = this.room.sky.material.map;
  }

  deactivate() {
    this._reset();
    const L = this.room.lights, b = this.lightBase;
    if (b) { L.ceilingGlow.intensity = b.ceil; L.hemi.intensity = b.hemi; L.lampLight.intensity = b.lamp; L.sun.intensity = b.sun; L.hemi.color.setHex(b.hemiColor); }
    if (this.skyOld) { this.room.sky.material.map = this.skyOld; this.room.sky.material.needsUpdate = true; }
    if (this.lampShade) this.lampShade.material.emissiveIntensity = this.shadeGlow;
    this.phase = 'idle';
    hide('hud');
  }

  _reset() {
    const p = this.player;
    p.drop();
    p.reset(START.pos, START.facing, START.facing + Math.PI);
    p.stress = 0; p.happy = 0; p.size = 1; p.pose = null; p.setOutfit(); p.targetFacing = undefined; p.speedMul = 1; p.shake = 0;
    // props home
    const ph = this.phoneHome;
    ph.parent.add(this.phone); this.phone.position.copy(ph.pos); this.phone.rotation.copy(ph.rot); this.phone.scale.copy(ph.scale); this.phone.visible = true;
    const hh = this.hpHome;
    hh.parent.add(this.headphones); this.headphones.position.copy(hh.pos); this.headphones.rotation.copy(hh.rot); this.headphones.scale.copy(hh.scale);
    this.keys.visible = false; this.book.removeFromParent(); this.book.visible = false;
    this.glow.intensity = 0;
    this.ui.clearFloating(); this.ui.phoneClear(); this.ui.closeChoices();
    ['thought', 'toast', 'tip', 'feed', 'todo', 'docview'].forEach(hide); document.body.classList.remove('feeding'); clearTimeout(this.feedTimer);
    this._lids(0);
    this.alarmLoop?.stop(); this.birdLoop?.stop(); this.alarmLoop = this.birdLoop = null;
    this.audio.musicTo(1, 1); this._mus = 1;
    this.renderer.domElement.style.filter = '';
    this.marker.visible = false;
    if (this.lightBase) {
      const L = this.room.lights, b = this.lightBase;
      L.ceilingGlow.intensity = b.ceil; L.hemi.intensity = b.hemi; L.lampLight.intensity = b.lamp; L.sun.intensity = b.sun;
    }
    if (this.skyOld) { this.room.sky.material.map = this.skyOld; this.room.sky.material.needsUpdate = true; }

    this.t = 0; this.tm = 0; this.busy = false; this.ended = false; this.stage = 'night';
    this.clock = START_CLOCK; this.tired = 0; this.mood = 0;
    this.phoneAt = 'hand'; this.lampOn = true; this.inBed = false; this.sleepP = 0;
    this.wound = false; this.listWritten = false; this.bedtimeMode = false; this.woundHow = new Set();
    this.feedOpen = false; this.feedIdx = 0; this.feedCount = 0; this.oneMoreUsed = false;
    this.nextUrge = 99; this.urgeOn = null; this.nextRacing = 0; this.birds = false; this.dawn = false;
    this.mumPending = false; this.keysFound = false; this.morningEvents = 0; this.snoozed = false;
    this.duckI = 0; this.plantI = 0; this.foxI = 0;
    this.hint = { key: null, since: 0, lastTip: -99 };
    this.blinkT = 0;
  }

  _nightSetup() {
    const L = this.room.lights, b = this.lightBase;
    L.ceilingGlow.intensity = 0; L.hemi.intensity = b.hemi * 0.5; L.lampLight.intensity = b.lamp * 1.2; L.sun.intensity = b.sun * 0.3;
    L.hemi.color.setHex(0xb8c4ff);
    if (this.lampShade) this.lampShade.material.emissiveIntensity = this.shadeOn;
    this.player.carry(this.phone);
  }

  startNight() {
    this.activate();
    this._reset();
    this.mode = 'night';
    this._nightSetup();
    this._setObjectives([['phone', 'Plug your phone in to charge'], ['lamp', 'Turn the lamp off (bedside table)'], ['sleep', 'Get into bed and fall asleep']]);
    show('hud');
    this.phase = 'play';
    setTimeout(() => { if (this.phase === 'play' && this.mode === 'night') { this._openFeed(); this._tipFeed(); } }, 700);
  }

  startFix() {
    this.activate();
    this._reset();
    this.mode = 'fix';
    this._nightSetup();
    this._setObjectives([
      ['phone', 'Charge your phone across the room (desk)'],
      ['wind', 'Wind down: a book, a podcast or a to-do list'],
      ['lamp', 'Turn the lamp off (bedside table)'],
      ['sleep', 'Get into bed and fall asleep'],
      ['bedtime', 'Turn on Bedtime mode (optional)', true],
    ]);
    show('hud');
    this.phase = 'play';
    setTimeout(() => { if (this.phase === 'play' && this.mode === 'fix') { this._openFeed(); this._tipFeed(); } }, 700);
  }

  // ================================================================ main loop
  update(dt) {
    const playing = this.phase === 'play';
    if (playing || this.phase === 'ending') this.player.update(dt, this.input);
    this._bobMarker(dt);
    this._visuals(dt);
    if (!playing) return;
    this.t += dt;

    if (this.stage === 'night') {
      let rate = this.mode === 'night' ? 12 + Math.max(0, this.t - 35) * 5 : 12;
      if (this.inBed && this.mode === 'night') rate *= 1.5;
      this.clock += rate * dt;
      this.tired = this.mode === 'night' ? clamp((this.clock - START_CLOCK) / (DOZE_CLOCK - START_CLOCK), 0, 1) : clamp(0.25 + (this.clock - START_CLOCK) / 20000, 0, 0.85);
      if (this.clock > BIRDS_CLOCK && !this.birds) { this.birds = true; this.birdLoop = this.audio.loop('birds', 0.5); this._setSky('dawn'); this.ui.thought('Are those... birds? Already?!', 2600); }
      this._updateUrges(dt);
      this._updateBed(dt);
      if (this.mode === 'night' && this.clock >= DOZE_CLOCK && !this.ended) this._nightDoze();
      if (this.mode === 'fix' && this.t > 170 && !this.ended) this._fixTimeout();
    } else {
      this.tm += dt;
      this.clock += 50 * dt;
      this._updateMorning(dt);
    }
    this.player.stress = this.mode === 'night' ? clamp(this.tired * 0.6 + this.mood * 0.4, 0, 1) : clamp(this.mood * 0.5, 0, 1);
    this._updateInteract();
    this._updateHints();
    this._updateHud();
  }

  // ================================================================ the feed
  _wireFeed() {
    $('fnext').addEventListener('click', () => { if (this.feedOpen) this._nextCard(true); });
    $('fdown').addEventListener('click', () => { if (this.feedOpen) this._putDown(); });
    addEventListener('keydown', e => {
      if (!this.feedOpen || e.repeat) return;
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') { e.preventDefault(); this._nextCard(true); }
      if (e.code === 'KeyQ' || e.code === 'Escape') { e.preventDefault(); this._putDown(); }
    });
  }

  _openFeed() {
    if (this.feedOpen || this.ended) return;
    this.ui.closeChoices();
    this.feedOpen = true; this.busy = true; this.oneMoreUsed = false;
    const p = this.player;
    if (!this.inBed) { p.mode = 'frozen'; if (p.carrying !== this.phone) { this._takePhone(); } }
    show('feed'); document.body.classList.add('feeding');
    this.ui.setPrompt(null);
    this._nextCard(false);
  }

  _takePhone() {
    this.phone.removeFromParent();
    this.player.carry(this.phone);
    this.phoneAt = 'hand';
    const li = document.querySelector('#objectives li[data-id="phone"]');
    if (li) li.classList.remove('done');
  }

  _nextCard(byHand) {
    clearTimeout(this.feedTimer);
    const c = D.FEED[this.feedIdx++ % D.FEED.length];
    this.feedCount++;
    $('fcard').style.background = `linear-gradient(160deg, ${c.bg[0]}, ${c.bg[1]})`;
    $('femoji').textContent = c.emoji;
    $('ftext').textContent = c.text;
    $('fuser').textContent = c.user;
    $('flikes').textContent = c.likes ? `♥ ${c.likes}` : '';
    $('fcard').classList.remove('swipe'); void $('fcard').offsetWidth; $('fcard').classList.add('swipe');
    $('fbtns').classList.toggle('flip', this.mode === 'night' && Math.random() < 0.5);   // the little button keeps moving
    this.audio.play('swipe', { volume: 0.5 });
    // every video eats time
    if (this.stage === 'night') this.clock += 360 + Math.random() * 360;
    if (c.type === 'compare') this.mood = clamp(this.mood + 0.08, 0, 1);
    if (c.type === 'funny') this.mood = clamp(this.mood - 0.02, 0, 1);
    if (c.thought) setTimeout(() => { if (this.feedOpen) this.ui.thought(c.thought, 2400); }, 900);
    $('fbarfill').style.transition = 'none'; $('fbarfill').style.width = '0%'; void $('fbarfill').offsetWidth;
    $('fbarfill').style.transition = 'width 3.4s linear'; $('fbarfill').style.width = '100%';
    // autoplay: it just keeps going
    this.feedTimer = setTimeout(() => { if (this.feedOpen) this._nextCard(false); }, 3400);
    this._progress();
  }

  _putDown() {
    if (this.mode === 'night' && !this.oneMoreUsed && Math.random() < 0.5) {
      this.oneMoreUsed = true;
      this.ui.thought(rand(D.ONE_MORE), 1800);
      this._nextCard(false);
      return;
    }
    clearTimeout(this.feedTimer);
    this.feedOpen = false;
    hide('feed'); document.body.classList.remove('feeding');
    this.input.consumeInteract();
    this.busy = false;
    if (!this.inBed && this.player.mode === 'frozen') this.player.mode = 'walk';
    this.nextUrge = this.t + (this.mode === 'night' ? 9 + Math.random() * 4 : 999);
    this.audio.play('ui_click', { volume: 0.5 });
    this._progress();
  }

  _tipFeed() {
    this.ui.tip(this.input.touch ? "Sam's scrolling. Tap 'put phone down' to stop." : "Sam's scrolling. Click 'put phone down' (or press Q) to stop.", 6000);
    this.hint.lastTip = this.t;
  }

  // ================================================================ the pull of the phone
  _reachable() { return this.phoneAt === 'hand' || this.phoneAt === 'bedside'; }

  _updateUrges(dt) {
    if (this.feedOpen || this.ended || this.mode !== 'night') return;
    if (this.busy && !this.inBed) return;
    if (this.t < this.nextUrge) return;
    this.nextUrge = this.t + 9 + Math.random() * 4;
    // first night: the phone always wins
    this.audio.play('buzz', { volume: this.phoneAt === 'hand' ? 0.5 : 0.8 });
    this.ui.burst('BZZT!', this._phonePos().add(V(0, 0.3, 0)), { small: true, color: '#7fd3ff' });
    this.ui.thought(rand(D.URGES), 2000);
    setTimeout(() => {
      if (this.feedOpen || this.ended || this.phase !== 'play') return;
      if (!this._reachable()) {
        // it's across the room... Sam gets up anyway
        if (this.inBed) this._leaveBed();
        this._blink();
        this.player.root.position.copy(DESK_SPOT.pos); this.player.facing = this.player.targetFacing = DESK_SPOT.facing;
        this.ui.thought('Ugh. Fine. Just a quick look.', 1800);
      }
      if (this.inBed) this.sleepP *= 0.3;
      this._openFeed();
    }, 2200);
  }

  _phonePos() { const v = new THREE.Vector3(); this.phone.getWorldPosition(v); return v; }

  // ================================================================ bed + falling asleep
  _enterBed() {
    const p = this.player;
    this._blink();
    p.pose = { ...BED_POSE };
    p.mode = 'frozen';
    p.camOverride = { pos: BED_CAM.pos, look: BED_CAM.look, speed: 3 };
    this.inBed = true; this.sleepP = 0; this.nextRacing = this.t + 2;
    this.urgeOn = null; this.nextBedUrge = this.t + (this.mode === 'fix' ? 5 : 99);
    if (this.mode === 'night') this.nextUrge = Math.min(this.nextUrge, this.t + 4 + Math.random() * 2);
    this.ui.tip(this.mode === 'fix' ? 'Lie still to fall asleep. If an urge pops up, just ignore it. (WASD gets out of bed.)' : 'Lie still to fall asleep. (WASD gets out of bed.)', 5000);
    this.hint.lastTip = this.t;
  }

  _leaveBed() {
    const p = this.player;
    this.inBed = false; this.urgeOn = null;
    p.pose = null; p.camOverride = null;
    p.root.position.set(-2.6, 0, -0.85); p.facing = 0;
    if (p.mode === 'frozen' && !this.feedOpen) p.mode = 'walk';
  }

  _updateBed(dt) {
    if (!this.inBed || this.ended) return;
    const mv = this.input.move;
    if (!this.feedOpen && (Math.abs(mv.x) > 0.5 || Math.abs(mv.y) > 0.5)) { this._leaveBed(); return; }
    if (this.feedOpen) return;
    // racing thoughts
    if (this.t >= this.nextRacing) {
      const list = this.mode === 'night' ? D.RACING_NIGHT : (this.listWritten ? D.RACING_FIX : D.RACING_FIX_NOLIST);
      this.ui.thought(rand(list), 2600);
      this.nextRacing = this.t + (this.mode === 'night' ? 3.2 : this.listWritten ? 6 : 4);
      if (this.mode === 'fix' && !this.listWritten) this.sleepP = Math.max(0, this.sleepP - 0.04);
    }
    let rate;
    if (this.mode === 'night') rate = (this.lampOn ? 0.5 : 1) / 24;
    else rate = (1 / 13) * (this.lampOn ? 0.45 : 1) * (this.wound ? 1.35 : 1) * (this.phoneAt === 'desk' ? 1 : 0.6);
    this.sleepP = clamp(this.sleepP + rate * dt, 0, 1);
    if (Math.random() < dt * 0.5) this.ui.burst('z', V(-2.6, 1.1, -2.9), { small: true, color: '#c9d6ff', ms: 1200 });
    // fix-it run: urges you have to IGNORE
    if (this.mode === 'fix') {
      if (!this.urgeOn && this.t >= this.nextBedUrge) {
        this.urgeOn = { until: this.t + 3.2 };
        const near = this._reachable();
        this.ui.thought(near ? "It's RIGHT there. One quick look?" : rand(D.URGES), 2600);
        if (!this.bedtimeMode) { this.audio.play('buzz', { volume: near ? 0.6 : 0.3 }); }
      }
      if (this.urgeOn) {
        this.ui.setPrompt('Check your phone?', this.input.touch, 'Check');
        if (this.input.consumeInteract()) {
          this.urgeOn = null;
          if (this._reachable()) { this.sleepP *= 0.5; this._openFeed(); }
          else { this.sleepP = Math.max(0, this.sleepP - 0.15); this.ui.thought("...it's across the room. Not worth it. Back to sleep.", 2400); }
          this.nextBedUrge = this.t + 6;
        } else if (this.t > this.urgeOn.until) {
          this.urgeOn = null;
          this.sleepP = clamp(this.sleepP + 0.04, 0, 1);
          this.ui.burst('let it go', V(-2.6, 1.3, -2.6), { small: true, color: '#9de0d5', ms: 1400 });
          this.nextBedUrge = this.t + (this.bedtimeMode ? 9 : 6) + Math.random() * 3;
        }
      } else { this.ui.setPrompt(null); this.input.consumeInteract(); }
      if (this.sleepP >= 1) this._fixSleep();
    } else {
      this.ui.setPrompt(null); this.input.consumeInteract();
    }
  }

  // ================================================================ interacting
  _hotspots() {
    const f = this.mode === 'fix', list = [];
    const add = (id, label, short, extra) => list.push({ id, ...SPOTS[id], label, short, ...extra });
    if (this.stage === 'morning') {
      if (!this.keysFound) add(this.mode === 'night' ? 'keysLaundry' : 'keysDesk', 'Look for your keys here', 'Look');
      add('door', this.mumPending ? 'Talk to Mum' : this.keysFound ? 'Head out to your 9am' : 'Go downstairs', 'Door');
      return list;
    }
    if (this.inBed) return list;
    const holding = this.phoneAt === 'hand';
    if (holding) add('desk', f ? 'Plug your phone in here, across the room' : 'Plug your phone in here', 'Charge');
    else if (this.phoneAt === 'desk') add('desk', 'Pick up your phone', 'Phone');
    if (holding) add('bedside', 'Plug your phone in by the bed', 'Charge');
    else if (this.phoneAt === 'bedside') add('bedside', 'Pick up your phone', 'Phone');
    add('lamp', this.lampOn ? 'Turn the lamp off' : 'Turn the lamp on', 'Lamp');
    add('bed', 'Get into bed', 'Bed');
    add('books', 'Read a book', 'Read');
    add('podcast', 'Listen to a sleep podcast', 'Listen');
    add('notebook', "Write tomorrow's to-do list", 'Write');
    add('window', 'Look out of the window', 'Window');
    add('duck', 'Say goodnight to the duck', 'Duck');
    add('plant', 'Look at the plant', 'Plant');
    add('door', 'Go downstairs', 'Door');
    return list;
  }

  _updateInteract() {
    if (this.inBed) return;                                  // bed handles its own prompt
    const p = this.player.position;
    let best = null, bd = Infinity;
    if (!this.busy) {
      for (const h of this._hotspots()) {
        const d = Math.hypot(p.x - h.x, p.z - h.z);
        if (d < h.r && d < bd) { best = h; bd = d; }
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
        case 'desk': await (this.phoneAt === 'hand' ? this._charge('desk') : this._pickUp()); break;
        case 'bedside': await (this.phoneAt === 'hand' ? this._charge('bedside') : this._pickUp()); break;
        case 'lamp': await this._lamp(); break;
        case 'bed': this.busy = false; this._enterBed(); return;
        case 'books': await this._read(); break;
        case 'podcast': await this._podcast(); break;
        case 'notebook': await this._writeList(); break;
        case 'door': await this._door(); break;
        case 'keysLaundry': case 'keysDesk': await this._findKeys(); break;
        case 'window': case 'duck': case 'plant': await this._egg(h.id); break;
      }
    } finally {
      this.input.consumeInteract();
      if (!this.ended && !this.feedOpen) {
        this.busy = false;
        if (!this.inBed) { p.camOverride = null; if (p.mode === 'frozen') p.mode = 'walk'; }
      }
    }
  }

  async _charge(where) {
    const p = this.player;
    const spot = PHONE_SPOT[where];
    p.faceTowards(spot.x, spot.z);
    const ph = p.drop();
    if (ph) {
      this.phoneHome.parent.add(ph);
      ph.position.copy(spot); ph.rotation.set(0, 0.3, 0); ph.scale.copy(this.phoneHome.scale);
    }
    this.phoneAt = where;
    this.audio.play('pop', { volume: 0.6 });
    if (this.mode === 'night') { this._done('phone'); this.ui.thought(where === 'bedside' ? "Charging. Right next to my pillow. Handy." : 'Charging.', 2200); }
    else if (where === 'desk') {
      this._done('phone');
      const c = await this.ui.choose('Your phone is charging across the room.', ['Turn on Bedtime mode too (no notifications)', 'Just leave it']);
      if (c === 0) { this.bedtimeMode = true; this._done('bedtime'); this.audio.play('bedtime', { volume: 0.7 }); this.ui.thought(D.BEDTIME_MODE, 2400); }
    } else {
      this.ui.thought('Hmm. Right next to my head... that\'s how last night went.', 2600);
      this.ui.tip('Try charging it across the room instead: the desk.');
    }
    await wait(500);
  }

  async _pickUp() {
    this.busy = false;
    this._openFeed();
  }

  async _lamp() {
    this.player.faceTowards(-3.95, -3.22);
    this.lampOn = !this.lampOn;
    this.audio.play('click_switch', { volume: 0.8 });
    const L = this.room.lights;
    L.lampLight.intensity = this.lampOn ? this.lightBase.lamp * 1.2 : 0;
    L.hemi.intensity = this.lightBase.hemi * (this.lampOn ? 0.5 : 0.32);
    if (this.lampShade) this.lampShade.material.emissiveIntensity = this.lampOn ? this.shadeOn : 0;
    if (!this.lampOn) this._done('lamp');
    else { const li = document.querySelector('#objectives li[data-id="lamp"]'); if (li) li.classList.remove('done'); }
    await wait(300);
  }

  async _read() {
    const p = this.player;
    p.faceTowards(-4.33, 2.6);
    if (this.phoneAt === 'hand') {
      if (this.mode === 'night') { this.ui.thought(D.BOOK.night, 2400); await wait(1200); this.busy = false; this._openFeed(); return; }
      this.ui.thought("Can't read with my phone in my hand. I'll put it on charge first, across the room.", 3000);
      await wait(900); return;
    }
    p.carry(this.book); this.book.visible = true;
    this.audio.play('pageflip', { volume: 0.7 });
    await wait(900);
    this.audio.play('pageflip', { volume: 0.6 });
    if (this.mode === 'night') {
      this.ui.thought(D.BOOK.night, 2400);
      await wait(1400);
      p.drop();
      if (this._reachable()) { this.busy = false; this.nextUrge = this.t; }
      return;
    }
    this.ui.thought(D.BOOK.fix, 2600);
    this.clock += 600;
    await wait(1600);
    p.drop();
    this._wound('book');
  }

  async _podcast() {
    const p = this.player;
    p.faceTowards(-2.1, -1.7);
    this.audio.play('pop');
    this.headphones.removeFromParent();
    p.parts.head.add(this.headphones);
    this.headphones.position.set(0, 0.24, 0); this.headphones.rotation.set(Math.PI / 2, 0, 0); this.headphones.scale.setScalar(2.6);
    if (this.mode === 'night') {
      this.ui.thought(D.PODCAST.night, 2600);
      await wait(1200);
      if (this._reachable()) { this.busy = false; this.nextUrge = this.t; }
      return;
    }
    this.ui.thought(D.PODCAST.fix, 2600);
    this.audio.musicTo(0.6, 0.85);
    await wait(1000);
    this._wound('podcast');
  }

  async _writeList() {
    const p = this.player;
    p.root.position.copy(DESK_SPOT.pos); p.facing = p.targetFacing = DESK_SPOT.facing;
    p.mode = 'type';
    show('todo');
    $('todotext').innerHTML = '';
    const lines = this.mode === 'night' ? [...D.TODO.slice(0, 2), '3. Fix my whole life??', '4. why am I like this'] : D.TODO;
    for (const line of lines) {
      const el = document.createElement('div'); $('todotext').appendChild(el);
      this.audio.play('scribble', { volume: 0.5 });
      for (const w of line.split(' ')) { el.textContent += (el.textContent ? ' ' : '') + w; await wait(110); }
      await wait(200);
    }
    if (this.mode === 'night') {
      this.ui.thought('Thinking about tomorrow is making it WORSE.', 2400);
      this.mood = clamp(this.mood + 0.06, 0, 1);
      await wait(1600);
      hide('todo');
      if (this._reachable()) { this.busy = false; this.nextUrge = this.t; }
      return;
    }
    this.ui.thought("It's all written down. My brain doesn't have to hold it any more.", 2800);
    this.listWritten = true;
    await wait(1800);
    hide('todo');
    this._wound('list');
  }

  _wound(how) {
    this.woundHow.add(how);
    if (!this.wound) { this.wound = true; this._done('wind'); this.audio.play('sparkle', { volume: 0.5 }); }
    this.mood = clamp(this.mood - 0.1, 0, 1);
  }

  async _door() {
    const p = this.player;
    p.faceTowards(2.4, 3.5);
    if (this.stage === 'morning') {
      if (this.mumPending) { await this._talkMum(); return; }
      if (this.keysFound && this.mode === 'fix') { this._fixComplete(); return; }
      this.ui.thought(this.keysFound ? 'Hang on...' : "I can't go without my keys.", 2000);
      await wait(600);
      return;
    }
    this.ui.thought(this.mode === 'night' ? "Everyone's asleep. Except me." : "Everyone's asleep. I should be too.", 2200);
    await wait(500);
  }

  async _egg(id) {
    const p = this.player;
    if (id === 'window') { p.faceTowards(0.6, -3.5); this.room.fox.visible = true; this.ui.thought(D.EGGS3.window[this.foxI++ % 2], 2600); }
    if (id === 'duck') { p.faceTowards(4.3, -1.98); this.ui.burst('quack', V(4.3, 1.05, -1.98), { small: true, color: '#ffd23f' }); this.ui.thought(D.EGGS3.duck[this.duckI++ % 2], 2400); }
    if (id === 'plant') { p.faceTowards(4.05, -3.08); this.ui.thought(D.EGGS3.plant[this.plantI++ % 2], 2400); }
    await wait(600);
  }

  // ================================================================ end of the first night
  async _nightDoze() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    clearTimeout(this.feedTimer); this.feedOpen = false; hide('feed'); document.body.classList.remove('feeding');
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('tip'); this.marker.visible = false;
    const p = this.player;
    if (!this.inBed) { this._blink(); await wait(250); }
    p.drop();
    p.pose = { ...BED_POSE }; p.mode = 'frozen';
    p.camOverride = { pos: BED_CAM.pos, look: BED_CAM.look, speed: 2 };
    this.ui.thought('Can\'t... keep... eyes... open...', 2000);
    for (let i = 0; i <= 20; i++) { this._lids(i * 2.5); await wait(60); }
    this.audio.play('zzz', { volume: 0.7 });
    this.ui.burst('ZZZ...', V(-2.6, 1.3, -2.6), { color: '#c9d6ff', ms: 1600 });
    // the clock flies to 8:00
    const from = this.clock, steps = 30;
    for (let i = 1; i <= steps; i++) { this.clock = from + (MORNING_CLOCK - from) * (i / steps); this._updateHud(); await wait(70); }
    this.birdLoop?.stop(); this.birdLoop = null;
    this._setSky('day');
    this.alarmLoop = this.audio.loop('alarm', 0.8);
    this._lids(8);
    this.ui.burst('BEEP BEEP BEEP!', V(-1.25, 1.2, -3.16), { color: '#ef6f5e', ms: 1500 });
    await wait(900);
    this.ui.thought(D.MORNING.alarm, 2400);
    const c = await this.ui.choose('Your alarm is going off. It\'s 8:00.', ['Snooze', 'Get up'], false);
    if (c === 0) {
      this.alarmLoop.set(0);
      this._lids(50);
      await wait(1200);
      this.clock = MORNING_CLOCK + 9 * 60; this._updateHud();
      this.alarmLoop.set(0.9);
      this._lids(10);
      this.ui.burst('BEEP BEEP BEEP!', V(-1.25, 1.2, -3.16), { color: '#ef6f5e', ms: 1500 });
      await this.ui.choose('8:09. You HAVE to get up now.', ['Get up'], false);
    }
    this.alarmLoop?.stop(); this.alarmLoop = null;
    this._startMorning();
  }

  // ================================================================ the morning
  _startMorning() {
    const p = this.player, L = this.room.lights, b = this.lightBase, good = this.mode === 'fix';
    this.stage = 'morning'; this.tm = 0; this.ended = false; this.busy = false; this.phase = 'play';
    if (this.clock < MORNING_CLOCK) this.clock = MORNING_CLOCK;
    this._setSky('day');
    L.ceilingGlow.intensity = b.ceil; L.hemi.intensity = b.hemi * 1.25; L.sun.intensity = b.sun * 1.3; L.hemi.color.setHex(0xfff4e0);
    L.lampLight.intensity = 0; if (this.lampShade) this.lampShade.material.emissiveIntensity = 0;
    this.birdLoop = this.audio.loop('birds', 0.35);
    p.pose = null;
    p.reset(V(0.4, 0, 0.4), 0.75, 0.75 + Math.PI);
    p.mode = 'walk'; p.targetFacing = undefined;
    this.inBed = false;
    // the phone is back on the bedside table, charged (or not)
    p.drop(); this.phoneHome.parent.add(this.phone); this.phone.position.copy(good ? PHONE_SPOT.desk : PHONE_SPOT.bedside); this.phone.rotation.set(0, 0.3, 0);
    this.phoneAt = good ? 'desk' : 'bedside';
    if (this.headphones.parent !== this.hpHome.parent) { this.hpHome.parent.add(this.headphones); this.headphones.position.copy(this.hpHome.pos); this.headphones.rotation.copy(this.hpHome.rot); this.headphones.scale.copy(this.hpHome.scale); }
    // keys
    this.keys.visible = true;
    if (good) this.keys.position.set(4.15, 0.78, -0.95); else this.keys.position.set(3.95, 0.56, 3.0);
    this._setObjectives([['keys', 'Find your keys'], ['go', 'Head out to your 9am (door)']]);
    $('meterlabel').textContent = 'Tiredness';
    if (good) {
      this.tired = 0.12; this.mood = 0;
      p.speedMul = 1; p.happy = 0.7; setTimeout(() => { p.happy = 0; }, 3000);
      this.audio.musicTo(1, 1.02);
      this.ui.thought(D.MORNING.goodWake, 2600);
      this.morningScript = [[4, 'mum'], [5.5, 'tipkeys']];
    } else {
      this.tired = 0.95; this.mood = Math.max(this.mood, 0.5);
      p.speedMul = 0.45; p.shake = 0.12;
      this.audio.musicTo(0.35, 0.88);
      this.morningScript = [[1, 'thought', D.MORNING.slow], [5, 'mum'], [11, 'screentime'], [16, 'thought', D.MORNING.annoyed], [23, 'thought', D.MORNING.presentation], [30, 'thought', D.MORNING.sad], [38, 'slump']];
    }
    this.morningIdx = 0;
    this.hint = { key: null, since: 0, lastTip: -99 };
  }

  _updateMorning(dt) {
    while (this.morningIdx < this.morningScript.length && this.tm >= this.morningScript[this.morningIdx][0]) {
      const [, type, a] = this.morningScript[this.morningIdx++];
      if (type === 'thought') this.ui.thought(a, 3000);
      if (type === 'mum') this._mumMorning();
      if (type === 'tipkeys') this.ui.tip('Your keys are on the desk. Grab them, then head out of the door.', 5000);
      if (type === 'screentime') {
        const mins = Math.round(this.feedCount * 9 + 95);
        $('phonetitle').textContent = 'Screen Time';
        this.ui.phoneShow([['Weekly report', `Last night: ${Math.floor(mins / 60)}h ${mins % 60}m on your phone`], ['Screen Time', 'Most used: For You feed']], this._clockText());
        this.audio.play('ping', { volume: 0.5 });
        setTimeout(() => this.ui.thought(`${Math.floor(mins / 60)} HOURS?!`, 2200), 1200);
        setTimeout(() => this.ui.phoneHide(), 4500);
      }
      if (type === 'slump' && this.mode === 'night') this._slump();
    }
  }

  _mumMorning() {
    this.mumPending = true;
    this.audio.play('knock', { volume: 0.8 });
    setTimeout(() => this.audio.play('mumble_2', { volume: 0.8 }), 350);
    this.ui.burst('KNOCK KNOCK', V(2.4, 2.2, 3.35), { color: '#f2b134', ms: 1100 });
    setTimeout(() => this.ui.speech(D.MUM_MORNING, V(2.4, 1.95, 3.35), { ms: 3200 }), 300);
  }

  async _talkMum() {
    const opts = this.mode === 'fix' ? [D.MUM_NICE, D.MUM_GRUMPY[1]] : D.MUM_GRUMPY;
    const c = await this.ui.choose('Talk to Mum through the door', opts.map(o => o.say));
    if (c < 0) return;
    const o = opts[c];
    this.ui.speech(o.say.replace(/"/g, ''), V(this.player.position.x, 2.2, this.player.position.z), { who: 'SAM', ms: 2000 });
    await wait(1200);
    this.mumPending = false;
    this.audio.play('mumble_3', { volume: 0.7 });
    this.ui.speech(o.reply, V(2.4, 1.95, 3.35), { ms: 2800 });
    if (o !== D.MUM_NICE) this.mood = clamp(this.mood + 0.05, 0, 1);
    await wait(1400);
  }

  async _findKeys() {
    this.player.faceTowards(this.keys.position.x, this.keys.position.z);
    this.audio.play('keys', { volume: 0.8 });
    this.keysFound = true; this.keys.visible = false;
    this._done('keys');
    if (this.mode === 'night') {
      this.ui.thought('In the LAUNDRY BASKET? Why are they in the laundry basket?', 2600);
      await wait(1500);
      this._slump();
    } else {
      this.ui.thought(D.MORNING.goodKeys, 2800);
      await wait(800);
    }
  }

  async _slump() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    const p = this.player;
    this.ui.closeChoices(); this.ui.setPrompt(null); hide('tip'); this.marker.visible = false;
    this.ui.thought(D.MORNING.slump, 2400);
    await wait(1600);
    this._blink();
    await wait(250);
    p.pose = { ...SLUMP_POSE }; p.mode = 'frozen'; p.shake = 0;
    p.camOverride = { pos: V(1.9, 2.0, -0.2), look: V(3.6, 0.9, -1.5), speed: 2 };
    for (let i = 0; i < 4; i++) { this.ui.burst('ZZZ', V(3.6, 1.3 + i * 0.12, -1.5), { small: true, color: '#c9d6ff', ms: 1400 }); this.audio.play('zzz', { volume: 0.5 }); await wait(800); }
    this.ui.speech('SAM?! IT\'S 8:40! YOU\'LL MISS YOUR BUS!', V(2.4, 1.95, 3.35), { angry: true, ms: 2600 });
    this.audio.play('bang', { volume: 0.8 });
    await wait(2400);
    show('blackout');
    requestAnimationFrame(() => $('blackout').classList.add('on'));
    await wait(2600);
    $('blackmsg').classList.add('on');
    await wait(3400);
    hide('hud');
    this.birdLoop?.stop(); this.birdLoop = null;
    this.renderer.domElement.style.filter = ''; this._lids(0);
    this.phase = 'menu';
    this.flow.questions(this);
    $('blackout').classList.remove('on'); $('blackmsg').classList.remove('on');
    await wait(800);
    hide('blackout');
  }

  // ================================================================ fix-it run endings
  async _fixSleep() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    this.ui.setPrompt(null); hide('tip'); this.marker.visible = false;
    this._done('sleep');
    this.ui.thought('Zzz...', 1800);
    for (let i = 0; i <= 20; i++) { this._lids(i * 2.5); await wait(60); }
    this.audio.play('zzz', { volume: 0.7 });
    this.audio.musicTo(0.3, 0.8);
    const from = this.clock, steps = 30;
    for (let i = 1; i <= steps; i++) { this.clock = from + (MORNING_CLOCK - from) * (i / steps); this._updateHud(); if (i === 18) this._setSky('dawn'); await wait(80); }
    this.audio.play('bedtime', { volume: 0.6 });
    this.ui.burst('Good morning!', V(-2.6, 1.3, -2.6), { color: '#f2b134', ms: 1500 });
    for (let i = 20; i >= 0; i--) { this._lids(i * 2.5); await wait(40); }
    this._startMorning();
  }

  _fixComplete() {
    if (this.ended) return;
    this.ended = true; this.phase = 'menu'; this.busy = true;
    this._done('go');
    this.audio.play('chime', { volume: 0.8 });
    this.birdLoop?.stop(); this.birdLoop = null;
    hide('hud');
    const did = ['Charged the phone across the room, so it couldn\'t pull Sam back'];
    if (this.bedtimeMode) did.push('Turned on Bedtime mode, so notifications waited till morning');
    if (this.woundHow.has('book')) did.push('Read a book instead of scrolling');
    if (this.woundHow.has('podcast')) did.push('Listened to a calm podcast instead of scrolling');
    if (this.listWritten) did.push("Wrote tomorrow's worries down, so they stopped racing round Sam's head");
    if (!this.lampOn) did.push('Turned the lamp off');
    did.push('Ignored the "just check it" urges until Sam fell asleep');
    did.push('Woke up rested, in a good mood, with time for toast');
    this.flow.complete(this, did);
  }

  async _fixTimeout() {
    if (this.ended) return;
    this.ended = true; this.phase = 'ending'; this.busy = true;
    clearTimeout(this.feedTimer); this.feedOpen = false; hide('feed'); document.body.classList.remove('feeding');
    this.ui.closeChoices(); this.ui.setPrompt(null);
    this.ui.thought('Still awake... and it keeps getting later.', 2400);
    this.audio.play('fail', { volume: 0.5 });
    await wait(2400);
    this.phase = 'menu'; hide('hud');
    this.flow.retry(this);
  }

  // ================================================================ visuals: tiredness, eyelids, glow
  _visuals(dt) {
    const active = this.phase === 'play' || this.phase === 'ending';
    const tired = this.tired || 0;
    $('stressfill').style.width = Math.round(8 + tired * 92) + '%';
    $('stressbox').classList.toggle('high', tired > 0.8);
    $('vignette').style.opacity = active ? clamp((tired - 0.4) * 1.2 + this.mood * 0.3, 0, 0.85).toFixed(2) : 0;
    // the phone's blue glow on Sam's face while scrolling
    const p = this.player.position;
    this.glow.position.set(p.x, this.inBed ? 0.95 : 1.55, p.z + (this.inBed ? -0.3 : 0));
    this.glow.intensity = this.feedOpen ? 2.4 + Math.sin(performance.now() / 180) * 0.4 : 0;
    if (!active) return;
    // heavy eyelids, micro-sleeps
    if (this.phase === 'play') {
      this.blinkT += dt;
      const tiredNow = this.stage === 'morning' ? (this.mode === 'night' ? 0.7 : 0) : tired;
      let lid = tiredNow > 0.45 ? (tiredNow - 0.45) * 30 : 0;
      const cycle = this.blinkT % (6 - tiredNow * 3);
      if (tiredNow > 0.5 && cycle < 1.2) lid += Math.sin(cycle / 1.2 * Math.PI) * 35 * tiredNow;   // slow droop, then snap open
      this._lids(lid);
      if (this.stage === 'morning' && this.mode === 'night') this.renderer.domElement.style.filter = 'blur(1.2px) saturate(0.7)';
      else if (this.stage === 'night' && tired > 0.6) this.renderer.domElement.style.filter = `saturate(${(1 - (tired - 0.6)).toFixed(2)})`;
      else this.renderer.domElement.style.filter = '';
    }
    if (this.stage === 'night') {
      const lvl = this.feedOpen ? 0.25 : clamp(1 - tired * 0.8, 0.15, 1);
      if (Math.abs(lvl - (this._mus || -1)) > 0.04) { this._mus = lvl; this.audio.musicTo(lvl, 1 - tired * 0.08); }
    }
  }

  _lids(pct) {
    const v = clamp(pct, 0, 50);
    $('lidTop').style.height = v + '%'; $('lidBot').style.height = v + '%';
  }

  _setSky(kind) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 384);
    if (kind === 'dawn') { g.addColorStop(0, '#2b2d6b'); g.addColorStop(0.6, '#8a6fb0'); g.addColorStop(1, '#ffb38a'); }
    else { g.addColorStop(0, '#6cb8f0'); g.addColorStop(0.7, '#bfe3ff'); g.addColorStop(1, '#fff3c8'); }
    x.fillStyle = g; x.fillRect(0, 0, 512, 384);
    if (kind === 'day') { x.fillStyle = '#fff6c0'; x.beginPath(); x.arc(400, 80, 36, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.85)'; [[120, 90], [260, 60]].forEach(([cx, cy]) => { x.beginPath(); x.ellipse(cx, cy, 50, 18, 0, 0, 7); x.ellipse(cx + 30, cy - 10, 30, 16, 0, 0, 7); x.fill(); }); }
    let px = 0, seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (px < 512) {
      const w = 60 + r() * 50, h = 80 + r() * 60;
      x.fillStyle = kind === 'dawn' ? '#2a2445' : '#8d7b8f'; x.fillRect(px, 384 - h, w, h);
      x.beginPath(); x.moveTo(px - 4, 384 - h); x.lineTo(px + w / 2, 384 - h - 40); x.lineTo(px + w + 4, 384 - h); x.fill();
      px += w + 6;
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.room.sky.material.map = tex; this.room.sky.material.needsUpdate = true;
  }

  _blink() { const f = $('flash'); f.classList.add('dark'); f.classList.remove('hidden', 'go'); void f.offsetWidth; f.classList.add('go'); setTimeout(() => f.classList.remove('dark'), 700); }

  // ================================================================ HUD
  _clockText() {
    const s = Math.floor(this.clock) % 86400;
    return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
  }
  _updateHud() {
    $('clocktime').textContent = this._clockText();
    $('clocktime').classList.toggle('urgent', this.stage === 'night' && this.clock > 3 * 3600);
    const s = this.clock % 86400, c = this.room.clock;
    c.second.rotation.z = -(s % 60) / 60 * Math.PI * 2;
    c.minute.rotation.z = -((s / 60) % 60) / 60 * Math.PI * 2;
    c.hour.rotation.z = -((s / 3600) % 12) / 12 * Math.PI * 2;
    if (this.stage === 'night') {
      if (this.inBed) {
        $('essayfill').style.width = Math.round(this.sleepP * 100) + '%';
        $('essaytext').textContent = `Falling asleep: ${Math.round(this.sleepP * 100)}%`;
      } else {
        const left = Math.max(0, MORNING_CLOCK - s);
        $('essayfill').style.width = Math.round(left / (MORNING_CLOCK - START_CLOCK) * 100) + '%';
        $('essaytext').textContent = `If you sleep now: ${Math.floor(left / 3600)}h ${String(Math.floor(left / 60) % 60).padStart(2, '0')}m`;
      }
    } else {
      $('essayfill').style.width = this.keysFound ? '100%' : '50%';
      $('essaytext').textContent = this.keysFound ? 'Ready to go!' : 'Find your keys';
    }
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
    if (li && !li.classList.contains('done')) { li.classList.add('done'); this.audio.play('pop', { volume: 0.6 }); }
    this._progress();
  }

  // ================================================================ hints
  _progress() { this.hint.since = this.t; }

  _updateHints() {
    const f = this.mode === 'fix';
    let key = null;
    if (this.busy || this.feedOpen || this.inBed) key = null;
    else if (this.stage === 'morning') key = this.mumPending ? 'door' : !this.keysFound ? (f ? 'keysDesk' : 'keysLaundry') : f ? 'door' : null;
    else if (this.phoneAt === 'hand') key = f ? 'desk' : 'bedside';
    else if (f && this.phoneAt === 'bedside') key = 'bedside';
    else if (f && !this.wound) key = 'books';
    else if (this.lampOn) key = 'lamp';
    else key = 'bed';
    if (key !== this.hint.key) this.hint = { key, since: this.t, lastTip: -99 };
    const delay = this.stage === 'morning' ? (f ? 4 : 9) : 6;
    const stuck = key && this.t - this.hint.since > delay && !(this.stage === 'morning' && this.tm - 0 < delay);
    const near = this.nearby && this.nearby.id === key;
    this.marker.visible = !!(stuck && !near && MARKS[key]);
    if (this.marker.visible) this.markerBase = MARKS[key];
    if (stuck && this.t - this.hint.lastTip > 12) {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      const tips = {
        desk: `Charge your phone across the room, on the desk. Walk over and ${tap}.`,
        bedside: f ? `Pick your phone up from by the bed (${tap}), then charge it on the desk across the room instead.` : `Plug your phone in on the little table by the bed: walk over and ${tap}.`,
        books: `Wind down before bed: read a book (bookshelf), listen to a podcast (headphones on the bed), or write tomorrow's list (desk).`,
        lamp: `Turn the lamp off: it's on the table to the left of the bed. Walk over and ${tap}.`,
        bed: `Get into bed: walk up to the end of the bed and ${tap}.`,
        door: this.mumPending ? `Mum's at the door. Walk over and ${tap} to answer.` : `Head out: go to the door and ${tap}.`,
        keysLaundry: 'Your keys must be somewhere... check the laundry basket by the door.',
        keysDesk: `Your keys are on the desk. Walk over and ${tap}.`,
      };
      this.ui.tip(tips[key]);
      this.hint.lastTip = this.t;
    }
  }

  // ================================================================ props
  _buildKeys() {
    const g = new THREE.Group();
    const gold = new THREE.MeshToonMaterial({ color: 0xf2c14e, gradientMap: this.ramp });
    const silver = new THREE.MeshToonMaterial({ color: 0xc0c8d0, gradientMap: this.ramp });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16), silver); ring.rotation.x = Math.PI / 2; g.add(ring);
    for (const [m, a] of [[gold, 0.4], [silver, -0.6]]) {
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.006, 0.022), m);
      k.position.set(Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06); k.rotation.y = -a; g.add(k);
    }
    const fob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshToonMaterial({ color: 0xef6f5e, gradientMap: this.ramp }));
    fob.position.set(-0.035, 0.005, 0.02); g.add(fob);
    g.visible = false;
    this.room.room.add(g);
    this.keys = g;
  }

  _buildBook() {
    const g = new THREE.Group();
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.025), new THREE.MeshToonMaterial({ color: 0x2a9d8f, gradientMap: this.ramp }));
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.028), new THREE.MeshToonMaterial({ color: 0xfff4dc, gradientMap: this.ramp }));
    pages.position.x = 0.01; g.add(cover, pages);
    g.visible = false;
    this.book = g;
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
