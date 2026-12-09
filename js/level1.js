// SCENARIO 1: "11:55 PM" (the answer is STRESS)
//
// 1. NIGHT   Sam has until midnight to finish an essay. Phone, Mum and the Wi-Fi get in
//            the way, faster and faster, until a full meltdown and Sam collapses.
// 2. GUESS   Three questions, one at a time, then the game locks until the teacher
//            types the password (js/config.js).
// 3. REVEAL  The answer, what caused it and what helps, next to their own answers.
// 4. FIX     Same night again. This time the player deals with the phone and Mum
//            properly, and Sam gets the essay in.
//
// All the words people say live in js/dialogue.js.
import * as THREE from '../lib/three.module.js';
import { CONFIG } from './config.js';
import {
  MUM_LINES, MUM_NAGS, SAM_ANSWERS, MUM_REPLIES, SAM_CALM, PHONE, NIGHT_PHONE_ORDER,
  PHONE_BOUNDARY, CALLERS, PANIC_THOUGHTS, ESSAY, FAKE_SENTENCES, REJECTS, TEMPTATIONS, NOT_NOW, YOUTUBE,
} from './dialogue.js';

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rand = a => a[Math.floor(Math.random() * a.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const TEXT = ESSAY.conclusion;
const TOTAL_WORDS = TEXT.split(/\s+/).length;
const CAP = Math.floor(TEXT.length * 0.86);        // fix-it run: can't get past this until phone + Mum are sorted
const NIGHT_CAP = Math.floor(TEXT.length * 0.6);   // first night: Sam never gets further than this
const DOOR = V(2.4, 1.95, 3.35);
const START = { pos: V(0.6, 0, 0.6), facing: 2.3 };
const DESK_SPOT = { pos: V(3.38, 0, -1.5), facing: Math.PI / 2 };
const TYPE_CAM = { pos: V(1.85, 2.2, 0.3), look: V(3.8, 1.0, -1.6) };
const MELTDOWN_AT = 0.74;                           // fraction of the night when it all kicks off

// where the bouncing "go here" arrow sits for each thing
const MARKERS = {
  door: V(2.4, 2.45, 3.2), phone: V(-1.25, 1.05, -3.16), computer: V(4.2, 1.75, -1.5),
  drawers: V(-0.8, 1.55, 3.2), headphones: V(-2.1, 1.25, -1.7),
};

// things in the room that tempt Sam away from the essay (words in dialogue.js)
const TEMPT_SPOTS = {
  pizza: { x: -1.3, z: -0.6, r: 0.7, look: [-1.3, -0.6], mark: V(-1.3, 0.7, -0.6) },
  bed: { x: -2.6, z: -0.85, r: 0.75, look: [-2.6, -2.3], mark: V(-2.6, 1.35, -1.6) },
  beanbag: { x: -1.5, z: 1.55, r: 0.8, look: [-2.3, 1.5], mark: V(-2.3, 1.25, 1.5) },
  window: { x: 0.6, z: -2.85, r: 0.75, look: [0.6, -3.5], mark: V(0.6, 2.45, -3.3) },
  wardrobe: { x: -3.3, z: 0.9, r: 0.8, look: [-4.2, 0.9], mark: V(-4.0, 2.6, 0.9) },
  laundry: { x: 3.4, z: 2.55, r: 0.7, look: [3.95, 3.0], mark: V(3.95, 1.15, 3.0) },
};

// scripted events: [seconds, type, data]
const NIGHT_SCRIPT = [
  [3, 'thought', 'Right. Just the conclusion left. Get to the computer.'],
  [8, 'phone', 'kyle1'], [15, 'mum'], [22, 'phone', 'priya1'], [24, 'phone', 'dan1'],
  [29, 'mum'], [35, 'phone', 'kyle2'], [41, 'mum'], [45, 'wifi'], [50, 'phone', 'spam'],
  [55, 'mum'], [60, 'phone', 'mumtext'], [65, 'mum'], [68, 'phone', 'priya2'],
  [70, 'thought', "Why can't I just DO it?"],
];
const FIX_SCRIPT = [
  [3, 'thought', 'Same night. Sort the phone and Mum out first, then the essay.'],
  [8, 'phone', 'kyle1'], [15, 'mum'], [26, 'phone', 'priya1'], [36, 'mum'], [48, 'phone', 'dan1'],
  [58, 'mum'], [72, 'phone', 'spam'], [85, 'mum'], [100, 'phone', 'mumtext'],
];

export class Level1 {
  constructor({ room, player, input, ui, audio, camera, renderer, flow }) {
    Object.assign(this, { room, player, input, ui, audio, camera, renderer, flow });
    this.n = 1;
    this.phase = 'idle';
    this.phone = room.placed.phone[0];
    this.phoneHome = { parent: this.phone.parent, pos: this.phone.position.clone(), rot: this.phone.rotation.clone(), scale: this.phone.scale.clone() };
    this.phoneScreen = this.phone.getObjectByName('PhoneScreen');
    this.headphones = room.placed.headphones[0];
    this.hpHome = { parent: this.headphones.parent, pos: this.headphones.position.clone(), rot: this.headphones.rotation.clone(), scale: this.headphones.scale.clone() };
    this.dishes = room.placed.dirty_dishes[0];
    this.dishHome = { pos: this.dishes.position.clone(), rot: this.dishes.rotation.clone() };
    this.drawersObj = room.placed.drawers[0];
    this.lightBase = { ceil: room.lights.ceilingGlow.intensity, hemi: room.lights.hemi.intensity };
    this.pools = {};
    this._makeMarker();
    this._resetWorld();
  }

  // cycle through a list of lines without repeating until they've all been used
  _next(name, list) {
    const p = this.pools[name] || (this.pools[name] = { order: [], last: null });
    if (!p.order.length) {
      p.order = list.map((_, i) => i).sort(() => Math.random() - 0.5);
      if (p.order[0] === p.last && p.order.length > 1) p.order.push(p.order.shift());
    }
    p.last = p.order.shift();
    return list[p.last];
  }

  // ------------------------------------------------------------ set-up per run
  _resetWorld() {
    const p = this.player;
    p.drop();
    p.reset(START.pos, START.facing, START.facing + Math.PI);
    p.stress = 0; p.happy = 0; p.targetFacing = undefined;
    const ph = this.phoneHome;
    ph.parent.add(this.phone); this.phone.position.copy(ph.pos); this.phone.rotation.copy(ph.rot); this.phone.scale.copy(ph.scale); this.phone.visible = true;
    const hh = this.hpHome;
    hh.parent.add(this.headphones); this.headphones.position.copy(hh.pos); this.headphones.rotation.copy(hh.rot); this.headphones.scale.copy(hh.scale);
    this.dishes.position.copy(this.dishHome.pos); this.dishes.rotation.copy(this.dishHome.rot);
    this.room.doorSlab.rotation.set(0, 0, 0); this.room.doorSlab.position.set(0, 0, 0);
    this.ui.clearFloating(); this.ui.phoneClear(); this.ui.closeChoices();
    ['thought', 'toast', 'tip'].forEach(hide);
    $('clocktime').classList.remove('urgent', 'melt');
    this._stopLoops();
    this.renderer.domElement.style.filter = '';
    this.camera.fov = this.camera.userData.baseFov || this.camera.fov; this.camera.updateProjectionMatrix();
    this.pools = {};

    this.t = 0; this.eventIdx = 0;
    this.typed = ''; this.buf = ''; this.flags = []; this.ops = []; this.opAcc = 0; this.screenOverlay = null;
    this.typingFor = 0; this.nextUrgeAt = 9; this.urge = null; this.nextIdleUrge = 10; this.nextInterrupt = 0;
    this.typing = false; this.busy = false;
    this.phonePending = false; this.phoneQueue = []; this.lastPhoneId = null; this.nextPhoneBuzz = 0;
    this.mumPending = false; this.mumIdx = 0; this.mumTopic = 'dishes'; this.nextMumNag = 0;
    this.wifiUntil = -1; this.doorShake = 0; this.phoneShake = 0;
    this.lastTick = 0; this.nextBeat = 0; this.lastBlockThought = -99;
    this.melt = 0; this.nextPanic = 0; this.nextWord = 0; this.ringing = false; this.nextCall = 0;
    this.fixes = { phone: false, mum: false, headphones: false, dishes: false };
    this.finishedAt = null; this._screenKey = null;
    this.hint = { key: null, since: 0, lastTip: -99 };
    this.marker.visible = false; if (this.marker2) this.marker2.visible = false;
  }

  startNight() {
    this.activate();
    this._resetWorld();
    this.mode = 'night';
    this.duration = CONFIG.nightSeconds;
    this.script = NIGHT_SCRIPT;
    this.stress = 0.2;
    this._setObjectives([['essay', 'Finish the essay conclusion']]);
    show('hud');
    this.audio.musicTo(1, 1);
    this.phase = 'play';
  }

  startFix() {
    this.activate();
    this._resetWorld();
    this.mode = 'fix';
    this.duration = CONFIG.fixSeconds;
    this.script = FIX_SCRIPT;
    this.stress = 0.4;
    this._setObjectives([
      ['phone', 'Deal with your phone'],
      ['mum', 'Talk to Mum calmly'],
      ['essay', 'Finish the essay'],
      ['headphones', 'Put your headphones on (optional)', true],
      ['dishes', 'Sort the dishes (optional)', true],
    ]);
    show('hud');
    this.audio.musicTo(1, 1);
    this.phase = 'play';
  }

  // ------------------------------------------------------------ main loop
  update(dt) {
    const playing = this.phase === 'play';
    if (playing || this.phase === 'ending') this.player.update(dt, this.input);
    this._bobMarker(dt);
    if (!playing) { this._visuals(dt); this._drawScreen(); return; }

    this.t += dt;
    const prog = this.t / this.duration;
    if (this.mode === 'night') this.melt = THREE.MathUtils.clamp((prog - MELTDOWN_AT) / (1 - MELTDOWN_AT), 0, 1);

    while (this.eventIdx < this.script.length && this.t >= this.script[this.eventIdx][0]) {
      this._event(this.script[this.eventIdx]);
      this.eventIdx++;
    }
    // nagging speeds up as the night goes on
    const speedUp = this.mode === 'night' ? 1 - 0.5 * Math.min(1, prog / MELTDOWN_AT) - 0.25 * this.melt : 1;
    if (this.phonePending && this.t >= this.nextPhoneBuzz && !this.busy && !this.ringing) this._buzz(true, speedUp);
    if (this.mumPending && this.t >= this.nextMumNag && !this.busy) this._mumNag(speedUp);
    if (this.melt > 0) this._meltdown(dt);

    this._updateStress(dt);
    this._updateTyping(dt);
    this._updateInteract();
    this._updateHints();
    this._updateUrges();
    this._updateClock();
    this._visuals(dt);
    this._drawScreen();

    if (this.t >= this.duration && this.finishedAt === null) this._outOfTime();
  }

  // ------------------------------------------------------------ events
  _event([, type, data]) {
    if (type === 'thought') this.ui.thought(data);
    if (type === 'phone') this._message(data);
    if (type === 'mum') this._mumNew();
    if (type === 'wifi') {
      this.wifiUntil = this.t + 5;
      this.audio.play('error', { volume: 0.9 });
      this.ui.thought(this.mumTopic === 'wifi' ? 'She actually turned the Wi-Fi off!' : "NOT NOW! The Wi-Fi's gone!");
      this._addStress(0.07);
    }
  }

  // a new message arrives on the phone
  _message(id, from) {
    if (this.fixes.phone) return;                       // phone is on Do Not Disturb
    const m = PHONE[id];
    if (m) {
      this.phoneQueue.push([m.from, m.text]);
      if (m.extra) this.phoneQueue.push(...m.extra);
      this.lastPhoneId = id;
    } else if (from) {
      this.phoneQueue.push(from);                       // a reply to something Sam said
      this.lastPhoneId = null;
    }
    this._buzz(false, 1);
  }

  _buzz(repeat, speedUp = 1) {
    this.phonePending = true;
    this.nextPhoneBuzz = this.t + (repeat ? 4 : 4.5) * speedUp;
    this.audio.play('buzz', { volume: repeat ? 0.9 : 0.8 });
    if (!repeat) this.audio.play('ping', { volume: 0.5 });
    this.phoneShake = 0.9;
    const wp = this._phonePos(); wp.y += 0.35;
    this.ui.burst(repeat ? 'BZZ!' : 'BZZZT!', wp, { small: true, color: '#7fd3ff' });
    this._addStress(repeat ? 0.025 : 0.05);
    if (this.typing && !this.melt) this.ui.thought(repeat ? 'My phone keeps going off...' : 'Who is texting me NOW?');
  }
  _phonePos() { const wp = new THREE.Vector3(); this.phone.getWorldPosition(wp); return wp; }

  _mumNew() {
    if (this.fixes.mum) return;                         // Mum knows about the deadline now
    const line = MUM_LINES[Math.min(this.mumIdx, MUM_LINES.length - 1)];
    this.mumIdx++;
    this.mumTopic = line.topic;
    this._mumShout(line.text, this.mumIdx >= 2, 1);
  }
  _mumNag(speedUp = 1) {
    this._mumShout(this._next('nag', MUM_NAGS), true, speedUp);
  }
  _mumShout(text, angry, speedUp = 1, key) {
    this.mumPending = true;
    this.nextMumNag = this.t + 7 * speedUp;
    this.audio.play(angry ? 'bang' : 'knock', { volume: angry ? 1 : 0.9 });
    setTimeout(() => this.audio.play('mumble_' + (1 + Math.floor(Math.random() * 4)), { volume: 0.9, rate: angry ? 1.1 + this.melt * 0.15 : 1 }), 420);
    this.ui.burst(angry ? 'BANG! BANG!' : 'KNOCK KNOCK!', DOOR.clone().add(V(0, 0.25, 0)), { color: angry ? '#ef6f5e' : '#f2b134', ms: 1100 });
    setTimeout(() => this.ui.speech(text, DOOR, { angry, ms: 3000, key }), 360);
    this.doorShake = angry ? 0.9 : 0.6;
    this._addStress(angry ? 0.08 : 0.06);
    if (this.typing && !this.melt) this.ui.thought('Not now, Mum...');
  }

  // the last stretch of the night: everything at once
  _meltdown(dt) {
    const m = this.melt;
    if (!this.ringing && this.t >= this.nextCall && !this.fixes.phone) {
      this.ringing = true;
      this.caller = this._next('caller', CALLERS);
      this.ringLoop = this.ringLoop || this.audio.loop('ring', 0);
      this.ringLoop.set(0.75);
      this.phonePending = true;
      this.ui.phoneCall(this.caller);
    }
    if (!this.breathLoop) { this.breathLoop = this.audio.loop('breath', 0); this.droneLoop = this.audio.loop('drone', 0); }
    this.breathLoop.set(0.25 + m * 0.6, 1 + m * 0.35);
    this.droneLoop.set(0.2 + m * 0.6);
    if (this.t >= this.nextPanic) {
      this.ui.thought(this._next('panic', PANIC_THOUGHTS), 1600);
      this.nextPanic = this.t + 2.6 - m * 1.4;
    }
    // Mum keeps going, bubbles start piling up
    if (this.t >= this.nextMumNag) {
      this._mumShout(this._next('nag', MUM_NAGS), true, 0.45 - m * 0.2, 'mum' + Math.floor(Math.random() * 3));
    }
    // comic words flying round the edges of the screen
    if (this.t >= this.nextWord) {
      const words = ['BZZZ!', 'TICK TOCK', 'SAM!', 'BANG!', 'RING RING', '00:00', 'HURRY!', '0 MARKS'];
      this.ui.screenWord(rand(words), 8 + Math.random() * 84, 18 + Math.random() * 64);
      this.nextWord = this.t + 1.1 - m * 0.7;
    }
    this.player.speedMul = 1 - 0.6 * m;
    this.player.shake = 0.25 + m * 1.1;
  }

  // ------------------------------------------------------------ stress
  _addStress(v) { this.stress = THREE.MathUtils.clamp(this.stress + v, 0, 1); }

  _updateStress(dt) {
    if (this.mode === 'night') {
      let rate = 0.003;
      if (this.phonePending) rate += 0.012;
      if (this.mumPending) rate += 0.016;
      this._addStress(rate * dt);
      // the night keeps pushing Sam towards breaking point no matter what
      const floor = 0.2 + 0.8 * Math.pow(this.t / this.duration, 1.6);
      if (this.stress < floor) this.stress = floor;
    } else {
      let target = 0.12;
      if (!this.fixes.phone) target += 0.18;
      if (!this.fixes.mum) target += 0.18;
      if (this.phonePending) target += 0.12;
      if (this.mumPending) target += 0.15;
      if (this.fixes.headphones) target -= 0.06;
      if (this.finishedAt !== null) target = 0;
      this.stress += (Math.max(0, target) - this.stress) * Math.min(1, dt * 0.6);
    }
    this.player.stress = this.stress;
  }

  // ------------------------------------------------------------ typing at the computer
  _startTyping() {
    const p = this.player;
    p.root.position.copy(DESK_SPOT.pos);
    p.facing = p.targetFacing = DESK_SPOT.facing;
    p.mode = 'type';
    p.camOverride = { pos: TYPE_CAM.pos, look: TYPE_CAM.look, speed: 5 };
    this.typing = true;
    // show the computer screen big on the HUD so you can read what Sam is typing
    $('docview').appendChild(this.room.screen.canvas);
    show('docview'); document.body.classList.add('typing');
    this._progress();
  }
  _stopTyping() {
    this.typing = false;
    hide('docview'); document.body.classList.remove('typing');
    this.player.camOverride = null;
    if (this.player.mode === 'type') this.player.mode = 'walk';
  }

  _blockedReason() {
    if (this.t < this.wifiUntil) return "The Wi-Fi's down. I can't save anything!";
    if (this.mode === 'night') return null;               // first night: Sam keeps typing through it all (badly)
    if (this.phonePending) return "I can't focus with my phone going off.";
    if (this.mumPending) return "I can't think with Mum banging on the door!";
    if (!(this.fixes.phone && this.fixes.mum) && this._realLen() >= CAP && !this.ops.length)
      return "I can't finish this with everything going on.";
    return null;
  }

  // how much of the real conclusion is on screen, correctly typed
  _realLen() { let n = 0; while (n < this.flags.length && this.flags[n] === 'g') n++; return n; }
  _words() { const t = this.buf.slice(0, this._realLen()).trim(); return t ? t.split(/\s+/).length : 0; }

  // Plans Sam's next burst of keystrokes. First night: half-written sentences he hates and
  // deletes, typos everywhere, getting sucked into YouTube. Fix-it run: just types it.
  _plan() {
    const night = this.mode === 'night';
    const real = this._realLen();
    const end = TEXT.indexOf('. ', real);
    const sentence = TEXT.slice(real, end < 0 ? TEXT.length : end + 2);
    const ops = this.ops;
    const typo = night ? 0.03 + 0.12 * this.stress : 0.008;
    const typeText = (str, flag) => {
      for (const ch of str) {
        if (ch !== ' ' && Math.random() < typo) {
          const n = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) ops.push({ k: 'c', ch: 'qwertyuiopasdfghjklzxcvbnm'[Math.floor(Math.random() * 26)], f: 'x' });
          ops.push({ k: 'p', s: 0.18 });
          for (let i = 0; i < n; i++) ops.push({ k: 'b' });
        }
        ops.push({ k: 'c', ch, f: flag });
      }
    };
    const backspace = n => { for (let i = 0; i < n; i++) ops.push({ k: 'b' }); };

    if (!night) {
      const cap = (this.fixes.phone && this.fixes.mum) ? TEXT.length : CAP;
      if (real >= cap || !sentence) return false;
      typeText(sentence.slice(0, Math.max(1, Math.min(sentence.length, cap - real))), 'g');
      return true;
    }
    const r = Math.random();
    if (r < 0.14) {                                          // gets sucked into a video
      ops.push({ k: 'p', s: 2.8, screen: 'youtube', thought: YOUTUBE.thought });
    } else if (real >= NIGHT_CAP || !sentence || r < 0.5 + 0.2 * this.stress) {   // writes rubbish, deletes it
      const fake = this._next('fake', FAKE_SENTENCES);
      typeText(fake, 'f');
      ops.push({ k: 'p', s: 0.5 }, { k: 'p', s: 0.9, thought: this._next('reject', REJECTS) });
      backspace(fake.length);
    } else {                                                 // a real sentence... maybe
      typeText(sentence, 'g');
      if (Math.random() < 0.25 + 0.35 * this.stress) {
        ops.push({ k: 'p', s: 0.6 }, { k: 'p', s: 0.9, thought: this._next('reject', REJECTS) });
        backspace(sentence.length);
      }
    }
    return true;
  }

  _updateTyping(dt) {
    if (!this.typing) return;
    const mv = this.input.move;
    if (Math.abs(mv.y) > 0.3 || Math.abs(mv.x) > 0.3) { this._stopTyping(); return; }

    const blocked = this._blockedReason();
    if (blocked) {
      if (this.t - this.lastBlockThought > 4 && !this.melt) { this.ui.thought(blocked); this.lastBlockThought = this.t; }
      this.blockedFor = (this.blockedFor || 0) + dt;
      return;
    }
    this.blockedFor = 0;
    const night = this.mode === 'night';

    if (night) {
      // everything going on keeps breaking Sam's focus
      if (this.t >= this.nextInterrupt && (this.phonePending || this.mumPending || this.ringing) && !this.melt) {
        const msg = this.ringing ? `${this.caller} is RINGING me?!` : this.mumPending ? rand(['NOT NOW, MUM!', "I can't think with her banging!", 'Just stop. Please.']) : rand(['Who keeps texting me?!', "It's probably Kyle again.", "Don't look at it. Don't look at it."]);
        this.ops.unshift({ k: 'p', s: 1.1, thought: msg });
        this.nextInterrupt = this.t + 4 + Math.random() * 2;
      }
      // ...and sometimes Sam just gets up and wanders off
      this.typingFor += dt;
      if (this.typingFor > this.nextUrgeAt && !this.melt) { this._stopTyping(); this._urge(); return; }
    }

    let cps = night ? 15 * (1 - 0.35 * this.stress) : 19 * (this.fixes.headphones ? 1.45 : 1);
    if (night && (this.phonePending || this.mumPending)) cps *= 0.7;
    this.opAcc = Math.min(this.opAcc + dt * cps, 4);
    let keys = 0, guard = 0, pdt = dt;
    while (guard++ < 60) {
      if (!this.ops.length && !this._plan()) break;
      const op = this.ops[0];
      if (op.k === 'p') {
        if (!op.on) { op.on = true; if (op.thought) { this.ui.thought(op.thought, 1800); this.lastBlockThought = this.t; } if (op.screen) this.screenOverlay = op.screen; }
        op.s -= pdt; pdt = 0;
        if (op.s > 0) { this.opAcc = 0; break; }
        this.ops.shift(); this.screenOverlay = null; continue;
      }
      if (this.opAcc < 1) break;
      this.opAcc -= 1; this.ops.shift(); keys++;
      if (op.k === 'c') { this.buf += op.ch; this.flags.push(op.f); }
      else if (op.k === 'b' && this.buf.length) { this.buf = this.buf.slice(0, -1); this.flags.pop(); }
    }
    this.typed = this.buf.slice(0, this._realLen());
    if (keys) {
      this.audio.play('type_' + (1 + Math.floor(Math.random() * 3)), { volume: 0.45, rate: 0.9 + Math.random() * 0.3 });
      this._progress();
    }
    if (this.mode === 'fix' && this._realLen() >= TEXT.length && this.finishedAt === null) this._submitted();
  }

  // ------------------------------------------------------------ procrastination
  _urge(id) {
    const ids = Object.keys(TEMPTATIONS).filter(k => k !== 'scroll' || this.phone.parent === this.phoneHome.parent);
    id = id || this._next('urge', ids);
    const tm = TEMPTATIONS[id];
    this.urge = { id, until: this.t + 7 };
    this.ui.thought(tm.urge, 3000);
    this.typingFor = 0; this.nextUrgeAt = 8 + Math.random() * 6;
    this.nextIdleUrge = this.t + 13 + Math.random() * 5;
  }

  async _tempt(id) {
    const tm = TEMPTATIONS[id], p = this.player;
    const spot = TEMPT_SPOTS[id];
    if (spot) p.faceTowards(spot.look[0], spot.look[1]); else p.faceTowards(-1.25, -3.16);
    if (this.mode === 'fix') { this.ui.thought(rand(NOT_NOW)); this._addStress(-0.02); await wait(500); return; }
    this.urge = null;
    this.ui.burst(tm.burst, V(p.position.x, 2.1, p.position.z), { small: true, color: '#f4a3b4', ms: 1300 });
    if (id === 'scroll') this.ui.phoneShow([['TikTok', 'day in my life as a uni student'], ['TikTok', 'POV: your essay is due in 5 mins'], ['TikTok', 'cat vs cucumber']], this._clockText());
    this._addStress(-0.04);
    await wait(1600);
    if (id === 'scroll') this.ui.phoneHide();
    this._skipTime(tm.skip);
    this.ui.thought(tm.result, 2600);
    this._addStress(0.09);                                    // ...and then the guilt hits
    await wait(500);
  }

  // time vanishes while Sam is distracted
  _skipTime(gameSecs) {
    const realSecs = gameSecs * this.duration / 300;
    this.t = Math.min(this.duration - 0.5, this.t + realSecs);
    const f = $('flash'); f.classList.add('dark'); f.classList.remove('hidden', 'go'); void f.offsetWidth; f.classList.add('go');
    setTimeout(() => f.classList.remove('dark'), 700);
    this.audio.play('tick', { volume: 0.9, rate: 0.7 });
    this.ui.burst(`+${Math.round(gameSecs)} SECONDS?!`, V(this.player.position.x, 2.3, this.player.position.z), { small: true, color: '#ef6f5e', ms: 1500 });
    $('clockbox').classList.remove('jump'); void $('clockbox').offsetWidth; $('clockbox').classList.add('jump');
  }

  // ------------------------------------------------------------ interacting with things
  _hotspots() {
    const f = this.mode === 'fix';
    const carrying = this.player.carrying === this.phone;
    const onTable = this.phone.parent === this.phoneHome.parent;
    const list = [];
    if (this.finishedAt === null) list.push({ id: 'computer', x: 3.35, z: -1.5, r: 0.85, label: 'Work on the essay', short: 'Type' });
    if (onTable) list.push({ id: 'phone', x: -1.25, z: -2.95, r: 0.95, label: this.ringing ? `Answer ${this.caller}` : this.phonePending ? 'Check your phone' : (f ? 'Look at your phone' : 'Scroll TikTok for a bit'), short: 'Phone' });
    list.push({ id: 'door', x: 2.4, z: 3.05, r: 1.25, label: (this.mumPending || (f && !this.fixes.mum)) ? 'Talk to Mum' : 'Try the door', short: 'Door' });
    if (carrying) list.push({ id: 'drawers', x: -0.8, z: 2.85, r: 1.15, label: 'Put the phone in the drawer, on silent', short: 'Drawer' });
    if (f && !this.fixes.headphones) list.push({ id: 'headphones', x: -1.5, z: -1.7, r: 0.85, label: 'Put your headphones on', short: 'Wear' });
    if (!this.fixes.dishes) list.push({ id: 'dishes', x: 3.45, z: -0.68, r: 0.5, label: f ? 'Sort out the dishes' : 'Dirty dishes', short: 'Dishes' });
    for (const [id, sp] of Object.entries(TEMPT_SPOTS)) list.push({ id: 'tempt:' + id, x: sp.x, z: sp.z, r: sp.r, label: TEMPTATIONS[id].label, short: TEMPTATIONS[id].short });
    return list;
  }

  _updateInteract() {
    const p = this.player.position;
    let best = null, bestD = Infinity;
    if (!this.busy && !this.typing) {
      for (const h of this._hotspots()) {
        const d = Math.hypot(p.x - h.x, p.z - h.z);
        if (d < h.r && d < bestD) { best = h; bestD = d; }
      }
    }
    this.nearby = best;
    if (this.typing) this.ui.setPrompt('Stop typing (or just walk away)', this.input.touch, 'Stop');
    else this.ui.setPrompt(best ? best.label : null, this.input.touch, best ? best.short : 'Use');

    if (!this.input.consumeInteract() || this.busy || this.ui.choiceOpen) return;
    if (this.typing) { this._stopTyping(); return; }
    if (best) this._use(best.id);
  }

  async _use(id) {
    const p = this.player, f = this.mode === 'fix';
    this._progress();
    if (id === 'computer') { this._startTyping(); return; }

    this.busy = true; p.mode = 'frozen';
    try {
      if (id.startsWith('tempt:')) await this._tempt(id.slice(6));
      if (id === 'phone') await this._usePhone(f);
      if (id === 'door') await this._useDoor(f);
      if (id === 'drawers') {
        p.faceTowards(-0.8, 3.5);
        this.audio.play('drawer', { volume: 0.9 });
        const ph = p.drop(); if (ph) { ph.visible = false; this.drawersObj.add(ph); ph.position.set(0, 0.8, 0); }
        this._phoneSorted();
        this.ui.burst('SILENCED!', V(-0.8, 1.6, 3.1), { small: true, color: '#2a9d8f' });
        this.ui.thought('Out of sight, out of mind.');
      }
      if (id === 'headphones') {
        p.faceTowards(-2.1, -1.7);
        this.audio.play('pop');
        this.headphones.removeFromParent();
        p.parts.head.add(this.headphones);
        this.headphones.position.set(0, 0.24, 0); this.headphones.rotation.set(Math.PI / 2, 0, 0); this.headphones.scale.setScalar(2.6);
        this.fixes.headphones = true; this._done('headphones');
        this.audio.musicTo(1.25, 0.96);
        this.ui.thought('Ahh. Focus music. Much better.');
      }
      if (id === 'dishes') {
        p.faceTowards(4.16, -0.72);
        if (!f) { this.ui.thought(rand(['Ugh. Not now!', "I'll do them after. If there IS an after.", 'No time for dishes!'])); this._addStress(0.03); await wait(600); }
        else {
          this.audio.play('pop');
          this.dishes.position.set(1.55, 0, 3.05); this.dishes.rotation.set(0, 0.3, 0);
          this.fixes.dishes = true; this._done('dishes');
          this.ui.thought('Stacked by the door, ready for the morning.');
          this._addStress(-0.04);
        }
      }
    } finally {
      this.busy = false;
      if (p.mode === 'frozen') p.mode = 'walk';
    }
  }

  _phoneSorted() {
    this.fixes.phone = true; this.phonePending = false; this.phoneQueue = [];
    this.ringing = false; this.ringLoop?.set(0);
    this._done('phone');
  }

  async _usePhone(f) {
    const p = this.player;
    p.faceTowards(-1.25, -3.16);
    const time = this._clockText();

    if (this.ringing) {                                    // meltdown: someone is calling
      const c = await this.ui.choose(`${this.caller} is calling...`, ['Decline', 'Answer']);
      this.ringLoop?.set(0); this.ringing = false; this.phonePending = false;
      this.ui.phoneHide();
      if (c === 1) {
        this.ui.speech(this.caller === 'Mum' ? 'ANSWER YOUR DOOR!' : 'HAVE YOU DONE IT YET?!', V(p.position.x, 2.2, p.position.z), { who: this.caller.toUpperCase(), angry: true, ms: 1800 });
        this._addStress(0.06);
        await wait(1200);
      }
      this.nextCall = this.t + 2.5 + Math.random() * 2;      // ...and then it rings again
      return;
    }

    if (!this.phoneQueue.length && this.mode === 'night') { await this._tempt('scroll'); return; }   // nothing new... so scroll instead
    const msgs = this.phoneQueue.length ? this.phoneQueue : [['Group chat', 'No new messages']];
    this.ui.phoneShow(msgs, time);
    this.audio.play('ping', { volume: 0.4 });
    const convo = this.lastPhoneId ? PHONE[this.lastPhoneId] : null;
    const hadNews = this.phoneQueue.length > 0;
    this.phoneQueue = []; this.phonePending = false; this.lastPhoneId = null;
    if (hadNews && this.mode === 'night') this._addStress(0.03);
    await wait(900);

    const opts = [];
    if (convo) convo.replies.forEach(r => opts.push({ label: `Reply: "${r.say}"`, kind: 'reply', r }));
    if (f) opts.push({ label: `Reply: "${PHONE_BOUNDARY.say}"`, kind: 'boundary' });
    opts.push({ label: 'Put it back down', kind: 'down' });
    if (f) opts.push({ label: 'Turn on Do Not Disturb and put it away', kind: 'away' });
    const c = await this.ui.choose('Your phone', opts.map(o => o.label));
    const pick = opts[c] || { kind: 'down' };

    if (pick.kind === 'reply') {
      this.ui.phoneShow([['You', pick.r.say]], time);
      this.audio.play('type_1'); await wait(1300);
      // they always answer back... which starts it all again
      setTimeout(() => {
        if (this.phase === 'play' && !this.fixes.phone) { this._message(null, pick.r.answer); this._addStress(pick.r.mood); }
      }, 3500 + Math.random() * 2000);
    }
    if (pick.kind === 'boundary') {
      this.ui.phoneShow([['You', PHONE_BOUNDARY.say]], time);
      this.audio.play('type_1'); await wait(1300);
      this.ui.phoneShow(PHONE_BOUNDARY.answers, time);
      this.audio.play('ping', { volume: 0.4 }); await wait(1500);
      this._phoneSorted();
      this.ui.thought('Phone on silent. They get it.');
    }
    if (pick.kind === 'away') {
      this.ui.phoneHide();
      p.carry(this.phone);
      this.ui.thought('Do Not Disturb on. Now, where can I put this?');
      await wait(300);
      return;
    }
    this.ui.phoneHide();
  }

  async _useDoor(f) {
    const p = this.player;
    p.faceTowards(2.4, 3.5);
    if (!this.mumPending && !(f && !this.fixes.mum)) {
      this.audio.play('door_rattle', { volume: 0.9 });
      this.doorShake = 0.7;
      this.ui.burst('RATTLE!', DOOR, { small: true });
      this.ui.toast("It's locked. You locked it to get some peace.");
      await wait(500);
      return;
    }
    const answers = SAM_ANSWERS[this.mumTopic] || SAM_ANSWERS.dishes;
    const opts = answers.map(([text, type]) => ({ text, type }));
    if (f) {
      const calm = SAM_CALM[this.mumIdx % SAM_CALM.length];
      opts.splice(1 + Math.floor(Math.random() * 2), 0, { text: calm.text, type: 'calm', reply: calm.reply });
      if (opts.length > 3) opts.splice(opts.findIndex(o => o.type !== 'calm'), 1);
    }
    const c = await this.ui.choose('Talk to Mum through the door', opts.map(o => o.text));
    if (c < 0) return;
    const pick = opts[c];
    this.ui.speech(pick.text.replace(/"/g, ''), V(p.position.x, 2.25, p.position.z), { who: 'SAM', ms: 2200 });
    await wait(1300);
    this.mumPending = false;
    if (pick.type === 'calm') {
      this.audio.play('mumble_2', { volume: 0.7, rate: 0.92 });
      this.ui.speech(pick.reply, DOOR, { ms: 3400 });
      this.fixes.mum = true; this._done('mum');
      this._addStress(-0.1);
      await wait(700);
      return;
    }
    const replies = MUM_REPLIES[pick.type];
    this.audio.play('mumble_' + (2 + Math.floor(Math.random() * 3)), { volume: 0.9, rate: pick.type === 'snap' ? 1.15 : 1.05 });
    this.ui.speech(this._next('reply_' + pick.type, replies), DOOR, { angry: pick.type !== 'plead', ms: 2800 });
    const back = { snap: 8, putoff: 11, plead: 14 }[pick.type];
    const extra = { snap: 0.07, putoff: 0.04, plead: 0.02 }[pick.type];
    this._addStress(extra);
    this.nextMumNag = this.t + back;
    // an unhappy Mum always comes back
    setTimeout(() => { if (this.phase === 'play' && !this.fixes.mum && !this.mumPending) this._mumNag(); }, back * 1000);
    await wait(700);
  }

  // ------------------------------------------------------------ hints when the player seems stuck
  _progress() { this.hint.since = this.t; }

  _updateHints() {
    const f = this.mode === 'fix';
    const carrying = this.player.carrying === this.phone;
    let key = null;
    if (this.busy) key = null;
    else if (this.typing) key = this.blockedFor > 3 ? (this.mumPending ? 'door' : this.phonePending ? 'phone' : null) : null;
    else if (this.mumPending) key = 'door';
    else if (this.phonePending && this.phone.parent === this.phoneHome.parent) key = 'phone';
    else if (f && carrying) key = 'drawers';
    else if (f && !this.fixes.phone) key = 'phone_fix';
    else if (f && !this.fixes.mum) key = 'mum_fix';
    else if (this.finishedAt === null) key = 'computer';

    if (key !== this.hint.key) { this.hint.key = key; this.hint.since = this.t; this.hint.lastTip = -99; }
    const delay = f ? 7 : 5.5;
    const stuck = key && this.t - this.hint.since > delay && !this.melt;
    const target = key && { door: 'door', phone: 'phone', drawers: 'drawers', phone_fix: 'phone', mum_fix: 'door', computer: 'computer' }[key];
    const nearTarget = this.nearby && (this.nearby.id === target || (target === 'phone' && this.nearby.id === 'phone'));

    this.marker.visible = !!(stuck && target && !nearTarget && !(target === 'phone' && this.phone.parent !== this.phoneHome.parent));
    if (this.marker.visible) this.markerBase = MARKERS[target];

    if (stuck && this.t - this.hint.lastTip > 11) {
      const tap = this.input.touch ? 'tap the yellow button' : 'press E';
      const tips = {
        door: `Mum's banging on the door. Walk over to it and ${tap} to answer her.`,
        phone: this.typing ? "You can't concentrate while your phone's going off. Go and check it." : `Your phone's buzzing on the little table by the bed. Go and ${tap} to check it.`,
        drawers: 'Put the phone in the green drawers by the door, so it can\'t distract you.',
        phone_fix: 'Try dealing with your phone: put it away, or tell your friends you\'re busy.',
        mum_fix: 'Try talking to Mum at the door. Tell her calmly what\'s going on.',
        computer: `Your essay is on the computer at the desk. Go over and ${tap} to type.`,
      };
      this.ui.tip(tips[key]);
      this.hint.lastTip = this.t;
    }
  }

  // first night: while Sam wanders about, random urges pull him away (pink arrow)
  _updateUrges() {
    if (this.mode !== 'night' || this.melt) { this.marker2.visible = false; return; }
    if (!this.typing && !this.busy && this.t >= this.nextIdleUrge) this._urge();
    const u = this.urge;
    if (u && this.t > u.until) this.urge = null;
    const spot = this.urge && (TEMPT_SPOTS[this.urge.id] ? TEMPT_SPOTS[this.urge.id].mark : (this.urge.id === 'scroll' ? MARKERS.phone : null));
    this.marker2.visible = !!spot;
    if (spot) {
      const t = performance.now() / 1000;
      this.marker2.position.copy(spot); this.marker2.position.y += Math.abs(Math.sin(t * 5)) * 0.15;
      this.marker2.rotation.y += 0.05;
    }
  }

  _makeMarker() {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xf2b134, emissive: 0x5a3a00, gradientMap: this.room.placed.bed[0].children[0]?.material?.gradientMap || null });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 4), mat); cone.rotation.x = Math.PI; g.add(cone);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.1), mat); stem.position.y = 0.22; g.add(stem);
    g.visible = false;
    this.room.room.add(g);
    this.marker = g;
    // pink "temptation" arrow
    const g2 = g.clone(); const pink = mat.clone(); pink.color.set(0xf4a3b4); pink.emissive.set(0x5a1030);
    g2.traverse(o => { if (o.isMesh) o.material = pink; });
    g2.scale.setScalar(0.8); g2.visible = false;
    this.room.room.add(g2);
    this.marker2 = g2;
  }
  _bobMarker(dt) {
    if (!this.marker.visible || !this.markerBase) return;
    const t = performance.now() / 1000;
    this.marker.position.copy(this.markerBase); this.marker.position.y += Math.abs(Math.sin(t * 4)) * 0.18;
    this.marker.rotation.y += dt * 2.5;
  }

  // ------------------------------------------------------------ clock
  _gameSeconds() { return Math.min(300, this.t / this.duration * 300); }
  _clockText() {
    const s = this._gameSeconds();
    if (s >= 300) return '00:00';
    return `23:${String(55 + Math.floor(s / 60)).padStart(2, '0')}`;
  }
  _updateClock() {
    const s = this._gameSeconds();
    $('clocktime').textContent = s >= 300 ? '00:00' : `${this._clockText()}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    $('clocktime').classList.toggle('urgent', s > 240 && this.finishedAt === null);
    $('clocktime').classList.toggle('melt', this.melt > 0.3);
    const total = 23 * 3600 + 55 * 60 + s;
    const c = this.room.clock;
    c.second.rotation.z = -(total % 60) / 60 * Math.PI * 2;
    c.minute.rotation.z = -((total / 60) % 60) / 60 * Math.PI * 2;
    c.hour.rotation.z = -((total / 3600) % 12) / 12 * Math.PI * 2;
    // the clock ticks louder, and in the meltdown twice as fast
    const tickRate = this.melt > 0.4 ? 2 : 1;
    if (Math.floor(this.t * tickRate) !== this.lastTick && this.finishedAt === null) {
      this.lastTick = Math.floor(this.t * tickRate);
      this.audio.play('tick', { volume: 0.12 + this.stress * 0.6 });
    }
    const words = this._words();
    $('essayfill').style.width = Math.round(this._realLen() / TEXT.length * 100) + '%';
    $('essaytext').textContent = this.finishedAt !== null ? 'Submitted!' : `Conclusion ${words} / ${TOTAL_WORDS} words`;
  }

  // ------------------------------------------------------------ how stress looks and sounds
  _visuals(dt) {
    const s = this.stress || 0, m = this.melt || 0, now = performance.now();
    $('stressfill').style.width = Math.round(8 + s * 92) + '%';
    $('stressbox').classList.toggle('high', s > 0.75);
    const active = this.phase === 'play' || this.phase === 'ending';
    // vignette pulses with the heartbeat in the meltdown
    const pulse = m > 0 ? 0.08 * Math.sin(now / (380 - 160 * m)) : 0;
    $('vignette').style.opacity = active ? Math.min(1, Math.max(0, (s - 0.3) / 0.7) + pulse + m * 0.15).toFixed(2) : 0;
    const L = this.room.lights;
    const flicker = m > 0.35 && Math.random() < m * 0.08 ? 0.35 : 1;
    L.ceilingGlow.intensity = this.lightBase.ceil * (1 - 0.4 * s) * flicker;
    L.hemi.intensity = this.lightBase.hemi * (1 - 0.3 * s - 0.15 * m);
    L.screenLight.intensity = 1.5 + Math.sin(now / 300) * 0.08;
    if (active && this.mode === 'night') {
      // tunnel vision + colour draining away
      const base = this.camera.userData.baseFov || 62;
      this.camera.fov = base * (1 - 0.2 * m); this.camera.updateProjectionMatrix();
      this.renderer.domElement.style.filter = m > 0 ? `saturate(${(1 - 0.65 * m).toFixed(2)}) contrast(${(1 + 0.25 * m).toFixed(2)})${m > 0.9 ? ` blur(${((m - 0.9) * 12).toFixed(1)}px)` : ''}` : '';
    }
    if (this.phase === 'play') {
      if (!this.fixes.headphones) this.audio.musicTo(Math.max(0, 1 - 0.65 * s - m), 1 - 0.06 * s - 0.1 * m);
      if (s > 0.5 && this.t >= this.nextBeat) {
        this.audio.play('heartbeat', { volume: 0.4 + s * 0.6 });
        this.nextBeat = this.t + (1.05 - 0.5 * s - 0.2 * m);
      }
    }
    // door and phone shakes
    const slab = this.room.doorSlab;
    if (this.doorShake > 0) {
      this.doorShake -= dt; const k = Math.max(0, this.doorShake);
      slab.rotation.y = Math.sin(now / 22) * 0.03 * k; slab.position.z = Math.sin(now / 31) * 0.015 * k;
    } else { slab.rotation.y = 0; slab.position.z = 0; }
    if (this.phone.parent === this.phoneHome.parent) {
      const shaking = this.phoneShake > 0 || this.ringing;
      if (this.phoneShake > 0) this.phoneShake -= dt;
      this.phone.position.x = this.phoneHome.pos.x + (shaking ? Math.sin(now / 15) * 0.01 : 0);
    }
    if (this.phoneScreen) {
      const glow = this.fixes.phone ? 0.1 : (this.phonePending || this.ringing) ? 0.6 + 0.4 * Math.sin(now / 120) : 0.35;
      this.phoneScreen.material.color.setScalar(glow);
    }
  }

  _stopLoops() {
    this.ringLoop?.stop(); this.breathLoop?.stop(); this.droneLoop?.stop();
    this.ringLoop = this.breathLoop = this.droneLoop = null;
  }

  // ------------------------------------------------------------ the monitor: the essay being typed
  _drawScreen() {
    const state = this.finishedAt !== null ? 'submitted' : this.phase === 'ending' && this.mode === 'night' ? 'closed' : (this.t < this.wifiUntil ? 'wifi' : 'doc');
    const caret = Math.floor(performance.now() / 450) % 2;
    const key = `${state}|${this.buf.length}|${this.screenOverlay}|${this.typing}|${caret}`;
    if (key === this._screenKey) return;
    // redraw at most ~11 times a second (uploading the screen picture every frame can stutter)
    const nowMs = performance.now();
    if (state === this._screenState && nowMs - (this._screenAt || 0) < 90) return;
    this._screenKey = key; this._screenState = state; this._screenAt = nowMs;
    const { ctx, texture, canvas } = this.room.screen, W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#dfe4ec'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2b579a'; ctx.fillRect(0, 0, W, 50);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Poppins, sans-serif'; ctx.textBaseline = 'middle';
    ctx.fillText(ESSAY.file, 20, 26);
    ctx.textAlign = 'right'; ctx.fillText(`${this._words()} / ${TOTAL_WORDS} words  ·  Due 00:00`, W - 20, 26); ctx.textAlign = 'left';
    const px = 70, pw = W - 140;
    ctx.fillStyle = '#fff'; ctx.fillRect(px, 62, pw, H - 62);
    ctx.textBaseline = 'alphabetic';
    let y = 104;
    ctx.fillStyle = '#28283c'; ctx.font = 'bold 26px Poppins, sans-serif';
    ctx.fillText(ESSAY.title, px + 26, y); y += 36;
    ctx.fillStyle = '#a2a8b6'; ctx.font = '19px Poppins, sans-serif';
    y = this._wrap(ctx, ESSAY.before, px + 26, y, pw - 52, 26, null) + 18;
    ctx.fillStyle = '#28283c'; ctx.font = 'bold 22px Poppins, sans-serif';
    ctx.fillText('Conclusion', px + 26, y); y += 32;
    ctx.font = '20px Poppins, sans-serif';
    const firstBad = this.flags.indexOf('x');
    this._wrap(ctx, this.buf, px + 26, y, pw - 52, 27, firstBad < 0 ? this.buf.length : firstBad, caret && (this.typing || state === 'doc'));
    if (this.screenOverlay === 'youtube') {
      ctx.fillStyle = '#0f0f0f'; ctx.fillRect(40, 60, W - 80, H - 80);
      ctx.fillStyle = '#ff0033'; ctx.fillRect(60, 78, 46, 32); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(77, 86); ctx.lineTo(77, 102); ctx.lineTo(91, 94); ctx.fill();
      ctx.font = 'bold 26px Poppins, sans-serif'; ctx.fillText('YouTube', 118, 104);
      ctx.fillStyle = '#2a9d8f'; ctx.fillRect(80, 130, W - 160, H - 300);
      ctx.fillStyle = '#f2b134'; ctx.font = 'bold 54px Poppins, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ESSAY HACKS', W / 2, 270); ctx.textAlign = 'left';
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Poppins, sans-serif'; ctx.fillText(YOUTUBE.title, 80, H - 130);
      ctx.fillStyle = '#555'; ctx.fillRect(80, H - 105, W - 160, 8); ctx.fillStyle = '#ff0033'; ctx.fillRect(80, H - 105, (W - 160) * ((performance.now() / 4000) % 1), 8);
    }

    const banner = (bg, fg, title, sub) => {
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 50, W, H - 50);
      ctx.fillStyle = bg; ctx.fillRect(W / 2 - 330, H / 2 - 110, 660, 220);
      ctx.strokeStyle = '#2a2430'; ctx.lineWidth = 8; ctx.strokeRect(W / 2 - 330, H / 2 - 110, 660, 220);
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 54px Poppins, sans-serif'; ctx.fillText(title, W / 2, H / 2 - 22);
      ctx.font = 'bold 26px Poppins, sans-serif'; ctx.fillText(sub, W / 2, H / 2 + 46);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    };
    if (state === 'wifi') banner('#fff', '#d64545', 'No internet', 'Reconnecting...');
    if (state === 'closed') banner('#d64545', '#fff', 'SUBMISSION CLOSED', 'The deadline was 00:00');
    if (state === 'submitted') banner('#2a9d8f', '#fff', 'SUBMITTED ✓', `Handed in at ${this.finishedAt}`);
    texture.needsUpdate = true;
  }

  // word-wrapped text; characters from `badFrom` on are typos (red, underlined)
  _wrap(ctx, text, x, y, maxW, lh, badFrom, caret) {
    const words = text.split(' ');
    let line = '', lineStart = 0, idx = 0, cx = x, cy = y;
    const lines = [];
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push([line, lineStart]); lineStart = idx; line = words[i]; }
      else line = test;
      idx += words[i].length + 1;
    }
    lines.push([line, lineStart]);
    for (const [ln, start] of lines) {
      if (badFrom == null || start + ln.length <= badFrom) { ctx.fillText(ln, x, cy); cx = x + ctx.measureText(ln).width; }
      else {
        const goodLen = Math.max(0, badFrom - start);
        const good = ln.slice(0, goodLen), bad = ln.slice(goodLen);
        ctx.fillText(good, x, cy);
        const gx = x + ctx.measureText(good).width;
        const prev = ctx.fillStyle; ctx.fillStyle = '#d64545'; ctx.fillText(bad, gx, cy);
        const bw = ctx.measureText(bad).width;
        ctx.fillRect(gx, cy + 4, bw, 2); ctx.fillStyle = prev;
        cx = gx + bw;
      }
      cy += lh;
    }
    if (caret) { const prev = ctx.fillStyle; ctx.fillStyle = '#111'; ctx.fillRect(cx + 2, cy - lh - 18, 3, 24); ctx.fillStyle = prev; }
    return cy;
  }

  // ------------------------------------------------------------ objectives list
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

  // ------------------------------------------------------------ endings
  async _submitted() {
    this.finishedAt = this._clockText();
    this._stopTyping();
    this._done('essay');
    this.phase = 'ending';
    this.player.mode = 'frozen';
    this.player.happy = 1;
    this.marker.visible = false;
    this.audio.play('chime', { volume: 0.9 });
    this.audio.musicTo(1.2, 1);
    this.ui.burst('SUBMITTED!', V(4.2, 1.6, -1.5), { color: '#2a9d8f', ms: 2200 });
    this.ui.thought('Done. And breathe.', 3000);
    await wait(3200);
    this._showComplete();
  }

  async _outOfTime() {
    this.finishedAt = null;
    this._stopTyping();
    this.ui.closeChoices(); this.ui.phoneHide(); hide('tip');
    this.marker.visible = false;
    this.phase = 'ending';
    if (this.mode === 'fix') {
      this.player.mode = 'frozen';
      this.audio.play('fail', { volume: 0.6 });
      await wait(1200);
      this.phase = 'menu'; hide('hud');
      this.flow.retry(this);
      return;
    }
    // ---- the collapse
    const p = this.player;
    p.mode = 'frozen';
    this.stress = 1; p.stress = 1;
    this.ringLoop?.set(1); this.breathLoop?.set(1, 1.5);
    this.ui.thought("I can't... I can't breathe...", 1500);
    const pos = p.position.clone();
    p.camOverride = { pos: V(pos.x + 1.4, 2.35, pos.z + 1.2).clamp(V(-4.2, 0.5, -3.2), V(4.2, 2.45, 3.2)), look: V(pos.x, 0.4, pos.z), speed: 1.6 };
    await wait(700);
    await p.collapse();
    // everything stops
    this._stopLoops();
    this.audio.musicTo(0, 0.7);
    this.ui.clearFloating(); hide('thought');
    p.shake = 0;
    await wait(500);
    for (let i = 0; i < 2; i++) { this.audio.play('heartbeat', { volume: 0.9 - i * 0.2, rate: 0.9 - i * 0.08 }); await wait(850 + i * 200); }
    // ...and then Sam goes BOOM (cartoon style)
    const at = p.position.clone(); at.y = 0.9;
    p.explode();
    this.audio.play('boom', { volume: 1 });
    this.ui.burst('BOOM!', at, { color: '#ef6f5e', ms: 1600 });
    setTimeout(() => this.ui.screenWord('KA-BOOM!', 30 + Math.random() * 40, 30 + Math.random() * 20), 250);
    $('flash').classList.remove('hidden', 'go'); void $('flash').offsetWidth; $('flash').classList.add('go');
    p.shake = 1.6;
    p.camOverride = { pos: V(at.x + 2.2, 2.4, at.z + 2.0).clamp(V(-4.1, 0.5, -3.1), V(4.1, 2.45, 3.1)), look: V(at.x, 0.5, at.z), speed: 3 };
    await wait(450); p.shake = 0.5;
    await wait(500); p.shake = 0;
    await wait(1900);
    show('blackout');
    requestAnimationFrame(() => $('blackout').classList.add('on'));
    await wait(2600);
    $('blackmsg').classList.add('on');
    await wait(3200);
    hide('hud');
    this.renderer.domElement.style.filter = '';
    this.phase = 'menu';
    this.flow.questions(this);
    $('blackout').classList.remove('on'); $('blackmsg').classList.remove('on');
    await wait(800);
    hide('blackout');
  }

  _showComplete() {
    this.phase = 'menu'; hide('hud');
    const did = [];
    if (this.fixes.phone) did.push('Dealt with the phone, so it couldn\'t keep pulling Sam\'s attention');
    if (this.fixes.mum) did.push('Told Mum calmly what was going on instead of snapping');
    if (this.fixes.headphones) did.push('Used headphones to block out distractions');
    if (this.fixes.dishes) did.push('Stacked the dishes ready for the morning');
    did.push(`Did one thing at a time, and handed the essay in at ${this.finishedAt}`);
    did.push('Next time: starting earlier would make the whole night calmer');
    this.flow.complete(this, did);
  }

  // ------------------------------------------------------------ switching scenarios
  activate() {
    $('meterlabel').textContent = 'Stress';
    $('clocklabel').textContent = 'Essay due 00:00';
    $('blackmsg').textContent = "Sam couldn't cope with everything at once.";
    $('phonetitle').textContent = 'Uni Group Chat';
    $('docview').querySelector('.dvcap').textContent = "Sam's screen";
  }
  deactivate() {
    this._stopTyping();
    this._resetWorld();
    this.phase = 'idle';
    hide('hud');
  }
}
