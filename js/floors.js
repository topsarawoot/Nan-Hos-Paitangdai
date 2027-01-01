// ภายในตึกแบบเปิดหลังคา: ตัดตัวตึกที่ชั้นที่เลือก แล้วเห็นห้อง ผนังเตี้ย และทางเดินของชั้นนั้น
// สร้างจากข้อมูลเดียวกับเส้นทาง: plates คือพื้นที่ชั้น, edges คือทางเดินกว้าง 3 เมตร, door_heading คือด้านที่ประตูอยู่
// ผนังระหว่างห้องที่ติดกันไม่มีในข้อมูล จึงไม่วาดขึ้นเอง
const Floors = (() => {
  const A = () => window.app, HALL = 1.5, WALL = 1.9, THICK = .36, LOW = 3.4; // LOW = ความสูงที่เหลือของตึกอื่น ไม่ให้บังตึกที่ดูอยู่
  const COLOR = { hall: ['#fffdf6', '#e9dfd0'], room: ['#d8c3e4', '#b99bcb'], wall: ['#ffffff', '#c9b0d8'], lift: ['#f2cf1c', '#c7a400'], stairs: ['#c9b2dc', '#8f6fb0'], spot: ['#b98fd0', '#8a5ca6'] };
  const plates = (b, f) => b.plates[f] || b.plates['*'], hit = (R, x, y) => R.some(r => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3]);
  // จุดของชั้นนี้ และตำแหน่งห้องที่อยู่ถัดจากประตูเข้าไป
  const nodes = (b, f) => A().map.nodes.filter(n => n.building === b.id && n.floor === f && !n.at && !n.gone);
  const inset = n => { const d = (n.door_heading || 0) * Math.PI / 180, k = n.type === 'poi' ? 3.7 : n.type === 'junction' || n.type === 'entry' ? 0 : 2.9; return [n.x + Math.sin(d) * k, n.y - Math.cos(d) * k]; };

  function plan(b, f) {
    const P = plates(b, f), N = nodes(b, f), ids = new Set(N.map(n => n.id)), at = id => A().node(id), halls = [];
    for (const e of A().map.edges) {
      if (e.kind !== 'walk' || e.closed || !ids.has(e.from) && !ids.has(e.to)) continue; const p = at(e.from), q = at(e.to), dx = q.x - p.x, dy = q.y - p.y;
      if (Math.abs(dx) < .6 || Math.abs(dy) < .6) halls.push([Math.min(p.x, q.x) - HALL, Math.min(p.y, q.y) - HALL, Math.abs(dx) + HALL * 2, Math.abs(dy) + HALL * 2]);
      else for (let i = 0, k = Math.ceil(Math.hypot(dx, dy) / 1.5); i <= k; i++) halls.push([p.x + dx * i / k - HALL, p.y + dy * i / k - HALL, HALL * 2, HALL * 2]);
    }
    const W = b.wells?.[f] || []; // ช่องเปิดกลางตึก มองลงไปเห็นชั้นล่าง
    for (const h of b.halls?.[f] || []) halls.push(h.slice(0, 4)); // โถงโล่ง [x, y, กว้าง, ลึก, ชื่อไทย, ชื่ออังกฤษ, ตำแหน่งป้าย y]
    // แบ่งเป็นช่องตามเส้นขอบทั้งหมด แล้วดูทีละช่องว่าเป็นห้อง ทางเดิน หรือนอกตึก
    const cutAt = i => { const lo = Math.min(...P.map(p => p[i])), hi = Math.max(...P.map(p => p[i] + p[i + 2])); return [...new Set([...P, ...halls, ...W].flatMap(r => [r[i], r[i] + r[i + 2]]).filter(v => v >= lo && v <= hi).map(v => +v.toFixed(2)))].sort((a, b) => a - b).filter((v, k, l) => !k || v - l[k - 1] > .04); };
    const X = cutAt(0), Y = cutAt(1), kind = (i, j) => { if (i < 0 || j < 0 || i >= X.length - 1 || j >= Y.length - 1) return 0; const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; return !hit(P, x, y) || hit(W, x, y) ? 0 : hit(halls, x, y) ? 2 : 1; };
    const G = X.slice(1).map((_, i) => Y.slice(1).map((_, j) => kind(i, j))), g = (i, j) => G[i]?.[j] ?? 0, floor = { 1: [], 2: [] };
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1;) { const k = g(i, j); let e = i + 1; while (e < X.length - 1 && g(e, j) === k) e++; if (k) floor[k].push([X[i], Y[j], X[e] - X[i], Y[j + 1] - Y[j]]); i = e; }
    // ผนัง: ขอบระหว่างห้องกับทางเดิน และขอบนอกตึก เว้นช่องประตูและทางที่เดินออกไปตึกอื่น
    const doors = N.filter(n => n.type !== 'junction').map(n => { const d = (n.door_heading || 0) * Math.PI / 180; return [n.x + Math.sin(d) * HALL, n.y - Math.cos(d) * HALL]; }), walls = [];
    const solid = (a, b, x, y) => a !== b && (a === 1 || b === 1 || !hit(halls, x, y));
    const run = (list, c, flat) => { // รวมช่วงที่ติดกัน แล้วหักช่องประตู
      const M = []; for (const [s, e] of list) { const l = M[M.length - 1]; if (l && Math.abs(l[1] - s) < .05) l[1] = e; else M.push([s, e]); }
      for (const [s, e] of M) { const gaps = doors.filter(d => Math.abs(d[flat ? 1 : 0] - c) < .7).map(d => d[flat ? 0 : 1]).filter(v => v > s - .5 && v < e + .5).sort((a, b) => a - b); let from = s - THICK / 2; for (const v of [...gaps, null]) { const to = v == null ? e + THICK / 2 : v - 1; if (to - from > .25) walls.push(flat ? [from, c - THICK / 2, to - from, THICK] : [c - THICK / 2, from, THICK, to - from]); if (v != null) from = v + 1; } }
    };
    for (let j = 0; j <= Y.length - 1; j++) { const l = []; for (let i = 0; i < X.length - 1; i++) { const u = g(i, j - 1), v = g(i, j), x = (X[i] + X[i + 1]) / 2; if (solid(u, v, x, Y[j] + (v ? -.3 : .3))) l.push([X[i], X[i + 1]]); } run(l, Y[j], true); }
    for (let i = 0; i <= X.length - 1; i++) { const l = []; for (let j = 0; j < Y.length - 1; j++) { const u = g(i - 1, j), v = g(i, j), y = (Y[j] + Y[j + 1]) / 2; if (solid(u, v, X[i] + (v ? -.3 : .3), y)) l.push([Y[j], Y[j + 1]]); } run(l, X[i], false); }
    return { floor, walls, spots: N.filter(n => ['poi', 'lift', 'stairs'].includes(n.type)) };
  }

  // กล่องหลายใบรวมเป็นชิ้นเดียว วาดครั้งเดียว: [x, z, กว้าง, ลึก, ล่าง, บน, สี]
  function boxes(list) {
    const pos = [], nor = [], col = [], ix = [], c = new THREE.Color(), quad = (p, n, hex) => { const k = pos.length / 3; c.set(hex); for (const v of p) { pos.push(...v); nor.push(...n); col.push(c.r, c.g, c.b); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (const [x, z, w, d, y0, y1, [top, side]] of list) { const X = x + w, Z = z + d;
      quad([[x, y1, Z], [X, y1, Z], [X, y1, z], [x, y1, z]], [0, 1, 0], top); quad([[x, y0, Z], [X, y0, Z], [X, y1, Z], [x, y1, Z]], [0, 0, 1], side); quad([[X, y0, z], [x, y0, z], [x, y1, z], [X, y1, z]], [0, 0, -1], side); quad([[X, y0, Z], [X, y0, z], [X, y1, z], [X, y1, Z]], [1, 0, 0], side); quad([[x, y0, z], [x, y0, Z], [x, y1, Z], [x, y1, z]], [-1, 0, 0], side); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix);
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  }
  const car = () => boxes([[-1.5, -1.5, 3, 3, 0, WALL + .5, COLOR.lift]]);
  function build(b, f, y) { // หนึ่งชั้นของหนึ่งตึก วางที่ระดับ y เมตร
    const p = plan(b, f), L = [...p.floor[1].map(r => [...r, -.35, .06, COLOR.room]), ...p.floor[2].map(r => [...r, -.35, .1, COLOR.hall]), ...p.walls.map(r => [...r, 0, WALL, COLOR.wall])];
    const lifts = []; for (const n of p.spots) { const [x, z] = inset(n); if (n.type === 'lift') lifts.push([x, z]); else if (n.type === 'stairs') for (let i = 0; i < 4; i++) L.push([x - 1.5, z - 1.5 + i * .75, 3, .75, 0, .5 + i * .5, COLOR.stairs]); else L.push([x - 1.7, z - 1.7, 3.4, 3.4, 0, .3, COLOR.spot]); }
    const m = boxes(L); m.position.y = y; m.userData = { b: b.id, room: f }; for (const [x, z] of lifts) { const c = car(); c.position.set(x, 0, z); c.userData.lift = [x, z]; m.add(c); } return m; // กล่องลิฟต์แยกชิ้น ตอนนำทางจะได้เลื่อนขึ้นลงได้
  }
  // ฝาปิดตึกที่ถูกลดความสูง
  const cap = b => { const m = boxes((b.blocks || [[...b.plates['*'][0], 0]]).filter(r => !r[4]).map(r => [r[0], r[1], r[2], r[3], 0, .1, ['#e7dcee', '#cdbad9']])); m.position.y = LOW - .02; m.visible = false; m.userData = { cap: b.id }; return m; };
  return { build, car, cap, plan, nodes, inset, plates, LOW };
})();
