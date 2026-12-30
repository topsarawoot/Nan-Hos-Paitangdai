// คำนวณเส้นทาง: A* บนกราฟหลายชั้น + แปลงเส้นทางเป็นคำสั่งเดินภาษาไทย (ทำงานในเครื่องผู้ใช้ทั้งหมด)
const Route = (() => {
  const mod = a => ((a % 360) + 360) % 360;
  const diff = (a, b) => { const d = mod(a - b); return d > 180 ? d - 360 : d; };

  function index(map) {
    const nodes = {}, adj = {};
    for (const n of map.nodes) { nodes[n.id] = n; adj[n.id] = []; }
    for (const e of map.edges) {
      adj[e.from].push({ e, to: e.to, h: e.heading_deg });
      adj[e.to].push({ e, to: e.from, h: e.heading_deg == null ? null : mod(e.heading_deg + 180) });
    }
    return { nodes, adj, lines: Object.fromEntries((map.lines || []).map(l => [l.id, l])), blds: Object.fromEntries((map.buildings || []).map(b => [b.id, b])) };
  }

  // closed = ชุด id ของเส้นที่ปิดเพิ่มเติม (ใช้ในเดโม) นอกเหนือจาก edge.closed ใน map.json
  // กติกาเลือกเส้นทาง (เจ้าของแผนที่กำหนด 31 ธ.ค. 2569) ลองทีละข้อ ข้อแรกที่มีทางคือคำตอบ
  // 1) ไม่ต้องขึ้นลงเลย  2) อยู่ตึกเดียวกัน: ลิฟต์ของตึก ไม่มีจึงใช้บันได
  // 3) เริ่มจากชั้น 1: ใกล้ลิฟต์ให้ขึ้นก่อนแล้วเดินบนชั้นเป้าหมาย ไม่ใกล้ให้เดินไปลิฟต์ที่ใกล้จุดหมายที่สุด
  // 4) อื่นๆ: ขึ้นลงน้อยครั้งที่สุด ลิฟต์ก่อนบันได และข้ามตึกที่ชั้น 2 ก่อน เพราะไปได้หลายตึกที่สุด
  const RIDE = 150, STAIR = 60, LINK2 = .6, NEAR = 50, EXTRA = 60; // เมตร: ขึ้นลงหนึ่งครั้งเทียบเท่าเดิน, บันไดเสียเปรียบลิฟต์, ทางเชื่อมชั้น 2 คิด 60% ตอนเลือก (ระยะที่แสดงเป็นระยะจริง), ใกล้ลิฟต์, ยอมเดินเพิ่มได้
  function find(g, start, dest, opt = {}) {
    const a = g.nodes[start], b = g.nodes[dest], go = o => search(g, start, dest, { ...opt, ...o }); if (!a || !b) return null;
    return go({ kinds: ['walk'] })
      || a.building === b.building && (go({ kinds: ['walk', 'lift'], only: a.building }) || go({ only: a.building }))
      || a.floor === 1 && !a.gone && liftFirst(g, start, dest, opt) || go({});
  }
  // เลือกลิฟต์หนึ่งตัวสำหรับคนที่เริ่มจากชั้น 1
  function liftFirst(g, start, dest, opt) {
    const near = field(g, start, opt), far = field(g, dest, opt), pick = [];
    for (const id in near) for (const { e, to } of g.adj[id]) if (e.kind === 'lift' && g.nodes[id].floor === 1 && far[to] != null && usable(e, opt)) pick.push({ id, to, e, up: near[id], left: far[to] });
    if (!pick.length) return null;
    const sum = p => p.up + p.left, least = Math.min(...pick.map(sum)), close = pick.filter(p => p.up <= NEAR && sum(p) <= least + EXTRA); // ลิฟต์ใกล้ตัวที่พาอ้อมไกลเกินไปไม่นับ
    const best = (close.length ? close.sort((p, q) => sum(p) - sum(q)) : pick.sort((p, q) => Math.abs(p.left - q.left) > 5 ? p.left - q.left : p.up - q.up))[0], walk = { ...opt, kinds: ['walk'] };
    return [...best.id === start ? [] : search(g, start, best.id, walk), { from: best.id, to: best.to, e: best.e, h: null }, ...best.to === dest ? [] : search(g, best.to, dest, walk)];
  }
  const usable = (e, { wheel, closed }) => !e.closed && !e.staff && !closed?.has(e.id) && !(wheel && !e.wheelchair_ok);
  const walkCost = e => e.cost_m > e.distance_m ? e.cost_m + 3 * RIDE : e.distance_m; // ตั้ง cost_m สูงไว้ = หน้าหอผู้ป่วย ไม่ให้ใครเดินตัดผ่านเพื่อเลี่ยงลิฟต์
  function field(g, from, opt) { // ระยะเดินชั้นเดียวจากจุดหนึ่งไปทุกจุด
    const cost = { [from]: 0 }, open = new Set([from]), done = {};
    while (open.size) { let at = null; for (const id of open) if (at == null || cost[id] < cost[at]) at = id; open.delete(at); done[at] = cost[at]; for (const { e, to } of g.adj[at]) if (e.kind === 'walk' && done[to] == null && usable(e, opt)) { const c = cost[at] + walkCost(e); if (cost[to] == null || c < cost[to]) { cost[to] = c; open.add(to); } } }
    return done;
  }
  function search(g, start, dest, { wheel = false, closed = new Set(), kinds, only }) {
    const goal = g.nodes[dest], est = id => LINK2 * Math.hypot(g.nodes[id].x - goal.x, g.nodes[id].y - goal.y);
    const out = n => { const b = g.blds[n.building]; return b?.walkway || b?.hidden; }, link2 = (p, q) => p.floor === 2 && q.floor === 2 && (p.building !== q.building || out(p));
    const price = (e, p, q) => e.kind !== 'walk' ? RIDE + (e.kind === 'stairs' ? STAIR : 0) + (e.cost_m ?? e.distance_m) : walkCost(e) * (link2(p, q) ? LINK2 : 1);
    const inside = g.nodes[start]?.gone; // เริ่มจากป้ายในเขตที่ปิดแล้ว ให้เดินออกมาได้ แต่ไม่พาใครเข้าไป
    const cost = { [start]: 0 }, prev = {}, open = [start], done = new Set();
    while (open.length) {
      let k = 0;
      for (let i = 1; i < open.length; i++) if (cost[open[i]] + est(open[i]) < cost[open[k]] + est(open[k])) k = i;
      const at = open.splice(k, 1)[0];
      if (at === dest) {
        const path = [];
        for (let id = dest; id !== start; id = prev[id].from) path.unshift(prev[id]);
        return path;
      }
      done.add(at);
      for (const { e, to, h } of g.adj[at]) {
        if (done.has(to) || e.closed && !(inside && e.leave) || e.staff || kinds && !kinds.includes(e.kind) || only && g.nodes[to].building !== only || closed.has(e.id) || (wheel && !e.wheelchair_ok)) continue;
        const c = cost[at] + price(e, g.nodes[at], g.nodes[to]);
        if (cost[to] == null || c < cost[to]) {
          cost[to] = c; prev[to] = { from: at, to, e, h };
          if (!open.includes(to)) open.push(to);
        }
      }
    }
    return null;
  }

  // เลือกเส้นสีบนพื้นให้แต่ละช่วง: ใช้เส้นที่พาไปได้ไกลที่สุดโดยไม่ต้องเปลี่ยนสี
  function paint(st) {
    const walk = st.filter(s => s.kind === 'walk'), has = s => (s.edges[0].lines || []).filter(l => s.edges.every(e => e.lines?.includes(l)));
    walk.forEach((s, i) => {
      const c = has(s), before = walk[i - 1]?.line, run = l => { let n = 0; while (walk[i + n] && has(walk[i + n]).includes(l)) n++; return n; };
      s.line = c.includes(before) ? before : c.sort((a, b) => run(b) - run(a))[0] || null;
    });
  }

  const turnOf = d => Math.abs(d) < 30 ? 'straight' : Math.abs(d) > 150 ? 'back' : d > 0 ? 'right' : 'left';
  const en = () => typeof Lang !== 'undefined' && Lang.en; // หน้าที่ไม่ได้โหลด lang.js เป็นไทยเสมอ
  const tie = t => t.replace(/ลิฟต์ /g, 'ลิฟต์\u00a0').replace(/โถงกลาง/g, 'โถง\u2060กลาง').replace(/จุดคัดกรอง/g, 'จุดคัด\u2060กรอง'); // กันคำถูกตัดคนละบรรทัด
  const turnText = { straight: 'เดินตรง\u2060ไป', right: 'เลี้ยวขวา', left: 'เลี้ยวซ้าย', back: 'กลับหลังหัน' }, turnEn = { right: 'Turn right', left: 'Turn left', back: 'Turn around' };

  // รวมเส้นที่ไปทิศเดียวกันเป็นคำสั่งเดียว และจำว่าผ่านอะไรระหว่างทาง
  function steps(g, path) {
    const out = [];
    for (const p of path) {
      const last = out[out.length - 1];
      if (p.e.kind !== 'walk') { if (last?.kind === p.e.kind && last.to === p.from) { last.to = p.to; last.sec += Math.round(p.e.seconds / 3); continue; } /* ขึ้นหลายชั้นรวดเดียว นับเป็นขั้นเดียว */ out.push({ kind: p.e.kind, from: p.from, to: p.to, dist: 0, sec: p.e.seconds }); continue; }
      if (last && last.kind === 'walk' && Math.abs(diff(p.h, last.h)) < 15) {
        if (g.nodes[last.to].type === 'poi') last.pass.push(g.nodes[last.to]);
        last.to = p.to; last.dist += p.e.distance_m; last.edges.push(p.e);
      } else out.push({ kind: 'walk', from: p.from, to: p.to, h: p.h, dist: p.e.distance_m, pass: [], edges: [p.e], custom: (en() && p.e.instruction_en) || p.e.instruction_th });
    }
    paint(out);
    let face = null;
    for (const s of out) {
      const a = g.nodes[s.from], b = g.nodes[s.to];
      if (s.kind === 'walk') {
        s.turn = face == null ? 'start' : turnOf(diff(s.h, face));
        const m = Math.round(s.dist);
        s.title = s.custom || (s.turn === 'start' ? `หันตามลูกศร เดินตรง\u2060ไป ${m}\u00a0เมตร`
          : s.turn === 'straight' ? `เดินตรง\u2060ไป ${m}\u00a0เมตร` : `${turnText[s.turn]} เดินตรง\u2060ไป ${m}\u00a0เมตร`);
        const up = s.edges.reduce((k, e) => k + (e.step || 0), 0); s.step = up; // ขั้นบันไดระหว่างทาง ต้องบอกก่อนเดิน
        const ramp = a.floor !== b.floor && s.edges.some(e => e.ramp), rise = b.floor > a.floor; // ทางลาดข้ามชั้น เดินต่อได้เลยไม่ต้องสแกนใหม่
        const ln = s.line && g.lines[s.line], B = g.blds?.[b.building], over = B && !B.walkway && !B.hidden && b.building !== a.building && !g.blds[a.building]?.walkway, air = s.edges.some(e => e.outdoor); // ข้ามทางเชื่อมตรงเข้าอีกตึก บอกเลขชั้นใหม่ เพราะสองตึกอาจนับชั้นไม่ตรงกัน
        if (en()) {
          if (!s.custom) s.title = s.turn === 'start' ? `Face the arrow, walk ${m}\u00a0m` : s.turn === 'straight' ? `Walk straight ${m}\u00a0m` : `${turnEn[s.turn]}, walk ${m}\u00a0m`;
          if (up) s.title += `, ${up} steps on the way`; if (ramp) s.title += `, ${rise ? 'up' : 'down'} the ramp to Floor\u00a0${b.floor}`;
          s.sub = `Follow the ${ln ? `${ln.name_en} ` : ''}line on screen${s.pass.length ? ` past ${s.pass.map(n => n.name_en || n.name_th).join(' and ')}` : ''} to ${b.mark ? `point\u00a0${b.mark}, ` : ''}${(b.type === 'poi' || b.type === 'entry' ? b.name_en : b.short_en) || b.name_th}`;
          if (over) s.sub = `${air ? 'Walk outside to' : 'Cross the link bridge into'} ${B.short_en}, now Floor\u00a0${b.floor}. ${s.sub}`;
          face = s.h; continue;
        }
        if (up) s.title += ` มีบันได\u00a0${up}\u00a0ขั้น`; if (ramp) s.title += ` ${rise ? 'ขึ้น' : 'ลง'}ทางลาดไปชั้น\u00a0${b.floor}`;
        s.sub = (ln ? `ตามเส้น${ln.name_th}บนจอ ` : '') + (s.pass.length ? `ผ่าน${s.pass.map(n => n.name_th).join(' และ ')} ` : '') + `จนถึง${b.mark ? `จุด\u00a0${b.mark} ` : ''}${b.type === 'poi' || b.type === 'entry' ? b.name_th : b.short_th}`;
        s.sub = tie((over ? `${air ? 'ออกนอกตึกไป' : 'ข้ามทางเชื่อมเข้า'}${B.short_th} ชั้น\u00a0${b.floor} ` : '') + s.sub); face = s.h;
      } else {
        const up = b.floor > a.floor ? 'ขึ้น' : 'ลง', by = s.kind === 'lift' ? a.short_th : 'บันได';
        s.turn = b.floor > a.floor ? 'up' : 'down';
        s.title = `${up}${by} ไปชั้น\u00a0${b.floor}`;
        s.sub = `ถึงชั้น\u00a0${b.floor} แล้วสแกนป้าย QR หน้า${by}`;
        if (en()) { const by = s.kind === 'lift' ? a.short_en || a.short_th : 'the stairs'; s.title = `Take ${by} ${b.floor > a.floor ? 'up' : 'down'} to Floor\u00a0${b.floor}`; s.sub = `On Floor\u00a0${b.floor}, scan the QR sign in front of ${by}`; }
        face = b.door_heading == null ? null : mod(b.door_heading + 180);
      }
    }
    return out;
  }

  const total = st => Math.round(st.reduce((s, x) => s + x.dist, 0));
  const minutes = (st, mps) => Math.max(1, Math.ceil(st.reduce((s, x) => s + x.dist / mps + (x.sec || 0), 0) / 60));
  return { tie, index, find, steps, total, minutes, diff, mod };
})();
if (typeof module !== 'undefined') module.exports = Route;
