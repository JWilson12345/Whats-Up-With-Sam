// Sam (the student): movement, collisions, walk/typing animation, stress
// expressions, carrying things, and the follow camera.
import * as THREE from '../lib/three.module.js';
import { toonify } from './assets.js';
import { ROOM } from './room.js';

const WALK = 2.4, RUN = 4.3, RADIUS = 0.3;
const CAM_DIST = 3.3, CAM_MIN = 1.0, TARGET_H = 1.35;
const WALL_MARGIN = 0.4;  // the camera aims to stay this far inside the walls/ceiling (and never closer than 0.08)

export class Player {
  constructor(scene, assets, world, camera, audio) {
    this.world = world; this.camera = camera; this.audio = audio;
    this.root = toonify(assets.models.student.clone(true), assets.textures.toon_ramp);
    scene.add(this.root);

    const part = n => this.root.getObjectByName(n);
    this.parts = {
      body: part('Body'), head: part('Head'), armL: part('ArmL'), armR: part('ArmR'), legL: part('LegL'), legR: part('LegR'),
      browL: part('BrowL'), browR: part('BrowR'), mouth: part('Mouth'), pupilL: part('PupilL'), pupilR: part('PupilR'),
    };
    this.parts.mouthBaseY = this.parts.mouth.position.y;

    // soft round shadow under the feet
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9),
      new THREE.MeshBasicMaterial({ map: assets.textures.shadow_blob, transparent: true, depthWrite: false, opacity: 0.55 }));
    blob.material.userData.outlineParameters = { visible: false };
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012;
    scene.add(blob); this.blob = blob;

    // sweat drops (cartoon stress)
    const dropMat = new THREE.MeshToonMaterial({ color: 0x7fd3ff, gradientMap: assets.textures.toon_ramp });
    this.drops = [-1, 1].map((side, i) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), dropMat);
      d.scale.set(0.8, 1.3, 0.8);
      d.userData.side = side; d.userData.t = i * 0.5;
      d.visible = false;
      this.parts.head.add(d);
      return d;
    });
    // scribble cloud over the head when it all gets too much
    const scrib = new THREE.Mesh(new THREE.TorusKnotGeometry(0.09, 0.014, 64, 6, 3, 7),
      new THREE.MeshBasicMaterial({ color: 0x2a2430 }));
    scrib.material.userData.outlineParameters = { visible: false };
    scrib.position.set(0, 0.7, 0); scrib.visible = false;
    this.parts.head.add(scrib); this.scribble = scrib;

    // hand anchor for carried items
    this.hand = new THREE.Group();
    this.hand.position.set(0, -0.5, 0.06);
    this.parts.armR.add(this.hand);
    this.carrying = null;

    this.size = 1;        // shrinks when Sam wants to disappear (scenario 2)
    this.pose = null;     // fixed pose, e.g. lying in bed: { x, y, z, rx, ry, rz }
    // the hoodie material, so outfits can be changed
    this.root.traverse(o => { if (o.isMesh && o.material.name === 'hoodie') this.hoodieMat = o.material; if (o.isMesh && o.material.name === 'jeans') this.jeansMat = o.material; });
    this.outfitBase = { top: this.hoodieMat.color.getHex(), legs: this.jeansMat.color.getHex() };
    this.stress = 0;      // 0..1, drives face, sweat, shaking
    this.happy = 0;       // 0..1, big smile
    this.mode = 'walk';   // 'walk' | 'type' | 'frozen'
    this.reset(new THREE.Vector3(0.2, 0, 0.9), 2.2, -0.94);
  }

  // put Sam somewhere and point the camera behind them
  reset(pos, facing, yaw, pitch = 0.36) {
    this.root.position.copy(pos);
    this.facing = facing; this.yaw = yaw; this.pitch = pitch;
    this.extraScale = null; this.camDist = CAM_DIST; this.flatSm = null; this.curPitch = pitch; this.peekYaw = 0; this.peekPitch = 0; this.turnVel = 0;
    this._camTgt = null; this.ovW = 0; this._ovPos = null; this.dSm = CAM_DIST;
    this.speed = 0; this.phase = 0; this.lastStep = 0; this.bumpCooldown = 0; this.squash = 0;
    this.vel = new THREE.Vector2();
    this.mode = 'walk';
    this.camOverride = null; this.shake = 0; this.speedMul = 1; this.collapseT = 0; this.pose = null;
    if (this.debris || this.exploded) this.clearDebris();
    this.root.rotation.set(0, facing, 0); this.root.position.y = 0;
  }

  faceTowards(x, z) { this.targetFacing = Math.atan2(x - this.root.position.x, z - this.root.position.z); }

  carry(obj) {
    this.carrying = obj;
    obj.removeFromParent();
    obj.position.set(0, 0, 0); obj.rotation.set(-Math.PI / 2, 0, 0); obj.scale.setScalar(1.6);
    this.hand.add(obj);
  }
  drop() { const o = this.carrying; this.carrying = null; if (o) o.removeFromParent(); return o; }

  update(dt, input) {
    // Steering: A/D (or joystick left/right) turn Sam, W/S walk forwards/backwards,
    // and the camera swings round to stay behind Sam. Dragging the mouse lets you
    // peek around; the camera springs back behind Sam a moment later.
    // Original controls: drag the mouse (or a finger) to turn the camera, arrow keys turn it
    // too, and WASD / the joystick move Sam in that direction straight away.
    const look = input.consumeLook();
    this.yaw -= look.x * 0.005 + input.turn * dt * 2.2;
    this.pitch = THREE.MathUtils.clamp(this.pitch + look.y * 0.004, -0.1, 1.05);

    const canMove = this.mode === 'walk';
    const mv = canMove ? input.move : { x: 0, y: 0 };
    const mul = this.speedMul ?? 1;
    const mag = Math.min(1, Math.hypot(mv.x, mv.y));
    const target = mag * (input.run ? RUN : WALK) * mul;
    this.speed = THREE.MathUtils.damp(this.speed, target, 10, dt);

    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const fx = -sin, fz = -cos, rx = cos, rz = -sin;      // forward = away from the camera
    let dx = fx * mv.y + rx * mv.x, dz = fz * mv.y + rz * mv.x;
    const dl = Math.hypot(dx, dz);
    if (dl > 0.001) {
      dx /= dl; dz /= dl;
      this.vel.set(dx, dz);
      this.targetFacing = Math.atan2(dx, dz);
    }
    if (this.targetFacing !== undefined) {
      let diff = this.targetFacing - this.facing;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.facing += diff * Math.min(1, dt * 12);
    }
    const back = false;

    const pos = this.root.position;
    const step = this.speed * dt;
    if (step > 0.0001) {
      pos.x += this.vel.x * step; pos.z += this.vel.y * step;
      const hit = this.world.resolve(pos, RADIUS);
      if (hit && hit.name !== 'wall') {
        const into = -(this.vel.x * hit.nx + this.vel.y * hit.nz);
        if (into > 0.8 && this.speed > 1.6 && this.bumpCooldown <= 0) {
          this.audio.play('bump', { volume: 0.5, rate: 0.9 + Math.random() * 0.2 });
          this.squash = 1; this.bumpCooldown = 0.9;
        }
      }
    }
    this.bumpCooldown -= dt;
    this.walkingBack = back && this.speed > 0.15;

    this._animate(dt);
    this._updateDebris(dt);
    this._camera(dt);
    if (this.exploded) this.root.visible = false;
  }

  // Sam drops to the floor (end of the night). Returns when the fall is done.
  collapse() {
    this.mode = 'collapsed';
    this.collapseT = 0; this.collapseStart = performance.now();
    return new Promise(r => { this._collapseDone = r; });
  }

  _animate(dt) {
    const p = this.parts, t = performance.now() / 1000;
    const moving = this.speed > 0.15;
    const gait = this.speed / RUN;
    this.phase += dt * (5 + this.speed * 2.6) * (moving ? 1 : 0);
    const swing = Math.sin(this.phase) * Math.min(1, this.speed / WALK) * (0.55 + gait * 0.35);
    p.legL.rotation.x = swing; p.legR.rotation.x = -swing;

    if (this.mode === 'type') {
      // arms out to the keyboard, fingers going
      p.armL.rotation.x = -1.25 + Math.sin(t * 22) * 0.06;
      p.armR.rotation.x = -1.25 + Math.sin(t * 22 + 1.7) * 0.06;
      p.armL.rotation.z = 0.15; p.armR.rotation.z = -0.15;
      p.head.rotation.x = 0.12;
    } else {
      p.armL.rotation.x = -swing * 0.9;
      p.armR.rotation.x = this.carrying ? -0.9 : swing * 0.9;
      p.armL.rotation.z = -0.08; p.armR.rotation.z = 0.08;
      p.head.rotation.x = 0;
    }
    const s = this.stress;
    const bob = moving ? Math.abs(Math.sin(this.phase)) * 0.05 * (0.6 + gait) : Math.sin(t * (2 + s * 6)) * (0.008 + s * 0.01);
    p.body.position.y = bob;
    // shaking when stressed
    p.body.position.x = s > 0.55 ? Math.sin(t * 61) * 0.012 * (s - 0.55) * 4 : 0;
    p.body.rotation.x = gait * 0.12 + (this.mode === 'type' ? 0.08 : 0);
    p.head.rotation.y = this.mode === 'walk' && !moving ? Math.sin(t * 0.7) * 0.25 * (1 - s) + (s > 0.6 ? Math.sin(t * 9) * 0.08 : 0) : 0;

    // face: worried brows, open mouth, darting eyes / big smile
    const h = this.happy;
    p.browL.rotation.z = 0.45 * s - 0.15 * h;
    p.browR.rotation.z = -0.45 * s + 0.15 * h;
    p.browL.position.y = p.browR.position.y = 0.32 + 0.025 * s;
    p.mouth.scale.set(1 - 0.45 * s + 0.6 * h, 1 + 2.2 * s + 0.6 * h, 1);
    p.mouth.position.y = this.parts.mouthBaseY - 0.01 * s;
    const dart = s > 0.5 ? Math.sin(t * 7) * 0.015 : 0;
    p.pupilL.position.x = -0.09 + dart; p.pupilR.position.x = 0.09 + dart;

    // sweat
    for (const d of this.drops) {
      d.visible = s > 0.45;
      if (!d.visible) continue;
      d.userData.t = (d.userData.t + dt * (0.6 + s)) % 1;
      const k = d.userData.t;
      d.position.set(d.userData.side * 0.23, 0.36 - k * 0.3, 0.06);
      d.scale.setScalar(0.6 + 0.5 * Math.sin(k * Math.PI));
    }
    this.scribble.visible = s > 0.82;
    if (this.scribble.visible) { this.scribble.rotation.y += dt * 4; this.scribble.rotation.z = Math.sin(t * 5) * 0.3; }

    if (this.walkingBack) { p.legL.rotation.x *= -1; p.legR.rotation.x *= -1; }
    // collapsing: knees buckle, then Sam topples over sideways onto the floor
    if (this.mode === 'collapsed') {
      this.collapseT = Math.min(1.6, (performance.now() - this.collapseStart) / 1000); // real time, so it's the same speed on any computer
      const k1 = Math.min(1, this.collapseT / 0.5), k2 = THREE.MathUtils.smoothstep(this.collapseT, 0.45, 1.05);
      p.legL.rotation.x = p.legR.rotation.x = -0.9 * k1 * (1 - k2);
      p.body.position.y = -0.25 * k1 * (1 - k2) - 0.55 * k2;
      p.body.rotation.x = 0.4 * k1;
      p.armL.rotation.x = p.armR.rotation.x = -0.6 * k1;
      this.root.rotation.z = -1.45 * k2;
      this.root.position.y = 0.32 * k2;
      p.head.rotation.y = 0;
      if (this.collapseT >= 1.05 && this._collapseDone) {
        this.audio.play('thud', { volume: 1 });
        const r = this._collapseDone; this._collapseDone = null; r();
      }
    } else { this.root.rotation.z = 0; this.root.position.y = 0; }
    if (this.pose) {
      const q = this.pose;
      this.root.position.set(q.x, q.y, q.z); this.root.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0, 'YXZ');
    } else if (this.root.rotation.order !== 'XYZ') this.root.rotation.order = 'XYZ';

    this.squash = Math.max(0, this.squash - dt * 4);
    const sq = Math.sin(this.squash * Math.PI) * 0.12;
    const sz = this.size;
    const ex = this.extraScale;   // cartoon squash/stretch from a scenario (e.g. flattened in scenario 6)
    this.root.scale.set((1 + sq) * sz * (ex ? ex.x : 1), (1 - sq) * sz * (ex ? ex.y : 1), (1 + sq) * sz * (ex ? ex.z : 1));
    if (!this.pose) this.root.rotation.y = this.facing;
    this.blob.position.x = this.root.position.x; this.blob.position.z = this.root.position.z;
    this.blob.scale.setScalar(this.size); this.blob.visible = !this.pose && !this.exploded;
  }

  // How far the camera can sit from `tgt` along `dir` before it would touch a wall,
  // the ceiling, the floor or a tall piece of furniture.
  _roomLimit(tgt, dir, furniture = true, margin = WALL_MARGIN) {
    const hx = ROOM.w / 2 - margin, hz = ROOM.d / 2 - margin;
    let d = CAM_DIST;
    if (dir.x > 1e-4) d = Math.min(d, (hx - tgt.x) / dir.x); else if (dir.x < -1e-4) d = Math.min(d, (-hx - tgt.x) / dir.x);
    if (dir.z > 1e-4) d = Math.min(d, (hz - tgt.z) / dir.z); else if (dir.z < -1e-4) d = Math.min(d, (-hz - tgt.z) / dir.z);
    if (dir.y > 1e-4) d = Math.min(d, (ROOM.h - margin - tgt.y) / dir.y); else if (dir.y < -1e-4) d = Math.min(d, (0.3 - tgt.y) / dir.y);
    if (furniture) d = Math.min(d, this.world.rayDistance(tgt, dir, d, 1.6) - 0.2);
    return Math.max(0.3, d);
  }

  // Smooth "spring arm" camera: it trails behind Sam, eases round as Sam turns,
  // glides in when something is in the way and glides back out afterwards.
  _camera(dt) {
    const k = rate => 1 - Math.exp(-rate * dt);           // frame-rate independent smoothing
    const pos = this.root.position;

    // 1. smoothed point to look at (ignores tiny collision nudges and bobbing)
    if (!this._camTgt) this._camTgt = new THREE.Vector3(pos.x, TARGET_H, pos.z);
    this._camTgt.y += (TARGET_H * (0.45 + 0.55 * this.size) - this._camTgt.y) * k(6);
    this._camTgt.x += (pos.x - this._camTgt.x) * k(20);
    this._camTgt.z += (pos.z - this._camTgt.z) * k(20);
    const tgt = this._camTgt;

    // 2. the camera angle is whatever the player has dragged it to (no automatic turning)

    // 3. when the arm is squashed (back to a wall) tilt up a little so the view stays open
    // (only walls and furniture behind Sam count: the ceiling shortening the arm must not tilt the
    // camera up, or the tilt shortens the arm more and the camera locks in close and steep)
    const flatDir = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const need = CAM_DIST * Math.cos(this.pitch);
    const flatRoom = this._roomLimit(tgt, flatDir, true);
    this.flatSm = this.flatSm ?? flatRoom;
    this.flatSm += (flatRoom - this.flatSm) * k(flatRoom < this.flatSm ? 9 : 3.5);
    const squash = THREE.MathUtils.clamp((need - this.flatSm) / Math.max(0.5, need - CAM_MIN), 0, 1);
    const wantPitch = this.pitch + squash * 0.35;
    this.curPitch = this.curPitch ?? wantPitch;
    this.curPitch += (THREE.MathUtils.clamp(wantPitch, -0.15, 1.15) - this.curPitch) * k(4);
    const cp = this.curPitch;
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(cp), Math.sin(cp), Math.cos(this.yaw) * Math.cos(cp));

    // 4. arm length: glide in quickly, glide out slowly, never jump
    // walls/ceiling move smoothly as Sam walks, so they can be a hard limit; furniture can
    // pop into the way suddenly, so it only ever pulls the camera in gently
    // soft target keeps 0.4 m off the walls; the hard limit (0.1 m off the actual walls)
    // changes smoothly as Sam moves, so being held by it never makes the camera jump
    const limit = Math.max(CAM_MIN, this._roomLimit(tgt, dir, true));
    const hardLimit = this._roomLimit(tgt, dir, false, 0.1);
    this.camDist += (limit - this.camDist) * k(limit < this.camDist ? 9 : 3.5);
    // smooth the final length too; the 0.4 m wall margin gives it room to glide without touching
    this.dSm = this.dSm ?? this.camDist;
    this.dSm += (Math.min(this.camDist, hardLimit) - this.dSm) * k(14);
    const d = Math.min(this.dSm, hardLimit);

    const follow = tgt.clone().addScaledVector(dir, d);
    const followLook = tgt;

    // 5. blend smoothly to/from a fixed shot (typing close-up, the collapse)
    this.ovW = this.ovW ?? 0;
    if (this.camOverride) { this._ovPos = this.camOverride.pos.clone(); this._ovLook = this.camOverride.look.clone(); }
    this.ovW += ((this.camOverride ? 1 : 0) - this.ovW) * k(this.camOverride ? (this.camOverride.speed || 3) : 3);
    const w = THREE.MathUtils.smoothstep(this.ovW, 0, 1);
    const cam = this.camera.position;
    if (w > 0.001 && this._ovPos) {
      cam.copy(follow).lerp(this._ovPos, w);
      this._look = (this._look || new THREE.Vector3()).copy(followLook).lerp(this._ovLook, w);
    } else {
      cam.copy(follow);
      this._look = (this._look || new THREE.Vector3()).copy(followLook);
    }
    // safety net: never outside the room
    cam.x = THREE.MathUtils.clamp(cam.x, -ROOM.w / 2 + 0.08, ROOM.w / 2 - 0.08);
    cam.z = THREE.MathUtils.clamp(cam.z, -ROOM.d / 2 + 0.08, ROOM.d / 2 - 0.08);
    cam.y = THREE.MathUtils.clamp(cam.y, 0.3, ROOM.h - 0.08);
    this._shake();
    this.camera.lookAt(this._look);

    // hide Sam only if the camera is practically inside them
    const close = w < 0.5 && cam.distanceTo(new THREE.Vector3(pos.x, TARGET_H, pos.z)) < 0.75;
    if (close !== this._faded) { this._faded = close; this.root.visible = !close; }
  }

  // Cartoon explosion: Sam's blocky body parts fly off and bounce round the room.
  // (The real character is hidden and copies of its pieces are thrown, so it can be reset.)
  explode() {
    const scene = this.root.parent;
    this.root.updateMatrixWorld(true);
    const centre = new THREE.Vector3(); this.root.getWorldPosition(centre); centre.y += 0.35;
    this.debris = [];
    this.root.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      if (this.drops.includes(o) || o === this.scribble) return;
      const piece = new THREE.Mesh(o.geometry, o.material);
      o.matrixWorld.decompose(piece.position, piece.quaternion, piece.scale);
      piece.castShadow = true;
      const out = piece.position.clone().sub(centre); out.y = 0;
      if (out.lengthSq() < 1e-4) out.set(Math.random() - 0.5, 0, Math.random() - 0.5);
      out.normalize();
      const power = 2.5 + Math.random() * 3.5;
      piece.userData.vel = new THREE.Vector3(out.x * power, 3 + Math.random() * 4.5, out.z * power);
      piece.userData.spin = new THREE.Vector3((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18);
      scene.add(piece);
      this.debris.push(piece);
    });
    this.root.visible = false; this.blob.visible = false;
    this.exploded = true;
  }

  _updateDebris(dt) {
    if (!this.debris) return;
    const hx = ROOM.w / 2 - 0.08, hz = ROOM.d / 2 - 0.08;
    for (const p of this.debris) {
      const v = p.userData.vel, s = p.userData.spin;
      v.y -= 9.8 * dt;
      p.position.addScaledVector(v, dt);
      p.rotation.x += s.x * dt; p.rotation.y += s.y * dt; p.rotation.z += s.z * dt;
      if (p.position.y < 0.04) { p.position.y = 0.04; v.y = Math.abs(v.y) * 0.38; v.x *= 0.72; v.z *= 0.72; s.multiplyScalar(0.6); }
      if (p.position.y > ROOM.h - 0.05) { p.position.y = ROOM.h - 0.05; v.y = -Math.abs(v.y) * 0.4; }
      if (Math.abs(p.position.x) > hx) { p.position.x = Math.sign(p.position.x) * hx; v.x *= -0.5; }
      if (Math.abs(p.position.z) > hz) { p.position.z = Math.sign(p.position.z) * hz; v.z *= -0.5; }
    }
  }

  clearDebris() {
    if (this.debris) for (const p of this.debris) p.removeFromParent();
    this.debris = null; this.exploded = false;
    this.root.visible = true; this.blob.visible = true;
  }

  // camera shake when everything gets too much (shake = 0..1, set by the level)
  _shake() {
    const k = this.shake || 0;
    if (k <= 0) return;
    const t = performance.now() / 1000;
    this.camera.position.x += (Math.sin(t * 37) + Math.sin(t * 71)) * 0.012 * k;
    this.camera.position.y += (Math.sin(t * 43) + Math.sin(t * 89)) * 0.012 * k;
  }

  // change Sam's clothes (colours); no arguments = back to the normal hoodie and jeans
  setOutfit(top, legs) {
    this.hoodieMat.color.setHex(top ?? this.outfitBase.top);
    this.jeansMat.color.setHex(legs ?? this.outfitBase.legs);
  }

  get position() { return this.root.position; }
}
