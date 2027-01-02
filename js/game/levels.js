// โหมดเกม: กระดาน กติกา และด่าน ใช้แผนที่จริง (map.json) เป็นกระดาน เวลาเดิน เวลารอลิฟต์ และทางเชื่อมจึงเป็นค่าเดียวกับโหมดนำทาง
// ไฟล์นี้ไม่ยุ่งกับหน้าจอ ใช้ใน node ได้ (draft/tests/game.js ตรวจว่าทุกด่านเล่นผ่าน)
const GameLevels = (() => {
  const MPS = .9, STEP = 1.5, PICK = 5; // เมตรต่อวินาที, บันได 1 ขั้นคิดเป็นเมตร, วินาทีที่หยุดหยิบของ
  // ลิฟต์ที่มีบันไดอยู่ข้างกัน แสดงเป็น 2 ฐานเสมอ ทุกตึกทุกชั้น (ตัวอักษร = รหัสตึก) ฐานที่ชิดกันเกิน APART เมตร ขยับภาพบันไดออก เวลาเดินไม่เปลี่ยน
  const SKIP = ['S1-EXIT', 'S1-XE', 'R1-J1'], TWIN = { S: 'ST', R: 'ST', T: 'ST', O: 'IS', E: 'ST', I: 'ST', Y: 'ES', P: 'ES', V: 'BS' }, APART = 7.5, LIFT = /^([A-Z])(\d)-(LIFT|LF)$/, liftOf = (k, f) => k === 'E' ? `E${f}-LF` : `${k}${f}-LIFT`;

  function graph(raw) {
    const nodes = {}, adj = {}; for (const n of raw.nodes) if (n.x != null && !n.at) { nodes[n.id] = n; adj[n.id] = []; }
    for (const e of raw.edges) { if (!nodes[e.from] || !nodes[e.to] || e.closed || e.staff || e.kind === 'walk' && e.cost_m > e.distance_m) continue; adj[e.from].push([e.to, e]); adj[e.to].push([e.from, e]); }
    return { raw, nodes, adj };
  }
  const expand = list => list.flatMap(s => { const m = s.match(/^([A-Z]+)\[(\d+)\](.*)$/); return m ? [...m[2]].map(f => m[1] + f + m[3]) : [s]; });

  // ย่อแผนที่จริงให้เหลือเฉพาะจุดที่ด่านนั้นใช้ เส้นระหว่างสองจุดคือทางเดินจริงที่สั้นที่สุดซึ่งไม่ผ่านจุดอื่น
  function twins(G, ids) { // เติมบันไดข้างลิฟต์ ถ้าลิฟต์ตัวนั้นมีมากกว่าหนึ่งชั้นในด่าน
    const all = new Set(ids), lifts = ids.map(i => i.match(LIFT)).filter(Boolean), name = m => `${m[1]}${m[2]}-${TWIN[m[1]]}`, up = (a, b) => G.adj[a]?.some(([v, e]) => v === b && e.kind === 'stairs');
    for (const m of lifts) { const s = name(m); if (G.nodes[s] && lifts.some(q => q[1] === m[1] && q[2] !== m[2] && reach(G, s, name(q), up))) all.add(s); } return [...all];
  }
  const reach = (G, a, b, up) => !!G.nodes[b] && up(a, b);
  function board(G, L) {
    const ids = twins(G, [...new Set(expand(L.at))]), key = new Set(ids), st = {}, adj = {}, skip = new Set([...SKIP, ...(L.skip || [])].filter(id => !key.has(id)));
    for (const id of ids) { const n = G.nodes[id]; if (!n) throw Error('ไม่มีจุด ' + id); const [dx, dy] = MOVE[id] || [0, 0]; st[id] = { id, x: n.x + dx, y: n.y + dy, f: n.floor, b: n.building, type: n.type, x0: n.x, y0: n.y, name: L.names?.[id] || NAMES[id] || plain(n.short_th || n.name_th) }; adj[id] = []; }
    for (const id of ids) { const m = id.match(LIFT), s = m && st[`${m[1]}${m[2]}-${TWIN[m[1]]}`], l = st[id]; if (!s) continue; const dx = s.x - l.x, dy = s.y - l.y, d = Math.hypot(dx, dy); if (d < APART) { s.x = l.x + dx / d * APART; s.y = l.y + dy / d * APART; } }
    for (const a of ids) {
      const D = { [a]: 0 }, prev = {}, Q = [a], done = new Set();
      while (Q.length) {
        Q.sort((p, q) => D[p] - D[q]); const u = Q.shift(); if (done.has(u)) continue; done.add(u); if (u !== a && key.has(u)) continue;
        for (const [v, e] of G.adj[u]) { if (e.kind !== 'walk' || skip.has(v)) continue; const d = D[u] + e.distance_m + (e.step || 0) * STEP; if (D[v] == null || d < D[v]) { D[v] = d; prev[v] = [u, e]; Q.push(v); } }
      }
      for (const b of ids) if (b !== a && D[b] != null) { const via = [b], es = []; for (let v = b; v !== a; v = prev[v][0]) { via.unshift(prev[v][0]); es.unshift(prev[v][1]); } adj[a].push({ to: b, kind: 'walk', m: es.reduce((s, e) => s + e.distance_m, 0), t: D[b] / MPS, via, out: es.some(e => e.outdoor), step: es.reduce((s, e) => s + (e.step || 0), 0) }); }
    }
    // ตัดเส้นที่อ้อมกว่าการเดินผ่านจุดอื่น เหลือเฉพาะเส้นที่มีเหตุผลให้เลือก
    const all = Object.fromEntries(ids.map(a => [a, adj[a].slice()])), time = (a, b) => all[a].find(e => e.to === b)?.t ?? 1e9, cut = (a, b) => (L.cut || []).some(([p, q]) => p === a && q === b || q === a && p === b);
    for (const a of ids) adj[a] = all[a].filter(e => !cut(a, e.to) && e.m <= (L.max || 90) && !all[a].some(x => x.to !== e.to && x.t + time(x.to, e.to) <= e.t + 6)); // อ้อมผ่านอีกจุดแล้วช้ากว่าไม่ถึง 6 วินาที ไม่ต้องมีเส้นตรง
    for (const a of ids) { // ขึ้นลง
      const m = a.match(/^([A-Z])(\d)-(LIFT|LF|ST|IS|ES|BS|AS)$/); if (!m) continue; const [, k, f, t] = m, lift = t === 'LIFT' || t === 'LF';
      for (const b of ids) { const q = b.match(/^([A-Z])(\d)-(LIFT|LF|ST|IS|ES|BS|AS)$/); if (!q || q[1] !== k || q[3] !== t || q[2] === f) continue; const df = Math.abs(f - q[2]);
        const has = kind => G.adj[a]?.some(([v, e]) => v === b && e.kind === kind);
        if (lift) { if (has('lift')) adj[a].push({ to: b, kind: 'lift', t: 60 + 8 * (df - 1), m: 0, via: [a, b] }); }
        else if (has('stairs')) adj[a].push({ to: b, kind: 'stairs', t: 28 * df, m: 0, via: [a, b] }); }
    }
    for (const id of ids) for (const e of adj[id]) e.from = id;
    const B = { st, adj, ids, G }; if (L.gift || L.free) { const road = new Set(G.raw.buildings.filter(b => b.hidden || b.walkway || b.id === 'SUK' && !L.free).map(b => b.id)); B.gifts = {}; for (const id of ids) if (!road.has(st[id].b)) (B.gifts[st[id].b + st[id].f] ||= []).push(id); B.room = id => road.has(st[id].b) ? null : st[id].b + st[id].f; }
    return B;
  }
  const edge = (B, a, b, kind) => B.adj[a].find(e => e.to === b && (!kind || e.kind === kind));

  /* ---------- กติกา ---------- */
  // เงื่อนไขหนึ่งข้อ = { is, ... } ผิดหรือไม่ดูทีละช่วงที่เดิน คืนเลขเงื่อนไขที่ผิด หรือ -1
  const goods = L => L.rules.map((r, i) => ({ ...r, i })).filter(r => r.is === 'pick' || r.is === 'tell');
  const hits = (r, e, G, got, i) => {
    if (r.gate && !got?.has(i)) return r.gate === 'stairs' ? e.kind === 'stairs' : e.kind === 'walk' && r.dark.every(v => e.via.includes(v)); // ต้องรับของหรือคนก่อนจึงผ่านได้
    if (r.is === 'avoid' || r.is === 'shut') return e.via.some((v, i) => i && (r.at?.includes(v) || r.b?.includes(G.nodes[v].building) && (!r.f || r.f.includes(G.nodes[v].floor)))) || e.kind === 'walk' && r.b && e.via.some(v => r.b.includes(G.nodes[v].building) && (!r.f || r.f.includes(G.nodes[v].floor)) && v !== e.from);
    if (r.is === 'flood') return r.all && G.nodes[e.to].floor === 1 || e.kind === 'walk' && e.via.some((v, i) => i && G.nodes[v].floor === 1 && !(r.dry || []).includes(v));
    if (r.is === 'nolift') return e.kind === 'lift' && (!r.k || r.k.includes(e.from[0]));
    if (r.is === 'nostairs') return e.kind === 'stairs' || !!e.step;
    if (r.is === 'dry') return e.kind === 'walk' && e.out;
    return false;
  };
  const wrong = (B, L, e, got) => L.rules.findIndex((r, i) => hits(r, e, B.G, got, i));
  // ของที่หยิบหรือคนที่ต้องแวะคุย นับเมื่อเดินถึงจุดนั้น ข้อที่มี after ต้องทำข้อก่อนหน้าให้เสร็จก่อน
  const collect = (L, id, got) => goods(L).filter(r => r.at === id && !got.has(r.i) && (r.after == null || got.has(r.after)));
  const wait = r => r.sec ?? (r.is === 'tell' ? 20 : PICK);

  // เดินตามเส้นที่วางไว้ทีละช่วง hops = [{to, kind}] คืนเวลารวม เหตุการณ์ และข้อที่ผิด (ถ้ามี)
  function run(B, L, hops) {
    let at = L.from, t = 0; const got = new Set(), log = [], seen = B.gifts && new Set([B.room(at)].filter(Boolean));
    for (let i = 0; i < hops.length; i++) { if (hops[i].take != null) { const r = collect(L, at, got).find(q => q.i === hops[i].take); if (!r) return { bad: true, t, log }; got.add(r.i); t += wait(r); log.push({ i, rule: r.i, at, sec: wait(r) }); const lim = L.rules.findIndex(q => q.is === 'limit' && t > q.sec + .5); if (lim >= 0) return { t, log, got, fail: { i, rule: lim, late: true } }; continue; } const e = edge(B, at, hops[i].to, hops[i].kind); if (!e) return { bad: true, t, log }; const w = wrong(B, L, e, got); if (w >= 0) return { t, log, got, fail: { i, rule: w, e } }; t += e.t; at = e.to; if (seen && B.room(at)) seen.add(B.room(at));
      const lim = L.rules.findIndex(r => r.is === 'limit' && t > r.sec + .5); if (lim >= 0) return { t, log, got, fail: { i, rule: lim, e, late: true } }; }
    const miss = goods(L).find(r => !r.opt && !got.has(r.i)); if (at !== L.to) return { t, log, got, seen, fail: { i: hops.length - 1, rule: -1, short: true } }; if (L.gift && seen.size < Object.keys(B.gifts).length) return { t, log, got, seen, fail: { i: hops.length - 1, rule: 0, miss: true, left: Object.keys(B.gifts).filter(k => !seen.has(k)) } }; if (miss) return { t, log, got, fail: { i: hops.length - 1, rule: miss.i, miss: true } };
    return { t, log, got, seen, ok: true };
  }
  // หาเวลาที่น้อยที่สุดที่ทำได้จริง เริ่มจากเส้นที่วางไว้แล้วก็ได้ (ใช้กับคำใบ้)
  function solve(B, L, hops = []) {
    if (L.gift) return tour(B, L, hops);
    const G0 = goods(L), got = new Set(); let at = L.from, t0 = 0;
    for (const h of hops) { if (h.take != null) { const r = collect(L, at, got).find(q => q.i === h.take); if (!r) return null; got.add(r.i); t0 += wait(r); continue; } const e = edge(B, at, h.to, h.kind); if (!e || wrong(B, L, e, got) >= 0) return null; t0 += e.t; at = e.to; }
    const mask = s => G0.reduce((m, r, i) => m | (s.has(r.i) ? 1 << i : 0), 0), full = G0.reduce((m, r, i) => m | (r.opt ? 0 : 1 << i), 0), key = (id, m) => id + '|' + m, k0 = key(at, mask(got)), D = { [k0]: t0 }, prev = {}, Q = [[t0, at, mask(got)]], lim = L.rules.find(x => x.is === 'limit');
    while (Q.length) {
      let j = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[j][0]) j = i; const [t, id, m] = Q.splice(j, 1)[0], k = key(id, m); if (t > D[k]) continue;
      if (id === L.to && (m & full) === full) { const out = []; for (let c = k; c !== k0; c = prev[c][0]) out.unshift(prev[c][1].take != null ? { to: prev[c][1].to, take: prev[c][1].take } : { to: prev[c][1].to, kind: prev[c][1].kind }); return lim && t > lim.sec + .5 ? null : { t, hops: out }; }
      const have = new Set(G0.filter((_, i) => m >> i & 1).map(x => x.i));
      for (const e of B.adj[id]) { if (wrong(B, L, e, have) >= 0) continue; const t2 = t + e.t, m2 = m, k2 = key(e.to, m2); if (D[k2] == null || t2 < D[k2] - 1e-6) { D[k2] = t2; prev[k2] = [k, e]; Q.push([t2, e.to, m2]); } }
      for (const x of collect(L, id, have)) { const m2 = m | 1 << G0.findIndex(r => r.i === x.i), k2 = key(id, m2), t2 = t + wait(x); if (D[k2] == null || t2 < D[k2] - 1e-6) { D[k2] = t2; prev[k2] = [k, { to: id, take: x.i }]; Q.push([t2, id, m2]); } } // หยิบของหรือคุยเป็นการเลือกของผู้เล่น
    }
    return null;
  }

  // แวะครบทุกชั้นแล้วกลับ: ใช้เส้นที่พิสูจน์แล้วว่าสั้นที่สุด (L.route จาก draft/tools/tour22.py) ถ้าเดินออกนอกเส้นหรือแผนที่เปลี่ยน ค่อยจัดลำดับใหม่ด้วยการแทรกแล้วสลับ
  function tour(B, L, hops) {
    const key = h => h.to + h.kind, plan = (L.route || []).map(([to, kind]) => ({ to, kind: { w: 'walk', l: 'lift', s: 'stairs' }[kind] })), cost = list => { let at = L.from, t = 0; for (const h of list) { const e = edge(B, at, h.to, h.kind); if (!e) return null; t += e.t; at = e.to; } return t; };
    if (plan.length && hops.every((h, i) => plan[i] && key(plan[i]) === key(h)) && run(B, L, plan).ok) return { t: cost(plan), hops: plan.slice(hops.length) };
    const far = B.far ||= Object.fromEntries(B.ids.map(a => { const D = { [a]: 0 }, prev = {}, Q = [a]; while (Q.length) { let j = 0; for (let i = 1; i < Q.length; i++) if (D[Q[i]] < D[Q[j]]) j = i; const u = Q.splice(j, 1)[0]; for (const e of B.adj[u]) { const d = D[u] + e.t; if (D[e.to] == null || d < D[e.to] - 1e-9) { if (!Q.includes(e.to)) Q.push(e.to); D[e.to] = d; prev[e.to] = [u, e]; } } } return [a, { D, prev }]; }));
    const at = hops.at(-1)?.to || L.from, seen = run(B, L, hops).seen; if (!seen) return null; const left = Object.keys(B.gifts).filter(k => !seen.has(k)), d = (a, b) => far[a].D[b] ?? 1e9, list = [at, L.to];
    for (const k of left.sort((a, b) => Math.max(...B.gifts[b].map(i => d(at, i))) - Math.max(...B.gifts[a].map(i => d(at, i))))) { let v = 1e9, p = 1, n = B.gifts[k][0]; for (const id of B.gifts[k]) for (let i = 1; i < list.length; i++) { const c = d(list[i - 1], id) + d(id, list[i]) - d(list[i - 1], list[i]); if (c < v) { v = c; p = i; n = id; } } list.splice(p, 0, n); }
    for (let go = true, n = 0; go && n < 40; n++) { go = false;
      for (let i = 1; i < list.length - 2; i++) for (let j = i + 1; j < list.length - 1; j++) if (d(list[i - 1], list[j]) + d(list[i], list[j + 1]) < d(list[i - 1], list[i]) + d(list[j], list[j + 1]) - .01) { list.splice(i, j - i + 1, ...list.slice(i, j + 1).reverse()); go = true; }
      for (let len = 1; len < 4; len++) for (let i = 1; i + len < list.length; i++) { const part = list.slice(i, i + len), rest = [...list.slice(0, i), ...list.slice(i + len)], off = d(list[i - 1], part[0]) + d(part.at(-1), list[i + len]) - d(list[i - 1], list[i + len]); for (let j = 1; j < rest.length; j++) if (d(rest[j - 1], part[0]) + d(part.at(-1), rest[j]) - d(rest[j - 1], rest[j]) < off - .01) { list.splice(0, list.length, ...rest.slice(0, j), ...part, ...rest.slice(j)); go = true; break; } } }
    const out = []; for (let i = 1; i < list.length; i++) { const way = []; for (let v = list[i]; v !== list[i - 1]; v = far[list[i - 1]].prev[v][0]) way.unshift(far[list[i - 1]].prev[v][1]); out.push(...way.map(e => ({ to: e.to, kind: e.kind }))); }
    return { t: cost([...hops, ...out]), hops: out };
  }

  /* ---------- ดาว: หนึ่งดวงต่อหนึ่งเงื่อนไข ง่าย 3 ปานกลาง 4 ยาก 5 เก็บสะสมข้ามรอบได้ ---------- */
  // [ป้ายสั้น, คำอธิบาย, เงื่อนไข] over = เวลาเดินเทียบกับเส้นที่เร็วที่สุด hints/fails นับเฉพาะรอบนี้ เวลาที่ต้องทำได้ปัดขึ้นเป็นวินาที ให้ตรงกับนาฬิกาบนจอ
  const clock = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, within = (best, k) => { const t = Math.round(best * k); return [`ใน ${clock(t)}`, `เวลาเดินไม่เกิน ${clock(t)}`, x => Math.round(x.t) <= t]; };
  const quests = (L, best) => [['ผ่าน', 'ผ่านด่าน', () => true], ...(L.gift ? [1.3, 1.15, 1.07, 1.02] : [1.15, 1]).map(k => within(best, k)), ...(L.gift || L.level === 'easy' ? [] : [['ไม่ใบ้', 'ไม่ใช้คำใบ้ในรอบนี้', x => !x.hints]]), ...(L.gift || L.level !== 'hard' && L.level !== 'special' ? [] : [['ไม่พลาด', 'ไม่ผิดเงื่อนไขในรอบนี้', x => !x.fails]])], full = L => ({ easy: 3, normal: 4 })[L.level] || 5;
  const earn = (L, t, best, hints = 0, fails = 0) => quests(L, best).reduce((m, [, , f], i) => m | (f({ t, hints, fails }) ? 1 << i : 0), 0), count = m => { let n = 0; for (; m; m >>= 1) n += m & 1; return n; };

  /* ---------- คะแนน เต็ม 1000 ---------- */
  const PAR = { easy: 30, normal: 60, hard: 100, special: 130 }, FIRST = [100, 60, 30];
  function score(L, t, best, tries, think, hints) {
    const over = Math.max(0, t / best - 1), road = over < .004 ? 800 : Math.max(200, Math.round(800 * (1 - over * 1.6))), first = FIRST[tries - 1] || 0, par = L.par || PAR[L.level], quick = Math.round(100 * Math.max(0, Math.min(1, (3 * par - think) / (2 * par)))), cost = 50 * hints;
    const sum = Math.max(100, road + first + quick - cost); return { road, first, quick, cost, sum };
  }

  // ชื่อตึกในเกม: ตัวย่อหรือคำทั่วไป ไม่ใช้ชื่อเฉพาะ (ผู้ใช้กำหนด 2 ม.ค. 2570) แผนที่จริงใช้ชื่อเต็มตามเดิม
  const BLD = { SIRI: 'สิริเวช', WAN: 'วนส.', CHA: 'ชยน.', PHI: 'พท.', RAT: 'รอ.', NAN: 'นันทะ', RAD: 'รังสี', BYB: 'บ้านลุงหมอ', SUK: 'นิติเวช' }, bname = b => BLD[b.id] || b.short_th || b.name_th;
  const plain = t => t && [[/(อาคาร|ตึก)?สิริเวชรักษ์/g, 'สิริเวช'], [/ตึกวันน่านสันติสุข|วันน่านสันติสุข|วันน่าน/g, 'วนส.'], [/(ตึก)?ชยานันท์/g, 'ชยน.'], [/(อาคาร)?พิทักษ์ไทย/g, 'พท.'], [/(ตึก)?ราษฎร์อนุรักษ์/g, 'รอ.'], [/(อาคาร)?นันทรัตนาคาร/g, 'นันทะ'], [/บุญยงค์บริรักษ์/g, 'บ้านลุงหมอ'], [/อาคารสุขาวดี|สุขาวดี/g, 'นิติเวช'], [/ศูนย์การแพทย์รัตนนันทเวช|รัตนนันทเวช|อาคารรังสี(?!รักษา)/g, 'รังสี']].reduce((s, [a, b]) => s.replace(a, b), t);
  const NAMES = {
    'O-GATE': 'ประตูหน้า รพ.', 'O-LN': 'ปากถนนข้างตึก', 'S1-DROP': 'จุดรับส่ง', 'S1-FW': 'หัวทางลาด', 'R1-EX': 'ประตู 5', 'S1-PE': 'หน้าประตูใหญ่', 'S1-XA': 'โถงหน้า', 'S1-JC': 'ห้องบัตร', 'S1-FX': 'หน้าประตู 2', 'S1-XB': 'โถงอายุรกรรม', 'S1-HL': 'โถงรอยา', 'N-LN': 'ถนนข้างรังสี', 'O-AMZ': 'ข้างอเมซอน',
    'N-T': 'หัวบันได', 'N-V': 'ระเบียงสิริเวช', 'N-CAFE': 'กาแฟฮักน่าน', 'N-SHOP': 'ร้านสวัสดิการ', 'N-B': 'สามแยกกลาง', 'N-O': 'หน้าผ่าตัด', 'N-Y': 'แยกตึก 40 ปี', 'N-R': 'แยกประชารักษ์', 'N-RV': 'แยก วนส.', 'N-XJ': 'แยกหอพระ', 'N-SH1': 'ร้านหน้า วนส.', 'N-DJ': 'หน้าทันตกรรม', 'N-UR': 'ใต้โภชนาการ', 'N1-N': 'แยกนันทะ', 'N-R3': 'ประตู 3', 'N-R1': 'ประตูหลังสิริเวช', 'S1-RE': 'สุดระเบียงหลัง', 'S1-EF': 'ข้างตู้ ATM',
    'W-X': 'แยกจอดรถ', 'W-RD': 'หน้าบ้านลุงหมอ', 'W-C': 'แยกฉุกเฉิน', 'W-N': 'หน้าอายุรกรรม', 'E-NE': 'ถนนหลังฉุกเฉิน', 'E-CP': 'หน้าลานจอด', 'E-DROP': 'จุดส่งผู้ป่วย', 'E-BY': 'ข้างบ้านลุงหมอ', 'E1-ER': 'ห้องฉุกเฉิน', 'E1-PMC': 'คลินิก PMC', 'E1-HD': 'โถงฉุกเฉิน', 'C1-DOOR': 'อาคารจอดรถ', 'I1-ICU': 'ICU อายุรกรรม',
    'R1-DESK': 'โถงรังสี', 'R1-JC': 'กลางตึกรังสี', 'R1-XR': 'เอกซเรย์', 'R1-WC': 'ทางไปฉุกเฉิน', 'R4-LAB': 'ห้องเจาะเลือด', 'R4-DONOR': 'บริจาคเลือด', 'R4-MEET': 'ห้องประชุมรังสี', 'S5-MT5': 'ห้องประชุมใหญ่',
    'G-R': 'หัวทางลาด', 'G-M': 'สวนกลาง', 'G-L': 'มุมสวน', 'G-W': 'ข้าง วนส.', 'L-LC': 'ศูนย์การเรียนรู้', 'K-GATE': 'ประตู รพ. 5', 'K-J': 'ป้อมยาม', 'K-RD': 'ถนนหลังนันทะ', 'T1-J': 'โถงนันทะ', 'P1-J': 'โถงประชารักษ์', 'G-T': 'ทางลาดนันทะ', 'S4-ADM': 'ห้องผู้บริหาร', 'D1-PT': 'กายภาพ', 'K-FOR': 'นิติเวช', 'S1-GP': 'โรคทั่วไป', 'J1-REH': 'คลินิกฟื้นฟู', 'P1-DOOR': 'ประชารักษ์', 'Y1-DOOR': 'ตึก 40 ปี', 'S2-EYE': 'คลินิกตา', 'V1-DOOR': 'ประตู วนส.', 'X1-ST': 'บันได ชยน.', 'X2-ST': 'บันได ชยน.', 'Q1-ST': 'บันได พท.', 'Q2-ST': 'บันได พท.', 'X2-CJ': 'ตรวจสุขภาพ', 'Q2-J': 'ทางไปเคมีบำบัด', 'J2-A': 'เคมีบำบัด', 'S2-NE': 'สุดระเบียงหลัง',
  };
  for (let f = 1; f < 8; f++) Object.assign(NAMES, { [`S${f}-LIFT`]: 'ลิฟต์สิริเวช', [`R${f}-LIFT`]: 'ลิฟต์รังสี', [`O${f}-LIFT`]: 'ลิฟต์ผ่าตัด', [`E${f}-LF`]: 'ลิฟต์ฉุกเฉิน', [`I${f}-LIFT`]: 'ลิฟต์อายุรกรรม', [`Y${f}-LIFT`]: 'ลิฟต์ 40 ปี', [`P${f}-LIFT`]: 'ลิฟต์ประชารักษ์', [`T${f}-LIFT`]: 'ลิฟต์นันทะ', [`V${f}-LIFT`]: 'ลิฟต์ วนส.', [`O${f}-ST`]: 'บันไดผ่าตัด', [`P${f}-ES`]: 'บันไดประชารักษ์', [`Y${f}-ES`]: 'บันได 40 ปี', [`Y${f}-ST`]: 'บันได 40 ปี', [`P${f}-ST`]: 'บันไดประชารักษ์', [`V${f}-ST`]: 'บันได วนส.', [`S${f}-ES`]: 'บันไดอายุรกรรม', [`S${f}-ST`]: 'บันไดสิริเวช', [`R${f}-ST`]: 'บันไดรังสี', [`T${f}-ST`]: 'บันไดนันทะ', [`E${f}-ST`]: 'บันไดฉุกเฉิน', [`I${f}-ST`]: 'บันไดตึกอายุร', [`O${f}-IS`]: 'บันไดหน้าลิฟต์', [`V${f}-BS`]: 'บันไดหลังลิฟต์' });

  // จุดที่อยู่ชิดกันมาก ขยับภาพให้แตะง่าย (เวลาเดินไม่เปลี่ยน)
  const MOVE = { 'O3-OR': [-6, -5], 'R4-DONOR': [0, -11], 'I5-M': [-8, 5], 'U3-PH': [6, 0], 'U3-PAY': [-7, 0], 'D2-DENT': [-8, 0], 'P1-DOOR': [0, 4], 'E2-NICU': [4, 5] };

  const LEVELS = [
    { id: 1, level: 'easy', from: 'O-GATE', to: 'S1-PHARM', at: ['O-GATE', 'O-LN', 'S1-DROP', 'S1-FW', 'S1-LIFT', 'S1-PHARM', 'S1-PE', 'S1-XA', 'S1-JC', 'S1-FX', 'S1-XB', 'N-LN'], rules: [{ is: 'shut', at: ['S1-W'] }] },
    { id: 2, level: 'easy', from: 'O-GATE', to: 'N-CAFE', at: ['O-GATE', 'O-LN', 'S1-DROP', 'S1-FW', 'R1-EX', 'N-LN', 'N-V', 'N-CAFE', 'S1-HL', 'N-R1', 'S1-PE', 'S1-XA', 'S1-JC'], rules: [{ is: 'nostairs' }] },
    { id: 3, level: 'easy', from: 'C1-DOOR', to: 'E1-ER', at: ['C1-DOOR', 'E-NE', 'E-CP', 'E-DROP', 'E1-ER', 'E-BY', 'W-X', 'W-RD', 'W-C', 'E1-PMC', 'E1-HD'], rules: [{ is: 'dry' }] },
    { id: 4, level: 'easy', from: 'N-O', to: 'L-LC', at: ['N-O', 'N-XJ', 'N-Y', 'N-R', 'N-SH1', 'N-DJ', 'N-UR', 'N1-N', 'Y1-J', 'P1-J', 'G-R', 'G-M', 'G-L', 'G-W', 'T1-LIFT', 'G-T', 'K-RD', 'L-LC', 'K-J'], rules: [{ is: 'avoid', b: ['Y40'] }, { is: 'pick', at: 'N-SH1' }] },
    { id: 5, level: 'easy', from: 'R1-DESK', to: 'I1-ICU', at: ['R1-DESK', 'R1-JC', 'N-LN', 'R1-EX', 'N-V', 'N-CAFE', 'N-B', 'W-X', 'W-RD', 'W-C', 'R1-WC', 'W-N', 'I1-ICU'], rules: [{ is: 'pick', at: 'N-CAFE' }, { is: 'nostairs' }] },
    { id: 6, level: 'normal', from: 'O-GATE', to: 'S5-MT5', at: ['O-GATE', 'S1-DROP', 'S1-FW', 'S1-PE', 'S1-XA', 'S1-JC', 'S[12345]-LIFT', 'S[12345]-ES', 'S1-FX', 'O-LN', 'N-LN', 'R1-DESK', 'R[134]-LIFT', 'R4-LAB', 'S5-MT5', 'S3-SUR'], rules: [{ is: 'nolift' }, { is: 'pick', at: 'S1-JC' }] },
    { id: 7, level: 'normal', from: 'C1-DOOR', to: 'O3-OR', at: ['C1-DOOR', 'W-X', 'W-C', 'W-RD', 'E[1234]-LF', 'E4-MSO', 'W2-C', 'W3-C', 'W4-C', 'W2-X', 'N-CAFE', 'O[123]-ST', 'O3-OR', 'N3-SC', 'N2-SC', 'S[12345]-LIFT', 'R1-WC', 'R[134]-LIFT', 'N-V', 'R3-SCOPE', 'R4-JH'], rules: [{ is: 'pick', at: 'E4-MSO' }, { is: 'shut', at: ['W2-X'] }, { is: 'limit', sec: 630 }] },
    { id: 8, level: 'normal', from: 'O-AMZ', to: 'T2-PRI', at: ['O-AMZ', 'S1-EF', 'S1-RE', 'N-XJ', 'N-SH1', 'P1-DOOR', 'N-O', 'N-Y', 'N-DJ', 'N1-W', 'N1-N', 'T[12]-LIFT', 'T2-PRI', 'P[12]-LIFT', 'N2-W', 'G-R', 'G-M', 'G-L', 'G-T', 'N-V'], rules: [{ is: 'avoid', at: ['N-DJ', 'N-G'] }, { is: 'nostairs' }, { is: 'nolift', k: ['P'] }] },
    { id: 9, level: 'normal', from: 'T3-PRI', to: 'K-GATE', at: ['T3-PRI', 'T[123]-LIFT', 'N3-U', 'U3-PH', 'U3-PAY', 'U[13]-ST', 'N3-W', 'P[123]-LIFT', 'N2-W', 'T2-PRI', 'N1-N', 'N-UR', 'G-T', 'K-RD', 'K-J', 'K-GATE', 'G-R', 'G-M', 'G-L', 'G-W'], rules: [{ is: 'pick', at: 'U3-PH' }, { is: 'pick', at: 'U3-PAY', after: 0 }, { is: 'nostairs' }] },
    { id: 10, level: 'normal', from: 'S1-INFO', to: 'D2-DENT', at: ['S1-INFO', 'S1-XA', 'S[123]-LIFT', 'S1-FW', 'N-V', 'N-CAFE', 'O[123]-ST', 'N2-Y', 'N3-Y', 'N-Y', 'Y[123]-LIFT', 'Y[123]-ES', 'P[123]-LIFT', 'P[123]-ES', 'N-DJ', 'D2-DENT', 'N2-W', 'N3-W', 'N1-W', 'N2-SC', 'N3-SC'], rules: [{ is: 'tell', at: 'Y2-LIFT' }, { is: 'tell', at: 'P3-LIFT' }, { is: 'avoid', at: ['N2-W'] }] },
    { id: 11, level: 'hard', from: 'P1-LIFT', to: 'I5-M', at: ['P[1234]-LIFT', 'P[1234]-ES', 'N-Y', 'N-DJ', 'Y[1234]-LIFT', 'N2-Y', 'N3-Y', 'N4-Y', 'O[1234]-ST', 'N-CAFE', 'W-X', 'W-N', 'W2-X', 'I[12345]-LIFT', 'I5-M', 'W2-C', 'W3-C', 'W4-C', 'W3-N', 'W4-N', 'S[2345]-LIFT', 'R[34]-LIFT', 'E[234]-LF', 'R3-SCOPE', 'R4-JH', 'N2-SC', 'N3-SC'], rules: [{ is: 'flood' }, { is: 'nolift', k: ['I'] }, { is: 'pick', at: 'Y3-LIFT' }, { is: 'avoid', at: ['W2-X'] }] },
    { id: 12, level: 'hard', from: 'E1-ER', to: 'O3-OR', at: ['E1-ER', 'E1-HD', 'E1-PMC', 'E-DROP', 'E-CP', 'E-BY', 'W-RD', 'E[1234]-LF', 'W-C', 'W2-C', 'W3-C', 'W4-C', 'W-X', 'W2-X', 'R1-WC', 'R[134]-LIFT', 'R4-DONOR', 'R3-SCOPE', 'R4-JH', 'N-LN', 'S[12345]-LIFT', 'N3-SC', 'N2-SC', 'N-V', 'N-CAFE', 'O[123]-ST', 'O3-OR'], rules: [{ is: 'pick', at: 'R4-DONOR' }, { is: 'shut', at: ['R1-WC'] }, { is: 'avoid', at: ['N3-SC'] }, { is: 'nolift', k: ['S'] }, { is: 'limit', sec: 600 }] },
    { id: 13, level: 'hard', from: 'S2-PED', to: 'Y5-LIFT', at: ['S2-PED', 'S[123]-LIFT', 'S1-XA', 'S1-JC', 'N-LN', 'R1-JC', 'R1-XR', 'N-V', 'N-SHOP', 'O[123]-ST', 'N2-SC', 'N3-SC', 'N2-Y', 'N3-Y', 'N-Y', 'Y[12345]-LIFT', 'Y[12345]-ES', 'P[123]-LIFT', 'P[123]-ES'], rules: [{ is: 'pick', at: 'R1-XR' }, { is: 'pick', at: 'N-SHOP', after: 0 }, { is: 'tell', at: 'P3-LIFT' }, { is: 'nolift', k: ['Y'] }] },
    { id: 14, level: 'hard', from: 'C1-DOOR', to: 'S5-MED', at: ['C1-DOOR', 'W-X', 'W-RD', 'W-C', 'W2-C', 'W3-C', 'W4-C', 'W2-X', 'E[1234]-LF', 'R1-WC', 'R[134]-LIFT', 'R3-SCOPE', 'R4-JH', 'N-LN', 'S1-FW', 'S[12345]-LIFT', 'S5-MED', 'N-CAFE', 'N-V', 'S1-XA', 'S1-INFO', 'N2-SC', 'O2-ST'], rules: [{ is: 'nostairs' }, { is: 'pick', at: 'S1-INFO' }, { is: 'nolift', k: ['S'] }, { is: 'dry' }] },
    { id: 15, level: 'hard', from: 'T1-J', to: 'S5-MT5', at: ['T1-J', 'T[1234]-LIFT', 'T3-PRI', 'N3-W', 'N1-N', 'N1-W', 'N-DJ', 'G-T', 'G-L', 'G-M', 'G-R', 'P[1234]-LIFT', 'Y[1234]-LIFT', 'N3-Y', 'N2-Y', 'N-Y', 'N-SH1', 'N-XJ', 'N-O', 'N-CAFE', 'N-V', 'S[12345]-LIFT', 'S5-MT5', 'S1-RE', 'R[134]-LIFT', 'R4-MEET', 'R4-LAB', 'N3-SC', 'N2-SC'], rules: [{ is: 'pick', at: 'N-SH1' }, { is: 'pick', at: 'R4-MEET' }, { is: 'tell', at: 'Y3-LIFT' }, { is: 'nostairs' }, { is: 'shut', at: ['N3-SC'] }] },
    { id: 16, level: 'special', from: 'V3-URO', to: 'E2-NICU', max: 95, at: ['V3-URO', 'V[23]-LIFT', 'V[23]-ST', 'N[23]-C', 'N[23]-AS', 'N[23]-R', 'Y[23]-LIFT', 'Y[23]-ST', 'P[23]-LIFT', 'P[23]-ES', 'N[23]-Y', 'D2-DENT', 'O[123]-ST', 'O3-OR', 'N2-LB', 'N[23]-SC', 'S[1234]-LIFT', 'S3-SUR', 'S2-PED', 'R3-SCOPE', 'W[23]-C', 'W[23]-N', 'W2-X', 'W-X', 'W-N', 'N-CAFE', 'I[123]-LIFT', 'E[23]-LF', 'E2-NICU'], names: { 'V3-URO': 'หอทางเดินปัสสาวะ', 'E2-NICU': 'จุดลงเรือ', 'N2-C': 'ที่นั่งพัก', 'N3-C': 'ที่นั่งพัก', 'N2-LB': 'หัวทางเชื่อมยาว', 'W2-X': 'ท้ายทางเชื่อมยาว' },
      rules: [{ is: 'flood', all: true }, { is: 'nolift' }, { is: 'pick', at: 'P3-LIFT', gate: 'stairs', opt: true }, { is: 'pick', at: 'S3-SUR', gate: 'dark', dark: ['N2-LB', 'W2-X'], opt: true }, { is: 'pick', at: 'D2-DENT' }] },
    // ด่านง่ายชุดใหม่ และด่าน Extra 2
    { id: 17, level: 'easy', from: 'S1-DROP', to: 'S5-MT5', at: ['S1-DROP', 'S1-PE', 'S1-XA', 'S1-FW', 'S1-FX', 'S[12345]-LIFT', 'S[12345]-ES', 'S5-MT5', 'R1-EX'], rules: [{ is: 'nolift' }, { is: 'shut', hide: true, at: ['S1-ES', 'S2-ES', 'S3-ES', 'S4-ES', 'S5-ES'] }], names: { 'S5-MT5': 'ห้องพุทธมนต์' } },
    { id: 18, level: 'easy', from: 'N-SHOP', to: 'D1-PT', at: ['N-SHOP', 'N-CAFE', 'N-B', 'N-O', 'N-Y', 'N-R', 'N-XJ', 'N-RV', 'N-DJ', 'N-SH1', 'Y1-DOOR', 'P1-J', 'G-R', 'G-M', 'D1-PT', 'N-V'], rules: [{ is: 'avoid', at: ['N-Y'] }] },
    { id: 19, level: 'easy', from: 'S1-GP', to: 'E1-PMC', at: ['S1-GP', 'S1-XA', 'S1-JC', 'S1-LIFT', 'R1-EX', 'N-LN', 'N-R1', 'N-V', 'N-CAFE', 'N-B', 'W-X', 'W-RD', 'W-C', 'R1-JC', 'R1-WC', 'E1-PMC'], rules: [{ is: 'dry' }] },
    { id: 20, level: 'easy', from: 'J1-REH', to: 'P1-DOOR', at: ['J1-REH', 'N-O', 'N-Y', 'N-R', 'N-XJ', 'N-SH1', 'N-DJ', 'G-R', 'G-M', 'G-L', 'P1-J', 'P1-DOOR', 'Y1-DOOR', 'N-RV', 'V1-DOOR'], rules: [{ is: 'tell', at: 'N-DJ' }, { is: 'avoid', at: ['N-R'] }] },
    { id: 21, level: 'easy', from: 'N-CAFE', to: 'S2-EYE', at: ['N-CAFE', 'N-V', 'S1-FW', 'S1-PE', 'S1-XA', 'S1-JC', 'S1-PHARM', 'S[12]-LIFT', 'S2-EYE', 'N-LN', 'R1-EX', 'N-R1', 'O[12]-ST', 'N2-SC'], rules: [{ is: 'pick', at: 'S1-PHARM' }, { is: 'nostairs' }] },
    { id: 22, level: 'special', gift: true, par: 900, max: 120, from: 'S1-PE', to: 'S1-PE', at: ['S1-PE','S[12345]-LIFT','R[134]-LIFT','E[1234]-LF','C1-DOOR','B1-DOOR','I[1234567]-LIFT','O[124]-LIFT','O[1234]-ST','Y[12345]-LIFT','P[12345]-LIFT','T[1234]-LIFT','L-LC','V[12345]-LIFT','U[123]-ST','D[12]-ST','H2-DOOR','H1-DOOR','J1-DOOR','X[12]-ST','Q[12]-ST','X2-CJ','Q2-J','J2-A','S2-NE','S1-FW','S1-XA','N-V','N-CAFE','N-B','W-X','W-RD','W-C','W-N','N-O','N-Y','N-R','N-XJ','N-HC','N-HJ','S1-RE','S1-EF','N-RV2','N-DJ','N-UR','N1-N','G-R','G-M','G-L','G-T','G-W','G-E','K-LC','K-RD','N2-SC','N2-Y','N2-R','N2-A','N2-C','N2-W','N2-N','N2-LB','W2-X','W2-N','W2-C','N3-SC','N3-Y','N3-R','N3-C','N3-W','N3-N','W3-C','W3-N','N4-Y','N4-R','N4-O','N4-C','N4-W','N4-N','W4-C','W4-N','U2-RT','E1-PMC','E1-J'], names: { 'S1-PE': 'หน้าตึกสิริเวช' }, rules: [{ is: 'gift' }],
      // เส้นที่เร็วที่สุด พิสูจน์แล้วด้วย draft/tools/tour22.py (47:25 นาที) ใช้เทียบคะแนนและให้คำใบ้ ไม่แสดงให้ผู้เล่นเห็น
      route: [['S1-XA','w'],['S1-LIFT','w'],['S1-ST','w'],['S2-ST','s'],['S3-ST','s'],['S4-ST','s'],['S5-ST','s'],['S5-LIFT','w'],['R4-ST','w'],['R3-ST','s'],['R1-ST','s'],['R1-JC','w'],['W-C','w'],['E1-J','w'],['E1-LF','w'],['E1-ST','w'],['E2-ST','s'],['E3-ST','s'],['E4-ST','s'],['W4-C','w'],['W4-N','w'],['I4-ST','w'],['I5-ST','s'],['I6-ST','s'],['I7-ST','s'],['I7-LIFT','w'],['I3-LIFT','l'],['I3-ST','w'],['I2-ST','s'],['I1-ST','s'],['W-N','w'],['W-X','w'],['C1-DOOR','w'],['E-NE','w'],['E-BY','w'],['B1-DOOR','w'],['E-BY','w'],['W-RD','w'],['W-X','w'],['N-B','w'],['O1-ST','w'],['O2-ST','s'],['O3-ST','s'],['O4-ST','s'],['N4-O','w'],['N4-Y','w'],['Y4-ES','w'],['Y5-ES','s'],['Y4-ES','s'],['Y3-ES','s'],['Y2-ES','s'],['Y1-ES','s'],['Y1-LIFT','w'],['N-R','w'],['P1-LIFT','w'],['P5-LIFT','l'],['P5-ES','w'],['P4-ES','s'],['P3-ES','s'],['P2-ES','s'],['N2-W','w'],['D2-ST','w'],['D1-ST','s'],['N-DJ','w'],['N-UR','w'],['U1-ST','w'],['U2-ST','s'],['U3-ST','s'],['N3-N','w'],['T3-LIFT','w'],['T3-ST','w'],['T4-ST','s'],['T2-ST','s'],['T1-ST','s'],['G-T','w'],['T1-DOOR','w'],['K-RD','w'],['K-LC','w'],['L-LC','w'],['K-LC','w'],['K-J','w'],['G-E','w'],['G-W','w'],['V1-LIFT','w'],['V5-LIFT','l'],['V4-LIFT','l'],['V4-BS','w'],['V3-BS','s'],['V2-BS','s'],['N2-C','w'],['J2-A','w'],['Q2-J','w'],['X2-CJ','w'],['Q2-J','w'],['Q2-ST','w'],['Q1-ST','s'],['H1-DOOR','w'],['N-XJ','w'],['N-HJ','w'],['J1-DOOR','w'],['N-HJ','w'],['N-XJ','w'],['N-HC','w'],['H2-DOOR','w'],['N-HC','w'],['S1-RE','w'],['S1-XB','w'],['S1-XA','w'],['S1-PE','w']] },
  ];

  // เนื้อเรื่อง: who = คนฝากงาน, say = บทเปิด, carry = ของติดตัวตั้งแต่เริ่ม, buddy = คนที่ไปด้วย, goal/win = คนรอปลายทาง
  // กติกาแต่ละข้อเรียงตามลำดับ rules: text = บนการ์ด, no = ตอนทำผิด, get = ตอนทำสำเร็จ, item = ของที่หยิบ, npc = คนที่ยืนรอ
  const STORY = {
    1: { title: 'วันแรกก็งานเข้า', sky: 'sun', who: 'medic', name: 'พี่กู้ชีพ', say: ['อ้าว น้องใหม่! มาพอดีเลย ขนมปังสังขยาของพี่เภสัชมาส่งผิดที่', 'วิ่งเอาไปให้พี่เขาหน่อย ท้องร้องดังมาถึงนี่แล้ว'], carry: 'bread', goal: ['pharm', 'พี่เภสัช'], win: 'รอดแล้ว! พี่เภสัชเกือบเคี้ยวพลาสเตอร์แทนข้าว',
      rules: [{ text: 'ประตู 5 ปิด ลุงช่างทาสียังไม่แห้ง', no: 'แปะ! ได้รอยมือห้านิ้วบนประตู ลุงช่างเซ็นชื่อกำกับให้ด้วย', npc: 'farmer' }] },
    2: { title: 'คุณยายสายซิ่ง', sky: 'sun', who: 'granny', name: 'คุณยาย', say: ['หลานเอ๊ย พายายไปกาแฟฮักน่านที ยายนัดเพื่อนไว้', 'รถเข็นคันนี้แรงนะ ยายเติมลมมาเมื่อเช้า'], buddy: 'granny', goal: ['auntie', 'เพื่อนคุณยาย'], win: 'ถึงก่อนเวลานัดห้านาที! วันนี้ยายเลี้ยงเอง',
      rules: [{ text: 'พารถเข็นไปด้วย ห้ามผ่านบันได', no: 'กึก กึก กึก! คุณยายบอก "สนุกดี แต่ฟันปลอมกระเด็นไปแล้วหนึ่ง"' }] },
    3: { title: 'คุณหมอลืมร่ม', sky: 'rain', who: 'doctor', name: 'คุณหมอ', say: ['คนไข้รออยู่ที่ห้องฉุกเฉิน แต่ร่มของหมอนอนอยู่ที่บ้าน!', 'พาหมอไปแบบไม่เปียกที แว่นเป็นฝ้าแล้วหมอมองไม่เห็นใครเลย'], buddy: 'doctor', goal: ['nurse', 'พี่พยาบาลฉุกเฉิน'], win: 'แห้งสนิท มองชัดแจ๋ว! หมอไปดูคนไข้ก่อนนะ ขอบใจมาก',
      rules: [{ text: 'ฝนตก ห้ามเดินทางสีฟ้ากลางแจ้ง', no: 'ซ่าาา! แว่นเป็นฝ้า คุณหมอจับมือทักทายเสาไฟไปแล้ว' }] },
    4: { title: 'แมวส้มเฝ้าทาง', sky: 'sun', who: 'nurse', name: 'พี่พยาบาล', say: ['ฝากคืนหนังสือที่ศูนย์การเรียนรู้ที พี่ยืมมานานแล้ว', 'นานแค่ไหนเหรอ... สิบสองปีเอง'], carry: 'book', goal: ['rabbit', 'พี่บรรณารักษ์'], win: 'คืนครบ! ค่าปรับสี่พันกว่าบาท ล้อเล่นนะ',
      rules: [{ text: 'แมวส้มนอนขวางตึก 40 ปี ห้ามผ่าน', no: 'เมี้ยววว! แมวส้มมองบน แล้วนอนทับเท้าเราไว้ไม่ยอมลุก', npc: 'cat' }, { text: 'แวะซื้อปลาทูที่ร้านหน้า วนส.', get: 'ได้ปลาทูแล้ว หอมจนแมวทั้งซอยหันมามอง', item: 'fish', npc: 'auntie' }] },
    5: { title: 'กาแฟห้าแก้ว', sky: 'sun', who: 'nurse', name: 'พี่พยาบาล', say: ['เมื่อคืนเวรดึกหนักมาก พี่ๆ ICU ตาจะปิดกันหมดแล้ว', 'ขอกาแฟห้าแก้ว หวานน้อย น้ำแข็งน้อย แต่ง่วงมาก'], goal: ['nurse', 'พี่ ICU'], win: 'ซู้ดดด... ตาสว่างจนมองทะลุกำแพงได้ ขอบคุณนะ!',
      rules: [{ text: 'แวะรับกาแฟที่กาแฟฮักน่าน', get: 'ถือห้าแก้วด้วยสองมือ อย่าถามว่าทำได้ยังไง', item: 'coffee', npc: 'auntie' }, { text: 'มือเต็มสองข้าง ห้ามผ่านบันได', no: 'โครม! บันไดตื่นเต็มตา แต่พี่พยาบาลยังง่วงอยู่' }] },
    6: { title: 'ชมรมลดพุง', sky: 'sun', who: 'bear', name: 'ประธานชมรม', say: ['ชมรมลดพุงนัดประชุมชั้น 5 เดี๋ยวนี้!', 'กติกาข้อเดียว ใครขึ้นลิฟต์ต้องเลี้ยงชาบูทั้งชมรม'], goal: ['bear', 'ประธานชมรม'], win: 'มาครบแล้ว! วาระแรกของวันนี้ ใครแอบเอาหมูกระทะมา?',
      rules: [{ text: 'ห้ามใช้ลิฟต์ทุกตัว', no: 'ติ๊ง! ประตูลิฟต์เปิดมาเจอประธานชมรมพอดี เตรียมกระเป๋าตังค์ไว้เลย' }, { text: 'แวะรับบัตรสมาชิกที่ห้องบัตร', get: 'ได้บัตรหมายเลข 00001 รุ่นบุกเบิกพุง', item: 'card', npc: 'auntie' }] },
    7: { title: 'หมวกนำโชคของหมอ', sky: 'sun', who: 'doctor', name: 'หมอผ่าตัด', say: ['มีเคสด่วน! หมอต้องไปห้องผ่าตัดเดี๋ยวนี้', 'แต่หมวกลายแมวนำโชคอยู่ที่ห้ององค์กรแพทย์ ขาดไม่ได้จริงๆ'], buddy: 'doctor', goal: ['nurse', 'ทีมผ่าตัด'], win: 'ทันเวลา! หมวกพร้อม ใจพร้อม ไปช่วยคนไข้กันเลย',
      rules: [{ text: 'หยิบหมวกที่องค์กรแพทย์ ตึกฉุกเฉิน ชั้น 4', get: 'หมวกมาแล้ว! แมวบนหมวกยิ้มให้ด้วย', item: 'cap' }, { text: 'ทางเชื่อมชั้น 2 หน้าอายุรกรรม ปิดขัดพื้น', no: 'วี้ดดด! ไถลไปหยุดหน้าลิฟต์แบบสวยงามมาก', npc: 'farmer' }, { text: 'ต้องถึงใน 10 นาทีครึ่ง', no: 'ช้าไปนิด ทีมผ่าตัดร้องเพลงรอจนจบอัลบั้มแล้ว' }] },
    8: { title: 'เค้กคุณตา 99 ปี', sky: 'sun', who: 'kid', name: 'หลานคุณตา', say: ['วันนี้คุณตาอายุ 99 ปี เค้กก้อนนี้หนูแต่งหน้าเอง', 'ยกดีๆ นะคะ คุณตาปักเทียนเองครบ 99 เล่มเลย'], carry: 'cake', goal: ['grandpa', 'คุณตา'], win: 'ฟู่ววว! เป่าทีเดียวดับ 99 เล่ม ปอดคุณตาแข็งแรงมาก',
      rules: [{ text: 'ห้ามผ่านหน้าทันตกรรม หมอฟันเล็งเค้กอยู่', no: 'หมอฟันโผล่มาทันที "ขอตรวจเค้กหนึ่งคำ เพื่อสุขภาพฟัน"', npc: 'pharm' }, { text: 'เค้กสามชั้น ห้ามผ่านบันได', no: 'เค้กสามชั้น ตอนนี้เหลือชั้นเดียว แต่กว้างขึ้นมาก' }, { text: 'ลิฟต์ประชารักษ์เสีย', no: 'ลิฟต์ตอบกลับมาว่า "วันนี้ขอลาพักร้อนค่ะ"' }] },
    9: { title: 'ได้กลับบ้านแล้วจ้า', sky: 'sun', who: 'grandpa', name: 'คุณลุง', say: ['หมอให้กลับบ้านแล้ว! เจ้าด่างรอหน้าประตูมาสามวัน', 'รับยา จ่ายเงิน แล้วพุ่งไปประตู รพ. 5 เลยหลาน'], buddy: 'grandpa', goal: ['dog', 'เจ้าด่าง'], win: 'โฮ่ง! เจ้าด่างกระโดดกอดจนคุณลุงต้องนั่งรถเข็นต่ออีกรอบ',
      rules: [{ text: 'รับยาที่ห้องยาผู้ป่วยใน ชั้น 3', get: 'ได้ยาครบ เภสัชกรย้ำว่ากินหลังอาหาร ไม่ใช่แทนอาหาร', item: 'pill', npc: 'auntie' }, { text: 'รับยาแล้ว ไปจ่ายเงินที่ช่องข้างๆ', get: 'จ่ายครบ ได้ใบเสร็จยาวเท่าผ้าขาวม้า', item: 'bill', npc: 'nurse' }, { text: 'พารถเข็นไปด้วย ห้ามผ่านบันได', no: 'กึก กึก กึก! คุณลุงถามว่า "นี่ทางลัดหรือเครื่องเล่น?"' }] },
    10: { title: 'ข่าวด่วน ข้าวซอยฟรี', sky: 'sun', time: 'day', who: 'auntie', name: 'พี่ประชาสัมพันธ์', say: ['ข่าววงใน! บ่ายนี้ศูนย์อาหารแจกข้าวซอยฟรี', 'ไปเล่าขวัญให้ทั่ว แล้วปิดท้ายที่หมอฟัน คนนี้ตัดสินเรื่องของกิน'], carry: 'mega', goal: ['pharm', 'หมอฟัน'], win: 'หมอฟันให้ผ่าน! แต่ขอเส้นกรอบสองเท่า',
      rules: [{ text: 'แวะเล่าขวัญที่ตึก 40 ปี ชั้น 2', get: 'เล่าแค่ 20 วินาที แต่ข่าวไปถึงชั้น 5 ก่อนเราแล้ว', npc: 'nurse', chat: ['รู้ยัง ข้าวซอยฟรี!', 'จริงดิ!? กี่โมง'] }, { text: 'แวะเล่าขวัญที่ประชารักษ์ ชั้น 3', get: 'พี่พยาบาลกรี๊ดแบบไม่มีเสียง เพราะเกรงใจคนไข้', npc: 'nurse', chat: ['บ่ายนี้ ข้าวซอยฟรี!', 'กรี๊ด... (เบาๆ)'] }, { text: 'ห้ามผ่านทางเข้าประชารักษ์ ชั้น 2 ตรงนั้นกำลังลดน้ำหนักกันทั้งตึก', no: 'แค่ได้ยินคำว่าข้าวซอย ตาชั่งร้องไห้ก่อนเพื่อน! แผนลดน้ำหนักล่มทั้งตึก', npc: 'auntie' }] },
    11: { title: 'เป็ดยางซ้อมหนีน้ำ', sky: 'flood', who: 'medic', name: 'พี่กู้ชีพ', say: ['วันนี้ซ้อมแผนน้ำท่วม สมมติว่าชั้น 1 น้ำสูงถึงเข่าเป็ด', 'พาเป็ดยางขึ้นที่ปลอดภัย อายุรกรรม ชั้น 5 ไปเลย!'], carry: 'duck', goal: ['panda', 'หัวหน้าทีมซ้อม'], win: 'เป็ดทุกตัวปลอดภัย! ผ่านการซ้อมด้วยคะแนนเต็มสิบก้าบ',
      rules: [{ text: 'ชั้น 1 น้ำท่วม ห้ามเดินทั้งชั้น', no: 'จ๋อม! เป็ดว่ายไปแล้ว เหลือแต่เราที่ว่ายไม่เป็น' }, { text: 'ลิฟต์อายุรกรรมปิดตามแผนซ้อม', no: 'ลิฟต์ปิดอยู่ มีป้ายแปะว่า "ซ้อมจริง ปิดจริง"' }, { text: 'รับเป็ดอีกตัวที่ตึก 40 ปี ชั้น 3', get: 'ก้าบ! เป็ดตัวที่สองขอนั่งบนหัวด้วย', item: 'duck', npc: 'kid' }, { text: 'ทางเชื่อมชั้น 2 หน้าอายุรกรรม ปิดซ้อม', no: 'ทีมซ้อมกำลังแสดงบทคนตกใจ เราเดินทะลุฉากพอดี คัต!', npc: 'farmer' }] },
    12: { title: 'เลือดกรุ๊ปหายาก', sky: 'sun', who: 'doctor', name: 'คุณหมอ', say: ['ห้องผ่าตัดต้องใช้เลือดกรุ๊ปหายาก หมอไปรับเองเลย!', 'กล่องนี้ห้ามเขย่า ห้ามเต้น ห้ามโชว์สเต็ปเด็ดขาด'], buddy: 'doctor', goal: ['nurse', 'ทีมผ่าตัด'], win: 'กล่องยังเย็นเจี๊ยบ ทันเวลาพอดี คนไข้ปลอดภัยแล้ว!',
      rules: [{ text: 'รับกล่องเลือดที่ห้องบริจาคเลือด รังสี ชั้น 4', get: 'ได้กล่องเลือดแล้ว เย็นกว่ามุกของหมออีก', item: 'blood', npc: 'nurse' }, { text: 'โถงรังสี ชั้น 1 ฝั่งฉุกเฉิน ปิดซ่อม', no: 'ช่างกำลังวัดพื้น เราเดินผ่านจนตลับเมตรพันขา', npc: 'farmer' }, { text: 'ทางเชื่อมชั้น 3 สิริเวช ไปผ่าตัด ปิดเช็ดกระจก', no: 'ปั้ก! กระจกใสเกินไป หน้าแนบสนิทเป็นตราประทับ', npc: 'farmer' }, { text: 'ลิฟต์สิริเวช คนเต็มทุกรอบ', no: 'ลิฟต์ร้อง ตี๊ดดด น้ำหนักเกิน ทุกคนหันมามองเรา' }, { text: 'ต้องถึงใน 10 นาที', no: 'ช้าไปนิดเดียว ทีมผ่าตัดส่งคนออกมาตามแล้ว' }] },
    13: { title: 'น้องหมีหลงทาง', sky: 'sun', who: 'kid', name: 'หนูใบบัว', say: ['ฮือ... น้องหมีของหนูหายไป จำได้ว่าพาไปเอกซเรย์ด้วยกัน', 'ถ้าเจอแล้ว เอาไปส่งที่หอเด็ก ตึก 40 ปี ชั้น 5 นะคะ'], goal: ['kid', 'หนูใบบัว'], win: 'น้องหมี!!! กอดแน่นมากจนน้องหมีร้องแอ๊ะ',
      rules: [{ text: 'หาน้องหมีที่ห้องเอกซเรย์ รังสี ชั้น 1', get: 'เจอแล้ว! ผลเอกซเรย์บอกว่าข้างในมีแต่นุ่น แข็งแรงดี', item: 'teddy', npc: 'nurse' }, { text: 'เจอแล้ว พาไปผูกโบที่ร้านสวัสดิการ', get: 'โบใหม่! น้องหมีดูแพงขึ้นสามเท่า', item: 'bow', npc: 'auntie' }, { text: 'แวะเล่าขวัญน้องหมีที่ประชารักษ์ ชั้น 3', get: 'พี่พยาบาลขอเซลฟี่กับน้องหมี 14 รูป', npc: 'nurse', chat: ['น้องหมีหายแล้วจ้า', 'น่ารักกก ขอเซลฟี่!'] }, { text: 'ลิฟต์ตึก 40 ปี เด็กๆ กดเล่นครบทุกชั้น', no: 'ลิฟต์จอดทุกชั้น ชั้นละสองรอบ ถึงอีกทีหนูใบบัวเรียนจบพอดี' }] },
    14: { title: 'ขบวนย้ายคลินิก', sky: 'rain', who: 'farmer', name: 'พี่ขนของ', say: ['วันนี้ย้ายคลินิก! มีแฟ้ม 300 เล่ม กับกระบองเพชรหนึ่งต้น', 'กระบองเพชรชื่อสมศรี ฝากดูแลดีๆ นะ'], buddy: 'cart', goal: ['doctor', 'คุณหมออายุรกรรม'], win: 'ย้ายเสร็จแล้ว! สมศรีได้วิวดีที่สุดของชั้น 5',
      rules: [{ text: 'เข็นของหนัก ห้ามผ่านบันได', no: 'ครืดดด! แฟ้ม 300 เล่มไหลเป็นสไลเดอร์ สมศรีนั่งมาบนสุด' }, { text: 'รับป้ายคลินิกที่ประชาสัมพันธ์ หน้าตึกสิริเวช', get: 'ได้ป้ายแล้ว เขียนว่า "คลินิก" ส่วนที่เหลือให้เดาเอาเอง', item: 'sign', npc: 'auntie' }, { text: 'ลิฟต์สิริเวช ตู้เอกสารจองไว้ทั้งวัน', no: 'ในลิฟต์มีแต่ตู้เอกสารยืนเรียงกัน ไม่มีใครยอมขยับ' }, { text: 'ฝนตก แฟ้มห้ามเปียก ห้ามเดินทางสีฟ้า', no: 'ซ่าาา! ลายมือหมออ่านยากอยู่แล้ว ตอนนี้อ่านไม่ได้เลย' }] },
    15: { title: 'เคานต์ดาวน์ รพ.น่าน', sky: 'night', who: 'nurse', name: 'พี่พยาบาล', say: ['อีกไม่กี่นาทีปีใหม่แล้ว! พาต้นคริสต์มาสไปห้องประชุมใหญ่ที', 'ทุกเวรรอนับถอยหลังพร้อมกันที่สิริเวช ชั้น 5'], carry: 'tree', goal: ['elephant', 'ทุกเวร'], win: '5 4 3 2 1 สวัสดีปีใหม่! ขอบคุณคนทำงานทุกเวรเลยนะ',
      rules: [{ text: 'รับดอกไม้ที่ร้านหน้า วนส.', get: 'ได้ช่อดอกชมพูภูคา สวยจนไม่อยากให้ใคร', item: 'flower', npc: 'auntie' }, { text: 'ยืมไมค์ที่ห้องประชุมรังสี ชั้น 4', get: 'ฮัลโหล เทสต์! เสียงดังไปถึงอาคารจอดรถ', item: 'mic', npc: 'farmer' }, { text: 'แวะชวนพี่เวรดึก ตึก 40 ปี ชั้น 3', get: 'พี่เวรดึกฝากนับถอยหลังเผื่อด้วยหนึ่งเสียง', npc: 'nurse', chat: ['ปีใหม่แล้วนะพี่!', 'อยู่เวรจ้า ฝากนับด้วย'] }, { text: 'แบกต้นคริสต์มาส ห้ามผ่านบันได', no: 'ตุ้บ! ลูกบอลสีทองกลิ้งลงบันไดไปเคานต์ดาวน์ก่อนแล้ว' }, { text: 'ทางเชื่อมชั้น 3 สิริเวช ไปผ่าตัด ปิดติดไฟ', no: 'แปล๊บ! ไฟกะพริบพันตัวเรา สวยกว่าต้นคริสต์มาสอีก', npc: 'farmer' }] },
    16: { title: 'น้ำท่วมใหญ่ รพ.น่าน', sky: 'storm', who: 'medic', name: 'พี่กู้ชีพ (เสียงจากวิทยุ)', say: ['คุณหมอ! น้ำท่วมชั้น 1 มิดแล้ว ไฟก็ดับทั้ง รพ. เหลือแต่วิทยุกับมาม่าสองซอง', 'ช่วยเข็นคุณตาจากวนส. ชั้น 3 ไปลงเรือที่ตึกฉุกเฉิน ชั้น 2 ที!'], buddy: 'grandpa', coat: true, boat: [-9.5, 51], goal: ['medic', 'ทีมเรือกู้ภัย'], win: 'ลงเรือครบทุกคน! คุณตาขอพายเอง บอกว่าสมัยหนุ่มๆ เป็นแชมป์แข่งเรือเมืองน่าน',
      rules: [{ text: 'ชั้น 1 น้ำท่วมมิด ห้ามลงไป', no: 'บุ๋งๆๆ! ปลานิลว่ายสวนมา ยกครีบไหว้คุณหมอหนึ่งที' }, { text: 'ไฟดับ ลิฟต์หยุดทุกตัว', no: 'กดลิฟต์จนนิ้วล็อก ลิฟต์ก็ยังหลับสนิท ไฟดับอยู่นะคุณหมอ' }, { text: 'รถเข็นขึ้นลงบันไดต้องมีทีมเปล รออยู่ที่ประชารักษ์ ชั้น 3', no: 'รถเข็นมองบันได บันไดมองรถเข็น ยังไม่มีทีมเปล แล้วใครจะยก?', get: 'ทีมเปลมาแล้ว! กล้ามแน่นจนเสื้อขอลาพัก', crew: ['medic', 'medic'], npc: 'medic' }, { text: 'ทางเชื่อมยาวชั้น 2 มืดสนิท จะผ่านต้องมีไฟฉายจากศัลยกรรม สิริเวช ชั้น 3', no: 'มืดตึ๊ดตื๋อ! คุณหมอทักทายเสาไปสามต้น นึกว่าพี่เวร', get: 'ได้ไฟฉายแล้ว! สว่างจนเห็นลายมือหมอชัด แต่ก็ยังอ่านไม่ออก', item: 'torch', npc: 'nurse' }, { text: 'รับเสื้อชูชีพที่ทันตกรรม ชั้น 2 ก่อนลงเรือ', get: 'หมอฟันเป่าลมให้ครบทุกตัว แก้มยังป่องอยู่เลย', item: 'vest', npc: 'pharm' }] },
    17: { title: 'อสม. ขนฟู', sky: 'sun', who: 'alpaca', name: 'อสม. อัลปากา', say: ['สายแล้วค่ะ! วันนี้ประชุม อสม. ที่ห้องประชุมพุทธมนต์ สิริเวช ชั้น 5', 'หนูเป็น อสม. ดีเด่นสาขาขนนุ่ม ขาดประชุมไม่ได้เด็ดขาด'], buddy: 'alpaca', goal: ['auntie', 'ประธาน อสม.'], win: 'มาทันเช็กชื่อ! ได้ตำแหน่งหมอนอิงประจำห้องประชุมไปด้วย',
      rules: [{ text: 'อัลปากาขนฟู ห้ามขึ้นลิฟต์', no: 'ประตูลิฟต์ปิดไม่ลง ขนเต็มตู้ คนข้างในจามพร้อมกันเจ็ดคน' }, { text: 'บันไดฝั่งอายุรกรรมปิด', no: 'บันไดฝั่งอายุรกรรมปิดอยู่ ลองหาบันไดตัวอื่นนะ' }] },
    18: { title: 'ดอกไม้ของใครเอ่ย', sky: 'sun', who: 'dog', name: 'น้องหมาส่งดอกไม้', say: ['โฮ่ง! มีคนฝากช่อนี้ไปให้พี่กายภาพ แต่ไม่ยอมบอกชื่อ', 'ใบ้ให้นิดเดียว เขาปวดหลังแค่วันที่พี่คนนั้นเข้าเวร'], carry: 'flower', goal: ['rabbit', 'พี่กายภาพ'], win: 'พี่กายภาพยิ้มหวาน แล้วสั่งให้คนส่งทำท่าแพลงก์เพิ่มสามเซต',
      rules: [{ text: 'ห้ามผ่านแยกตึก 40 ปี แฟนเก่านั่งอยู่', no: 'แฟนเก่าเงยหน้ามาพอดี "ให้เราเหรอ?" เงียบกันทั้งระเบียง', npc: 'auntie' }] },
    19: { title: 'ไอติมละลายแล้ว', sky: 'sun', time: 'day', who: 'nurse', name: 'พี่พยาบาล', say: ['แดดน่านวันนี้ทอดไข่ได้ พี่ๆ คลินิก PMC ร้องหาไอติมกันแล้ว', 'รีบหน่อยนะ รสกะทิเริ่มทำหน้าเศร้าแล้ว'], carry: 'icecream', goal: ['penguin', 'พี่ PMC'], win: 'ยังเป็นก้อนอยู่! พี่ PMC กินหมดก่อนเราพูดคำว่า "ไอ"',
      rules: [{ text: 'แดดจัด ห้ามเดินทางสีฟ้ากลางแจ้ง', no: 'แหมะ! ไอติมกลายเป็นน้ำกะทิ มดเดินมาต่อแถวรับบัตรคิว' }] },
    20: { title: 'ผอ. แมวตรวจงาน', sky: 'sun', who: 'cat', name: 'ผอ. แมวส้ม', say: ['เมี้ยว วันนี้เราจะเดินตรวจตึก ถือแฟ้มตามมา', 'ตรวจเสร็จแล้วส่งเราที่ประชารักษ์ มีกล่องลังใหม่ ต้องรีบไปนั่งทดสอบ'], buddy: 'cat', goal: ['nurse', 'พี่ประชารักษ์'], win: 'ผ่านการตรวจ! ผอ. แมวให้คะแนนกล่องลังเต็มสิบ ส่วนเราได้แปด',
      rules: [{ text: 'แวะให้หมอฟันดูเขี้ยว หน้าทันตกรรม', get: 'เขี้ยวสวยมาก แต่ไม่ยอมอ้าปากให้ดูรอบสอง', npc: 'pharm', act: 'ดูเขี้ยว', chat: ['อ้าปากหน่อยครับ ผอ.', 'เมี้ยว... (ไม่อ้า)'] }, { text: 'ห้ามผ่านแยกประชารักษ์ เจ้าด่างนอนอยู่', no: 'โฮ่ง! ผอ. แมวขึ้นไปนั่งบนหลังตู้ สั่งงานต่อจากตรงนั้น', npc: 'dog' }] },
    21: { title: 'คุณยายหาแว่น', sky: 'sun', who: 'granny', name: 'คุณยาย', say: ['ยายมีนัดคลินิกตา แต่แว่นหายไปไหนไม่รู้', 'น่าจะลืมไว้ที่ห้องยา แวะดูให้ยายหน่อยนะหลาน'], buddy: 'granny', goal: ['doctor', 'หมอตา'], win: 'หมอตาถามว่า "แล้วอันที่อยู่บนหัวล่ะครับ?" ยายมีแว่นสามอันแล้ว',
      rules: [{ text: 'แวะหยิบแว่นที่ห้องยา สิริเวช ชั้น 1', get: 'เจอแว่นแล้ว! ยายบอกว่ากรอบสวยกว่าของยายอีก', item: 'glasses', npc: 'pharm' }, { text: 'พารถเข็นไปด้วย ห้ามผ่านบันได', no: 'กึก กึก กึก! ยายมองไม่เห็นบันได แต่รู้สึกครบทุกขั้น' }] },
    22: { title: 'ผู้ใหญ่ใจดี', sky: 'sun', who: 'elephant', name: 'ผู้ใหญ่ใจดี (ตัวใหญ่จริง)', say: ['สวัสดีปีใหม่! ผมเอาของมาแจกเจ้าหน้าที่ รพ.น่าน ทุกคน ทุกตึก ทุกชั้น', 'เริ่มที่หน้าตึกสิริเวช แจกครบแล้วกลับมาเจอกันที่เดิม เร็วแค่ไหนดี?'], carry: 'gift', buddy: 'elephant', goal: ['nurse', 'หน้าตึกสิริเวช'], win: 'แจกครบทุกชั้น! ยิ้มกันทั้ง รพ. ส่วนขาเราขอลาพักร้อน',
      rules: [{ text: 'แจกให้ครบทุกตึก ทุกชั้น แล้วกลับมาที่เดิม แค่เดินผ่านก็แจกให้เอง', no: 'ยังแจกไม่ครบ', item: 'gift' }] },
  };
  // ด่าน Extra เดินได้ทุกทางที่มีในแผนที่: เติมจุดบนทางเดินที่เหลือ ทั้งถนนรอบตึกฉุกเฉิน โถงในตึก และหลังโรงพยาบาล
  const WIDE = ['O-GATE', 'O-LN', 'N-LN', 'S1-DROP', 'S1-JC', 'S1-GP', 'S1-FX', 'S1-XB', 'S1-GJ', 'R1-MAIN', 'R1-DESK', 'R1-JC', 'E-A', 'E-BY', 'E-NE', 'E-CP', 'E-DROP', 'E1-ER', 'E1-PMC', 'E1-HD', 'K-GATE', 'K-FOR', 'K-J', 'V1-DOOR', 'V1-J', 'V1-LJ', 'T1-DOOR', 'I1-MAIN', 'I1-RL', 'W-PR', 'S2-A2', 'S2-OBG', 'S2-PED', 'B1-CT', 'O-RF'];
  { const X = LEVELS.filter(l => l.level === 'special'), wide = X.find(l => l.gift).at; for (const l of X) l.at = [...new Set([...expand(l.at), ...expand(wide), ...WIDE])]; }
  // จะวางทางช่วงนี้ได้ไหม (เฉพาะด่าน Extra): ติดอุปสรรคข้อไหน คืนเลขข้อ ไม่ติดคืน -1
  const barred = (B, L, e, got) => { const w = wrong(B, L, e, got); return L.level === 'special' || L.rules[w]?.hide ? w : -1; }; // hide = ไม่บอกในเงื่อนไข ไปแตะเองถึงรู้

  for (const L of LEVELS) { const S = STORY[L.id], R = L.rules; Object.assign(L, S, { rules: R.map((r, i) => ({ ...r, ...S.rules[i] })) }); }

  // ลำดับที่เล่น: ง่ายไปยากในแต่ละระดับ (จำนวนช่วง + เงื่อนไขละ 3 + นาทีที่ใช้ draft/tests/game.js ตรวจให้) id เดิมไม่เปลี่ยน คะแนนเก่าจึงยังอยู่
  const ORDER = [1, 2, 17, 3, 18, 19, 20, 4, 21, 5, 6, 8, 9, 10, 7, 11, 12, 14, 13, 15];
  const PATH = ORDER.map(id => LEVELS.find(l => l.id === id)), EXTRA = LEVELS.filter(l => l.level === 'special'); PATH.forEach((l, i) => { l.no = i + 1; l.tag = `ด่าน ${i + 1}`; }); EXTRA.forEach((l, i) => { l.no = i + 1; l.tag = `Extra ${i + 1}`; }); LEVELS.sort((a, b) => (a.level === 'special') - (b.level === 'special') || a.no - b.no);

  // โหมดเดินอิสระ: ทุกอาคารทุกชั้นที่มีทางเดิน จุดที่ชิดกันเกินไป (ไม่ถึง 6 เมตร) รวมเหลือจุดเดียว
  function roam(G) {
    const X = EXTRA.find(l => l.gift), ids = new Set(expand(X.at)); for (const n of G.raw.nodes) { if (!G.nodes[n.id] || !G.adj[n.id].length || ids.has(n.id) || !['poi', 'entry'].includes(n.type) || SKIP.includes(n.id)) continue; if (![...ids].some(i => { const m = G.nodes[i]; return m.floor === n.floor && Math.hypot(m.x - n.x, m.y - n.y) < 6; })) ids.add(n.id); }
    return { id: 99, free: true, level: 'easy', tag: 'Free Style', title: 'เดินเล่นทั่ว รพ.', sky: 'sun', from: 'S1-PE', to: '', at: [...ids], max: X.max, names: X.names, rules: [] };
  }

  return { graph, board, barred, bname, plain, TWIN, LIFT, roam, run, solve, tour, score, quests, full, earn, count, edge, goods, collect, wait, expand, NAMES, LEVELS, PATH, EXTRA, PAR, MPS };
})();
if (typeof module !== 'undefined') module.exports = GameLevels;
