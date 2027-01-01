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
// โหมดเกม โหลดไฟล์เมื่อกดเข้าเล่นเท่านั้น หน้านำทางจึงไม่หนักขึ้น ใช้แผนที่จริงเป็นกระดาน แผนที่ที่ไม่มีจุดครบ ปุ่มโทรจะโทรออกตามปกติ
const gameOk = () => ['I5-M', 'O3-OR', 'R4-DONOR', 'T3-PRI', 'L-LC', 'C1-DOOR'].every(node); let gameLoad = null;
async function playGame() {
  if (!gameOk() || !$('game').hidden) return; const b = $('dDial'); b.classList.add('wait'); if (!b.open) b.showModal();
  try {
    gameLoad ||= (async () => { const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'js/game/game.css'; const ok = new Promise(r => css.onload = css.onerror = r); document.head.append(css); for (const f of ['levels', 'sound', 'cloud', 'glb', 'chibi', 'world', 'game']) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/game/${f}.js`; s.onload = ok; s.onerror = no; document.head.append(s); }); await ok; return (await fetch('map.json')).json(); })();
    const raw = await gameLoad; window.speechSynthesis?.cancel(); show('game'); await Game.open(raw, () => home());
  } catch (e) { console.error(e); gameLoad = null; home(); } finally { b.classList.remove('wait'); b.close(); }
}
function show(v) { S.view = v; for (const k of ['plan', 'nav', 'lift', 'done', 'scan', 'campus', 'moves', 'desk', 'pass', 'game']) $(k).hidden = k !== v; document.body.classList.toggle('mapping', v === 'campus' || v === 'game'); { const gold = v === 'desk' || v === 'pass'; document.body.classList.toggle('staff', gold); document.querySelector('meta[name=theme-color]').content = gold ? '#f2cf1c' : '#4a2852'; } if (v !== 'scan') stopPeek(); if (v !== 'nav') { clearTimeout(autoT); stopCam(); } stage(); }
function bg(id, n, h, back) { const src = n.checkpoint_img || (map.demo && Scene.ok ? Scene.snap(n, h, back, 640, 420) : ''); $(id).style.backgroundImage = src ? `url("${src}")` : ''; }

const tie = Route.tie;
// ห้องที่ไปล่าสุด: เก็บในเครื่องนี้เท่านั้น 5 ห้อง ครบ 7 วันลบเอง
const recent = () => (store.get('recent') || []).map(x => x && { ...x, id: map.resolve(x.id) }).filter(x => x && node(x.id) && Date.now() - x.at < KEEP);
function visit(id) { store.set('recent', [{ id, at: Date.now() }, ...recent().filter(x => x.id !== id)].slice(0, 5)); }

// หน้าแรกคือแผนที่ (campus.js) ส่วนนี้เตรียมการ์ดเตือนที่ลอยเหนือช่องค้นหา  scanned = เพิ่งสแกนป้ายมา
// Resolve the selected route against the current moving schedule and accessibility settings.
let tourLoad;
function tourAvailable(from='S1-ENTRY', dest='R4-LAB') {
  return Scene.ok && map.draft && node(from) && node(dest) && pl(from)!==pl(dest) && can(from,dest);
}
async function tour(from='S1-ENTRY', dest='R4-LAB', way=0) {
  if (!tourAvailable(from,dest)) return;
  const choice=ways(from,dest)[way];
  if (!choice?.st.length) return;
  try {
    await (tourLoad ||= Promise.all(['link','script'].map(tag => new Promise((resolve,reject) => {
      const el=document.createElement(tag);
      if (tag==='link') { el.rel='stylesheet'; el.href='js/tour.css'; }
      else el.src='js/tour.js';
      el.onload=resolve;
      el.onerror=()=>{ el.remove(); reject(Error(tag)); };
      document.head.append(el);
    }))));
    await window.Tour.loadLooks();
    if (!tourAvailable(from,dest) || ways(from,dest)[way]!==choice) return;
    const resume = S.auto && !S.real && S.view === 'nav';
    if (resume) clearTimeout(autoT);
    window.Tour.open({from,dest,way}, () => {
      if (resume && S.auto && !S.real && S.view === 'nav') autoT=setTimeout(advance,1900);
    });
  } catch {
    tourLoad=null;
    tip(L('เปิดทัวร์ไม่ได้ กรุณาลองอีกครั้ง','Could not open the tour. Please try again.'));
  }
}
$('tourLab').onclick=()=>tour();
function tourLink(id) {
  const dest=id ? map.resolve(id) : 'R4-LAB';
  // Keep Back local to the preview, without reopening it on hashchange.
  history.replaceState(null,'',location.pathname+location.search);
  if (dest && tourAvailable('S1-ENTRY',dest)) return tour('S1-ENTRY',dest);
  tip(L('ยังดูทัวร์เส้นทางนี้ไม่ได้','This tour is unavailable.'));
}
function home(scanned) {
  $('tourLab').hidden=!tourAvailable();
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
function onFloor() { floorExit=true; clearTimeout(autoT); const n = node(S.start); S.steps = route(S.start, S.dest) || []; S.idx = 0; if (!S.steps.length) return S.start === S.dest ? arrive() : plan(S.dest); begin(Route.mod(n.door_heading + 180)); if (S.view === 'nav' && S.ar === 'cam') startCam(); else if (S.view === 'nav' && S.ar === 'photo') $('file').click(); S.ar = null; }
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
// One in-flight request. Each leg owns its queue, deadline and idle release.
// The graph stays on this device. No coordinates leave the worker/page pair.
function createPosition(apply, fallback) {
  let worker, walk, loading, current, serial = 0, bound;
  function prepare() {
    if (!loading) loading = fetch('walk.geojson').then(r => {
      if (!r.ok) throw Error('walk');
      return r.json();
    }).then(data => { walk = data; }).catch(() => { loading = null; });
    if (worker) return;
    try {
      const w = worker = new Worker('js/locate.worker.js');
      w.onerror = w.onmessageerror = () => {
        if (worker !== w) return;
        if (current) fail(current);
        else close();
      };
      w.onmessage = ({data}) => {
        const c = current, m = c?.waiting;
        if (worker !== w || !m || data?.id !== m.id) return;
        if (performance.now() - m.sent > 100 || data.error ||
            ![data.along,data.off,data.conf].every(Number.isFinite)) return fail(c);
        clearTimeout(c.timer);
        c.waiting = null;
        c.pending = data.pending || 0;
        if (m.type === 'init') bound = c.key;
        if (m.type === 'step' || m.type === 'flush') {
          const used = c.unapplied - c.pending - c.queue.reduce((n,r)=>n+(r.k||0),0);
          c.unapplied -= used;
          if (used > 0) apply(c.leg,data,used);
        }
        pump(c);
      };
    } catch { close(); }
  }
  function cancel() {
    clearTimeout(current?.timer);
    clearTimeout(current?.idle);
    current = null;
  }
  function close() {
    cancel();
    worker?.terminate();
    worker = bound = null;
  }
  function fail(c) {
    if (current !== c) return;
    close();
    fallback(c.leg,c.unapplied);
  }
  function pump(c) {
    if (current !== c || c.waiting) return;
    const m = c.queue.shift();
    if (!m) {
      if (c.pending) c.idle = setTimeout(() => {
        if (current !== c) return;
        c.queue.push({type:'flush'});
        pump(c);
      }, Math.max(0,1500 - (performance.now()-c.lastStep)));
      return;
    }
    if (m.type==='init') bound=null;
    m.id = ++serial;
    c.waiting = {type:m.type,id:m.id,sent:performance.now()};
    c.timer = setTimeout(()=>fail(c),100);
    try { worker.postMessage(m); } catch { fail(c); }
  }
  function start(leg,key,data,config,action) {
    cancel();
    if (!walk || !worker) return;
    const queue = [];
    if (bound!==key || action==='init') queue.push({type:'init',walk,...config(),...data});
    if (action!=='init') queue.push({type:action,...data});
    current = {leg,key,queue,unapplied:0};
    pump(current);
  }
  function step(leg,k,yaw) {
    const c = current;
    if (!c || c.leg !== leg) return false;
    clearTimeout(c.idle);
    c.lastStep = performance.now();
    c.unapplied += k;
    c.queue.push({type:'step',k,yaw});
    pump(c);
    return true;
  }
  // Automatic turn during apply(): the reply has been consumed. Keep
  // unposted steps and the posterior without inventing a confirmed fix.
  function transfer(leg) {
    if (!current || current.waiting) return cancel();
    current.leg=leg;
  }
  return {prepare,start,step,cancel,close,transfer,get active(){return !!current;}};
}

// The PF owns both yaw and distance until the current instruction falls back.
const pfEnabled = new URLSearchParams(location.search).get('pf') !== '0';
const pf = createPosition(estimateStep, fallbackLeg);
let calibrated = false, floorExit = false, failedLeg = null, passingTurn = false;
const usePF = () => pfEnabled && map.draft && !S.wheel;
const soft = reason => reason === 'along' || reason === 'weak';

// Route.steps groups consecutive edges. along always starts at edge.from,
// including when the instruction traverses the underlying edge in reverse.
function spans(s) {
  let from=s.from, start=0;
  return s.edges.map(e=>{
    const reverse=e.to===from, to=reverse ? e.from : e.to;
    const a=node(from), b=node(to), length=Math.hypot(a.x-b.x,a.y-b.y);
    const span={e,from,to,start,reverse,length};
    start+=e.distance_m;
    from=to;
    return span;
  });
}
function instructionDistance(s,q) {
  const part=spans(s).find(p=>p.e.id===q.edge);
  if (!part || !part.length) return null;
  const ratio=Math.max(0,Math.min(1,q.along/part.length));
  return part.start+part.e.distance_m*(part.reverse ? 1-ratio : ratio);
}
function syncPF(action='fix') {
  const s=onWalk();
  if (!usePF() || !s || failedLeg===s || !calibrated || !raw || document.hidden ||
      leg.proposal || $('dCal').open || (leg.low && !soft(leg.low))) return;
  pf.prepare();
  const parts=spans(s), part=parts.find(p=>leg.pg<p.start+p.e.distance_m) || parts.at(-1);
  const a=node(part.from), b=node(part.to), t=(leg.pg-part.start)/part.e.distance_m;
  const yaw=rawYaw(), data={yaw,heading:Route.mod(yaw+off),floor:a.floor,edge:part.e.id,
    x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  const config=()=>{
    const shut=closed();
    return {edges:map.edges.filter(e=>e.kind==='walk' && !e.closed && !e.staff && !shut.has(e.id))
      .map(({id,kind,from,to})=>({id,kind,from,to})),
      route:S.steps.slice(S.idx).flatMap(w=>w.kind==='walk' ? w.edges.map(e=>e.id) : []),
      stride:pace(), n:500};
  };
  pf.start(s,S.steps,data,config,floorExit ? 'setFloor' : action);
  if (pf.active) floorExit=false;
}
// สรุปการเดินจริงไว้ดูในโหมดเจ้าหน้าที่ เก็บในเครื่องนี้ มีแต่จำนวนครั้ง ไม่มีตำแหน่ง
function tally(k) { const t = store.get('pfLog') || {}; t[k] = (t[k] || 0) + 1; store.set('pfLog', t); walkLog(); }
function walkLog() { const t = store.get('pfLog'), e = $('walkLog'); if (!e) return; e.hidden = !t || !usePF(); if (t) e.textContent = L(`ผลเดินจริง: คำนวณ ${t.ok || 0} ครั้ง ใช้ระบบสำรอง ${t.back || 0} ครั้ง ถามทิศ ${t.direction || 0} ถามตำแหน่ง ${t.position || 0} คิดทางใหม่ ${t.reroute || 0}`, `Walk log: ${t.ok || 0} updates, ${t.back || 0} fallbacks, asked direction ${t.direction || 0}, position ${t.position || 0}, rerouted ${t.reroute || 0}`); }
// เปิดดูในโหมดเจ้าหน้าที่แล้วลองเรียกตัวกรองหนึ่งครั้ง จะได้รู้ก่อนไปเดินว่าเครื่องนี้ใช้ได้
$('homeTools').addEventListener('toggle', () => { if (!$('homeTools').open || !usePF()) return; const e = $('pfReady'), say = v => { e.hidden = false; e.textContent = v ? L('ตัวช่วยไม่ให้ออกนอกทาง: พร้อมใช้', 'Path keeper: ready') : L('ตัวช่วยไม่ให้ออกนอกทาง: เครื่องนี้ใช้ไม่ได้ จะใช้ระบบเดิม', 'Path keeper: not available here'); }; let w; const t = setTimeout(() => { say(false); w?.terminate(); }, 6000), end = v => { clearTimeout(t); say(v); w?.terminate(); };
  Promise.resolve().then(() => fetch('walk.geojson')).then(r => r.ok ? r.json() : Promise.reject()).then(() => { w = new Worker('js/locate.worker.js'); w.onmessage = () => end(true); w.onerror = () => end(false); w.postMessage({ type: 'ping', id: 0 }); }).catch(() => end(false)); });
function fallbackLeg(s,unapplied) {
  if (onWalk()!==s || S.wheel || document.hidden || $('dCal').open) return;
  failedLeg=s; tally('back');
  leg.track=Sense.progress(s.dist,pace(),leg.pg);
  if (soft(leg.low)) confidence('');
  if (!unapplied) return;
  leg.clean=false;
  const result=leg.track.forward(unapplied);
  if (result.uncertain) confidence('position');
  else moveTo(result.position);
}
function checkDeparture(s,q) {
  const blocked=closed();
  for (const p of spans(s)) {
    const x=g.adj[p.to].find(v=>v.e.id===q.edge);
    if (!x || blocked.has(x.e.id)) continue;
    const a=node(p.to), b=node(x.to), length=Math.hypot(a.x-b.x,a.y-b.y);
    const walked=(x.e.from===p.to ? q.along : length-q.along)*x.e.distance_m/length;
    if (Math.abs(Route.diff(rawYaw()+off,x.h))<=24 &&
        divert(s,p.start+p.e.distance_m,x.h,walked)) return true;
  }
  return false;
}
function estimateStep(s,q,count) {
  if (onWalk()!==s || document.hidden || S.wheel || $('dCal').open || !raw) return;
  if (q.conf<.55 && !soft(q.reason)) {
    pf.cancel();
    if (q.reason==='direction') { confidence('direction'); return askTilt(); }
    if (q.reason==='offRoute' && checkDeparture(s,q)) return;
    confidence('position');
    return confirmPosition();
  }
  const nx=S.steps[S.idx+1], here=instructionDistance(s,q);
  const next=nx?.kind==='walk' ? instructionDistance(nx,q) : null;
  if (here===null && (next===null || next<.75 || q.conf<.55 ||
      node(nx.from).floor!==node(s.from).floor || Math.abs(Route.diff(rawYaw()+q.off,nx.h))>35)) {
    confidence('weak');
    return;
  }
  leg.n+=count; tally('ok');
  if (q.conf>=.55) { off=q.off; orientNow(); }
  if (here===null) {
    passingTurn=true;
    try { reached(true); } finally { passingTurn=false; }
    if (onWalk()!==nx) return;
    leg.clean=false;
    moveTo(next);
  } else {
    confidence(q.conf<.55 ? q.reason : '');
    moveTo(here);
  }
}

function resetLeg(s, start = 0) {
  if (passingTurn) pf.transfer(s); else pf.cancel();
  if (failedLeg!==s) failedLeg=null;
  const generation=leg.generation=(leg.generation||0)+1;
  queueMicrotask(()=>{ if (leg.generation===generation && !pf.active) syncPF(); });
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
  leg.low = reason; if (S.real && ['direction', 'position', 'reroute'].includes(reason)) tally(reason);
  const message = soft(reason) ? L('ดูจุดสังเกตถัดไปตามลูกศร', 'Follow the arrow to the next landmark.') :
    reason === 'overrun' ? L('อาจเลยจุดเลี้ยว กรุณาตรวจทาง', 'You may have missed a turn. Check your route.') :
    reason === 'reroute' ? L('อาจเดินผิดทาง คิดทางใหม่แล้ว', 'Possible wrong turn. Route updated.') :
    reason === 'direction' ? L('ทิศยังไม่แน่ชัด กรุณาตั้งทิศใหม่', 'Direction unclear. Please re-align.') :
    L('ตำแหน่งไม่แน่ชัด กรุณายืนยันจุด', 'Location unclear. Confirm your position.');
  const low = !!reason;
  if (low && !soft(reason)) pf.cancel();
  Scene.showDetail(!low);
  $('uncertain').hidden = !low;
  $('uncertain').textContent = low ? message : '';
  $('next').textContent = reason === 'reroute' ? L('ตรวจทางใหม่', 'Check new route') : low && !soft(reason) ? L('ยืนยันจุดที่อยู่', 'Confirm position') : L('ถึงจุดนี้แล้ว ไปต่อ', "I'm here, next");
  $('say').textContent = low ? L('มองหา', 'Look for ') + sh(node(s.to)) : s.title;
  const warning = s.title.match(/ มีบันได.*| (?:ขึ้น|ลง)ทางลาด.*|, (?:[0-9]+ steps|up the ramp|down the ramp).*/);
  $('sub').textContent = low ? (s.custom || s.sub.replace(/ตามเส้น[^ ]*บนจอ |Follow the .*?line on screen */,'').trim()) + (warning?.[0] || '') : s.sub;
  if (low) {
    leg.clean = false;
    leg.track.interrupt();
    $('tip').hidden = $('wp').hidden = true;
    $('next').classList.remove('near');
    if (!soft(reason)) speak(message);
  }
  if (S.showMap) navMap();
  stage();
}
function confirmPosition() {
  const s = onWalk();
  if (!s || !leg.low || soft(leg.low)) return advance();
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
  if (raw) calibrated=true;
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
  else if (!S.wheel && now - motionAt > 3000 && (!leg.low || soft(leg.low))) confidence('position');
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
  if (usePF()) pf.prepare();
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
  if (document.hidden && onWalk()) { pf.cancel(); confidence('direction'); }
  else if (!document.hidden && onWalk() && leg.low==='direction' && !$('dCal').open) confirmPosition();
});
let sensorTimer;
function stopCam() { pf.close(); failedLeg=null; calibrated=false; floorExit=false; clearInterval(sensorTimer); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; watching++; if ($('dCal').open) $('dCal').close(); removeEventListener('deviceorientation', onTilt); removeEventListener('devicemotion', onMotion); gotTilt = false; raw = null; $('cam').hidden = $('photo').hidden = true; S.photo = false; if (S.real) { S.real = false; if (Scene.ok) { Scene.real(false); const s = S.steps[S.idx]; if (s?.kind === 'walk') Scene.stand(node(s.from), s.h); } } }
// ถามทิศจากของที่เห็นตรงหน้า ไม่ถามว่า "หันไปทางที่จะเดิน" เพราะคนหลงทางตอบไม่ได้ และตอบผิดแล้วลูกศรผิดทั้งเส้นทาง
function askTilt() {
  pf.cancel();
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
  if (raw && performance.now() - tiltAt < 3000) { calibrate(h); calibrated=true; orientNow(true); leg.yaws = []; leg.rejected = []; if (leg.low === 'direction') confidence(usePF() && failedLeg!==onWalk() ? '' : 'position'); syncPF(); tip(L('ถ้าลูกศรยังไม่ตรงทาง ลากบนจอเพื่อหมุนได้', 'If the arrow is still off, drag on the screen to turn it.'), 5000); }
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
      syncPF();
      const warning = s.title.match(/ มีบันได.*| (?:ขึ้น|ลง)ทางลาด.*|, (?:[0-9]+ steps|up the ramp|down the ramp).*/);
      const text = L('ตามลูกศรไปทาง', 'Follow the arrow toward ') + sh(node(s.to)) + (warning?.[0] || '');
      $('say').textContent = text;
      speak(text + ' ' + s.sub);
    });
}
function walked(k) {
  const s = onWalk(), nx = S.steps[S.idx + 1];
  if (!s || !raw || S.wheel || $('dCal').open || (leg.low && !soft(leg.low) && leg.low !== 'overrun') || document.hidden) return;
  if (performance.now() - tiltAt > 3000) return confidence('direction');
  if (usePF() && failedLeg!==s && calibrated) {
    if (!pf.active) syncPF();
    if (pf.step(s,k,rawYaw())) return;
    fallbackLeg(s,0);
  }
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
  if (pf.active || trust || !raw || leg.low || s.kind !== 'walk') return;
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
  const uncertain = S.view==='nav' && S.real && leg.low;
  if (uncertain) $('stSteps').hidden=true;
  $('stTitle').textContent = !going ? L('เลือกปลายทางบนมือถือด้านซ้าย', 'Choose a room on the phone at left') : S.view === 'done' ? L(`ถึง${node(S.dest).name_th}แล้ว`, `Arrived at ${nm(node(S.dest))}`) : L(`${node(at).name_th} ไป${node(S.dest).name_th}`, `${nm(node(at))} to ${nm(node(S.dest))}`);
  $('stSub').textContent = !going ? L(`${map.draft ? 'ฉบับร่าง' : 'ผังสมมติ'} ${map.nodes.filter(n => n.qr).length} ป้าย เส้นทางคำนวณในเครื่องผู้ใช้`, `Sample map with ${map.nodes.filter(n => n.qr).length} signs. Routes are worked out on the phone.`) : S.view === 'done' ? L(map.draft ? 'ฉบับร่าง' : 'ผังสมมติ', map.draft ? 'Draft map' : 'Sample map') : L(`เหลือ ${Route.total(S.steps.slice(S.view === 'nav' ? S.idx : 0))} เมตร ${S.wheel ? 'โหมดรถเข็น' : 'เดินปกติ'} ${map.draft ? 'ฉบับร่าง' : 'ผังสมมติ'}`, `${Route.total(S.steps.slice(S.view === 'nav' ? S.idx : 0))} m left, ${S.wheel ? 'wheelchair route' : 'on foot'}. Sample map.`);
  if (uncertain) $('stSub').textContent=$('say').textContent;
  document.querySelectorAll('[data-close]').forEach(b => b.setAttribute('aria-checked', S.off.has(b.dataset.close)));
}
function toggleClose(k) {
  pf.cancel();
  S.off.has(k) ? S.off.delete(k) : S.off.add(k);
  if (S.view === 'campus') Campus.back(); else if (S.view === 'plan') plan(S.dest);
  else if (S.view === 'nav' && !Scene.busy) { const at = S.steps[S.idx].from, st = route(at, S.dest); S.start = at; if (!st) return plan(S.dest); if (st.map(s => s.title).slice(1).join() !== S.steps.slice(S.idx + 1).map(s => s.title).join() || st.length !== S.steps.length - S.idx) { S.steps = st; S.idx = 0; step(); tip(L('ทางเดิมปิด เปลี่ยนเส้นทางให้แล้ว', 'That way is closed. Route updated.')); } }
  syncPF('init');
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
{ let p = null; const c = $('gl'); c.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!p || Scene.busy) return; if (gotTilt) { pf.cancel(); off += (p[0] - e.clientX) * .25; p = [e.clientX, e.clientY]; return; } Scene.look((p[0] - e.clientX) * .28, (e.clientY - p[1]) * .18); p = [e.clientX, e.clientY]; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { if (p && !pf.active) syncPF(); p = null; }); }

/* ---------- เริ่มทำงาน ---------- */
const signs = () => { $('signs').innerHTML = map.nodes.filter(n => n.qr).map(n => `<button data-sign="${n.id}">${esc(nm(n))}<small>${esc(full(n))}</small></button>`).join(''); };
async function boot() {
  const raw = await (await fetch('map.json')).json(); map = Moves.apply(raw, Moves.today(), false); g = Route.index(map);
  try { await Promise.race([Promise.all(['700 20px "Plex Thai"', '600 20px "Plex Thai"'].map(f => document.fonts.load(f, 'กA'))), new Promise(r => setTimeout(r, 2500))]); } catch {}
  try { Scene.init($('gl'), map, g); Scene.ok = true; Scene.onWay = onWay; } catch { Scene.ok = false; S.showMap = true; }
  const q = new URLSearchParams(location.search), [tag, tagTo, tagWheel] = decodeURIComponent(location.hash.slice(1)).split('/'), id = q.get('start') || tag; /* #จุดเริ่ม/ปลายทาง/w ส่วนหลัง # ไม่ถูกส่งไปเซิร์ฟเวอร์ */ const bk = store.get('back'), back = bk && Date.now() - bk.at < 90000 ? bk : null; store.set('back', null);
  S.start = node(id) ? id : map.default_start; S.known = !!node(id); $('homeTools').hidden = !map.demo; walkLog(); if (gameOk()) { $('call').setAttribute('role', 'button'); $('call').setAttribute('aria-label', 'แป้นเข้าเกม และเบอร์โทรจริง'); $('call').dataset.enLabel = 'Game keypad and phone numbers'; } $('lab').hidden = !!window.claude;
  document.body.classList.toggle('realmap', !!map.draft); Moves.start(raw, () => { window.Tour?.close(); map = Moves.view(); g = Route.index(map); keep(); if (Scene.ok) Scene.swap(map, g); if (!node(S.start)) S.start = map.default_start; signs(); if (S.view === 'game') return; /^(desk|pass)$/.test(S.view) ? Desk.open() : home(); });
  signs(); if (tag === 'game' && gameOk()) return home(), playGame(); if (tag === 'staff') return home(), Moves.open(); if (tag === 'desk' || !location.hash && !location.search && Desk.on) return home(), Desk.open(); // เครื่องที่เปิดโหมดเจ้าหน้าที่ค้างไว้ เปิดใหม่ก็ยังอยู่โหมดเดิม
  if (tagWheel === 'w') S.wheel = true; home(true); const to = map.resolve(q.get('dest') || tagTo); if (tag === 'tour') tourLink(tagTo); else if (back && node(back.start) && node(back.dest)) { S.start = back.start; S.known = true; S.wheel = back.wheel; S.off = new Set(back.off); unpack(back.way); plan(back.dest); begin(); startCam(true); } else if (node(to) && to !== (S.known && S.start)) go(to);
  addEventListener('hashchange', () => { const [h, dst] = decodeURIComponent(location.hash.slice(1)).split('/'), to = map.resolve(dst); if (h === 'game') return playGame(); if (h === 'tour') return tourLink(dst); if (h === 'staff') return Moves.open(); if (h === 'desk') return Desk.open(); if (!h && node(to)) return go(to); if (node(h)) { S.start = h; S.known = true; S.manual = false; home(true); if (node(to) && to !== h) go(to); } });
}
if (window.claude?.use) claude.use('permissions').then(async p => { perm = p; try { if (await p?.state?.('camera') === 'unavailable') noCam = true; } catch {} }).catch(() => {});
// ปุ่มโทรบนหน้าแรกเปิดแป้นเข้าเกม แผนที่ที่เล่นเกมไม่ได้ ปุ่มนี้ยังโทรออกจริงตามเดิม
{ const CODE = '1669'; let num = ''; const box = $('dDial'), draw = (err = '') => { $('dNum').textContent = num; $('dErr').textContent = err; };
  const put = k => { num = k === 'del' ? num.slice(0, -1) : num.length < 10 ? num + k : num; draw(); }, dial = () => { if (num === CODE) { num = ''; draw(); return playGame(); } draw(num ? L('รหัสไม่ถูก ถ้าจะโทรจริง ใช้ปุ่มด้านบน', 'Wrong code. For a real call, use the buttons above.') : L('ใส่รหัสก่อน', 'Enter the code first.')); box.classList.remove('no'); void box.offsetWidth; box.classList.add('no'); num = ''; $('dNum').textContent = ''; };
  $('dKeys').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'del'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}"${k === 'del' ? ' aria-label="ลบ" data-en-label="Delete"' : ''}>${k === 'del' ? '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11v12H9l-5.500-6zM12.500 10l4 4M16.500 10l-4 4"/></svg>' : k}</button>`).join('');
  $('dKeys').onclick = e => { const b = e.target.closest('button'); if (b) put(b.dataset.k); }; $('dGo').onclick = dial;
  box.onkeydown = e => { if (/^\d$/.test(e.key)) put(e.key); else if (e.key === 'Backspace') put('del'); else if (e.key === 'Enter' && !e.target.closest('a,button')) { e.preventDefault(); dial(); } };
  $('call').addEventListener('click', e => { if (!map || !gameOk()) return; e.preventDefault(); num = ''; draw(); box.classList.remove('no'); box.showModal(); }); }
window.app = { tour, recent, visit, reach(id) { S.dest = id; S.steps = []; S.known = true; arrive(); }, forget() { store.set('recent', null); }, launch, notes, tie, rough, climb, shutNow, speedOf, pl, floorsOf, mapSvg, maps, routeZones, S, node, go, ic, nm, sh, fl, full, bld, show, route, ways, can, keep, speed, tone, ftone, zoneName, tip, scanSign, found, get map() { return map; }, speak, plan, begin, advance, home, toggleClose, Scene, Route };
boot().catch(() => { document.body.dataset.ready = 1; $('xMsg').insertAdjacentHTML('afterbegin', `<p class="glass" id="bootErr">${L('โหลดแผนที่ไม่สำเร็จ กรุณาลองใหม่ หรือโทรสอบถาม 054-719000', 'The map did not load. Try again, or call 054-719000.')}</p>`); });
if ('serviceWorker' in navigator && !window.claude) {
  const had = navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {}); // เช็กรุ่นใหม่ทุกครั้งที่เปิด ไม่รอเบราว์เซอร์
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && Campus.idle) location.reload(); }); // มีรุ่นใหม่ โหลดให้เองเมื่ออยู่หน้าแรก
}
}
