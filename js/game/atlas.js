// แผนที่เลือกด่าน: โรงพยาบาลของเล่นทั้งหลังจากแผนที่จริง มีเส้นทางดินคดไปตามช่องว่างระหว่างตึก หนึ่งความยากต่อหนึ่งหน้า
// มองจากทิศตะวันออก: ล่างจอ = ฝั่งตึกสิริเวช บนจอ = ฝั่งอาคารจอดรถ ขวาจอ = ด้านหลังโรงพยาบาล
const GameAtlas = (() => {
  const NT = GameNature, { merge, skin, mix } = NT, YAW = Math.PI / 2, SHRINK = .72, FH = 4.1;
  // sky = เวลาในหน้านั้น, box = กรอบที่ต้องเห็น [x บนจอ, x ล่างจอ, z ซ้าย, z ขวา] หน่วยเมตรในแผนที่, way = จุดหักของเส้นทางจากด่านแรกไปด่านสุดท้าย
  const PAGES = {
    easy: { sky: 'day', box: [-96, 138, 92, -32], way: [[122, 74], [122, -13], [61, -13], [61, 74], [-9, 74], [-9, -11], [-59, -11], [-59, 17], [-80, 19], [-80, 68]] },
    normal: { sky: 'eve', box: [42, 180, 22, -130], way: [[168, -55], [118, -55], [118, -8], [62, -8], [62, -48], [62, -106], [102, -107]] },
    hard: { sky: 'night', box: [-84, 74, 14, -122], way: [[62, -110], [62, -8], [-8, -8], [-8, -112], [-66, -112], [-65, -34]] },
    special: { sky: 'morn', box: [-120, 196, 100, -146], way: [[176, -92], [182, -20], [176, 48]] },
  };
  // มุมหักเป็นโค้งมน แล้วแบ่งเป็นช่วงสั้นๆ เท่ากัน
  function bend(P, r = 17) {
    const out = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[i - 1], P[i], P[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la / 2, lc / 2), s = [b[0] + (a[0] - b[0]) * q / la, b[1] + (a[1] - b[1]) * q / la], e = [b[0] + (c[0] - b[0]) * q / lc, b[1] + (c[1] - b[1]) * q / lc]; for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); } } out.push(P.at(-1)); return out;
  }
  const len = P => P.reduce((t, q, i) => i ? t + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0, 0);
  const at = (P, d) => { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= l || i === P.length - 1) { const k = Math.min(1, d / (l || 1)); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; } d -= l; } };
  const stops = (k, n) => { const P = bend(PAGES[k].way), L = len(P); return Array.from({ length: n }, (_, i) => at(P, n > 1 ? L * i / (n - 1) : L / 2)); };
  const small = b => { const P = b.plates['*'], x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0] + p[2])), z0 = Math.min(...P.map(p => p[1])), z1 = Math.max(...P.map(p => p[1] + p[3])), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; return P.filter(p => p[2] * p[3] > 60).map(([x, z, w, d]) => [cx + (x - cx) * SHRINK, cz + (z - cz) * SHRINK, w * SHRINK, d * SHRINK]); };

  function build(raw, kit, counts) {
    const g = new THREE.Group(), { slab, ribbon, sign, colors, plain } = kit, solid = [], lit = [], R = NT.seeded(41), blds = raw.buildings.filter(b => !b.future && !b.hidden && !b.walkway && !b.tiny).map(b => ({ b, P: small(b) })), add = (list, m = skin) => { const q = new THREE.Mesh(merge(list), m); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    const isle = NT.island([-150, -168, 356, 276], 7, 'day'); g.add(isle.g); const sea = isle.g.children.find(o => o.material.isMeshBasicMaterial && o.material.map);
    add([[slab(-148, 84, 352, 11, -.02, .14, 3), '#b9b4a6'], [slab(-104, 80.5, 300, 3, -.02, .12, 1), '#ecdcb4'], ...Array.from({ length: 30 }, (_, i) => [new THREE.PlaneGeometry(6, .7).rotateX(-Math.PI / 2).translate(-140 + i * 11.6, .16, 89.5), '#fff6d6'])]).castShadow = false;
    for (const { b, P } of blds) {
      const col = b.id === 'CAR' ? '#c3c5cc' : b.context ? plain : colors[b.id] || '#dcd2f2', n = Math.min(b.floors, 6), h = n * FH; for (const [i, [x, z, w, d]] of P.entries()) { const e = i * .05;
        solid.push([slab(x, z, w, d, 0, h - e, 1.8), col, mix(col, '#ffffff', .1)], [slab(x - .5, z - .5, w + 1, d + 1, h - e, 1.1, 2.1), '#fff6e2'], [slab(x + .7, z + .7, w - 1.4, d - 1.4, h + .9 - e, .5, 1.4), mix(col, '#fff3d9', .42)]);
        for (let f = 0; f < n; f++) { const y = f * FH + 1.3, k = Math.max(2, Math.round(d / 4.6)), m = Math.max(2, Math.round(w / 4.6)); for (let q = 0; q < k; q++) lit.push([new THREE.PlaneGeometry(2.3, 1.8).rotateY(Math.PI / 2).translate(x + w + .08, y + .85, z + d * (q + .5) / k), '#ffffff']); for (let q = 0; q < m; q++) for (const s of [0, 1]) lit.push([new THREE.PlaneGeometry(2.3, 1.8).rotateY(s ? 0 : Math.PI).translate(x + w * (q + .5) / m, y + .85, s ? z + d + .08 : z - .08), '#ffffff']); } }
      const big = P.slice().sort((p, q) => q[2] * q[3] - p[2] * p[3])[0]; if (big && !b.context) { const t = sign(b.short_th || b.name_th, 10, mix(col, '#4b3322', .88), YAW), room = big[3] * .95; if (t.userData.w > room) t.scale.setScalar(Math.max(.5, room / t.userData.w)); t.position.set(big[0] + big[2] * .6, h + 1.6, big[1] + big[3] / 2); g.add(t); }
    }
    add(solid); const pane = new THREE.MeshLambertMaterial({ color: '#8fc3d6' }), glow = new THREE.MeshBasicMaterial({ color: '#ffe08f' }), win = new THREE.Mesh(merge(lit), pane); g.add(win);

    // เส้นทางดิน ขอบเข้ม ก้อนหินวางเป็นระยะ
    const ways = {}, trail = []; for (const k in PAGES) { const P = ways[k] = bend(PAGES[k].way), L = len(P); trail.push([ribbon(P, 12.5, .2), '#b98d57'], [ribbon(P, 10, .3), '#f2dca8']); for (let d = 5; d < L - 3; d += 7.5) { const [x, z] = at(P, d); trail.push([new THREE.CylinderGeometry(1.15, 1.15, .2, 9).translate(x, .42, z), '#fffaf0']); } } add(trail).castShadow = false;

    // ต้นไม้ เฉพาะที่ว่างจริง
    const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); }, near = (x, z) => Math.min(...Object.values(ways).map(P => Math.min(...P.slice(1).map((q, i) => seg(x, z, P[i], q))))), busy = (x, z, m) => z > 79 && z < 97 || near(x, z) < 8 + m || blds.some(({ P }) => P.some(([a, c, w, d]) => x > a - m && x < a + w + m && z > c - m && z < c + d + m)), spots = [], beds = [], lamps = [];
    for (let i = 0; i < 2600 && spots.length < 115; i++) { const x = -142 + R() * 340, z = -160 + R() * 260; if (!busy(x, z, 3.6) && !spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 8)) spots.push([x, z, R()]); } for (let i = 0; i < 1200 && beds.length < 100; i++) { const x = -142 + R() * 340, z = -160 + R() * 260; if (!busy(x, z, 1.6) && !spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 5)) beds.push([x, z, R()]); }
    for (const k in ways) { const P = ways[k], L = len(P); for (let d = 22; d < L; d += 46) { const a = at(P, d), b = at(P, d + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (const s of [1, -1]) { const x = a[0] - (b[1] - a[1]) / l * 9.4 * s, z = a[1] + (b[0] - a[0]) / l * 9.4 * s; if (!blds.some(({ P }) => P.some(([q, c, w, e]) => x > q - 1.5 && x < q + w + 1.5 && z > c - 1.5 && z < c + e + 1.5)) && near(x, z) > 7.5) { lamps.push([x, z, R()]); break; } } } }
    const big = a => a.map(([x, z, r]) => [x / 1.5, z / 1.5, r]), wood = NT.plants(big(spots), big(beds), big(lamps), false); wood.scale.setScalar(1.5); g.add(wood); const halos = new THREE.Group(); for (const [x, z] of lamps) { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), NT.halo()); m.position.set(x, .8, z); m.renderOrder = 3; halos.add(m); } g.add(halos);

    // ของประจำหน้าพิเศษ: เรือรอที่ชายหาด และกล่องของขวัญ
    const boat = Chibi.boat(); boat.scale.setScalar(5); boat.rotation.y = .5; boat.position.set(226, -2.2, -112); g.add(boat); const gift = Chibi.item('gift'); gift.scale.setScalar(13); gift.position.set(158, 0, 30); g.add(gift);
    const petals = NT.air('morn'), flies = NT.air('night'); g.add(petals.g, flies.g); const stop = {}; for (const k in PAGES) stop[k] = stops(k, counts[k] || 1);
    return { g, stop, PAGES, set(sky) { const n = sky === 'night', LK = NT.look(sky); win.material = n || sky === 'eve' ? glow : pane; halos.visible = n; petals.g.visible = !n; flies.g.visible = n; sea.material.color.set(LK.sea); }, tick(t, c) { isle.tick(t); petals.tick(t, c); flies.tick(t, c); boat.position.y = -2 + Math.sin(t * 1.3) * .5; boat.rotation.z = Math.sin(t * 1.1) * .04; gift.position.y = 1 + Math.abs(Math.sin(t * 1.8)) * 2; },
      clear: () => Object.entries(ways).map(([k, P]) => [k, Math.min(...blds.flatMap(({ P: Q }) => Q.map(([x, z, w, d]) => Math.min(...P.map(([a, b]) => Math.hypot(Math.max(x - a, 0, a - x - w), Math.max(z - b, 0, b - z - d))))))), Math.min(...stop[k].flatMap((a, i) => stop[k].slice(i + 1).map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))))]) };
  }
  return { build, PAGES, YAW };
})();
