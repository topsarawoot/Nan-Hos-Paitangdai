// ฉาก 3 มิติ: ลูกศรนำทาง + ทางเดินจำลองที่สร้างจาก map.json (โหมดกล้องจริงจะซ่อนทางเดิน เหลือแต่ลูกศร)
const Scene = (() => {
  const RAD = Math.PI / 180, EYE = 1.55, HALF = 1.5, TALL = 2.8;
  const C = { deep: '#0f3d4c', mint: '#cfe8e0', wall: '#f4f8f6', red: '#e2470f', floor: '#dfe6e2' };
  let ren, scene, cam, world, arrow, chev = [], pin, ring, map, g, floorNow = 1, real = false;
  let pose = { x: 0, z: 0, h: 0, p: 0 }, look = { h: 0, p: 0 }, target = null, legLeft = 99, tween = null, quat = null, floors = {}, yaw = null;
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
      let gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e3ebe8'); gr.addColorStop(.12, C.wall); gr.addColorStop(1, '#ffffff');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
      gr = x.createLinearGradient(0, 232, 0, h); gr.addColorStop(0, C.mint); gr.addColorStop(1, '#b3d6cc'); x.fillStyle = gr; x.fillRect(0, 232, w, 128);
      x.fillStyle = C.deep; x.fillRect(0, 344, w, 16); x.fillStyle = '#8fbcb1'; x.fillRect(0, 230, w, 4);
    });
    T.floor = paint(256, 256, (x, w, h) => {
      x.fillStyle = C.floor; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { x.fillStyle = i % 3 ? 'rgba(120,150,145,.16)' : 'rgba(255,255,255,.5)'; x.fillRect((i * 73) % w, (i * 151) % h, 2, 2); }
      x.strokeStyle = 'rgba(70,105,105,.28)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h);
    });
    T.ceil = paint(128, 128, (x, w, h) => { x.fillStyle = '#e9f0ee'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ccd8d5'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); });
    T.glow = paint(64, 128, (x, w, h) => { const r = x.createRadialGradient(32, 64, 2, 32, 64, 62); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); });
    T.shade = paint(64, 64, (x, w, h) => { const r = x.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(10,40,48,.42)'); r.addColorStop(1, 'rgba(10,40,48,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); });
  }

  const doorTex = kind => paint(440, 460, (x, w, h) => {
    if (kind === 'lift') {
      x.fillStyle = '#5b6d72'; x.fillRect(0, 0, w, h);
      for (const a of [22, 222]) { const gr = x.createLinearGradient(a, 0, a + 196, 0); gr.addColorStop(0, '#b9c6c9'); gr.addColorStop(.5, '#eaf0f1'); gr.addColorStop(1, '#a5b4b8'); x.fillStyle = gr; x.fillRect(a, 22, 196, h); }
      x.fillStyle = '#5b6d72'; x.fillRect(218, 22, 4, h); return;
    }
    if (kind === 'stairs') {
      x.fillStyle = '#c4d6d1'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 11; i++) { const y = h - (i + 1) * 36, k = i * 9; x.fillStyle = i % 2 ? '#eef4f2' : '#dbe7e3'; x.fillRect(k, y, w - 2 * k, 36); x.fillStyle = C.red; x.fillRect(k, y, w - 2 * k, 5); }
      x.strokeStyle = C.deep; x.lineWidth = 12; x.beginPath(); x.moveTo(14, h - 150); x.lineTo(118, 40); x.moveTo(w - 14, h - 150); x.lineTo(w - 118, 40); x.stroke(); return;
    }
    x.fillStyle = C.deep; x.fillRect(0, 0, w, h);
    for (const a of [16, 224]) {
      x.fillStyle = kind === 'entry' ? '#bfe3ea' : '#f7faf9'; x.fillRect(a, 16, 200, h);
      x.fillStyle = kind === 'entry' ? '#e8f7f9' : '#a9cfd2'; x.fillRect(a + 48, 60, 104, 190);
      x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.moveTo(a + 60, 250); x.lineTo(a + 112, 60); x.lineTo(a + 134, 60); x.lineTo(a + 82, 250); x.fill();
      x.fillStyle = '#7d9297'; x.fillRect(a === 16 ? 190 : 236, 270, 14, 90);
    }
  });
  const signTex = (text, w = 640, h = 112, bg = C.deep) => paint(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; fit(x, text, w - 40, h * .6); x.fillText(text, w / 2, h * .55);
  });
  const qrTex = name => paint(300, 420, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = C.red; x.fillRect(0, 0, w, 104);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(42); x.fillText('หลงทาง?', w / 2, 34); x.font = font(28, 600); x.fillText('สแกนนำทาง', w / 2, 78);
    let s = 7; for (const c of name) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    x.fillStyle = C.deep; const n = 21, q = 9, ox = (w - n * q) / 2, oy = 122;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { s = (s * 1103515245 + 12345) >>> 0; if ((s >>> 16) % 2) x.fillRect(ox + i * q, oy + j * q, q, q); }
    for (const [a, b] of [[0, 0], [14, 0], [0, 14]]) { x.fillStyle = '#fff'; x.fillRect(ox + a * q - 2, oy + b * q - 2, 7 * q + 6, 7 * q + 6); x.fillStyle = C.deep; x.fillRect(ox + a * q, oy + b * q, 63, 63); x.fillStyle = '#fff'; x.fillRect(ox + a * q + 9, oy + b * q + 9, 45, 45); x.fillStyle = C.deep; x.fillRect(ox + a * q + 18, oy + b * q + 18, 27, 27); }
    fit(x, name, w - 30, 30); x.fillStyle = C.deep; x.fillText(name, w / 2, 366);
  });

  const mat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o });
  const onWall = (geo, m, n, h, y, off = .02, side = 0) => {
    const [dx, dz] = dir(h), me = new THREE.Mesh(geo, m);
    me.position.set(n.x + dx * (HALF - off) - dz * side, y, n.y + dz * (HALF - off) + dx * side); me.rotation.y = -h * RAD; return me;
  };

  function buildFloor(f) {
    const G = new THREE.Group(), cells = new Set(), key = (x, z) => x + ',' + z, lamps = new Set();
    for (const e of map.edges) {
      const a = g.nodes[e.from], b = g.nodes[e.to];
      if (e.kind !== 'walk' || a.floor !== f) continue;
      const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)], [z0, z1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
      for (let x = Math.round(x0) - 1; x <= x1 + 1; x++) for (let z = Math.round(z0) - 1; z <= z1 + 1; z++) cells.add(key(x, z));
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 4));
      for (let i = 0; i <= n; i++) lamps.add(key(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) + ',' + (x1 - x0 > z1 - z0 ? 1 : 0));
    }
    const list = [...cells].map(k => k.split(',').map(Number)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), E = new THREE.Euler();
    const inst = (geo, m, items) => { const I = new THREE.InstancedMesh(geo, m, items.length); items.forEach(([x, y, z, rx, ry, c], i) => { q.setFromEuler(E.set(rx, ry, 0, 'YXZ')); I.setMatrixAt(i, M.compose(v.set(x, y, z), q, one)); if (c) I.setColorAt(i, new THREE.Color(c)); }); I.frustumCulled = false; G.add(I); return I; };
    const sq = new THREE.PlaneGeometry(1, 1);
    inst(sq, mat(T.floor), list.map(([x, z]) => [x, 0, z, -Math.PI / 2, 0]));
    inst(sq, mat(T.ceil), list.map(([x, z]) => [x, TALL, z, Math.PI / 2, 0]));
    const wall = [], rail = [], open = new Set(); // ช่องประตูไม่มีราวจับพาดผ่าน
    for (const n of map.nodes) if (n.floor === f && n.door_heading != null) { const [dx, dz] = dir(n.door_heading).map(Math.round); for (const k of [-1, 0, 1]) open.add(key(n.x + dx - dz * k, n.y + dz + dx * k) + ',' + n.door_heading); }
    for (const [x, z] of list) for (const h of [0, 90, 180, 270]) {
      const [dx, dz] = dir(h).map(Math.round); if (cells.has(key(x + dx, z + dz))) continue;
      const tint = h % 180 ? '#e6eeeb' : '#ffffff';
      wall.push([x + dx * .5, TALL / 2, z + dz * .5, 0, -h * RAD, tint]);
      if (!open.has(key(x, z) + ',' + h)) rail.push([x + dx * .44, .94, z + dz * .44, 0, -h * RAD, h % 180 ? '#c98e55' : '#dca468']);
    }
    inst(new THREE.PlaneGeometry(1, TALL), mat(T.wall), wall); inst(new THREE.BoxGeometry(1, .1, .05), new THREE.MeshBasicMaterial(), rail);
    const L = [...lamps].map(k => k.split(',').map(Number));
    inst(new THREE.PlaneGeometry(.42, 1.5), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), L.map(([x, z, r]) => [x, TALL - .015, z, Math.PI / 2, r ? Math.PI / 2 : 0]));
    inst(new THREE.PlaneGeometry(1.7, 3), mat(T.glow, { transparent: true, depthWrite: false }), L.map(([x, z, r]) => [x, .012, z, -Math.PI / 2, r ? Math.PI / 2 : 0]));

    for (const n of map.nodes) {
      if (n.floor !== f) continue;
      if (n.door_heading != null) {
        const lift = n.type === 'lift', st = n.type === 'stairs';
        G.add(onWall(new THREE.PlaneGeometry(st ? 2.6 : 2.1, st ? 2.4 : 2.15), mat(doorTex(lift ? 'lift' : st ? 'stairs' : n.type)), n, n.door_heading, st ? 1.2 : 1.075, .03));
        G.add(onWall(new THREE.BoxGeometry(2.5, .4, .06), mat(signTex(n.name_th)), n, n.door_heading, 2.46, .05));
        if (n.type === 'poi') {
          const [dx, dz] = dir(n.door_heading), s = new THREE.Mesh(new THREE.BoxGeometry(1.15, .34, .05), mat(signTex(n.short_th, 460, 136, C.red)));
          const along = g.adj[n.id].some(a => a.h != null && Math.abs(Route.diff(a.h, n.door_heading)) > 60 && Math.abs(Route.diff(a.h, n.door_heading)) < 120);
          if (along) { s.position.set(n.x + dx * .9 - dz * 1.35, 2.36, n.y + dz * .9 + dx * 1.35); s.rotation.y = -(n.door_heading + 90) * RAD; G.add(s); }
          // เก้าอี้รอเรียก
          for (let i = 0; i < 4; i++) for (const [w, h, d, y, b] of [[.46, .06, .42, .44, .3], [.46, .44, .05, .72, .08]]) {
            const c = onWall(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: b === .3 ? '#2f8596' : '#25717f' }), n, n.door_heading, y, b, 2.1 + i * .54); G.add(c);
          }
        }
      }
      if (n.qr) { const same = n.sign_heading === n.door_heading; G.add(onWall(new THREE.BoxGeometry(.62, .87, .03), mat(qrTex(n.name_th)), n, n.sign_heading, 1.42, .03, same ? -1.7 : 0)); }
    }
    G.visible = false; world.add(G); return G;
  }

  function arrowShape(k = 0) {
    const s = new THREE.Shape(), w = .17 + k, y0 = -.42 - k;
    s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, .06 - k * .4); s.lineTo(.4 + k * 2.1, .06 - k * .4); s.lineTo(0, .56 + k * 1.5); s.lineTo(-.4 - k * 2.1, .06 - k * .4); s.lineTo(-w, .06 - k * .4); s.closePath(); return s;
  }

  function init(canvas, m, graph) {
    map = m; g = graph;
    ren = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    scene = new THREE.Scene(); scene.fog = new THREE.Fog('#dceae6', 9, 38);
    cam = new THREE.PerspectiveCamera(64, 1, .05, 90); cam.rotation.order = 'YXZ';
    world = new THREE.Group(); scene.add(world);
    textures();
    for (const f of new Set(map.nodes.map(n => n.floor))) floors[f] = buildFloor(f);
    scene.add(new THREE.AmbientLight('#ffffff', .62)); const sun = new THREE.DirectionalLight('#ffffff', .6); sun.position.set(-2, 5, 3); scene.add(sun);
    arrow = new THREE.Group();
    const geo = new THREE.ExtrudeGeometry(arrowShape(), { depth: .1, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 });
    const rim = new THREE.ExtrudeGeometry(arrowShape(.055), { depth: .05, bevelEnabled: false });
    const body = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#ff5a1f', fog: false })), edge = new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }));
    for (const o of [body, edge]) o.rotation.x = -Math.PI / 2; edge.position.y = -.03;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), mat(T.shade, { transparent: true, depthWrite: false, fog: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = -.2;
    arrow.add(sh, edge, body); scene.add(arrow);
    // ลูกศรอยู่หน้าสุดเสมอ แม้ยืนชิดผนัง
    [sh, edge, body].forEach((o, i) => { o.material.transparent = true; o.renderOrder = 10 + i; }); sh.material.depthTest = false; sh.onBeforeRender = r => { r.state.buffers.depth.setMask(true); r.clearDepth(); };
    const cs = new THREE.Shape(); [[-.42, -.2], [0, .16], [.42, -.2], [.42, .04], [0, .42], [-.42, .04]].forEach(([x, y], i) => i ? cs.lineTo(x, y) : cs.moveTo(x, y));
    const cg = new THREE.ShapeGeometry(cs); cg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#ff5a1f', transparent: true, fog: false, depthWrite: false })); scene.add(c); chev.push(c); }
    pin = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.2, .5, 24), new THREE.MeshLambertMaterial({ color: '#ff5a1f' })); cone.rotation.x = Math.PI; cone.position.y = -.38;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.26, 24, 16), new THREE.MeshLambertMaterial({ color: '#ff5a1f' })), dot = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff' })); dot.position.z = .17; const dot2 = dot.clone(); dot2.position.z = -.17;
    pin.add(cone, ball, dot, dot2); scene.add(pin);
    ring = new THREE.Mesh(new THREE.RingGeometry(.42, .56, 40), new THREE.MeshBasicMaterial({ color: '#ff5a1f', transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
    let last = 0;
    const loop = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (canvas.offsetParent !== null) frame(t / 1000, dt); requestAnimationFrame(loop); };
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
    arrow.visible = show; ring.visible = show && !real && !!pin.at; pin.visible = ring.visible && pin.goal;
    if (show) {
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), small = cam.aspect > 1 ? .7 : .5;
      arrow.position.copy(cam.position).addScaledVector(fwd, 2.1).addScaledVector(up, (cam.aspect > 1 ? -.34 : -.2) + bob);
      const b = -target * RAD, l = Math.hypot(fwd.x, fwd.z) || 1;
      yaw = yaw == null ? b : yaw + Math.atan2(Math.sin(b - yaw), Math.cos(b - yaw)) * Math.min(1, dt * 9);
      // เอียงลูกศรเข้าหาคนมอง ให้เห็นหน้าลูกศรชัดไม่ว่าจะชี้ทางไหน
      arrow.quaternion.setFromAxisAngle(up.set(-fwd.z / l, 0, fwd.x / l), 34 * RAD).multiply(spin.setFromAxisAngle(Y, yaw));
      arrow.scale.setScalar(small);
    }
    const [dx, dz] = target == null ? [0, 0] : dir(target), ph = still.matches ? .3 : (t * .7) % 1;
    chev.forEach((o, i) => { const s = 1.9 + (i + ph) * 1.15; o.visible = show && s < legLeft - .3; o.position.set(cam.position.x + dx * s, .03, cam.position.z + dz * s); o.rotation.y = -target * RAD; o.material.opacity = Math.max(0, Math.min(1, (s - 1.7) * 1.4) * (1 - i / 8)); });
    if (pin.at) { pin.position.set(pin.at.x, 1.95 + bob * 2, pin.at.y); pin.rotation.y = -(pose.h + look.h) * RAD; ring.position.set(pin.at.x, .025, pin.at.y); const k = still.matches ? 1 : 1 + (t % 1.4) / 1.4; ring.scale.setScalar(k); ring.material.opacity = still.matches ? .8 : 2 - k; }
    for (const f in floors) floors[f].visible = !real && +f === floorNow;
    ren.render(scene, cam);
  }

  const api = {
    init, get pose() { return { ...pose, h: Route.mod(pose.h + look.h), floor: floorNow }; },
    stand(n, h) { floorNow = n.floor; pose = { x: n.x, z: n.y, h, p: 0 }; look = { h: 0, p: 0 }; tween = null; },
    aim(h, at, left, goal) { target = h; pin.at = at || null; pin.goal = !!goal; legLeft = left ?? 99; },
    look(dh, dp) { look.h += dh; look.p = Math.max(-35, Math.min(30, look.p + dp)); },
    get busy() { return !!tween; },
    walk(to, h, done, speed = 1) {
      const a = { ...pose, h: pose.h + look.h, p: look.p }, turn = Route.diff(h, a.h), dist = Math.hypot(to.x - a.x, to.y - a.z); look = { h: 0, p: 0 };
      pose = { ...a }; const go = () => { tween = { k: 0, d: Math.max(.7, dist / 5.2) / speed, f: k => { pose.x = a.x + (to.x - a.x) * k; pose.z = a.z + (to.y - a.z) * k; legLeft = dist * (1 - k); }, done }; };
      if (Math.abs(turn) < 3 && Math.abs(a.p) < 2) { pose.h = h; pose.p = 0; go(); }
      else tween = { k: 0, d: (.25 + Math.abs(turn) / 200) / speed, f: k => { pose.h = a.h + turn * k; pose.p = a.p * (1 - k); }, done: go };
    },
    turn(h, done) { const a = pose.h + look.h, p = look.p, d = Route.diff(h, a); look = { h: 0, p: 0 }; tween = { k: 0, d: .2 + Math.abs(d) / 220, f: k => { pose.h = a + d * k; pose.p = p * (1 - k); }, done }; },
    real(on) { real = on; if (!on) quat = null; }, orient(q) { quat = q; },
    // ภาพจุดสังเกต: เรนเดอร์จากฉากเดียวกัน (ของจริงใช้ checkpoint_img ใน map.json)
    snap(n, h, back = 0, w = 480, ht = 340, side = 0) {
      const [dx, dz] = dir(h), c2 = new THREE.PerspectiveCamera(58, w / ht, .05, 90), rt = new THREE.WebGLRenderTarget(w, ht, { samples: 4 }), hide = [arrow, pin, ring, ...chev], was = hide.map(o => o.visible);
      c2.position.set(n.x - dx * back - dz * side, EYE, n.y - dz * back + dx * side); c2.rotation.order = 'YXZ'; c2.rotation.y = -h * RAD; c2.updateMatrixWorld();
      hide.forEach(o => { o.visible = false; }); for (const f in floors) floors[f].visible = +f === n.floor;
      ren.setRenderTarget(rt); const old = new THREE.Color(); ren.getClearColor(old); ren.setClearColor('#dceae6', 1); ren.clear(); ren.render(scene, c2);
      const px = new Uint8Array(w * ht * 4); ren.readRenderTargetPixels(rt, 0, 0, w, ht, px); ren.setRenderTarget(null); ren.setClearColor(old, 0); rt.dispose(); hide.forEach((o, i) => { o.visible = was[i]; });
      const cv = document.createElement('canvas'); cv.width = w; cv.height = ht; const x = cv.getContext('2d'), im = x.createImageData(w, ht);
      for (let y = 0; y < ht; y++) im.data.set(px.subarray((ht - 1 - y) * w * 4, (ht - y) * w * 4), y * w * 4);
      for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
      x.putImageData(im, 0, 0); return cv.toDataURL('image/jpeg', .82);
    },
  };
  return api;
})();
