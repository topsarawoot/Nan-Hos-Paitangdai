// เดินบนแผนที่: กล้องตามหลังตัวละครบนฉาก 3 มิติเดียวกับแผนที่ทั้งโรงพยาบาล ใช้กับเส้นทางที่มีช่วงนอกอาคาร
// ตอนนี้ตัวละครเดินจำลองตามเส้นทาง เมื่อมี GPS ให้เรียก Stroll.at(ระยะบนเส้นทาง) แทนการนับเวลา
// เดินผ่านในตึก ตึกจะโปร่งใสให้เห็นตัวละคร ไม่ได้ทำภายในเป็น 3 มิติ
const Stroll = (() => {
  const $ = id => document.getElementById(id), A = () => window.app, G = () => Campus.stage, still = matchMedia('(prefers-reduced-motion: reduce)');
  let W = null; // สถานะของการเดินรอบนี้
  const lam = o => new THREE.MeshLambertMaterial({ flatShading: false, ...o }), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turnOf = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  /* ---------- ช่วงของเส้นทางที่เดินบนแผนที่ได้: ชั้น 1 ต่อเนื่อง และมีทางนอกตึกอย่างน้อย 12 เมตร ---------- */
  const open = e => { const b = k => A().bld(A().node(k).building); return e.outdoor || [e.from, e.to].some(k => b(k).hidden || b(k).walkway); };
  function run(steps) {
    let best = null, cur = null; for (const s of [...(steps || []), null]) { const ok = s && s.kind === 'walk' && A().node(s.from).floor === 1 && A().node(s.to).floor === 1; if (ok) { cur ||= { steps: [], out: 0 }; cur.steps.push(s); for (const e of s.edges) if (open(e)) cur.out += e.distance_m; } else if (cur) { if (cur.out >= 12 && (!best || cur.out > best.out)) best = cur; cur = null; } }
    return best && best.steps;
  }

  /* ---------- เส้นบนพื้น ---------- */
  function sample(pts) { // มุมเลี้ยวมนเล็กน้อย กล้องจะได้ไม่กระตุก
    const S = [], mark = [0], put = (x, z) => { const l = S[S.length - 1]; if (!l) S.push([x, z, 0]); else { const d = Math.hypot(x - l[0], z - l[1]); if (d > .01) S.push([x, z, l[2] + d]); } }, line = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / .5)); for (let i = 0; i <= k; i++) put(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k); };
    let from = pts[0]; for (let i = 1; i < pts.length; i++) {
      const c = pts[i], nx = pts[i + 1], L1 = Math.hypot(c[0] - pts[i - 1][0], c[1] - pts[i - 1][1]); if (!nx) { line(from, c); mark.push(S[S.length - 1][2]); break; }
      const L2 = Math.hypot(nx[0] - c[0], nx[1] - c[1]), r = Math.min(3, L1 / 2, L2 / 2), a = [c[0] + (pts[i - 1][0] - c[0]) * r / L1, c[1] + (pts[i - 1][1] - c[1]) * r / L1], b = [c[0] + (nx[0] - c[0]) * r / L2, c[1] + (nx[1] - c[1]) * r / L2];
      line(from, a); for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; put(u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]); if (k === 4) mark.push(S[S.length - 1][2]); } from = b;
    }
    // เลื่อนเส้นเข้ากลางทางเชื่อมที่เดินอยู่ จุดในแผนที่ปัดเป็นเมตรเต็ม จึงชิดขอบได้
    const near = S.map((p, i) => { const q = S[Math.min(S.length - 1, i + 1)], o = S[Math.max(0, i - 1)], alongX = Math.abs(q[0] - o[0]) > Math.abs(q[1] - o[1]), l = (A().map.links || []).find(l => (l[2] > l[3]) === alongX && p[0] > l[0] - 1 && p[0] < l[0] + l[2] + 1 && p[1] > l[1] - 1 && p[1] < l[1] + l[3] + 1); return l ? alongX ? [0, l[1] + l[3] / 2 - p[1]] : [l[0] + l[2] / 2 - p[0], 0] : [0, 0]; }), R = 9;
    const T = S.map((p, i) => { let a = 0, b = 0, k = 0; for (let j = Math.max(0, i - R); j <= Math.min(S.length - 1, i + R); j++) { a += near[j][0]; b += near[j][1]; k++; } const e = Math.min(1, i / R, (S.length - 1 - i) / R); return [p[0] + a / k * e, p[1] + b / k * e, p[2]]; });
    return { S: T, mark, len: S[S.length - 1][2] };
  }
  const at = d => { const S = W.S; let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; S[m][2] <= d ? lo = m : hi = m; } const a = S[lo], b = S[hi], k = clamp((d - a[2]) / (b[2] - a[2] || 1), 0, 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, lo]; };
  function ribbon(S) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#7d3f9f'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#fff'; x.fillRect(0, 0, 5, 128); x.fillRect(59, 0, 5, 128); x.strokeStyle = '#f2cf1c'; x.lineWidth = 13; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); x.moveTo(16, 76); x.lineTo(32, 48); x.lineTo(48, 76); x.stroke();
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; const pos = [], uv = [], ix = [];
    S.forEach((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * 1.35, nz = (b[0] - a[0]) / L * 1.35; pos.push(p[0] - nx, .38, p[1] - nz, p[0] + nx, .38, p[1] + nz); uv.push(0, p[2] / 5, 1, p[2] / 5); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.renderOrder = 5; return m;
  }

  /* ---------- ตัวละคร: คนเดินใส่งอบ เสื้อม่วงคาดลายทอง ออกแบบเอง ---------- */
  function person(wheel) {
    const g = new THREE.Group(), add = (geo, c, x, y, z, to = g) => { const m = new THREE.Mesh(geo, lam({ color: c })); m.position.set(x, y, z); to.add(m); return m; }, skin = '#d9a07a', P = { g };
    const limb = (x, y, len, r, c, tip) => { const j = new THREE.Group(); j.position.set(x, y, 0); add(new THREE.CapsuleGeometry(r, len, 4, 10), c, 0, -len / 2, 0, j); if (tip) add(new THREE.SphereGeometry(r * 1.15, 10, 8), tip, 0, -len - r * .4, tip === '#fff' ? r * .5 : 0, j); g.add(j); return j; };
    const top = wheel ? -.42 : 0; // นั่งรถเข็น ตัวต่ำลง
    const body = add(new THREE.CylinderGeometry(.2, .29, .62, 16), '#7d3f9f', 0, 1.12 + top, 0); for (const [y, c, h] of [[.96, '#f2cf1c', .07], [1.05, '#c79ad9', .035]]) add(new THREE.CylinderGeometry(.277 - (y - .9) * .1, .285 - (y - .9) * .1, h, 16), c, 0, y + top, 0);
    add(new THREE.SphereGeometry(.21, 18, 14), skin, 0, 1.62 + top, 0); add(new THREE.SphereGeometry(.222, 18, 12, 0, Math.PI * 2, 0, Math.PI * .56), '#3a2430', 0, 1.64 + top, -.02);
    const hat = new THREE.Group(); hat.position.set(0, 1.76 + top, 0); hat.rotation.x = .08; g.add(hat); add(new THREE.CylinderGeometry(.1, .43, .17, 22), '#e8c987', 0, .02, 0, hat); add(new THREE.CylinderGeometry(.135, .15, .11, 18), '#d9b36a', 0, .14, 0, hat); add(new THREE.CylinderGeometry(.151, .157, .035, 18), '#7d3f9f', 0, .1, 0, hat); // งอบ
    const bag = add(new THREE.BoxGeometry(.26, .3, .13), '#f2cf1c', 0, 1.18 + top, -.27); bag.geometry.computeBoundingBox(); add(new THREE.BoxGeometry(.12, .035, .02), '#fff', 0, 1.18 + top, -.342); add(new THREE.BoxGeometry(.035, .12, .02), '#fff', 0, 1.18 + top, -.342);
    P.la = limb(-.3, 1.36 + top, .38, .065, '#7d3f9f', skin); P.ra = limb(.3, 1.36 + top, .38, .065, '#7d3f9f', skin); P.ll = limb(-.12, .8 + top, .52, .085, '#3b2a56', '#fff'); P.rl = limb(.12, .8 + top, .52, .085, '#3b2a56', '#fff');
    if (wheel) { P.wheels = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * .38, .36, -.02); w.rotation.y = Math.PI / 2; add(new THREE.TorusGeometry(.34, .035, 8, 26), '#3a3340', 0, 0, 0, w); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(.66, .02, .02), '#c9c2d2', 0, 0, 0, w).rotation.z = i * Math.PI / 3; g.add(w); P.wheels.push(w); add(new THREE.TorusGeometry(.09, .03, 6, 14), '#3a3340', s * .25, .11, .55).rotation.y = Math.PI / 2; } add(new THREE.BoxGeometry(.6, .07, .52), '#4a4458', 0, .42, .04); add(new THREE.BoxGeometry(.58, .5, .06), '#4a4458', 0, .74, -.22); P.ll.rotation.x = P.rl.rotation.x = -1.35; P.la.rotation.x = P.ra.rotation.x = -.55; }
    g.scale.setScalar(2.1); return P;
  }
  const glow = (r0, r1, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 6; return m; };
  function pin() { // หมุดปลายทาง
    const g = new THREE.Group(), a = new THREE.Mesh(new THREE.SphereGeometry(1.7, 24, 18), lam({ color: '#f2cf1c', emissive: '#5a4500' })), b = new THREE.Mesh(new THREE.ConeGeometry(1.32, 3, 24), a.material), c = new THREE.Mesh(new THREE.SphereGeometry(.85, 18, 14), lam({ color: '#7d3f9f', emissive: '#2c1140' })), c2 = c.clone(); a.position.y = 4.3; b.rotation.x = Math.PI; b.position.y = 1.9; c.position.set(0, 4.45, 1.1); c2.position.set(0, 4.45, -1.1); g.add(a, b, c, c2); return g;
  }

  /* ---------- ฟ้า เมฆ และดอยรอบเมือง ---------- */
  function world(night) {
    const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'), k = x.createLinearGradient(0, 0, 0, 256); for (const [p, s] of night ? [[0, '#140f38'], [.3, '#33245f'], [.46, '#7a4c86'], [.505, '#c98a8a'], [1, '#c98a8a']] : [[0, '#5fa8e6'], [.3, '#a5d0f5'], [.46, '#e4f0fb'], [.505, '#f7eef6'], [1, '#f7eef6']]) k.addColorStop(p, s); x.fillStyle = k; x.fillRect(0, 0, 8, 256);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 24, 24), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; g.add(sky);
    const land = new THREE.Mesh(new THREE.CircleGeometry(1000, 64), lam({ color: night ? '#2f2747' : '#cfe0c2' })); land.rotation.x = -Math.PI / 2; land.position.y = -.5; g.add(land);
    const far = [new THREE.MeshBasicMaterial({ color: night ? '#54406f' : '#a9c6cf', fog: false }), new THREE.MeshBasicMaterial({ color: night ? '#3f2f5c' : '#8fb7a8', fog: false })]; for (let i = 0; i < 34; i++) { const near = i % 2, a = i / 34 * Math.PI * 2, R = near ? 560 : 700, h = (near ? 48 : 95) + (i * 53 % 17) * (near ? 2.4 : 4), m = new THREE.Mesh(new THREE.ConeGeometry(95 + (i * 31 % 40), h, 7), far[near]); m.position.set(Math.cos(a) * R, h / 2 - 4, Math.sin(a) * R); m.rotation.y = i; g.add(m); }
    const puff = lam({ color: night ? '#8d79b0' : '#ffffff', emissive: night ? '#241a40' : '#b9c4d2', transparent: true, opacity: .92, fog: false }), clouds = new THREE.Group(); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + .3, q = new THREE.Group(); for (const [dx, dy, s] of [[0, 0, 15], [17, -3, 11], [-16, -3, 12], [6, 5, 11]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), puff); m.position.set(dx, dy, 0); m.scale.y = .55; q.add(m); } q.position.set(Math.cos(a) * 430, 105 + i * 47 % 60, Math.sin(a) * 430); q.rotation.y = -a + Math.PI / 2; clouds.add(q); } g.add(clouds);
    return { g, sky, clouds };
  }

  /* ---------- ตึกและหลังคาที่บังตัวละคร ให้โปร่งใส ---------- */
  function groups() { const M = new Map(); for (const o of G().root.children) { const k = o.userData.b ? 'b' + o.userData.b : o.userData.l != null ? 'l' + o.userData.l : null; if (!k) continue; if (!M.has(k)) M.set(k, { o: [], v: 1, to: 1, m: new Set() }); const q = M.get(k); q.o.push(o); [].concat(o.material).forEach(m => q.m.add(m)); } for (const q of M.values()) q.keep = [...q.m].map(m => [m, m.transparent, m.opacity, m.depthWrite]); return M; }
  const ray = typeof THREE === 'undefined' ? null : new THREE.Raycaster(), v1 = ray && new THREE.Vector3(), v2 = ray && new THREE.Vector3();
  function hide(x, z) {
    for (const q of W.fade.values()) q.to = 1; const M = A().map;
    for (const b of M.buildings) if (!b.hidden && !b.future && !b.walkway && (b.blocks || [[...b.plates['*'][0], 0, 1]]).some(r => !r[4] && x > r[0] - 1 && x < r[0] + r[2] + 1 && z > r[1] - 1 && z < r[1] + r[3] + 1)) { const q = W.fade.get('b' + b.id); if (q) q.to = .1; W.inside = b; }
    for (const l of M.links || []) if (x > l[0] - 1.5 && x < l[0] + l[2] + 1.5 && z > l[1] - 1.5 && z < l[1] + l[3] + 1.5) { const q = W.fade.get(`l${l[0]},${l[1]}`); if (q) q.to = .26; }
    const s = Math.sin(W.face), c = Math.cos(W.face), seen = []; for (const o of G().root.children) if (o.userData.b || o.userData.l != null) seen.push(o);
    for (const [ax, ay, az] of [[0, 3.6, 0], [c * 2.2, 1.5, -s * 2.2], [-c * 2.2, 1.5, s * 2.2], [s * 9, .8, c * 9]]) { v1.set(x + ax, ay, z + az); v2.copy(G().cam.position).sub(v1); const L = v2.length(); ray.set(v1, v2.normalize()); ray.far = L; for (const h of ray.intersectObjects(seen, false)) { const o = h.object, k = o.userData.b ? 'b' + o.userData.b : 'l' + o.userData.l, q = W.fade.get(k); if (q) q.to = Math.min(q.to, k[0] === 'l' ? .2 : .13); } }
  }
  // ต้นไม้ที่บังตัวละครหดลง พ้นแล้วกลับมาเท่าเดิม
  function trim(k) {
    const c = G().cam.position, p = W.hero.g.position, dx = c.x - p.x, dz = c.z - p.z, L = dx * dx + dz * dz, m = new THREE.Matrix4(); let hit = false;
    for (const [i, q] of W.leaf.entries()) { const u = L ? clamp(((q.x - p.x) * dx + (q.z - p.z) * dz) / L, 0, 1.15) : 0, near = q.y < 4 && !W.above && Math.hypot(q.x - p.x - dx * u, q.z - p.z - dz * u) < 4.2; q.to = near ? .02 : 1; if (Math.abs(q.v - q.to) < .01) { if (q.v === q.to) continue; q.v = q.to; } else q.v += (q.to - q.v) * k; hit = true; W.trees.forEach((o, j) => { m.copy(q.m[j]); const e = m.elements; for (let a = 0; a < 11; a++) e[a] *= q.v; e[13] *= q.v; o.setMatrixAt(i, m); }); }
    if (hit) W.trees.forEach(o => { o.instanceMatrix.needsUpdate = true; });
  }
  function melt(k) { for (const q of W.fade.values()) { if (Math.abs(q.v - q.to) < .004) { if (q.v === q.to) continue; q.v = q.to; } else q.v += (q.to - q.v) * k; for (const [m, tr, op, dw] of q.keep) { const full = q.v > .995, see = full ? tr : true; if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; } m.opacity = op * q.v; m.depthWrite = full ? dw : false; } } }

  /* ---------- ทุกเฟรม ---------- */
  function tick(t, w, h) {
    const dt = Math.min(.05, (t - (W.t || t)) / 1000); W.t = t; const cam = G().cam;
    if (W.go && W.d < W.len) { W.d = Math.min(W.len, W.d + W.speed * dt * Math.min(1, .25 + (W.len - W.d) / 4)); W.stride += W.speed * dt; if (W.len - W.d < .12) { W.d = W.len; finish(); } }
    const [x, z, i] = at(W.d), [ax, az] = at(Math.min(W.len, W.d + 1.2)), [bx, bz] = at(Math.min(W.len, W.d + 9)), face = Math.hypot(ax - x, az - z) > .05 ? Math.atan2(ax - x, az - z) : W.face, look = Math.hypot(bx - x, bz - z) > .4 ? Math.atan2(bx - x, bz - z) : W.yaw + Math.PI;
    W.face += turnOf(W.face, face) * Math.min(1, dt * 9); const P = W.hero, on = A().map.links?.some(l => x > l[0] && x < l[0] + l[2] && z > l[1] && z < l[1] + l[3]) ? .3 : 0; W.y += (on - W.y) * Math.min(1, dt * 8);
    const a = W.stride * 1.55, run = W.go && W.d < W.len ? 1 : 0; W.sw += (run - W.sw) * Math.min(1, dt * 7); P.g.position.set(x, W.y + (P.wheels || still.matches ? 0 : Math.abs(Math.sin(a)) * .16 * W.sw), z); P.g.rotation.y = W.face;
    if (P.wheels) { for (const q of P.wheels) q.rotation.z = -W.stride / .72; P.la.rotation.x = -.55 + Math.sin(a) * .35 * W.sw; P.ra.rotation.x = P.la.rotation.x; } else { P.ll.rotation.x = Math.sin(a) * .75 * W.sw; P.rl.rotation.x = -P.ll.rotation.x; P.la.rotation.x = -P.ll.rotation.x * .8; P.ra.rotation.x = P.ll.rotation.x * .8; }
    W.ring.position.set(x, W.y + .44, z); W.cone.position.set(x, W.y + .43, z); W.cone.rotation.y = W.face; W.cone.children[0].visible = W.d < W.len; const pulse = still.matches ? .5 : t / 1800 % 1; W.wave.position.set(x, W.y + .42, z); W.wave.scale.setScalar(1 + pulse * 3.2); W.wave.material.opacity = .42 * (1 - pulse);
    W.path.geometry.setDrawRange(i * 6, Infinity); if (!still.matches) W.path.material.map.offset.y = -t / 1400 % 1; W.pin.position.y = .3 + (still.matches ? 0 : Math.sin(t / 420) * .45); W.pin.rotation.y = t / 1300; W.sky.g.position.set(x, 0, z); if (!still.matches) W.sky.clouds.rotation.y = t / 260000;
    // กล้อง: ตามหลังเสมอ ลากเพื่อหันดูรอบตัวได้ ปล่อยไว้สักครู่กลับมาตามหลังเอง
    if (!W.hold && t - W.touched > 2600) W.off += -W.off * Math.min(1, dt * 1.6); W.yaw += turnOf(W.yaw, look + Math.PI) * Math.min(1, dt * 1.9);
    const T = W.above ? 1 : 0; W.up += (T - W.up) * Math.min(1, dt * 3.2); const D = (W.zoom * (1 - W.up) + 105 * W.up) * (W.h / W.w > 1.2 ? 1 : .9), pitch = (.14 + clamp((W.zoom - 14) / 60, 0, 1) * .75 + W.tilt) * (1 - W.up) + 1.38 * W.up, yaw = W.yaw + W.off, cp = Math.cos(pitch), ty = W.y + 4.6 * (1 - W.up);
    W.w = w; W.h = h; cam.fov = 52; cam.aspect = w / h; cam.near = 1; cam.far = 2400; cam.setViewOffset(w, h, 0, h * (-.045 * (1 - W.up) - .02 * W.up), w, h); W.eye.set(x + Math.sin(yaw) * cp * D, Math.max(2.2, ty + Math.sin(pitch) * D), z + Math.cos(yaw) * cp * D); if (!W.cut) { cam.position.copy(W.eye); W.cut = true; } else cam.position.lerp(W.eye, Math.min(1, dt * 7)); cam.lookAt(x, ty, z); cam.updateMatrixWorld();
    if (t - (W.ht || 0) > 110) { W.ht = t; W.inside = null; hide(x, z); say(); } melt(Math.min(1, dt * 6)); trim(Math.min(1, dt * 6));
  }
  const ICON = { left: 'left', right: 'right', back: 'back', straight: 'straight', start: 'straight' };
  function say() { // บอกสิ่งที่ต้องทำถัดไป พร้อมระยะที่เหลือ
    let i = 1; while (i < W.mark.length - 1 && W.d > W.mark[i] - .4) i++; const last = i === W.mark.length - 1, m = Math.max(0, Math.round(W.mark[i] - W.d)), next = W.steps[i], end = A().node(W.steps[W.steps.length - 1].to), done = W.d >= W.len;
    const T = { left: L('เลี้ยวซ้าย', 'turn left'), right: L('เลี้ยวขวา', 'turn right'), back: L('กลับหลังหัน', 'turn around'), straight: L('เดินตรง\u2060ไป', 'go straight') };
    const main = done ? (W.more ? L('ถึงจุดเปลี่ยนชั้นแล้ว', 'You are at the lift or stairs') : L(`ถึง${end.name_th}แล้ว`, `Arrived at ${A().nm(end)}`)) : last ? L(`อีก ${m}\u00a0เมตร ถึง${end.short_th || end.name_th}`, `${m} m to ${A().sh(end)}`) : m < 3 ? L(`${T[next.turn] || T.straight}ตรงนี้`, `${(T[next.turn] || T.straight).replace(/^./, c => c.toUpperCase())} here`) : L(`อีก ${m}\u00a0เมตร ${T[next.turn] || T.straight}`, `In ${m} m, ${T[next.turn] || T.straight}`), dest = A().node(W.to);
    const sub = done ? (dest.up && dest.up !== dest.floor ? A().map.nodes.some(k => k.type === 'lift' && k.building === dest.building) ? L(`ขึ้นลิฟต์ไปชั้น\u00a0${dest.up} ${dest.name_th}`, `Take the lift to Floor\u00a0${dest.up} for ${A().nm(dest)}`) : L(`${dest.name_th}อยู่ชั้น\u00a0${dest.up} ของตึกนี้`, `${A().nm(dest)} is on Floor\u00a0${dest.up} of this building`) : W.more ? L('เปิดกล้อง AR เพื่อไปต่อในตึก', 'Open the AR camera to continue inside') : L('ถามเจ้าหน้าที่ตรงนั้นต่อได้', 'You can ask the staff there')) : W.inside ? L(`กำลังผ่าน${W.inside.short_th}`, `Passing through ${A().sh(W.inside)}`) : L(`ไป${dest.name_th}`, `To ${A().nm(dest)}`);
    const ic = done ? 'check' : last ? 'straight' : ICON[next.turn] || 'straight'; if (W.ic !== ic) { W.ic = ic; $('skTurn').innerHTML = ic === 'check' ? '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : A().ic(ic); }
    if ($('skSay').textContent !== main) $('skSay').textContent = main; if ($('skSub').textContent !== sub) $('skSub').textContent = sub; $('skBar').firstElementChild.style.width = `${(W.d / W.len * 100).toFixed(1)}%`;
    if (W.said !== i && !done) { W.said = i; A().speak(i === 1 ? W.steps[0].title : W.steps[i - 1].title); }
  }
  function finish() { W.go = false; buttons(); say(); A().speak($('skSay').textContent + ' ' + $('skSub').textContent); }
  function buttons() {
    $('skAr').textContent = W.d >= W.len && !W.more ? L('เสร็จแล้ว', 'Done') : L('เปิดกล้อง AR', 'Open AR camera');
    const end = W.d >= W.len, cell = (id, icon, text, on) => { $(id).innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${text}</span>`; if (on != null) $(id).setAttribute('aria-pressed', on); };
    cell('skPlay', end ? '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 3v4.500h4.500"/>' : W.go ? '<path d="M8 5v14M16 5v14"/>' : '<path d="M7 4.500l12 7.500-12 7.500z"/>', end ? L('เดินใหม่', 'Again') : W.go ? L('หยุด', 'Pause') : L('เดินต่อ', 'Walk'));
    cell('skView', W.above ? '<circle cx="12" cy="7" r="2.600"/><path d="M6.500 20c.6-4 2.600-6 5.500-6s4.900 2 5.500 6"/>' : '<path d="M12 3l8 4.500-8 4.500-8-4.500zM4 12l8 4.500 8-4.500M4 16.500L12 21l8-4.500"/>', W.above ? L('ตามหลัง', 'Follow') : L('มองจากบน', 'From above'), W.above);
    cell('skVoice', A().S.voice ? '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', A().S.voice ? L('เสียงเปิด', 'Sound on') : L('เสียงปิด', 'Sound off'));
  }

  /* ---------- เริ่มและเลิก ---------- */
  function start(from, to) {
    const all = A().route(from, to), steps = run(all); if (!steps || !G().ready()) return false; if (W) close();
    const nodes = [steps[0].from, ...steps.map(s => s.to)].map(A().node), { S, mark, len } = sample(nodes.map(k => [k.x, k.y])), g = new THREE.Group(), root = G().root, night = G().night;
    W = { from, to, steps, S, mark, len, g, d: 0, y: 0, go: true, stride: 0, sw: 0, speed: clamp(len / 32, 5, 9), zoom: 30, tilt: 0, off: 0, touched: -1e9, up: 0, eye: new THREE.Vector3(), w: 1, h: 2, more: all[all.length - 1] !== steps[steps.length - 1] };
    W.face = Math.atan2(S[2][0] - S[0][0], S[2][1] - S[0][1]); W.yaw = W.face + Math.PI; W.path = ribbon(S); W.hero = person(A().S.wheel); W.sky = world(night); W.pin = pin(); const e = S[S.length - 1], e0 = S[Math.max(0, S.length - 6)], el = Math.hypot(e[0] - e0[0], e[1] - e0[1]) || 1; W.pin.position.set(e[0] + (e[0] - e0[0]) / el * 3.4, 0, e[1] + (e[1] - e0[1]) / el * 3.4); // หมุดอยู่เลยตัวละครไปเล็กน้อย ไม่บังกัน
    W.ring = glow(1.5, 1.85, '#ffffff', .95); W.wave = glow(1.5, 1.7, night ? '#f2cf1c' : '#7d3f9f', .4); W.cone = new THREE.Group(); { const k = new THREE.Mesh(new THREE.CircleGeometry(4.6, 20, -Math.PI / 2 - .5, 1), new THREE.MeshBasicMaterial({ color: '#f2cf1c', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, fog: false })); k.rotation.x = -Math.PI / 2; k.renderOrder = 6; W.cone.add(k); }
    const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#2a1435', transparent: true, opacity: .28, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = .02; W.cone.add(shade);
    g.add(W.path, W.hero.g, W.sky.g, W.pin, W.ring, W.wave, W.cone); root.add(g); const f = G().scene.fog; W.fog = [f.color.getHex(), f.near, f.far]; f.color.set(night ? '#6d4a80' : '#eef2f8'); f.near = 170; f.far = 620;
    W.old = []; W.trees = []; const paint = (m, c) => { W.old.push([m, m.color.getHex()]); m.color.set(c); }; for (const o of root.children) { if (o.userData.t === 'ground') paint(o.material, night ? '#38524a' : '#bfe0a6'); else if (o.userData.t === 'pave') paint(o.material, night ? '#57426c' : '#e9e0ee'); else if (o.isHemisphereLight) { W.sun = [o, o.intensity]; o.intensity = night ? .72 : .74; } else if (o.isDirectionalLight) { W.sun2 = [o, o.intensity]; o.intensity = .4; } else if (o.isInstancedMesh) W.trees.push(o); } // แสงนุ่มลง เงาไม่กลบทางเดิน
    W.leaf = W.trees[0] ? Array.from({ length: W.trees[0].count }, (_, i) => { const m = W.trees.map(o => { const q = new THREE.Matrix4(); o.getMatrixAt(i, q); return q; }), e = m[0].elements; return { m, x: e[12], y: e[13], z: e[14], v: 1, to: 1 }; }) : [];
    W.fade = groups(); W.pass = steps.flatMap(s => s.edges.flatMap(k => [k.from, k.to])).map(id => { const k = A().node(id); let b = 0, bd = 1e9; for (const p of S) { const d = Math.hypot(p[0] - k.x, p[1] - k.y); if (d < bd) { bd = d; b = p[2]; } } return [id, b]; });
    G().ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6)); $('campus').classList.add('strolling'); $('skTop').hidden = $('skFoot').hidden = $('skChip').hidden = false; W.ic = null; G().names(nodes[nodes.length - 1]); buttons(); G().drive = { tick, turn(dx, dy) { W.off -= dx * .006; W.tilt = clamp(W.tilt + dy * .004, -.14, .7); W.touched = performance.now(); }, zoom(k) { W.zoom = clamp(W.zoom * k, 13, 90); W.touched = performance.now(); } }; G().wake(); return true;
  }
  function close() {
    if (!W) return; for (const q of W.fade.values()) for (const [m, tr, op, dw] of q.keep) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = op; m.depthWrite = dw; }
    W.leaf.forEach((q, i) => W.trees.forEach((o, j) => o.setMatrixAt(i, q.m[j]))); W.trees.forEach(o => { o.instanceMatrix.needsUpdate = true; }); G().ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    for (const [m, c] of W.old) m.color.setHex(c); for (const q of [W.sun, W.sun2]) if (q) q[0].intensity = q[1];
    W.g.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); }); G().root.remove(W.g); const f = G().scene.fog; f.color.setHex(W.fog[0]); f.near = W.fog[1]; f.far = W.fog[2]; G().drive = null; W = null; window.speechSynthesis?.cancel(); $('campus').classList.remove('strolling'); $('skTop').hidden = $('skFoot').hidden = $('skChip').hidden = true;
  }
  const here = () => W.pass.filter(p => p[1] <= W.d + .5).sort((a, b) => b[1] - a[1])[0][0]; // จุดล่าสุดที่เดินผ่าน ใช้เริ่มลูกศร AR ต่อ
  $('skPlay').onclick = () => { if (W.d >= W.len) { W.d = 0; W.said = 0; W.cut = false; W.yaw = Math.atan2(W.S[2][0] - W.S[0][0], W.S[2][1] - W.S[0][1]) + Math.PI; W.go = true; } else W.go = !W.go; buttons(); };
  $('skView').onclick = () => { W.above = !W.above; W.off = 0; W.tilt = 0; buttons(); }; $('skVoice').onclick = () => { A().S.voice = !A().S.voice; if (!A().S.voice) window.speechSynthesis?.cancel(); buttons(); };
  $('skExit').onclick = () => { close(); Campus.back(); };
  $('skAr').onclick = () => { const id = here(), to = W.to, S = A().S; close(); S.start = id; S.known = true; S.manual = true; if (A().pl(to) === id) return A().home(); A().go(to); };
  return { start, close, run, at(d) { if (W) W.d = clamp(d, 0, W.len); }, get state() { return W && { d: W.d, len: W.len, go: W.go, zoom: W.zoom, above: !!W.above, inside: W.inside?.id }; } };
})();
window.Stroll = Stroll;
