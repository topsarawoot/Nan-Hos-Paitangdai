// ธรรมชาติรอบโรงพยาบาลในโหมดเกม: เวลาเช้าถึงค่ำ แสงเงา หญ้า หาด น้ำ ต้นไม้ ดอกไม้ ปั้นและวาดในเครื่องทั้งหมด ไม่มีไฟล์ภาพ
const GameNature = (() => {
  const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(), seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  /* ---------- เวลาและอากาศ ---------- */
  // hemi = แสงฟ้า แสงสะท้อนพื้น ความแรง, sun = สีแดด ความแรง ทิศ, sea = สีย้อมน้ำ
  const LOOK = {
    morn: { hemi: ['#fff1e8', '#e4efd0', .78], sun: ['#ffe0ae', .36, [.75, .8, .55]], sea: '#ffe9dc', dark: .2 },
    day: { hemi: ['#ffffff', '#dcf0c8', .75], sun: ['#fff3d4', .38, [-.6, 1, .5]], sea: '#ffffff', dark: .2 },
    eve: { hemi: ['#ffe6d8', '#ecd6b4', .77], sun: ['#ffb877', .42, [-.95, .7, .35]], sea: '#ffc9a8', dark: .22 },
    night: { hemi: ['#b4bdf0', '#9d9bcb', .84], sun: ['#ffdfae', .24, [.5, 1, .4]], sea: '#7f95dc', glow: true },
    rain: { hemi: ['#dfe8f3', '#c8d9cc', .88], sun: ['#eef4ff', .08, [-.4, 1, .4]], sea: '#b9cfe0' },
    storm: { hemi: ['#eeecff', '#cfcbe6', .76], sun: ['#fff0e2', .34, [-.5, .9, .6]], sea: '#8f9cd8', glow: true },
  };
  let force = null; const phase = () => { if (force) return force; const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return h < 5 || h >= 18.75 ? 'night' : h < 8 ? 'morn' : h >= 16.25 ? 'eve' : 'day'; };
  // ด่านที่เนื้อเรื่องไม่ได้กำหนดอากาศ ใช้เวลาจริงของเครื่อง
  const skyOf = L => L.sky === 'sun' ? L.time || phase() : L.sky === 'flood' ? 'day' : L.sky, look = k => LOOK[k] || LOOK.day;

  /* ---------- รวมรูปทรง สีไล่จากล่างขึ้นบนได้ [รูปทรง, สีล่าง, สีบน] ---------- */
  function merge(list) {
    let n = 0; const gs = list.map(([g, c, c2]) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return [q, new THREE.Color(c), c2 && new THREE.Color(c2)]; }), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), t = new THREE.Color(); let i = 0;
    for (const [g, c, c2] of gs) { const p = g.attributes.position; P.set(p.array, i * 3); N.set(g.attributes.normal.array, i * 3); let a = 1e9, b = -1e9; if (c2) for (let k = 0; k < p.count; k++) { const y = p.getY(k); a = Math.min(a, y); b = Math.max(b, y); } for (let k = 0; k < p.count; k++) { if (c2) t.copy(c).lerp(c2, (p.getY(k) - a) / (b - a || 1)); else t.copy(c); C.set([t.r, t.g, t.b], (i + k) * 3); } i += p.count; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); return o;
  }
  const skin = new THREE.MeshLambertMaterial({ vertexColors: true });

  /* ---------- ลายพื้น วาดเองเป็นแผ่นต่อกันได้ ---------- */
  const tex = {}; function tile(k, size, draw) { if (tex[k]) return tex[k]; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), R = seeded(k.length * 911 + 7); draw(x, R, (f, px, py, r) => { for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) if (px + a > -r && px + a < 512 + r && py + b > -r && py + b < 512 + r) { x.save(); x.translate(px + a, py + b); f(); x.restore(); } }); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / size); t.anisotropy = 8; return tex[k] = t; }
  // หญ้า: ต้นอ่อนใบคู่กระจายบนพื้นเขียว
  const grass = () => tile('grass', 30, (x, R, at) => { x.fillStyle = '#93d070'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 26; i++) { const r = 40 + R() * 60, g = R() > .5; at(() => { const q = x.createRadialGradient(0, 0, 0, 0, 0, r), c = g ? '168,222,126' : '126,196,96'; q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(-r, -r, r * 2, r * 2); }, R() * 512, R() * 512, r); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const c = R() > .45 ? '#82c15f' : '#a9e082', s = .8 + R() * .7, a = (R() - .5) * 1.2; at(() => { x.rotate(a); x.scale(s, s); x.fillStyle = c; for (const k of [-1, 1]) { x.save(); x.rotate(k * .62); x.beginPath(); x.ellipse(0, -9, 4.2, 10, 0, 0, 7); x.fill(); x.restore(); } }, (i + .2 + R() * .6) * 64, (j + .2 + R() * .6) * 64, 24); } });
  // น้ำ: เส้นคลื่นโค้งสั้นๆ
  const water = () => tile('water', 46, (x, R, at) => { x.fillStyle = '#5ecbd9'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 14; i++) { const r = 70 + R() * 70; at(() => { const q = x.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, 'rgba(120,224,226,.55)'); q.addColorStop(1, 'rgba(120,224,226,0)'); x.fillStyle = q; x.fillRect(-r, -r, r * 2, r * 2); }, R() * 512, R() * 512, r); }
    x.lineCap = 'round'; for (let i = 0; i < 34; i++) { const w = 12 + R() * 20, o = .35 + R() * .5; at(() => { x.strokeStyle = `rgba(226,252,250,${o})`; x.lineWidth = 3.4; x.beginPath(); x.arc(-w / 2, 0, w / 2, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); x.beginPath(); x.arc(w / 2, 0, w / 2, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); }, R() * 512, R() * 512, 40); } });

  // พื้นที่เฉพาะเจ้าหน้าที่: ลายทแยงจาง
  const hatch = () => new THREE.MeshBasicMaterial({ map: tile('hatching', 11, x => { x.clearRect(0, 0, 512, 512); x.strokeStyle = 'rgba(255,255,255,.26)'; x.lineWidth = 34; for (let i = -4; i < 9; i++) { x.beginPath(); x.moveTo(i * 128 - 40, 552); x.lineTo(i * 128 + 552, -40); x.stroke(); } }), transparent: true, depthWrite: false });

  const faint = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .42, depthFunc: THREE.LessDepth }); // เส้นแบ่งห้อง จุดที่เส้นทับกันไม่เข้มขึ้น

  /* ---------- เกาะ: หญ้า ขอบดิน หาดทราย ฟองคลื่น ---------- */
  function island([x0, z0, w, d], seed, sky) {
    const R = seeded(seed * 131 + 17), ph = [R() * 6, R() * 6, R() * 6], r = 30, P = [], g = new THREE.Group(); for (const [cx, cz, a0] of [[x0 + w - r, z0 + d - r, 0], [x0 + r, z0 + d - r, 1], [x0 + r, z0 + r, 2], [x0 + w - r, z0 + r, 3]]) for (let i = 0; i <= 14; i++) { const a = (a0 + i / 14) * Math.PI / 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    const full = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 7)); for (let k = 0; k < n; k++) { const t = k / n; full.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, p[3] + (q[3] - p[3]) * t]); } });
    const ring = off => full.map(([x, z, nx, nz], i) => { const a = i / full.length * Math.PI * 2, o = off + 6.5 + Math.sin(a * 3 + ph[0]) * 3 + Math.sin(a * 5 + ph[1]) * 2 + Math.sin(a * 11 + ph[2]) * 1.5; return new THREE.Vector2(x + nx * o, -(z + nz * o)); }), flat = (off, y, m, hole) => { const s = new THREE.Shape(ring(off)); if (hole != null) s.holes.push(new THREE.Path(ring(hole))); const q = new THREE.Mesh(new THREE.ShapeGeometry(s), m); q.rotation.x = -Math.PI / 2; q.position.y = y; g.add(q); return q; }, side = (off, y, h, c) => { const q = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(ring(off)), { depth: h, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: c })); q.rotation.x = -Math.PI / 2; q.position.y = y; g.add(q); return q; };
    const top = flat(0, 0, new THREE.MeshLambertMaterial({ map: grass() })); top.receiveShadow = true; side(.25, -1.5, 1.47, '#c69a63'); const sand = side(11, -2.6, 1.3, '#f4dfac'); sand.receiveShadow = true; side(14, -3.2, 1.2, '#e2c88f');
    const W = water().clone(); W.needsUpdate = true; const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: W, color: look(sky).sea })); W.repeat.set(1600 / 46, 1600 / 46); sea.position.set(x0 + w / 2, -2.45, z0 + d / 2); g.add(sea);
    const shal = flat(24, -2.4, new THREE.MeshBasicMaterial({ color: mix('#a6ece2', look(sky).sea, .35), transparent: true, opacity: .55 }), 13), foam = [flat(16.4, -2.36, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }), 14.6), flat(20.4, -2.35, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }), 19.6)];
    return { g, edge: ring, tick(t) { W.offset.set(Math.sin(t * .05) * .3 + t * .006, t * .011); const a = (Math.sin(t * .9) + 1) / 2; foam[0].material.opacity = .55 + a * .4; foam[1].material.opacity = .7 * (1 - a); shal.material.opacity = .45 + a * .12; } };
  }

  /* ---------- ต้นไม้ ดอกไม้ ก้อนหิน เสาไฟ ---------- */
  let fine = 12; const ball = (x, y, z, r, sy = .95, n = fine) => new THREE.SphereGeometry(r, n, Math.round(n * .7)).scale(1, sy, 1).translate(x, y, z), trunk = (h, a = .5, b = .7) => [new THREE.CylinderGeometry(a, b, h, 9).translate(0, h / 2, 0), '#8c5d3b', '#b5825a'];
  const crown = (lo, hi) => [[0, 4, 0, 2.15], [1.35, 4.6, .5, 1.5], [-1.4, 4.5, .3, 1.5], [.2, 4.7, -1.3, 1.45], [0, 5.7, .1, 1.5]].map(([x, y, z, r], i) => [ball(x, y, z, r), mix(lo, hi, i * .1), mix(hi, '#ffffff', i === 4 ? .12 : 0)]);
  const dots = (c, r, list) => list.map(p => [ball(...p, r, 1, 8), mix(c, '#7a3b10', .14), c]), HANG = [[1.9, 3.7, 1.2], [-1.7, 3.6, 1.4], [.2, 3.9, 2.1], [2.3, 4.9, -.3], [-2.4, 4.7, -.2], [0, 3.6, -2.2], [.7, 5.6, 1.5]];
  const MAKE = {
    oak: () => merge([trunk(2.6), ...crown('#4fa653', '#86d06a')]), lime: () => merge([trunk(2.6), ...crown('#74b84a', '#b4dd6c')]),
    orange: () => merge([trunk(2.5), ...crown('#459a52', '#77c564'), ...dots('#ff9f2e', .46, HANG)]), // ส้มสีทองเมืองน่าน
    phukha: () => merge([trunk(2.7, .45, .6), ...crown('#ee88a6', '#ffc4d3'), ...dots('#fff0f3', .22, HANG.map(([x, y, z]) => [x * 1.02, y + .5, z * 1.02]))]), // ชมพูภูคา
    pine: () => merge([trunk(1.9, .42, .55), ...[[2.35, 2.9, 2.9], [1.9, 2.6, 4.6], [1.35, 2.2, 6.1]].map(([r, h, y], i) => [new THREE.ConeGeometry(r, h, 11).translate(0, y, 0), mix('#2f7d5d', '#4fa673', i * .25), mix('#63b985', '#8fd6a0', i * .3)])]),
    bush: () => merge([...[[0, .75, 0, 1.2], [1.15, .62, .3, .9], [-1.05, .6, .2, .85]].map(([x, y, z, r]) => [ball(x, y, z, r, .9), '#4fa050', '#8fd572']), ...dots('#ffffff', .17, [[.5, 1.6, .7], [-.6, 1.3, .8], [1.4, 1.1, .9], [-1.3, 1, .7], [.1, 1, 1.25]])]),
    berry: () => merge([...[[0, .8, 0, 1.25], [1.1, .6, -.2, .85], [-1, .55, .3, .9]].map(([x, y, z, r]) => [ball(x, y, z, r, .9), '#3f8f5c', '#7cc77c']), ...dots('#ff6f6f', .19, [[.6, 1.5, .8], [-.5, 1.5, .8], [1.3, 1, .6], [-1.3, .9, .9], [0, .9, 1.25]])]),
    rock: () => merge([[new THREE.DodecahedronGeometry(1, 1).scale(1.3, .8, 1).translate(0, .45, 0), '#98948c', '#cfcabd'], [new THREE.DodecahedronGeometry(.6, 1).scale(1.1, .7, 1).translate(1.3, .25, .5), '#a39e94', '#d6d1c4']]),
    stump: () => merge([[new THREE.CylinderGeometry(.95, 1.15, 1, 12).translate(0, .5, 0), '#8a5b39', '#a87850'], [new THREE.CylinderGeometry(.85, .85, .06, 12).translate(0, 1.02, 0), '#efd3a2'], [new THREE.TorusGeometry(.45, .05, 5, 16).rotateX(Math.PI / 2).translate(0, 1.06, 0), '#cf9f68']]),
  };
  const flower = c => merge([[0, 0, 1], [.9, .4, .8], [-.8, .5, .9], [.3, -.9, .75], [-.6, -.7, .85]].flatMap(([x, z, s]) => [[new THREE.CylinderGeometry(.05, .07, .8 * s, 4).translate(x, .4 * s, z), '#4f9c4a'], ...[0, 1, 2, 3, 4].map(k => [new THREE.CircleGeometry(.27 * s, 6).rotateX(-Math.PI / 2).translate(x + Math.cos(k * 1.257) * .28 * s, .84 * s + k * .004, z + Math.sin(k * 1.257) * .28 * s), c]), [new THREE.OctahedronGeometry(.19 * s).translate(x, .88 * s, z), c === '#ffd84f' ? '#ff9f3a' : '#ffd84f']]));
  const lampPost = () => merge([[new THREE.CylinderGeometry(.16, .26, 4.6, 8).translate(0, 2.3, 0), '#7a5638', '#9a7149'], [new THREE.BoxGeometry(1.7, .2, .2).translate(.6, 4.5, 0), '#8a6241'], [new THREE.CylinderGeometry(.5, .36, .9, 8).translate(1.25, 3.85, 0), '#ffe9a8', '#fff6d6'], [new THREE.ConeGeometry(.72, .5, 8).translate(1.25, 4.52, 0), '#3f8f85']]);
  const many = (geo, list, s0, s1, shade = true) => { const im = new THREE.InstancedMesh(geo, skin, Math.max(1, list.length)), o = new THREE.Object3D(); im.count = list.length; list.forEach(([x, z, r, y = 0], i) => { o.position.set(x, y, z); o.rotation.y = r * 6.3; o.scale.setScalar(s0 + (s1 - s0) * ((r * 7.3) % 1)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = shade; im.frustumCulled = false; return im; };
  // spots = ที่ว่างใหญ่ beds = ที่ว่างเล็กสำหรับดอกไม้
  function plants(spots, beds, lamps, glowing) {
    const g = new THREE.Group(), kinds = ['oak', 'phukha', 'lime', 'pine', 'orange', 'oak', 'bush', 'pine', 'berry', 'lime', 'rock', 'phukha', 'stump', 'orange', 'bush'], by = {}; spots.forEach((s, i) => (by[kinds[i % kinds.length]] ||= []).push(s)); for (const k in by) g.add(many(MAKE[k](), by[k], .85, 1.3));
    ['#ffffff', '#ffd84f', '#ff9fb6', '#b9a4f0'].forEach((c, k, a) => { const mine = beds.filter((_, i) => i % a.length === k); if (mine.length) g.add(many(flower(c), mine, .9, 1.25, false)); });
    if (lamps.length) { g.add(many(lampPost(), lamps, 1.15, 1.15)); if (glowing) for (const [x, z, r] of lamps) { const a = r * 6.3, m = new THREE.Mesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), halo()); m.position.set(x + Math.cos(a) * 1.4, .5, z - Math.sin(a) * 1.4); m.renderOrder = 3; g.add(m); } } return g;
  }
  let haloM = null; const halo = () => { if (!haloM) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, 'rgba(255,222,140,.75)'); q.addColorStop(.35, 'rgba(255,205,120,.3)'); q.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); haloM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); } return haloM; };

  /* ---------- ของลอยในอากาศ: กลีบดอก หรือหิ่งห้อย และเงาเมฆ ---------- */
  function air(sky) {
    const g = new THREE.Group(), night = sky === 'night', wet = sky === 'rain' || sky === 'storm', n = wet ? 0 : night ? 26 : 22, R = seeded(77), im = n ? new THREE.InstancedMesh(night ? new THREE.SphereGeometry(.26, 6, 5) : new THREE.CircleGeometry(.5, 7).scale(1, .62, 1), new THREE.MeshBasicMaterial({ color: night ? '#fff3a0' : '#ffb9cb', side: THREE.DoubleSide, transparent: true, opacity: night ? .95 : .9 }), n) : null, at = Array.from({ length: n }, () => [R(), R(), R(), R()]), o = new THREE.Object3D(); if (im) { im.frustumCulled = false; g.add(im); }
    const cloud = []; if (!night && !wet) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (const [a, b, r] of [[50, 64, 44], [82, 56, 38], [70, 82, 36]]) { const q = x.createRadialGradient(a, b, 2, a, b, r); q.addColorStop(0, 'rgba(46,92,70,.5)'); q.addColorStop(1, 'rgba(46,92,70,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); } const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .42 }); for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(74, 54).rotateX(-Math.PI / 2), m); q.position.y = .12; q.renderOrder = 1; g.add(q); cloud.push(q); } }
    return { g, tick(t, c) { at.forEach(([a, b, h, v], i) => { if (night) { o.position.set(c.x + (a - .5) * 90 + Math.sin(t * (.4 + v * .4) + i) * 4, c.y + 2 + h * 7 + Math.sin(t * 1.3 + i) * 1, c.z + (b - .5) * 90 + Math.cos(t * .5 + i * 2) * 4); o.scale.setScalar(.55 + .6 * Math.max(0, Math.sin(t * 2 + i * 1.7))); } else { const f = (h + t * (.03 + v * .02)) % 1; o.position.set(c.x + (((a + t * .008) % 1) - .5) * 100 + Math.sin(t * .9 + i) * 3, c.y + 26 * (1 - f) + 1, c.z + (b - .5) * 100); o.rotation.set(t * (.8 + v) + i, t * .6 + i * 2, i); o.scale.setScalar(.8 + v * .5); } o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); if (im) im.instanceMatrix.needsUpdate = true; cloud.forEach((q, i) => { q.position.x = (((i * .27 + t * .006) % 1) - .5) * 320; q.position.z = ((i * .41) % 1 - .5) * 220; }); } };
  }

  /* ---------- ฉากหลังของหน้าเมนู ---------- */
  function garden() { // เนินหญ้าเล็กๆ ให้ตัวละครยืน
    fine = 28; const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(15, 48, 24, 0, 7, 0, 1.2).scale(1, .2, 1), new THREE.MeshLambertMaterial({ color: '#8fce6d' })); m.position.y = -3; g.add(m); const put = (k, x, z, s, r = 0) => { const q = new THREE.Mesh(typeof k === 'string' ? MAKE[k]() : k, skin); q.position.set(x, -.2 - (x * x + z * z) * .006, z); q.scale.setScalar(s); q.rotation.y = r; g.add(q); };
    put('phukha', -3.7, -5.6, .6); put('orange', 3.9, -5.8, .6, 2); put('oak', 1.5, -8.6, .62, 1); put('pine', -1.3, -8.8, .58); put('pine', 6.4, -8, .6); put('lime', -6.6, -8, .6); put('bush', -3.9, -1.5, .4); put('berry', 4, -1.7, .4, 1); put(flower('#ffffff'), -2.9, 1.9, .34); put(flower('#ffd84f'), 2.9, 1.7, .36, 1); put(flower('#ff9fb6'), 3.5, .3, .3, 2); put(flower('#b9a4f0'), -3.5, .5, .32, 2); fine = 12; return g;
  }
  return { merge, skin, mix, seeded, phase, skyOf, look, island, plants, air, garden, halo, hatch, faint, flower, lamp: lampPost, make: k => { fine = 18; const g = MAKE[k](); fine = 12; return g; }, turf(d) { const t = grass().clone(); t.repeat.set(d / 30, d / 30); t.needsUpdate = true; return t; }, set force(k) { force = k; }, get force() { return force; }, PHASES: { morn: 'เช้า', day: 'กลางวัน', eve: 'เย็น', night: 'กลางคืน' } };
})();
