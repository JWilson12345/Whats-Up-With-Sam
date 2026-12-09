// Keyboard, mouse-drag look, and touch (joystick + drag to look).
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.move = { x: 0, y: 0 };      // -1..1, y = forward
    this.lookDelta = { x: 0, y: 0 }; // pixels since last frame
    this.run = false;
    this.turn = 0;
    this.interactPressed = false;
    this.touch = false;
    this.onKey = null;               // optional hook for one-off keys (H, M…)

    // keyboard
    addEventListener('keydown', e => {
      if (e.repeat) { return; }
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return; // typing answers, not playing
      this.keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Enter') this.interactPressed = true;
      if (this.onKey) this.onKey(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());

    // mouse drag to look
    let dragging = false, lx = 0, ly = 0;
    canvas.addEventListener('mousedown', e => { dragging = true; lx = e.clientX; ly = e.clientY; });
    addEventListener('mouseup', () => { dragging = false; });
    addEventListener('mousemove', e => {
      if (!dragging) return;
      this.lookDelta.x += e.clientX - lx; this.lookDelta.y += e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    // touch: joystick
    const joy = document.getElementById('joy');
    const knob = document.getElementById('knob');
    let joyId = null, jcx = 0, jcy = 0;
    const R = 50;
    const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
    joy.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.changedTouches[0];
      joyId = t.identifier;
      const r = joy.getBoundingClientRect(); jcx = r.left + r.width / 2; jcy = r.top + r.height / 2;
      this._joyMove(t.clientX - jcx, t.clientY - jcy, R, setKnob);
    }, { passive: false });

    // touch: drag anywhere else to look
    let lookId = null, tlx = 0, tly = 0;
    canvas.addEventListener('touchstart', e => {
      this.setTouch(true);
      for (const t of e.changedTouches) {
        if (lookId === null) { lookId = t.identifier; tlx = t.clientX; tly = t.clientY; }
      }
      e.preventDefault();
    }, { passive: false });

    addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) this._joyMove(t.clientX - jcx, t.clientY - jcy, R, setKnob);
        else if (t.identifier === lookId) {
          this.lookDelta.x += (t.clientX - tlx) * 1.4; this.lookDelta.y += (t.clientY - tly) * 1.4;
          tlx = t.clientX; tly = t.clientY;
        }
      }
    }, { passive: false });
    const end = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) { joyId = null; this.joy = null; setKnob(0, 0); }
        if (t.identifier === lookId) lookId = null;
      }
    };
    addEventListener('touchend', end);
    addEventListener('touchcancel', end);

    // mobile interact button
    const act = document.getElementById('actBtn');
    act.addEventListener('touchstart', e => { e.preventDefault(); this.interactPressed = true; }, { passive: false });
    act.addEventListener('click', () => { this.interactPressed = true; });

    if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) this.setTouch(true);
  }

  setTouch(on) {
    if (this.touch === on) return;
    this.touch = on;
    document.body.classList.toggle('touch', on);
  }

  _joyMove(dx, dy, R, setKnob) {
    const d = Math.hypot(dx, dy);
    const k = d > R ? R / d : 1;
    dx *= k; dy *= k;
    setKnob(dx, dy);
    this.joy = { x: dx / R, y: -dy / R };
  }

  // Called once per frame by the game.
  update() {
    let x = 0, y = 0;
    const k = this.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    if (k.has('KeyA')) x -= 1;
    if (k.has('KeyD')) x += 1;
    this.turn = (k.has('ArrowLeft') ? -1 : 0) + (k.has('ArrowRight') ? 1 : 0); // arrow keys turn the camera
    this.run = k.has('ShiftLeft') || k.has('ShiftRight');
    if (this.joy) {
      const m = Math.hypot(this.joy.x, this.joy.y);
      if (m > 0.12) { x = this.joy.x; y = this.joy.y; this.run = m > 0.92; }
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    this.move.x = x; this.move.y = y;
  }

  consumeLook() {
    const d = { ...this.lookDelta };
    if (d.x || d.y) this.lastLook = performance.now();
    this.lookDelta.x = this.lookDelta.y = 0; return d;
  }
  consumeInteract() { const p = this.interactPressed; this.interactPressed = false; return p; }
}
