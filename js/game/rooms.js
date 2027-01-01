// ผังห้องแบบย่อสำหรับโหมดเกม: ใช้ plans.json ชุดเดียวกับแผนที่ 2 มิติ เก็บเฉพาะห้องใหญ่ ห้องที่เป็นปลายทาง และทางเดินหลัก
// พื้นที่เฉพาะเจ้าหน้าที่คงเป็นลายทแยง ไม่แสดงผนังข้างใน ชั้นที่ยังไม่มีแปลนเห็นแค่แนวทางเดิน ไม่เดาห้องเพิ่ม
const GameRooms = (() => {
  const ROOM = 11, HALL = 40, LONG = 2, NEAR = .9; // ตารางเมตร, ตารางเมตร, ผนังสั้นสุด, ระยะที่ถือว่าเป็นผนังของห้องนั้น
  const pts = (a, i = 0) => { const o = []; for (; i < a.length; i += 2) o.push([a[i] / 10, a[i + 1] / 10]); return o; }, area = p => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0)) / 2;
  const off = (x, y, p) => { let d = 1e9; p.forEach(([a, b], i) => { const [u, v] = p[(i + 1) % p.length], dx = u - a, dy = v - b, k = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a - dx * k, y - b - dy * k)); }); return d; };
  // ต่อผนังแนวเดียวกันที่ห่างกันไม่ถึงครึ่งเมตร ช่องประตูยังเปิดอยู่
  function join(w) {
    const H = [], V = [], rest = []; for (let i = 0; i < w.length; i += 4) { const [a, b, c, d] = [w[i], w[i + 1], w[i + 2], w[i + 3]].map(v => v / 10); if (Math.abs(b - d) < .15) H.push([(b + d) / 2, Math.min(a, c), Math.max(a, c)]); else if (Math.abs(a - c) < .15) V.push([(a + c) / 2, Math.min(b, d), Math.max(b, d)]); else rest.push([a, b, c, d]); }
    const run = L => { L.sort((p, q) => Math.round(p[0] / .4) - Math.round(q[0] / .4) || p[1] - q[1]); const o = []; for (const s of L) { const l = o.at(-1); if (l && Math.abs(l[0] - s[0]) < .35 && s[1] - l[2] < .5) l[2] = Math.max(l[2], s[2]); else o.push([...s]); } return o; };
    return [...run(H).map(([c, a, b]) => [a, c, b, c]), ...run(V).map(([c, a, b]) => [c, a, c, b]), ...rest];
  }
  const memo = new Map();
  function floor(plans, b, f) {
    const key = b.id + f; if (memo.has(key)) return memo.get(key); const p = plans?.[b.id]?.[f]; let o;
    if (p) {
      const named = new Set(Object.values(p.rm || {})), rooms = [], halls = []; p.g.forEach((r, i) => { const q = pts(r, 1), a = area(q); if (r[0] === 0 && (a >= ROOM || named.has(i))) rooms.push(q); if (r[0] === 1 && a >= HALL) halls.push(q); }); const staff = p.s.map(s => pts(s)), keep = [...rooms, ...staff, ...halls];
      const walls = join(p.w).filter(([a, c, d, e]) => Math.hypot(d - a, e - c) >= LONG && keep.some(q => [.15, .5, .85].every(k => off(a + (d - a) * k, c + (e - c) * k, q) < NEAR)));
      o = { rooms, halls, staff, walls };
    } else { // ยังไม่มีแปลน
      const k = typeof Floors === 'undefined' ? { floor: { 2: [] }, walls: [] } : Floors.plan(b, f), r4 = ([x, y, w, h]) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
      o = { rooms: [], staff: [], halls: k.floor[2].map(r4), walls: k.walls.filter(([, , w, h]) => Math.max(w, h) >= LONG).map(([x, y, w, h]) => w > h ? [x, y + h / 2, x + w, y + h / 2] : [x + w / 2, y, x + w / 2, y + h]) };
    }
    memo.set(key, o); return o;
  }
  return { floor };
})();
