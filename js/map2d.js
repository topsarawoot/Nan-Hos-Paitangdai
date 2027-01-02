// แผนที่ 2 มิติแบบแผนที่ย่อในเกม: ผนังเส้นขาวคม ห้องสีเข้ม ทางเดินสว่าง เส้นประคือทางเชื่อมและช่องเปิด
// ใช้ร่วมกันทุกหน้า: หน้าเส้นทาง แผนที่ในจอ AR ทัวร์ 3 มิติ และแผนที่เต็มจอ
// ผังห้องจริงอยู่ใน plans.json (สร้างด้วย draft/tools/plans.py) ชั้นที่ยังไม่มีแปลน วาดจากทางเดินและตำแหน่งประตูเท่าที่มี ไม่เดาห้องเพิ่ม
const Map2D = (() => {
  const A = () => window.app, $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let data = {}; const live = new Set(), still = matchMedia('(prefers-reduced-motion: reduce)');
  const ready = fetch('plans.json').then(r => r.ok ? r.json() : {}).then(d => { data = d; memo.clear(); for (const v of live) v.el.isConnected ? v.redraw() : live.delete(v); }).catch(() => {});
  const memo = new Map(), plan = (b, f) => data[b]?.[f], bld = id => A().bld(id);
  const way = b => !!(b.walkway || b.hidden), ROAD = /^[OFK]$/; // ทางเชื่อม ทางเดินระหว่างตึก และลานด้านนอก
  const inZ = (n, z) => n.building === z.b && n.floor === z.f, nodesOf = z => A().map.nodes.filter(n => inZ(n, z) && !n.at && !n.gone);
  // ตำแหน่งบนผัง: บางจุดขยับเล็กน้อยให้ตรงประตูจริงในแปลน
  const pos = n => { const k = plan(n.building, n.floor)?.n?.[n.id]; return k ? { x: k[0], y: k[1] } : n; };
  const inset = n => { const d = (n.door_heading || 0) * Math.PI / 180, k = n.type === 'poi' ? 3.7 : ['junction', 'entry'].includes(n.type) ? 0 : 2.9; return [n.x + Math.sin(d) * k, n.y - Math.cos(d) * k]; };
  const spot = n => { const k = plan(n.building, n.floor)?.at?.[n.id]; if (k) return k; if (plan(n.building, n.floor)) { const p = pos(n), d = (n.door_heading || 0) * Math.PI / 180, r = n.type === 'poi' ? 1.6 : 0; return [p.x + Math.sin(d) * r, p.y - Math.cos(d) * r]; } return inset(n); };
  const level = z => bld(z.b)?.levels?.[z.f - 1] ?? 0, plates = (b, f) => b.plates[f] || (way(b) && f > 1 ? [] : b.plates['*'] || []);

  /* ---------- วาดพื้น ผนัง และสัญลักษณ์ของหนึ่งชั้น ---------- */
  const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`, poly = (a, i = 0) => { let s = ''; for (; i < a.length; i += 2) s += `${s ? 'L' : 'M'}${a[i] / 10} ${a[i + 1] / 10}`; return s + 'z'; };
  const P = (c, d) => d ? `<path class="${c}" d="${d}"/>` : '';
  const stairs = (x, y, w, h) => { const up = h >= w, n = Math.max(4, Math.round((up ? h : w) / .55)); let d = box(x, y, w, h); for (let i = 1; i < n; i++) d += up ? `M${x} ${y + h * i / n}h${w}` : `M${x + w * i / n} ${y}v${h}`; return d; };
  const lift = (x, y, w, h) => box(x, y, w, h) + `M${x} ${y}l${w} ${h}M${x + w} ${y}l${-w} ${h}`;
  function floor(z) {
    const key = `${z.b}:${z.f}`; if (memo.map !== A().map) { memo.clear(); memo.map = A().map; } if (memo.has(key)) return memo.get(key);
    const b = bld(z.b), p = plan(z.b, z.f); let o = '';
    if (way(b)) { const d = plates(b, z.f).map(r => box(...r)).join(''); o = ROAD.test(b.id) ? P('m-road', d) : P('m-way', d) + P('m-wayin', d); }
    else if (p) {
      const g = [[], [], []]; for (const r of p.g) g[r[0]].push(poly(r, 1)); const void_ = (b.wells?.[z.f] || []).map(([x, y, w, h]) => { const c = 1.5; return `M${x + c} ${y}h${w - 2 * c}l${c} ${c}v${h - 2 * c}l${-c} ${c}h${-(w - 2 * c)}l${-c} ${-c}v${-(h - 2 * c)}z`; }).join('');
      const q = (l, f) => (l || []).map(r => f(...r.map((v, i) => i < 4 ? v / 10 : v))).join('');
      o = P('m-out', g[2].join('')) + P('m-hall', g[1].join('')) + P('m-room', g[0].join('')) + `<path class="m-staff" fill="url(#HATCH)" d="${p.s.map(s => poly(s)).join('')}"/>` + P('m-void', void_)
        + P('m-seat', q(p.seat, (x, y, w, h, n) => { const k = Math.abs(n); let d = ''; for (let i = 0; i < k; i++) d += n > 0 ? `M${x + .3} ${y + h * (i + .5) / k}h${w - .6}` : `M${x + w * (i + .5) / k} ${y + .3}v${h - .6}`; return d; }))
        + P('m-desk', q(p.desk, box)) + P('m-lift', q(p.lf, lift)) + P('m-stair', q(p.st, stairs));
      let w = '', c = ''; for (let i = 0; i < p.w.length; i += 4) w += `M${p.w[i] / 10} ${p.w[i + 1] / 10}L${p.w[i + 2] / 10} ${p.w[i + 3] / 10}`; for (let i = 0; i < (p.col || []).length; i += 2) c += box(p.col[i] / 10 - .25, p.col[i + 1] / 10 - .25, .5, .5);
      o += P('m-col', c) + P('m-wall', w);
    } else {
      const k = Floors.plan(b, z.f), R = l => l.map(r => box(...r)).join(''), ln = r => r[2] > r[3] ? `M${r[0]} ${r[1] + r[3] / 2}h${r[2]}` : `M${r[0] + r[2] / 2} ${r[1]}v${r[3]}`;
      o = P('m-room', R(k.floor[1])) + P('m-hall', R(k.floor[2])) + P('m-void', R(b.wells?.[z.f] || [])) + P('m-wall', k.walls.map(ln).join(''));
      o += P('m-lift', k.spots.filter(n => n.type === 'lift').map(n => { const [x, y] = inset(n); return lift(x - 1.2, y - 1.2, 2.4, 2.4); }).join('')) + P('m-stair', k.spots.filter(n => n.type === 'stairs').map(n => { const [x, y] = inset(n); return stairs(x - 1.3, y - 1.6, 2.6, 3.2); }).join(''));
    }
    memo.set(key, o); return o;
  }
  // ตึกข้างเคียงที่ระดับเดียวกัน เห็นเป็นโครงจาง ๆ ให้รู้ว่าอยู่ตรงไหนของโรงพยาบาล
  function around(zs, full) { // full = วาดห้องของทุกตึกด้วย ไม่ใช่แค่โครง
    const on = new Set(zs.map(z => z.b)), e = level(zs[0]), near = []; let d = '', w = '', road = '', inner = '';
    for (const b of A().map.buildings) {
      if (on.has(b.id)) continue; const L = b.levels || [0]; let f = -1, best = 1.8; for (let i = 0; i < b.floors; i++) { const k = Math.abs((L[i] ?? 0) - e); if (k < best) { best = k; f = i + 1; } } if (f < 1) continue;
      const q = plates(b, f); if (!q.length) continue; const s = q.map(r => box(...r)).join(''); if (way(b)) { if (ROAD.test(b.id)) road += s; else w += s; } else { const rich = full && !b.context && nodesOf({ b: b.id, f }).length > 0; if (rich) inner += floor({ b: b.id, f }); else d += s; near.push({ b: b.id, f, r: q[0], q, rich }); }
    }
    const dim = full ? '' : ' dim'; return { svg: P('m-road', road) + P('m-way' + dim, w) + P('m-wayin' + dim, w) + P('m-near', d) + inner, near };
  }

  // ภาพรวมทั้งโรงพยาบาล: กล่องตึกกับชื่อ ไม่มีรายละเอียดข้างใน ตึกที่เปิดดูได้สว่างกว่า ตึกที่ยังไม่สร้างไม่แสดง
  function campus() {
    const on = new Set(builds().map(b => b.id)), near = []; let w = '', road = '', d = '', s = '';
    for (const b of A().map.buildings) { if (b.future) continue; const q = plates(b, 1); if (!q.length) continue; const p = q.map(r => box(...r)).join(''); if (way(b)) { if (ROAD.test(b.id)) road += p; else w += p; continue; } if (on.has(b.id)) s += p; else d += p; near.push({ b: b.id, f: 1, r: q.slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])[0], q, on: on.has(b.id) }); }
    return { svg: P('m-road', road) + P('m-link', w) + P('m-far', d) + P('m-bl', s) + P('m-blin', s), near };
  }
  const BREAK = { 'ศูนย์การเรียนรู้': 'ศูนย์|การเรียนรู้', 'วันน่านสันติสุข': 'วันน่าน|สันติสุข', 'ราษฎร์อนุรักษ์': 'ราษฎร์|อนุรักษ์', 'บุญยงค์บริรักษ์': 'บุญยงค์|บริรักษ์', 'อาคารจอดรถ': 'อาคาร|จอดรถ', 'อาคารรังสี': 'อาคาร|รังสี', 'นันทรัตนาคาร': 'นันท|รัตนาคาร' }; // ชื่อยาวแบ่งสองบรรทัดตรงรอยต่อคำ
  const halves = t => { const k = BREAK[t]; if (k) return k.split('|'); const w = t.split(' '); return w.length > 1 && /^[\x20-\x7e]+$/.test(t) ? [w.slice(0, w.length >> 1).join(' '), w.slice(w.length >> 1).join(' ')] : null; };

  /* ---------- เส้นทาง ---------- */
  const chain = s => { const u = A().node(s.from), L = s.edges.slice().sort((p, q) => mid(p, u) - mid(q, u)); let at = s.from; const out = [pos(u)]; for (const e of L) { at = e.from === at ? e.to : e.from; out.push(pos(A().node(at))); } return out; };
  const mid = (e, u) => { const a = A().node(e.from), b = A().node(e.to); return Math.hypot((a.x + b.x) / 2 - u.x, (a.y + b.y) / 2 - u.y); };
  // ช่วงที่เดินต่อกันบนระดับเดียวรวมเป็นแผนที่แผ่นเดียว เช่น สิริเวชรักษ์ ชั้น 5 ข้ามทางเชื่อมไปอาคารรังสี ชั้น 4
  function groups(steps) {
    const out = []; let g = null;
    for (const s of steps) { if (s.kind !== 'walk') { if (g) g.next = s; else if (!out.length) out.lead = s; g = null; continue; } if (!g) { g = { zs: [], steps: [], prev: out.length ? out[out.length - 1].next : out.lead }; out.push(g); } g.steps.push(s);
      for (const id of [s.from, ...s.edges.flatMap(e => [e.from, e.to]).sort((a, b) => dist(a, s.from) - dist(b, s.from))]) { const n = A().node(id), z = { b: n.building, f: n.floor }; if (!g.zs.some(k => k.b === z.b && k.f === z.f)) g.zs.push(z); } }
    return out;
  }
  const dist = (a, b) => { const p = A().node(a), q = A().node(b); return Math.hypot(p.x - q.x, p.y - q.y); };
  const label = zs => { const k = zs.filter(z => !way(bld(z.b))), t = k.length ? k.map(z => A().zoneName(z)) : [...new Set(zs.map(z => A().sh(bld(z.b))))]; return t.length > 2 ? [t[0], t[t.length - 1]] : t; };

  /* ---------- มุมมองหนึ่งแผ่น ---------- */
  const meter = document.createElement('canvas').getContext('2d'), wide = {};
  // Match .m-tags b.big, b.bld and b.near.on when reserving label space.
  function width(t, big = false, bold = false) {
    const font = `${big || bold ? 700 : 600} ${big ? 17 : 16}px "Plex Thai",sans-serif`;
    return wide[font + t] ??= (meter.font = font, Math.ceil(meter.measureText(t).width) + 4);
  }
  document.fonts?.ready.then(() => { for (const k in wide) delete wide[k]; for (const v of live) v.tags(); });
  const KIND = { lift: 'lift', stairs: 'stairs', entry: 'entry' }, RANK = { lift: 80, entry: 62, wc: 66, stairs: 56, poi: 50 };

  let serial = 0;
  function view(el, o) {
    const hatch = `m2h${++serial}`; el.innerHTML = `<svg aria-hidden="true"><defs><pattern id="${hatch}" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.2" height="1.2" fill="#1d1327"/><rect width=".34" height="1.2" fill="#57466a"/></pattern></defs><g></g></svg><div class="m-tags"></div>`; el.classList.add('m2'); el.setAttribute('role', 'img');
    const svg = el.firstChild, G = svg.lastChild, T = el.lastChild, v = { el, o, s: 6, x: 0, y: 0, rot: 0, near: [] }; let W = 0, H = 0, drawn = '', queued = 0, auto = true;
    const turn = (x, y, r = -v.rot) => { const a = r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
    // ภาพรวมยืดแนวตั้งเล็กน้อยให้ชื่อตึกไม่เบียดกันบนจอโทรศัพท์ ยิ่งซูมเข้ายิ่งคืนสัดส่วนจริง
    let tall = 1, base = 1; const ky = () => !v.o.home || v.s >= 2.3 || base >= 2.2 ? 1 : 1 + (tall - 1) * Math.min(1, (2.3 - v.s) / (2.3 - base));
    v.px = (x, y) => { const [a, b] = turn(x - v.x, y - v.y); return [W / 2 + a * v.s, H / 2 + b * v.s * ky()]; };
    v.at = (px, py) => { const [a, b] = turn((px - W / 2) / v.s, (py - H / 2) / v.s / ky(), v.rot); return [v.x + a, v.y + b]; };
    const place = () => { G.setAttribute('transform', `translate(${W / 2} ${H / 2}) scale(${v.s} ${v.s * ky()}) rotate(${-v.rot}) translate(${-v.x} ${-v.y})`); svg.style.setProperty('--w', `${Math.max(1.5, Math.min(5, v.s * .15)).toFixed(2)}px`); };
    // กล้องบินนุ่ม ๆ จากมุมเดิมไปมุมใหม่ ภาพเดิมค่อย ๆ จางไปเป็นภาพใหม่
    let trip = 0; const halt = () => { if (trip) { cancelAnimationFrame(trip); trip = 0; el.classList.remove('fly'); } }; v.flying = () => !!trip;
    v.go = (o, how) => {
      halt(); const c = [v.x, v.y, v.s], old = v.base, calm = still.matches; v.o = o; draw(); if (how === 'keep') { auto = false; v.paint(); } else v.fit(); if (calm || !W) return;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'm-fade'); g.innerHTML = old; G.append(g); setTimeout(() => g.remove(), 520); if (how === 'keep') return;
      const e = [v.x, v.y, v.s], t0 = performance.now(), ms = 720, flat = Math.abs(Math.log(e[2] / c[2])) < .05; el.classList.add('fly'); [v.x, v.y, v.s] = c; place();
      const step = now => { const t = Math.min(1, Math.max(0, (now - t0) / ms)), k = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, s = c[2] * (e[2] / c[2]) ** k, q = flat ? k : (1 / s - 1 / c[2]) / (1 / e[2] - 1 / c[2]); v.s = s; v.x = c[0] + (e[0] - c[0]) * q; v.y = c[1] + (e[1] - c[1]) * q; place(); me(); if (t < 1) trip = requestAnimationFrame(step); else { trip = 0; v.tags(); el.classList.remove('fly'); } };
      trip = requestAnimationFrame(step);
    };
    v.paint = () => { place(); if (!queued) queued = requestAnimationFrame(() => { queued = 0; if (!trip) v.tags(); }); };
    v.fit = () => {
      auto = true; if (!W) return; const o = v.o, raw = o.pad || [44, 26, 26, 26], pad = raw.map((k, i) => Math.min(k, (i % 2 ? W : H) * .3)); let q = [];
      for (const s of o.steps || []) if (s.kind === 'walk') for (const p of chain(s)) q.push([p.x, p.y]);
      for (const id of [o.dest, o.at]) { const n = id && A().node(id); if (n && v.o.zs.some(z => inZ(n, z))) q.push(spot(n), [pos(n).x, pos(n).y]); }
      for (const id of q.length ? [o.next?.from, o.prev?.to] : []) { const n = id && A().node(id); if (n) q.push(liftSpot(n, id === o.next?.from ? o.next : o.prev)); }
      if (!o.steps?.length || !q.length) q = v.o.zs.flatMap(z => plates(bld(z.b), z.f)).flatMap(r => [[r[0], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0] + r[2], r[1]], [r[0], r[1] + r[3]]]).concat(v.o.zs.flatMap(z => way(bld(z.b)) ? [] : nodesOf(z).filter(n => n.type !== 'junction').flatMap(n => { const [x, y] = spot(n); return [[x - 1.5, y - 1.5], [x + 1.5, y + 1.5]]; })));
      if (o.all) q = v.near.filter(k => k.on).flatMap(k => k.q).flatMap(r => [[r[0], r[1]], [r[0] + r[2], r[1] + r[3]]]);
      if (o.line) q = o.line.flat().map(p => [p.x, p.y]);
      v.rot = o.rot || 0; const r = q.map(([x, y]) => turn(x, y)), lo = i => Math.min(...r.map(k => k[i])), hi = i => Math.max(...r.map(k => k[i])), a = lo(0), b = hi(0), c = lo(1), d = hi(1), w = W - pad[1] - pad[3], h = H - pad[0] - pad[2];
      v.s = Math.min(w / Math.max(4, b - a), h / Math.max(4, d - c), o.max || 13); if (o.all) { base = v.s; tall = Math.max(1, Math.min(1.5, h / (d - c) / v.s)); } const [X, Y] = turn((a + b) / 2 - (pad[3] - pad[1]) / 2 / v.s, (c + d) / 2 - (pad[0] - pad[2]) / 2 / v.s / ky(), v.rot); v.x = X; v.y = Y; v.paint();
    };
    v.repaint = () => { draw(); v.paint(); };
    v.redraw = () => { drawn = ''; draw(); v.fit(); };
    function draw() {
      const o = v.o, k = [o.zs.map(z => z.b + z.f), !!o.bare, !!o.full, !!o.all].join(); if (k !== drawn) { drawn = k; const c = o.all ? campus() : o.bare ? { svg: '', near: [] } : around(o.zs, o.full); v.near = c.near; v.base = (c.svg + o.zs.slice().sort((a, b) => way(bld(b.b)) - way(bld(a.b))).map(floor).join('')).replaceAll('#HATCH', `#${hatch}`); }
      const A_ = A(), inAny = n => o.zs.some(z => inZ(n, z)); let s = v.base;
      const d = pl(o.dest), dn = d && A_.node(d); if (dn && inAny(dn)) { const p = plan(dn.building, dn.floor), r = p?.rm?.[d]; if (r != null) s += `<path class="m-goal" d="${poly(p.g[r], 1)}"/>`; }
      const works = A_.map.edges.filter(e => e.leave && inAny(A_.node(e.from)) && inAny(A_.node(e.to))); if (works.length) s += P('m-works', works.map(e => { const a = pos(A_.node(e.from)), b = pos(A_.node(e.to)); return `M${a.x} ${a.y}L${b.x} ${b.y}`; }).join('')); v.works = works;
      const L = o.line || (o.steps || []).filter(s => s.kind === 'walk').map(chain); if (L.length) { let t = '', last; for (const l of L) for (const p of l) { if (!last) t += `M${p.x} ${p.y}`; else if (p.x !== last.x || p.y !== last.y) t += `L${p.x} ${p.y}`; last = p; } s += `<path class="m-glow" d="${t}"/><path class="m-case" d="${t}"/><path class="m-route" d="${t}"/><path class="m-flow" d="${t}"/>`; if (dn && inAny(dn) && !o.line) { const [x, y] = spot(dn); s += `<path class="m-last" d="M${last.x} ${last.y}L${x} ${y}"/>`; } }
      for (const n of new Set(o.cues)) if (inAny(n))
        s += `<circle class="tPoint" cx="${n.x}" cy="${n.y}" r="1.05" fill="#fff" stroke="#51205f" stroke-width=".48"/>`;
      G.innerHTML = s + '<g class="m-me"><path class="m-cone" d="M0 0L-26 -52A58 58 0 0 1 26 -52Z"/><circle r="11" class="m-ring"/><path class="m-arrow" d="M0 -8L6 7 0 3.6 -6 7Z"/><circle r="6" class="m-dot"/></g>'; el.setAttribute('aria-label', `${o.all ? L_('แผนที่ทั้งโรงพยาบาล', 'Map of the whole hospital') : `${L_('แผนที่', 'Map of')} ${label(o.zs).join(' → ')}`}`); me();
    }
    function me() { const o = v.o, n = o.pos || o.at && (o.all || v.o.zs.some(z => inZ(A().node(o.at), z))) && pos(A().node(o.at)), g = G.querySelector('.m-me'); if (!g) return; g.style.display = n ? '' : 'none'; if (!n) return; v.me = n; g.classList.toggle('aim', o.head != null); g.setAttribute('transform', `translate(${n.x} ${n.y}) rotate(${o.head ?? v.rot}) scale(${1 / v.s} ${1 / v.s / ky()})`); }
    // ป้ายชื่อขนาดคงที่ วางเฉพาะที่ไม่ทับกัน ยิ่งซูมเข้ายิ่งเห็นชื่อมากขึ้น
    let order = null; // ลองหลายลำดับ ใช้ลำดับที่ได้ชื่อครบที่สุด แล้วคงไว้จนกว่าจะซูม
    function names() {
      const o = v.o, held = (o.keep?.(W, H) || []).slice(); if (v.me) { const [x, y] = v.px(v.me.x, v.me.y); held.push([x - 12, y - 12, x + 12, y + 12]); }
      const B = v.near.filter(k => k.on || !/^[DW]\d/.test(k.b)).map(k => { const [x, y] = v.px(k.r[0] + k.r[2] / 2, k.r[1] + k.r[3] / 2), t = A().sh(bld(k.b)), two = halves(t), w = width(t, false, k.on), V = [[[t], w, 21]]; if (two) V[w > k.r[2] * v.s ? 'unshift' : 'push']([two, Math.max(...two.map(s => width(s, false, k.on))), 38]); return { k, x, y, V, a: k.r[2] * k.r[3] }; }).filter(({ x, y }) => x > -20 && y > 0 && x < W + 20 && y < H);
      const mids = B.filter(({ k }) => k.on), over = (q, k) => mids.some(m => m.k !== k && q[0] < m.x + 20 && q[2] > m.x - 20 && q[1] < m.y + 9 && q[3] > m.y - 9), clash = (q, used) => used.some(u => q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]);
      const spotFor = ({ k, x, y, V }, used) => { for (const free of k.on ? [1, 0] : [1]) for (const d of k.on ? [0, 5, 10, 15, 21, 28] : [0, 8]) for (const [l, w, h] of V) for (const [dx, dy] of d ? [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[0, 0]]) { const a = Math.max(3, Math.min(W - w - 3, x - w / 2 + dx * d)), b = y - h / 2 + dy * d, q = [a, b, a + w, b + h]; if (!(free && over(q, k)) && !clash(q, used)) return { q, l }; } return null; };
      const run = f => { const used = held.slice(), R = []; for (const i of B.slice().sort((a, b) => b.k.on - a.k.on || f(a, b))) { const h = spotFor(i, used); if (h) { used.push([h.q[0] - 2, h.q[1], h.q[2] + 2, h.q[3]]); R.push({ ...i, ...h }); } } return R; };
      const ways = [(a, b) => b.a - a.a, (a, b) => a.a - b.a, (a, b) => a.y - b.y, (a, b) => b.y - a.y, (a, b) => b.x - a.x, (a, b) => a.x - b.x], count = R => R.filter(r => r.k.on).length; let best;
      if (order?.s === v.s && order.w === W) best = run(ways[order.i]); else { let i = 0; best = run(ways[0]); for (let j = 1; j < ways.length && count(best) < mids.length; j++) { const R = run(ways[j]); if (count(R) > count(best)) { best = R; i = j; } } order = { s: v.s, w: W, i }; }
      v.hits = best.map(({ k, x, y, q }) => ({ k: { go: k }, x, y, hit: q }));
      T.innerHTML = best.map(({ k, q, l }) => `<b class="${k.on ? 'bld' : 'near'}${l.length > 1 ? ' two' : ''}" style="transform:translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px);width:${q[2] - q[0]}px">${l.map(esc).join('<br>')}</b>`).join('');
    }
    v.tags = () => {
      if (!W) return; me(); if (v.o.all) return names(); const o = v.o, used = (o.keep?.(W, H) || []).slice(), items = [], dest = pl(o.dest); if (o.mute) { T.replaceChildren(); return; }
      const clash = b => used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]), inside = b => b[0] > 2 && b[1] > 2 && b[2] < W - 2 && b[3] < H - 2;
      const own = o.zs.length, Z = o.full ? [...o.zs, ...v.near.filter(k => k.rich)] : o.zs, wideOut = o.full && v.s < 7; // ซูมออก ชื่อตึกมาก่อน ซูมเข้า ชื่อห้องมาก่อน
      for (const [zi, z] of Z.entries()) for (const n of nodesOf(z)) {
        if (n.id !== dest && (n.type === 'junction' || n.id === pl(o.at) && !KIND[n.type])) continue; const on = n.id === dest, [x, y] = spot(n), wc = n.icon === 'wc', k = { x, y, n, t: A().sh(on && o.dest ? A().node(o.dest) : n), r: on ? 999 : RANK[wc ? 'wc' : n.type] || 50, c: on ? 'goal' : wc ? 'wc' : KIND[n.type] || 'poi', i: on ? 'flag' : n.icon || n.type, big: on, quiet: !on && (wc || KIND[n.type] === 'stairs' || KIND[n.type] === 'lift') };
        if (o.next && n.id === o.next.from) Object.assign(k, { r: 990, big: true, quiet: false, t: o.next.kind === 'lift' ? L_(`ลิฟต์ ไปชั้น ${A().node(o.next.to).floor}`, `Lift to floor ${A().node(o.next.to).floor}`) : L_(`บันได ไปชั้น ${A().node(o.next.to).floor}`, `Stairs to floor ${A().node(o.next.to).floor}`) });
        else if (o.prev && n.id === o.prev.to) Object.assign(k, { r: 985, quiet: false, t: o.prev.kind === 'lift' ? L_('ออกจากลิฟต์', 'Out of the lift') : L_('ออกจากบันได', 'Off the stairs') });
        else if (o.steps?.length && k.c === 'poi') k.r = 40;
        if (zi >= own) k.r *= .5; items.push(k);
      }
      if (o.next && !items.some(k => k.r === 990)) { const n = A().node(o.next.from), q = nodesOf({ b: n.building, f: n.floor }).filter(m => m.type === o.next.kind || m.type === 'lift' && o.next.kind === 'lift').sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))[0], k = items.find(k => k.n === q), f = A().node(o.next.to).floor; if (k) Object.assign(k, { r: 990, big: true, quiet: false, t: o.next.kind === 'lift' ? L_(`ลิฟต์ ไปชั้น ${f}`, `Lift to floor ${f}`) : L_(`บันได ไปชั้น ${f}`, `Stairs to floor ${f}`) }); }
      if (v.works?.length) { const q = v.works.flatMap(e => [pos(A().node(e.from)), pos(A().node(e.to))]); items.push({ x: q.reduce((s, p) => s + p.x, 0) / q.length, y: q.reduce((s, p) => s + p.y, 0) / q.length, t: L_('ปิดปรับปรุง', 'Closed for works'), r: 900, c: 'works', i: null }); }
      const off = A().closed(); for (const e of A().map.edges) if ((e.closed && !e.leave || off.has(e.id)) && o.zs.some(z => inZ(A().node(e.from), z) || inZ(A().node(e.to), z))) { const a = pos(A().node(e.from)), b = pos(A().node(e.to)); items.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, t: L_('ปิด', 'Closed'), r: 890, c: 'works', i: 'x' }); }
      for (const z of o.zs) { const b = bld(z.b); if (!way(b)) for (const h of b.halls?.[z.f] || []) if (h[4] && v.s > 6.5) items.push({ x: h[0] + h[2] / 2, y: (h[6] ?? h[1] + h[3] / 2) - .8, t: L_(h[4], h[5]), r: 20, c: 'hall', i: null });
        if (!way(b) && (o.full && v.s < 4.6 || o.free && nodesOf(z).filter(n => n.type !== 'junction').length < 3 || o.zs.filter(k => !way(bld(k.b))).length > 1)) { const q = plates(b, z.f)[0]; items.push({ x: q[0] + q[2] / 2, y: q[1] + q[3] / 2, t: wideOut ? A().sh(b) : A().zoneName(z), r: wideOut ? 90 : 30, c: 'bld', i: null, roam: q }); } }
      for (const k of v.near) items.push({ x: k.r[0] + k.r[2] / 2, y: k.r[1] + k.r[3] / 2, t: A().sh(bld(k.b)), r: wideOut && k.rich ? 85 : 10, c: k.rich ? 'near on' : 'near', i: null, go: k });
      if (v.me) { const [x, y] = v.px(v.me.x, v.me.y); used.push([x - 12, y - 12, x + 12, y + 12]); }
      if (o.steps?.length || o.line) for (const l of o.line || o.steps.filter(s => s.kind === 'walk').map(chain)) for (let i = 1; i < l.length; i++) { const [a, b] = v.px(l[i - 1].x, l[i - 1].y), [c, d] = v.px(l[i].x, l[i].y), n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 14)); for (let k = 0; k <= n; k++) { const x = a + (c - a) * k / n, y = b + (d - b) * k / n; used.push([x - 4, y - 4, x + 4, y + 4]); } } // เส้นทางต้องเห็นตลอด ไม่มีป้ายทับ
      const out = []; v.hits = [];
      for (const k of items.sort((a, b) => b.r - a.r)) {
        let [x, y] = v.px(k.x, k.y); if (x < -40 || y < -20 || x > W + 40 || y > H + 20) { if (k.roam) { const q = k.roam, c = []; for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) { const p = v.px(q[0] + q[2] * i / 8, q[1] + q[3] * j / 8); if (p[0] > 50 && p[0] < W - 50 && p[1] > 20 && p[1] < H - 20) c.push(p); } if (!c.length) continue; [x, y] = c[c.length >> 1]; } else continue; }
        const r = k.i ? k.big ? 17 : 13 : 0, w = width(k.t, k.big, k.c === 'bld' || k.c === 'near on') + (k.big ? 16 : 0), h = k.big ? 28 : 21, disc = [x - r, y - r, x + r, y + r]; let hit = null;
        if (r && (clash(disc) && k.r < 900 || !inside(disc) && k.r < 900)) continue;
        const show = !(k.quiet && !(o.free && v.s > 11)) && !(o.steps?.length && k.c === 'poi' && v.s < 5.5);
        if (show) { const g = 2, C = r ? [[x - w / 2, y + r + g], [x - w / 2, y - r - g - h], [x + r + g + 1, y - h / 2], [x - r - g - 1 - w, y - h / 2], [x - 10, y + r + g], [x - w + 10, y + r + g], [x - 10, y - r - g - h], [x - w + 10, y - r - g - h]] : [[x - w / 2, y - h / 2], [x - w / 2, y - h * 1.6], [x - w / 2, y + h * .6], [x - w / 2, y - h * 2.8], [x - w / 2, y + h * 1.8]];
          for (const [a, b] of C) { const q = [a, b, a + w, b + h]; if (inside(q) && !clash(q)) { hit = q; break; } } if (!hit && k.r >= 900) { const a = Math.max(3, Math.min(W - w - 3, x - w / 2)), b = Math.max(3, Math.min(H - h - 3, y + r + g)); hit = [a, b, a + w, b + h]; } }
        if (!r && !hit) continue; if (r) used.push(disc); if (hit) used.push([hit[0] - 3, hit[1] - 1, hit[2] + 3, hit[3] + 1]);
        if (k.n || k.go) v.hits.push({ k, x, y, hit });
        if (r) out.push(`<i class="${k.c}${k.big ? ' big' : ''}${k.n && k.n.id === o.sel ? ' sel' : ''}" style="transform:translate(${(x - r).toFixed(1)}px,${(y - r).toFixed(1)}px)">${k.i === 'flag' ? '<svg viewBox="0 0 24 24"><path d="M7 21V4h11l-2.500 4L18 12H7"/></svg>' : k.i === 'x' ? '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' : A().ic(k.i)}</i>`);
        if (hit) out.push(`<b class="${k.c}${k.big ? ' big' : ''}" style="transform:translate(${hit[0].toFixed(1)}px,${hit[1].toFixed(1)}px);width:${w}px">${esc(k.t)}</b>`);
      }
      T.innerHTML = out.join('');
    };
    v.set = n => { halt(); const a = v.o, same = !!a.all === !!n.all && JSON.stringify(a.zs) === JSON.stringify(n.zs) && a.dest === n.dest && a.at === n.at && (a.steps || []).length === (n.steps || []).length && a.line === n.line && a.steps?.[0]?.from === n.steps?.[0]?.from; v.o = n; if (!same) { draw(); v.fit(); } else if (a.rot !== n.rot) v.fit(); else v.paint(); };
    v.look = (x, y, h, s) => { v.o.pos = { x, y }; v.o.head = h; v.x = x; v.y = y; v.rot = h; if (s) v.s = s; place(); me(); }; // กล้องเกาะตัวผู้ใช้ หันหน้าขึ้นเสมอ
    v.zoom = (k, px = W / 2, py = H / 2) => { halt(); const a = v.at(px, py); v.s = Math.max(v.o.home ? 1 : 1.6, Math.min(44, v.s * k)); const b = v.at(px, py); v.x += a[0] - b[0]; v.y += a[1] - b[1]; auto = false; v.paint(); v.o.zoomed?.(px, py); };
    v.move = (dx, dy) => { halt(); const [a, b] = turn(-dx / v.s, -dy / v.s / ky(), v.rot); v.x += a; v.y += b; auto = false; v.paint(); };
    v.size = () => [W, H];
    new ResizeObserver(() => { const r = el.getBoundingClientRect(); if (!r.width || !r.height || Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return; W = el.clientWidth; H = el.clientHeight; if (!v.o.follow && auto) v.fit(); else v.paint(); }).observe(el);
    for (const k of live) if (!k.el.isConnected) live.delete(k); live.add(v); draw(); W = el.clientWidth; H = el.clientHeight; v.fit(); if (still.matches) el.classList.add('still'); return v;
  }
  // ลิฟต์หรือบันไดตัวที่ใช้ อยู่ใกล้จุดที่เส้นทางหยุด
  const liftSpot = (n, s) => { if (n.type === s.kind) return spot(n); const q = nodesOf({ b: n.building, f: n.floor }).filter(m => m.type === s.kind).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))[0]; return q && Math.hypot(q.x - n.x, q.y - n.y) < 8 ? spot(q) : [n.x, n.y]; };
  const L_ = (a, b) => L(a, b), pl = id => A().pl(id);

  /* ---------- หลายแผ่นเรียงกันในหน้าเดียว ใช้แผ่นเดิมซ้ำเมื่อข้อมูลไม่เปลี่ยน ---------- */
  function maps(el, zones, { steps = [], at = null, head = null, dest = null, pos: me = null, up = false, one = false, tap = null } = {}) {
    const G = steps.length ? groups(steps) : [], last = zones => zones.map(z => ({ zs: [z], steps: [] })), list = G.length ? G : last(zones), D = dest && A().node(pl(dest));
    if (D && !list.some(g => g.zs.some(z => inZ(D, z)))) list.push({ zs: [{ b: D.building, f: D.floor }], steps: [], prev: list[list.length - 1]?.next || G.lead });
    if (one) list.length = 1;
    const key = list.map(g => g.zs.map(z => z.b + z.f)).join('|') + L('', 'en'); let V = el._m2;
    if (!V || V.key !== key || !V.views[0]?.el.isConnected) {
      el.innerHTML = `<div class="fl" style="--n:${list.length}${list.length < 2 ? ';--peek:0px' : ''}">${list.map((g, i) => `<div class="pane"${tap ? ` role="button" tabindex="0" data-i="${i}"` : ''}><div></div><b class="nm">${list.length > 1 ? `<i>${i + 1}</i>` : ''}<span>${label(g.zs).map(esc).join(' → ')}</span></b>${tap ? `<span class="grow" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg></span>` : ''}</div>`).join('')}</div>`;
      V = el._m2 = { key, views: [...el.querySelectorAll('.pane>div')].map(d => ({ el: d })) };
    }
    list.forEach((g, i) => { const o = { zs: g.zs, steps: g.steps, prev: g.prev, next: g.next, dest, at: G.length ? i ? null : at : at, pos: i ? null : me, head: i ? null : head, rot: up && head != null ? head : 0, pad: up ? [72, 46, 52, 46] : G.length ? [66, 34, 38, 34] : [50, 22, 22, 22], keep: w => [[0, 0, Math.min(w, 250), 40], ...(tap ? [[w - 52, 1e4, w, 1e4]] : [])], max: up ? 15 : 13 }; if (V.views[i].set) V.views[i].set(o); else V.views[i] = view(V.views[i].el, o); });
    if (tap) { el.onclick = e => { const p = e.target.closest('.pane'); if (p) tap(+p.dataset.i); }; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { const p = e.target.closest('.pane'); if (p) { e.preventDefault(); tap(+p.dataset.i); } } }; }
    return V.views;
  }

  /* ---------- แผนที่เต็มจอ: เลื่อน ซูม เปลี่ยนตึก เปลี่ยนชั้น แตะห้องเพื่อไป ---------- */
  let F = null, sel = null, mode = null, opener = null;
  const ICON = { eye: '<path d="M2.5 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>', eyeoff: '<path d="M9.800 5.800A9.500 9.500 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6.300 7.500A16.500 16.500 0 0 0 2.500 12S6 18.500 12 18.500a9.300 9.300 0 0 0 4.500-1.200M10 10a3 3 0 0 0 4 4M4 4l16 16"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', fit: '<path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/>' }, svg = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  function shell() {
    if ($('m2')) return; const s = document.createElement('section'); s.id = 'm2'; s.hidden = true; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.tabIndex = -1;
    s.innerHTML = `<div id="m2v"></div><div id="m2top"><button id="m2x">${svg('back')}</button><div><h2 id="m2t"></h2><p id="m2s"></p></div></div><div id="m2b" role="group"></div><div id="m2f" role="group"></div><div id="m2c"><button id="m2eye"></button><button id="m2fit">${svg('fit')}</button><button id="m2in">${svg('plus')}</button><button id="m2out">${svg('minus')}</button></div><div id="m2k"><span><i>${A().ic('lift')}</i><em></em></span><span><i class="s">${A().ic('stairs')}</i><em></em></span><span><i class="h"></i><em></em></span></div><div id="m2card" aria-live="polite" hidden></div>`;
    document.body.append(s); const box = $('m2v'), P = new Map(); let gap = 0, moved = 0, last = 0;
    $('m2x').onclick = () => mode.home && !mode.all ? whole() : close(); addEventListener('popstate', () => { if (!s.hidden && mode?.home && !mode.all) { try { history.pushState({ m2: 1 }, ''); } catch {} return whole(); } close(true); }); $('m2in').onclick = () => F.zoom(1.5); $('m2out').onclick = () => F.zoom(1 / 1.5); $('m2fit').onclick = () => F.fit(); $('m2eye').onclick = () => { full = !full; try { localStorage.setItem('m2.full', full ? '1' : '0'); } catch {} eye(); const o = { ...F.o, full }; F.o = o; F.repaint(); };
    s.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); if (sel) pick(null); else $('m2x').click(); } const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k && e.target === box) { e.preventDefault(); F.move(...k); } if (e.key === '+' || e.key === '=') F.zoom(1.3); if (e.key === '-') F.zoom(1 / 1.3); if (e.key === 'Tab') { const q = [...s.querySelectorAll('button')].filter(b => b.offsetParent), i = q.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === q.length - 1) { e.preventDefault(); q[e.shiftKey ? q.length - 1 : 0].focus(); } } });
    box.tabIndex = 0; const at = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); P.set(e.pointerId, at(e)); moved = P.size > 1 ? 99 : 0; gap = 0; });
    box.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const b = at(e), q = [...P.values()]; if (P.size === 1) { moved += Math.hypot(b[0] - a[0], b[1] - a[1]); if (moved > 7) F.move(b[0] - a[0], b[1] - a[1]); P.set(e.pointerId, moved > 7 ? b : a); } else { const o = q.find(k => k !== a), d = Math.hypot(b[0] - o[0], b[1] - o[1]), c = [(b[0] + o[0]) / 2, (b[1] + o[1]) / 2]; F.move((b[0] - a[0]) / 2, (b[1] - a[1]) / 2); if (gap) F.zoom(d / gap, ...c); gap = d; P.set(e.pointerId, b); } });
    const up = e => { const a = P.get(e.pointerId); P.delete(e.pointerId); gap = 0; if (!a || e.type !== 'pointerup' || moved > 7 || F.flying()) return; const now = performance.now(); if (now - last < 300 && !mode.all) { last = 0; return F.zoom(1.8, ...a); } last = now; tapAt(...a); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('wheel', e => { e.preventDefault(); F.zoom(Math.exp(-e.deltaY * .0016), ...at(e)); }, { passive: false });
    $('m2b').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.all) return mode.all ? F.fit() : whole(); mode.i = +b.dataset.i; if (mode.groups) return paint(true); mode.f = null; if (mode.all) full = true; mode.all = false; paint(true, 'fly'); }; $('m2f').onclick = e => { const b = e.target.closest('button'); if (b) { mode.f = +b.dataset.f; paint(true); } };
    $('m2card').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'm2go') { const id = sel; close(); if (mode.choose) mode.choose(id); else A().go(id); } else pick(null); };
  }
  // ปุ่มตา: เปิด = เห็นห้องของทุกตึก ปิด = เห็นเฉพาะตึกที่เลือก ตึกอื่นเป็นโครง
  let full = true; try { full = localStorage.getItem('m2.full') !== '0'; } catch {}
  const eye = () => { const b = $('m2eye'); b.innerHTML = svg(full ? 'eye' : 'eyeoff'); b.setAttribute('aria-pressed', full); b.setAttribute('aria-label', full ? L('ซ่อนรายละเอียดตึกอื่น', 'Hide details of other buildings') : L('แสดงรายละเอียดทุกตึก', 'Show details of every building')); };
  const builds = () => A().map.buildings.filter(b => !way(b) && A().floorsOf(b).length && A().map.nodes.some(n => n.building === b.id && n.type === 'poi' && !n.gone));
  // ซูมเข้าจากภาพรวมจนใกล้พอ = เปิดรายละเอียดตึกที่อยู่ตรงนิ้ว ซูมออกจนไกล = กลับเป็นภาพรวม กล้องอยู่ที่เดิม
  const NEAR = 3.3, FAR = 2.3;
  function whole() { mode.all = true; paint(true, 'fly'); }
  function enter(id, how) { const i = mode.B.findIndex(b => b.id === id); if (i < 0) return; mode.i = i; mode.f = null; mode.all = false; full = true; paint(true, how); }
  function zoomed(px, py) {
    if (mode.all && F.s > NEAR) { const [x, y] = F.at(px, py), far = k => Math.min(...k.q.map(r => Math.hypot(Math.max(r[0] - x, 0, x - r[0] - r[2]), Math.max(r[1] - y, 0, y - r[1] - r[3])))), k = F.near.filter(k => k.on).sort((a, b) => far(a) - far(b))[0]; if (k) enter(k.b, 'keep'); }
    else if (!mode.all && F.s < FAR) { mode.all = true; paint(true, 'keep'); }
  }
  function open(o) { // { all } = ภาพรวมทั้ง รพ., { b, f } = ดูตึก, { steps, at, dest, i } = ดูเส้นทาง
    shell(); opener = document.activeElement; if (o.steps?.length) { const g = groups(o.steps), D = o.dest && A().node(pl(o.dest)); if (D && !g.some(k => k.zs.some(z => inZ(D, z)))) g.push({ zs: [{ b: D.building, f: D.floor }], steps: [], prev: g[g.length - 1]?.next || g.lead }); mode = { ...o, groups: g, i: o.i || 0 }; }
    else { const B = builds(), i = Math.max(0, B.findIndex(b => b.id === o.b)); mode = { ...o, B, i, f: o.f || null, home: true, all: !!o.all }; if (!o.all) mode.home = false; }
    sel = null; if ($('m2').hidden) { try { history.pushState({ m2: 1 }, ''); } catch {} } $('m2').hidden = false; document.body.classList.add('m2on'); paint(true); $('m2').focus({ preventScroll: true });
  }
  function paint(scroll, how) {
    const g = mode.groups?.[mode.i], all = !g && mode.all, b = g || all ? null : mode.B[mode.i], fs = b ? A().floorsOf(b).filter(f => nodesOf({ b: b.id, f }).length) : []; if (b && !fs.includes(mode.f)) mode.f = fs[0]; sel = null; card();
    const zs = g ? g.zs : all ? [] : [{ b: b.id, f: mode.f }], names = label(zs); $('m2x').setAttribute('aria-label', mode.home && !all ? L('กลับไปแผนที่ทั้ง รพ.', 'Back to the whole hospital') : L('ปิดแผนที่', 'Close the map')); $('m2').classList.toggle('all', !!all);
    $('m2t').textContent = all ? L('แผนที่ทั้ง รพ.', 'Whole hospital') : g ? L(`ไป${A().sh(A().node(mode.dest))}`, `To ${A().sh(A().node(mode.dest))}`) : A().sh(b); $('m2s').textContent = all ? L('แตะตึก หรือซูมเข้า เพื่อดูข้างใน', 'Tap a building or zoom in') : g ? names.join(' → ') : A().fl(mode.f) + (plan(b.id, mode.f) ? '' : L(' (ยังไม่มีแปลนห้อง)', ' (no room plan yet)'));
    $('m2b').setAttribute('aria-label', g ? L('ช่วงของเส้นทาง', 'Parts of the route') : L('เลือกตึก', 'Choose a building')); $('m2f').setAttribute('aria-label', L('เลือกชั้น', 'Choose a floor'));
    $('m2b').innerHTML = (mode.groups ? '' : `<button data-all="1" aria-pressed="${!!all}">${L('ทั้ง รพ.', 'All')}</button>`) + (mode.groups ? mode.groups.map((k, i) => [i, `<i>${i + 1}</i>${esc(label(k.zs).at(-1))}`]) : mode.B.map((k, i) => [i, esc(A().sh(k))])).map(([i, t]) => `<button data-i="${i}" aria-pressed="${!all && i === mode.i}">${t}</button>`).join(''); $('m2b').hidden = (mode.groups || mode.B).length < 2;
    $('m2f').classList.toggle('many', fs.length * 48 + 66 > innerWidth - 20); $('m2f').innerHTML = fs.length > 1 ? `<em>${L('ชั้น', 'Floor')}</em>` + fs.map(f => `<button data-f="${f}" aria-pressed="${f === mode.f}" aria-label="${A().fl(f)}" style="--f:${A().ftone(f)}">${f}</button>`).join('') : ''; $('m2f').hidden = fs.length < 2;
    for (const [id, t] of [['m2in', L('ซูมเข้า', 'Zoom in')], ['m2out', L('ซูมออก', 'Zoom out')], ['m2fit', all ? L('ดูทั้ง รพ.', 'See the whole hospital') : L('ดูทั้งชั้น', 'See the whole floor')]]) $(id).setAttribute('aria-label', t); [...$('m2k').querySelectorAll('em')].forEach((e, i) => e.textContent = [L('ลิฟต์', 'Lift'), L('บันได', 'Stairs'), L('เฉพาะเจ้าหน้าที่', 'Staff only')][i]);
    if (scroll) $('m2b').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: how && !still.matches ? 'smooth' : 'auto' });
    const known = A().S.known && A().S.start, rect = id => { const e = $(id); if (!e || e.hidden || !e.offsetWidth) return null; const a = e.getBoundingClientRect(), r = $('m2v').getBoundingClientRect(); return [a.left - r.left - 4, a.top - r.top - 4, a.right - r.left + 4, a.bottom - r.top + 4]; };
    eye(); const o = { all: !!all, home: !!mode.home, zoomed: mode.home ? zoomed : null, zs, free: true, full, steps: g?.steps, prev: g?.prev, next: g?.next, dest: g ? mode.dest : null, at: g ? mode.i ? null : mode.at : known || null, pad: [$('m2b').hidden ? 88 : 144, 20, fs.length > 1 ? 128 : 70, 20].map((v, i) => g ? [v + 22, 62, 90, 50][i] : all ? [140, 7, 80, 7][i] : v), max: 15, keep: () => ['m2top', 'm2b', 'm2f', 'm2c', 'm2k', 'm2card'].map(rect).filter(Boolean) };
    if (how && F?.el.isConnected) F.go(o, how); else if (F?.el.isConnected) { F.o = { ...o, zs: [], all: !o.all }; F.set(o); } else F = view($('m2v'), o);
  }
  function tapAt(x, y) {
    if (mode.all) { const [mx, my] = F.at(x, y), pad = 8 / F.s, k = F.near.find(k => k.on && k.q.some(r => mx > r[0] && mx < r[0] + r[2] && my > r[1] && my < r[1] + r[3])) || F.hits?.map(h => ({ ...h.k.go, h })).find(({ on, h: { hit: q } }) => on && x > q[0] - 4 && x < q[2] + 4 && y > q[1] - 6 && y < q[3] + 6) || F.near.find(k => k.on && k.q.some(r => mx > r[0] - pad && mx < r[0] + r[2] + pad && my > r[1] - pad && my < r[1] + r[3] + pad)); if (k) enter(k.b, 'fly'); return; }
    const h = F.hits?.filter(h => Math.hypot(h.x - x, h.y - y) < 26 || h.hit && x > h.hit[0] - 4 && x < h.hit[2] + 4 && y > h.hit[1] - 6 && y < h.hit[3] + 6).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0], [mx, my] = F.at(x, y);
    if (h?.k.n) return pick(h.k.n.id); let id = null;
    for (const z of F.o.full && F.s > 7 ? [...F.o.zs, ...F.near.filter(k => k.rich)] : F.o.zs) { const p = plan(z.b, z.f); for (const k in p?.rm || {}) { const r = p.g[p.rm[k]]; let on = false; for (let i = 1, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] / 10 > my !== r[j + 1] / 10 > my && mx < (r[j] - r[i]) / 10 * (my - r[i + 1] / 10) / ((r[j + 1] - r[i + 1]) / 10) + r[i] / 10) on = !on; if (on) id = k; } }
    if (id && A().node(id) && !A().node(id).gone) return pick(id);
    const k = h?.k.go || F.near.find(n => n.q.some(r => mx > r[0] && mx < r[0] + r[2] && my > r[1] && my < r[1] + r[3])), i = k && mode.B ? mode.B.findIndex(b => b.id === k.b) : -1; if (i >= 0) { mode.i = i; mode.f = k.f; return paint(true, 'fly'); } pick(null);
  }
  function pick(id) { sel = id; F.o.sel = id; card(); F.tags(); if (!id) return; const n = A().node(id), [x, y] = F.px(...spot(n)), [W, H] = F.size(), lim = H - $('m2card').offsetHeight - 110; if (y > lim) F.move(0, lim - y); }
  function card() { const c = $('m2card'), n = sel && A().node(sel); c.hidden = !n; $('m2k').hidden = !!n || !!mode.all; $('m2eye').hidden = !!mode.all; if (!n) return; const pass = ['lift', 'stairs', 'entry'].includes(n.type); c.innerHTML = `<i>${A().ic(n.icon || n.type)}</i><div><b>${esc(A().nm(n))}</b><small>${esc(A().full(n))}</small></div><button id="m2no" aria-label="${L('ปิด', 'Close')}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${mode.groups || pass ? '' : `<button id="m2go" class="go">${L('ไปที่นี่', 'Go here')}</button>`}`; }
  function close(back) { if (!$('m2') || $('m2').hidden) return; $('m2').hidden = true; if (back !== true && history.state?.m2) history.back(); document.body.classList.remove('m2on'); opener?.isConnected && opener.focus?.({ preventScroll: true }); }
  return { maps, view, open, close, groups, spot, pos, plan, label, ready, get debug() { return { F, mode, sel }; } };
})();
