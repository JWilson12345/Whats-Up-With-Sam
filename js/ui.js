// On-screen bits: prompts, toasts, Sam's thoughts, dialogue choices, the phone
// pop-up, comic "bursts" and speech bubbles that come from a spot in the 3D room.
import * as THREE from '../lib/three.module.js';

const $ = id => document.getElementById(id);

export class UI {
  constructor(camera, audio) {
    this.camera = camera; this.audio = audio;
    this.prompt = $('prompt'); this.toastEl = $('toast'); this.act = $('actBtn');
    this.bursts = $('bursts'); this.thoughtEl = $('thought');
    this.live = []; // elements that follow a 3D point
    this._prompt = undefined;
    this.choiceOpen = false;
    addEventListener('keydown', e => {
      if (!this.choiceOpen || e.repeat) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= this._choiceBtns.length) { e.preventDefault(); this._choiceBtns[n - 1].click(); }
      if (e.key === 'Escape' && this._choiceCancel) this._choiceCancel();
    });
  }

  // "E  Work on the essay" on desktop, a round button with a short label on phones
  setPrompt(text, touch, short = 'Use') {
    const key = text + '|' + touch + '|' + short;
    if (key === this._prompt) return;
    this._prompt = key;
    if (!text) { this.prompt.classList.add('hidden'); this.act.classList.add('hidden'); return; }
    if (touch) {
      this.prompt.classList.add('hidden');
      this.act.textContent = short;
      this.act.classList.remove('hidden');
    } else {
      this.prompt.innerHTML = `<kbd>E</kbd>${text}`;
      this.prompt.classList.remove('hidden');
      this.act.classList.add('hidden');
    }
  }

  toast(text, ms = 1800) {
    const el = this.toastEl;
    el.textContent = text;
    el.classList.remove('hidden');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }

  thought(text, ms = 2600) {
    const el = this.thoughtEl;
    el.textContent = text;
    el.classList.remove('hidden');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(this._thTimer);
    this._thTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }

  // Shows a list of answers. Resolves with the chosen index (or -1 if cancelled).
  choose(title, options, cancellable = true) {
    return new Promise(resolve => {
      const box = $('choices'), btns = $('choicebtns');
      $('choicetitle').textContent = title;
      btns.innerHTML = '';
      this._choiceBtns = options.map((opt, i) => {
        const b = document.createElement('button');
        b.innerHTML = `<span class="k">${i + 1}</span>${opt}`;
        b.addEventListener('click', () => { finish(i); });
        btns.appendChild(b);
        return b;
      });
      const finish = i => {
        if (!this.choiceOpen) return;
        this.choiceOpen = false; this._choiceCancel = null;
        box.classList.add('hidden'); document.body.classList.remove('choosing');
        this.audio.play('ui_click', { volume: 0.6 });
        resolve(i);
      };
      this._choiceCancel = cancellable ? () => finish(-1) : null;
      this.choiceOpen = true;
      document.body.classList.add('choosing');
      box.classList.remove('hidden');
    });
  }
  closeChoices() {
    document.body.classList.remove('choosing'); if (this.choiceOpen && this._choiceCancel) this._choiceCancel(); else if (this.choiceOpen) { this.choiceOpen = false; $('choices').classList.add('hidden'); } }

  // phone pop-up with chat messages
  phoneShow(messages, time) {
    const box = $('phonepop'), list = $('pmsgs');
    $('ptime').textContent = time || '';
    for (const [who, text] of messages) {
      const m = document.createElement('div');
      m.className = 'pm';
      m.innerHTML = `<b>${who}</b>${text}`;
      list.appendChild(m);
    }
    while (list.children.length > 5) list.firstChild.remove();
    box.classList.remove('hidden');
    box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  }
  phoneHide() { $('phonepop').classList.add('hidden'); }
  phoneClear() { $('pmsgs').innerHTML = ''; this.phoneHide(); }

  // Comic-style word that pops out of a spot in the 3D world.
  burst(text, worldPos, { color, small = false, ms = 950 } = {}) {
    const el = document.createElement('div');
    el.className = 'burst' + (small ? ' small' : '');
    el.textContent = text;
    if (color) el.style.color = color;
    this._follow(el, worldPos, ms);
  }

  // Speech bubble from someone you can't see (Mum behind the door).
  speech(text, worldPos, { who = 'MUM', angry = false, ms = 2600, key, style } = {}) {
    // only one bubble per speaker at a time, so they never pile up
    const k = key || who;
    for (const i of this.live.filter(i => i.el.dataset.key === k)) { i.el.remove(); }
    this.live = this.live.filter(i => i.el.isConnected);
    const el = document.createElement('div');
    el.dataset.key = k;
    el.className = 'speech' + (angry ? ' angry' : '') + (style ? ' ' + style : '');
    el.innerHTML = `<span class="who">${who}</span>${text}`;
    // extra bubbles (meltdown) are nudged sideways so they pile up instead of covering each other
    const off = key && key !== who ? { x: (Math.random() - 0.5) * 260, y: Math.random() * 90 } : null;
    this._follow(el, worldPos, ms, true, off);
  }

  // a helpful tip at the top of the screen (shown when the player seems stuck)
  tip(text, ms = 4500) {
    const el = $('tip');
    $('tiptext').textContent = text;
    el.classList.remove('hidden');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    this.audio.play('pop', { volume: 0.5 });
    clearTimeout(this._tipTimer);
    this._tipTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }

  // incoming call on the phone pop-up
  phoneCall(name) {
    const list = $('pmsgs');
    list.innerHTML = `<div class="pcall"><div class="pav">${name[0]}</div><b>${name}</b><span>is calling...</span></div>`;
    $('ptime').textContent = '';
    $('phonepop').classList.remove('hidden');
  }

  // a comic word stuck to a spot on the screen (x, y in % of the screen)
  screenWord(text, x, y) {
    const el = document.createElement('div');
    el.className = 'burst small';
    el.textContent = text;
    el.style.left = x + '%'; el.style.top = y + '%';
    el.style.color = ['#f2b134', '#ef6f5e', '#7fd3ff', '#ffffff'][Math.floor(Math.random() * 4)];
    this.bursts.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  // a label that stays attached to a moving 3D point until unpinned (thought clouds)
  pin(el, getPos) {
    this.bursts.appendChild(el);
    const item = { el, pos: getPos(), getPos, pinned: true };
    this.live.push(item);
    return item;
  }
  unpin(el) { this.live = this.live.filter(i => i.el !== el); el.remove(); }

  clearFloating() { for (const i of this.live) i.el.remove(); this.live = []; this.bursts.innerHTML = ''; }

  _follow(el, worldPos, ms, isSpeech = false, off = null) {
    this.bursts.appendChild(el);
    const item = { el, pos: worldPos.clone(), isSpeech, off };
    this.live.push(item);
    this._place(item);
    setTimeout(() => { el.remove(); this.live = this.live.filter(i => i !== item); }, ms);
  }

  _place(item) {
    const v = item.pos.clone().project(this.camera);
    const behind = v.z > 1;
    const x = THREE.MathUtils.clamp((v.x * 0.5 + 0.5) * innerWidth, 90, innerWidth - 90);
    // keep clear of the clock (a speech bubble hangs above its point, so it needs more room)
    const small = innerWidth < 700 || innerHeight < 480;
    const top = item.isSpeech ? (small ? 170 : 235) : (small ? 110 : 160);
    const y = THREE.MathUtils.clamp((-v.y * 0.5 + 0.5) * innerHeight, top, innerHeight - 40);
    // off-screen or behind the camera: pin it to the nearest screen edge so it's still seen
    if (item.pinned) item.el.style.display = behind ? 'none' : '';   // pinned labels (thought clouds) hide when behind you
    const ox = item.off ? item.off.x : 0, oy = item.off ? item.off.y : 0;
    item.el.style.left = THREE.MathUtils.clamp((behind ? (v.x > 0 ? 90 : innerWidth - 90) : x) + ox, 90, innerWidth - 90) + 'px';
    item.el.style.top = ((behind ? innerHeight * 0.35 : y) + oy) + 'px';
  }

  update() {
    for (const i of this.live) {
      if (i.getPos) i.pos.copy(i.getPos());
      this._place(i);
    }
  }
}
