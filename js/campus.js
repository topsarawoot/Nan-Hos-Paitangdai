// ระบบที่ 2: แผนที่ทั้งโรงพยาบาล ภายนอกเป็น 3 มิติ แตะตึกแล้วเป็นผัง 2 มิติทีละชั้น เลือกต้นทางและปลายทางเองได้ ไม่ต้องสแกน
// ตัวตึกสร้างจาก buildings ใน map.json เพิ่มหรือย้ายตึกได้โดยไม่ต้องแก้โค้ด
const Campus = (() => {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), H = 4.4, still = matchMedia('(prefers-reduced-motion: reduce)');
  const C = { from: null, to: null, pick: 'from', b: null, f: 1 }, A = () => window.app, n = id => A().node(id);
  let ren = null, scene, cam, root, path, dots = [], tags = [], night = null, dead = false, loop = 0, orbit = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, d: 200 }, goal = null, pts = [], drive = null; // drive = โหมดเดินบนแผนที่ (stroll.js) คุมกล้องแทน

  // ระดับพื้นชั้น f (เมตร) ใช้ levels จริงของตึกถ้ามี ทางเชื่อมที่ต่อชั้น 4 กับชั้น 5 จึงอยู่ระดับเดียวกันในภาพ
  const lvl = (b, f) => b.levels ? b.levels[f - 1] ?? b.levels[b.levels.length - 1] + 4 : (f - 1) * H, tall = b => lvl(b, b.floors + 1), real = () => A().map.buildings.filter(b => !b.walkway && !b.context && !b.hidden);
  const DEMO = { ground: [60, 46, 210], pave: [[-12, -6, 150, 108]], lawns: [[48.5, 30, 20, 13], [-3, 35.5, 24, 8], [56, 56, 12, 34], [-8, 56, 13, 34]], range: [-20, 140, -20, 110], parking: true,
    trees: [[52, 34], [57, 38], [64, 33], [53, 40], [0, 39], [6, 38], [12, 40], [17, 38], [59, 60], [64, 66], [58, 73], [64, 80], [59, 87], [-4, 60], [1, 68], [-4, 77], [1, 86], [66, 4], [67, 14], [66, 23], [118, 12], [119, 24], [118, 66], [119, 78], [-8, 12], [-8, 24]] };
  const site = () => A().map.site || DEMO;

  /* ---------- สร้างฉากภายนอก ---------- */
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const isDark = () => getComputedStyle($('campus')).getPropertyValue('--night').trim() === '1';
  function facade() { // หนึ่งช่วงหน้าต่างกว้าง 6 เมตร สูงหนึ่งชั้น
    return paint(128, 96, (x, w, h) => {
      x.fillStyle = '#fbf8fd'; x.fillRect(0, 0, w, h); x.fillStyle = '#e6d8ee'; x.fillRect(0, h - 12, w, 12);
      for (const a of [14, 70]) { const gr = x.createLinearGradient(0, 18, 0, 70); gr.addColorStop(0, '#8f6fb0'); gr.addColorStop(1, '#c9b2dc'); x.fillStyle = gr; x.fillRect(a, 18, 44, 52); x.fillStyle = '#fbf8fd'; x.fillRect(a + 21, 18, 3, 52); }
    });
  }
  // ผิวตึกตามของจริง: band ขาวสลับหน้าต่างกรอบน้ำตาล, plain ขาวเรียบ, deck อาคารจอดรถเปิดโล่ง
  const SKIN = {
    band: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); x.fillStyle = '#cda878'; x.fillRect(0, 14, w, 20); const g = x.createLinearGradient(0, 30, 0, 66); g.addColorStop(0, '#59525c'); g.addColorStop(1, '#9d97a6'); x.fillStyle = g; x.fillRect(0, 32, w, 32); x.fillStyle = '#86593b'; for (const a of [0, 32, 64, 96]) x.fillRect(a, 14, a % 64 ? 3 : 6, 50); x.fillRect(0, 62, w, 4); x.fillStyle = '#d9d5de'; x.fillRect(0, h - 5, w, 5); }),
    // ชั้นล่างของตึกใหม่: เสาเทา แผงไม้อ่อน กระจกเข้ม
    base: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#c79a66'; x.fillRect(0, 0, w, h); x.fillStyle = '#4b4650'; x.fillRect(0, 34, w, 34); x.fillStyle = '#86593b'; for (const a of [32, 64, 96]) x.fillRect(a, 6, 4, 62); x.fillRect(0, 32, w, 3); x.fillStyle = '#f5f2f6'; x.fillRect(0, 68, w, 16); x.fillStyle = '#a3a2b2'; x.fillRect(0, 0, w, 7); x.fillRect(0, 84, w, 12); x.fillRect(0, 0, 14, h); }),
    tower: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a7382'; x.fillRect(18, 26, 14, 40); x.fillRect(84, 34, 26, 28); x.fillStyle = '#86593b'; x.fillRect(24, 26, 2, 40); x.fillRect(96, 34, 2, 28); x.fillStyle = '#ece8ef'; x.fillRect(0, h - 2, w, 2); }),
    plain: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); for (const a of [14, 74]) { const g = x.createLinearGradient(0, 22, 0, 62); g.addColorStop(0, '#8a8499'); g.addColorStop(1, '#c3bdcf'); x.fillStyle = g; x.fillRect(a, 22, 40, 42); x.fillStyle = '#fbf9fb'; x.fillRect(a + 19, 22, 3, 42); } x.fillStyle = '#e6e1ea'; x.fillRect(0, h - 7, w, 7); }),
    deck: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); x.fillStyle = '#6d6774'; x.fillRect(0, 12, w, 40); x.fillStyle = '#fbf9fb'; x.fillRect(0, 12, 8, 40); }),
  };
  const chevron = () => paint(512, 256, (x, w, h) => { x.fillStyle = '#b5733f'; x.fillRect(0, 0, w, h); x.lineWidth = 34; x.strokeStyle = '#8c532c'; for (let i = -1; i < 7; i++) { x.beginPath(); x.moveTo(i * 92, -20); x.lineTo(i * 92 + 70, 88); x.lineTo(i * 92, 190); x.lineTo(i * 92 + 50, 276); x.stroke(); } x.fillStyle = 'rgba(255,230,200,.16)'; for (let a = 0; a < w; a += 8) x.fillRect(a, 0, 2, h); });
  const words = (t, W, H2) => paint(Math.round(64 * W / H2), 64, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); let px = 50; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(t).width > w * .96 && (px -= 2) > 14); x.fillStyle = '#2f2636'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 4); });
  const weave = () => paint(180, 60, (x, w, h) => { // ลายน้ำไหลรอบขอบดาดฟ้า
    x.fillStyle = '#7d3f9f'; x.fillRect(0, 0, w, h); const st = i => (i < 5 ? i : 10 - i) * 7; for (let i = 0; i < 10; i++) { x.fillStyle = '#f2cf1c'; x.fillRect(i * 18, 40 - st(i), 18, 7); x.fillStyle = '#c79ad9'; x.fillRect(i * 18, 49 - st(i), 18, 5); }
  });
  const roofTex = (letter, clear) => paint(clear ? 512 : 256, clear ? 128 : 256, (x, w, h) => { if (!clear) { x.fillStyle = '#e9dcf0'; x.fillRect(0, 0, w, h); } x.fillStyle = '#4a2852'; let px = clear ? 104 : 190; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(letter).width > w * .94 && (px -= 6) > 20); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter, w / 2, h / 2 + 12); });
  const lam = o => new THREE.MeshLambertMaterial(o);
  function box(w, h, d, x, y, z, m) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; root.add(o); return o; }
  const wrap = (t, u, v) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; return c; };

  // โหมดมืดเปลี่ยนเฉพาะฟ้า พื้น และต้นไม้ ตัวตึกกับทางเชื่อมสว่างเท่าเดิม ให้เห็นชัด
  function build() {
    night = isDark(); if (root) { scene.remove(root); root.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); }); }
    root = new THREE.Group(); scene.add(root); const sky = night ? '#1c1022' : '#efe3f4'; scene.background = null; scene.fog = new THREE.Fog(sky, site() === DEMO ? 420 : 900, site() === DEMO ? 900 : 1700);
    const wall = facade(), belt = weave(), M = A().map, side = (u, v, k) => lam({ map: wrap(skins[k] ||= SKIN[k]?.() || wall, u, v) }), skins = {};
    const ground = new THREE.Mesh(new THREE.CircleGeometry(site().ground[2], 64), lam({ color: night ? '#2a1935' : '#e4d6eb' })); ground.rotation.x = -Math.PI / 2; ground.position.set(site().ground[0], -.06, site().ground[1]); ground.receiveShadow = true; ground.userData.t = 'ground'; root.add(ground);
    const flat = (x, z, w, d, c, y = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lam({ color: c })); o.rotation.x = -Math.PI / 2; o.position.set(x + w / 2, y, z + d / 2); o.receiveShadow = true; root.add(o); };
    const lawn = night ? '#3f6347' : '#cfe3c0'; for (const [c, P, y] of site().polys || []) { const sh = new THREE.Shape(); P.forEach(([a, b], i) => i ? sh.lineTo(a, -b) : sh.moveTo(a, -b)); const o = new THREE.Mesh(new THREE.ShapeGeometry(sh), lam({ color: c === 'lawn' ? lawn : c === 'road' ? night ? '#3b2949' : '#bfb3c8' : night ? '#4a3459' : '#dfd6e5' })); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; o.userData.t = c; root.add(o); }
    for (const q of site().pave) flat(...q, night ? '#4a3459' : '#f3ebf7', -.03); for (const q of site().roads || []) flat(...q, night ? '#3b2949' : '#cdbdd6', -.01); for (const q of site().lawns) flat(...q, lawn);
    pts = [];
    for (const b of M.buildings) {
      if (b.walkway) { const n0 = root.children.length; // หลังคาทางเชื่อม
        for (const e of M.edges) { const p = n(e.from), q = n(e.to); if (e.kind !== 'walk' || p.building !== b.id && q.building !== b.id) continue; const w = Math.abs(p.x - q.x), d = Math.abs(p.y - q.y), cx = (p.x + q.x) / 2, cz = (p.y + q.y) / 2; flat(cx - w / 2 - 2, cz - d / 2 - 2, w + 4, d + 4, '#d9c7e2', .02); box(w + 3.4, .35, d + 3.4, cx, 3.3, cz, lam({ color: '#9a63b8' })); const k = Math.max(1, Math.round((w + d) / 8)); for (let i = 0; i <= k; i++) for (const s of [-1.500, 1.500]) box(.25, 3.2, .25, p.x + (q.x - p.x) * i / k + (d > w ? s : 0), 1.6, p.y + (q.y - p.y) * i / k + (d > w ? 0 : s), lam({ color: '#cbb4d6' })); }
        root.children.slice(n0).forEach(o => { if (o.geometry.type === 'BoxGeometry') o.userData.l = 'w' + b.id; }); continue;
      }
      // blocks = [x, y, กว้าง, ลึก, จากชั้น, ถึงชั้น] ใช้เมื่อชั้นบนเล็กกว่าชั้นล่าง ไม่ใส่ก็เป็นกล่องเดียวตาม plates
      if (b.future || b.hidden) continue; // ตึกในอนาคตเก็บข้อมูลไว้ ยังไม่แสดงให้คนไข้เห็น
      const [x, z, w, d] = b.plates['*'][0], h = tall(b), roof = lam({ color: b.skin ? '#f0ebf3' : '#e9dcf0' }), own = o => { o.userData.b = b.id; return o; };
      for (const [bx, bz, bw, bd, f0, f1, face, trim] of b.blocks || [[x, z, w, d, 0, b.floors]]) {
        const y0 = lvl(b, f0 + 1), y1 = lvl(b, f1 + 1), v = f1 - f0, sideX = side(Math.max(1, Math.round(bd / 6)), v, face || b.skin), sideZ = side(Math.max(1, Math.round(bw / 6)), v, face || b.skin);
        own(box(bw, y1 - y0, bd, bx + bw / 2, (y0 + y1) / 2, bz + bd / 2, [sideX, sideX, roof, roof, sideZ, sideZ]));
        const edge = b.blocks || b.context, rimOf = k => edge ? lam({ color: trim || b.rim || '#c9b2dc' }) : lam({ map: wrap(belt, k / 14, 1) }), rx = rimOf(bd), rz = rimOf(bw);
        own(box(bw + .8, edge ? .7 : 1.3, bd + .8, bx + bw / 2, y1 + (edge ? .1 : .3), bz + bd / 2, [rx, rx, roof, roof, rz, rz]));
      }
      const [tx, tz, tw, td] = b.roof || [x, z, w, d, 0], s = Math.min(tw, td * (b.sign ? 3 : 1)) * (b.sign ? .8 : .62), top = new THREE.Mesh(new THREE.PlaneGeometry(s, b.sign ? s / 4 : s), lam({ map: roofTex(b.sign || b.id, !!b.sign), transparent: !!b.sign })); top.rotation.set(-Math.PI / 2, 0, b.sign ? 0 : innerWidth >= 860 ? -.42 : -Math.PI / 2); top.position.set(tx + tw / 2, (b.roof ? lvl(b, b.roof[4] + 1) : h) + .98, tz + td / 2); if (!b.context) root.add(own(top));
      if (!b.blocks && !b.context) { box(5, 2.2, 4, x + 6, h + 2, z + 5.500, lam({ color: '#d3bfde' })); box(4, 1.6, 5, x + w - 6, h + 1.7, z + 6, lam({ color: '#d3bfde' })); }
      if (!b.blocks) for (const q of (b.plates[1] || []).slice(1)) own(box(q[2], H, q[3], q[0] + q[2] / 2, H / 2, q[1] + q[3] / 2, [side(2, 1), side(2, 1), roof, roof, side(3, 1), side(3, 1)]));
      const en = !b.blocks && M.nodes.find(k => k.building === b.id && k.type === 'entry'); if (en) own(box(9, .5, 6, en.x, 3.7, en.y, lam({ color: '#f2cf1c' })));
      for (const [px, pz, pw, pd, p0, ph, c] of b.parts || []) own(box(pw, ph, pd, px + pw / 2, p0 + ph / 2, pz + pd / 2, c.startsWith('skin:') ? (m => [m, m, roof, roof, m, m])(side(Math.max(1, Math.round(Math.max(pw, pd) / 6)), Math.max(1, Math.round(ph / 5)), c.slice(5))) : c === 'chevron' ? lam({ map: skins.chev ||= chevron() }) : c.startsWith('text:') ? lam({ map: words(c.slice(5), Math.max(pw, pd), ph) }) : lam({ color: c }))); // ชิ้นส่วนเด่นของตึก เช่น กันสาด แผงไม้
      if (b.frame ?? !b.context) pts.push(...[0, 1].flatMap(i => [0, 1].flatMap(j => [0, h + 6].map(y => new THREE.Vector3(x + w * i, y, z + d * j)))));
    }
    // ทางเชื่อมระหว่างตึก: [x, y, กว้าง, ลึก, [ระดับพื้นแต่ละชั้น]]
    for (const [lx, lz, lw, ld, ys, staff] of M.links || []) { const n0 = root.children.length, long = lw > ld, m = lam({ color: '#cbb4d6' }); for (const y of ys) { box(lw, .4, ld, lx + lw / 2, y, lz + ld / 2, lam({ color: '#efe6f4' })); for (const s of [0, 1]) box(long ? lw : .2, 1.1, long ? .2 : ld, lx + (long ? lw / 2 : s * lw), y + .75, lz + (long ? s * ld : ld / 2), lam({ color: '#fbf8fd' })); } const topY = Math.max(...ys) + 3.6; box(lw, .4, ld + .6, lx + lw / 2, topY, lz + ld / 2, lam({ color: staff ? '#c3bdc9' : '#9a63b8' })); /* สีเทา = ทางเฉพาะเจ้าหน้าที่ */ const L = long ? lw : ld, k = Math.max(1, Math.round(L / 9)); for (let q = 0; q <= k; q++) for (const s of [.06, .94]) { const a = (1.5 + (L - 3) * q / k) / L; box(.45, topY, .45, lx + lw * (long ? a : s), topY / 2, lz + ld * (long ? s : a), m); } root.children.slice(n0).forEach(o => { o.userData.l = `${lx},${lz}`; }); }
    // ต้นไม้และรถ
    const spots = site().trees;
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.35, .5, 2.4, 6), lam({ color: '#8a6a56' }), spots.length), lf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 1), lam({ color: night ? '#6a9a68' : '#8fbf78', flatShading: true }), spots.length), m4 = new THREE.Matrix4();
    spots.forEach(([x, z, up = 0, big = 1], i) => { const k = (.8 + (i * 37 % 10) / 22) * big; tr.setMatrixAt(i, m4.makeScale(big, big, big).setPosition(x, up + 1.2 * big, z)); lf.setMatrixAt(i, m4.makeScale(k, k * 1.15, k).setPosition(x, up + 3.7 * k + .6 * big, z)); }); tr.castShadow = lf.castShadow = true; root.add(tr, lf);
    if (site().parking) { flat(114, 42, 20, 5, night ? '#3b2949' : '#cdbdd6', .01); flat(114, 53, 20, 5, night ? '#3b2949' : '#cdbdd6', .01); ['#f7f2fa', '#7d3f9f', '#c9b2dc', '#4a2852', '#f2cf1c', '#e8dcef'].forEach((c, i) => { const x = 117 + (i % 3) * 6, z = i < 3 ? 44.500 : 55.500; box(2, 1, 4.2, x, .8, z, lam({ color: c })); box(1.8, .8, 2.2, x, 1.6, z, lam({ color: '#8f7aa3' })); }); pts.push(new THREE.Vector3(132, 0, 40), new THREE.Vector3(132, 0, 60)); }
    const sun = new THREE.DirectionalLight('#fff6e6', site() === DEMO ? .58 : .6); { const [gx, gz] = site().ground; sun.position.set(gx - 100, 120, gz + (site() === DEMO ? 24 : 110)); sun.target.position.set(gx, 0, gz); } sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 90, bottom: -90, near: 20, far: 320 }); sun.shadow.bias = -.0008; root.add(sun, sun.target, new THREE.HemisphereLight('#ffffff', '#d8c6e2', site() === DEMO ? .62 : .64));
    path = new THREE.Group(); root.add(path); ren.shadowMap.needsUpdate = true;
  }
  function init() {
    if (ren || dead) return; try { ren = new THREE.WebGLRenderer({ canvas: $('c3'), antialias: true, alpha: true }); } catch { dead = true; return; }
    ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, 1, 1600); gestures();
  }

  /* ---------- กล้อง ---------- */
  const place = o => { const c = Math.cos(o.pitch); cam.position.set(o.x + Math.sin(o.yaw) * c * o.d, o.y + Math.sin(o.pitch) * o.d, o.z + Math.cos(o.yaw) * c * o.d); cam.lookAt(o.x, o.y, o.z); cam.updateMatrixWorld(); };
  // ถอยกล้องให้เห็นจุดที่กำหนดครบ ในพื้นที่ว่างระหว่างแผ่นบนกับแผ่นล่าง
  function frameOn(list, yaw, pitch, side = 0) {
    const c = $('c3'), w = c.clientWidth, h = c.clientHeight, wide = innerWidth >= 860, top = wide ? 40 : $('cTop').offsetHeight + 30, bot = wide ? 40 : $('cSheet').offsetHeight + 34, free = Math.max(160, h - top - bot), left = wide ? $('cTop').offsetWidth + 60 : 14, room = w - left - (wide ? 40 : 14) - side;
    cam.aspect = w / h; cam.setViewOffset(w, h, wide ? -(left - 40) / 2 : 0, -(top - bot) / 2, w, h); const mid = new THREE.Box3().setFromPoints(list).getCenter(new THREE.Vector3()), o = { x: mid.x, y: mid.y * .6, z: mid.z, yaw, pitch, d: 60 }, v = new THREE.Vector3();
    for (; o.d < 900; o.d *= 1.05) { place(o); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of list) { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } if ((x1 - x0) * w / 2 < room && (y1 - y0) * h / 2 < free) { const dx = (x0 + x1) / 2 * w / 2 - (wide ? (left - 40) / 2 : 0), dy = (y0 + y1) / 2 * h / 2 - (bot - top) / 2; const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), k = 2 * o.d * Math.tan(cam.fov * Math.PI / 360) / h; o.x += r.x * dx * k + u.x * dy * k; o.y += u.y * dy * k; o.z += r.z * dx * k + u.z * dy * k; break; } }
    return o;
  }
  const baseYaw = () => innerWidth >= 860 ? -.42 : site().yaw ?? -1.32;
  function fly(o, now) { const d = Math.atan2(Math.sin(o.yaw - orbit.yaw), Math.cos(o.yaw - orbit.yaw)); o.yaw = orbit.yaw + d; if (now || still.matches) { orbit = { ...o }; goal = null; } else goal = { a: { ...orbit }, b: o, k: 0 }; }
  function gestures() {
    const el = $('c3'), P = new Map(); let moved = 0, gap = 0, mid = null;
    el.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); if (P.size === 1) moved = 0; gap = 0; mid = null; });
    el.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, [e.clientX, e.clientY]); if (moved > 8) goal = null;
      if (drive) { if (P.size === 1) return drive.turn(dx, dy); const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) drive.zoom(gap / g); gap = g; return; }
      if (P.size === 1) { orbit.yaw -= dx * .006; orbit.pitch = Math.max(.28, Math.min(1.45, orbit.pitch + dy * .005)); }
      else { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (gap) { orbit.d = Math.max(50, Math.min(700, orbit.d * gap / g)); const k = orbit.d * .0011, mx = (m[0] - mid[0]) * k, my = (m[1] - mid[1]) * k; orbit.x = Math.max(site().range[0], Math.min(site().range[1], orbit.x - Math.cos(orbit.yaw) * mx - Math.sin(orbit.yaw) * my)); orbit.z = Math.max(site().range[2], Math.min(site().range[3], orbit.z + Math.sin(orbit.yaw) * mx - Math.cos(orbit.yaw) * my)); } gap = g; mid = m; }
    });
    const up = e => { const tap = P.size === 1 && moved < 9 && e.type === 'pointerup'; P.delete(e.pointerId); gap = 0; if (tap && !drive) pick(e); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', e => { e.preventDefault(); goal = null; if (drive) return drive.zoom(Math.exp(e.deltaY * .001)); orbit.d = Math.max(50, Math.min(700, orbit.d * Math.exp(e.deltaY * .001))); }, { passive: false });
  }
  const ray = typeof THREE === 'undefined' ? null : new THREE.Raycaster();
  function pick(e) { const r = $('c3').getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const hit = ray.intersectObjects(root.children, false).find(h => h.object.userData.b); if (!hit) return; const b = A().bld(hit.object.userData.b); b.context ? A().tip(L(`${b.short_th} ยังไม่มีแผนที่ในแอป`, `No map of ${b.short_en} yet`), 2600) : enter(b.id); }

  /* ---------- วาดทุกเฟรมเฉพาะตอนเห็น ---------- */
  let last = '';
  function frame(t) {
    loop = 0; const c = $('c3'); if ($('campus').hidden || c.hidden) return; const w = c.clientWidth, h = c.clientHeight, pr = ren.getPixelRatio();
    if (c.width !== Math.floor(w * pr) || c.height !== Math.floor(h * pr)) { ren.setSize(w, h, false); if (!drive) view(true); }
    if (drive) { drive.tick(t, w, h); ren.render(scene, cam); } else {
    if (goal) { goal.k = Math.min(1, goal.k + .032); const k = 1 - Math.pow(1 - goal.k, 3); for (const q in orbit) orbit[q] = goal.a[q] + (goal.b[q] - goal.a[q]) * k; if (goal.k === 1) goal = null; }
    place(orbit); if (dots.length) { const L = path.userData.len, S = path.userData.at; dots.forEach((o, i) => o.position.copy(S(((still.matches ? 0 : t * .014) + i * L / dots.length) % L))); } const now = Object.values(orbit).map(v => v.toFixed(4)).join() + w + h + night; if (now === last && !dots.length) return void (loop = requestAnimationFrame(frame)); last = now; ren.render(scene, cam); } // นิ่งแล้วไม่วาดซ้ำ ประหยัดแบตเตอรี่
    const v = new THREE.Vector3(), used = [], box0 = c.getBoundingClientRect(); for (const id of ['cHint', 'cTop', 'cSheet', 'skTop', 'skChip', 'skFoot']) if (!$(id).hidden && $(id).offsetWidth) { const q = $(id).getBoundingClientRect(); used.push([q.left - box0.left, q.top - box0.top, q.right - box0.left, q.bottom - box0.top]); }
    for (const g of tags) {
      const gone = drive && (g.p.distanceTo(cam.position) > (g.end ? 400 : 190) || v.copy(g.p).applyMatrix4(cam.matrixWorldInverse).z > -4); if (gone) { g.e.style.visibility = 'hidden'; continue; }
      v.copy(g.p).project(cam); const half = (g.w ||= g.e.offsetWidth) / 2, th = g.h ||= g.e.offsetHeight; let gx = (v.x + 1) / 2 * w; let gy = (1 - v.y) / 2 * h; if (drive && g.end) gy = Math.max(gy, $('skTop').offsetTop + $('skTop').offsetHeight + th + 8); if (g.end) gx = Math.max(half + 8, Math.min(w - half - 8, gx));
      const r = [gx - half - 2, gy - th - 2, gx + half + 2, gy + 2], hit = g.far && (r[0] < 2 || r[2] > w - 2) || g.far && used.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]); g.e.style.visibility = hit ? 'hidden' : ''; if (!hit) used.push(r);
      g.e.style.transform = `translate(${gx.toFixed(1)}px,${gy.toFixed(1)}px) translate(-50%,-100%)`;
    }
    loop = requestAnimationFrame(frame);
  }
  const wake = () => { last = ''; if (!loop) loop = requestAnimationFrame(frame); };

  /* ---------- เส้นทางบนฉาก ---------- */
  function drawPath(steps) {
    path.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); path.clear(); dots = []; if (!steps) return;
    const at = k => new THREE.Vector3(k.x, lvl(A().bld(k.building), k.floor) + .9, k.y), P = [at(n(steps[0].from))]; for (const s of steps) { const b = at(n(s.to)); if (b.distanceTo(P[P.length - 1]) > .1) P.push(b); }
    const add = (r, c, o) => { const m = new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, fog: false }); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = a.distanceTo(b), g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 10), m); g.position.copy(a).add(b).multiplyScalar(.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.renderOrder = o; path.add(g); } for (const p of P) { const g = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m); g.position.copy(p); g.renderOrder = o; path.add(g); } };
    add(1.55, '#ffffff', 20); add(1, '#7d3fb0', 21);
    const cut = [0]; for (let i = 1; i < P.length; i++) cut.push(cut[i - 1] + P[i - 1].distanceTo(P[i])); const L = cut[cut.length - 1];
    path.userData = { len: L, at: d => { let i = 1; while (i < cut.length - 1 && cut[i] < d) i++; return P[i - 1].clone().lerp(P[i], (d - cut[i - 1]) / (cut[i] - cut[i - 1])); } };
    for (let i = 0; i < Math.max(3, Math.round(L / 14)); i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(.85, 12, 10), new THREE.MeshBasicMaterial({ color: '#f2cf1c', depthTest: false, transparent: true, fog: false })); o.renderOrder = 23; path.add(o); dots.push(o); }
    for (const [p, c] of [[P[0], '#1f7fd6'], [P[P.length - 1], '#f2cf1c']]) { const o = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 14), new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, fog: false })), w = new THREE.Mesh(new THREE.SphereGeometry(2.9, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false, transparent: true, fog: false })); o.position.copy(p); w.position.copy(p); w.renderOrder = 24; o.renderOrder = 25; path.add(w, o); }
    return P;
  }
  function tag(html, p, cls, click) { const e = document.createElement(click ? 'button' : 'div'); e.className = 'tag3 ' + cls; e.innerHTML = html; if (click) e.onclick = click; $('c3tags').append(e); tags.push({ e, p, end: cls.startsWith('end'), far: cls === 'far' }); }

  /* ---------- หน้าจอ ---------- */
  const steps = () => C.from && C.to ? A().route(C.from, C.to) : null, outside = s => new Set(s.flatMap(x => (x.edges || []).flatMap(e => [n(e.from).building, n(e.to).building]))).size > 1;
  const mode = () => C.pick ? C.b ? 'floor' : 'all' : 'route';
  const what = b => L(b.note_th, b.note_en) || A().nm(b).replace(/^(อาคาร|Building) \S+?,? /, '');
  const label = id => { const k = n(id); return `${esc(A().nm(k))}<small>${esc(A().full(k))}</small>`; };
  function view(now) { // จัดมุมกล้องตามโหมด
    if (!ren || $('c3').hidden) return; if (mode() === 'route' && path.userData.pts) { const P = path.userData.pts; fly(frameOn([...P, ...P.map(p => p.clone().setY(p.y + 10))], innerWidth >= 860 ? -.42 : -.98, .8, 130), now); } else fly(frameOn(pts, baseYaw(), innerWidth >= 860 ? .72 : .74), now);
  }
  function render(now) {
    const m = mode(), S = A().S, st = m === 'route' ? steps() : null, out = st && outside(st), flat = m === 'floor' || m === 'route' && !out;
    for (const [k, el, ask] of [['from', 'cFrom', L('แตะเลือกจุดที่คุณอยู่', 'Where are you?')], ['to', 'cTo', L('แตะเลือกห้องที่จะไป', 'Which room?')]]) { $(el).setAttribute('aria-pressed', C.pick === k); $(el + 'T').innerHTML = C[k] ? label(C[k]) : `<em>${ask}</em>`; }
    if (!flat && !dead) { init(); if (!dead && night !== isDark()) build(); }
    $('c3').hidden = $('c3tags').hidden = flat || dead; $('c2').hidden = !flat; $('cHint').hidden = m !== 'all' || dead; $('cFind').hidden = m !== 'all'; $('cAll').hidden = m !== 'floor'; $('cStroll').hidden = !(m === 'route' && st && !dead && Stroll.run(st)); $('cScan').hidden = !(m === 'all' && C.pick === 'from' && C.to); $('cFloors').hidden = m !== 'floor'; $('cGo').hidden = $('cWheel').hidden = m !== 'route' || !st;
    $('campus').dataset.mode = m; $('cList').className = m === 'all' ? 'cards' : 'rows'; tags = []; $('c3tags').replaceChildren();
    const B = real(), who = C.pick === 'from';
    if (m === 'all') {
      $('cTitle').textContent = who ? L('ตอนนี้คุณอยู่ตึกไหน', 'Which building are you in?') : L('จะไปตึกไหน', 'Which building are you going to?');
      $('cList').innerHTML = B.map(b => `<button data-b="${b.id}"><i>${b.icon ? A().ic(b.icon) : esc(b.id)}</i><b>${esc(b.icon ? A().sh(b) : what(b))}</b><small>${b.icon ? esc(what(b)) : L(`${b.floors} ชั้น`, b.floors > 1 ? `${b.floors} floors` : '1 floor')}</small></button>`).join('') + A().map.nodes.filter(k => k.type === 'entry' && (A().bld(k.building).walkway || k.gate)).map(k => `<button data-pick="${k.id}">${A().ic(k.icon)}<b>${esc(A().nm(k))}</b><small>${L('ด้านนอก', 'Outside')}</small></button>`).join('');
      if (!dead) { drawPath(null); for (const b of B) { const [x, z, w, d] = b.plates['*'][0]; tag(`<b>${esc(A().sh(b))}</b><small>${esc(what(b))}</small>`, new THREE.Vector3(x + w / 2, tall(b) + 3, z + d / 2), 'bld', () => enter(b.id)); tags[tags.length - 1].far = b.frame === false; } for (const b of A().map.buildings.filter(b => b.context && !b.future && !b.quiet)) { const [x, z, w, d] = b.plates['*'][0]; tag(`<b>${esc(A().sh(b))}</b>`, new THREE.Vector3(x + w / 2, tall(b) + 2, z + d / 2), 'far', null); } for (const k of A().map.nodes.filter(k => k.type === 'entry' && (A().bld(k.building).walkway || k.gate))) tag(`${A().ic(k.icon)}<b>${esc(A().sh(k))}</b>`, new THREE.Vector3(k.x + 6, 2, k.y + 9), 'spot', () => choose(k.id)); }
    } else if (m === 'floor') {
      const b = A().bld(C.b), z = { b: C.b, f: C.f }; A().maps($('c2'), [z], { at: C.from && C.pick !== 'from' ? C.from : null, dest: C.to, tap: true });
      $('cFloors').innerHTML = A().floorsOf(b).reverse().map(f => `<button data-f="${f}" aria-pressed="${f === C.f}" aria-label="${A().fl(f)}"><small>${L('ชั้น', 'Fl.')}</small>${f}</button>`).join(''); $('cFloors').hidden = A().floorsOf(b).length < 2;
      const keep = t => `<span style="white-space:nowrap">${esc(t)}</span>`; $('cTitle').innerHTML = who ? L(`คุณอยู่ใกล้ห้องไหน ${keep('ใน' + b.short_th)}`, `Which room are you near in ${keep(b.short_en)}?`) : L(`จะไปห้องไหน ${keep('ใน' + b.short_th)}`, `Which room in ${keep(b.short_en)}?`);
      $('cList').innerHTML = A().map.nodes.filter(k => k.building === C.b && (k.up || k.floor) === C.f && !k.gone && (k.type === 'poi' && !k.hub || who && ['entry', 'lift', 'stairs'].includes(k.type))).map(k => `<button data-pick="${k.id}">${A().ic(k.icon || k.type)}<b>${esc(A().nm(k))}</b></button>`).join('');
    } else {
      $('cList').innerHTML = ''; if (!st) { $('cTitle').textContent = L('ยังไม่มีทางไป ทางปิดอยู่ โทรถาม 054-719000', 'No route right now. Call 054-719000.'); if (!dead) drawPath(null); }
      else {
        $('cTitle').innerHTML = `<b>${Route.minutes(st, A().speed())}</b> ${L('นาที', 'min')} <span>${Route.total(st)} ${L('เมตร', 'm')}${st.some(s => s.kind === 'stairs' || s.step) ? L(' มีบันได', ', with stairs') : A().climb(n(C.to)) ? L(' แล้วขึ้นบันไดในตึก', ', then stairs inside') : A().rough(st) ? '' : L(' ไม่ผ่านบันได', ', no stairs')}</span>`; $('cWheel').setAttribute('aria-checked', S.wheel);
        if (out && !dead) { const P = drawPath(st); path.userData.pts = P; tag(`<b>${esc(A().sh(n(C.from)))}</b><small>${esc(A().fl(n(C.from).floor))}</small>`, P[0].clone().setY(P[0].y + 4), 'end', null); tag(`<b>${esc(A().sh(n(C.to)))}</b><small>${esc(A().full(n(C.to)))}</small>`, P[P.length - 1].clone().setY(P[P.length - 1].y + 4), 'end to', null); }
        else A().maps($('c2'), A().routeZones(st), { steps: st, at: C.from, dest: C.to });
      }
    }
    requestAnimationFrame(() => { document.documentElement.style.setProperty('--ctop', `${$('cTop').offsetHeight}px`); document.documentElement.style.setProperty('--csheet', `${$('cSheet').offsetHeight}px`); if (!$('c3').hidden) { view(now); wake(); } });
  }
  function enter(b) { C.b = b; const o = C[C.pick]; C.f = o && n(o).building === b ? n(o).up || n(o).floor : A().floorsOf(A().bld(b))[0]; if (b && A().bld(b).walkway) return choose(o); render(); }
  function choose(id) {
    const other = C.pick === 'from' ? 'to' : 'from'; if (A().pl(id) === A().pl(C[other])) return A().tip(L('ต้นทางกับปลายทางเป็นที่เดียวกัน เลือกใหม่อีกครั้ง', 'Start and end are the same place. Choose again.'), 3500);
    C[C.pick] = id; C.b = null; C.pick = C[other] ? null : other; $('cq').value = ''; search(''); render();
  }
  function search(t) { const on = !!t.trim(); $('campus').classList.toggle('finding', on); $('cFound').hidden = !on; if (!on) return $('cFound').replaceChildren(); const r = roomSearch.match(t), lost = r.lost || [], who = C.pick === 'from', q = t.trim().toLowerCase(), more = who ? A().map.nodes.filter(k => ['lift', 'stairs'].includes(k.type) && (k.name_th.includes(q) || k.name_en.toLowerCase().includes(q))).map(k => k.id) : []; const ids = [...new Set([...r.ids, ...more])];
    $('cFound').innerHTML = r.kind === 'urgent' ? `<p class="say"><b>${L('บอกเจ้าหน้าที่ใกล้ที่สุดทันที หรือโทร 1669', 'Tell the nearest staff member now, or call 1669')}</b></p>` : ids.length ? ids.map(id => `<button data-pick="${id}">${A().ic(n(id).icon || n(id).type)}<b>${esc(A().nm(n(id)))}</b><small>${esc(A().full(n(id)))}</small></button>`).join('') : `<p class="say">${lost.length ? esc(L(`${lost[0].name_th} ย้ายแล้ว ยังไม่มีที่ใหม่ในแผนที่ โทรถาม 054-719000`, `${A().nm(lost[0])} has moved. Please call 054-719000.`)) : L('ไม่พบห้องนี้ ลองคำอื่น', 'No room found. Try another word.')}</p>`; }
  function open({ from, to } = {}) { Stroll.close(); const S = A().S; C.from = from ?? (S.known ? S.start : null); C.to = to ?? null; if (C.from === C.to) C.to = null; C.b = null; C.pick = !C.from ? 'from' : !C.to ? 'to' : null; A().show('campus'); $('cq').value = ''; search(''); render(true); }

  $('cBack').onclick = () => { if (C.b) { C.b = null; return render(); } A().home(); };
  $('cStroll').onclick = () => { Stroll.start(C.from, C.to); };
  $('cScan').onclick = () => A().scanSign(false, C.to);
  $('cAll').onclick = () => { C.b = null; render(); };
  for (const [el, k] of [['cFrom', 'from'], ['cTo', 'to']]) $(el).onclick = () => { C.pick = k; C.b = null; render(); };
  $('cSwap').onclick = () => { [C.from, C.to] = [C.to, C.from]; C.b = null; C.pick = !C.from ? 'from' : !C.to ? 'to' : null; render(); };
  $('cSheet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.b) enter(b.dataset.b); else if (b.dataset.pick) choose(b.dataset.pick); });
  $('c2').addEventListener('click', e => { const h = e.target.closest('[data-room]'); if (h && mode() === 'floor') { const k = n(h.dataset.room); if (C.pick === 'to' && ['lift', 'stairs', 'entry'].includes(k.type)) return A().tip(L('จุดนี้เป็นทางผ่าน แตะที่ห้องแทน', 'That is a passage. Tap a room instead.'), 2600); choose(k.id); } });
  $('cFloors').onclick = e => { const b = e.target.closest('button'); if (b) { C.f = +b.dataset.f; render(); } };
  $('cWheel').onclick = () => { A().S.wheel = !A().S.wheel; render(); };
  $('cGo').onclick = () => { const S = A().S; S.start = A().pl(C.from); S.known = true; S.manual = true; A().plan(C.to); };
  $('cq').addEventListener('input', () => search($('cq').value)); $('fcFind').addEventListener('submit', e => { e.preventDefault(); $('cq').blur(); });
  const stage = { get ren() { return ren; }, get scene() { return scene; }, get cam() { return cam; }, get root() { return root; }, get night() { return night; }, ready: () => ren && !dead && !$('c3').hidden, wake, get drive() { return drive; },
    set drive(f) { drive = f; if (f) path.visible = false; else { path.visible = true; cam.fov = 32; cam.near = 1; cam.far = 1600; } },
    names(end) { tags = []; $('c3tags').replaceChildren(); for (const b of A().map.buildings.filter(b => !b.hidden && !b.walkway && !b.future && !b.quiet && b.id !== end.building)) { const [x, z, w, d] = b.plates['*'][0]; tag(`<b>${esc(A().sh(b))}</b>`, new THREE.Vector3(x + w / 2, Math.min(tall(b), 13), z + d / 2), 'far', null); } tag(`<b>${esc(A().sh(end))}</b>`, new THREE.Vector3(end.x, 7.6, end.y), 'end to', null); } };
  return { open, stage, back() { render(true); }, get debug() { return { scene, cam }; }, get state() { return { ...C, mode: mode(), gl: !!ren }; } };
})();
window.Campus = Campus;
