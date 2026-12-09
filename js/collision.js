// Simple top-down collision: the player is a circle, furniture and walls are
// axis-aligned boxes on the floor plane (x/z). The circle slides along edges.
import * as THREE from '../lib/three.module.js';

export class CollisionWorld {
  constructor() {
    this.boxes = []; // { minX, maxX, minZ, maxZ, height, name }
  }

  addBox(minX, maxX, minZ, maxZ, height = 3, name = '') {
    this.boxes.push({ minX, maxX, minZ, maxZ, height, name });
  }

  // Collider from a placed object's bounding box. `pad` shrinks (+) or grows (-) it.
  addObject(obj, pad = 0.02, name = obj.name) {
    obj.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(obj);
    this.addBox(b.min.x + pad, b.max.x - pad, b.min.z + pad, b.max.z - pad, b.max.y, name);
    return b;
  }

  // Push a circle (x, z, r) out of every box. Returns info about the hardest hit.
  resolve(pos, r) {
    let hit = null;
    for (let iter = 0; iter < 3; iter++) {
      let any = false;
      for (const b of this.boxes) {
        const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        let dx = pos.x - cx, dz = pos.z - cz;
        let d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        let nx, nz, push;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          nx = dx / d; nz = dz / d; push = r - d;
        } else {
          // centre is inside the box: leave by the shortest side
          const l = pos.x - b.minX, rr = b.maxX - pos.x, t = pos.z - b.minZ, bt = b.maxZ - pos.z;
          const m = Math.min(l, rr, t, bt);
          if (m === l) { nx = -1; nz = 0; push = l + r; }
          else if (m === rr) { nx = 1; nz = 0; push = rr + r; }
          else if (m === t) { nx = 0; nz = -1; push = t + r; }
          else { nx = 0; nz = 1; push = bt + r; }
        }
        pos.x += nx * push; pos.z += nz * push;
        if (!hit || push > hit.push) hit = { nx, nz, push, name: b.name };
        any = true;
      }
      if (!any) break;
    }
    return hit;
  }

  // Distance along a ray (in 3D) to the nearest box taller than minHeight; used to stop the camera clipping.
  rayDistance(origin, dir, maxDist, minHeight = 1.5) {
    let best = maxDist;
    const ray = new THREE.Ray(origin, dir);
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    for (const b of this.boxes) {
      if (b.height < minHeight || b.name === 'wall') continue;
      box.min.set(b.minX, 0, b.minZ); box.max.set(b.maxX, b.height, b.maxZ);
      if (box.containsPoint(origin)) continue;
      if (ray.intersectBox(box, p)) {
        const d = p.distanceTo(origin);
        if (d < best) best = d;
      }
    }
    return best;
  }
}
