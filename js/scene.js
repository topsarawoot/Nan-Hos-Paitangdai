// ฉาก 3 มิติ: ลูกศรนำทาง + ทางเดินจำลองที่สร้างจาก map.json (โหมดกล้องจริงจะซ่อนทางเดิน เหลือแต่ลูกศร)
const Scene = (() => {
  const RAD = Math.PI / 180, EYE = 1.55, HALF = 1.5, TALL = 2.8;
  const C = { deep: '#4a2852', mint: '#ead9ef', wall: '#faf7fb', red: '#7d3f9f', floor: '#e7e2ea' };
  let ren, scene, cam, world, arrow, chev = [], pin, ring, map, g, floorNow = 1, real = false, detail = true, guiding = true;
  let pose = { x: 0, z: 0, h: 0, p: 0 }, look = { h: 0, p: 0 }, target = null, legLeft = 99, tween = null, trail, legs = [], gem, disc, size = 1, quat = null, floors = {}, yaw = null;
  const Y = new THREE.Vector3(0, 1, 0), spin = new THREE.Quaternion();
  const dir = h => [Math.sin(h * RAD), -Math.cos(h * RAD)];

  function paint(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  const font = (px, w = 700) => `${w} ${px}px "Plex Thai", "IBM Plex Sans Thai", "Noto Sans Thai", sans-serif`;
  function fit(x, text, w, px) { x.font = font(px); while (x.measureText(text).width > w && px > 12) x.font = font(px -= 2); }

  const T = {};
  function textures() {
    T.wall = paint(128, 360, (x, w, h) => {
      let gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ece5ef'); gr.addColorStop(.12, C.wall); gr.addColorStop(1, '#ffffff');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
      gr = x.createLinearGradient(0, 232, 0, h); gr.addColorStop(0, C.mint); gr.addColorStop(1, '#dcc3e3'); x.fillStyle = gr; x.fillRect(0, 232, w, 128);
      x.fillStyle = C.deep; x.fillRect(0, 344, w, 16); x.fillStyle = '#b98fc6'; x.fillRect(0, 230, w, 4);
    });
    T.floor = paint(256, 256, (x, w, h) => {
      x.fillStyle = C.floor; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { x.fillStyle = i % 3 ? 'rgba(150,130,158,.16)' : 'rgba(255,255,255,.5)'; x.fillRect((i * 73) % w, (i * 151) % h, 2, 2); }
      x.strokeStyle = 'rgba(110,85,120,.28)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h);
    });
    T.ceil = paint(128, 128, (x, w, h) => { x.fillStyle = '#f2eef4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9d0dd'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); });
    T.glow = paint(64, 128, (x, w, h) => { const r = x.createRadialGradient(32, 64, 2, 32, 64, 62); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); });
    T.shade = paint(64, 64, (x, w, h) => { const r = x.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(50,24,60,.42)'); r.addColorStop(1, 'rgba(50,24,60,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); });
  }

  const doorTex = kind => paint(440, 460, (x, w, h) => {
    if (kind === 'lift') {
      x.fillStyle = '#5b6d72'; x.fillRect(0, 0, w, h);
      for (const a of [22, 222]) { const gr = x.createLinearGradient(a, 0, a + 196, 0); gr.addColorStop(0, '#b9c6c9'); gr.addColorStop(.5, '#eaf0f1'); gr.addColorStop(1, '#a5b4b8'); x.fillStyle = gr; x.fillRect(a, 22, 196, h); }
      x.fillStyle = '#5b6d72'; x.fillRect(218, 22, 4, h); return;
    }
    if (kind === 'stairs') {
      x.fillStyle = '#dccfe1'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 11; i++) { const y = h - (i + 1) * 36, k = i * 9; x.fillStyle = i % 2 ? '#f5f0f7' : '#e8deed'; x.fillRect(k, y, w - 2 * k, 36); x.fillStyle = C.red; x.fillRect(k, y, w - 2 * k, 5); }
      x.strokeStyle = C.deep; x.lineWidth = 12; x.beginPath(); x.moveTo(14, h - 150); x.lineTo(118, 40); x.moveTo(w - 14, h - 150); x.lineTo(w - 118, 40); x.stroke(); return;
    }
    x.fillStyle = C.deep; x.fillRect(0, 0, w, h);
    for (const a of [16, 224]) {
      x.fillStyle = kind === 'entry' ? '#e8d9f0' : '#f7faf9'; x.fillRect(a, 16, 200, h);
      x.fillStyle = kind === 'entry' ? '#f8f2fb' : '#d9c0e2'; x.fillRect(a + 48, 60, 104, 190);
      x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.moveTo(a + 60, 250); x.lineTo(a + 112, 60); x.lineTo(a + 134, 60); x.lineTo(a + 82, 250); x.fill();
      x.fillStyle = '#86758c'; x.fillRect(a === 16 ? 190 : 236, 270, 14, 90);
    }
  });
  const signTex = (text, w = 640, h = 112, bg = C.deep) => paint(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; fit(x, text, w - 40, h * .6); x.fillText(text, w / 2, h * .55);
  });
  const qrTex = n => paint(420, 590, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = C.red; x.fillRect(0, 0, w, 128);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = font(46); x.fillText('หลงทาง?', 26, 44); x.font = font(34, 600); x.fillText('สแกนนำทาง', 26, 94);
    x.beginPath(); x.arc(w - 70, 64, 52, 0, 7); x.fill(); x.fillStyle = C.deep; x.textAlign = 'center'; x.font = font(62); x.fillText(n.mark || '', w - 70, 68);
    const q = qrcode(0, 'M'); q.addData('https://topsarawoot.github.io/Nan-Hos-WhichWay/#' + n.id); q.make(); const k = q.getModuleCount(), m = 340 / k;
    for (let r = 0; r < k; r++) for (let c = 0; c < k; c++) if (q.isDark(r, c)) x.fillRect(40 + c * m, 154 + r * m, m + .5, m + .5);
    fit(x, n.name_th, w - 40, 40); x.fillText(n.name_th, w / 2, 546);
  });

  const mat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o });
  const onWall = (geo, m, n, h, y, off = .02, side = 0) => {
    const [dx, dz] = dir(h), me = new THREE.Mesh(geo, m);
    me.position.set(n.x + dx * (HALF - off) - dz * side, y, n.y + dz * (HALF - off) + dx * side); me.rotation.y = -h * RAD; return me;
  };

  const markTex = (n, color) => paint(200, 200, x => { x.fillStyle = color; x.beginPath(); x.arc(100, 100, 100, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(100, 100, 80, 0, 7); x.fill(); x.fillStyle = '#2d1736'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(104); x.fillText(n, 100, 106); });
  function strip(x1, z1, x2, z2, off, w, color, y, op) {
    const flat = Math.abs(x2 - x1) > Math.abs(z2 - z1), len = Math.hypot(x2 - x1, z2 - z1) + w, me = new THREE.Mesh(new THREE.PlaneGeometry(flat ? len : w, flat ? w : len), new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op, depthWrite: op === 1, fog: op === 1, polygonOffset: true, polygonOffsetFactor: -1 }));
    me.rotation.x = -Math.PI / 2; me.position.set((x1 + x2) / 2 + off, y, (z1 + z2) / 2 + off); return me;
  }

  // หนึ่งชุดต่อหนึ่งอาคารหนึ่งชั้น สร้างตอนที่ต้องเห็นเท่านั้น หลายอาคารจึงไม่ทำให้เปิดแอปช้า
  function buildFloor(b, f, parent = world) {
    const mine = n => n.building === b && n.floor === f, isW = id => !!map.buildings?.find(x => x.id === id)?.walkway, link = isW(b), joins = map.edges.filter(e => { const p = g.nodes[e.from], o = g.nodes[e.to]; return e.kind === 'walk' && mine(p) !== mine(o) && !isW(p.building) && !isW(o.building); });
    const G = new THREE.Group(), cells = new Set(), next = new Set(), key = (x, z) => x + ',' + z, lamps = new Set();
    for (const e of map.edges) {
      const p = g.nodes[e.from], o = g.nodes[e.to];
      if (e.kind !== 'walk' || p.floor !== f || o.floor !== f) continue; const own = link ? mine(p) || mine(o) : mine(p) && mine(o); if (!own && !link) continue;
      const [x0, x1] = [Math.min(p.x, o.x), Math.max(p.x, o.x)], [z0, z1] = [Math.min(p.y, o.y), Math.max(p.y, o.y)];
      for (let x = Math.round(x0) - 1; x <= x1 + 1; x++) for (let z = Math.round(z0) - 1; z <= z1 + 1; z++) (own ? cells : next).add(key(x, z));
      if (!own) continue;
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 4));
      for (let i = 0; i <= n; i++) lamps.add(key(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) + ',' + (x1 - x0 > z1 - z0 ? 1 : 0));
    }
    for (const e of joins) { // ต่อตรงเข้าอีกตึก: วาดครึ่งของตัวเอง อีกครึ่งเว้นผนังไว้ให้มองทะลุ
      const [p, o] = mine(g.nodes[e.from]) ? [g.nodes[e.from], g.nodes[e.to]] : [g.nodes[e.to], g.nodes[e.from]], mx = (p.x + o.x) / 2, mz = (p.y + o.y) / 2;
      // A zone may consist of joins alone. Continue the preview floor around
      // the landing so half-metre endpoints do not end on a wall face.
      if (parent !== world) {
        for (let x=Math.round(p.x)-1; x<=Math.round(p.x)+1; x++)
          for (let z=Math.round(p.y)-1; z<=Math.round(p.y)+1; z++) cells.add(key(x,z));
      }
      for (const [a, c, to] of [[[mx, mz], [o.x, o.y], next], [[p.x, p.y], [mx, mz], cells]]) for (let x = Math.round(Math.min(a[0], c[0])) - (a[1] === c[1] ? 0 : 1); x <= Math.max(a[0], c[0]) + (a[1] === c[1] ? 0 : 1); x++) for (let z = Math.round(Math.min(a[1], c[1])) - (a[1] === c[1] ? 1 : 0); z <= Math.max(a[1], c[1]) + (a[1] === c[1] ? 1 : 0); z++) { if (to === cells) next.delete(key(x, z)); to.add(key(x, z)); }
    }
    for (const k of cells) next.delete(k);
    const list = [...cells].map(k => k.split(',').map(Number)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), E = new THREE.Euler();
    const inst = (geo, m, items) => { const I = new THREE.InstancedMesh(geo, m, items.length); items.forEach(([x, y, z, rx, ry, c], i) => { q.setFromEuler(E.set(rx, ry, 0, 'YXZ')); I.setMatrixAt(i, M.compose(v.set(x, y, z), q, one)); if (c) I.setColorAt(i, new THREE.Color(c)); }); I.frustumCulled = false; G.add(I); return I; };
    const sq = new THREE.PlaneGeometry(1, 1);
    inst(sq, mat(T.floor), list.map(([x, z]) => [x, 0, z, -Math.PI / 2, 0])).name='floor';
    inst(sq, mat(T.ceil), list.map(([x, z]) => [x, TALL, z, Math.PI / 2, 0]));
    const wall = [], rail = [], open = new Set(); // ช่องประตูไม่มีราวจับพาดผ่าน
    // ผนังวางตามช่องละ 1 ม. จุดที่พิกัดลงท้ายครึ่งเมตรจึงมีผนังใกล้กว่า 1.5 ม. เลื่อนประตูและป้ายมาอยู่หน้าผนังจริง ไม่ให้จมหรือโดนมุมบัง
    const last = (n, dx, dz) => { let x = Math.round(n.x), z = Math.round(n.y); for (let i = 0; i < 3 && cells.has(key(x + dx, z + dz)); i++) { x += dx; z += dz; } return [x, z]; };
    const face = (n, h) => {
      const [dx, dz] = dir(h).map(Math.round), v = dx ? n.x : n.y; if (h % 90 || Number.isInteger(n.x) && Number.isInteger(n.y)) return n;
      const [x, z] = last(n, dx, dz), gap = ((dx ? x : z) - v) * (dx || dz) + .5, o = { ...n }, c = dx ? n.y : n.x, at = k => cells.has(dx ? key(x, k) : key(k, z));
      let lo = Math.round(c), hi = lo; while (lo > c - 4 && at(lo - 1)) lo--; while (hi < c + 4 && at(hi + 1)) hi++; // ช่วงผนังที่ว่าง ป้ายกว้าง 2.5 ม. ต้องอยู่ในช่วงนี้
      if (gap < HALF && gap >= .4) { o.x += dx * (gap - HALF); o.y += dz * (gap - HALF); } if (hi - lo + 1 >= 2.6) o[dx ? 'y' : 'x'] = Math.max(lo + .8, Math.min(hi - .8, c)); return o;
    };
    for (const n of map.nodes) if (mine(n) && !n.at && n.door_heading != null && n.door_heading % 90 === 0) { const [dx, dz] = dir(n.door_heading).map(Math.round), [x, z] = last(n, dx, dz); if (!Number.isInteger(n.x) || !Number.isInteger(n.y)) for (const k of [-1, 0, 1]) open.add(key(x - dz * k, z + dx * k) + ',' + n.door_heading); }
    for (const n of map.nodes) if (mine(n) && !n.at && n.door_heading != null) { const [dx, dz] = dir(n.door_heading).map(Math.round); for (const k of [-1, 0, 1]) open.add(key(n.x + dx - dz * k, n.y + dz + dx * k) + ',' + n.door_heading); }
    for (const [x, z] of list) for (const h of [0, 90, 180, 270]) {
      const [dx, dz] = dir(h).map(Math.round); if (cells.has(key(x + dx, z + dz)) || next.has(key(x + dx, z + dz)) || next.has(key(x, z))) continue;
      const tint = h % 180 ? '#efe9f2' : '#ffffff';
      wall.push([x + dx * .5, TALL / 2, z + dz * .5, 0, -h * RAD, tint]);
      if (!open.has(key(x, z) + ',' + h)) rail.push([x + dx * .44, .94, z + dz * .44, 0, -h * RAD, h % 180 ? '#b57fb6' : '#c48cbd']);
    }
    inst(new THREE.PlaneGeometry(1, TALL), mat(T.wall), wall).name='wall';
    inst(new THREE.BoxGeometry(1, .1, .05), new THREE.MeshBasicMaterial(), rail).name='rail';
    const L = [...lamps].map(k => k.split(',').map(Number));
    inst(new THREE.PlaneGeometry(.42, 1.5), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), L.map(([x, z, r]) => [x, TALL - .015, z, Math.PI / 2, r ? Math.PI / 2 : 0]));
    inst(new THREE.PlaneGeometry(1.7, 3), mat(T.glow, { transparent: true, depthWrite: false }), L.map(([x, z, r]) => [x, .012, z, -Math.PI / 2, r ? Math.PI / 2 : 0]));

    for (const p of map.nodes) {
      if (!mine(p) || p.at) continue; let n = p.door_heading == null ? p : face(p, p.door_heading);
      if (n.door_heading != null) {
        const lift = n.type === 'lift', st = n.type === 'stairs';
        const door = onWall(new THREE.PlaneGeometry(st ? 2.6 : 2.1, st ? 2.4 : 2.15), mat(doorTex(lift ? 'lift' : st ? 'stairs' : n.type)), n, n.door_heading, st ? 1.2 : 1.075, .03);
        door.userData.door = n.id; door.userData.back = Math.max(0, Math.abs((p.x - n.x) * Math.round(dir(p.door_heading)[0]) + (p.y - n.y) * Math.round(dir(p.door_heading)[1]))); // ผนังใกล้กว่าปกติเท่าไร ทัวร์ถอยกล้องเท่านั้น
        G.add(door);
        G.add(onWall(new THREE.BoxGeometry(2.5, .4, .06), mat(signTex(n.name_th)), n, n.door_heading, 2.46, .05));
        if (n.type === 'poi') {
          const [dx, dz] = dir(n.door_heading), s = new THREE.Mesh(new THREE.BoxGeometry(1.15, .34, .05), mat(signTex(n.short_th, 460, 136, C.red)));
          const along = g.adj[n.id].some(a => a.h != null && Math.abs(Route.diff(a.h, n.door_heading)) > 60 && Math.abs(Route.diff(a.h, n.door_heading)) < 120);
          if (along) { s.position.set(n.x + dx * .9 - dz * 1.35, 2.36, n.y + dz * .9 + dx * 1.35); s.rotation.y = -(n.door_heading + 90) * RAD; G.add(s); }
          // เก้าอี้รอเรียก
          for (let i = 0; i < 4; i++) for (const [w, h, d, y, b] of [[.46, .06, .42, .44, .3], [.46, .44, .05, .72, .08]]) {
            const c = onWall(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: b === .3 ? '#935aa2' : '#7d519f' }), n, n.door_heading, y, b, 2.1 + i * .54); G.add(c);
          }
        }
      }
      if (p.qr) n = face(p, p.sign_heading);
      if (n.qr && parent === world) { const same = n.sign_heading === n.door_heading; const qr = onWall(new THREE.BoxGeometry(.62, .87, .03), mat(qrTex(n)), n, n.sign_heading, 1.42, .03, same ? -1.7 : 0); qr.userData.qr = true; G.add(qr); }
    }
    // ปลายทางเชื่อมที่ไปต่อเข้าอีกอาคาร: ถ้าอาคารนั้นไม่ได้แสดงอยู่ ให้เห็นเป็นประตูปิด ไม่เป็นช่องมืด
    G.userData.caps = []; for (const e of link ? map.edges : joins) { const p = g.nodes[e.from], o = g.nodes[e.to]; if (e.kind !== 'walk' || mine(p) === mine(o)) continue; const [w, d] = mine(p) ? [p, o] : [o, p], h = Math.round(Math.atan2(d.x - w.x, -(d.y - w.y)) / RAD), cap = new THREE.Group(); cap.add(...[-90, 90].map(k => onWall(new THREE.PlaneGeometry(3.1, TALL), mat(T.wall), d, h + k, TALL / 2, 0)), onWall(new THREE.PlaneGeometry(3, TALL), mat(T.wall), d, h, TALL / 2, .06), onWall(new THREE.PlaneGeometry(2.1, 2.15), mat(doorTex('entry')), d, h, 1.075, .1), onWall(new THREE.BoxGeometry(2.5, .4, .06), mat(signTex(map.buildings.find(x => x.id === d.building).short_th)), d, h, 2.46, .12)); cap.userData.z = d.building + ':' + d.floor; G.add(cap); G.userData.caps.push(cap); }
    G.visible = false; parent.add(G); return G;
  }

  function arrowShape(k = 0) {
    const s = new THREE.Shape(), w = .17 + k, y0 = -.42 - k;
    s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, .06 - k * .4); s.lineTo(.4 + k * 2.1, .06 - k * .4); s.lineTo(0, .56 + k * 1.5); s.lineTo(-.4 - k * 2.1, .06 - k * .4); s.lineTo(-w, .06 - k * .4); s.closePath(); return s;
  }

  function init(canvas, m, graph) {
    map = m; g = graph;
    ren = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    scene = new THREE.Scene(); scene.fog = new THREE.Fog('#ece4ef', 9, 38);
    cam = new THREE.PerspectiveCamera(64, 1, .05, 90); cam.rotation.order = 'YXZ';
    world = new THREE.Group(); scene.add(world);
    textures();
    scene.add(new THREE.AmbientLight('#ffffff', .62)); const sun = new THREE.DirectionalLight('#ffffff', .6); sun.position.set(-2, 5, 3); scene.add(sun);
    arrow = new THREE.Group(); trail = new THREE.Group(); scene.add(trail);
    const geo = new THREE.ExtrudeGeometry(arrowShape(), { depth: .1, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 });
    const rim = new THREE.ExtrudeGeometry(arrowShape(.055), { depth: .05, bevelEnabled: false });
    const body = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#f2cf1c', fog: false })), edge = new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#4a2852', fog: false }));
    for (const o of [body, edge]) o.rotation.x = -Math.PI / 2; edge.position.y = -.03;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), mat(T.shade, { transparent: true, depthWrite: false, fog: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = -.2;
    arrow.add(sh, edge, body); scene.add(arrow);
    // ลูกศรอยู่หน้าสุดเสมอ แม้ยืนชิดผนัง
    [sh, edge, body].forEach((o, i) => { o.material.transparent = true; o.renderOrder = 10 + i; }); sh.material.depthTest = false; sh.onBeforeRender = r => { r.state.buffers.depth.setMask(true); r.clearDepth(); };
    const cs = new THREE.Shape(); [[-.42, -.2], [0, .16], [.42, -.2], [.42, .04], [0, .42], [-.42, .04]].forEach(([x, y], i) => i ? cs.lineTo(x, y) : cs.moveTo(x, y));
    const cg = new THREE.ShapeGeometry(cs); cg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false, depthWrite: false })); c.scale.setScalar(.52); c.renderOrder = 3; scene.add(c); chev.push(c); }
    gem = new THREE.Mesh(new THREE.OctahedronGeometry(.3), new THREE.MeshLambertMaterial({ color: '#7d3fb0', emissive: '#7d3fb0', emissiveIntensity: .35, fog: false })); gem.scale.y = 1.5; scene.add(gem);
    disc = new THREE.Mesh(new THREE.CircleGeometry(.44, 40), new THREE.MeshBasicMaterial({ fog: false, polygonOffset: true, polygonOffsetFactor: -3 })); disc.rotation.x = -Math.PI / 2; scene.add(disc); 
    pin = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.2, .5, 24), new THREE.MeshLambertMaterial({ color: '#f2cf1c' })); cone.rotation.x = Math.PI; cone.position.y = -.38;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.26, 24, 16), new THREE.MeshLambertMaterial({ color: '#f2cf1c' })), dot = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff' })); dot.position.z = .17; const dot2 = dot.clone(); dot2.position.z = -.17;
    pin.add(cone, ball, dot, dot2); scene.add(pin);
    ring = new THREE.Mesh(new THREE.RingGeometry(.42, .56, 40), new THREE.MeshBasicMaterial({ color: '#f2cf1c', transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
    let last = 0;
    const loop = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (!previewing && canvas.offsetParent !== null) frame(t / 1000, dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const fwd = new THREE.Vector3();

  function frame(t, dt) {
    const c = ren.domElement, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const pr = ren.getPixelRatio(); if (c.width !== Math.floor(w * pr) || c.height !== Math.floor(h * pr)) { ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h > 1 ? 56 : 66; cam.updateProjectionMatrix(); }
    if (tween) { tween.k = Math.min(1, tween.k + dt / tween.d); tween.f(ease(tween.k)); if (tween.k >= 1) { const done = tween.done; tween = null; done && done(); } }
    cam.position.set(pose.x, EYE, pose.z);
    if (real && quat) cam.quaternion.slerp(quat, 1 - Math.pow(.0005, dt)); // low-pass กันลูกศรสั่น
    else cam.rotation.set((pose.p + look.p) * RAD, -(pose.h + look.h) * RAD, 0);
    cam.updateMatrixWorld(); cam.getWorldDirection(fwd);
    const show = target != null, bob = still.matches ? 0 : Math.sin(t * 2.6) * .03;
    arrow.visible = show && guiding; ring.visible = disc.visible = show && detail && !!pin.at; pin.visible = ring.visible && pin.goal; gem.visible = ring.visible && !pin.goal; trail.visible = show && detail;
    if (show) {
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), facing = Math.abs(Route.diff(target, Math.atan2(fwd.x, -fwd.z) / RAD)) < 24;
      size += ((facing ? .62 : 1) - size) * Math.min(1, dt * 6); const small = (cam.aspect > 1 ? .7 : .5) * size; // หันถูกทางแล้วลูกศรเล็กลง เปิดทางให้เห็นหมุด
      arrow.position.copy(cam.position).addScaledVector(fwd, 2.1).addScaledVector(up, (cam.aspect > 1 ? -.34 : -.2) - (1 - size) * .75 + bob);
      const b = -target * RAD, l = Math.hypot(fwd.x, fwd.z) || 1;
      yaw = yaw == null ? b : yaw + Math.atan2(Math.sin(b - yaw), Math.cos(b - yaw)) * Math.min(1, dt * 9);
      // เอียงลูกศรเข้าหาคนมอง ให้เห็นหน้าลูกศรชัดไม่ว่าจะชี้ทางไหน
      arrow.quaternion.setFromAxisAngle(up.set(-fwd.z / l, 0, fwd.x / l), 34 * RAD).multiply(spin.setFromAxisAngle(Y, yaw));
      arrow.scale.setScalar(small);
    }
    const ph = still.matches ? .3 : (t * .7) % 1, L0 = legs[0], s0 = L0 ? Math.max(0, Math.min(L0.len, (pose.x - L0.x1) * L0.ux + (pose.z - L0.z1) * L0.uz)) : 0;
    chev.forEach((o, i) => { // ลายวิ่งไปตามเส้น เลี้ยวตามทางจริง
      let s = s0 + 1.1 + (i + ph) * .95, l = 0; while (legs[l] && s > legs[l].len) s -= legs[l++].len; const q = legs[l]; o.visible = show && detail && !!q; if (!q) return;
      o.position.set(q.x1 + q.ux * s + q.off, .03, q.z1 + q.uz * s + q.off); o.rotation.y = -q.h * RAD; o.material.opacity = Math.min(1, (i + ph) * 1.4) * (1 - Math.max(0, i + ph - 5) / 2);
    });
    if (pin.at) { const far = Math.hypot(pin.at.x - pose.x, pin.at.y - pose.z), sc = Math.max(.55, Math.min(2.6, far * .11)); gem.position.set(pin.at.x, 1.5 + bob * 2, pin.at.y); gem.scale.set(sc, sc * 1.5, sc); gem.rotation.y = still.matches ? .6 : t * 1.4; disc.position.set(pin.at.x, .02, pin.at.y); disc.rotation.z = -(target ?? 0) * RAD; pin.scale.setScalar(Math.max(1, sc)); pin.position.set(pin.at.x, 1.95 + bob * 2, pin.at.y); pin.rotation.y = -(pose.h + look.h) * RAD; ring.position.set(pin.at.x, .025, pin.at.y); const k = still.matches ? 1 : 1 + (t % 1.4) / 1.4; ring.scale.setScalar(k); ring.material.opacity = still.matches ? .8 : 2 - k; }
    for (const k in floors) { floors[k].visible = !real && (k === spotZ || near.has(k)); for (const c of floors[k].userData.caps) c.visible = c.userData.z !== spotZ && !near.has(c.userData.z); }
    ren.render(scene, cam);
    if (api.onWay) { // บอกหน้าจอว่าหมุดอยู่ตรงไหน ถ้าหลุดจอให้บอกว่าต้องหันทางไหน
      if (!show || !detail || !pin.at) return api.onWay(null);
      const far = Math.hypot(pin.at.x - pose.x, pin.at.y - pose.z), v = spot.set(pin.at.x, 1.5 + Math.min(1.2, far * .05), pin.at.y).project(cam), off = far < .5 ? 0 : Route.diff(Math.atan2(pin.at.x - pose.x, -(pin.at.y - pose.z)) / RAD, Math.atan2(fwd.x, -fwd.z) / RAD);
      api.onWay({ x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, out: Math.abs(off) > 75 || Math.abs(v.x) > .92, side: off > 0 ? 1 : -1, far, w, h });
    }
  }
  const spot = new THREE.Vector3();

  // โซนที่ต้องเห็น: จุดที่ยืน และทุกโซนที่ช่วงเดินนี้ผ่าน
  let spotZ = '', near = new Set(); const zk = n => n.building + ':' + n.floor, need = k => { floors[k] ||= buildFloor(...k.split(':').map((v, i) => i ? +v : v)); return k; };
  // A separate scene borrows the renderer, never the navigation camera or its
  // floor cache. Geometry, signs and custom decor live only for this preview.
  let previewing = false;
  function preview() {
    if (previewing) throw Error('Preview already open');
    const canvas = ren.domElement, size = ren.getSize(new THREE.Vector2());
    const stage = new THREE.Scene(), shared = new Set(Object.values(T));
    stage.fog = scene.fog;
    function dispose(group) {
      stage.remove(group);
      group.traverse(o => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) {
          if (m.map && !shared.has(m.map)) m.map.dispose();
          m.dispose();
        }
      });
    }
    previewing = true;
    return {
      canvas, stage, dispose,
      build(n) { return buildFloor(n.building,n.floor,stage); },
      render(lens) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        const pr = ren.getPixelRatio();
        if (canvas.width !== Math.floor(w*pr) || canvas.height !== Math.floor(h*pr)) ren.setSize(w,h,false);
        lens.aspect = w/h;
        lens.updateProjectionMatrix();
        ren.render(stage,lens);
      },
      release() {
        for (const group of [...stage.children]) dispose(group);
        ren.setSize(size.x,size.y,false);
        previewing = false;
      }
    };
  }
  const api = {
    preview, get memory() { return { ...ren.info.memory }; },
    init, swap(m, g2) { map = m; g = g2; for (const k in floors) { world.remove(floors[k]); floors[k].traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(x => x.dispose()); }); } floors = {}; spotZ = ''; near = new Set(); tween = null; }, get pose() { return { ...pose, h: Route.mod(pose.h + look.h), floor: floorNow }; },
    stand(n, h) { floorNow = n.floor; spotZ = need(zk(n)); near = new Set(); pose = { x: n.x, z: n.y, h, p: 0 }; look = { h: 0, p: 0 }; tween = null; },
    aim(h, at, left, goal) { target = h; pin.at = at || null; pin.goal = !!goal; legLeft = left ?? 99; },
    // เส้นนำทาง AR บนพื้นจากช่วงปัจจุบันไปจนสุดชั้น: [{a, b, h, line}]
    path(list) {
      for (const o of [...trail.children]) { o.geometry.dispose(); o.material.dispose(); trail.remove(o); }
      near = new Set(list.flatMap(({ a, b }) => [zk(a), zk(b)])); if (new Set(list.flatMap(({ a, b }) => [a.building, b.building])).size > 1) { const w = map.buildings?.find(x => x.walkway); if (w) near.add(w.id + ':1'); } near.forEach(need);
      legs = list.map(({ a, b, h, color }) => { const len = Math.hypot(b.x - a.x, b.y - a.y), off = 0; trail.add(strip(a.x, a.y, b.x, b.y, off, .34, color, .017, .85)); return { x1: a.x, z1: a.y, ux: (b.x - a.x) / len, uz: (b.y - a.y) / len, len, h, off }; });
    },
    mark(n, color) { chev.forEach(c => c.material.color.set(color === '#e6c71e' ? '#4a2852' : '#f2cf1c')); disc.material.map?.dispose(); disc.material.map = markTex(n.mark || '', color); disc.material.needsUpdate = true; gem.material.color.set(color); gem.material.emissive.set(color); ring.material.color.set(color); },
    put(x, z, f) { pose.x = x; pose.z = z; floorNow = f; },
    showDetail(on, guide=true) { detail = on; guiding=guide; },
    get view() { return { detail, guiding, q: cam.quaternion, fov: cam.fov, aspect: cam.aspect, h: Math.atan2(fwd.x, -fwd.z) / RAD }; },
    look(dh, dp) { look.h += dh; look.p = Math.max(-35, Math.min(30, look.p + dp)); },
    get busy() { return !!tween; },
    walk(to, h, done, speed = 1) {
      const a = { ...pose, h: pose.h + look.h, p: look.p }, turn = Route.diff(h, a.h), dist = Math.hypot(to.x - a.x, to.y - a.z); look = { h: 0, p: 0 };
      pose = { ...a }; const go = () => { tween = { k: 0, d: Math.max(.7, dist / 5.2) / speed, f: k => { pose.x = a.x + (to.x - a.x) * k; pose.z = a.z + (to.y - a.z) * k; legLeft = dist * (1 - k); }, done }; };
      if (Math.abs(turn) < 3 && Math.abs(a.p) < 2) { pose.h = h; pose.p = 0; go(); }
      else tween = { k: 0, d: (.25 + Math.abs(turn) / 200) / speed, f: k => { pose.h = a.h + turn * k; pose.p = a.p * (1 - k); }, done: go };
    },
    turn(h, done) { const a = pose.h + look.h, p = look.p, d = Route.diff(h, a); look = { h: 0, p: 0 }; tween = { k: 0, d: .2 + Math.abs(d) / 220, f: k => { pose.h = a + d * k; pose.p = p * (1 - k); }, done }; },
    real(on) { real = on; detail = guiding = true; if (!on) quat = null; },
    orient(q, snap = false) {
      quat = q;
      // เมื่อผู้ใช้ยืนยันทิศ ไม่ต้องรอการกรองทิศหลายเฟรม
      if (snap) { cam.quaternion.copy(q); cam.getWorldDirection(fwd); }
    },
    // ภาพจุดสังเกต: เรนเดอร์จากฉากเดียวกัน (ของจริงใช้ checkpoint_img ใน map.json)
    snap(n, h, back = 0, w = 480, ht = 340, side = 0) {
      const [dx, dz] = dir(h), c2 = new THREE.PerspectiveCamera(58, w / ht, .05, 90), rt = new THREE.WebGLRenderTarget(w, ht, { samples: 4 }), hide = [arrow, pin, ring, gem, disc, trail, ...chev], was = hide.map(o => o.visible);
      c2.position.set(n.x - dx * back - dz * side, EYE, n.y - dz * back + dx * side); c2.rotation.order = 'YXZ'; c2.rotation.y = -h * RAD; c2.updateMatrixWorld();
      hide.forEach(o => { o.visible = false; }); need(zk(n)); for (const k in floors) floors[k].visible = k === zk(n);
      ren.setRenderTarget(rt); const old = new THREE.Color(); ren.getClearColor(old); ren.setClearColor('#ece4ef', 1); ren.clear(); ren.render(scene, c2);
      const px = new Uint8Array(w * ht * 4); ren.readRenderTargetPixels(rt, 0, 0, w, ht, px); ren.setRenderTarget(null); ren.setClearColor(old, 0); rt.dispose(); hide.forEach((o, i) => { o.visible = was[i]; });
      const cv = document.createElement('canvas'); cv.width = w; cv.height = ht; const x = cv.getContext('2d'), im = x.createImageData(w, ht);
      for (let y = 0; y < ht; y++) im.data.set(px.subarray((ht - 1 - y) * w * 4, (ht - y) * w * 4), y * w * 4);
      for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
      x.putImageData(im, 0, 0); return cv.toDataURL('image/jpeg', .82);
    },
  };
  return api;
})();
