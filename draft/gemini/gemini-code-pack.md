# ชุดโค้ดประกอบใบงาน Gemini

จากกิ่ง `nav-positioning-confidence` commit `487b2c9` ของ topsarawoot/Nan-Hos-WhichWay (repo สาธารณะ) อ่านคู่กับ `HANDOFF-GEMINI.md` ห้ามใช้ไฟล์นี้แทนไฟล์จริงใน repo

## js/sense.js

````js
// อ่านเซนเซอร์และกล้องเพื่อรู้ว่าเดินถึงไหน: นับก้าว / อ่าน QR บนป้ายเลขจุด (ทั้งหมดทำในเครื่อง ไม่ส่งภาพออก)
const Sense = (() => {
  // นับก้าวจากแรงสั่นของเครื่อง ก้าวเดียวโดด ๆ (เช่น ขยับมือ) ไม่นับ ต้องมีจังหวะต่อเนื่อง
  function stepper(cb) {
    let g = 9.8, s = 0, peak = 0, last = -9e9, held = false;
    return (x, y, z, t) => {
      const m = Math.hypot(x, y, z); g += (m - g) * .03; s += (m - g - s) * .3;
      if (s > peak) peak = s;
      if (s < 0) {
        if (peak > .8 && t - last > 280) { const run = t - last < 1500; if (run) { cb(held ? 2 : 1); held = false; } else held = true; last = t; }
        peak = 0;
      }
    };
  }

  // ระยะตามทางเดินหนึ่งช่วง ประเมินหลายความยาวก้าวพร้อมกัน
  // น้ำหนักและขอบเขตเป็นค่าตั้งต้นสำหรับทดสอบ ไม่ใช่ความแม่นยำที่วัดหน้างาน
  function progress(length, pace, start = 0) {
    const samples = [-2, -1, 0, 1, 2].map((i, k) => ({
      stride: pace * (1 + .1 * i), weight: [1, 4, 6, 4, 1][k] / 16
    }));
    let count = 0, turning = 0;
    function estimate() {
      let position = 0, near = 0, spread = 0, turnStride = 0;
      for (const { stride, weight } of samples) {
        const x = start + count * stride;
        position += weight * x;
        spread += weight * Math.abs(x - start - count * pace);
        // ทางเลี้ยวเป็นหลักฐานได้เฉพาะเมื่อระยะที่เดินมาสอดคล้องกับแยก
        if (Math.abs(length - x) <= Math.min(4, length * .25)) {
          near += weight;
          turnStride += weight * stride;
        }
      }
      return { position, near, turnStride, uncertain: spread > 2 || position > length + 1 };
    }
    return {
      forward(n) { count += n; turning = 0; return estimate(); },
      turn(n) {
        const { near, turnStride, uncertain } = estimate();
        if (count < 3 || near < .65 || uncertain) return null;
        turning += n;
        // ให้น้ำหนักเฉพาะระยะก้าวที่เข้าได้กับแยก ใช้เพียงช่วงถัดไป ไม่บันทึก
        return turning >= 3 ? { count: turning, pace: turnStride / near } : null;
      },
      interrupt() { turning = 0; }
    };
  }

  // QR บนผนังเป็นสี่เหลี่ยมจัตุรัส: ดูความเอียงของมุมทั้งสี่แล้วคำนวณว่าผนังหันไปทางไหนเทียบกับกล้อง
  // c = มุม [บนซ้าย บนขวา ล่างขวา ล่างซ้าย] เป็นสัดส่วน 0..1 ของภาพ, q = ทิศกล้อง; คืนทิศที่คนยืนหันเมื่อมองป้ายตรง ๆ
  function wall(c, fov, aspect, q) {
    const ty = Math.tan(fov * Math.PI / 360), tx = ty * aspect, p = c.map(([x, y]) => [(2 * x - 1) * tx, (1 - 2 * y) * ty]);
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1; if (Math.abs(D) < 1e-9) return null;
    const g = (sx * dy2 - dx2 * sy) / D, a = x1 - x0 + g * x1, b = y1 - y0 + g * y1; // แกนขวาของป้ายในพิกัดกล้อง (ลึก = -z)
    let v = [a, b, -g]; const n = Math.hypot(...v); if (!n) return null; v = v.map(k => k / n);
    const [x, y, z] = v, ix = q.w * x + q.y * z - q.z * y, iy = q.w * y + q.z * x - q.x * z, iz = q.w * z + q.x * y - q.y * x, iw = -q.x * x - q.y * y - q.z * z;
    const X = ix * q.w - iw * q.x - iy * q.z + iz * q.y, Zz = iz * q.w - iw * q.z - ix * q.y + iy * q.x;
    return (Math.atan2(X, -Zz) * 180 / Math.PI + 270) % 360;
  }
  let det, loading;
  async function readQr(video, cv) {
    if (det === undefined) { det = null; try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch {} }
    if (det) { try { const r = (await det.detect(video))[0]; return r ? { text: r.rawValue, at: r.cornerPoints.map(p => [p.x / video.videoWidth, p.y / video.videoHeight]) } : null; } catch { det = null; } }
    if (!window.jsQR) { loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsQR.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); try { await loading; } catch { loading = null; return null; } }
    const k = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight)); if (!video.videoWidth) return null; // QR บนป้ายละเอียด ย่อเล็กกว่านี้แล้วอ่านไม่ออก
    cv.width = video.videoWidth * k; cv.height = video.videoHeight * k; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(video, 0, 0, cv.width, cv.height);
    const r = jsQR(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' }), l = r?.location;
    return r?.data ? { text: r.data, at: [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner].map(p => [p.x / cv.width, p.y / cv.height]) } : null;
  }
  return { stepper, progress, readQr, wall };
})();
if (typeof module !== 'undefined') module.exports = Sense;
````

## js/route.js

````js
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
  const RIDE = 150, STAIR = 60, LINK2 = .6, NEAR = 50, EXTRA = 60, STEP = 1.5, WRONG = 14; // เมตร: ขึ้นลงหนึ่งครั้งเทียบเท่าเดิน, บันไดเสียเปรียบลิฟต์, ทางเชื่อมชั้น 2 คิด 60% ตอนเลือก (ระยะที่แสดงเป็นระยะจริง), ใกล้ลิฟต์, ยอมเดินเพิ่มได้, ขั้นบันไดระหว่างทางหนึ่งขั้นเทียบเท่าเดินเพิ่ม, เดินสวนป้ายทางเข้าหรือทางออก
  function find(g, start, dest, opt = {}) {
    const a = g.nodes[start], b = g.nodes[dest], go = o => search(g, start, dest, { ...opt, ...o }); if (!a || !b) return null;
    return go({ kinds: ['walk'] })
      || a.building === b.building && (go({ kinds: ['walk', 'lift'], only: a.building }) || go({ only: a.building }))
      || a.floor === 1 && !a.gone && liftFirst(g, start, dest, opt) || go({});
  }
  // เลือกลิฟต์หนึ่งตัวสำหรับคนที่เริ่มจากชั้น 1
  function liftFirst(g, start, dest, opt) {
    const near = field(g, start, opt), far = field(g, dest, opt, true), pick = [];
    for (const id in near) for (const { e, to } of g.adj[id]) if (e.kind === 'lift' && g.nodes[id].floor === 1 && far[to] != null && usable(e, opt)) pick.push({ id, to, e, up: near[id], left: far[to] });
    if (!pick.length) return null;
    const sum = p => p.up + p.left, least = Math.min(...pick.map(sum)), close = pick.filter(p => p.up <= NEAR && sum(p) <= least + EXTRA); // ลิฟต์ใกล้ตัวที่พาอ้อมไกลเกินไปไม่นับ
    const best = (close.length ? close.sort((p, q) => sum(p) - sum(q)) : pick.sort((p, q) => Math.abs(p.left - q.left) > 5 ? p.left - q.left : p.up - q.up))[0], walk = { ...opt, kinds: ['walk'] };
    return [...best.id === start ? [] : search(g, start, best.id, walk), { from: best.id, to: best.to, e: best.e, h: null }, ...best.to === dest ? [] : search(g, best.to, dest, walk)];
  }
  const usable = (e, { wheel, closed }) => !e.closed && !e.staff && !closed?.has(e.id) && !(wheel && !e.wheelchair_ok);
  const walkCost = (e, wheel, to) => (e.cost_m > e.distance_m ? e.cost_m + 3 * RIDE : e.distance_m) + (e.step || 0) * STEP + (e.extra || 0) + (wheel ? e.wheel_extra || 0 : 0) + (to && e.against === to ? WRONG : 0); // against = เดินไปทางจุดนี้คือสวนป้ายทางเข้า/ทางออก, ตั้ง cost_m สูงไว้ = หน้าหอผู้ป่วยหรือทางเปลี่ยว ใช้เมื่อไม่มีทางอื่น
  function field(g, from, opt, back) { // ระยะเดินชั้นเดียวจากจุดหนึ่งไปทุกจุด
    const cost = { [from]: 0 }, open = new Set([from]), done = {};
    while (open.size) { let at = null; for (const id of open) if (at == null || cost[id] < cost[at]) at = id; open.delete(at); done[at] = cost[at]; for (const { e, to } of g.adj[at]) if (e.kind === 'walk' && done[to] == null && usable(e, opt)) { const c = cost[at] + walkCost(e, opt.wheel, back ? at : to); if (cost[to] == null || c < cost[to]) { cost[to] = c; open.add(to); } } }
    return done;
  }
  function search(g, start, dest, { wheel = false, closed = new Set(), kinds, only, weigh }) {
    const goal = g.nodes[dest], est = id => LINK2 * Math.hypot(g.nodes[id].x - goal.x, g.nodes[id].y - goal.y), rank = {}; // rank = ระยะที่ใช้มาแล้ว + ระยะตรงถึงที่หมาย
    const out = n => { const b = g.blds[n.building]; return b?.walkway || b?.hidden; }, link2 = (p, q) => p.floor === 2 && q.floor === 2 && (p.building !== q.building || out(p));
    const base = (e, p, q) => e.kind !== 'walk' ? RIDE + (e.kind === 'stairs' ? STAIR : 0) + (e.cost_m ?? e.distance_m) : walkCost(e, wheel, q.id) * (link2(p, q) ? LINK2 : 1), price = weigh ? (e, p, q) => weigh(e, base(e, p, q), q) : base; // weigh = คิดราคาแบบอื่นเพื่อหาทางเลือกที่ 2 ห้ามถูกกว่าระยะจริง x LINK2
    const inside = g.nodes[start]?.gone; // เริ่มจากป้ายในเขตที่ปิดแล้ว ให้เดินออกมาได้ แต่ไม่พาใครเข้าไป
    const cost = { [start]: 0 }, prev = {}, open = [start], done = new Set(); rank[start] = est(start);
    while (open.length) {
      let k = 0, low = rank[open[0]];
      for (let i = 1; i < open.length; i++) { const v = rank[open[i]]; if (v < low) { k = i; low = v; } }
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
          if (cost[to] == null) open.push(to); cost[to] = c; rank[to] = c + est(to); prev[to] = { from: at, to, e, h };
        }
      }
    }
    return null;
  }

  // ทางที่ดีที่สุดไม่เกิน 2 ทางให้คนไข้เลือก ทางแรกมาจากกติกาข้างบนเสมอ
  // ทางที่ 2 ต้องต่างจริง (คนละลิฟต์/บันได หรือเดินทับทางแรกไม่ถึง 70%) และไม่อ้อมจนไม่น่าเลือก ไม่มีก็คืนทางเดียว
  const MPS = .9, SAME = .7;
  const len = p => p.reduce((s, x) => s + x.e.distance_m, 0), rides = p => p.filter(x => x.e.kind !== 'walk'), secs = p => len(p) / MPS + rides(p).reduce((s, x) => s + x.e.seconds, 0);
  const flights = (g, p) => rides(p).filter(x => x.e.kind === 'stairs').reduce((s, x) => s + Math.abs(g.nodes[x.from].floor - g.nodes[x.to].floor), 0), ward = p => p.some(x => x.e.cost_m > x.e.distance_m && x.e.kind === 'walk'), trips = (g, p) => rides(p).filter((x, i, l) => !i || l[i - 1].to !== x.from).length;
  function options(g, start, dest, opt = {}) {
    const one = find(g, start, dest, opt); if (!one?.length) return one ? [one] : []; if (!rides(one).length && secs(one) <= 60) return [one]; // เดินไม่ถึงนาที ไม่ต้องให้เลือก
    const used = new Set(one.map(x => x.e.id)), hubs = new Set(rides(one).flatMap(x => [x.from, x.to])), shut = [...hubs].flatMap(id => g.adj[id].filter(x => x.e.kind !== 'walk').map(x => x.e.id)), closed = opt.closed || new Set(), off = new Set([...closed, ...shut]);
    const go = o => search(g, start, dest, { ...opt, ...o }), again = k => (e, c) => used.has(e.id) ? c * k + (e.kind === 'walk' ? 0 : RIDE) : c, time = (e, c, q) => e.kind === 'walk' ? walkCost(e, opt.wheel, q?.id) : e.seconds * MPS, near = (e, c, q) => e.kind === 'walk' ? walkCost(e, opt.wheel, q?.id) : 40;
    const list = [go({ weigh: time }), go({ weigh: near }), go({ weigh: again(2.5) }), go({ weigh: again(6) }), go({ kinds: ['walk'], weigh: again(3) }), go({ weigh: (e, c, q) => again(3)(e, time(e, c, q)) })];
    if (hubs.size) list.push(find(g, start, dest, { ...opt, closed: off }), go({ closed: off }), go({ closed: off, weigh: time }), go({ kinds: ['walk', 'lift'], closed: off }));
    if (!opt.wheel) list.push(go({ kinds: ['walk', 'stairs'], weigh: time }));
    const L1 = len(one), T1 = secs(one), N1 = trips(g, one), key = p => rides(p).map(x => x.e.id).sort().join(), score = p => secs(p) + 30 * flights(g, p) + 20 * trips(g, p);
    const line = one.filter(x => x.e.kind === 'walk').map(x => [g.nodes[x.from], g.nodes[x.to]]), off1 = k => Math.min(1e3, ...line.filter(([a]) => a.floor === k.floor).map(([a, b]) => { const w = b.x - a.x, h = b.y - a.y, t = Math.max(0, Math.min(1, ((k.x - a.x) * w + (k.y - a.y) * h) / (w * w + h * h || 1))); return Math.hypot(k.x - a.x - w * t, k.y - a.y - h * t); })), apart = p => p.some(x => off1(g.nodes[x.to]) > 8); // ขนานกันในโถงเดียวไม่นับเป็นคนละทาง
    const fair = p => { if (!p?.length || new Set(p.map(x => x.to)).size < p.length || p.some(x => x.to === start) || p.every(x => used.has(x.e.id))) return false;
      const both = p.filter(x => used.has(x.e.id) && x.e.kind === 'walk').reduce((s, x) => s + x.e.distance_m, 0), L = len(p), T = secs(p), N = trips(g, p); // both = ช่วงที่ทับกับทางแรก
      if (key(p) === key(one) && (both > SAME * Math.min(L, L1) || !apart(p)) || ward(p) && !ward(one) || flights(g, p) > Math.max(2, flights(g, one))) return false;
      return N1 === 0 && N > 0 ? T < T1 - 45 : N <= N1 + 1 && T <= T1 * 1.5 + 30 && L <= L1 * 1.6 + 30; };
    const two = list.filter(fair).sort((p, q) => score(p) - score(q))[0]; return two ? [one, two] : [one];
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
  const tower = t => /^(ผ่าตัด|อายุรกรรม|ฉุกเฉิน|โภชนาการ|ทันตกรรม|วันน่านสันติสุข|นันทรัตนาคาร|ประชารักษ์)$/.test(t) ? 'ตึก' + t : t; // ชื่อตึกที่ซ้ำกับชื่อแผนก ต้องมีคำว่าตึกนำหน้าเมื่ออยู่กลางประโยค
  const WORDS = [['โถง', 'กลาง'], ['จุดคัด', 'กรอง'], ['คัด', 'กรอง'], ['เรียน', 'รู้'], ['อายุร', 'กรรม'], ['สิริ', 'เวช', 'รักษ์'], ['ศัลย', 'กรรม'], ['ทันต', 'กรรม'], ['เภสัช', 'กรรม'], ['สันติ', 'สุข'], ['โภชนา', 'การ'], ['มี', 'บันได']].map(w => [new RegExp(w.join(''), 'g'), w.join('\u2060')]);
  const tie = t => WORDS.reduce((s, [a, b]) => s.replace(a, b), t.replace(/ลิฟต์ /g, 'ลิฟต์\u00a0')); // กันคำถูกตัดคนละบรรทัด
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
        const ln = s.line && g.lines[s.line], B = g.blds?.[b.building], open = g.blds?.[a.building]?.hidden && a.floor === 1, over = B && !B.walkway && !B.hidden && b.building !== a.building && !g.blds[a.building]?.walkway, air = s.edges.some(e => e.outdoor); // ข้ามทางเชื่อมตรงเข้าอีกตึก บอกเลขชั้นใหม่ เพราะสองตึกอาจนับชั้นไม่ตรงกัน
        if (en()) {
          if (!s.custom) s.title = s.turn === 'start' ? `Face the arrow, walk ${m}\u00a0m` : s.turn === 'straight' ? `Walk straight ${m}\u00a0m` : `${turnEn[s.turn]}, walk ${m}\u00a0m`;
          if (up) s.title += `, ${up} steps on the way`; if (ramp) s.title += `, ${rise ? 'up' : 'down'} the ramp to Floor\u00a0${b.floor}`;
          s.sub = `Follow the ${ln ? `${ln.name_en} ` : ''}line on screen${s.pass.length ? ` past ${s.pass.map(n => n.name_en || n.name_th).join(' and ')}` : ''} to ${b.mark ? `point\u00a0${b.mark}, ` : ''}${(b.type === 'poi' || b.type === 'entry' ? b.name_en : b.short_en) || b.name_th}`;
          if (over) s.sub = `${air ? 'Walk outside to' : open ? 'Go into' : 'Cross the link bridge into'} ${B.short_en}, now Floor\u00a0${b.floor}. ${s.sub}`;
          face = s.h; continue;
        }
        if (up) s.title += ` มีบันได\u00a0${up}\u00a0ขั้น`; if (ramp) s.title += ` ${rise ? 'ขึ้น' : 'ลง'}ทางลาดไปชั้น\u00a0${b.floor}`;
        s.sub = (ln ? `ตามเส้น${ln.name_th}บนจอ ` : '') + (s.pass.length ? `ผ่าน${s.pass.map(n => n.name_th).join(' และ ')} ` : '') + `จนถึง${b.mark ? `จุด\u00a0${b.mark} ` : ''}${b.type === 'poi' || b.type === 'entry' ? b.name_th : b.short_th}`;
        s.sub = tie((over ? `${air ? 'ออกนอกตึกไป' : open ? 'เข้า' : 'ข้ามทางเชื่อมเข้า'}${tower(B.short_th)} ชั้น\u00a0${b.floor} ` : '') + s.sub); face = s.h;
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
  return { tie, tower, index, find, options, steps, total, minutes, diff, mod };
})();
if (typeof module !== 'undefined') module.exports = Route;
````

## js/scene.js

````js
// ฉาก 3 มิติ: ลูกศรนำทาง + ทางเดินจำลองที่สร้างจาก map.json (โหมดกล้องจริงจะซ่อนทางเดิน เหลือแต่ลูกศร)
const Scene = (() => {
  const RAD = Math.PI / 180, EYE = 1.55, HALF = 1.5, TALL = 2.8;
  const C = { deep: '#4a2852', mint: '#ead9ef', wall: '#faf7fb', red: '#7d3f9f', floor: '#e7e2ea' };
  let ren, scene, cam, world, arrow, chev = [], pin, ring, map, g, floorNow = 1, real = false, detail = true;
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
  function buildFloor(b, f) {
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
      for (const [a, c, to] of [[[mx, mz], [o.x, o.y], next], [[p.x, p.y], [mx, mz], cells]]) for (let x = Math.round(Math.min(a[0], c[0])) - (a[1] === c[1] ? 0 : 1); x <= Math.max(a[0], c[0]) + (a[1] === c[1] ? 0 : 1); x++) for (let z = Math.round(Math.min(a[1], c[1])) - (a[1] === c[1] ? 1 : 0); z <= Math.max(a[1], c[1]) + (a[1] === c[1] ? 1 : 0); z++) { if (to === cells) next.delete(key(x, z)); to.add(key(x, z)); }
    }
    for (const k of cells) next.delete(k);
    const list = [...cells].map(k => k.split(',').map(Number)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), E = new THREE.Euler();
    const inst = (geo, m, items) => { const I = new THREE.InstancedMesh(geo, m, items.length); items.forEach(([x, y, z, rx, ry, c], i) => { q.setFromEuler(E.set(rx, ry, 0, 'YXZ')); I.setMatrixAt(i, M.compose(v.set(x, y, z), q, one)); if (c) I.setColorAt(i, new THREE.Color(c)); }); I.frustumCulled = false; G.add(I); return I; };
    const sq = new THREE.PlaneGeometry(1, 1);
    inst(sq, mat(T.floor), list.map(([x, z]) => [x, 0, z, -Math.PI / 2, 0]));
    inst(sq, mat(T.ceil), list.map(([x, z]) => [x, TALL, z, Math.PI / 2, 0]));
    const wall = [], rail = [], open = new Set(); // ช่องประตูไม่มีราวจับพาดผ่าน
    for (const n of map.nodes) if (mine(n) && !n.at && n.door_heading != null) { const [dx, dz] = dir(n.door_heading).map(Math.round); for (const k of [-1, 0, 1]) open.add(key(n.x + dx - dz * k, n.y + dz + dx * k) + ',' + n.door_heading); }
    for (const [x, z] of list) for (const h of [0, 90, 180, 270]) {
      const [dx, dz] = dir(h).map(Math.round); if (cells.has(key(x + dx, z + dz)) || next.has(key(x + dx, z + dz)) || next.has(key(x, z))) continue;
      const tint = h % 180 ? '#efe9f2' : '#ffffff';
      wall.push([x + dx * .5, TALL / 2, z + dz * .5, 0, -h * RAD, tint]);
      if (!open.has(key(x, z) + ',' + h)) rail.push([x + dx * .44, .94, z + dz * .44, 0, -h * RAD, h % 180 ? '#b57fb6' : '#c48cbd']);
    }
    inst(new THREE.PlaneGeometry(1, TALL), mat(T.wall), wall); inst(new THREE.BoxGeometry(1, .1, .05), new THREE.MeshBasicMaterial(), rail);
    const L = [...lamps].map(k => k.split(',').map(Number));
    inst(new THREE.PlaneGeometry(.42, 1.5), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), L.map(([x, z, r]) => [x, TALL - .015, z, Math.PI / 2, r ? Math.PI / 2 : 0]));
    inst(new THREE.PlaneGeometry(1.7, 3), mat(T.glow, { transparent: true, depthWrite: false }), L.map(([x, z, r]) => [x, .012, z, -Math.PI / 2, r ? Math.PI / 2 : 0]));

    for (const n of map.nodes) {
      if (!mine(n) || n.at) continue;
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
            const c = onWall(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: b === .3 ? '#935aa2' : '#7d519f' }), n, n.door_heading, y, b, 2.1 + i * .54); G.add(c);
          }
        }
      }
      if (n.qr) { const same = n.sign_heading === n.door_heading; G.add(onWall(new THREE.BoxGeometry(.62, .87, .03), mat(qrTex(n)), n, n.sign_heading, 1.42, .03, same ? -1.7 : 0)); }
    }
    // ปลายทางเชื่อมที่ไปต่อเข้าอีกอาคาร: ถ้าอาคารนั้นไม่ได้แสดงอยู่ ให้เห็นเป็นประตูปิด ไม่เป็นช่องมืด
    G.userData.caps = []; for (const e of link ? map.edges : joins) { const p = g.nodes[e.from], o = g.nodes[e.to]; if (e.kind !== 'walk' || mine(p) === mine(o)) continue; const [w, d] = mine(p) ? [p, o] : [o, p], h = Math.round(Math.atan2(d.x - w.x, -(d.y - w.y)) / RAD), cap = new THREE.Group(); cap.add(...[-90, 90].map(k => onWall(new THREE.PlaneGeometry(3.1, TALL), mat(T.wall), d, h + k, TALL / 2, 0)), onWall(new THREE.PlaneGeometry(3, TALL), mat(T.wall), d, h, TALL / 2, .06), onWall(new THREE.PlaneGeometry(2.1, 2.15), mat(doorTex('entry')), d, h, 1.075, .1), onWall(new THREE.BoxGeometry(2.5, .4, .06), mat(signTex(map.buildings.find(x => x.id === d.building).short_th)), d, h, 2.46, .12)); cap.userData.z = d.building + ':' + d.floor; G.add(cap); G.userData.caps.push(cap); }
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
    arrow.visible = show; ring.visible = disc.visible = show && detail && !!pin.at; pin.visible = ring.visible && pin.goal; gem.visible = ring.visible && !pin.goal; trail.visible = show && detail;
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
  const api = {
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
    showDetail(on) { detail = on; },
    get view() { return { detail, q: cam.quaternion, fov: cam.fov, aspect: cam.aspect, h: Math.atan2(fwd.x, -fwd.z) / RAD }; },
    look(dh, dp) { look.h += dh; look.p = Math.max(-35, Math.min(30, look.p + dp)); },
    get busy() { return !!tween; },
    walk(to, h, done, speed = 1) {
      const a = { ...pose, h: pose.h + look.h, p: look.p }, turn = Route.diff(h, a.h), dist = Math.hypot(to.x - a.x, to.y - a.z); look = { h: 0, p: 0 };
      pose = { ...a }; const go = () => { tween = { k: 0, d: Math.max(.7, dist / 5.2) / speed, f: k => { pose.x = a.x + (to.x - a.x) * k; pose.z = a.z + (to.y - a.z) * k; legLeft = dist * (1 - k); }, done }; };
      if (Math.abs(turn) < 3 && Math.abs(a.p) < 2) { pose.h = h; pose.p = 0; go(); }
      else tween = { k: 0, d: (.25 + Math.abs(turn) / 200) / speed, f: k => { pose.h = a.h + turn * k; pose.p = a.p * (1 - k); }, done: go };
    },
    turn(h, done) { const a = pose.h + look.h, p = look.p, d = Route.diff(h, a); look = { h: 0, p: 0 }; tween = { k: 0, d: .2 + Math.abs(d) / 220, f: k => { pose.h = a + d * k; pose.p = p * (1 - k); }, done }; },
    real(on) { real = on; detail = true; if (!on) quat = null; },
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
````

## js/moves.js

````js
// การย้ายห้องตามวันที่: ป้าย QR ผูกกับ "จุดในตึก" ไม่ผูกกับคลินิก ป้ายจึงติดครั้งเดียว
// ใน map.json  events = วันย้าย (แก้วันเดียว ทุกห้องในรอบนั้นเลื่อนตาม)  when = ช่วงที่ห้องเปิดอยู่จุดนี้ [[ตั้งแต่, จนถึง]] อ้างชื่อรอบ
// svc = ชื่อบริการเดียวกันข้ามที่ตั้ง  at = ห้องนี้อยู่ที่จุดไหน  shut = ช่วงที่ทางเดินปิด  ok = ยืนยันแล้ว ถ้ายังไม่ยืนยัน แอปใช้ที่เดิมต่อ
const Moves = (() => {
  const iso = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d), today = () => iso(new Date()), SOON = 45, FRESH = 60;
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  let raw = null;

  function apply(src, day, all) {
    const ev = Object.fromEntries((src.events || []).map(e => [e.id, e])), date = k => { const e = ev[k]; return e?.on && (all || e.ok) ? e.on : null; };
    // คืนช่วงที่ครอบวันนี้ ถ้าไม่มีคืน null
    const hit = w => w.find(([a, b]) => (a == null || date(a) && date(a) <= day) && (b == null || !date(b) || day < date(b)));
    const place = Object.fromEntries(src.nodes.filter(n => !n.at).map(n => [n.id, n])), full = n => n.at ? (p => ({ ...n, building: p.building, floor: p.floor, x: p.x, y: p.y, door_heading: p.door_heading, mark: p.mark, lobby: p.lobby, type: 'poi' }))(place[n.at]) : { ...n };
    const nodes = [], gone = [];
    for (const n of src.nodes) {
      const w = n.when ? hit(n.when) : [null, null], c = full(n);
      if (!w) { const past = n.when.map(x => date(x[1])).filter(d => d && d <= day).sort().pop(); if (past) gone.push({ ...c, since: past }); if (!n.at) nodes.push({ ...c, type: 'junction', gone: past || true, say: null, next: null, door_heading: undefined }); continue; }
      if (w[0] && gap(date(w[0]), day) <= FRESH) c.fresh = date(w[0]);
      const end = w[1] && date(w[1]); if (end && gap(day, end) <= SOON) { const to = src.nodes.find(m => m.svc === n.svc && m.id !== n.id && m.when?.some(x => x[0] === w[1])); c.soon = { on: end, to: to ? full(to) : null }; }
      nodes.push(c);
    }
    const live = nodes.filter(n => !n.gone), byId = Object.fromEntries(live.map(n => [n.id, n])), old = Object.fromEntries(src.nodes.map(n => [n.id, n]));
    const resolve = id => byId[id] ? id : old[id]?.svc ? live.find(m => m.svc === old[id].svc)?.id || null : null;
    for (const n of nodes) { if (n.gone) n.to = resolve(n.id); if (n.next) n.next = [...new Set(n.next.map(resolve).filter(Boolean))]; }
    const edges = src.edges.map(e => e.shut && hit(e.shut) ? { ...e, closed: true, leave: true } : e);
    return { ...src, nodes, edges, hot: [...new Set(src.hot.map(resolve).filter(Boolean))], ask: src.ask?.map(([w, ids]) => [w, [...new Set(ids.map(resolve).filter(Boolean))]]), resolve, day, preview: all, lost: Object.fromEntries([...gone.filter(n => n.svc && !resolve(n.id)), ...(src.away || [])].map(n => [n.id, n])) /* away = ย้ายออกไปนอกโรงพยาบาลนี้แล้ว บอกที่ใหม่เป็นข้อความ */ };
  }
  const show = d => new Date(d + 'T12:00:00+07:00').toLocaleDateString(Lang.en ? 'en-GB' : 'th-TH-u-ca-buddhist', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' });
  const view = () => apply(raw, today(), false);

  /* ---------- หน้าตารางย้ายสำหรับผู้ดูแล: แก้วัน ยืนยัน บันทึกไฟล์ (เปิดด้วย #staff เท่านั้น คนไข้ไม่เห็น) ---------- */
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const where = n => { const p = n.at ? raw.nodes.find(x => x.id === n.at) : n, b = raw.buildings.find(x => x.id === p.building); return `${L(b.short_th, b.short_en)} ${L('ชั้น', 'Floor')}\u00a0${n.up || p.floor}${n.room_th ? ` ${L(n.room_th, n.room_en || n.room_th)}` : ''}`; };
  function rows(e) { // ห้องที่ย้ายออกในรอบนี้ และที่ใหม่
    return raw.nodes.filter(n => n.when?.some(w => w[1] === e.id) && n.svc && !n.shut_only).map(n => ({ n, to: raw.nodes.find(m => m.svc === n.svc && m.id !== n.id && m.when?.some(w => w[0] === e.id)) }));
  }
  function draw() {
    const list = raw.events.filter(e => rows(e).length || e.on);
    const lack = list.filter(e => e.on).flatMap(e => rows(e).filter(x => !x.to).map(x => Lang.name(x.n))), wait = list.filter(e => e.on && !e.ok).length;
    $('mvList').innerHTML = `<article class="mv sum"><h3>${lack.length || wait ? L('ก่อนย้ายต้องเคาะ', 'To settle before the move') : L('พร้อมย้ายแล้ว', 'Ready to move')}</h3><ul>${wait ? `<li class="miss"><b>${L(`ยืนยันวัน ${wait} รอบ`, `Confirm ${wait} dates`)}</b></li>` : ''}${lack.length ? `<li class="miss"><b>${L('ระบุที่ใหม่ของ', 'Set a new place for ')}${esc(lack.join(L(' และ', ' and ')))}</b></li>` : ''}</ul></article>` + list.map(e => {
      const r = rows(e), miss = r.filter(x => !x.to), signs = new Set(r.filter(x => x.to).map(x => x.to.at || x.to.id)), shut = raw.edges.filter(x => x.shut?.some(w => w[0] === e.id)).length;
      return `<article class="mv" data-e="${e.id}"><h3>${esc(L(e.name_th, e.name_en))}</h3><label><span>${L('วันย้าย', 'Date')}<small>${e.on ? show(e.on) : L('ยังไม่กำหนด', 'Not set')}</small></span><input type="date" value="${e.on || ''}" data-date="${e.id}"></label>
        <ul>${r.map(({ n, to }) => `<li class="${to ? '' : 'miss'}"><b>${esc(Lang.name(n))}</b><span>${esc(where(n))}</span><span>${to ? `${L('ไป', 'to')} ${esc(where(to))}` : L('ยังไม่มีที่ใหม่ ต้องระบุก่อนย้าย', 'No new place yet')}</span></li>`).join('')}</ul>
        ${shut ? `<p>${L('ปิดทางเดินในสิริเวชรักษ์ ชั้น 1 วันเดียวกัน เหลือโถงลิฟต์ไว้', 'Floor 1 corridors close the same day. The lift lobby stays open.')}</p>` : ''}${signs.size ? `<p>${L(`ป้าย QR ที่ต้องพร้อมก่อนวันนี้ ${signs.size} จุด`, `${signs.size} QR signs must be up before this date`)}</p>` : ''}${e.note_th ? `<p class="warn">${esc(L(e.note_th, e.note_en || e.note_th))}</p>` : ''}
        <button class="sw" role="switch" aria-checked="${!!e.ok}" data-ok="${e.id}" ${e.on ? '' : 'disabled'}><span>${L('ยืนยันแล้ว', 'Confirmed')}<small>${e.ok ? L('ถึงวันนี้แอปเปลี่ยนเอง', 'The app switches by itself') : L('ยังไม่ยืนยัน แอปใช้ที่เดิม', 'Not confirmed. The app keeps the old place')}</small></span></button>
        ${miss.length && e.ok ? `<p class="warn">${L(`ยืนยันแล้ว แต่ยังขาดที่ใหม่ ${miss.length} จุด คนไข้จะเห็นข้อความให้โทรถาม`, `${miss.length} places still missing. Patients will be told to call.`)}</p>` : ''}</article>`;
    }).join('');
  }
  function open() { draw(); $('mvSay').textContent = L('แก้วันแล้วกดบันทึก ได้ไฟล์ map.json ไปวางแทนไฟล์เดิม ป้าย QR ใช้ของเดิมทั้งหมด', 'Change a date, save, then replace map.json. All QR signs stay the same.'); window.app.show('moves'); $('moves').scrollTop = 0; }
  async function save() {
    const data = JSON.stringify(raw, null, 1), name = 'map.json';
    try { const d = window.claude?.use ? await claude.use('downloads') : null; if (d) await d.save({ filename: name, data }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } $('mvSay').textContent = L('บันทึกแล้ว ส่งไฟล์นี้ให้ผู้ดูแลเว็บวางแทน map.json เดิม', 'Saved. Replace map.json on the site with this file.'); }
    catch { $('mvSay').textContent = L('ยังไม่ได้บันทึก ลองกดอีกครั้ง', 'Not saved. Try again.'); }
  }
  function start(src, use) {
    raw = src; api.use = use; if (!raw.events?.length) return;
    $('mvBack').onclick = () => window.app.home(); $('mvSave').onclick = save;
    $('mvList').addEventListener('change', e => { const k = e.target.dataset.date; if (!k) return; const v = raw.events.find(x => x.id === k); v.on = e.target.value || null; if (!v.on) v.ok = false; draw(); });
    $('mvList').addEventListener('click', e => { const ok = e.target.closest('[data-ok]'); if (ok) { const v = raw.events.find(x => x.id === ok.dataset.ok); v.ok = !v.ok; draw(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && window.app.map.day !== today() && (Campus.idle || /^(desk|pass)$/.test(window.app.S.view))) use(); }); // เปิดค้างข้ามคืน
  }
  const api = { fresh() { if (raw && window.app.map.day && window.app.map.day !== today()) api.use?.(); }, apply, start, view, show, open, today };
  return api;
})();
if (typeof module !== 'undefined') module.exports = Moves;
````

## js/app.js

````js
// ส่วนควบคุมหน้าจอ: อ่านป้ายเริ่มต้น เลือกปลายทาง เดินทีละช่วง ข้ามชั้น ถึงที่หมาย
{
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const I = {
  baht: '<circle cx="12" cy="12" r="9"/><path d="M10 7.5v9M10 7.5h3a2.1 2.1 0 0 1 0 4.3h-3M10 11.8h3.6a2.3 2.3 0 0 1 0 4.7H10M12 6v1.5M12 16.5V18"/>',
  pill: '<path d="M4 9h16v11H4zM8 9V5h8v4M12 11.5v6M9 14.5h6"/>', wc: '<circle cx="7" cy="5" r="2.200"/><path d="M7 9.500v11M3.800 10h6.400M12 3v18"/><circle cx="17" cy="5" r="2.200"/><path d="M17 9.500l-3.500 7h7zM17 16.500v4"/>',
  tube: '<path d="M8 3h8M9.5 3v14.5a2.5 2.5 0 0 0 5 0V3M9.5 11h5"/>', xray: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 6v12M8 8.5c1.3 1 2.6 1 4 1s2.700 0 4-1M7.500 12c1.500 1 3 1 4.500 1s3 0 4.500-1M8.500 16c1 .7 2.300.7 3.500.7s2.500 0 3.500-.7"/>',
  drop: '<path d="M12 3.500c3.300 4.200 6 7.300 6 10.700a6 6 0 0 1-12 0c0-3.400 2.700-6.500 6-10.700zM9.500 14.500a2.600 2.600 0 0 0 2.500 2.500"/>', door: '<path d="M6 21V3h12v18M3 21h18M14.500 12v.5"/>', desk: '<path d="M3 13h18M5 13v7M19 13v7"/><circle cx="12" cy="6" r="2.500"/><path d="M8 13c0-2.500 1.600-4 4-4s4 1.500 4 4"/>',
  play: '<path d="M8 5.500v13l11-6.500z" fill="currentColor"/>', pause: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="4"/>', again: '<path d="M5 12a7 7 0 1 0 2.500-5.400M4.500 4v4.500H9"/>',
  lift: '<rect x="4" y="3" width="16" height="18" rx="1.500"/><path d="M12 3v18M7 10l1.500-2L10 10M14 14l1.500 2 1.500-2"/>', stairs: '<path d="M3 20h5v-4h4v-4h4V8h5"/>', walk: '<circle cx="13" cy="4.200" r="1.900"/><path d="M10 21l2-6-2.500-2.500L11 8l3 2.500 3 .8M14 21l-1.500-5M11 8l-3 1.500L7 13"/>',
  wheel: '<circle cx="9" cy="4" r="1.800"/><path d="M9 7.500V14h6l3 6M9 10h5"/><path d="M6.500 11a5.200 5.200 0 1 0 7.300 6.500"/>',
  goUp: '<path d="M12 20V4M6 10l6-6 6 6"/>', goDown: '<path d="M12 4v16M6 14l6 6 6-6"/>', goLeft: '<path d="M20 12H4M10 6l-6 6 6 6"/>', goRight: '<path d="M4 12h16M14 6l6 6-6 6"/>', me: '<circle cx="12" cy="7.500" r="3.500"/><path d="M5 20c0-4 3-6.500 7-6.500s7 2.500 7 6.500"/>',
  straight: '<path d="M12 21V4M5.500 10.500L12 4l6.500 6.500"/>', right: '<path d="M6 21v-8a3 3 0 0 1 3-3h11M14 4l6 6-6 6"/>', left: '<path d="M18 21v-8a3 3 0 0 0-3-3H4M10 4l-6 6 6 6"/>', back: '<path d="M18 21V9a5 5 0 0 0-10 0v9M3.500 13.500L8 18l4.500-4.500"/>',
  layers: '<path d="M12 3l9 4.500-9 4.500-9-4.500zM3.500 12.200L12 16.500l8.500-4.300M3.500 16.500L12 20.800l8.500-4.300"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', plus: '<path d="M9.500 3.500h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>', pulse: '<path d="M2.500 12.500h4.500l2.500-6.500 4 12 2.500-5.500h5.500"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.200V12l3.200 2"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', cube: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>', voice: '<path d="M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4.200 4.200 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h4l5 4v-13l-5 4zM17 9.500l5 5M22 9.500l-5 5"/>',
  bed: '<path d="M3 18v-11M3 14h18v4M21 14v-1a3 3 0 0 0-3-3h-8v4"/><circle cx="6.500" cy="10.500" r="1.600"/>', eye: '<path d="M2.500 12s3.500-6 9.500-6 9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.800"/>', tooth: '<path d="M7.500 4C5 4 4 6 4.500 9c.4 2.600 1.200 3.500 1.500 6.500.3 2.700.7 4.500 1.900 4.500 1.700 0 1.300-5.500 4.100-5.500s2.400 5.500 4.100 5.500c1.200 0 1.600-1.800 1.900-4.500.3-3 1.100-3.900 1.500-6.500.5-3-.5-5-3-5-1.800 0-2.700 1-4.500 1s-2.700-1-4.500-1z"/>', food: '<path d="M7 3v7M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M7 10v11M17 21v-7h-2.500V7c0-2.500 1-4 2.500-4z"/>', car: '<path d="M4 16v-3.500l2-5.500h12l2 5.500V16zM4 12.500h16"/><circle cx="7.500" cy="16.500" r="1.800"/><circle cx="16.500" cy="16.500" r="1.800"/>', scan: '<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7.500 7.500h3v3h-3zM13.500 7.500h3v3h-3zM7.500 13.500h3v3h-3zM14 14h2.500v2.500"/>', city: '<path d="M3 21h18M5 21V9l6-3v15M11 21V3l8 4v14M8 11v.5M8 15v.5M14.500 9v.5M14.500 13v.5M14.500 17v.5"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>', sun: '<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.300M12 19.200v2.300M2.500 12h2.300M19.200 12h2.300M5.300 5.300l1.600 1.600M17.100 17.100l1.600 1.600M5.300 18.700l1.600-1.600M17.100 6.900l1.600-1.600"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.500" r="3.700"/>', prev: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
};
I.start = I.up = I.straight; I.down = '<path d="M12 3v17M5.500 13.500L12 20l6.500-6.500"/>'; I.poi = I.desk; I.entry = I.door;
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n] || I.door}</svg>`;
const CLOSE = { lift: ['F1-LIFT-A__F2-LIFT-A'], hall: ['F1-J1__F1-FIN'] };
const HOLD = 3 * 60 * 60 * 1000; // จำปลายทางไว้ในเครื่องไม่เกิน 3 ชั่วโมง แล้วลบ
const KEEP = 7 * 24 * 60 * 60 * 1000; // ประวัติห้องล่าสุด เก็บ 7 วัน
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

let map, g, S = { start: null, dest: null, wheel: false, steps: [], idx: 0, view: 'campus', off: new Set(), voice: true, showMap: false, known: false, manual: false, auto: false, real: false }, perm = null, autoT = 0;
const node = id => g.nodes[id], bld = id => map.buildings.find(b => b.id === id), zone = n => ({ b: n.building, f: n.floor }), inZ = (n, z) => n.building === z.b && n.floor === z.f, fl = f => L(`ชั้น ${f}`, `Floor ${f}`),
  full = n => { const b = bld(n.building); return b.walkway || b.hidden ? sh(b) : L(`${b.short_th} ชั้น ${up(n)}`, `${b.short_en}, Floor ${up(n)}`) + (n.note_th ? L(` (${n.note_th})`, ` (${n.note_en || n.note_th})`) : ''); }, nm = Lang.name, sh = Lang.short, rough = st => st.some(s => s.edges?.some(e => e.check)), up = n => n.up || n.floor, hasLift = b => map.nodes.some(n => n.type === 'lift' && n.building === b), climb = n => !!(n?.up && n.up > n.floor && bld(n.building).no_lift); // ห้องอยู่ชั้นบนของตึกที่ไม่มีลิฟต์ // up = ชั้นจริงของหน่วยที่ยังนำทางได้แค่ถึงประตูตึก
const floorsOf = b => Array.from({ length: b.floors }, (_, i) => i + 1).filter(f => b.walkway || map.nodes.some(n => n.building === b.id && up(n) === f)); // แสดงเฉพาะชั้นที่มีข้อมูลแล้ว
const closed = () => new Set([...S.off].flatMap(k => CLOSE[k])), speedOf = w => w ? map.wheel_mps : map.walk_mps, speed = () => speedOf(S.wheel);
const pl = id => id && (g.nodes[id]?.at || id); // ห้อง -> จุดในตึกที่ห้องนั้นอยู่ตอนนี้
// ทางที่คนไข้เลือกไว้ ใช้ต่อทุกหน้าจนถึงที่หมาย หาทางใหม่เมื่อเดินออกนอกทางนั้นหรือทางนั้นปิด
let kept = null, memo = {};
const ways = (a, b, wheel = S.wheel) => { const off = closed(), k = [pl(a), pl(b), wheel, Lang.en, ...off].join(); if (memo.g !== g) memo = { g }; return memo[k] ||= Route.options(g, pl(a), pl(b), { wheel, closed: off }).map(path => ({ path, st: Route.steps(g, path) })); };
const can = (a, b, wheel) => !!Route.find(g, pl(a), pl(b), { wheel, closed: closed() });
const keep = path => { kept = path || null; }, pack = () => kept && [kept[0].from, ...kept.map(x => x.e.id)], unpack = l => { let at = l?.[0]; const p = []; for (const id of l?.slice(1) || []) { const x = g.adj[at]?.find(x => x.e.id === id); if (!x) return keep(); p.push({ from: at, to: x.to, e: x.e, h: x.h }); at = x.to; } keep(p.length && p); };
function rest(a, b) { if (!kept || kept[kept.length - 1].to !== b) return null; const i = kept[0].from === a ? 0 : kept.findIndex(x => x.to === a) + 1 || -1, l = i < 0 ? [] : kept.slice(i), off = closed(); return l.length && !l.some(x => x.e.closed || x.e.staff || off.has(x.e.id) || S.wheel && !x.e.wheelchair_ok) ? l : null; }
const route = (a, b) => { const p = rest(pl(a), pl(b)) || Route.find(g, pl(a), pl(b), { wheel: S.wheel, closed: closed() }); return p && Route.steps(g, p); };

// สีประจำชั้น 1-7 ใช้เหมือนกันทั้งเส้นทาง ปุ่มเลือกชั้น และป้ายชั้น (มีเลขชั้นกำกับเสมอ ตัวหนังสือขาวอ่านได้ทุกสี) เส้นสีจริงบนพื้นมาก่อน
const FLOORS = ['#7d3fb0', '#0a7a48', '#c04a00', '#1463c4', '#c2187a', '#6f5d00', '#50606b'], ftone = f => FLOORS[(Math.max(1, f || 1) - 1) % 7];
const tone = (s, f) => g.lines[s.line]?.color || ftone(f ?? node(s.from).floor);

/* ---------- แผนที่ 2 มิติ ---------- */
// z = โซน {b: อาคาร, f: ชั้น} ทางเชื่อม (W) วาดเป็นภาพรวมทุกอาคาร tap = แตะห้องบนแผนที่ได้
function mapSvg(z, { steps = [], at = null, head = null, dest = null, same = false, pos = null, tap = false } = {}) {
  dest = pl(dest); at = pl(at); const B = bld(z.b), out = !!B.walkway, mine = B.plates[z.f] || B.plates['*'], box = out ? map.buildings.flatMap(b => b.plates[1]) : same ? Object.values(B.plates).flat() : mine;
  const x0 = Math.min(...box.map(p => p[0])) - 2, x1 = Math.max(...box.map(p => p[0] + p[2])) + (out ? 8 : 2), y0 = Math.min(...box.map(p => p[1])) - (out ? 9 : .6), y1 = Math.max(...box.map(p => p[1] + p[3])) + (out ? 9 : .4);
  const shut = closed(), ns = map.nodes.filter(n => inZ(n, z) && !n.at && !n.gone), k = out ? 1.7 : 1, on1 = n => out ? n.floor === 1 : inZ(n, z);
  const plate = (p, c) => `<rect x="${p[0]}" y="${p[1]}" width="${p[2]}" height="${p[3]}" rx="2.400" fill="${c}"/>`;
  // เส้นหนึ่งช่วงในโซนนี้ ถ้าข้ามไปโซนอื่นให้โผล่ออกไปนิดเดียว
  const seg = (a, b) => { if (on1(a) && on1(b)) return `M${a.x} ${a.y}L${b.x} ${b.y}`; const [p, q] = inZ(a, z) ? [a, b] : [b, a]; if (!inZ(p, z)) return ''; const d = Math.hypot(q.x - p.x, q.y - p.y), t = Math.min(1, 4.5 / d), e = [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t]; return p === a ? `M${a.x} ${a.y}L${e[0]} ${e[1]}` : `M${e[0]} ${e[1]}L${b.x} ${b.y}`; };
  let o = out ? map.buildings.filter(b => !b.walkway).map(b => { const p = b.plates['*'][0]; return b.plates[1].map(q => plate(q, 'light-dark(#e3d1ea,#b99bc6)')).join('') + `<text x="${p[0] + p[2] / 2}" y="${p[1] < 46 ? p[1] - 2.5 : p[1] + p[3] + 7}" text-anchor="middle" font-size="6.5" font-weight="700" fill="light-dark(#4a2852,#f3e6f8)">${esc(sh(b))}</text>`; }).join('') : '';
  o += mine.map(p => plate(p, '#d3b7dc')).join('');
  if (!out) for (const h of bld(z.b)?.halls?.[z.f] || []) o += `<rect x="${h[0]}" y="${h[1]}" width="${h[2]}" height="${h[3]}" fill="#fff"/>`;
  if (!out) for (const w of bld(z.b)?.wells?.[z.f] || []) o += `<rect x="${w[0]}" y="${w[1]}" width="${w[2]}" height="${w[3]}" rx="1" fill="#efe6f2" stroke="#9a7aa8" stroke-width=".25" stroke-dasharray="1 .7"/><text x="${w[0] + w[2] / 2}" y="${w[1] + w[3] / 2 + .8}" text-anchor="middle" font-size="2.200" fill="#6b4a7c">${esc(L('ช่องเปิด', 'Atrium'))}</text>`;
  o += `<path d="${map.edges.filter(e => e.kind === 'walk' && !e.leave && (inZ(node(e.from), z) || inZ(node(e.to), z))).map(e => seg(node(e.from), node(e.to))).join('')}" stroke="#fff" stroke-width="3" stroke-linecap="square" fill="none"/>`;
  if (!out) for (const h of bld(z.b)?.halls?.[z.f] || []) if (h[4]) o += `<text x="${h[0] + h[2] / 2}" y="${h[6] ?? h[1] + h[3] / 2}" text-anchor="middle" font-size="2.600" font-weight="600" fill="#6b4a7c">${esc(L(h[4], h[5]))}</text>`;
  const works = map.edges.filter(e => e.leave && inZ(node(e.from), z) && inZ(node(e.to), z)); // เขตปิดปรับปรุง: เส้นประจาง มีคำกำกับหนึ่งที่
  if (works.length) { const xs = works.flatMap(e => [node(e.from), node(e.to)]), mid = k => (Math.min(...xs.map(n => n[k])) + Math.max(...xs.map(n => n[k]))) / 2; o += `<path d="${works.map(e => seg(node(e.from), node(e.to))).join('')}" stroke="#8d7399" stroke-width=".7" stroke-dasharray="1.400 1.400" fill="none"/><g data-works><rect x="${mid('x') - L(10, 13)}" y="${mid('y') - 6}" width="${L(20, 26)}" height="5" rx="2.500" fill="#2d1736"/><text x="${mid('x')}" y="${mid('y') - 2.6}" text-anchor="middle" font-size="2.600" font-weight="700" fill="#fff">${L('ปิดปรับปรุง', 'Closed for works')}</text></g>`; }
  const walked = steps.filter(s => s.kind === 'walk').map(s => { const u = node(s.from), v = node(s.to); return { s, d: s.edges.map(e => { let a = node(e.from), b = node(e.to); if ((b.x - a.x) * (v.x - u.x) + (b.y - a.y) * (v.y - u.y) < 0) [a, b] = [b, a]; return seg(a, b); }).join('') }; }).filter(w => w.d);
  if (walked.length) o += walked.map(w => `<path d="${w.d}" stroke="${tone(w.s, z.f)}" stroke-width="${1.7 * k}" stroke-linecap="round" fill="none"/>`).join('') + `<path class="flow" d="${walked.map(w => w.d).join('')}" stroke="#fff" stroke-width="${.6 * k}" stroke-linecap="round" stroke-dasharray=".01 2" fill="none"/>`;
  for (const e of map.edges.filter(e => (e.closed && !e.leave || shut.has(e.id)))) {
    const a = node(e.from), b = node(e.to); if (!inZ(a, z) && !inZ(b, z)) continue;
    const p = e.kind === 'walk' ? [(a.x + b.x) / 2, (a.y + b.y) / 2] : inZ(a, z) ? [a.x, a.y] : [b.x, b.y];
    o += `<g data-shut><circle cx="${p[0]}" cy="${p[1]}" r="2.300" fill="#2d1736"/><path d="M${p[0] - 1} ${p[1] - 1}l2 2m0-2l-2 2" stroke="#fff" stroke-width=".7" stroke-linecap="round"/></g>`;
  }
  let hits = '';
  for (const n of ns) {
    if (n.type === 'junction') { const s = n.mark && n.id !== at && steps.find(s => s.to === n.id); if (s) o += `<circle cx="${n.x}" cy="${n.y}" r="${1.9 * k}" fill="#fff" stroke="${tone(s, z.f)}" stroke-width=".7"/><text x="${n.x}" y="${n.y + .85 * k}" text-anchor="middle" font-size="${2.3 * k}" font-weight="700" fill="#2d1736">${n.mark}</text>`; continue; }
    const d = n.door_heading, inn = n.type !== 'poi' || n.id === at, [ox, oy] = inn ? [0, 0] : [Math.sin(d * Math.PI / 180) * 3.7, -Math.cos(d * Math.PI / 180) * 3.7];
    const cx = n.x + ox, cy = n.y + oy, isShut = o.includes(`cx="${n.x}" cy="${n.y}" r="2.300"`), on = n.id === dest, end = g.adj[n.id].length === 1;
    let tx = cx, ty = cy + 5, an = 'middle';
    if (d === 0) ty = cy - 2.6; if (n.type === 'stairs') { tx = cx + 2.700; ty = cy + .9; an = 'start'; } if (n.type === 'entry') { tx = cx + 3; ty = cy + .9; an = 'start'; } if (n.type === 'poi' && d === 90 && !end) { tx = n.x + 6.500; ty = cy + .9; an = 'start'; }
    if (n.type === 'lift' && d === 270) ty = cy - 3.200; if (out) { tx = cx; ty = cy - 4.6; an = 'middle'; }
    if (n.lab) { tx = cx + n.lab[0]; ty = cy + n.lab[1]; an = n.lab[2] || 'middle'; } // ย้ายป้ายชื่อเมื่อห้องอยู่ชิดกัน
    if (!isShut && n.id !== at) o += `<circle cx="${cx}" cy="${cy}" r="${(on ? 2.7 : 2) * k}" fill="${on ? '#7d3f9f' : '#4a2852'}"/><svg x="${cx - 1.35 * k}" y="${cy - 1.35 * k}" width="${2.7 * k}" height="${2.7 * k}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${I[n.icon || n.type]}</svg>`;
    o += `<text x="${tx}" y="${ty}" text-anchor="${an}" font-size="${out ? 5 : '2.600'}" font-weight="${on ? 700 : 600}" fill="#2d1736" stroke="#d3b7dc" stroke-width=".7" stroke-linejoin="round" paint-order="stroke">${esc(sh(n))}</text>`;
    if (tap) hits += `<rect class="hit" data-room="${n.id}" x="${cx - 6}" y="${Math.min(cy, ty) - 5}" width="12" height="13" rx="3" fill="transparent"/>`;
  }
  if (at && on1(node(at))) { const n = pos || node(at); o += `<g transform="translate(${n.x} ${n.y}) scale(${k})">${head == null ? '' : `<path d="M0 0L-3.200-6A6.800 6.800 0 0 1 3.200-6Z" transform="rotate(${head})" fill="#4a2852" opacity=".3"/>`}<circle r="2.200" fill="#fff"/><circle r="1.500" fill="#1f7fd6"/></g>`; }
  return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" role="img" aria-label="${L('แผนที่', 'Map of')} ${esc(zoneName(z))}" style="font-family:'Plex Thai',sans-serif">${o}${hits}</svg>`;
}
const zoneName = (z, short) => { const b = bld(z.b); return b.walkway ? sh(b) : short ? fl(z.f) : L(`${b.short_th} ชั้น ${z.f}`, `${b.short_en}, Floor ${z.f}`); };
function maps(el, zones, opt) { const one = new Set(zones.map(z => z.b)).size < 2; el.innerHTML = `<div class="fl${zones.length > 2 ? ' many' : ''}" style="--n:${zones.length}">${zones.map(z => `<div><b style="background:${ftone(z.f)}">${esc(zoneName(z, one))}</b>${mapSvg(z, opt)}</div>`).join('')}</div>`; }
// โซนที่เส้นทางเดินผ่าน เรียงตามลำดับ
function routeZones(steps) { const out = []; for (const s of steps) if (s.kind === 'walk') { const u = node(s.from), way = s.edges.flatMap(e => [node(e.from), node(e.to)]).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y)); for (const n of way) if (!out.some(z => inZ(n, z))) out.push(zone(n)); } return out; }

/* ---------- หน้าจอ ---------- */
function show(v) { S.view = v; for (const k of ['plan', 'nav', 'lift', 'done', 'scan', 'campus', 'moves', 'desk', 'pass']) $(k).hidden = k !== v; document.body.classList.toggle('mapping', v === 'campus'); { const gold = v === 'desk' || v === 'pass'; document.body.classList.toggle('staff', gold); document.querySelector('meta[name=theme-color]').content = gold ? '#f2cf1c' : '#4a2852'; } if (v !== 'scan') stopPeek(); if (v !== 'nav') { clearTimeout(autoT); stopCam(); } stage(); }
function bg(id, n, h, back) { const src = n.checkpoint_img || (map.demo && Scene.ok ? Scene.snap(n, h, back, 640, 420) : ''); $(id).style.backgroundImage = src ? `url("${src}")` : ''; }

const tie = Route.tie;
// ห้องที่ไปล่าสุด: เก็บในเครื่องนี้เท่านั้น 5 ห้อง ครบ 7 วันลบเอง
const recent = () => (store.get('recent') || []).map(x => x && { ...x, id: map.resolve(x.id) }).filter(x => x && node(x.id) && Date.now() - x.at < KEEP);
function visit(id) { store.set('recent', [{ id, at: Date.now() }, ...recent().filter(x => x.id !== id)].slice(0, 5)); }

// หน้าแรกคือแผนที่ (campus.js) ส่วนนี้เตรียมการ์ดเตือนที่ลอยเหนือช่องค้นหา  scanned = เพิ่งสแกนป้ายมา
function home(scanned) {
  const n = node(S.start); S.dest = null; S.steps = []; S.idx = 0;
  $('moved').hidden = !(S.known && n.gone); if (S.known && n.gone) { const t = n.to && node(n.to); $('movedText').innerHTML = `<b>${esc(L(n.shut_only ? `${n.name_th} ปิดปรับปรุง` : `${n.name_th} ย้ายแล้ว`, n.shut_only ? `${nm(n)} is closed for works` : `${nm(n)} has moved`))}</b>${t ? esc(L(n.shut_only ? `ใช้${t.name_th}แทน` : `ไปที่ ${full(t)}`, n.shut_only ? `Use ${nm(t)} instead` : `Now at ${full(t)}`)) : L('ยังไม่มีที่ใหม่ในแผนที่ โทรถามได้', 'The new place is not on the map yet. Please call.')}`; $('movedGo').hidden = !t; if (t) { $('movedGo').dataset.go = t.id; $('movedGo').textContent = n.shut_only ? L('พาไป', 'Take me there') : L('พาไปที่ใหม่', 'Take me there'); } }
  const t = store.get('trip'); if (t) t.dest = map.resolve(t.dest); const ok = t && t.exp > Date.now() && t.dest !== S.start && node(t.dest);
  $('resume').hidden = !ok || !S.known; if (ok) $('resumeText').textContent = L(`กำลังไป${node(t.dest).name_th} ต่อจากป้ายนี้ได้เลย`, `Going to ${nm(node(t.dest))}. Continue from this sign.`); else if (t) store.set('trip', null);
  $('xDraft').hidden = !map.draft && !map.demo; $('xDraft').textContent = map.draft ? L('ฉบับร่าง', 'Draft') : L('ผังสมมติ', 'Demo');
  Campus.home(scanned === true && ['lift', 'stairs'].includes(n.type) ? n : null);
}
// เวลาเปิด: open = ["16:30", "20:00"] คืนข้อความเตือนเมื่อตอนนี้อยู่นอกเวลา
const clock = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
// เวลาเปิด: ["06:30","08:30"] ทุกวัน หรือ {"12345":["06:30","08:30"]} แยกตามวัน (0 = อาทิตย์) วันที่ไม่ได้ลงไว้ถือว่าไม่เปิด
function shutNow(d) { if (!d.open) return ''; const th = x => x.replace(':', '.'), day = new Date().getDay(), key = Array.isArray(d.open) ? '' : Object.keys(d.open).find(k => k.includes(day)); if (key == null) return L(`${d.name_th} ไม่เปิดวันนี้`, `${nm(d)} is not open today.`); const [a, b] = key ? d.open[key] : d.open, t = clock(); return t >= a && t < b ? '' : L(`${d.name_th} เปิด ${th(a)}–${th(b)} น. ${t < a ? 'ตอนนี้ยังไม่เปิด' : 'วันนี้ปิดแล้ว'}`, `${nm(d)} is open ${a}–${b}. ${t < a ? 'It is not open yet.' : 'It is closed for today.'}`); }
// เรื่องที่ต้องบอกก่อนออกเดิน: นอกเวลา กำลังจะย้าย ทางอ้อม ทางที่ยังไม่ได้ตรวจ
function notes(from, id, steps) {
  const d = node(id), t = d.soon?.to, off = closed();
  return [shutNow(d), d.soon ? L(`ตั้งแต่ ${Moves.show(d.soon.on)} ${d.name_th} ย้าย${t ? `ไป${full(t)}` : ' ยังไม่ประกาศที่ใหม่ โทรถามก่อนมา'}`, `From ${Moves.show(d.soon.on)}, ${nm(d)} ${t ? `moves to ${full(t)}` : 'moves. The new place is not announced yet'}`) : '',
    !off.size || !Route.find(g, pl(from), pl(id), { wheel: S.wheel })?.some(x => off.has(x.e.id)) ? '' : L('มีทางบางช่วงปิดอยู่ ระบบเลือกทางอ้อมให้แล้ว', 'Part of the way is closed. This route goes around it.'),
    steps.some(s => s.edges?.some(e => e.quiet)) ? L('ทางนี้ค่อนข้างเปลี่ยว ถ้าได้ควรมีคนไปด้วย', 'This way is quiet. Go with someone if you can.') : '',
    S.wheel && steps.some(s => s.edges?.some(e => e.wheel_extra)) ? L('ใต้ตึกผ่าตัดมีทางลาด รถเข็นผ่านได้ แต่ไม่สะดวกเท่าทางหลัก', 'The way under the theatre block has ramps. Wheelchairs can pass, but the main walkway is easier.') : '',
    rough(steps) ? L('ทางบางช่วงยังไม่ได้ตรวจหน้า\u2060งาน อาจมีพื้นต่างระดับ', 'Part of this way is not checked on site yet. There may be a change of level.') : ''].filter(Boolean).join(' ');
}
function plan(id) {
  if (pl(id) === pl(S.start)) { S.dest = id; S.steps = []; return arrive(); } // อยู่ตรงนั้นแล้ว
  S.dest = id; S.steps = route(S.start, id) || []; S.idx = 0;
  const d = node(id), ok = S.steps.length; $('planTo').textContent = L(`ไป${d.name_th}`, `To ${nm(d)}`); $('planCall').hidden = !!ok; $('start').hidden = $('startAr').hidden = !ok; $('startAr').innerHTML = ic('camera') + L('เปิดกล้อง AR', 'Open AR camera'); $('start').innerHTML = ic('cube') + L('ลองในทางเดินจำลอง', 'Try in a 3D corridor'); $('start').hidden ||= !map.demo;
  if (ok) {
    $('sum').innerHTML = `<b>${Route.minutes(S.steps, speed())} ${L('นาที', 'min')}</b><span>${Route.total(S.steps)} ${L('เมตร', 'm,')} ${S.wheel ? rough(S.steps) || climb(node(S.dest)) ? L('ใช้รถเข็น', 'by wheelchair') : L('ไม่ผ่านบันได', 'no stairs') : L('เดินปกติ', 'on foot')}</span>`;
    $('list').innerHTML = S.steps.map(s => `<li>${ic(s.turn)}<span>${esc(s.title)}</span></li>`).join('');
    const note = notes(S.start, id, S.steps); $('note').hidden = !note; $('note').textContent = note;
  } else { $('sum').innerHTML = `<b>${L('ยังไม่มีทางไป', 'No route right now')}</b>`; $('list').innerHTML = ''; $('note').hidden = false; $('note').textContent = L('ทางที่ใช้ได้ปิดอยู่ทั้งหมด กรุณาสอบถามเจ้าหน้าที่ใกล้ตัว', 'Every route is closed. Please ask the nearest staff member.'); }
  maps($('planMap'), ok ? routeZones(S.steps) : [zone(node(S.start)), ...(inZ(d, zone(node(S.start))) ? [] : [zone(d)])], { steps: S.steps, at: S.start, dest: id }); show('plan');
}

/* ---------- เสียงพูดตามภาษาของหน้าจอ ---------- */
let thai = null, eng = null; const synth = window.speechSynthesis;
const pickVoice = () => { thai = synth?.getVoices().find(v => /^th/i.test(v.lang)) || null; eng = synth?.getVoices().find(v => /^en/i.test(v.lang)) || null; }; if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }
function speak(t) { if (!synth || !S.voice) return; synth.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/\u2060/g, '')); u.lang = L('th-TH', 'en-GB'); const v = L(thai, eng); if (v) u.voice = v; u.rate = .95; synth.speak(u); }
let tipT = 0; function tip(t, ms = 5200) { $('tip').textContent = t; $('tip').hidden = false; clearTimeout(tipT); tipT = setTimeout(() => { $('tip').hidden = true; }, ms); }

/* ---------- เดินทีละช่วง ---------- */
// เลือกห้องแล้วแสดงเส้นทางบนแผนที่ก่อน ถ้ายังไม่รู้ว่ายืนตรงไหน แผนที่จะถามต่อเอง
function go(id) { if (S.known && pl(id) === pl(S.start)) { S.dest = id; S.steps = []; return arrive(); } Campus.open({ to: id }); }
// กดเริ่มนำทาง: มือถือเปิดกล้อง AR ทันที จอกว้างหรือคนที่เลือกทางเดินจำลองไว้ จะเห็นทางทีละขั้นก่อน
function launch(from, to, look) {
  if (!S.known || pl(from) !== S.start) { S.start = pl(from); S.known = S.manual = true; } // บอกจุดเริ่มเอง ไม่ได้ยืนหน้าป้าย
  plan(to); if (look) setTimeout(() => { if (S.view === 'plan' && $('more').getAttribute('aria-expanded') !== 'true') $('more').click(); }, 60);
  if (look || !S.steps.length || S.sim || !phone()) return;
  begin(); if (S.view === 'nav') startCam(); else S.ar = 'cam';
}
function begin(face) {
  const n = node(S.start), first = S.steps[0]; store.set('trip', { dest: S.dest, wheel: S.wheel, way: pack(), exp: Date.now() + HOLD });
  show('nav'); if (Scene.ok) Scene.stand(n, face ?? (first.kind === 'walk' ? first.h : n.door_heading)); step();
}
function step(silent = false) {
  const s = S.steps[S.idx]; if (S.idx) visit(S.dest); resetLeg(s); $('next').classList.remove('near'); if (!s) return arrive(); if (s.kind !== 'walk') return handover(s);
  const to = node(s.to), lastWalk = !S.steps.slice(S.idx + 1).length;
  $('turn').innerHTML = ic(s.turn); $('turn').style.background = tone(s); $('wp').style.setProperty('--c', tone(s)); const onLine = tone(s) === '#e6c71e' ? '#2d1736' : '#fff'; $('wp').style.setProperty('--ct', onLine); $('turn').style.color = onLine; $('wpNo').textContent = to.mark || ''; $('wpName').textContent = sh(to); $('wp').classList.toggle('goal', lastWalk); $('say').textContent = s.title; $('sub').textContent = s.sub;
  $('prog').innerHTML = S.steps.map((_, i) => `<i class="${i <= S.idx ? 'on' : ''}"></i>`).join('');
  $('next').textContent = S.real || !map.demo ? L('ถึงจุดนี้แล้ว ไปต่อ', "I'm here, next") : L('เดินไปจุดถัดไป', 'Walk to next point');
  const door = to.door_heading != null, src = to.checkpoint_img || (map.demo && Scene.ok ? door ? Scene.snap(to, to.door_heading, 1.15) : Scene.snap(to, s.h, 4) : '');
  $('shot').hidden = !src; if (src) $('shotImg').src = src; $('shotImg').alt = L(`จุดสังเกต ${to.name_th}`, `Landmark: ${nm(to)}`); $('shotCap').textContent = Lang.en ? `Look for ${to.mark ? `point\u00a0${to.mark}, ` : ''}${nm(to)} (${to.type === 'junction' ? to.short_th : to.name_th})` : Route.tie(`มองหา${to.mark ? `จุด\u00a0${to.mark} ` : ''}${to.type === 'junction' ? to.short_th : to.name_th}`);
  if (Scene.ok) { if (S.real && !S.photo) Scene.put(node(s.from).x, node(s.from).y, node(s.from).floor); const list = []; for (const w of S.steps.slice(S.idx)) { if (w.kind !== 'walk') break; list.push({ a: node(w.from), b: node(w.to), h: w.h, line: w.line, color: tone(w) }); } Scene.path(list); Scene.mark(to, tone(s)); Scene.aim(s.h, to, s.dist, lastWalk); }
  navMap(); if (!silent) speak(`${s.title} ${s.sub}`); stage();
  if (S.auto && !S.real) { clearTimeout(autoT); autoT = setTimeout(advance, 1900); }
}
function advance() {
  clearTimeout(autoT); const s = S.steps[S.idx]; if (!s || S.view !== 'nav' || Scene.busy) return;
  if (S.real || !Scene.ok) { settle(s); learn(s); S.idx++; if (Scene.ok && !gotTilt) Scene.stand(node(s.to), s.h); return step(); }
  $('next').disabled = true; Scene.walk(node(s.to), s.h, () => {
    $('next').disabled = false; S.idx++;
    const to = node(s.to), nx = S.steps[S.idx]; if ((!nx || nx.kind !== 'walk') && to.door_heading != null) { Scene.aim(to.door_heading, null, 0); Scene.turn(to.door_heading, () => setTimeout(step, 450)); } else step();
  }, 1);
}
function handover(s) {
  const a = node(s.from), b = node(s.to); visit(S.dest); S.start = b.id; S.idx++; S.ar = S.photo ? 'photo' : S.real ? 'cam' : null; // ข้ามชั้นแล้วกลับเข้าโหมดเดิม
  $('liftTitle').textContent = s.title; $('liftSub').textContent = s.sub; $('signName').textContent = b.name_th; $('signQr').innerHTML = qr(b.id);
  $('liftGo').textContent = map.demo ? L(`จำลองสแกนป้ายชั้น ${b.floor}`, `Simulate scan, Floor ${b.floor}`) : L('เปิดกล้องสแกนป้าย', 'Scan the sign');  bg('liftPic', a, a.door_heading, 1.1);
  speak(`${s.title} ${s.sub}`); show('lift'); if (S.auto) autoT = setTimeout(onFloor, 3200);
}
function onFloor() { clearTimeout(autoT); const n = node(S.start); S.steps = route(S.start, S.dest) || []; S.idx = 0; if (!S.steps.length) return S.start === S.dest ? arrive() : plan(S.dest); begin(Route.mod(n.door_heading + 180)); if (S.view === 'nav' && S.ar === 'cam') startCam(); else if (S.view === 'nav' && S.ar === 'photo') $('file').click(); S.ar = null; }
function arrive() {
  const d = node(S.dest); store.set('trip', null); visit(d.id); S.start = pl(d.id); bg('donePic', d, d.door_heading, 1.15); $('donePic').setAttribute('aria-label', L(`ภาพหน้า${d.name_th}`, `Picture of ${nm(d)}`));
  $('doneTitle').textContent = L(`ถึง${d.name_th}${/[\w)]$/.test(d.name_th) ? ' ' : ''}แล้ว`, `Arrived at ${nm(d)}`); $('doneSub').textContent = Lang.en ? `Thai sign: ${d.name_th}` : d.next ? 'ไปจุดบริการถัดไปได้เลย' : full(d);
  if (d.room_th && !d.lobby) $('doneSub').textContent = L(d.room_th, d.room_en || `Thai sign: ${d.name_th}`);
  if (d.at && d.lobby) { $('doneTitle').textContent = L(`ถึงชั้น\u00a0${d.floor} แล้ว`, `You are on Floor\u00a0${d.floor}`); $('doneSub').textContent = L(`${d.name_th}อยู่ชั้นนี้ ${d.room_th || ''} ดูป้ายหรือถามเจ้าหน้าที่`, `${nm(d)} is on this floor. ${d.room_en || ''} Follow the signs or ask staff.`); }
  $('nextStops').innerHTML = (d.next || []).map(id => `<button data-go="${id}">${ic(node(id).icon)}<span>${L('ไป', 'Go to ')}${esc(nm(node(id)))}</span></button>`).join('');
  const rise = d.up && d.up !== d.floor; if (rise) { const b = bld(d.building); $('doneTitle').textContent = L(`ถึง${b.name_th}แล้ว`, `Arrived at ${b.name_en}`).replace(/([\d\w])แล้ว/, '$1 แล้ว'); $('doneSub').textContent = (hasLift(d.building) ? L(`ขึ้นลิฟต์ไปชั้น\u00a0${d.up} ${d.name_th}อยู่ชั้นนั้น ${d.room_th || ''}`, `Take the lift to Floor\u00a0${d.up} for ${nm(d)}. ${d.room_en || ''}`) : L(`${d.name_th}อยู่ชั้น\u00a0${d.up} ${climb(d) ? 'ต้องขึ้นบันได' : 'ของตึกนี้'} ${d.room_th || ''}`, `${nm(d)} is on Floor\u00a0${d.up}${climb(d) ? ', by stairs only' : ' of this building'}. ${d.room_en || ''}`)).trim(); }
  speak(rise ? `${$('doneTitle').textContent} ${$('doneSub').textContent}` : L(`ถึง${d.name_th}แล้ว`, `You have arrived at ${nm(d)}`)); show('done');
}
function navMap() {
  const s = S.steps[S.idx], z = s.edges?.some(e => bld(node(e.from).building).walkway || bld(node(e.to).building).walkway) ? { b: map.buildings.find(b => b.walkway).id, f: 1 } : zone(node(s.from)); $('navMap').hidden = !S.showMap; $('shot').style.visibility = S.showMap ? 'hidden' : ''; if (S.showMap) maps($('navMap'), [z], { steps: S.steps.slice(S.idx), at: leg.low ? null : s.from, head: s.h, dest: S.dest, pos: S.real ? spotOf(s) : null });
  $('bMap').innerHTML = ic(S.showMap ? 'cube' : 'map') + (S.showMap ? L('ลูกศร', 'Arrow') : L('แผนที่', 'Map')); $('bVoice').innerHTML = ic(S.voice ? 'voice' : 'mute') + (S.voice ? L('เสียงเปิด', 'Sound on') : L('เสียงปิด', 'Sound off')); $('bCam').innerHTML = ic(S.real ? 'cube' : 'camera') + (S.real ? L('จำลอง', '3D') : L('กล้อง AR', 'Camera'));
  $('bCam').hidden = !map.demo && S.real; $('auto').textContent = S.photo ? L('ถ่ายรูปใหม่', 'New photo') : S.real ? L('ตั้งทิศใหม่', 'Re-align') : L('เดินอัตโนมัติ', 'Auto walk'); $('auto').setAttribute('aria-pressed', S.auto && !S.real);
}
function qr(id) {
  const base = map.qr_base ? map.qr_base.replace('{id}', id) : location.href.split(/[?#]/)[0] + `?openExternalBrowser=1#${id}`, q = qrcode(0, 'Q'); q.addData(base); q.make();
  const n = q.getModuleCount(); let d = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${L('QR ของป้าย', 'QR on the sign')}" shape-rendering="crispEdges"><path d="${d}" fill="#2d1736"/></svg>`;
}

/* ---------- รู้ว่าเดินถึงไหน: นับก้าว + ป้ายเลขจุด + หันเลี้ยว ---------- */
const leg = {}, seen = { id: null, at: 0 };
let onStep, tiltAt = 0, motionAt = 0;
function resetLeg(s, start = 0) {
  Object.assign(leg, { pg: start, n: 0, clean: !start, yaws: [], rejected: [], low: '', track: null, proposal: null });
  if (s?.kind === 'walk') leg.track = Sense.progress(s.dist, pace(), start);
  onStep = Sense.stepper(walked);
  $('uncertain').hidden = true;
  Scene.showDetail(true);
}
// รักษาคำเตือนเรื่องขั้นบันได ทางลาด และชั้น แต่ไม่อ้างระยะหรือเส้นที่ซ่อนอยู่
function confidence(reason) {
  const s = onWalk();
  if (!s || reason === leg.low) return;
  leg.low = reason;
  const message = reason === 'overrun' ? L('อาจเลยจุดเลี้ยว กรุณาตรวจทาง', 'You may have missed a turn. Check your route.') :
    reason === 'reroute' ? L('อาจเดินผิดทาง คิดทางใหม่แล้ว', 'Possible wrong turn. Route updated.') :
    reason === 'direction' ? L('ทิศยังไม่แน่ชัด กรุณาตั้งทิศใหม่', 'Direction unclear. Please re-align.') :
    L('ตำแหน่งไม่แน่ชัด กรุณายืนยันจุด', 'Location unclear. Confirm your position.');
  const low = !!reason;
  Scene.showDetail(!low);
  $('uncertain').hidden = !low;
  $('uncertain').textContent = low ? message : '';
  $('next').textContent = reason === 'reroute' ? L('ตรวจทางใหม่', 'Check new route') : low ? L('ยืนยันจุดที่อยู่', 'Confirm position') : L('ถึงจุดนี้แล้ว ไปต่อ', "I'm here, next");
  $('say').textContent = low ? L('มองหา', 'Look for ') + sh(node(s.to)) : s.title;
  const warning = s.title.match(/ มีบันได.*| (?:ขึ้น|ลง)ทางลาด.*|, (?:[0-9]+ steps|up the ramp|down the ramp).*/);
  $('sub').textContent = low ? (s.custom || s.sub.replace(/ตามเส้น[^ ]*บนจอ |Follow the .*?line on screen */,'').trim()) + (warning?.[0] || '') : s.sub;
  if (low) {
    leg.clean = false;
    leg.track.interrupt();
    $('tip').hidden = $('wp').hidden = true;
    $('next').classList.remove('near');
    speak(message);
  }
  if (S.showMap) navMap();
  stage();
}
function confirmPosition() {
  const s = onWalk();
  if (!s || !leg.low) return advance();
  if (leg.proposal) return reviewRoute(s, leg.proposal);
  pick(L('ตอนนี้อยู่จุดไหน', 'Where are you now?'), L('เลือกจุดที่เห็นอยู่ตรงหน้า', 'Choose the point you can see.'), [
    { t: L('ถึงจุดนี้แล้ว · ', 'Reached · ') + sh(node(s.to)), action: 'end' },
    { t: L('ยังอยู่ที่ · ', 'Still at · ') + sh(node(s.from)), action: 'start' },
    { t: L('เลือกจุดอื่นบนแผนที่', 'Choose another point on the map'), action: 'map' },
    { t: L('ยังไม่แน่ใจ ดูทางต่อ', 'Keep directions open') }
  ], o => {
    if (o.action === 'map') return Campus.open({ to: S.dest, ask: true });
    if (o.action === 'start') { step(); askTilt(); }
    if (o.action === 'end') {
      const needsTilt = leg.low === 'direction';
      advance();
      if (needsTilt && onWalk()) askTilt();
    }
  });
}
let stepLen = 0; const pace = () => stepLen ||= store.get('stepLen') || map.step_m || .6;
const spotOf = s => { const a = node(s.from), b = node(s.to), k = s.dist ? leg.pg / s.dist : 0; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
const onWalk = () => S.view === 'nav' && S.real && !S.photo && Scene.ok && S.steps[S.idx]?.kind === 'walk' ? S.steps[S.idx] : null;
function moveTo(m) { const s = onWalk(); if (!s) return; leg.pg = Math.max(0, Math.min(s.dist - .6, m)); const p = spotOf(s); Scene.put(p.x, p.y, node(s.from).floor); $('next').classList.toggle('near', !leg.low && leg.pg > s.dist - 2); if (S.showMap) navMap(); }
const onMotion = e => {
  const a = e.accelerationIncludingGravity;
  if (!a || ![a.x, a.y, a.z].every(Number.isFinite) || !onWalk() || S.wheel) return;
  motionAt = performance.now();
  if (!$('dCal').open && gotTilt && raw) onStep(a.x, a.y, a.z, e.timeStamp);
};
// เดินจบช่วงแล้วรู้ระยะจริง จึงปรับความยาวก้าวให้ตรงกับคนนั้น
function learn(s) { if (S.real && leg.clean && leg.n >= 8 && s.kind === 'walk' && Math.abs(s.dist / leg.n - pace()) < .15) { stepLen = Math.max(.35, Math.min(.85, (pace() + s.dist / leg.n) / 2)); store.set('stepLen', stepLen); } }
let ac = null; function chime() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); [660, 990].forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * .12; o.frequency.value = f; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.2, t + .02); v.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + .25); }); } catch {} navigator.vibrate?.(70); }
function reached(auto) { const s = onWalk(); if (!s) return; if (auto) leg.clean = false; const to = node(s.to); chime(); advance(); tip(L(`ถึงจุด ${to.mark || ''} ${to.short_th} แล้ว`, `Reached point ${to.mark || ''}, ${sh(to)}`), 2600); }
const toIn = text => { const k = map.resolve(text.split('#')[1]?.split('/')[1]); return node(k) ? k : null; }; // ปลายทางจาก QR ที่เจ้าหน้าที่โชว์
const idIn = text => [text.split('#')[1]?.split('/')[0], (text.match(/[?&]start=([\w-]+)/) || [])[1]].find(k => k && node(k));
/* ---------- ระบบที่ 1: สแกนป้ายจากในแอป ---------- */
let peek = null, waitLift = false, wantTo = null; // wantTo = รู้ปลายทางแล้ว เหลือสแกนป้ายบอกจุดเริ่ม
 const cvP = document.createElement('canvas');
function stopPeek() { peek?.getTracks().forEach(t => t.stop()); peek = null; $('eye').srcObject = null; }
const scanSay = (t, bad) => { $('scanSay').textContent = t; $('scan').classList.toggle('bad', !!bad); };
async function scanSign(forLift, to) {
  waitLift = forLift === true; wantTo = node(to) ? to : null; show('scan'); scanSay(L('ส่องกล้องไปที่ป้าย QR ใกล้ตัว', 'Point the camera at the nearest QR sign'));
  const no = () => { stopPeek(); scanSay(L('เปิดกล้องไม่ได้ ใช้แอปกล้องของเครื่องสแกนแทน หรือเลือกจากแผนที่', 'The camera did not open. Use your phone camera app, or choose on the map.'), true); }; if (noCam) return no();
  try {
    if (perm?.request) await Promise.race([perm.request(['camera']), new Promise(r => setTimeout(r, 30000))]).catch(() => {});
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }); if (S.view !== 'scan') return st.getTracks().forEach(t => t.stop());
    peek = st; $('eye').srcObject = st; await $('eye').play();
    while (peek === st) { const r = $('eye').videoWidth ? await Sense.readQr($('eye'), cvP).catch(() => null) : null; if (peek !== st) return; if (r) { const id = idIn(r.text), to = toIn(r.text); if (id || to) { if (/\/w$/.test(r.text)) S.wheel = true; return id ? found(id, to || undefined) : (chime(), stopPeek(), go(to)); } scanSay(L('QR นี้ไม่ใช่ป้ายนำทาง ลองป้ายที่เขียนว่า หลงทาง?', 'This QR is not a wayfinding sign. Look for the purple sign.')); } await new Promise(k => setTimeout(k, 250)); }
  } catch { if (S.view === 'scan') no(); }
}
function found(id, to = wantTo) { chime(); wantTo = null; S.start = id; S.known = true; S.manual = false; if (waitLift && S.dest && !to) return onFloor(); home(true); if (to && to !== id) go(to); }
// กล้องเห็นป้ายจุดไหน ก็ย้ายตำแหน่งไปจุดนั้น
function onSign(text, at) {
  const id = idIn(text), n = id && node(id); if (!n) return;
  if ($('dCal').open) { if (raw && n.id === S.steps[S.idx]?.from && n.sign_heading != null) { const h = Scene.view && Sense.wall(crop(at), Scene.view.fov, Scene.view.aspect, raw); if (h != null) { off = Route.diff(n.sign_heading, h); trust = true; orientNow(true); anchor(S.steps[S.idx], 0); $('dCal').close(); chime(); tip(L('เห็นป้ายแล้ว ตั้งทิศให้เรียบร้อย', 'Sign found. The arrow is aligned.'), 3000); } } return; }
  const big = c => Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) > .09; if (raw && n.sign_heading != null && Scene.view && big(crop(at))) { const h = Sense.wall(crop(at), Scene.view.fov, Scene.view.aspect, raw), d = h == null ? 0 : Route.diff(n.sign_heading, h + off); if (h != null) { off += d; trust = true; orientNow(true); } } // ทุกป้ายที่เห็นระหว่างทางตั้งทิศให้ใหม่ด้วย
  const s = onWalk(), now = Date.now(); if (!s || seen.id === id && now - seen.at < 8000) { if (seen.id === id) seen.at = now; return; } seen.id = id; seen.at = now;
  if (id === s.to) return reached(); if (id === s.from) return anchor(s, 0);
  const a = node(s.from), b = node(s.to), on = n.floor === a.floor && Math.abs(Math.hypot(n.x - a.x, n.y - a.y) + Math.hypot(n.x - b.x, n.y - b.y) - s.dist) < .5;
  if (on) { anchor(s, Math.hypot(n.x - a.x, n.y - a.y)); chime(); return tip(L(`ผ่านจุด ${n.mark || ''} ${n.short_th} มาถูกทางแล้ว`, `Passed point ${n.mark || ''}, ${sh(n)}. You are on track.`), 2600); }
  if (id === S.dest) { chime(); return arrive(); }
  const st = route(id, S.dest); if (!st) return; S.start = id; S.steps = st; S.idx = 0; chime(); step(); tip(L(`คุณอยู่ที่จุด ${n.mark || ''} ${n.short_th} เปลี่ยนเส้นทางให้แล้ว`, `You are at point ${n.mark || ''}, ${sh(n)}. Route updated.`), 5000);
}
// ภาพกล้องถูกครอปให้เต็มจอ แปลงพิกัดในวิดีโอเป็นพิกัดบนจอ
const view = () => { const v = $('cam'), W = v.clientWidth, H = v.clientHeight, k = Math.max(W / v.videoWidth, H / v.videoHeight); return { sw: W / k, sh: H / k, sx: (v.videoWidth - W / k) / 2, sy: (v.videoHeight - H / k) / 2, W, H }; };
const crop = at => { const v = $('cam'), c = view(); return at.map(([x, y]) => [(x * v.videoWidth - c.sx) / c.sw, (y * v.videoHeight - c.sy) / c.sh]); };
const cvQ = document.createElement('canvas'); let watching = 0;
async function watch() { // วนดูกล้องทุก 0.35 วินาที
  const me = ++watching; while (me === watching && stream) {
    try { const v = $('cam'); if (v.videoWidth && S.view === 'nav') { const r = await Sense.readQr(v, cvQ); if (me !== watching) return; if (r) onSign(r.text, r.at); } } catch {}
    await new Promise(r => setTimeout(r, 350));
  }
}
function anchor(s, at) {
  confidence('');
  resetLeg(s, at);
  leg.clean = false;
  moveTo(at);
}
// ตรวจข้อมูลขาดช่วงแยกจากลูปอ่านป้าย ไม่ใช้ค่าทิศค้างเพื่อเดินต่อ
function checkSensors() {
  if (!onWalk() || $('dCal').open) return;
  const now = performance.now();
  if (!raw || now - tiltAt > 3000) confidence('direction');
  else if (!S.wheel && now - motionAt > 3000 && !leg.low) confidence('position');
}
// ป้ายชื่อหมุดลอยบนจอ
function onWay(p) {
  const e = $('wp'); if (!p || leg.low || S.view !== 'nav' || S.showMap) { e.hidden = true; return; } e.hidden = false; e.classList.toggle('out', p.out);
  const m = p.out ? (p.side > 0 ? L('หันขวา', 'Turn right') : L('หันซ้าย', 'Turn left')) : p.far < 1 ? L('ถึงแล้ว', 'Here') : `${Math.round(p.far)} ${L('ม.', 'm')}`; if ($('wpFar').textContent !== m) $('wpFar').textContent = m; e.classList.toggle('right', p.out && p.side > 0);
  const hw = e.offsetWidth / 2 + 8, x = p.out ? (p.side > 0 ? p.w - hw : hw) : Math.max(hw, Math.min(p.w - hw, p.x)), y = p.out ? p.h * .4 : Math.max(168, Math.min(p.h * .5, p.y)); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
}

/* ---------- กล้องและทิศของเครื่องจริง ---------- */
let gotTilt = false, off = 0, raw = null, noCam = !navigator.mediaDevices?.getUserMedia, stream = null;
const q0 = new THREE.Quaternion(), qx = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), eu = new THREE.Euler(), Z = new THREE.Vector3(0, 0, 1), Yv = new THREE.Vector3(0, 1, 0), fv = new THREE.Vector3();
function onTilt(e) {
  if (![e.beta, e.alpha, e.gamma].every(Number.isFinite)) return; tiltAt = performance.now(); gotTilt = true; const r = Math.PI / 180, ang = (screen.orientation?.angle ?? window.orientation ?? 0) * r;
  raw = new THREE.Quaternion().setFromEuler(eu.set(e.beta * r, e.alpha * r, -e.gamma * r, 'YXZ')).multiply(qx).multiply(q0.setFromAxisAngle(Z, -ang));
  orientNow();
}
function orientNow(snap = false) {
  if (Scene.ok && raw) Scene.orient(q0.setFromAxisAngle(Yv, -off * Math.PI / 180).multiply(raw).clone(), snap);
}
// ทิศตั้งต้นมาจากป้าย (รู้ว่าป้ายติดผนังด้านไหน) แล้วใช้ไจโรหมุนตาม จึงไม่ต้องพึ่งเข็มทิศแม่เหล็กในอาคาร
function calibrate(h) { if (!raw) return; fv.set(0, 0, -1).applyQuaternion(raw); off = Route.diff(h, Math.atan2(fv.x, -fv.z) * 180 / Math.PI); }
const phone = () => innerWidth < 860 || matchMedia('(pointer: coarse)').matches;
async function startCam(again) {
  const s = S.steps[S.idx]; if (!s) return; clearTimeout(autoT); S.auto = false;
  if (noCam) return $('dAr').showModal();
  if (!again) store.set('back', { at: Date.now(), start: s.from, dest: S.dest, wheel: S.wheel, way: pack(), off: [...S.off] }); // บางเบราว์เซอร์โหลดหน้าใหม่หลังกดอนุญาต
  try {
    const motion = askMotion();
    if (perm?.request) await Promise.race([perm.request(['camera', 'motion']), new Promise(r => setTimeout(r, 30000))]).catch(() => {});
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); await motion; store.set('back', null);
    $('cam').srcObject = stream; $('cam').hidden = false; await $('cam').play(); S.real = true; trust = false; seen.id = null; motionAt = tiltAt = performance.now(); sensorTimer = setInterval(checkSensors, 500); addEventListener('deviceorientation', onTilt); addEventListener('devicemotion', onMotion); watch(); if (Scene.ok) Scene.real(true); step(); askTilt();
  } catch { stopCam(); setTimeout(() => { if (S.view === 'nav' && !S.real) $('dAr').showModal(); }, 900); }
}
const askMotion = () => Promise.all([window.DeviceOrientationEvent, window.DeviceMotionEvent].map(D => D?.requestPermission ? D.requestPermission().catch(() => {}) : null));
// กล้องสดใช้ไม่ได้ (เช่น เปิดในแอป): ถ่ายรูปทางเดินจริงแล้ววางลูกศรทับ
function usePhoto(file) {
  if (!file) return; stopCam(); const u = $('photo').src; $('photo').src = URL.createObjectURL(file); if (u) URL.revokeObjectURL(u); $('photo').hidden = false;
  S.real = S.photo = true; if (Scene.ok) Scene.real(true); const s = S.steps[S.idx], prev = S.steps[S.idx - 1]; if (Scene.ok) Scene.stand(node(s.from), prev?.kind === 'walk' ? prev.h : s.h); step(); tip(L('ลากบนรูปเพื่อหมุนลูกศรให้ตรงกับทางเดิน', 'Drag on the photo to line the arrow up with the corridor'), 6000);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && onWalk()) confidence('direction');
});
let sensorTimer;
function stopCam() { clearInterval(sensorTimer); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; watching++; if ($('dCal').open) $('dCal').close(); removeEventListener('deviceorientation', onTilt); removeEventListener('devicemotion', onMotion); gotTilt = false; raw = null; $('cam').hidden = $('photo').hidden = true; S.photo = false; if (S.real) { S.real = false; if (Scene.ok) { Scene.real(false); const s = S.steps[S.idx]; if (s?.kind === 'walk') Scene.stand(node(s.from), s.h); } } }
// ถามทิศจากของที่เห็นตรงหน้า ไม่ถามว่า "หันไปทางที่จะเดิน" เพราะคนหลงทางตอบไม่ได้ และตอบผิดแล้วลูกศรผิดทั้งเส้นทาง
function askTilt() {
  const s = S.steps[S.idx], n = node(s.from), door = n.door_heading != null && leg.pg < 3, sign = n.qr && S.idx === 0; let list, cross = false;
  if (door) { cross = true; list = [['f', 0, 'goUp', L('ข้างหน้า', 'In front')], ['l', 90, 'goLeft', L('ซ้ายมือ', 'On my left')], ['r', -90, 'goRight', L('ขวามือ', 'On my right')], ['b', 180, 'goDown', L('ข้างหลัง', 'Behind me')]].map(([k, d, i, t]) => ({ k, i, t, h: Route.mod(n.door_heading + d), side: Math.abs(d) === 90 })); }
  else {
    const near = {}; for (const { e, to, h } of g.adj[n.id]) if (e.kind === 'walk' && h != null && !(near[h]?.d <= e.distance_m)) near[h] = { h, d: e.distance_m, to: node(to) };
    list = Object.values(near).map(o => ({ h: o.h, n: sh(o.to), i: 'goUp', t: L(`หันไปทาง${sh(o.to)}`, `Facing ${sh(o.to)}`) })); if (list.length === 1) list.push({ h: Route.mod(list[0].h + 180), i: 'goDown', t: L(`หันหลังให้${list[0].n}`, `Back to ${list[0].n}`) });
  }
  pick(door ? L(`${sh(n)}อยู่ทางไหนของคุณ`, `Where is ${sh(n)}?`) : L('ตอนนี้หันหน้าไปทางไหน', 'Which way are you facing?'), L('ถือมือถือตั้งตรง หันตรงตามทางเดิน แล้วแตะ', 'Hold the phone upright, square to the corridor, then tap.') + (sign ? L(' หรือส่องป้าย QR ระบบตั้งให้เอง', ' Or point at the QR sign.') : ''), list, align, cross); $('dCal').classList.add('blind');
}
function pick(title, text, list, done, cross) {
  $('dCal').classList.remove('blind'); $('dCalT').textContent = Route.tie(title); $('calText').textContent = text; const b = $('calPick'); b.className = cross ? 'cross' : ''; b.innerHTML = list.map((o, i) => `${cross && o.k === 'r' ? `<span class="me">${ic('me')}</span>` : ''}<button data-k="${o.k || ''}" data-i="${i}">${o.i ? ic(o.i) : ''}<span>${esc(o.t)}</span></button>`).join('');
  b.onclick = e => { const o = list[e.target.closest('button')?.dataset.i]; if (o) { $('dCal').close(); done(o); } }; if (!$('dCal').open) $('dCal').showModal();
}
async function align({ h, side }) {
  if (!raw) { await askMotion(); await new Promise(r => setTimeout(r, 700)); } if (S.view !== 'nav') return;
  const s = S.steps[S.idx]; trust = false;
  // เห็นห้องอยู่ข้างตัว = ยืนอยู่ในทางเดินแล้ว ไม่ต้องบอกให้เดินออกจากห้องอีก
  if (side && S.idx === 0 && s.kind === 'walk' && s.dist <= 12 && S.steps[1]?.kind === 'walk' && Math.abs(Route.diff(s.h, node(s.from).door_heading)) > 135) { const st = route(s.to, S.dest); if (st?.[0]?.h === S.steps[1].h) { S.start = s.to; S.steps = st; step(); } }
  if (raw && performance.now() - tiltAt < 3000) { calibrate(h); orientNow(true); leg.yaws = []; leg.rejected = []; if (leg.low === 'direction') confidence('position'); tip(L('ถ้าลูกศรยังไม่ตรงทาง ลากบนจอเพื่อหมุนได้', 'If the arrow is still off, drag on the screen to turn it.'), 5000); }
  else { confidence('direction'); if (Scene.ok) Scene.stand(node(S.steps[S.idx].from), h); tip(L('เครื่องนี้ไม่ส่งค่าทิศมา ลากบนจอเพื่อหมุนลูกศรให้ตรงกับทางเดิน', 'This phone gives no direction. Drag on the screen to line the arrow up.'), 9000); }
}
// ทิศโทรศัพท์เป็นเพียงหลักฐานประกอบเมื่อก้าวต่อเนื่องและทิศนิ่ง
let trust = false; // true = ทิศมาจากการสแกนป้าย
const rawYaw = () => { fv.set(0, 0, -1).applyQuaternion(raw); return Math.atan2(fv.x, -fv.z) * 180 / Math.PI; };
function mean(a) { let x = 0, y = 0; for (const v of a) { x += Math.sin(v * Math.PI / 180); y += Math.cos(v * Math.PI / 180); } return { h: Math.atan2(x, y) * 180 / Math.PI, r: a.length ? Math.hypot(x, y) / a.length : 0 }; }
// เดินผ่านแยกกลางคำสั่งได้ เพราะ Route.steps รวมหลายเส้นตรงไว้ด้วยกัน
// พิจารณาเฉพาะแขนงเดียวที่เข้ากับทั้งระยะและทิศ ห้ามเดาชั้น หรือข้ามทางปิด
function branchAt(s, distance, heading, endOnly = false) {
  const matches = [], blocked = closed(), planned = new Set(s.edges);
  const next = S.steps[S.idx + 1];
  if (next?.kind === 'walk') planned.add(next.edges[0]);
  let at = s.from, along = 0;
  for (const e of s.edges) {
    at = e.from === at ? e.to : e.from;
    along += e.distance_m;
    if ((endOnly && at !== s.to) || Math.abs(distance - along) > Math.min(2.5, along * .18) ||
        node(at).floor !== node(s.from).floor || node(at).gone) continue;
    for (const x of g.adj[at]) {
      if (planned.has(x.e) || x.e.kind !== 'walk' || x.h == null ||
          Math.abs(Route.diff(x.h, heading)) > 24) continue;
      matches.push({ from: at, ...x });
    }
  }
  if (matches.length !== 1) return null;
  const x = matches[0], e = x.e;
  if (Math.abs(Route.diff(x.h, heading)) > 15 || e.closed || blocked.has(e.id) ||
      e.staff || e.ramp || e.step || e.quiet || e.check || e.against || e.cost_m > e.distance_m ||
      node(x.to).gone || node(x.to).floor !== node(x.from).floor ||
      S.wheel && !e.wheelchair_ok) return null;
  return x;
}
function divert(s, distance, heading, walkedM) {
  const x = branchAt(s, distance, heading, distance === s.dist);
  if (!x || walkedM > x.e.distance_m || walkedM < 2 || x.to === pl(S.dest)) return false;
  // ถ้าเส้นใหม่ย้อนกลับบนแขนงเดิม ให้เริ่มกลางเส้นตามระยะที่เดินเลยมา
  // ไม่ย้ายผู้ใช้ไปสุดทางหรือประกาศว่าถึงปลายทางจากก้าวอย่างเดียว
  const target = pl(S.dest);
  const tail = rest(x.to, target) || Route.find(g, x.to, target, { wheel: S.wheel, closed: closed() });
  if (!tail?.length) return false;
  const reverse = tail[0].to === x.from && tail[0].e === x.e;
  const path = reverse ? tail : [x, ...tail];
  if (!reverse && tail.some(p => p.to === x.from)) return false;
  const previous = { steps: S.steps, idx: S.idx, start: S.start, pg: leg.pg, kept };
  const start = reverse ? x.e.distance_m - walkedM : walkedM;
  S.steps = Route.steps(g, path);
  S.idx = 0;
  S.start = path[0].from;
  step(true);
  anchor(S.steps[0], start);
  leg.proposal = { previous, x, path };
  confidence('reroute');
  navigator.vibrate?.(70);
  return true;
}
function reviewRoute(s, proposal) {
  const { previous, x } = proposal;
  pick(L('ตรวจทางใหม่', 'Check new route'),
    L('คุณเดินจาก' + sh(node(x.from)) + ' ไปทาง' + sh(node(x.to)) + ' ใช่ไหม',
      'Did you walk from ' + sh(node(x.from)) + ' toward ' + sh(node(x.to)) + '?'), [
      { t: L('ใช่ ใช้ทางใหม่', 'Yes, use new route'), action: 'accept' },
      { t: L('ยังอยู่ทางเดิม', 'Still on original route'), action: 'undo' },
      { t: L('เลือกจุดอื่นบนแผนที่', 'Choose another point on the map'), action: 'map' }
    ], o => {
      if (onWalk() !== s || leg.proposal !== proposal) return;
      if (o.action === 'map') { keep(previous.kept); return Campus.open({ to: S.dest, ask: true }); }
      if (o.action === 'undo') {
        S.steps = previous.steps; S.idx = previous.idx; S.start = previous.start;
        keep(previous.kept); step(true); anchor(S.steps[S.idx], previous.pg);
        confidence('direction'); return;
      }
      const blocked = closed();
      if (proposal.path.some(p => p.e.closed || p.e.staff || blocked.has(p.e.id) || S.wheel && !p.e.wheelchair_ok)) {
        return Campus.open({ to: S.dest, ask: true });
      }
      keep(proposal.path);
      leg.proposal = null;
      // ไม่บันทึกจุดที่อนุมานจากเซนเซอร์ลง trip และไม่คืนทางเก่าเมื่อเปิดจากป้าย
      const trip = store.get('trip');
      if (trip?.way) store.set('trip', { ...trip, way: null });
      confidence('');
      const warning = s.title.match(/ มีบันได.*| (?:ขึ้น|ลง)ทางลาด.*|, (?:[0-9]+ steps|up the ramp|down the ramp).*/);
      const text = L('ตามลูกศรไปทาง', 'Follow the arrow toward ') + sh(node(s.to)) + (warning?.[0] || '');
      $('say').textContent = text;
      speak(text + ' ' + s.sub);
    });
}
function walked(k) {
  const s = onWalk(), nx = S.steps[S.idx + 1];
  if (!s || !raw || S.wheel || $('dCal').open || (leg.low && leg.low !== 'overrun') || document.hidden) return;
  if (performance.now() - tiltAt > 3000) return confidence('direction');
  const y = rawYaw(), h = y + off, d = Route.diff(s.h, h);
  if (leg.low === 'overrun' && Math.abs(d) > 15) return confidence('position');
  const atTurn = nx?.kind === 'walk' && Math.abs(Route.diff(nx.h, s.h)) >= 45 &&
    Math.abs(Route.diff(nx.h, h)) < 25 && Math.abs(d) > 35;
  if (atTurn) {
    const carry = leg.track.turn(k);
    if (carry) {
      reached(true);
      if (onWalk() === nx) {
        leg.clean = false;
        leg.n = carry.count;
        leg.track = Sense.progress(nx.dist, carry.pace);
        const result = leg.track.forward(carry.count);
        if (result.uncertain) confidence('position');
        else moveTo(result.position);
      }
      return;
    }
  } else leg.track.interrupt();

  // ไม่ให้การมองข้างทางหรือหันกลับมาดึงทิศลูกศรและระยะให้ตามไปด้วย
  if (Math.abs(d) > 35) {
    if (k > 1) leg.rejected = []; // เริ่มชุดก้าวใหม่หลังหยุดพัก
    for (let i = 0; i < k; i++) leg.rejected.push(y);
    if (leg.rejected.length < 6) return;
    const missed = mean(leg.rejected);
    const approach = mean(leg.yaws.slice(-6));
    const angle = Math.abs(Route.diff(missed.h + off, s.h));
    if (leg.yaws.length >= 5 && approach.r >= .98 && missed.r >= .98 &&
        Math.abs(Route.diff(approach.h + off, s.h)) <= 18 && angle >= 50 && angle <= 135 &&
        divert(s, leg.pg, missed.h + off, leg.rejected.length * pace())) return;
    confidence('direction');
    navigator.vibrate?.(70);
    const options = [{ t: L('ยืนยันจุดที่อยู่', 'Confirm position'), action: 'point' },
      { t: L('ตั้งทิศใหม่', 'Re-align'), action: 'align' }];
    if (!trust && missed.r >= .96) options.unshift({ t: L('มาถูกทางแล้ว ปรับลูกศร', 'I am on the right way, fix the arrow'), action: 'fix' });
    pick(L('ทิศที่เดินไม่ตรงกับลูกศร', 'Direction differs from the arrow'),
      L('หยุดเดินก่อน แล้วเลือกวิธีตรวจสอบ', 'Please stop before checking.'), options, o => {
        if (o.action === 'point') return confirmPosition();
        if (o.action === 'align') return askTilt();
        off = Route.diff(s.h, missed.h);
        orientNow(true);
        leg.yaws = [];
        const result = leg.track.forward(leg.rejected.length);
        leg.rejected = [];
        confidence(result.uncertain ? 'position' : '');
        moveTo(result.position);
      });
    return;
  }

  leg.rejected = [];
  for (let i = 0; i < k; i++) leg.yaws.push(y);
  const m = mean(leg.yaws.slice(-6));
  if (leg.yaws.length >= 6 && m.r < .9) return confidence('direction');
  if (!trust && leg.yaws.length >= 4 && m.r >= .98 && leg.pg < s.dist - 2) {
    const drift = Route.diff(s.h, m.h + off);
    if (Math.abs(drift) <= 25) { off += Math.max(-2, Math.min(2, drift * .12)); orientNow(); }
  }
  leg.n += k;
  const result = leg.track.forward(k);
  if (!result.uncertain) return moveTo(result.position);
  // เดินตรงเลยจุดเลี้ยว ต้องพบทางตรงต่อจริงและทิศนิ่งต่อเนื่อง
  const past = result.position - s.dist;
  if (past > 1 && nx?.kind === 'walk' && Math.abs(Route.diff(nx.h, s.h)) >= 50 &&
      m.r >= .98 && Math.abs(Route.diff(m.h + off, s.h)) <= 15 &&
      branchAt(s, s.dist, m.h + off, true)) {
    if (past < 6 * pace()) return confidence('overrun');
    if (divert(s, s.dist, m.h + off, past)) return;
  }
  confidence('position');
}
function settle(s) {
  if (trust || !raw || leg.low || s.kind !== 'walk') return;
  const a = leg.yaws.slice(1, -1), m = mean(a);
  if (a.length < 4 || m.r < .96) return;
  const d = Route.diff(s.h, m.h + off);
  if (Math.abs(d) >= 3 && Math.abs(d) <= 25) { off += d; orientNow(); }
}

/* ---------- แผงจอกว้าง ---------- */
function stage() {
  if (!map) return; const s = S.steps[S.idx], going = S.dest && S.steps.length, at = S.view === 'nav' && s ? s.from : S.start;
  const hb = bld(node(at).building), left = S.view === 'done' || !going ? [] : routeZones(S.view === 'nav' ? S.steps.slice(S.idx) : S.steps);
  maps($('bigMap'), left.length ? left : hb.walkway ? [{ b: hb.id, f: 1 }] : floorsOf(hb).map(f => ({ b: hb.id, f })), { steps: S.view === 'done' ? [] : S.view === 'nav' ? S.steps.slice(S.idx) : S.steps, at, dest: S.dest, head: S.view === 'nav' && s?.kind === 'walk' ? s.h : null, same: !left.length });
  $('stSteps').innerHTML = going && S.view !== 'done' ? S.steps.map((x, i) => `<li class="${S.view === 'nav' && i < S.idx ? 'past' : S.view === 'nav' && i === S.idx ? 'on' : ''}">${ic(x.turn)}<span>${esc(x.title)}<small>${esc(x.sub)}</small></span></li>`).join('') : '';
  $('stSteps').hidden = !$('stSteps').innerHTML;
  $('stTitle').textContent = !going ? L('เลือกปลายทางบนมือถือด้านซ้าย', 'Choose a room on the phone at left') : S.view === 'done' ? L(`ถึง${node(S.dest).name_th}แล้ว`, `Arrived at ${nm(node(S.dest))}`) : L(`${node(at).name_th} ไป${node(S.dest).name_th}`, `${nm(node(at))} to ${nm(node(S.dest))}`);
  $('stSub').textContent = !going ? L(`${map.draft ? 'ฉบับร่าง' : 'ผังสมมติ'} ${map.nodes.filter(n => n.qr).length} ป้าย เส้นทางคำนวณในเครื่องผู้ใช้`, `Sample map with ${map.nodes.filter(n => n.qr).length} signs. Routes are worked out on the phone.`) : S.view === 'done' ? L(map.draft ? 'ฉบับร่าง' : 'ผังสมมติ', map.draft ? 'Draft map' : 'Sample map') : L(`เหลือ ${Route.total(S.steps.slice(S.view === 'nav' ? S.idx : 0))} เมตร ${S.wheel ? 'โหมดรถเข็น' : 'เดินปกติ'} ${map.draft ? 'ฉบับร่าง' : 'ผังสมมติ'}`, `${Route.total(S.steps.slice(S.view === 'nav' ? S.idx : 0))} m left, ${S.wheel ? 'wheelchair route' : 'on foot'}. Sample map.`);
  document.querySelectorAll('[data-close]').forEach(b => b.setAttribute('aria-checked', S.off.has(b.dataset.close)));
}
function toggleClose(k) {
  S.off.has(k) ? S.off.delete(k) : S.off.add(k);
  if (S.view === 'campus') Campus.back(); else if (S.view === 'plan') plan(S.dest);
  else if (S.view === 'nav' && !Scene.busy) { const at = S.steps[S.idx].from, st = route(at, S.dest); S.start = at; if (!st) return plan(S.dest); if (st.map(s => s.title).slice(1).join() !== S.steps.slice(S.idx + 1).map(s => s.title).join() || st.length !== S.steps.length - S.idx) { S.steps = st; S.idx = 0; step(); tip(L('ทางเดิมปิด เปลี่ยนเส้นทางให้แล้ว', 'That way is closed. Route updated.')); } }
  stage();
}

/* ---------- ปุ่ม ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) go(b.dataset.go); else if (b.dataset.close) toggleClose(b.dataset.close); else if ('x' in b.dataset) { const d = b.closest('dialog'); d.close(); if (d.id === 'dAr') S.sim = true; }
  else if (b.dataset.sign) { S.start = b.dataset.sign; S.known = true; S.manual = false; $('dScan').close(); clearTimeout(autoT); home(true); }
});
$('openScan').onclick = $('stScan').onclick = () => $('dScan').showModal(); $('openDemo').onclick = () => $('dDemo').showModal();
$('planBack').innerHTML = ic('prev'); $('planBack').onclick = () => Campus.open({ from: S.start, to: S.dest }); $('start').onclick = () => { S.sim = true; begin(); }; $('startAr').onclick = () => { S.sim = false; begin(); if (S.view === 'nav') startCam(); }; $('next').onclick = confirmPosition; $('quit').onclick = () => { synth?.cancel(); store.set('trip', null); S.auto = false; S.start = S.steps[S.idx]?.from || S.start; home(); };
$('bLang').onclick = () => { Lang.set(Lang.en ? 'th' : 'en'); paintTheme(); signs(); home(); };
const dark = () => getComputedStyle(document.body).colorScheme === 'dark' || (getComputedStyle(document.body).colorScheme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
const paintTheme = () => { const d = dark(); $('bTheme').innerHTML = ic(d ? 'sun' : 'moon'); $('bTheme').setAttribute('aria-label', d ? L('เปลี่ยนเป็นโหมดสว่าง', 'Switch to light mode') : L('เปลี่ยนเป็นโหมดมืด', 'Switch to dark mode')); };
$('bTheme').onclick = () => { const v = dark() ? 'light' : 'dark'; document.documentElement.dataset.theme = v; try { localStorage.setItem('ui.theme', v); } catch {} paintTheme(); Campus.paint(); }; paintTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { paintTheme(); Campus.paint(); });
$('doneHome').onclick = () => home(); $('liftSkip').onclick = onFloor; $('liftGo').onclick = () => map.demo ? onFloor() : scanSign(true);
$('scanMap').onclick = () => { const to = waitLift ? S.dest : wantTo; to ? Campus.open({ to, ask: true }) : home(); }; $('scanBack').onclick = () => waitLift ? show('lift') : wantTo ? Campus.open({ to: wantTo }) : home();
$('bMap').onclick = () => { S.showMap = !S.showMap; navMap(); }; $('bVoice').onclick = () => { S.voice = !S.voice; if (!S.voice) synth?.cancel(); navMap(); if (S.voice) { const s = S.steps[S.idx]; speak([$('uncertain').hidden ? '' : $('uncertain').textContent, $('say').textContent, $('sub').textContent].join(' ')); if (synth && !L(thai, eng) && synth.getVoices().length) tip(L('เครื่องนี้ยังไม่มีเสียงภาษาไทย ติดตั้งได้ในการตั้งค่าเครื่อง', 'This phone has no English voice. You can add one in its settings.')); } };
$('bCam').onclick = () => { S.sim = S.real; if (S.real) { stopCam(); step(); } else startCam(); };
$('auto').onclick = () => { if (S.photo) return $('file').click(); if (S.real) return askTilt(); S.auto = !S.auto; navMap(); if (S.auto) advance(); else clearTimeout(autoT); };
$('arPhoto').onclick = () => { $('dAr').close(); $('file').click(); }; $('file').onchange = e => { usePhoto(e.target.files[0]); e.target.value = ''; };
$('arCopy').onclick = async () => { const link = map.qr_base ? map.qr_base.split('#')[0] : location.href; $('arLink').textContent = link; $('arLink').hidden = false; try { await navigator.clipboard.writeText(link); $('arCopy').textContent = L('คัดลอกแล้ว วางใน Chrome ได้เลย', 'Copied. Paste it in Chrome.'); } catch { $('arCopy').textContent = L('กดค้างที่ลิงก์ด้านล่างเพื่อคัดลอก', 'Press and hold the link below to copy'); } };
$('resumeGo').onclick = () => { const t = store.get('trip'); if (!t) return home(); S.wheel = !!t.wheel; unpack(t.way); launch(S.start, t.dest); };
{ let p = null; const c = $('gl'); c.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!p || Scene.busy) return; if (gotTilt) { off += (p[0] - e.clientX) * .25; p = [e.clientX, e.clientY]; return; } Scene.look((p[0] - e.clientX) * .28, (e.clientY - p[1]) * .18); p = [e.clientX, e.clientY]; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { p = null; }); }

/* ---------- เริ่มทำงาน ---------- */
const signs = () => { $('signs').innerHTML = map.nodes.filter(n => n.qr).map(n => `<button data-sign="${n.id}">${esc(nm(n))}<small>${esc(full(n))}</small></button>`).join(''); };
async function boot() {
  const raw = await (await fetch('map.json')).json(); map = Moves.apply(raw, Moves.today(), false); g = Route.index(map);
  try { await Promise.race([Promise.all(['700 20px "Plex Thai"', '600 20px "Plex Thai"'].map(f => document.fonts.load(f, 'กA'))), new Promise(r => setTimeout(r, 2500))]); } catch {}
  try { Scene.init($('gl'), map, g); Scene.ok = true; Scene.onWay = onWay; } catch { Scene.ok = false; S.showMap = true; }
  const q = new URLSearchParams(location.search), [tag, tagTo, tagWheel] = decodeURIComponent(location.hash.slice(1)).split('/'), id = q.get('start') || tag; /* #จุดเริ่ม/ปลายทาง/w ส่วนหลัง # ไม่ถูกส่งไปเซิร์ฟเวอร์ */ const bk = store.get('back'), back = bk && Date.now() - bk.at < 90000 ? bk : null; store.set('back', null);
  S.start = node(id) ? id : map.default_start; S.known = !!node(id); $('homeTools').hidden = !map.demo; $('lab').hidden = !!window.claude;
  document.body.classList.toggle('realmap', !!map.draft); Moves.start(raw, () => { map = Moves.view(); g = Route.index(map); keep(); if (Scene.ok) Scene.swap(map, g); if (!node(S.start)) S.start = map.default_start; signs(); /^(desk|pass)$/.test(S.view) ? Desk.open() : home(); });
  signs(); if (tag === 'staff') return home(), Moves.open(); if (tag === 'desk' || !location.hash && !location.search && Desk.on) return home(), Desk.open(); // เครื่องที่เปิดโหมดเจ้าหน้าที่ค้างไว้ เปิดใหม่ก็ยังอยู่โหมดเดิม
  if (tagWheel === 'w') S.wheel = true; home(true); const to = map.resolve(q.get('dest') || tagTo); if (back && node(back.start) && node(back.dest)) { S.start = back.start; S.known = true; S.wheel = back.wheel; S.off = new Set(back.off); unpack(back.way); plan(back.dest); begin(); startCam(true); } else if (node(to) && to !== (S.known && S.start)) go(to);
  addEventListener('hashchange', () => { const [h, dst] = decodeURIComponent(location.hash.slice(1)).split('/'), to = map.resolve(dst); if (h === 'staff') return Moves.open(); if (h === 'desk') return Desk.open(); if (!h && node(to)) return go(to); if (node(h)) { S.start = h; S.known = true; S.manual = false; home(true); if (node(to) && to !== h) go(to); } });
}
if (window.claude?.use) claude.use('permissions').then(async p => { perm = p; try { if (await p?.state?.('camera') === 'unavailable') noCam = true; } catch {} }).catch(() => {});
window.app = { recent, visit, reach(id) { S.dest = id; S.steps = []; S.known = true; arrive(); }, forget() { store.set('recent', null); }, launch, notes, tie, rough, climb, shutNow, speedOf, pl, floorsOf, mapSvg, maps, routeZones, S, node, go, ic, nm, sh, fl, full, bld, show, route, ways, can, keep, speed, tone, ftone, zoneName, tip, scanSign, found, get map() { return map; }, speak, plan, begin, advance, home, toggleClose, Scene, Route };
boot().catch(() => { document.body.dataset.ready = 1; $('xMsg').insertAdjacentHTML('afterbegin', `<p class="glass" id="bootErr">${L('โหลดแผนที่ไม่สำเร็จ กรุณาลองใหม่ หรือโทรสอบถาม 054-719000', 'The map did not load. Try again, or call 054-719000.')}</p>`); });
if ('serviceWorker' in navigator && !window.claude) {
  const had = navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {}); // เช็กรุ่นใหม่ทุกครั้งที่เปิด ไม่รอเบราว์เซอร์
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && Campus.idle) location.reload(); }); // มีรุ่นใหม่ โหลดให้เองเมื่ออยู่หน้าแรก
}
}
````

## draft/tests/ar-sim.js

````js
// จำลองเซนเซอร์มือถือซ้ำเหตุการณ์จริงหน้าห้องผ่าตัด 31 ธ.ค. 2569 (เปิด draft/run.sh ค้างไว้ก่อน แล้ว npm i playwright)
const assert = require('node:assert/strict');
require('./gps-field.js').checks();
require('./survey.js').checks();
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const c=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2,hasTouch:true,isMobile:true,permissions:['camera']});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
async function open(a,d,choice=0){await p.goto('http://localhost:8140/?r='+Math.random(),{waitUntil:'load'});await p.waitForFunction(()=>window.app?.map);await p.waitForTimeout(1500);
 await p.evaluate(() => {
   window.T = 0; window.base = 137; window.go = true;
   window.rotate = () => dispatchEvent(new DeviceOrientationEvent('deviceorientation', {
     alpha: ((base - T) % 360 + 360) % 360, beta: 90, gamma: 0
   }));
   window.steadyMotion = () => dispatchEvent(new DeviceMotionEvent('devicemotion', {
     accelerationIncludingGravity: { x: 0, y: 9.8, z: 0 }, interval: 50
   }));
   setInterval(() => { if (go) { rotate(); steadyMotion(); } }, 50);
 });
 await p.evaluate(([a,d,choice])=>{const A=app;A.keep(A.ways(a,d)[choice].path);A.S.start=a;A.S.known=true;A.S.manual=true;A.S.sim=true;A.plan(d);A.S.sim=false;},[a,d,choice]);await p.evaluate(()=>document.getElementById('startAr').click());await p.waitForFunction(()=>document.getElementById('dCal').open,null,{timeout:30000});await p.waitForTimeout(400)}
const st=()=>p.evaluate(()=>{const s=app.S.steps[app.S.idx];return{idx:app.S.idx,leg:s?.from+'>'+s?.to,want:s?.h,dist:s?.dist,cam:Math.round(((app.Scene.view.h%360)+360)%360),true:T,pos:[app.Scene.pose.x,app.Scene.pose.z].map(v=>+v.toFixed(1)),dlg:document.getElementById('dCal').open&&document.getElementById('dCalT').textContent,opts:[...document.querySelectorAll('#calPick button')].map(b=>b.textContent.trim()).join('|')}});
const tap = async t => {
  await p.evaluate(t => {
    // ส่งตัวอย่างล่าสุดก่อนยืนยันทิศ แม้เฟรมกล้องทำให้ timer มาช้า
    if (go) { rotate(); steadyMotion(); }
    const button = [...document.querySelectorAll('#calPick button')].find(b => b.textContent.includes(t));
    if (!button || !document.getElementById('dCal').open) throw Error('Missing choice: ' + t);
    button.click();
  }, t);
  await p.waitForTimeout(900);
};
// ส่งตัวอย่างครบทุกก้าวแม้การวาด WebGL จะช้ากว่าเซ็นเซอร์
const walk=async ms=>{await stride(Math.round(ms * .0017), await p.evaluate(()=>T)); await p.waitForTimeout(500)};
const turn=async t=>{await p.evaluate(t=>{T=t},t);await p.waitForTimeout(1200)};
// A เหตุการณ์จริง: ยืนในทางเดินหน้า OR หันไปทางกระถางต้นไม้ (เหนือ) ห้องอยู่ซ้าย
await open('O3-OR','V3-URO');await turn(0);console.log('A0',await st());await p.screenshot({path:'/tmp/ar0.png'});await tap('ซ้ายมือ');console.log('A1',await st());await p.screenshot({path:'/tmp/ar1.png'});await walk(6000);console.log('A2 เดินเหนือ',await st());assert.ok((await st()).pos[1] < (await p.evaluate(()=>app.node('N3-O').y)) - 4);await p.evaluate(()=>document.getElementById('next').click());await p.waitForTimeout(700);await turn(90);console.log('A3 เลี้ยวขวาขึ้นทางลาด',await st());await p.screenshot({path:'/tmp/ar2.png'});
// B ตอบผิด แล้วเดินไปตามทางจริง
await open('O3-OR','V3-URO');await turn(0);await tap('ซ้ายมือ');await p.evaluate(()=>{base+=80});await p.waitForTimeout(900);console.log('B1 ทิศเพี้ยน 80',await st());await walk(6000);console.log('B2',await st());await p.screenshot({path:'/tmp/ar3.png'});assert.ok((await st()).dlg);await tap('มาถูกทาง');console.log('B3',await st());
// C เพี้ยน 40 องศา เดินจบช่วงแล้วกดถึงจุดนี้
await open('O3-OR','V3-URO');await turn(0);await tap('ซ้ายมือ');await p.evaluate(()=>{base+=40});await walk(7000);console.log('C1',await st());if((await st()).dlg)await tap('มาถูกทาง');await p.evaluate(()=>document.getElementById('next').click());await p.waitForTimeout(900);console.log('C2',await st());
// D เริ่มที่ทางแยก
await open('N3-Y','V3-URO');await turn(90);console.log('D0',await st());await p.screenshot({path:'/tmp/ar4.png'});
// E เลี้ยวแล้วแต่แผนที่ยาวกว่าจริง
await open('O3-OR','V3-URO');await turn(0);await tap('ซ้ายมือ');await walk(2500);await turn(90);await walk(5500);console.log('E',await st());assert.equal((await st()).idx,0,'ยังไม่ถึงทางแยก');await p.screenshot({path:'/tmp/ar5.png'});
// ก้าวที่กำหนดเวลาจากข้อมูลจำลอง ไม่ขึ้นกับความเร็วการวาดภาพของเครื่องทดสอบ
async function stride(n, heading) {
  await p.evaluate(([n, h]) => {
    window.T = h; rotate();
    window.simClock ??= performance.now() + 2500;
    for (let i = 0; i < n * 12; i++) {
      const e = new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: {
        x: 0, y: 9.8 + 3 * Math.sin(i * Math.PI / 6), z: 0 }, interval: 50 });
      Object.defineProperty(e, 'timeStamp', { value: simClock += 50 });
      dispatchEvent(e);
    }
  }, [n, heading]);
}
async function corridor() {
  await open('O3-OR','V3-URO'); await tap('ซ้ายมือ');
  assert.equal((await st()).leg, 'N3-O>N3-Y');
}
async function guidance() {
  await p.waitForTimeout(300);
  return p.evaluate(() => ({
    low: !document.getElementById('uncertain').hidden,
    pin: !document.getElementById('wp').hidden,
    detail: app.Scene.view.detail,
    text: document.getElementById('say').textContent
  }));
}
// F มองทางขวาขณะหยุดอยู่ใกล้แยก ต้องไม่ข้ามจุดเอง
await corridor(); await stride(24, 0); await stride(0, 90); await p.waitForTimeout(2200);
assert.equal((await st()).idx, 0, 'หันมือถืออย่างเดียวไม่ใช่การเลี้ยว');
await stride(3, 90);
assert.equal((await st()).leg, 'N3-Y>Y3-J', 'ต้องเดินต่อในทิศใหม่จึงจะข้ามแยก');
assert.ok((await st()).pos[0] > await p.evaluate(()=>app.node('N3-Y').x), 'เก็บระยะหลังเลี้ยว');
console.log('ok F stationary turn, then walk');
// G ทิศเพี้ยนตั้งแต่เริ่ม ต้องไม่เพิ่มระยะจนกว่าจะยืนยัน
await corridor(); const origin = (await st()).pos;
await stride(6, 80);
assert.deepEqual((await st()).pos, origin);
assert.ok((await st()).dlg, JSON.stringify(await guidance()));
let ui = await guidance();
assert.ok(ui.low && !ui.detail && !ui.pin && !/เมตร/.test(ui.text));
await tap('มาถูกทาง'); assert.ok(!(await guidance()).low);
await p.waitForFunction(() => Math.abs(app.Scene.view.h) < 8, null, {timeout: 8000});
console.log('ok G conflicting heading and recovery');
// H เดินเลยระยะในแผนที่โดยไม่เลี้ยว ต้องให้ยืนยัน ไม่เลื่อนไปช่วงถัดไปเอง
await corridor(); await stride(36, 0); ui = await guidance();
assert.ok(ui.low && !ui.detail && !ui.pin); assert.equal((await st()).idx,0);
for (const width of [360, 430]) {
  await p.setViewportSize({ width, height: 700 });
  const hud = await p.evaluate(() => {
    const get = id => document.getElementById(id).getBoundingClientRect();
    const note = document.getElementById('uncertain');
    return { fits: note.scrollWidth <= note.clientWidth, size: parseFloat(getComputedStyle(note).fontSize),
      tap: get('next').height, clear: get('top').bottom < 350 && get('foot').top > 350 };
  });
  assert.ok(hud.fits && hud.size >= 16 && hud.tap >= 48 && hud.clear, JSON.stringify(hud));
}
await p.setViewportSize({ width: 390, height: 700 });
await p.evaluate(()=>document.getElementById('next').click()); assert.equal((await st()).idx,0);
await tap('ถึงจุดนี้แล้ว'); assert.equal((await st()).idx,1);
assert.ok((await guidance()).detail);
console.log('ok H distance uncertainty and confirmation');
// I รถเข็นไม่นับก้าว และข้อมูลทิศที่หยุดส่งต้องไม่ขยับจุด
await corridor(); await p.evaluate(()=>{app.S.wheel=true}); await stride(8, 0);
assert.deepEqual((await st()).pos,origin);
await p.evaluate(()=>{app.S.wheel=false});
await stride(12, 12);
await p.waitForFunction(()=>Math.abs(app.Scene.view.h) < 8);
assert.ok((await st()).pos[1] < origin[1] - 5);
await p.evaluate(()=>{window.go=false});
await p.waitForFunction(()=>!document.getElementById('uncertain').hidden,null,{timeout:10000});
assert.ok((await guidance()).low, 'ไม่มีข้อมูลทิศใหม่');
console.log('ok I wheelchair and stale sensor');
// J เมื่อทิศแกว่งซ้ายขวา ไม่แก้ทิศตามค่าสุดท้าย
await corridor();
await stride(2, 65); await stride(2, -65); await stride(2, 65);
assert.ok((await guidance()).low);
assert.ok(!(await st()).opts.includes('มาถูกทาง'));
await tap('ยืนยันจุดที่อยู่'); await tap('เลือกจุดอื่น');
assert.equal(await p.evaluate(()=>Campus.state.to),'V3-URO');
assert.equal(await p.evaluate(()=>app.S.view),'campus');
console.log('ok J mixed headings and choose another point');
// K เดินมาถึงลานหน้า รพ. แล้วเลี้ยวผิดฝั่ง ห้ามย้ายเพราะหันเครื่องหรือแค่สองก้าว
await open('O-GATE','S1-DROP');await tap('ข้างหน้า');
await stride(13,0);await stride(2,270);
assert.equal((await st()).leg,'O-GATE>O-J');
await stride(4,270);
assert.equal((await st()).leg,'O-LN>S1-DROP','คิดทางกลับจากแขนงที่เดินผิด');
assert.equal(await p.evaluate(()=>app.S.dest),'S1-DROP');
assert.ok((await st()).pos[0] > 62 && (await st()).pos[0] < 65,'ไม่กระโดดถึงปลายแขนง');
assert.ok((await guidance()).low && !(await guidance()).detail);
await p.evaluate(()=>document.getElementById('next').click());
await tap('ใช้ทางใหม่');
assert.ok(!(await guidance()).low);
assert.ok(!/เมตร/.test((await guidance()).text),'ไม่อ่านระยะเต็มเมื่อเริ่มกลางช่วง');
assert.equal(await p.evaluate(()=>app.S.steps.at(-1).to),'S1-DROP');
console.log('ok K wrong turn, projected return and confirmation');
// L ทางแยกกลางช่วงยาวที่ถูกรวมเป็นคำสั่งเดียว
await open('N3-Y','V3-URO'); await turn(90);await tap('หน้าบันได');
await stride(18,90); await stride(6,180);
assert.equal((await st()).leg,'Y3-ST>Y3-JS');
assert.equal(await p.evaluate(()=>app.S.dest),'V3-URO');
await p.evaluate(()=>document.getElementById('next').click());
await tap('ยังอยู่ทางเดิม');
assert.equal((await st()).leg,'N3-Y>Y3-J');
assert.ok((await guidance()).low,'ต้องตรวจทิศก่อนเดินต่อ');
console.log('ok L internal fork and rejection of estimated position');
// M เดินเลยจุดที่ต้องเลี้ยว ต้องมีทางตรงจริงจึงจะคิดใหม่
await open('O-GATE','S1-RP');await tap('ข้างหน้า');
await stride(13,0);await stride(3,90);assert.equal((await st()).leg,'O-J>S1-DROP');
await stride(18,90);
assert.ok((await guidance()).low && !(await guidance()).detail, 'เดินเลยแยกต้องซ่อนระยะระหว่างประเมิน');
await stride(5,90);
assert.equal((await st()).leg,'S1-OUT>S1-DROP');
assert.equal(await p.evaluate(()=>app.S.steps.at(-1).to),'S1-RP');
console.log('ok M missed turn with straight continuation');
// N เคารพทางที่สอง และไม่ย้ายผู้ใช้ไปทางปิด
await open('O-GATE','V3-URO',1);await tap('ข้างหน้า');
assert.equal(await p.evaluate(()=>app.S.steps[1].to),'O-LN');
await stride(13,0);await stride(3,270);
assert.equal((await st()).leg,'O-J>O-LN');
console.log('ok N correct turn on second choice');
await open('O-GATE','S1-DROP');await tap('ข้างหน้า');
await p.evaluate(()=>{app.map.edges.find(e=>e.id==='O-LN__O-J').closed=true});
await stride(13,0);await stride(6,270);
assert.equal((await st()).leg,'O-GATE>O-J');
assert.ok((await st()).dlg);
console.log('ok O closed branch cannot be inferred');
assert.deepEqual(er, []); console.log('errors',er);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
````

## draft/map.json แบบย่อ

หน่วยเมตร `x` ไปขวา `y` ลงล่าง ไฟล์จริงมีข้อมูลมากกว่านี้

ค่าอื่นระดับบนสุด: `walk_mps`=0.9, `wheel_mps`=0.7, `step_m`=0.6, `default_start`=S1-ENTRY

### จุด: id,ชั้น,ตึก,ชนิด,x,y,door_heading,ชื่อ

```
R1-MAIN,1,RAD,entry,36,60,180,ทางเข้าหน้าอาคารรังสี
R1-OUT,1,RAD,junction,36,64,,หน้าอาคารรังสี
R1-J1,1,RAD,junction,46,60,,โถงต้อนรับ อาคารรังสี
R1-DESK,1,RAD,poi,46,56,270,โถงต้อนรับ อาคารรังสี
R1-BLOOD,1,RAD,poi,46,46,90,เจาะเลือดผู้ใช้รถเข็น
R1-JC,1,RAD,junction,46,33,,โถงกลาง อาคารรังสี
R1-E,1,RAD,junction,54,33,,ประตูข้าง อาคารรังสี
N-D,1,N,junction,62,33,,ถนนระหว่างตึก
R1-EX,1,N,junction,70,33,,หน้าประตู 5 สิริเวชรักษ์
R1-JS,1,RAD,junction,46,31,,หน้าบันได ชั้น 1
R1-ST,1,RAD,stairs,49,31,90,บันได ชั้น 1
R1-LIFT,1,RAD,lift,46,26,270,ลิฟต์ อาคารรังสี ชั้น 1
R1-MAM,1,RAD,poi,46,18,270,แมมโมแกรม
R1-MRI,1,RAD,poi,46,15,0,ห้องตรวจ MRI
R1-JR,1,RAD,junction,37,33,,โถงพักคอย ชั้น 1
R1-REG,1,RAD,poi,37,37,180,ลงทะเบียนเอกซเรย์
R1-US,1,RAD,poi,37,18,270,อัลตราซาวด์
R1-JW,1,RAD,junction,30,33,,มุมที่พักคอย ชั้น 1
R1-WC,1,RAD,poi,6,33,180,ห้องน้ำ อาคารรังสี ชั้น 1
R1-JX,1,RAD,junction,30,48,,หน้าทางเดินเอกซเรย์
R1-XR,1,RAD,poi,24,48,180,เอกซเรย์
R1-DENT,1,RAD,poi,19,48,0,เอกซเรย์ฟัน
R1-BMD,1,RAD,poi,14,48,0,ตรวจมวลกระดูก
R1-CT,1,RAD,poi,9,48,180,ห้องตรวจ CT
R1-FLU,1,RAD,poi,5,48,0,ฟลูออโรสโคปี
R1-CW,1,RAD,junction,0,33,,ปากทางเชื่อมไปตึกฉุกเฉิน
R3-LIFT,3,RAD,lift,46,26,270,ลิฟต์ อาคารรังสี ชั้น 3
R3-JS,3,RAD,junction,46,31,,หน้าบันได ชั้น 3
R3-ST,3,RAD,stairs,49,31,90,บันได ชั้น 3
R3-JC,3,RAD,junction,46,33,,โถงกลาง ชั้น 3
R3-SCOPE,3,RAD,poi,38,33,0,ศูนย์ส่องกล้อง
R3-E,3,RAD,junction,54,33,,ปากทางเชื่อม ชั้น 3
R3-EX,3,RAD,junction,68,33,,ปลายทางเชื่อม ชั้น 3
R4-LIFT,4,RAD,lift,46,26,270,ลิฟต์ อาคารรังสี ชั้น 4
R4-ST,4,RAD,stairs,49,26,90,บันได ชั้น 4
R4-JB,4,RAD,junction,49,33,,โถงกลาง ชั้น 4
R4-JS,4,RAD,junction,44,33,,หน้าห้องแล็บ ชั้น 4
R4-LAB,4,RAD,poi,37,33,180,ห้องเจาะเลือด
R4-DONOR,4,RAD,poi,46,24,0,บริจาคเลือด
R4-JM,4,RAD,junction,44,45,,ทางเดินหน้าห้องประชุม
R4-WC,4,RAD,poi,44,47,90,ห้องน้ำ อาคารรังสี ชั้น 4
R4-MEET,4,RAD,poi,27,45,180,ห้องประชุมบุญยงค์ วงศ์รักมิตร
R4-E,4,RAD,junction,54,33,,ปากทางเชื่อม ชั้น 4
R4-EX,4,RAD,junction,68,33,,ปลายทางเชื่อม ชั้น 4
S1-W,1,SIRI,entry,72,33,,ประตู 5 สิริเวชรักษ์
S1-LIFT,1,SIRI,lift,75,33,0,ลิฟต์ สิริเวชรักษ์ ชั้น 1
S1-JP,1,SIRI,junction,81,33,,หน้าโถงลิฟต์ ชั้น 1
S1-PHARM,1,SIRI,poi,81,21,270,ห้องยา
S1-FIN,1,SIRI,poi,81,15,270,การเงิน
S1-JE,1,SIRI,junction,86,33,,กลางโถงผู้ป่วยนอก
S1-SCR,1,SIRI,poi,86,38,90,จุดคัดกรอง
S1-INFO,1,SIRI,poi,92,57,0,ประชาสัมพันธ์
S1-ENTRY,1,SIRI,entry,86,49,0,ทางเข้าสิริเวชรักษ์
S1-JC,1,SIRI,junction,99,33,,กลางตึก ชั้น 1
S1-WC,1,SIRI,poi,99,13,0,ห้องน้ำ สิริเวชรักษ์ ชั้น 1
S1-REC,1,SIRI,poi,100,33,90,ห้องบัตร
S1-JG,1,SIRI,junction,110,33,,ฝั่งตะวันออก ชั้น 1
S1-MED,1,SIRI,poi,114,21,90,คลินิกอายุรกรรม 1 และ 4
S1-GP,1,SIRI,poi,86,15,0,ตรวจโรคทั่วไป
S1-KIOSK,1,SIRI,poi,88,51,0,ตู้กดบัตรคิว หน้าตึก
S1-OUT,1,O,junction,83,70,,เชิงบันไดหน้าสิริเวชรักษ์
S1-XA,1,SIRI,junction,86,47,,โถงหน้าทางเข้า
S1-XC,1,SIRI,junction,99,47,,โถงตรวจทั่วไป ทางไปโถงอายุรกรรม
S1-XB,1,SIRI,junction,110,47,,โถงฝั่งอายุรกรรม ใกล้ประตูหน้า
S1-GJ,1,SIRI,junction,90,15,,โถงหน้าห้องตรวจโรคทั่วไป
S1-HL,1,SIRI,junction,90,21,,โถงผู้ป่วยนอก ชั้น 1
S1-JH,1,SIRI,junction,90,33,,กลางโถงผู้ป่วยนอก ฝั่งห้องยา
O-J,1,O,junction,67,70,,ลานหน้าโรงพยาบาล
O-GATE,1,O,entry,67,78,0,ประตูหน้าโรงพยาบาล
S2-W,2,SIRI,junction,72,33,,ข้างลิฟต์ ชั้น 2
S2-LIFT,2,SIRI,lift,75,33,0,ลิฟต์ สิริเวชรักษ์ ชั้น 2
S2-HUB,2,SIRI,junction,81,33,,หน้าลิฟต์ ชั้น 2
S3-LIFT,3,SIRI,lift,75,33,0,ลิฟต์ สิริเวชรักษ์ ชั้น 3
S3-HUB,3,SIRI,junction,81,33,,หน้าลิฟต์ ชั้น 3
S4-W,4,SIRI,junction,72,33,,ประตูฝั่งทางเชื่อม ชั้น 4
S4-LIFT,4,SIRI,lift,75,33,0,ลิฟต์ สิริเวชรักษ์ ชั้น 4
S4-HUB,4,SIRI,junction,81,33,,หน้าลิฟต์ ชั้น 4
S5-W,5,SIRI,junction,72,33,,ประตูฝั่งทางเชื่อม ชั้น 5
S5-LIFT,5,SIRI,lift,75,33,0,ลิฟต์ สิริเวชรักษ์ ชั้น 5
S5-HUB,5,SIRI,poi,81,33,90,หน้าลิฟต์ ชั้น 5
S1-ST,1,SIRI,stairs,75,36,180,บันได สิริเวชรักษ์ ชั้น 1
S2-ST,2,SIRI,stairs,75,36,180,บันได สิริเวชรักษ์ ชั้น 2
S3-ST,3,SIRI,stairs,75,36,180,บันได สิริเวชรักษ์ ชั้น 3
S4-ST,4,SIRI,stairs,75,36,180,บันได สิริเวชรักษ์ ชั้น 4
S5-ST,5,SIRI,stairs,75,36,180,บันได สิริเวชรักษ์ ชั้น 5
S2-EYE,2,SIRI,poi,88,14,0,คลินิกตา
S2-ENT,2,SIRI,poi,110,20,0,คลินิกหู คอ จมูก
S2-PED,2,SIRI,poi,96,44,180,คลินิกเด็ก
S2-OBG,2,SIRI,poi,112,38,90,สูติ-นรีเวช และฝากครรภ์
S2-PHARM,2,SIRI,poi,79,18,270,ห้องยา ชั้น 2
S2-FIN,2,SIRI,poi,81,16,0,การเงิน ชั้น 2
S3-ORT,3,SIRI,poi,81,44,180,คลินิกกระดูกและข้อ
S3-SUR,3,SIRI,poi,97,17,0,คลินิกศัลยกรรม 3
S3-URO,,,poi,,,,คลินิกทางเดินปัสสาวะ
S3-ESWL,,,poi,,,,สลายนิ่ว
S2-SMCEYE,,,poi,,,,SMC ตา
S2-SMCENT,,,poi,,,,SMC หู คอ จมูก
S2-SMCOBG,,,poi,,,,SMC สูติ-นรีเวช
S2-SMCPED,,,poi,,,,SMC เด็ก
S3-SMC,,,poi,,,,คลินิกพิเศษ SMC สาขาอื่น
S3-STONE,,,poi,,,,คลินิกวิจัยนิ่ว
S2-SSO,2,SIRI,poi,81,53,180,งานประกันสังคม
S4-ADM,4,SIRI,poi,81,28,0,สำนักงานผู้บริหาร
S5-MT5,5,SIRI,poi,96,28,0,ห้องประชุมพุทธมนต์โชติคุณ
S5-HED,5,SIRI,poi,81,47,180,สุขศึกษา
S5-PED,5,SIRI,poi,87,28,0,คลินิกเด็ก
S5-MED,5,SIRI,poi,105,28,0,คลินิกอายุรกรรม 1 และ 4
S5-GP,,,poi,,,,ตรวจโรคทั่วไป
S5-PHARM,,,poi,,,,ห้องยา
S5-OBG,,,poi,,,,สูติ-นรีเวช และฝากครรภ์
S5-ENT,,,poi,,,,คลินิกหู คอ จมูก
R1-SCR,,,poi,,,,จุดคัดกรอง
R1-INFO,,,poi,,,,ประชาสัมพันธ์
R1-REC,,,poi,,,,ห้องบัตร
R1-GPW,,,poi,,,,ตรวจผู้ใช้รถเข็น
W-C,1,W,junction,-10,33,,แยกทางเชื่อม
W-X,1,W,junction,-10,-10,,แยกไปอาคารจอดรถ
W-N,1,W,junction,-10,-30,,หน้าตึกอายุรกรรม
W-RD,1,W,junction,-10,16,,ทางเข้าจากถนนหน้าบุญยงค์
E1-J,1,ER,junction,-24,33,,ประตูตึกฉุกเฉิน
E1-LIFT,1,ER,junction,-24,40,,โถงลิฟต์ ตึกฉุกเฉิน
E1-ER,1,ER,poi,-64,47,180,ห้องฉุกเฉิน
E-GATE,1,F,entry,-94,78,0,ประตู 1 (ทางเข้าฉุกเฉิน)
E-A,1,F,junction,-94,70,,ถนนเข้าตึกฉุกเฉิน
E-W,1,F,junction,-94,47,,ทางลาดเข้าตึกฉุกเฉิน
E-SW,1,F,junction,-94,16,,หัวมุมถนนหน้าอาคารจอดรถ
E-CP,1,F,junction,-79,16,,ถนนหน้าอาคารจอดรถ
E-B,1,F,junction,-79,70,,มุมหน้าตึกฉุกเฉิน
E-DROP,1,F,junction,-79,47,,จุดส่งผู้ป่วยฉุกเฉิน
O-RF,1,O,junction,36,70,,ทางหน้าอาคารรังสี
E1-PMC,1,ER,poi,-32.5,33,180,คลินิกพิเศษ PMC
I1-DOOR,1,IM,poi,-12.5,-30,270,ตึกอายุรกรรม
C1-DOOR,1,CAR,poi,-66.5,-10,270,อาคารจอดรถ
E-BY,1,F,junction,-34.5,16,,ถนนหน้าบุญยงค์บริรักษ์
B1-DOOR,1,BYB,poi,-34.5,-3,0,บุญยงค์บริรักษ์ และกาแฟบ้าน⁠ลุง⁠หมอ
E-N,1,F,junction,-79,24,,มุมหลังตึกฉุกเฉิน
E-NE,1,F,junction,-62.5,16,,ถนนหลังตึกฉุกเฉิน
N-M,1,N,junction,62,15,,ปากทางเดินกลาง
N-T,1,N,junction,62,11,,หัวบันไดทางเดินกลาง
N-V,1,N,junction,70,11,,ระเบียงข้างสิริเวชรักษ์
N-CAFE,1,N,poi,62,4,90,กาแฟฮักน่าน
N-SHOP,1,N,poi,62,-4,90,ร้านค้าสวัสดิการ ข้างกาแฟฮักน่าน
N-B,1,N,junction,62,-10,,แยกไปฉุกเฉิน อายุรกรรม และอาคารจอดรถ
N-OS,1,N,junction,62,-16,,หน้าบันไดตึกผ่าตัด ชั้น 1
N-O,1,N,junction,62,-20,,แยกไปตึกผ่าตัด
N-Y,1,N,junction,62,-38,,แยกไปตึก 40 ปี ประชารักษ์ วันน่าน
N-R,1,N,junction,85,-48,,ทางแยกหน้าประชารักษ์
N-U,1,N,junction,66,-86.5,,แยกไปอาคารโภชนาการ
O1-DOOR,1,OR,poi,55,-20,270,ตึกผ่าตัด
Y1-J,1,Y40,junction,85,-38,,โถงใต้ตึก 40 ปี
Y1-LIFT,1,Y40,lift,85,-42,90,ลิฟต์ ตึก 40 ปี ชั้น 1
Y2-LIFT,2,Y40,lift,85,-42,90,ลิฟต์ ตึก 40 ปี ชั้น 2
Y3-LIFT,3,Y40,lift,85,-42,90,ลิฟต์ ตึก 40 ปี ชั้น 3
Y4-LIFT,4,Y40,lift,85,-42,90,ลิฟต์ ตึก 40 ปี ชั้น 4
Y5-LIFT,5,Y40,lift,85,-42,90,ลิฟต์ ตึก 40 ปี ชั้น 5
P1-LIFT,1,PRA,lift,85,-55,270,ลิฟต์ ประชารักษ์ ชั้น 1
P2-LIFT,2,PRA,lift,85,-55,270,ลิฟต์ ประชารักษ์ ชั้น 2
P3-LIFT,3,PRA,lift,85,-55,270,ลิฟต์ ประชารักษ์ ชั้น 3
P4-LIFT,4,PRA,lift,85,-55,270,ลิฟต์ ประชารักษ์ ชั้น 4
P5-LIFT,5,PRA,lift,85,-55,270,ลิฟต์ ประชารักษ์ ชั้น 5
Y1-MED2,1,Y40,poi,91,-38,180,คลินิกอายุรกรรม 2 และโรคหัวใจ
Y1-GER,,,poi,,,,คลินิกผู้สูงอายุ
Y1-DOOR,1,Y40,poi,70,-38,90,ตึก 40 ปี
P1-DOOR,1,PRA,poi,85,-52,0,ตึกประชารักษ์
V1-DOOR,1,WAN,poi,133.8,-57,0,ตึกวันน่านสันติสุข
U1-DOOR,1,NUT,poi,62,-83.2,270,อาคารโภชนาการ
O3-OR,3,OR,poi,55,-21.5,270,ห้องผ่าตัด ชั้น 3
N3-O,3,N,junction,62,-21.5,,ทางเดินหน้าห้องผ่าตัด
N3-Y,3,N,junction,62,-38,,แยกไปตึก 40 ปี ชั้น 3
Y3-J,3,Y40,junction,85,-38,,โถงตึก 40 ปี ชั้น 3
Y3-PP,3,Y40,poi,90,-38,180,หอผู้ป่วยหลังคลอด
N3-R,3,N,junction,85,-48,,แยกประชารักษ์ กับวันน่าน ชั้น 3
N3-A,3,N,junction,114,-48,,โถงบันไดกลางทาง ชั้น 3
N3-B,3,N,junction,114,-52.5,,ทางเดินไปวันน่าน ชั้น 3
N3-C,3,N,junction,133.8,-52.5,,ที่นั่งพักหน้าวันน่าน ชั้น 3
V3-URO,3,WAN,poi,133.8,-89,0,หอผู้ป่วยทางเดินปัสสาวะ
P3-SF,3,PRA,poi,85,-61.5,0,หอผู้ป่วยศัลยกรรมหญิง
Y3-JS,3,Y40,junction,73,-38,,หน้าบันไดตึก 40 ปี ชั้น 3
V1-LJ,1,WAN,junction,133.8,-72,,โถงลิฟต์วันน่าน ชั้น 1
V1-LIFT,1,WAN,lift,130.2,-75,0,ลิฟต์ วันน่าน ชั้น 1
V2-LJ,2,WAN,junction,133.8,-72,,โถงลิฟต์วันน่าน ชั้น 2
V2-LIFT,2,WAN,lift,130.2,-75,0,ลิฟต์ วันน่าน ชั้น 2
V3-LJ,3,WAN,junction,133.8,-72,,โถงลิฟต์วันน่าน ชั้น 3
V3-LIFT,3,WAN,lift,130.2,-75,0,ลิฟต์ วันน่าน ชั้น 3
V4-LJ,4,WAN,junction,133.8,-72,,โถงลิฟต์วันน่าน ชั้น 4
V4-LIFT,4,WAN,lift,130.2,-75,0,ลิฟต์ วันน่าน ชั้น 4
V5-LJ,5,WAN,junction,133.8,-72,,โถงลิฟต์วันน่าน ชั้น 5
V5-LIFT,5,WAN,lift,130.2,-75,0,ลิฟต์ วันน่าน ชั้น 5
V3-JS,3,WAN,junction,133.8,-61,,หน้าบันไดวันน่าน ชั้น 3
N2-O,2,N,junction,62,-21.5,,ทางเดินหน้าตึกผ่าตัด ชั้น 2
N2-Y,2,N,junction,62,-38,,แยกไปตึก 40 ปี ชั้น 2
Y2-J,2,Y40,junction,85,-38,,โถงตึก 40 ปี ชั้น 2
N2-R,2,N,junction,85,-48,,แยกประชารักษ์ กับวันน่าน ชั้น 2
N2-A,2,N,junction,114,-48,,โถงบันไดกลางทาง ชั้น 2
N2-B,2,N,junction,114,-52.5,,ทางเดินไปวันน่าน ชั้น 2
N2-C,2,N,junction,133.8,-52.5,,ที่นั่งพักหน้าวันน่าน ชั้น 2
Y2-JS,2,Y40,junction,73,-38,,หน้าบันไดตึก 40 ปี ชั้น 2
Y2-LR,2,Y40,poi,88,-38,180,ห้องคลอด
N4-O,4,N,junction,62,-21.5,,ทางเดินหน้าตึกผ่าตัด ชั้น 4
N4-Y,4,N,junction,62,-38,,แยกไปตึก 40 ปี ชั้น 4
Y4-J,4,Y40,junction,85,-38,,โถงตึก 40 ปี ชั้น 4
N4-R,4,N,junction,85,-48,,แยกประชารักษ์ กับวันน่าน ชั้น 4
N4-A,4,N,junction,114,-48,,โถงบันไดกลางทาง ชั้น 4
N4-B,4,N,junction,114,-52.5,,ทางเดินไปวันน่าน ชั้น 4
N4-C,4,N,junction,133.8,-52.5,,ที่นั่งพักหน้าวันน่าน ชั้น 4
Y4-JS,4,Y40,junction,73,-38,,หน้าบันไดตึก 40 ปี ชั้น 4
O2-OR,2,OR,poi,55,-21.5,270,ห้องผ่าตัด ชั้น 2
O2-HD,2,OR,poi,48,-21.5,0,ไตเทียม (ฟอกเลือด)
D2-DENT,2,DEN,poi,62,-63,0,คลินิกทันตกรรม
O2-KID,,,poi,,,,คลินิกโรคไต
O4-NICU,4,OR,poi,48,-21.5,0,หอผู้ป่วยวิกฤตเด็กและทารกแรกเกิด (NICU)
O4-SNB,4,OR,poi,43,-21.5,0,หอผู้ป่วยทารกแรกเกิดป่วย
V2-PAL,2,WAN,poi,133.8,-89,0,หอผู้ป่วยชีวาภิบาล
V2-CAPD,,,poi,,,,ล้างไตทางหน้าท้อง (CAPD)
V4-ENT,4,WAN,poi,133.8,-89,0,หอผู้ป่วยหู คอ จมูก และตา
N2-OS,2,N,junction,62,-16,,หน้าบันไดตึกผ่าตัด ชั้น 2
O2-ST,2,OR,stairs,57,-16,270,บันได ตึกผ่าตัด ชั้น 2
N3-OS,3,N,junction,62,-16,,หน้าบันไดตึกผ่าตัด ชั้น 3
O3-ST,3,OR,stairs,57,-16,270,บันได ตึกผ่าตัด ชั้น 3
N4-OS,4,N,junction,62,-16,,หน้าบันไดตึกผ่าตัด ชั้น 4
O4-ST,4,OR,stairs,57,-16,270,บันได ตึกผ่าตัด ชั้น 4
O1-ST,1,OR,stairs,57,-16,270,บันได ตึกผ่าตัด ชั้น 1
N2-SC,2,N,junction,62,14.5,,หัวมุมทางเชื่อมสิริเวชรักษ์ ชั้น 2
S2-ND,2,SIRI,junction,70,14.5,,ประตูทางเชื่อมตึกผ่าตัด ชั้น 2
N2-LB,2,N,junction,62,-10,,แยกทางเชื่อมไปอายุรกรรม ชั้น 2
N3-SC,3,N,junction,62,14.5,,หัวมุมทางเชื่อมสิริเวชรักษ์ ชั้น 3
S3-ND,3,SIRI,junction,70,14.5,,ประตูทางเชื่อมตึกผ่าตัด ชั้น 3
S2-NJ,2,SIRI,junction,72,14.5,,หัวมุมทางเดินด้านหลัง ชั้น 2
S3-NJ,3,SIRI,junction,74,14.5,,ระเบียงหลังลิฟต์ ชั้น 3
S3-OPDS,3,SIRI,junction,81,26,,โถงชั้น 3 ฝั่งลิฟต์
W2-X,2,W,junction,-10,-10,,สุดทางเชื่อม ชั้น 2
W2-N,2,W,junction,-10,-30,,หน้าตึกอายุรกรรม ชั้น 2
I2-DOOR,2,IM,junction,-12.5,-30,,ประตูอายุรกรรม ชั้น 2
I1-J,1,IM,junction,-15.5,-30,,โถงลิฟต์อายุรกรรม ชั้น 1
I1-LIFT,1,IM,lift,-18.5,-30,270,ลิฟต์ อายุรกรรม ชั้น 1
I2-J,2,IM,junction,-15.5,-30,,โถงลิฟต์อายุรกรรม ชั้น 2
I2-LIFT,2,IM,lift,-18.5,-30,270,ลิฟต์ อายุรกรรม ชั้น 2
I3-J,3,IM,junction,-15.5,-30,,โถงลิฟต์อายุรกรรม ชั้น 3
I3-LIFT,3,IM,lift,-18.5,-30,270,ลิฟต์ อายุรกรรม ชั้น 3
I4-J,4,IM,junction,-15.5,-30,,โถงลิฟต์อายุรกรรม ชั้น 4
I4-LIFT,4,IM,lift,-18.5,-30,270,ลิฟต์ อายุรกรรม ชั้น 4
I5-J,5,IM,junction,-15.5,-30,,โถงลิฟต์อายุรกรรม ชั้น 5
I5-LIFT,5,IM,lift,-18.5,-30,270,ลิฟต์ อายุรกรรม ชั้น 5
I6-J,6,IM,junction,-15.5,-30,,โถงลิฟต์อายุรกรรม ชั้น 6
I6-LIFT,6,IM,lift,-18.5,-30,270,ลิฟต์ อายุรกรรม ชั้น 6
I7-J,7,IM,junction,-15.5,-30,,โถงลิฟต์อายุรกรรม ชั้น 7
I7-LIFT,7,IM,lift,-18.5,-30,270,ลิฟต์ อายุรกรรม ชั้น 7
I1-ST,1,IM,stairs,-15.5,-22.5,180,บันได อายุรกรรม ชั้น 1
I2-ST,2,IM,stairs,-15.5,-22.5,180,บันได อายุรกรรม ชั้น 2
I3-ST,3,IM,stairs,-15.5,-22.5,180,บันได อายุรกรรม ชั้น 3
I4-ST,4,IM,stairs,-15.5,-22.5,180,บันได อายุรกรรม ชั้น 4
I5-ST,5,IM,stairs,-15.5,-22.5,180,บันได อายุรกรรม ชั้น 5
I6-ST,6,IM,stairs,-15.5,-22.5,180,บันได อายุรกรรม ชั้น 6
I7-ST,7,IM,stairs,-15.5,-22.5,180,บันได อายุรกรรม ชั้น 7
I2-SM,2,IM,poi,-19.5,-25.4,270,หอผู้ป่วยกึ่งวิกฤตอายุรกรรม
O4-IN,4,OR,junction,55,-21.5,,ประตูทางเข้า NICU
O1-J,1,OR,junction,39,-20,,โถงชั้น 1 ตึกผ่าตัด
O4-J,4,OR,junction,39,-21.5,,สุดทางเดิน NICU
O1-LJ,1,OR,junction,39,-15.5,,หน้าลิฟต์ตึกผ่าตัด ชั้น 1
O1-LIFT,1,OR,lift,36,-15.5,270,ลิฟต์ ตึกผ่าตัด ชั้น 1
O1-IS,1,OR,stairs,42,-15.5,90,บันไดหน้าลิฟต์ ตึกผ่าตัด ชั้น 1
O4-LJ,4,OR,junction,39,-15.5,,หน้าลิฟต์ตึกผ่าตัด ชั้น 4
O4-LIFT,4,OR,lift,36,-15.5,270,ลิฟต์ ตึกผ่าตัด ชั้น 4
O4-IS,4,OR,stairs,42,-15.5,90,บันไดหน้าลิฟต์ ตึกผ่าตัด ชั้น 4
O2-J,2,OR,junction,39,-21.5,,ทางเดินไตเทียม ชั้น 2
O2-LJ,2,OR,junction,39,-15.5,,หน้าลิฟต์ตึกผ่าตัด ชั้น 2
O2-LIFT,2,OR,lift,36,-15.5,270,ลิฟต์ ตึกผ่าตัด ชั้น 2
O2-IS,2,OR,stairs,42,-15.5,90,บันไดหน้าลิฟต์ ตึกผ่าตัด ชั้น 2
V2-JS,2,WAN,junction,133.8,-61,,หน้าบันไดวันน่าน ชั้น 2
V4-JS,4,WAN,junction,133.8,-61,,หน้าบันไดวันน่าน ชั้น 4
V1-J,1,WAN,junction,133.8,-52.5,,หน้าตึกวันน่าน ชั้น 1
V1-JS,1,WAN,junction,133.8,-61,,หน้าบันไดวันน่าน ชั้น 1
V1-ST,1,WAN,stairs,137,-61,90,บันไดหน้า วันน่าน ชั้น 1
V2-ST,2,WAN,stairs,137,-61,90,บันไดหน้า วันน่าน ชั้น 2
V3-ST,3,WAN,stairs,137,-61,90,บันไดหน้า วันน่าน ชั้น 3
V4-ST,4,WAN,stairs,137,-61,90,บันไดหน้า วันน่าน ชั้น 4
V1-BJ,1,WAN,junction,133.8,-84.5,,หน้าบันไดหลังลิฟต์วันน่าน ชั้น 1
V1-BS,1,WAN,stairs,131,-84.5,270,บันไดหลังลิฟต์ วันน่าน ชั้น 1
V2-BJ,2,WAN,junction,133.8,-84.5,,หน้าบันไดหลังลิฟต์วันน่าน ชั้น 2
V2-BS,2,WAN,stairs,131,-84.5,270,บันไดหลังลิฟต์ วันน่าน ชั้น 2
V3-BJ,3,WAN,junction,133.8,-84.5,,หน้าบันไดหลังลิฟต์วันน่าน ชั้น 3
V3-BS,3,WAN,stairs,131,-84.5,270,บันไดหลังลิฟต์ วันน่าน ชั้น 3
V4-BJ,4,WAN,junction,133.8,-84.5,,หน้าบันไดหลังลิฟต์วันน่าน ชั้น 4
V4-BS,4,WAN,stairs,131,-84.5,270,บันไดหลังลิฟต์ วันน่าน ชั้น 4
P3-J,3,PRA,junction,85,-59,,หน้าหอศัลยกรรมหญิง ชั้น 3
N3-W,3,N,junction,66,-59,,สุดทางเดินประชารักษ์ ชั้น 3
N3-U,3,N,junction,66,-86.5,,ลานพื้นไม้หน้าอาคารโภชนาการ ชั้น 3
U3-J,3,NUT,junction,62,-86.5,,ทางเข้าอาคารโภชนาการ ชั้น 3
U3-PH,3,NUT,poi,36,-86.5,0,ห้องยาผู้ป่วยใน (รับยากลับบ้าน)
U3-PAY,3,NUT,poi,26,-86.5,0,ห้องชำระเงินผู้ป่วยใน
P3-SJ,3,PRA,junction,72,-59,,หน้าบันไดประชารักษ์ ชั้น 3
N3-N,3,N,junction,66,-90.5,,ทางเชื่อมไปนันทรัตนาคาร ชั้น 3
T2-PRI,2,NAN,poi,74,-90.5,90,ห้องพิเศษนันทรัตนาคาร ชั้น 2
T2-LIFT,2,NAN,lift,91,-90.5,0,ลิฟต์ นันทรัตนาคาร ชั้น 2
T3-PRI,3,NAN,poi,74,-90.5,90,ห้องพิเศษนันทรัตนาคาร ชั้น 3
T3-LIFT,3,NAN,lift,91,-90.5,0,ลิฟต์ นันทรัตนาคาร ชั้น 3
T4-PRI,4,NAN,poi,74,-90.5,90,ห้องพิเศษนันทรัตนาคาร ชั้น 4
T4-LIFT,4,NAN,lift,91,-90.5,0,ลิฟต์ นันทรัตนาคาร ชั้น 4
T1-LIFT,1,NAN,lift,91,-90.5,0,ลิฟต์ นันทรัตนาคาร ชั้น 1
T1-J,1,NAN,junction,100.5,-90.5,,โถงหน้านันทรัตนาคาร ชั้น 1
T1-DOOR,1,NAN,entry,100.5,-97,180,หน้าตึกนันทรัตนาคาร
K-RD,1,K,junction,100.5,-105,,ถนนหลังนันทรัตนาคาร
K-GATE,1,K,entry,143,-127,270,ประตู 4 (ทางออกหลัง รพ.)
K-J,1,K,junction,127,-114,,ถนนก่อนถึงประตู 4
K-FOR,1,K,poi,124,-131,0,อาคารสุขาวดี (นิติเวช)
T1-SJ,1,NAN,junction,95,-90.5,,หน้าบันไดนันทรัตนาคาร ชั้น 1
T1-ST,1,NAN,stairs,95,-94,0,บันได นันทรัตนาคาร ชั้น 1
T2-SJ,2,NAN,junction,95,-90.5,,หน้าบันไดนันทรัตนาคาร ชั้น 2
T2-ST,2,NAN,stairs,95,-94,0,บันได นันทรัตนาคาร ชั้น 2
T3-SJ,3,NAN,junction,95,-90.5,,หน้าบันไดนันทรัตนาคาร ชั้น 3
T3-ST,3,NAN,stairs,95,-94,0,บันได นันทรัตนาคาร ชั้น 3
T4-SJ,4,NAN,junction,95,-90.5,,หน้าบันไดนันทรัตนาคาร ชั้น 4
T4-ST,4,NAN,stairs,95,-94,0,บันได นันทรัตนาคาร ชั้น 4
P1-J,1,PRA,junction,85,-59,,หน้าลิฟต์ประชารักษ์ ชั้น 1
N1-W,1,N,junction,66,-70,,ทางเดินข้างประชารักษ์ ชั้น 1
N1-N,1,N,junction,66,-90.5,,หัวทางลาดขึ้นนันทรัตนาคาร ชั้น 1
P2-J,2,PRA,junction,85,-59,,หน้าลิฟต์ประชารักษ์ ชั้น 2
N2-W,2,N,junction,66,-59,,สุดทางเดินประชารักษ์ ชั้น 2
N2-N,2,N,junction,66,-90.5,,ทางเชื่อมไปนันทรัตนาคาร ชั้น 2
P4-J,4,PRA,junction,85,-59,,หน้าลิฟต์ประชารักษ์ ชั้น 4
N4-W,4,N,junction,66,-59,,สุดทางเดินประชารักษ์ ชั้น 4
N4-N,4,N,junction,66,-90.5,,ทางเชื่อมไปนันทรัตนาคาร ชั้น 4
P2-SJ,2,PRA,junction,72,-59,,หน้าบันไดประชารักษ์ ชั้น 2
P4-SJ,4,PRA,junction,72,-59,,หน้าบันไดประชารักษ์ ชั้น 4
P5-SJ,5,PRA,junction,72,-59,,หน้าบันไดประชารักษ์ ชั้น 5
P5-J,5,PRA,junction,85,-59,,หน้าลิฟต์ประชารักษ์ ชั้น 5
P2-ST,2,PRA,stairs,72,-63,0,บันไดซ้าย ประชารักษ์ ชั้น 2
P3-ST,3,PRA,stairs,72,-63,0,บันไดซ้าย ประชารักษ์ ชั้น 3
P4-ST,4,PRA,stairs,72,-63,0,บันไดซ้าย ประชารักษ์ ชั้น 4
P5-ST,5,PRA,stairs,72,-63,0,บันไดซ้าย ประชารักษ์ ชั้น 5
Y2-ST,2,Y40,stairs,73,-34,180,บันไดทางเข้า ตึก 40 ปี ชั้น 2
Y3-ST,3,Y40,stairs,73,-34,180,บันไดทางเข้า ตึก 40 ปี ชั้น 3
Y4-ST,4,Y40,stairs,73,-34,180,บันไดทางเข้า ตึก 40 ปี ชั้น 4
N-RV,1,N,junction,121,-48,,แยกหน้าวันน่าน ไปราษฎร์อนุรักษ์และพิทักษ์ไทย
Y4-GYN,,,poi,,,,หอผู้ป่วยนรีเวชกรรม
Y5-PED,,,poi,,,,หอผู้ป่วยเด็ก
P4-OM,,,poi,,,,หอผู้ป่วยกระดูกชาย
P5-OF,,,poi,,,,หอผู้ป่วยกระดูกหญิง
V5-PSY,,,poi,,,,หอผู้ป่วยจิตเวช
I1-ICU,1,IM,poi,-19.5,-25.4,270,หอผู้ป่วยวิกฤตอายุรกรรม (ICU)
I3-F,3,IM,poi,-19.5,-25.4,270,หอผู้ป่วยอายุรกรรมหญิง
I4-M,4,IM,poi,-19.5,-25.4,270,หอผู้ป่วยอายุรกรรมชาย ชั้น 4
I5-M,5,IM,poi,-19.5,-25.4,270,หอผู้ป่วยอายุรกรรมชาย ชั้น 5
I6-P,6,IM,poi,-19.5,-25.4,270,หอผู้ป่วยพิเศษอายุรกรรม ชั้น 6
I7-P,7,IM,poi,-19.5,-25.4,270,หอผู้ป่วยพิเศษอายุรกรรม ชั้น 7
E1-REF,,,poi,,,,ศูนย์ประสานส่งต่อ
E2-ICU,2,ER,poi,-47.5,41,180,หอผู้ป่วยวิกฤตศัลยกรรม (SICU)
E2-BURN,2,ER,poi,-66.5,41,180,หน่วยไฟไหม้ น้ำร้อนลวก
E2-NICU,2,ER,poi,-24,44.5,180,หอผู้ป่วยวิกฤตศัลยกรรมประสาท (Neuro-ICU)
E3-TR,3,ER,poi,-32,44.5,180,หอผู้ป่วยอุบัติเหตุ
E4-CONF,,,poi,,,,ห้องประชุม ตึกฉุกเฉิน
E4-MSO,4,ER,poi,-35.5,45,270,องค์กรแพทย์
P2-SM,2,PRA,poi,85,-61.5,0,หอผู้ป่วยศัลยกรรมชาย
P1-EJ,1,PRA,junction,95,-59,,หน้าบันไดขวาประชารักษ์ ชั้น 1
P1-ES,1,PRA,stairs,95,-55,180,บันไดขวา ประชารักษ์ ชั้น 1
P2-EJ,2,PRA,junction,95,-59,,หน้าบันไดขวาประชารักษ์ ชั้น 2
P2-ES,2,PRA,stairs,95,-55,180,บันไดขวา ประชารักษ์ ชั้น 2
P3-EJ,3,PRA,junction,95,-59,,หน้าบันไดขวาประชารักษ์ ชั้น 3
P3-ES,3,PRA,stairs,95,-55,180,บันไดขวา ประชารักษ์ ชั้น 3
P4-EJ,4,PRA,junction,95,-59,,หน้าบันไดขวาประชารักษ์ ชั้น 4
P4-ES,4,PRA,stairs,95,-55,180,บันไดขวา ประชารักษ์ ชั้น 4
P5-EJ,5,PRA,junction,95,-59,,หน้าบันไดขวาประชารักษ์ ชั้น 5
P5-ES,5,PRA,stairs,95,-55,180,บันไดขวา ประชารักษ์ ชั้น 5
Y5-J,5,Y40,junction,85,-38,,โถงตึก 40 ปี ชั้น 5
Y1-EJ,1,Y40,junction,95,-38,,หน้าบันไดหลังลิฟต์ ตึก 40 ปี ชั้น 1
Y1-ES,1,Y40,stairs,95,-42,0,บันไดหลังลิฟต์ ตึก 40 ปี ชั้น 1
Y2-EJ,2,Y40,junction,95,-38,,หน้าบันไดหลังลิฟต์ ตึก 40 ปี ชั้น 2
Y2-ES,2,Y40,stairs,95,-42,0,บันไดหลังลิฟต์ ตึก 40 ปี ชั้น 2
Y3-EJ,3,Y40,junction,95,-38,,หน้าบันไดหลังลิฟต์ ตึก 40 ปี ชั้น 3
Y3-ES,3,Y40,stairs,95,-42,0,บันไดหลังลิฟต์ ตึก 40 ปี ชั้น 3
Y4-EJ,4,Y40,junction,95,-38,,หน้าบันไดหลังลิฟต์ ตึก 40 ปี ชั้น 4
Y4-ES,4,Y40,stairs,95,-42,0,บันไดหลังลิฟต์ ตึก 40 ปี ชั้น 4
Y5-EJ,5,Y40,junction,95,-38,,หน้าบันไดหลังลิฟต์ ตึก 40 ปี ชั้น 5
Y5-ES,5,Y40,stairs,95,-42,0,บันไดหลังลิฟต์ ตึก 40 ปี ชั้น 5
W2-C,2,W,junction,-10,33,,แยกตึกฉุกเฉินและอาคารรังสี ชั้น 2
E2-J,2,ER,junction,-24,33,,ประตูตึกฉุกเฉิน ชั้น 2
E2-HUB,2,ER,junction,-24,40,,โถงลิฟต์ ตึกฉุกเฉิน ชั้น 2
W3-C,3,W,junction,-10,33,,แยกตึกฉุกเฉินและอาคารรังสี ชั้น 3
E3-J,3,ER,junction,-24,33,,ประตูตึกฉุกเฉิน ชั้น 3
E3-HUB,3,ER,junction,-24,40,,โถงลิฟต์ ตึกฉุกเฉิน ชั้น 3
W4-C,4,W,junction,-10,33,,แยกตึกฉุกเฉินและอาคารรังสี ชั้น 4
E4-J,4,ER,junction,-24,33,,ประตูตึกฉุกเฉิน ชั้น 4
E4-HUB,4,ER,junction,-24,40,,โถงลิฟต์ ตึกฉุกเฉิน ชั้น 4
E1-LF,1,ER,lift,-26.5,40,270,ลิฟต์ ตึกฉุกเฉิน ชั้น 1
E2-LF,2,ER,lift,-26.5,40,270,ลิฟต์ ตึกฉุกเฉิน ชั้น 2
E3-LF,3,ER,lift,-26.5,40,270,ลิฟต์ ตึกฉุกเฉิน ชั้น 3
E4-LF,4,ER,lift,-26.5,40,270,ลิฟต์ ตึกฉุกเฉิน ชั้น 4
W3-N,3,W,junction,-10,-30,,หน้าตึกอายุรกรรม ชั้น 3
I3-DOOR,3,IM,junction,-12.5,-30,,ประตูอายุรกรรม ชั้น 3
R3-CW,3,RAD,junction,0,33,,ประตูทางเชื่อมไปตึกฉุกเฉิน ชั้น 3
W4-N,4,W,junction,-10,-30,,หน้าตึกอายุรกรรม ชั้น 4
I4-DOOR,4,IM,junction,-12.5,-30,,ประตูอายุรกรรม ชั้น 4
R4-CW,4,RAD,junction,0,33,,ประตูทางเชื่อมไปตึกฉุกเฉิน ชั้น 4
R4-JW,4,RAD,junction,7,33,,หัวมุมทางเชื่อม ชั้น 4
R4-JH,4,RAD,junction,7,45,,สุดทางเดินหน้าห้องประชุม ชั้น 4
O3-SC,,,poi,,,,ศูนย์ผ่าตัด อาคารรังสี
S1-FW,1,N,junction,70,57,,หัวมุมหน้าสิริเวชรักษ์
S1-DROP,1,O,poi,78,70,0,จุดรับส่งผู้ป่วยรถเข็น
S1-RP,1,O,junction,78,64,,เชิงทางลาดหน้าสิริเวชรักษ์
N-RW,1,N,junction,70,5,,หัวมุมระเบียงหลังสิริเวชรักษ์
S1-RE,1,N,junction,121,5,,สุดระเบียงหลังสิริเวชรักษ์
N-HW,1,N,junction,121,-12.5,,ทางเดินหน้าพิทักษ์ไทย
H1-DOOR,1,PHI,poi,137,-12.5,90,ตึกพิทักษ์ไทย
N-R3,1,N,junction,110,5,,หน้าประตู 3 หลังสิริเวชรักษ์
S1-D3,1,SIRI,entry,110,8,180,ประตู 3 สิริเวชรักษ์ (ด้านหลัง)
S1-JM,1,SIRI,junction,110,21,,หน้าคลินิกอายุรกรรม
N-R1,1,N,junction,90,5,,หน้าประตูหลังสิริเวชรักษ์ ใกล้กาแฟฮักน่าน
S1-DG,1,SIRI,entry,90,8,180,ประตูหลังสิริเวชรักษ์ ฝั่งตรวจโรคทั่วไป
N-RT,1,N,junction,99,5,,หน้าห้องน้ำหลังสิริเวชรักษ์
N-WC,1,N,poi,99,7,180,ห้องน้ำ หลังสิริเวชรักษ์
N-HC,1,N,junction,121,-3,,ทางเดินหน้าชยานันท์
H2-DOOR,1,CHA,poi,127,-3,90,ตึกชยานันท์
R3-ECHO,,,poi,,,,ตรวจหัวใจ (ECHO)
O-AMZ,1,O,entry,121,78,0,ทางเข้าข้าง Café Amazon
S1-EF,1,O,junction,121,57,,ต้นทางเดินข้างตู้ ATM มีป้ายสีน้ำเงิน
S1-ATM,1,SIRI,poi,117,57,0,ตู้ ATM หน้าสิริเวชรักษ์
N-HJ,1,N,junction,121,-27.5,,แยกไปราษฎร์อนุรักษ์และคลินิกรักษ์ปอด
N-SJ2,1,N,junction,121,-40,,หน้าร้านสวัสดิการ สาขา 2
J1-T,1,N,junction,136,-27.5,,ทางเดินข้างราษฎร์อนุรักษ์
J1-DOOR,1,RAT,poi,136,-31,0,ตึกราษฎร์อนุรักษ์
S1-FX,1,SIRI,junction,110,57,,หน้าประตู 2 สิริเวชรักษ์
S1-DF,1,SIRI,entry,110,54,0,ประตู 2 สิริเวชรักษ์ (อายุรกรรม)
N-XJ,1,N,junction,121,-16,,แยกไปตึกผ่าตัดและอาคารรังสี
N-XB,1,N,junction,121,-20,,หน้าศาลาพุทธมนต์โชติคุณ
N-BUD,1,N,poi,126,-20,90,ศาลาพุทธมนต์โชติคุณ (หอพระ)
D1-PT,1,DEN,poi,56,-59,270,กายภาพบำบัด
N-DJ,1,N,junction,62,-59,,หน้าตึกทันตกรรม
N-G,1,N,junction,66,-59,,เชิงทางลาดหน้าทันตกรรม
D1-H,1,DEN,junction,59,-59,,โถงกายภาพบำบัด ทันตกรรม ชั้น 1
D1-SJ,1,DEN,junction,59,-64,,หลังป้ายทันตกรรม
D1-ST,1,DEN,stairs,61,-64,90,บันได ทันตกรรม ชั้น 1
D2-ST,2,DEN,stairs,62,-66,0,บันได ทันตกรรม ชั้น 2
G-R,1,N,junction,107,-59,,หัวทางลาดท้ายตึกประชารักษ์
G-M,1,N,junction,107,-67.5,,หัวบันไดลงลานกว้าง
G-Y,1,N,junction,117,-67.5,,ลานกว้างหน้าวันน่าน
G-V,1,N,junction,125.6,-72,,หน้าโถงลิฟต์วันน่าน ฝั่งสวน
G-L,1,N,junction,107,-81.5,,แยกหลังศูนย์การเรียนรู้
G-C,1,N,junction,117,-81.5,,ทางเดินหลังศูนย์การเรียนรู้
G-W,1,N,junction,125.6,-81.5,,มุมตึกวันน่าน
G-T,1,N,junction,107,-97,,เชิงทางลาดหน้านันทรัตนาคาร
N-VF,1,N,junction,125.6,-52.5,,หน้าทางเข้าวันน่าน ฝั่งลานกว้าง
L-LC,1,LEA,poi,116,-106.3,180,ศูนย์การเรียนรู้
V1-PSY,1,WAN,poi,137,-72,90,คลินิกจิตเวช
N-SH1,1,N,poi,118,-52.5,270,ร้านค้าสวัสดิการ หน้าวันน่าน
N-SH2,1,N,poi,118,-40,270,ร้านค้าสวัสดิการ สาขา 2
N1-A,1,N,junction,114,-48,,โถงบันไดกลางทาง ชั้น 1
N1-AS,1,N,stairs,114,-44,180,บันไดกลางทาง ข้างร้านสวัสดิการ ชั้น 1
N2-AS,2,N,stairs,114,-44,180,บันไดกลางทาง ข้างร้านสวัสดิการ ชั้น 2
N3-AS,3,N,stairs,114,-44,180,บันไดกลางทาง ข้างร้านสวัสดิการ ชั้น 3
N4-AS,4,N,stairs,114,-44,180,บันไดกลางทาง ข้างร้านสวัสดิการ ชั้น 4
U1-SJ,1,NUT,junction,31,-83.2,,หน้าบันไดโภชนาการ ชั้น 1
U3-SJ,3,NUT,junction,31,-86.5,,หน้าบันไดโภชนาการ ชั้น 3
U2-SJ,2,NUT,junction,31,-86.5,,หน้าบันไดโภชนาการ ชั้น 2
U1-ST,1,NUT,stairs,31,-87,0,บันได โภชนาการ ชั้น 1
U2-ST,2,NUT,stairs,31,-90,0,บันได โภชนาการ ชั้น 2
U3-ST,3,NUT,stairs,31,-90,0,บันได โภชนาการ ชั้น 3
U2-NU,2,NUT,poi,36,-86.5,0,กลุ่มงานโภชนศาสตร์
N-UR,1,N,junction,66,-80,,เชิงทางลาดขึ้นโภชนาการ ชั้น 2
U2-RT,2,NUT,junction,36,-80,,หัวทางลาดโภชนาการ ชั้น 2
K-RW,1,K,junction,66,-104,,ถนนหลังอาคารโภชนาการ
K-EQ,1,LEA,poi,119.5,-106.3,90,ศูนย์ยืมอุปกรณ์
J1-H,1,RAT,junction,136,-35,,โถงราษฎร์อนุรักษ์ ชั้น 1
J1-HW,1,RAT,junction,130,-35,,ทางไปห้องน้ำ ราษฎร์อนุรักษ์
J1-HE,1,RAT,junction,149,-35,,หน้างานกายอุปกรณ์
J1-REH,1,RAT,poi,136,-39,0,คลินิกฟื้นฟู
J1-PO,1,RAT,poi,149,-39,0,งานกายอุปกรณ์
J1-WC,1,RAT,poi,130,-40,0,ห้องน้ำ ราษฎร์อนุรักษ์
J1-RL,1,RAT,junction,157,-35,,ทางเดินเส้นสีแดง ราษฎร์อนุรักษ์
J1-ACU,,,poi,,,,คลินิกฝังเข็ม
J2-CHEMO,,,poi,,,,เคมีบำบัด
H1-TB,1,RAT,poi,167,-35,90,คลินิกรักษ์ปอด (วัณโรค)
H2-SJ,1,CHA,junction,131,-3,,หน้าบันไดชยานันท์
H2-CATH,1,CHA,poi,147,-3,90,หน่วยตรวจสวนหัวใจและหลอดเลือด
H2-CHK,,,poi,,,,คลินิกตรวจสุขภาพ
H2-PAL,,,poi,,,,คลินิกบริบาลบรรเทา
H2-CAN,,,poi,,,,คลินิกกัญชาทางการแพทย์
H2-OCC,,,poi,,,,อาชีวเวชกรรม
N-RV2,1,N,junction,121,-52.5,,ทางเข้าวันน่าน
I1-WJ,1,IM,junction,-15.5,-25.4,,หน้าหอผู้ป่วย อายุรกรรม ชั้น 1
I2-WJ,2,IM,junction,-15.5,-25.4,,หน้าหอผู้ป่วย อายุรกรรม ชั้น 2
I3-WJ,3,IM,junction,-15.5,-25.4,,หน้าหอผู้ป่วย อายุรกรรม ชั้น 3
I4-WJ,4,IM,junction,-15.5,-25.4,,หน้าหอผู้ป่วย อายุรกรรม ชั้น 4
I5-WJ,5,IM,junction,-15.5,-25.4,,หน้าหอผู้ป่วย อายุรกรรม ชั้น 5
I6-WJ,6,IM,junction,-15.5,-25.4,,หน้าหอผู้ป่วย อายุรกรรม ชั้น 6
I7-WJ,7,IM,junction,-15.5,-25.4,,หน้าหอผู้ป่วย อายุรกรรม ชั้น 7
S1-ES,1,SIRI,stairs,118,33,0,บันได 2 ฝั่งตะวันออก สิริเวชรักษ์ ชั้น 1
S2-ES,2,SIRI,stairs,118,32,0,บันได 2 ฝั่งตะวันออก สิริเวชรักษ์ ชั้น 2
S2-EJ,2,SIRI,junction,112,32,,หน้าบันไดฝั่งตะวันออก ชั้น 2
S3-ES,3,SIRI,stairs,118,32,0,บันได 2 ฝั่งตะวันออก สิริเวชรักษ์ ชั้น 3
S3-EJ,3,SIRI,junction,112,32,,หน้าบันไดฝั่งตะวันออก ชั้น 3
S4-ES,4,SIRI,stairs,118,32,0,บันได 2 ฝั่งตะวันออก สิริเวชรักษ์ ชั้น 4
S4-EJ,4,SIRI,junction,112,32,,หน้าบันไดฝั่งตะวันออก ชั้น 4
S5-ES,5,SIRI,stairs,118,32,0,บันได 2 ฝั่งตะวันออก สิริเวชรักษ์ ชั้น 5
S5-EJ,5,SIRI,junction,112,32,,หน้าบันไดฝั่งตะวันออก ชั้น 5
S2-A1,2,SIRI,junction,81,29,,โถงชั้น 2 ฝั่งลิฟต์
S2-A2,2,SIRI,junction,88,29,,โถงชั้น 2 หน้าคลินิกตา
S2-A3,2,SIRI,junction,94,29,,โถงชั้น 2 ทางไปห้องน้ำ
S2-A4,2,SIRI,junction,110,29,,โถงชั้น 2 หน้าหู คอ จมูก
S2-A5,2,SIRI,junction,112,29,,โถงชั้น 2 ฝั่งตะวันออก
S2-B1,2,SIRI,junction,81,44,,โถงชั้น 2 ฝั่งหน้าตึก
S2-B2,2,SIRI,junction,112,44,,มุมโถงชั้น 2
S2-A0,2,SIRI,junction,81,18,,หน้าห้องยา ชั้น 2
S2-WC,2,SIRI,poi,94,11,90,ห้องน้ำ สิริเวชรักษ์ ชั้น 2
S3-NK,3,SIRI,junction,74,26,,ประตูข้างลิฟต์ ชั้น 3
S3-A2,3,SIRI,junction,97,26,,โถงชั้น 3 หน้า OPD ศัลยกรรม
S3-A3,3,SIRI,junction,112,26,,โถงชั้น 3 ฝั่งตะวันออก
S3-WC,3,SIRI,poi,112,21,90,ห้องน้ำ สิริเวชรักษ์ ชั้น 3
S4-A9,4,SIRI,junction,112,28,,โถงชั้น 4 ฝั่งตะวันออก
S4-WC,4,SIRI,poi,112,22,90,ห้องน้ำ สิริเวชรักษ์ ชั้น 4
S5-A1,5,SIRI,junction,81,28,,โถงชั้น 5 ฝั่งลิฟต์
S5-A3,5,SIRI,junction,100,28,,กลางโถงชั้น 5
S5-A9,5,SIRI,junction,112,28,,โถงชั้น 5 ฝั่งตะวันออก
S5-C1,5,SIRI,junction,100,34,,หน้าห้องประชุมเล็ก ชั้น 5
S5-B1,5,SIRI,junction,81,44,,โถงชั้น 5 ฝั่งหน้าตึก
S5-A8,5,SIRI,junction,115,28,,ทางไปห้องน้ำ ชั้น 5
S5-SDK,5,SIRI,poi,104,34,180,ห้องประชุมเสี้ยวดอกขาว
S5-CPK,5,SIRI,poi,110,34,180,ห้องประชุมชมพูภูคา
S5-PF,5,SIRI,poi,89,44,180,ห้องภูฟ้า
S5-WC,5,SIRI,poi,115,20,90,ห้องน้ำ สิริเวชรักษ์ ชั้น 5
E1-HB,1,ER,junction,-54,47,,โถงรอตึกฉุกเฉิน ด้านใน
E1-HD,1,ER,junction,-54,38,,หน้าห้องน้ำ ตึกฉุกเฉิน
E1-HE,1,ER,junction,-41,38,,ทางเดินไปลิฟต์ ตึกฉุกเฉิน
E1-HF,1,ER,junction,-41,33,,หัวมุมทางเดินไปลิฟต์
E1-HA,1,ER,junction,-64,43,,หน้าห้องยา ตึกฉุกเฉิน
E1-PH,1,ER,poi,-61.5,43,0,ห้องยา ตึกฉุกเฉิน
E1-FIN,1,ER,poi,-67,43,0,การเงิน ตึกฉุกเฉิน
E1-WC,1,ER,poi,-54,36,270,ห้องน้ำ ตึกฉุกเฉิน ชั้น 1
E1-ST,1,ER,stairs,-21.5,42,90,บันได ตึกฉุกเฉิน ชั้น 1
E2-ST,2,ER,stairs,-19,44.5,0,บันได ตึกฉุกเฉิน ชั้น 2
E3-ST,3,ER,stairs,-19,44.5,0,บันได ตึกฉุกเฉิน ชั้น 3
E4-ST,4,ER,stairs,-21.5,36,90,บันได ตึกฉุกเฉิน ชั้น 4
E1-K,1,ER,junction,-24,42,,หน้าบันได ตึกฉุกเฉิน
E4-K,4,ER,junction,-24,36,,หน้าบันได ตึกฉุกเฉิน ชั้น 4
E2-A,2,ER,junction,-26,44.5,,ทางเดินหน้าหอวิกฤต ชั้น 2
E2-B,2,ER,junction,-38,44.5,,โถงพักคอย ชั้น 2 ตึกฉุกเฉิน
E2-C,2,ER,junction,-38,41,,โถงพักคอย ชั้น 2 ด้านใน
E2-WC,2,ER,poi,-35.5,41,90,ห้องน้ำ ตึกฉุกเฉิน ชั้น 2
E3-A,3,ER,junction,-24,44.5,,ทางเดินชั้น 3 ตึกฉุกเฉิน
E3-B,3,ER,junction,-39,44.5,,โถงพักคอย ชั้น 3 ตึกฉุกเฉิน
E3-WC,3,ER,poi,-39,39,270,ห้องน้ำ ตึกฉุกเฉิน ชั้น 3
E3-MT,3,ER,poi,-56.5,44.5,0,ห้องประชุม ชั้น 3 ตึกฉุกเฉิน
E4-A,4,ER,junction,-35.5,33,,ทางเดินชั้น 4 ตึกฉุกเฉิน
E4-WC,4,ER,poi,-35.5,39,90,ห้องน้ำ ตึกฉุกเฉิน ชั้น 4
V1-HJ,1,WAN,junction,130.2,-72,,หน้าลิฟต์วันน่าน ชั้น 1
V2-HJ,2,WAN,junction,130.2,-72,,หน้าลิฟต์วันน่าน ชั้น 2
V3-HJ,3,WAN,junction,130.2,-72,,หน้าลิฟต์วันน่าน ชั้น 3
V4-HJ,4,WAN,junction,130.2,-72,,หน้าลิฟต์วันน่าน ชั้น 4
V5-HJ,5,WAN,junction,130.2,-72,,หน้าลิฟต์วันน่าน ชั้น 5
V1-WJ,1,N,junction,133.8,-55,,ทางแยกไปห้องน้ำ หน้าวันน่าน
N-WC2,1,N,poi,137.5,-55,90,ห้องน้ำ หน้าตึกวันน่าน
G-P,1,N,junction,125.6,-67.5,,แยกทางตัดสวน หน้าวันน่าน
G-N,1,N,junction,116,-109,,หน้าประตูศูนย์การเรียนรู้
G-E,1,N,junction,125.6,-109,,ข้างป้อมยาม ทางเข้าไปวันน่าน
K-LC,1,K,junction,116,-110.59,,ถนนหน้าศูนย์การเรียนรู้
N-UC,1,N,junction,66,-83.2,,ปากทางเดินใต้ตึกโภชนาการ
U1-W,1,NUT,junction,-0.7,-83.2,,สุดทางเดินใต้ตึกโภชนาการ
W-PR,1,W,junction,-0.7,-44,,เชิงทางลาดอาคารอายุรกรรม
W-PW,1,W,junction,-0.7,-37,,ทางเดินข้างตึกผ่าตัด หน้าอายุรกรรม
W-PO,1,W,junction,-0.7,-20,,ทางเข้าโถงใต้ตึกผ่าตัด ฝั่งอายุรกรรม
O1-W,1,OR,junction,5.5,-20,,โถงใต้ตึกผ่าตัด ฝั่งอายุรกรรม
W-NB,1,W,junction,-10,-37,,ลานหน้าอาคารอายุรกรรม
I1-FS,1,IM,junction,-15.5,-37,,ชานหน้าประตูอาคารอายุรกรรม
I1-RT,1,IM,junction,-20.5,-44,,หัวทางลาดอาคารอายุรกรรม
I1-RL,1,IM,junction,-20.5,-37,,ปลายทางลาดหน้าอาคารอายุรกรรม
I1-MAIN,1,IM,entry,-15.5,-34,180,ประตูหน้าอาคารอายุรกรรม
S1-RT,1,O,junction,70,64,,หัวเลี้ยวทางลาดหน้าสิริเวชรักษ์
S1-OS,1,SIRI,junction,83,57,,หัวบันไดหน้าสิริเวชรักษ์
O-LN,1,O,junction,59,70,,ปากถนนระหว่างอาคารรังสีกับสิริเวชรักษ์
N-LN,1,N,junction,59,33,,ถนนข้างอาคารรังสี
B1-S,1,BYB,entry,-34.5,3,0,ทางเข้าบุญยงค์บริรักษ์ ใต้ซุ้มไม้
C1-GATE,1,F,entry,-79,11.5,0,ทางเข้ารถ อาคารจอดรถ
W-CR,1,W,junction,-62.5,-10,,ทางเดินมีหลังคาหน้าอาคารจอดรถ
S1-BOX,1,SIRI,poi,74.5,57,0,จุดวางพัสดุและอาหารส่ง
S1-PX,1,SIRI,junction,81,57,,หน้าประตูทางออก สิริเวชรักษ์
S1-PE,1,SIRI,junction,86,57,,หน้าประตูทางเข้า สิริเวชรักษ์
S1-KP,1,SIRI,junction,86,51,,หน้าประตูทางเข้า ข้างตู้คิว
S1-PORT,1,SIRI,poi,96.5,57,0,จุดพักคอยผู้ป่วยรถเข็น
S1-EXIT,1,SIRI,entry,81,49,180,ทางออกสิริเวชรักษ์
S1-XE,1,SIRI,junction,81,47,,โถงด้านในประตูทางออก
T1-L,1,NAN,junction,100.5,-93,,หัวบันไดหน้านันทรัตนาคาร
T1-RT,1,NAN,junction,107,-93,,หัวเลี้ยวทางลาดนันทรัตนาคาร
```

### เส้น: from,to,ชนิด,ระยะ,ทิศ,ธง

```
R1-OUT,R1-MAIN,walk,4.0,0,
R1-MAIN,R1-J1,walk,10.0,90,
R1-J1,R1-DESK,walk,4.0,0,
R1-DESK,R1-BLOOD,walk,10.0,0,
R1-BLOOD,R1-JC,walk,13.0,0,
R1-JC,R1-JS,walk,2.0,0,
R1-JS,R1-LIFT,walk,5.0,0,
R1-LIFT,R1-MAM,walk,8.0,0,
R1-MAM,R1-MRI,walk,3.0,0,
R1-JS,R1-ST,walk,3.0,90,
R1-JC,R1-E,walk,8.0,90,
N-D,R1-EX,walk,8.0,90,outdoor
R1-JC,R1-JR,walk,9.0,270,
R1-JR,R1-JW,walk,7.0,270,
R1-JW,R1-WC,walk,24.0,270,
R1-WC,R1-CW,walk,6.0,270,
R1-JR,R1-REG,walk,4.0,180,
R1-JR,R1-US,walk,15.0,0,
R1-JW,R1-JX,walk,15.0,180,
R1-JX,R1-XR,walk,6.0,270,
R1-XR,R1-DENT,walk,5.0,270,
R1-DENT,R1-BMD,walk,5.0,270,
R1-BMD,R1-CT,walk,5.0,270,
R1-CT,R1-FLU,walk,4.0,270,
R3-LIFT,R3-JS,walk,5.0,180,
R3-JS,R3-JC,walk,2.0,180,
R3-JC,R3-SCOPE,walk,8.0,270,
R3-JS,R3-ST,walk,3.0,90,
R3-JC,R3-E,walk,8.0,90,
R3-E,R3-EX,walk,14.0,90,
R4-LIFT,R4-ST,walk,3.0,90,
R4-ST,R4-JB,walk,7.0,180,
R4-JB,R4-JS,walk,5.0,270,
R4-JS,R4-LAB,walk,7.0,270,
R4-DONOR,R4-LIFT,walk,2.0,180,
R4-JB,R4-E,walk,5.0,90,
R4-E,R4-EX,walk,14.0,90,
R4-JS,R4-JM,walk,12.0,180,
R4-JM,R4-WC,walk,2.0,180,
R4-JM,R4-MEET,walk,17.0,270,
R1-LIFT,R3-LIFT,lift,0,,
R1-LIFT,R4-LIFT,lift,0,,
R3-LIFT,R4-LIFT,lift,0,,
R1-ST,R3-ST,stairs,0,, ห้ามรถเข็น
R1-ST,R4-ST,stairs,0,, ห้ามรถเข็น
R3-ST,R4-ST,stairs,0,, ห้ามรถเข็น
S1-W,S1-LIFT,walk,3.0,90,
S1-LIFT,S1-JP,walk,6.0,90,shut=[["opd", "back"]]
S1-JP,S1-JE,walk,5.0,90,shut=[["opd", "back"]]
S1-REC,S1-JC,walk,1.0,270,shut=[["opd", "back"]]
S1-JP,S1-PHARM,walk,12.0,0,shut=[["opd", "back"]]
S1-PHARM,S1-FIN,walk,6.0,0,shut=[["opd", "back"]]
S1-JE,S1-SCR,walk,5.0,180,shut=[["opd", "back"]]
S1-XA,S1-XC,walk,13.0,90,shut=[["opd", "back"]]
S1-XC,S1-XB,walk,11.0,90,shut=[["opd", "back"]]
S1-JC,S1-XC,walk,14.0,180,shut=[["opd", "back"]]
S1-JC,S1-WC,walk,20.0,0,shut=[["opd", "back"]]
S1-GJ,S1-GP,walk,4.0,270,shut=[["opd", "back"]]
S1-GP,S1-FIN,walk,5.0,270,shut=[["opd", "back"]]
S1-GJ,S1-HL,walk,6.0,180,shut=[["opd", "back"]]
S1-HL,S1-JH,walk,12.0,180,shut=[["opd", "back"]]
S1-JE,S1-JH,walk,4.0,90,shut=[["opd", "back"]]
S1-JH,S1-JC,walk,9.0,90,shut=[["opd", "back"]]
S1-HL,S1-PHARM,walk,9.0,270,shut=[["opd", "back"]]
O-J,O-GATE,walk,8.0,180,outdoor
S2-W,S2-LIFT,walk,3.0,90,
S2-LIFT,S2-HUB,walk,6.0,90,
S3-LIFT,S3-HUB,walk,6.0,90,
S4-W,S4-LIFT,walk,3.0,90,
S4-LIFT,S4-HUB,walk,6.0,90,
S5-W,S5-LIFT,walk,3.0,90,
S5-LIFT,S5-HUB,walk,6.0,90,
S1-LIFT,S1-ST,walk,3.0,180,
S2-LIFT,S2-ST,walk,3.0,180,
S3-LIFT,S3-ST,walk,3.0,180,
S4-LIFT,S4-ST,walk,3.0,180,
S5-LIFT,S5-ST,walk,3.0,180,
S1-ST,S2-ST,stairs,0,, ห้ามรถเข็น
S1-ST,S3-ST,stairs,0,, ห้ามรถเข็น
S1-ST,S4-ST,stairs,0,, ห้ามรถเข็น
S1-ST,S5-ST,stairs,0,, ห้ามรถเข็น
S2-ST,S3-ST,stairs,0,, ห้ามรถเข็น
S2-ST,S4-ST,stairs,0,, ห้ามรถเข็น
S2-ST,S5-ST,stairs,0,, ห้ามรถเข็น
S3-ST,S4-ST,stairs,0,, ห้ามรถเข็น
S3-ST,S5-ST,stairs,0,, ห้ามรถเข็น
S4-ST,S5-ST,stairs,0,, ห้ามรถเข็น
R1-CW,W-C,walk,10.0,270,
W-C,E1-J,walk,14.0,270,
E1-J,E1-LIFT,walk,7.0,180,
E-GATE,E-A,walk,8.0,0,outdoor
E-A,E-W,walk,23.0,0,outdoor
E-W,E-DROP,walk,15.0,90,outdoor
E-DROP,E1-ER,walk,15.0,90,outdoor
E-W,E-SW,walk,31.0,0,outdoor
E-SW,E-CP,walk,15.0,90,outdoor
E-A,E-B,walk,15.0,90,outdoor
E-B,O-RF,walk,115.0,90,outdoor
O-RF,R1-OUT,walk,6.0,0,outdoor
W-C,W-RD,walk,17.0,0,
W-RD,W-X,walk,26.0,0,
W-X,W-N,walk,20.0,0,
W-N,I1-DOOR,walk,2.5,270,
E-DROP,E-N,walk,23.0,0,outdoor
E-N,E-CP,walk,8.0,0,outdoor
E-CP,E-NE,walk,16.5,90,outdoor
E-NE,E-BY,walk,28.0,90,outdoor
N-D,N-M,walk,18.0,0,
N-M,N-T,walk,4.0,0,step=4 ห้ามรถเข็น
N-T,N-CAFE,walk,7.0,0,
N-CAFE,N-SHOP,walk,8.0,0,
N-SHOP,N-B,walk,6.0,0,
N-B,N-OS,walk,6.0,0,
N-OS,N-O,walk,4.0,0,
N-O,N-Y,walk,18.0,0,
N-Y,Y1-DOOR,walk,8.0,90,
Y1-DOOR,Y1-J,walk,15.0,90,
Y1-J,Y1-LIFT,walk,4.0,0,
Y1-LIFT,N-R,walk,6.0,0,
N-R,P1-DOOR,walk,4.0,0,
P1-DOOR,P1-LIFT,walk,3.0,0,
Y1-J,Y1-MED2,walk,6.0,90,
V1-LIFT,V2-LIFT,lift,0,,
V1-LIFT,V3-LIFT,lift,0,,
V1-LIFT,V4-LIFT,lift,0,,
V1-LIFT,V5-LIFT,lift,0,,
V2-LIFT,V3-LIFT,lift,0,,
V2-LIFT,V4-LIFT,lift,0,,
V2-LIFT,V5-LIFT,lift,0,,
V3-LIFT,V4-LIFT,lift,0,,
V3-LIFT,V5-LIFT,lift,0,,
V4-LIFT,V5-LIFT,lift,0,,
O3-OR,N3-O,walk,7.0,90,
N3-O,N3-Y,walk,16.5,0,
N3-Y,Y3-JS,walk,11.0,90,
Y3-JS,Y3-J,walk,12.0,90,
Y3-J,Y3-LIFT,walk,4.0,0,
Y3-LIFT,N3-R,walk,6.0,0,
N3-R,P3-LIFT,walk,7.0,0,
Y3-J,Y3-PP,walk,5.0,90,
N3-R,N3-A,walk,29.0,90,
N3-A,N3-B,walk,4.5,0,
N3-B,N3-C,walk,19.8,90,
N3-C,V3-JS,walk,8.5,0,
V3-JS,V3-LJ,walk,11.0,0,
N2-O,N2-Y,walk,16.5,0,
N2-Y,Y2-JS,walk,11.0,90,
Y2-JS,Y2-J,walk,12.0,90,
Y2-J,Y2-LIFT,walk,4.0,0,
Y2-LIFT,N2-R,walk,6.0,0,
N2-R,P2-LIFT,walk,7.0,0,
N2-R,N2-A,walk,29.0,90,
N2-A,N2-B,walk,4.5,0,
N2-B,N2-C,walk,19.8,90,
N4-O,N4-Y,walk,16.5,0,
N4-Y,Y4-JS,walk,11.0,90,
Y4-JS,Y4-J,walk,12.0,90,
Y4-J,Y4-LIFT,walk,4.0,0,
Y4-LIFT,N4-R,walk,6.0,0,
N4-R,P4-LIFT,walk,7.0,0,
N4-R,N4-A,walk,29.0,90,
N4-A,N4-B,walk,4.5,0,
N4-B,N4-C,walk,19.8,90,
N2-O,O2-OR,walk,7.0,270,
N2-Y,D2-DENT,walk,25.0,0,
N2-O,N2-OS,walk,5.5,180,
N2-OS,O2-ST,walk,5.0,270,
N3-O,N3-OS,walk,5.5,180,
N3-OS,O3-ST,walk,5.0,270,
N4-O,N4-OS,walk,5.5,180,
N4-OS,O4-ST,walk,5.0,270,
N-OS,O1-ST,walk,5.0,270,
N2-OS,N2-LB,walk,6.0,180,
N2-LB,N2-SC,walk,24.5,180,
N2-SC,S2-ND,walk,8.0,90,
N3-OS,N3-SC,walk,30.5,180,
N3-SC,S3-ND,walk,8.0,90,
S2-ND,S2-NJ,walk,2.0,90,
S2-NJ,S2-W,walk,18.5,180,
I1-J,I1-LIFT,walk,3.0,270,
I2-J,I2-LIFT,walk,3.0,270,
I3-J,I3-LIFT,walk,3.0,270,
I4-J,I4-LIFT,walk,3.0,270,
I5-J,I5-LIFT,walk,3.0,270,
I6-J,I6-LIFT,walk,3.0,270,
I7-J,I7-LIFT,walk,3.0,270,
I1-LIFT,I2-LIFT,lift,0,,
I1-LIFT,I3-LIFT,lift,0,,
I1-LIFT,I4-LIFT,lift,0,,
I1-LIFT,I5-LIFT,lift,0,,
I1-LIFT,I6-LIFT,lift,0,,
I1-LIFT,I7-LIFT,lift,0,,
I2-LIFT,I3-LIFT,lift,0,,
I2-LIFT,I4-LIFT,lift,0,,
I2-LIFT,I5-LIFT,lift,0,,
I2-LIFT,I6-LIFT,lift,0,,
I2-LIFT,I7-LIFT,lift,0,,
I3-LIFT,I4-LIFT,lift,0,,
I3-LIFT,I5-LIFT,lift,0,,
I3-LIFT,I6-LIFT,lift,0,,
I3-LIFT,I7-LIFT,lift,0,,
I4-LIFT,I5-LIFT,lift,0,,
I4-LIFT,I6-LIFT,lift,0,,
I4-LIFT,I7-LIFT,lift,0,,
I5-LIFT,I6-LIFT,lift,0,,
I5-LIFT,I7-LIFT,lift,0,,
I6-LIFT,I7-LIFT,lift,0,,
I1-DOOR,I1-J,walk,3.0,270,
I1-ST,I2-ST,stairs,0,, ห้ามรถเข็น
I1-ST,I3-ST,stairs,0,, ห้ามรถเข็น
I1-ST,I4-ST,stairs,0,, ห้ามรถเข็น
I1-ST,I5-ST,stairs,0,, ห้ามรถเข็น
I1-ST,I6-ST,stairs,0,, ห้ามรถเข็น
I1-ST,I7-ST,stairs,0,, ห้ามรถเข็น
I2-ST,I3-ST,stairs,0,, ห้ามรถเข็น
I2-ST,I4-ST,stairs,0,, ห้ามรถเข็น
I2-ST,I5-ST,stairs,0,, ห้ามรถเข็น
I2-ST,I6-ST,stairs,0,, ห้ามรถเข็น
I2-ST,I7-ST,stairs,0,, ห้ามรถเข็น
I3-ST,I4-ST,stairs,0,, ห้ามรถเข็น
I3-ST,I5-ST,stairs,0,, ห้ามรถเข็น
I3-ST,I6-ST,stairs,0,, ห้ามรถเข็น
I3-ST,I7-ST,stairs,0,, ห้ามรถเข็น
I4-ST,I5-ST,stairs,0,, ห้ามรถเข็น
I4-ST,I6-ST,stairs,0,, ห้ามรถเข็น
I4-ST,I7-ST,stairs,0,, ห้ามรถเข็น
I5-ST,I6-ST,stairs,0,, ห้ามรถเข็น
I5-ST,I7-ST,stairs,0,, ห้ามรถเข็น
I6-ST,I7-ST,stairs,0,, ห้ามรถเข็น
N2-LB,W2-X,walk,72.0,270,
W2-X,W2-N,walk,20.0,0,
W2-N,I2-DOOR,walk,2.5,270,
I2-DOOR,I2-J,walk,3.0,270,
O1-ST,O2-ST,stairs,0,, ห้ามรถเข็น
O1-ST,O3-ST,stairs,0,, ห้ามรถเข็น
O1-ST,O4-ST,stairs,0,, ห้ามรถเข็น
O2-ST,O3-ST,stairs,0,, ห้ามรถเข็น
O2-ST,O4-ST,stairs,0,, ห้ามรถเข็น
O3-ST,O4-ST,stairs,0,, ห้ามรถเข็น
O1-J,O1-LJ,walk,4.5,180,
O1-LJ,O1-LIFT,walk,3.0,270,
O1-LJ,O1-IS,walk,3.0,90,
O4-J,O4-LJ,walk,6.0,180,
O4-LJ,O4-LIFT,walk,3.0,270,
O4-LJ,O4-IS,walk,3.0,90,
O2-LIFT,O2-LJ,walk,3.0,90,
O2-LJ,O2-J,walk,6.0,0,
O2-J,O2-HD,walk,9.0,90,
O2-OR,O2-HD,walk,7.0,270,
O1-LIFT,O2-LIFT,lift,0,,
O1-LIFT,O4-LIFT,lift,0,,
O2-LIFT,O4-LIFT,lift,0,,
O2-LJ,O2-IS,walk,3.0,90,
O1-IS,O2-IS,stairs,0,, ห้ามรถเข็น
O1-IS,O4-IS,stairs,0,, ห้ามรถเข็น
O2-IS,O4-IS,stairs,0,, ห้ามรถเข็น
N4-O,O4-IN,walk,7.0,270,
O4-IN,O4-NICU,walk,7.0,270,
O4-NICU,O4-SNB,walk,5.0,270,
O4-SNB,O4-J,walk,4.0,270,
N2-C,V2-JS,walk,8.5,0,
V2-JS,V2-LJ,walk,11.0,0,
N4-C,V4-JS,walk,8.5,0,
V4-JS,V4-LJ,walk,11.0,0,
V1-JS,V1-ST,walk,3.2,90,
V1-JS,V1-LJ,walk,11.0,0,
V2-JS,V2-ST,walk,3.2,90,
V3-JS,V3-ST,walk,3.2,90,
V4-JS,V4-ST,walk,3.2,90,
V1-ST,V2-ST,stairs,0,, ห้ามรถเข็น
V1-ST,V3-ST,stairs,0,, ห้ามรถเข็น
V1-ST,V4-ST,stairs,0,, ห้ามรถเข็น
V2-ST,V3-ST,stairs,0,, ห้ามรถเข็น
V2-ST,V4-ST,stairs,0,, ห้ามรถเข็น
V3-ST,V4-ST,stairs,0,, ห้ามรถเข็น
V1-LJ,V1-BJ,walk,12.5,0,
V1-BJ,V1-BS,walk,2.8,270,
V2-LJ,V2-BJ,walk,12.5,0,
V2-BJ,V2-BS,walk,2.8,270,
V3-LJ,V3-BJ,walk,12.5,0,
V3-BJ,V3-BS,walk,2.8,270,
V4-LJ,V4-BJ,walk,12.5,0,
V4-BJ,V4-BS,walk,2.8,270,
V1-BS,V2-BS,stairs,0,, ห้ามรถเข็น
V1-BS,V3-BS,stairs,0,, ห้ามรถเข็น
V1-BS,V4-BS,stairs,0,, ห้ามรถเข็น
V2-BS,V3-BS,stairs,0,, ห้ามรถเข็น
V2-BS,V4-BS,stairs,0,, ห้ามรถเข็น
V3-BS,V4-BS,stairs,0,, ห้ามรถเข็น
V2-BJ,V2-PAL,walk,4.5,0,
V3-BJ,V3-URO,walk,4.5,0,
V4-BJ,V4-ENT,walk,4.5,0,
P3-LIFT,P3-J,walk,4.0,0,
P3-J,P3-SF,walk,2.5,0,
P3-J,P3-SJ,walk,13.0,270,
P3-SJ,N3-W,walk,6.0,270,
N3-W,N3-U,walk,27.5,0,
N3-U,U3-J,walk,4.0,270,
U3-J,U3-PH,walk,26.0,270,
T2-PRI,T2-LIFT,walk,17.0,90,
T4-PRI,T4-LIFT,walk,17.0,90,
T1-DOOR,K-RD,walk,8.0,0,outdoor
K-J,K-GATE,walk,20.6,51,outdoor
K-J,K-FOR,walk,17.3,350,outdoor
K-GATE,K-FOR,walk,19.4,282,outdoor
T1-LIFT,T1-SJ,walk,4.0,90,
T1-SJ,T1-ST,walk,3.5,0,
T2-LIFT,T2-SJ,walk,4.0,90,
T2-SJ,T2-ST,walk,3.5,0,
T3-LIFT,T3-SJ,walk,4.0,90,
T3-SJ,T3-ST,walk,3.5,0,
T4-LIFT,T4-SJ,walk,4.0,90,
T4-SJ,T4-ST,walk,3.5,0,
T1-ST,T2-ST,stairs,0,, ห้ามรถเข็น
T1-ST,T3-ST,stairs,0,, ห้ามรถเข็น
T1-ST,T4-ST,stairs,0,, ห้ามรถเข็น
T2-ST,T3-ST,stairs,0,, ห้ามรถเข็น
T2-ST,T4-ST,stairs,0,, ห้ามรถเข็น
T3-ST,T4-ST,stairs,0,, ห้ามรถเข็น
T1-SJ,T1-J,walk,5.5,90,
T1-LIFT,T2-LIFT,lift,0,,
T1-LIFT,T3-LIFT,lift,0,,
T1-LIFT,T4-LIFT,lift,0,,
T2-LIFT,T3-LIFT,lift,0,,
T2-LIFT,T4-LIFT,lift,0,,
T3-LIFT,T4-LIFT,lift,0,,
P1-LIFT,P1-J,walk,4.0,0,
N-U,N1-N,walk,4.0,0,
N1-N,T1-LIFT,walk,25.0,90,
P5-LIFT,P5-J,walk,4.0,0,
P5-J,P5-SJ,walk,13.0,270,
P2-SJ,P2-ST,walk,4.0,0,
P3-SJ,P3-ST,walk,4.0,0,
P4-SJ,P4-ST,walk,4.0,0,
P5-SJ,P5-ST,walk,4.0,0,
Y2-JS,Y2-ST,walk,4.0,180,
Y3-JS,Y3-ST,walk,4.0,180,
Y4-JS,Y4-ST,walk,4.0,180,
P2-ST,P3-ST,stairs,0,, ห้ามรถเข็น
P2-ST,P4-ST,stairs,0,, ห้ามรถเข็น
P2-ST,P5-ST,stairs,0,, ห้ามรถเข็น
P3-ST,P4-ST,stairs,0,, ห้ามรถเข็น
P3-ST,P5-ST,stairs,0,, ห้ามรถเข็น
P4-ST,P5-ST,stairs,0,, ห้ามรถเข็น
Y2-ST,Y3-ST,stairs,0,, ห้ามรถเข็น
Y2-ST,Y4-ST,stairs,0,, ห้ามรถเข็น
Y3-ST,Y4-ST,stairs,0,, ห้ามรถเข็น
P2-LIFT,P2-J,walk,4.0,0,
P2-J,P2-SJ,walk,13.0,270,
P2-SJ,N2-W,walk,6.0,270,
N2-W,N2-N,walk,31.5,0,
N2-N,T2-PRI,walk,8.0,90,
P4-LIFT,P4-J,walk,4.0,0,
P4-J,P4-SJ,walk,13.0,270,
P4-SJ,N4-W,walk,6.0,270,
N4-W,N4-N,walk,31.5,0,
N4-N,T4-PRI,walk,8.0,90,
N3-U,N3-N,walk,4.0,0,
N3-N,T3-PRI,walk,8.0,90,
T3-PRI,T3-LIFT,walk,17.0,90,
Y1-LIFT,Y2-LIFT,lift,0,,
Y1-LIFT,Y3-LIFT,lift,0,,
Y1-LIFT,Y4-LIFT,lift,0,,
Y1-LIFT,Y5-LIFT,lift,0,,
Y2-LIFT,Y3-LIFT,lift,0,,
Y2-LIFT,Y4-LIFT,lift,0,,
Y2-LIFT,Y5-LIFT,lift,0,,
Y3-LIFT,Y4-LIFT,lift,0,,
Y3-LIFT,Y5-LIFT,lift,0,,
Y4-LIFT,Y5-LIFT,lift,0,,
P1-LIFT,P2-LIFT,lift,0,,
P1-LIFT,P3-LIFT,lift,0,,
P1-LIFT,P4-LIFT,lift,0,,
P1-LIFT,P5-LIFT,lift,0,,
P2-LIFT,P3-LIFT,lift,0,,
P2-LIFT,P4-LIFT,lift,0,,
P2-LIFT,P5-LIFT,lift,0,,
P3-LIFT,P4-LIFT,lift,0,,
P3-LIFT,P5-LIFT,lift,0,,
P4-LIFT,P5-LIFT,lift,0,,
R1-EX,N-V,walk,22.0,0,
N-V,N-T,walk,8.0,270,
N-B,W-X,walk,72.0,270,
N-O,O1-DOOR,walk,7.0,270,
O1-DOOR,O1-J,walk,16.0,270,
S1-LIFT,S2-LIFT,lift,0,,
S1-LIFT,S3-LIFT,lift,0,,
S1-LIFT,S4-LIFT,lift,0,,
S1-LIFT,S5-LIFT,lift,0,,
S2-LIFT,S3-LIFT,lift,0,,
S2-LIFT,S4-LIFT,lift,0,,
S2-LIFT,S5-LIFT,lift,0,,
S3-LIFT,S4-LIFT,lift,0,,
S3-LIFT,S5-LIFT,lift,0,,
S4-LIFT,S5-LIFT,lift,0,,
R1-EX,S1-W,walk,2.0,90,outdoor
R3-EX,S4-W,walk,4.0,90,
R4-EX,S5-W,walk,4.0,90,
P2-J,P2-SM,walk,2.5,0,
P1-J,P1-EJ,walk,10.0,90,
P1-EJ,P1-ES,walk,4.0,180,
P2-J,P2-EJ,walk,10.0,90,
P2-EJ,P2-ES,walk,4.0,180,
P3-J,P3-EJ,walk,10.0,90,
P3-EJ,P3-ES,walk,4.0,180,
P4-J,P4-EJ,walk,10.0,90,
P4-EJ,P4-ES,walk,4.0,180,
P5-J,P5-EJ,walk,10.0,90,
P5-EJ,P5-ES,walk,4.0,180,
P1-ES,P2-ES,stairs,0,, ห้ามรถเข็น
P1-ES,P3-ES,stairs,0,, ห้ามรถเข็น
P1-ES,P4-ES,stairs,0,, ห้ามรถเข็น
P1-ES,P5-ES,stairs,0,, ห้ามรถเข็น
P2-ES,P3-ES,stairs,0,, ห้ามรถเข็น
P2-ES,P4-ES,stairs,0,, ห้ามรถเข็น
P2-ES,P5-ES,stairs,0,, ห้ามรถเข็น
P3-ES,P4-ES,stairs,0,, ห้ามรถเข็น
P3-ES,P5-ES,stairs,0,, ห้ามรถเข็น
P4-ES,P5-ES,stairs,0,, ห้ามรถเข็น
Y5-LIFT,Y5-J,walk,4.0,180,
Y1-MED2,Y1-EJ,walk,4.0,90,
Y1-EJ,Y1-ES,walk,4.0,0,
Y2-J,Y2-LR,walk,3.0,90,
Y2-LR,Y2-EJ,walk,7.0,90,
Y2-EJ,Y2-ES,walk,4.0,0,
Y3-PP,Y3-EJ,walk,5.0,90,
Y3-EJ,Y3-ES,walk,4.0,0,
Y4-J,Y4-EJ,walk,10.0,90,
Y4-EJ,Y4-ES,walk,4.0,0,
Y5-J,Y5-EJ,walk,10.0,90,
Y5-EJ,Y5-ES,walk,4.0,0,
Y1-ES,Y2-ES,stairs,0,, ห้ามรถเข็น
Y1-ES,Y3-ES,stairs,0,, ห้ามรถเข็น
Y1-ES,Y4-ES,stairs,0,, ห้ามรถเข็น
Y1-ES,Y5-ES,stairs,0,, ห้ามรถเข็น
Y2-ES,Y3-ES,stairs,0,, ห้ามรถเข็น
Y2-ES,Y4-ES,stairs,0,, ห้ามรถเข็น
Y2-ES,Y5-ES,stairs,0,, ห้ามรถเข็น
Y3-ES,Y4-ES,stairs,0,, ห้ามรถเข็น
Y3-ES,Y5-ES,stairs,0,, ห้ามรถเข็น
Y4-ES,Y5-ES,stairs,0,, ห้ามรถเข็น
W2-C,E2-J,walk,14.0,270,
E2-J,E2-HUB,walk,7.0,180,
W3-C,E3-J,walk,14.0,270,
E3-J,E3-HUB,walk,7.0,180,
W4-C,E4-J,walk,14.0,270,
E1-LIFT,E1-LF,walk,2.5,270,
E2-HUB,E2-LF,walk,2.5,270,
E3-HUB,E3-LF,walk,2.5,270,
E4-HUB,E4-LF,walk,2.5,270,
E1-LF,E2-LF,lift,0,,
E1-LF,E3-LF,lift,0,,
E1-LF,E4-LF,lift,0,,
E2-LF,E3-LF,lift,0,,
E2-LF,E4-LF,lift,0,,
E3-LF,E4-LF,lift,0,,
W2-X,W2-C,walk,43.0,180,
W3-C,W3-N,walk,63.0,0,
W3-N,I3-DOOR,walk,2.5,270,
I3-DOOR,I3-J,walk,3.0,270,
W3-C,R3-CW,walk,10.0,90,
W4-C,W4-N,walk,63.0,0,
W4-N,I4-DOOR,walk,2.5,270,
I4-DOOR,I4-J,walk,3.0,270,
W4-C,R4-CW,walk,10.0,90,
R3-CW,R3-SCOPE,walk,38.0,90,
R4-CW,R4-JW,walk,7.0,90,
R4-JW,R4-JH,walk,12.0,180,
R4-JH,R4-MEET,walk,20.0,90,
R1-EX,S1-FW,walk,24.0,180,
N-V,N-RW,walk,6.0,0,
N-R1,S1-DG,walk,3.0,180,
S1-DG,S1-GJ,walk,7.0,180,shut=[["opd", "back"]]
N-RT,N-WC,walk,2.0,180,
N-RW,N-R1,walk,20.0,90,
N-R1,N-RT,walk,9.0,90,
N-RT,N-R3,walk,11.0,90,
N-R3,S1-RE,walk,11.0,90,
N-R3,S1-D3,walk,3.0,180,
S1-D3,S1-JM,walk,13.0,180,shut=[["opd", "back"]]
S1-JM,S1-MED,walk,4.0,90,shut=[["opd", "back"]]
S1-JM,S1-JG,walk,12.0,180,shut=[["opd", "back"]]
S1-RE,N-HC,walk,8.0,0,
N-HW,H1-DOOR,walk,16.0,90,
N-HC,H2-DOOR,walk,6.0,90,
O-AMZ,S1-EF,walk,21.0,0,outdoor
S1-FX,S1-DF,walk,3.0,0,
S1-DF,S1-XB,walk,7.0,0,shut=[["opd", "back"]]
S1-XB,S1-JG,walk,14.0,0,shut=[["opd", "back"]]
S1-FX,S1-ATM,walk,7.0,90,
S1-ATM,S1-EF,walk,4.0,90,
S1-EF,S1-RE,walk,52.0,0,
N-OS,N-XJ,walk,59.0,90,
N-HC,N-HW,walk,9.5,0,
N-HW,N-XJ,walk,3.5,0,
N-XJ,N-XB,walk,4.0,0,
N-XB,N-HJ,walk,7.5,0,
N-HJ,N-SJ2,walk,12.5,0,
N-SJ2,N-RV,walk,8.0,0,
N-XB,N-BUD,walk,5.0,90,
N-HJ,J1-T,walk,15.0,90,
J1-T,J1-DOOR,walk,3.5,0,
D1-H,D1-SJ,walk,5.0,0,
D1-SJ,D1-ST,walk,2.0,90,
D2-ST,D2-DENT,walk,3.0,180,
D1-ST,D2-ST,stairs,0,, ห้ามรถเข็น
N-Y,N-DJ,walk,21.0,0,
N-DJ,D1-H,walk,3.0,270,
D1-H,D1-PT,walk,3.0,270,
N-DJ,N-G,walk,4.0,90,
N-G,N1-W,walk,11.0,0,
N-G,P1-J,walk,19.0,90,
P1-EJ,G-R,walk,12.0,90,
G-R,G-M,walk,8.5,0,
G-M,G-L,walk,14.0,0,
G-L,G-T,walk,15.5,0,
G-T,T1-DOOR,walk,6.5,270,
G-M,G-Y,walk,10.0,90,step=3 ห้ามรถเข็น
G-L,G-C,walk,10.0,90,
G-C,G-W,walk,8.6,90,
G-W,G-V,walk,9.5,180,
V1-LJ,V1-PSY,walk,3.2,90,
N1-A,N1-AS,walk,4.0,180,
N2-A,N2-AS,walk,4.0,180,
N3-A,N3-AS,walk,4.0,180,
N4-A,N4-AS,walk,4.0,180,
N1-AS,N2-AS,stairs,0,, ห้ามรถเข็น
N1-AS,N3-AS,stairs,0,, ห้ามรถเข็น
N1-AS,N4-AS,stairs,0,, ห้ามรถเข็น
N2-AS,N3-AS,stairs,0,, ห้ามรถเข็น
N2-AS,N4-AS,stairs,0,, ห้ามรถเข็น
N3-AS,N4-AS,stairs,0,, ห้ามรถเข็น
N-R,N1-A,walk,29.0,90,
N1-A,N-RV,walk,7.0,90,
N-SJ2,N-SH2,walk,3.0,270,
U1-SJ,U1-ST,walk,3.8,0,
U2-SJ,U2-ST,walk,3.5,0,
U3-SJ,U3-ST,walk,3.5,0,
U1-DOOR,U1-SJ,walk,31.0,270,
U1-ST,U2-ST,stairs,0,, ห้ามรถเข็น
U1-ST,U3-ST,stairs,0,, ห้ามรถเข็น
U2-ST,U3-ST,stairs,0,, ห้ามรถเข็น
U3-PH,U3-SJ,walk,5.0,270,
U3-SJ,U3-PAY,walk,5.0,270,
N1-W,N-UR,walk,10.0,0,
N-UR,U2-RT,walk,30.0,270,ramp=1
U2-RT,U2-NU,walk,6.5,0,
U2-NU,U2-SJ,walk,5.0,270,
N-U,K-RW,walk,17.5,0,outdoor
K-RW,K-RD,walk,34.5,88,outdoor
J1-DOOR,J1-H,walk,4.0,0,
J1-H,J1-REH,walk,4.0,0,
J1-H,J1-HW,walk,6.0,270,
J1-HW,J1-WC,walk,5.0,0,
J1-H,J1-HE,walk,13.0,90,
J1-HE,J1-RL,walk,8.0,90,
J1-HE,J1-PO,walk,4.0,0,
J1-RL,H1-TB,walk,10.0,90,
H2-DOOR,H2-SJ,walk,4.0,90,
H2-SJ,H2-CATH,walk,16.0,90,
N-RV,N-RV2,walk,4.5,0,
N-RV2,N-VF,walk,4.6,90,
I1-J,I1-WJ,walk,4.6,180,
I1-WJ,I1-ST,walk,2.9,180,
I1-WJ,I1-ICU,walk,4.0,270,
I2-J,I2-WJ,walk,4.6,180,
I2-WJ,I2-ST,walk,2.9,180,
I3-J,I3-WJ,walk,4.6,180,
I3-WJ,I3-ST,walk,2.9,180,
I3-WJ,I3-F,walk,4.0,270,
I4-J,I4-WJ,walk,4.6,180,
I4-WJ,I4-ST,walk,2.9,180,
I4-WJ,I4-M,walk,4.0,270,
I5-J,I5-WJ,walk,4.6,180,
I5-WJ,I5-ST,walk,2.9,180,
I5-WJ,I5-M,walk,4.0,270,
I6-J,I6-WJ,walk,4.6,180,
I6-WJ,I6-ST,walk,2.9,180,
I6-WJ,I6-P,walk,4.0,270,
I7-J,I7-WJ,walk,4.6,180,
I7-WJ,I7-ST,walk,2.9,180,
I7-WJ,I7-P,walk,4.0,270,
I2-WJ,I2-SM,walk,4.0,270,
S2-EJ,S2-ES,walk,6.0,90,
S3-EJ,S3-ES,walk,6.0,90,
S4-EJ,S4-ES,walk,6.0,90,
S5-EJ,S5-ES,walk,6.0,90,
S1-JG,S1-ES,walk,8.0,90,shut=[["opd", "back"]]
S1-ES,S2-ES,stairs,0,,shut=[["opd", "back"]] ห้ามรถเข็น
S1-ES,S3-ES,stairs,0,,shut=[["opd", "back"]] ห้ามรถเข็น
S1-ES,S4-ES,stairs,0,,shut=[["opd", "back"]] ห้ามรถเข็น
S1-ES,S5-ES,stairs,0,,shut=[["opd", "back"]] ห้ามรถเข็น
S2-ES,S3-ES,stairs,0,, ห้ามรถเข็น
S2-ES,S4-ES,stairs,0,, ห้ามรถเข็น
S2-ES,S5-ES,stairs,0,, ห้ามรถเข็น
S3-ES,S4-ES,stairs,0,, ห้ามรถเข็น
S3-ES,S5-ES,stairs,0,, ห้ามรถเข็น
S4-ES,S5-ES,stairs,0,, ห้ามรถเข็น
S2-HUB,S2-A1,walk,4.0,0,
S2-A1,S2-A0,walk,11.0,0,
S2-A0,S2-FIN,walk,2.0,0,
S2-A0,S2-PHARM,walk,2.0,270,
S2-A1,S2-A2,walk,7.0,90,
S2-A2,S2-A3,walk,6.0,90,
S2-A3,S2-A4,walk,16.0,90,
S2-A4,S2-A5,walk,2.0,90,
S2-A5,S2-EJ,walk,3.0,180,
S2-EJ,S2-OBG,walk,6.0,180,
S2-OBG,S2-B2,walk,6.0,180,
S2-A2,S2-EYE,walk,15.0,0,
S2-A3,S2-WC,walk,18.0,0,
S2-A4,S2-ENT,walk,9.0,0,
S2-HUB,S2-B1,walk,11.0,180,
S2-B1,S2-SSO,walk,9.0,180,
S2-B1,S2-PED,walk,15.0,90,
S2-PED,S2-B2,walk,16.0,90,
S3-ND,S3-NJ,walk,4.0,90,
S3-NJ,S3-NK,walk,11.5,180,
S3-NK,S3-OPDS,walk,7.0,90,
S3-OPDS,S3-HUB,walk,7.0,180,
S3-OPDS,S3-A2,walk,16.0,90,
S3-A2,S3-A3,walk,15.0,90,
S3-A3,S3-EJ,walk,6.0,180,
S3-A2,S3-SUR,walk,9.0,0,
S3-HUB,S3-ORT,walk,11.0,180,
S3-A3,S3-WC,walk,5.0,0,
S4-HUB,S4-ADM,walk,5.0,0,
S4-ADM,S4-A9,walk,31.0,90,
S4-A9,S4-EJ,walk,4.0,180,
S4-A9,S4-WC,walk,6.0,0,
S5-HUB,S5-A1,walk,5.0,0,
S5-A1,S5-PED,walk,6.0,90,
S5-PED,S5-MT5,walk,9.0,90,
S5-MT5,S5-A3,walk,4.0,90,
S5-A3,S5-MED,walk,5.0,90,
S5-MED,S5-A9,walk,7.0,90,
S5-A9,S5-A8,walk,3.0,90,
S5-A8,S5-WC,walk,8.0,0,
S5-A9,S5-EJ,walk,4.0,180,
S5-A3,S5-C1,walk,6.0,180,
S5-C1,S5-SDK,walk,4.0,90,
S5-SDK,S5-CPK,walk,6.0,90,
S5-HUB,S5-B1,walk,11.0,180,
S5-B1,S5-HED,walk,3.0,180,
S5-B1,S5-PF,walk,8.0,90,
E1-ER,E1-HB,walk,10.0,90,
E1-HB,E1-HD,walk,9.0,0,
E1-HD,E1-HE,walk,13.0,90,
E1-HE,E1-HF,walk,5.0,0,
E1-ER,E1-HA,walk,4.0,0,
E1-HA,E1-PH,walk,2.5,90,
E1-HA,E1-FIN,walk,3.0,270,
E1-HD,E1-WC,walk,2.0,0,
E1-LIFT,E1-K,walk,2.0,180,
E1-K,E1-ST,walk,2.5,90,
E1-J,E1-PMC,walk,8.5,270,
E1-PMC,E1-HF,walk,8.5,270,
E4-J,E4-K,walk,3.0,180,
E4-K,E4-HUB,walk,4.0,180,
E4-K,E4-ST,walk,2.5,90,
E2-HUB,E2-NICU,walk,4.5,180,
E2-NICU,E2-A,walk,2.0,270,
E2-A,E2-B,walk,12.0,270,
E2-B,E2-C,walk,3.5,0,
E2-C,E2-ICU,walk,9.5,270,
E2-ICU,E2-BURN,walk,19.0,270,
E2-NICU,E2-ST,walk,5.0,90,
E2-C,E2-WC,walk,2.5,90,
E3-HUB,E3-A,walk,4.5,180,
E3-A,E3-TR,walk,8.0,270,
E3-TR,E3-B,walk,7.0,270,
E3-B,E3-MT,walk,17.5,270,
E3-A,E3-ST,walk,5.0,90,
E3-B,E3-WC,walk,5.5,0,
E4-J,E4-A,walk,11.5,270,
E4-A,E4-WC,walk,6.0,180,
E4-WC,E4-MSO,walk,6.0,180,
V1-LJ,V1-HJ,walk,3.6,270,
V1-HJ,V1-LIFT,walk,3.0,0,
V2-LJ,V2-HJ,walk,3.6,270,
V2-HJ,V2-LIFT,walk,3.0,0,
V3-LJ,V3-HJ,walk,3.6,270,
V3-HJ,V3-LIFT,walk,3.0,0,
V4-LJ,V4-HJ,walk,3.6,270,
V4-HJ,V4-LIFT,walk,3.0,0,
V5-LJ,V5-HJ,walk,3.6,270,
V5-HJ,V5-LIFT,walk,3.0,0,
N-VF,V1-J,walk,8.2,90,
V1-DOOR,V1-JS,walk,4.0,0,
V1-J,V1-WJ,walk,2.5,0,
V1-WJ,V1-DOOR,walk,2.0,0,
V1-WJ,N-WC2,walk,3.7,90,
G-Y,G-P,walk,8.6,90,
G-P,G-V,walk,4.5,0,
G-V,V1-HJ,walk,4.6,90,
N-VF,G-P,walk,15.0,0, ห้ามรถเข็น
K-RD,K-LC,walk,16.5,70,outdoor
K-LC,K-J,walk,11.5,73,outdoor
K-LC,G-N,walk,1.6,180,
G-N,L-LC,walk,2.7,180,
G-W,G-E,walk,27.5,0,
G-E,K-J,walk,5.2,16,outdoor
L-LC,K-EQ,walk,3.5,90,
N-RV2,N-SH1,walk,3.0,270,
N-UR,N-UC,walk,3.2,0,
N-UC,N-U,walk,3.3,0,
N-UC,U1-DOOR,walk,4.0,270,
U1-SJ,U1-W,walk,31.7,270,quiet
U1-W,W-PR,walk,39.2,180,quiet
W-PR,W-PW,walk,7.0,180,
W-PW,W-PO,walk,17.0,180,
W-PO,O1-W,walk,6.2,90,wheel_extra=30
O1-W,O1-J,walk,33.5,90,wheel_extra=30
W-PW,W-NB,walk,9.3,270,
W-NB,I1-FS,walk,5.5,270,step=8 ห้ามรถเข็น
W-NB,W-N,walk,7.0,180,step=7 ห้ามรถเข็น
W-PR,I1-RT,walk,19.8,270,
I1-RT,I1-RL,walk,7.0,180,
I1-RL,I1-FS,walk,5.0,90,
I1-FS,I1-MAIN,walk,3.0,180,
I1-MAIN,I1-J,walk,4.0,180,
O-J,S1-DROP,walk,11.0,90,outdoor
S1-DROP,S1-OUT,walk,5.0,90,outdoor
S1-DROP,S1-RP,walk,6.0,0,outdoor
S1-RP,S1-RT,walk,8.0,270,
S1-RT,S1-FW,walk,7.0,0,
S1-OUT,S1-OS,walk,13.0,0,step=5 ห้ามรถเข็น
O-RF,O-LN,walk,23.0,90,outdoor
O-LN,O-J,walk,8.0,90,outdoor
R1-E,N-LN,walk,5.0,90,outdoor
N-LN,N-D,walk,3.0,90,outdoor
O-LN,N-LN,walk,37.0,0,outdoor extra=25 ห้ามรถเข็น
E-BY,W-RD,walk,24.5,90,outdoor
E-BY,B1-S,walk,13.0,0,outdoor
B1-S,B1-DOOR,walk,6.0,0,
E-CP,C1-GATE,walk,4.5,0,outdoor
C1-DOOR,W-CR,walk,4.0,90,
W-CR,W-X,walk,52.5,90,
W-CR,E-NE,walk,26.0,180,outdoor extra=15 ห้ามรถเข็น
S1-FW,S1-BOX,walk,4.5,90,
S1-BOX,S1-PX,walk,6.5,90,
S1-PX,S1-OS,walk,2.0,90,
S1-OS,S1-PE,walk,3.0,90,
S1-PE,S1-INFO,walk,6.0,90,
S1-INFO,S1-PORT,walk,4.5,90,
S1-PORT,S1-FX,walk,13.5,90,
S1-PE,S1-KP,walk,6.0,0,
S1-KP,S1-ENTRY,walk,2.0,0,
S1-KP,S1-KIOSK,walk,2.0,90,
S1-SCR,S1-XA,walk,9.0,180,shut=[["opd", "back"]]
S1-JP,S1-XE,walk,14.0,180,shut=[["opd", "back"]]
S1-XE,S1-XA,walk,5.0,90,shut=[["opd", "back"]]
S1-XA,S1-ENTRY,walk,2.0,180,shut=[["opd", "back"]] against="S1-ENTRY"
S1-XE,S1-EXIT,walk,2.0,180,shut=[["opd", "back"]] against="S1-XE"
S1-EXIT,S1-PX,walk,8.0,180,
T1-J,T1-L,walk,2.5,0,
T1-L,T1-DOOR,walk,4.0,0,step=7 ห้ามรถเข็น
T1-L,T1-RT,walk,6.5,90,
T1-RT,G-T,walk,4.0,0,
```
