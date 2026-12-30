// ส่วนควบคุมหน้าจอ: อ่านป้ายเริ่มต้น เลือกปลายทาง เดินทีละช่วง ข้ามชั้น ถึงที่หมาย
{
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const I = {
  baht: '<circle cx="12" cy="12" r="9"/><path d="M10 7.5v9M10 7.5h3a2.1 2.1 0 0 1 0 4.3h-3M10 11.8h3.6a2.3 2.3 0 0 1 0 4.7H10M12 6v1.5M12 16.5V18"/>',
  pill: '<path d="M4 9h16v11H4zM8 9V5h8v4M12 11.5v6M9 14.5h6"/>', wc: '<circle cx="7" cy="5" r="2.200"/><path d="M7 9.500v11M3.800 10h6.400M12 3v18"/><circle cx="17" cy="5" r="2.200"/><path d="M17 9.500l-3.500 7h7zM17 16.500v4"/>',
  tube: '<path d="M8 3h8M9.5 3v14.5a2.5 2.5 0 0 0 5 0V3M9.5 11h5"/>', xray: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 6v12M8 8.5c1.3 1 2.6 1 4 1s2.700 0 4-1M7.500 12c1.500 1 3 1 4.500 1s3 0 4.500-1M8.500 16c1 .7 2.300.7 3.500.7s2.500 0 3.500-.7"/>',
  drop: '<path d="M12 3.500c3.300 4.200 6 7.300 6 10.700a6 6 0 0 1-12 0c0-3.400 2.700-6.500 6-10.700zM9.500 14.500a2.600 2.600 0 0 0 2.500 2.500"/>', door: '<path d="M6 21V3h12v18M3 21h18M14.500 12v.5"/>', desk: '<path d="M3 13h18M5 13v7M19 13v7"/><circle cx="12" cy="6" r="2.500"/><path d="M8 13c0-2.500 1.600-4 4-4s4 1.500 4 4"/>',
  lift: '<rect x="4" y="3" width="16" height="18" rx="1.500"/><path d="M12 3v18M7 10l1.500-2L10 10M14 14l1.500 2 1.500-2"/>', stairs: '<path d="M3 20h5v-4h4v-4h4V8h5"/>', walk: '<circle cx="13" cy="4.200" r="1.900"/><path d="M10 21l2-6-2.500-2.500L11 8l3 2.500 3 .8M14 21l-1.500-5M11 8l-3 1.500L7 13"/>',
  wheel: '<circle cx="9" cy="4" r="1.800"/><path d="M9 7.500V14h6l3 6M9 10h5"/><path d="M6.500 11a5.200 5.200 0 1 0 7.300 6.500"/>',
  straight: '<path d="M12 21V4M5.500 10.500L12 4l6.500 6.500"/>', right: '<path d="M6 21v-8a3 3 0 0 1 3-3h11M14 4l6 6-6 6"/>', left: '<path d="M18 21v-8a3 3 0 0 0-3-3H4M10 4l-6 6 6 6"/>', back: '<path d="M18 21V9a5 5 0 0 0-10 0v9M3.500 13.500L8 18l4.500-4.500"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', cube: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>', voice: '<path d="M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4.200 4.200 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h4l5 4v-13l-5 4zM17 9.500l5 5M22 9.500l-5 5"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.500" r="3.700"/>', prev: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
};
I.start = I.up = I.straight; I.down = '<path d="M12 3v17M5.500 13.500L12 20l6.500-6.500"/>'; I.poi = I.desk;
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n] || I.door}</svg>`;
const CLOSE = { lift: ['F1-LIFT-A__F2-LIFT-A'], hall: ['F1-J1__F1-FIN'] };
const HOLD = 3 * 60 * 60 * 1000; // จำปลายทางไว้ในเครื่องไม่เกิน 3 ชั่วโมง แล้วลบ
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

let map, g, S = { start: null, dest: null, wheel: false, steps: [], idx: 0, view: 'home', off: new Set(), voice: true, showMap: false, auto: false, real: false }, perm = null, autoT = 0;
const node = id => g.nodes[id], full = n => `อาคาร ${n.building} ชั้น ${n.floor}`;
const closed = () => new Set([...S.off].flatMap(k => CLOSE[k])), speed = () => S.wheel ? map.wheel_mps : map.walk_mps;
const route = (a, b) => { const p = Route.find(g, a, b, { wheel: S.wheel, closed: closed() }); return p && Route.steps(g, p); };

const tone = s => g.lines[s.line]?.color || '#7d3f9f';

/* ---------- แผนที่ 2 มิติ ---------- */
function mapSvg(floor, { steps = [], at = null, head = null, dest = null, same = false, pos = null } = {}) {
  const ns = map.nodes.filter(n => n.floor === floor), ys = ns.map(n => n.y), xs = ns.map(n => n.x), x0 = Math.min(...xs) - 11, x1 = Math.max(...xs) + 11, y0 = Math.min(...ys) - 9.5, y1 = same ? 44 : Math.max(...ys) + (floor === 1 ? 4 : 10);
  const shut = closed(), here = map.edges.filter(e => e.kind === 'walk' && node(e.from).floor === floor);
  const seg = e => `M${node(e.from).x} ${node(e.from).y}L${node(e.to).x} ${node(e.to).y}`;
  let o = `<rect x="${x0 + 2}" y="${y0 + .6}" width="${x1 - x0 - 4}" height="30.500" rx="2.400" fill="light-dark(#d3b7dc,#51305f)"/>${floor === 1 ? '<rect x="24" y="26" width="24" height="18" rx="2.400" fill="light-dark(#d3b7dc,#51305f)"/>' : ''}`;
  o += `<path d="${here.map(seg).join('')}" stroke="light-dark(#fff,#1c1022)" stroke-width="3" stroke-linecap="square" fill="none"/>`;
  const line = steps.filter(s => s.kind === 'walk' && node(s.from).floor === floor).map(s => `M${node(s.from).x} ${node(s.from).y}L${node(s.to).x} ${node(s.to).y}`).join('');
  if (line) o += steps.filter(s => s.kind === 'walk' && node(s.from).floor === floor).map(s => `<path d="M${node(s.from).x} ${node(s.from).y}L${node(s.to).x} ${node(s.to).y}" stroke="${tone(s)}" stroke-width="1.700" stroke-linecap="round" fill="none"/>`).join('') + `<path class="flow" d="${line}" stroke="#fff" stroke-width=".6" stroke-linecap="round" stroke-dasharray=".01 2" fill="none"/>`;
  for (const e of map.edges.filter(e => (e.closed || shut.has(e.id)))) {
    const a = node(e.from), b = node(e.to); if (a.floor !== floor && b.floor !== floor) continue;
    const p = e.kind === 'walk' ? [(a.x + b.x) / 2, a.y] : a.floor === floor ? [a.x, a.y] : [b.x, b.y];
    o += `<g data-shut><circle cx="${p[0]}" cy="${p[1]}" r="2.300" fill="#2d1736"/><path d="M${p[0] - 1} ${p[1] - 1}l2 2m0-2l-2 2" stroke="#fff" stroke-width=".7" stroke-linecap="round"/></g>`;
  }
  for (const n of ns) {
    if (n.type === 'junction') { const s = n.mark && n.id !== at && steps.find(s => s.to === n.id); if (s) o += `<circle cx="${n.x}" cy="${n.y}" r="1.900" fill="#fff" stroke="${tone(s)}" stroke-width=".7"/><text x="${n.x}" y="${n.y + .85}" text-anchor="middle" font-size="2.300" font-weight="700" fill="#2d1736">${n.mark}</text>`; continue; }
    const d = n.door_heading, inn = n.type !== 'poi' || n.id === at, [ox, oy] = inn ? [0, 0] : [Math.sin(d * Math.PI / 180) * 3.7, -Math.cos(d * Math.PI / 180) * 3.7];
    const cx = n.x + ox, cy = n.y + oy, isShut = o.includes(`cx="${n.x}" cy="${n.y}" r="2.300"`), on = n.id === dest;
    let tx = cx, ty = cy + 5, an = 'middle';
    if (d === 0) ty = cy - 3; if (n.type === 'stairs') { tx = cx + 2.700; ty = cy + .9; an = 'start'; } if (n.type === 'entry') { tx = cx + 3; ty = cy + .9; an = 'start'; } if (n.type === 'poi' && d === 90) { tx = n.x + 6.500; ty = cy + .9; an = 'start'; }
    if (n.type === 'lift' && d === 270) ty = cy - 3.200;
    if (!isShut && n.id !== at) o += `<circle cx="${cx}" cy="${cy}" r="${on ? 2.700 : 2}" fill="${on ? '#7d3f9f' : 'light-dark(#4a2852,#9564a8)'}"/><svg x="${cx - 1.350}" y="${cy - 1.350}" width="2.700" height="2.700" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${I[n.icon || n.type]}</svg>`;
    o += `<text x="${tx}" y="${ty}" text-anchor="${an}" font-size="2.600" font-weight="${on ? 700 : 600}" fill="light-dark(#2d1736,#f7eff9)">${esc(n.short_th)}</text>`;
  }
  if (at && node(at).floor === floor) { const n = pos || node(at); o += `<g transform="translate(${n.x} ${n.y})">${head == null ? '' : `<path d="M0 0L-3.200-6A6.800 6.800 0 0 1 3.200-6Z" transform="rotate(${head})" fill="#4a2852" opacity=".3"/>`}<circle r="2.200" fill="#fff"/><circle r="1.500" fill="#1f7fd6"/></g>`; }
  return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" role="img" aria-label="แผนที่ชั้น ${floor}" style="font-family:'Plex Thai',sans-serif">${o}</svg>`;
}
function maps(el, floors, opt) { el.innerHTML = `<div class="fl" style="--n:${floors.length}">${floors.map(f => `<div><b>ชั้น ${f}</b>${mapSvg(f, opt)}</div>`).join('')}</div>`; }

/* ---------- หน้าจอ ---------- */
function show(v) { S.view = v; for (const k of ['home', 'plan', 'nav', 'lift', 'done']) $(k).hidden = k !== v; if (v !== 'nav') { clearTimeout(autoT); stopCam(); } stage(); }
function bg(id, n, h, back) { const src = n.checkpoint_img || (map.demo && Scene.ok ? Scene.snap(n, h, back, 640, 420) : ''); $(id).style.backgroundImage = src ? `url("${src}")` : ''; }
const viewOf = n => n.type === 'junction' ? [90, 0] : [n.door_heading, n.id === 'F1-ENTRY' ? 0 : 1.1];

function home() {
  const n = node(S.start); S.dest = null; S.steps = []; S.idx = 0;
  $('here').textContent = n.name_th; $('where').textContent = full(n) + (map.demo ? ' (ผังและภาพสมมติ)' : ''); bg('hero', n, n.id === 'F1-ENTRY' ? 0 : viewOf(n)[0], n.id === 'F1-ENTRY' ? 0 : 1.1);
  $('mWalk').innerHTML = ic('walk') + 'เดินปกติ'; $('mWheel').innerHTML = ic('wheel') + 'รถเข็น ไม่ขึ้นบันได';
  $('mWalk').setAttribute('aria-pressed', !S.wheel); $('mWheel').setAttribute('aria-pressed', S.wheel);
  $('dest').innerHTML = map.hot.filter(id => id !== S.start).map(id => { const st = route(S.start, id), d = node(id); return `<button data-go="${id}">${ic(d.icon)}<b>${esc(d.name_th)}</b><small>${st ? `ชั้น\u00a0${d.floor} ราว\u00a0${Route.minutes(st, speed())}\u00a0นาที` : 'ยังไปไม่ได้ ทางปิด'}</small></button>`; }).join('');
  const t = store.get('trip'), ok = t && t.exp > Date.now() && t.dest !== S.start && node(t.dest);
  $('resume').hidden = !ok; if (ok) $('resumeText').textContent = `กำลังไป${node(t.dest).name_th} ต่อจากป้ายนี้ได้เลย`; else if (t) store.set('trip', null);
  show('home'); $('home').scrollTop = 0;
}
function plan(id) {
  S.dest = id; S.steps = route(S.start, id) || []; S.idx = 0;
  const d = node(id), ok = S.steps.length; $('planTo').textContent = `ไป${d.name_th}`; $('start').hidden = $('startAr').hidden = !ok; $('startAr').innerHTML = ic('camera') + 'เปิดกล้อง AR'; $('start').innerHTML = ic('cube') + 'ลองในทางเดินจำลอง'; $('start').hidden ||= !map.demo;
  if (ok) {
    $('sum').innerHTML = `<b>${Route.minutes(S.steps, speed())} นาที</b><span>${Route.total(S.steps)} เมตร ${S.wheel ? 'ไม่ผ่านบันได' : 'เดินปกติ'}</span>`;
    $('list').innerHTML = S.steps.map(s => `<li>${ic(s.turn)}<span>${esc(s.title)}</span></li>`).join('');
    const free = Route.find(g, S.start, id, { wheel: S.wheel }), used = S.steps.map(s => s.from + s.to).join(), was = Route.steps(g, free).map(s => s.from + s.to).join();
    $('note').hidden = used === was; $('note').textContent = 'มีทางบางช่วงปิดอยู่ ระบบเลือกทางอ้อมให้แล้ว';
  } else { $('sum').innerHTML = '<b>ยังไม่มีทางไป</b>'; $('list').innerHTML = ''; $('note').hidden = false; $('note').textContent = 'ทางที่ใช้ได้ปิดอยู่ทั้งหมด กรุณาสอบถามเจ้าหน้าที่ใกล้ตัว'; }
  const fl = [...new Set([node(S.start).floor, d.floor])]; maps($('planMap'), fl, { steps: S.steps, at: S.start, dest: id }); show('plan');
}

/* ---------- เสียงภาษาไทย ---------- */
let thai = null; const synth = window.speechSynthesis;
const pickVoice = () => { thai = synth?.getVoices().find(v => /^th/i.test(v.lang)) || null; }; if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }
function speak(t) { if (!synth || !S.voice) return; synth.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/\u2060/g, '')); u.lang = 'th-TH'; if (thai) u.voice = thai; u.rate = .95; synth.speak(u); }
let tipT = 0; function tip(t, ms = 5200) { $('tip').textContent = t; $('tip').hidden = false; clearTimeout(tipT); tipT = setTimeout(() => { $('tip').hidden = true; }, ms); }

/* ---------- เดินทีละช่วง ---------- */
// มือถือ: เลือกห้องแล้วเปิดกล้อง AR ทันที (จอกว้าง หรือคนที่เลือกทางเดินจำลองไว้ จะเห็นหน้าดูเส้นทางก่อน)
function go(id) {
  plan(id); if (!S.steps.length || S.sim || !phone()) return;
  begin(); if (S.view === 'nav') startCam(); else S.ar = 'cam';
}
function begin(face) {
  const n = node(S.start), first = S.steps[0]; store.set('trip', { dest: S.dest, wheel: S.wheel, exp: Date.now() + HOLD });
  show('nav'); if (Scene.ok) Scene.stand(n, face ?? (first.kind === 'walk' ? first.h : n.door_heading)); step();
}
function step() {
  const s = S.steps[S.idx]; Object.assign(leg, { pg: 0, n: 0, clean: true, turned: 0 }); $('next').classList.remove('near'); if (!s) return arrive(); if (s.kind !== 'walk') return handover(s);
  const to = node(s.to), lastWalk = !S.steps.slice(S.idx + 1).length;
  $('turn').innerHTML = ic(s.turn); $('turn').style.background = tone(s); $('wp').style.setProperty('--c', tone(s)); const onLine = tone(s) === '#e6c71e' ? '#2d1736' : '#fff'; $('wp').style.setProperty('--ct', onLine); $('turn').style.color = onLine; $('wpNo').textContent = to.mark || ''; $('wpName').textContent = to.short_th; $('wp').classList.toggle('goal', lastWalk); $('say').textContent = s.title; $('sub').textContent = s.sub;
  $('prog').innerHTML = S.steps.map((_, i) => `<i class="${i <= S.idx ? 'on' : ''}"></i>`).join('');
  $('next').textContent = S.real || !map.demo ? 'ถึงจุดนี้แล้ว ไปต่อ' : 'เดินไปจุดถัดไป';
  const door = to.door_heading != null, src = to.checkpoint_img || (map.demo && Scene.ok ? door ? Scene.snap(to, to.door_heading, 1.15) : Scene.snap(to, s.h, 4) : '');
  $('shot').hidden = !src; if (src) $('shotImg').src = src; $('shotImg').alt = `จุดสังเกต ${to.name_th}`; $('shotCap').textContent = Route.tie(`มองหา${to.mark ? `จุด\u00a0${to.mark} ` : ''}${to.type === 'junction' ? to.short_th : to.name_th}`);
  if (Scene.ok) { if (S.real && !S.photo) Scene.put(node(s.from).x, node(s.from).y, node(s.from).floor); const list = []; for (const w of S.steps.slice(S.idx)) { if (w.kind !== 'walk') break; list.push({ a: node(w.from), b: node(w.to), h: w.h, line: w.line, color: tone(w) }); } Scene.path(list); Scene.mark(to, tone(s)); Scene.aim(s.h, to, s.dist, lastWalk); }
  navMap(); speak(`${s.title} ${s.sub}`); stage();
  if (S.auto && !S.real) { clearTimeout(autoT); autoT = setTimeout(advance, 1900); }
}
function advance() {
  clearTimeout(autoT); const s = S.steps[S.idx]; if (!s || S.view !== 'nav' || Scene.busy) return;
  if (S.real || !Scene.ok) { learn(s); S.idx++; if (Scene.ok && !gotTilt) Scene.stand(node(s.to), s.h); return step(); }
  $('next').disabled = true; Scene.walk(node(s.to), s.h, () => {
    $('next').disabled = false; S.idx++;
    const to = node(s.to), nx = S.steps[S.idx]; if ((!nx || nx.kind !== 'walk') && to.door_heading != null) { Scene.aim(to.door_heading, null, 0); Scene.turn(to.door_heading, () => setTimeout(step, 450)); } else step();
  }, 1);
}
function handover(s) {
  const a = node(s.from), b = node(s.to); S.start = b.id; S.idx++; S.ar = S.photo ? 'photo' : S.real ? 'cam' : null; // ข้ามชั้นแล้วกลับเข้าโหมดเดิม
  $('liftTitle').textContent = s.title; $('liftSub').textContent = s.sub; $('signName').textContent = b.name_th; $('signQr').innerHTML = qr(b.id);
  $('liftGo').textContent = map.demo ? `จำลองสแกนป้ายชั้น ${b.floor}` : 'เปิดกล้องสแกนป้าย'; $('liftGo').hidden = !map.demo; bg('liftPic', a, a.door_heading, 1.1);
  speak(`${s.title} ${s.sub}`); show('lift'); if (S.auto) autoT = setTimeout(onFloor, 3200);
}
function onFloor() { clearTimeout(autoT); const n = node(S.start); S.steps = route(S.start, S.dest) || []; S.idx = 0; if (!S.steps.length) return S.start === S.dest ? arrive() : plan(S.dest); begin(Route.mod(n.door_heading + 180)); if (S.view === 'nav' && S.ar === 'cam') startCam(); else if (S.view === 'nav' && S.ar === 'photo') $('file').click(); S.ar = null; }
function arrive() {
  const d = node(S.dest); store.set('trip', null); S.start = d.id; bg('donePic', d, d.door_heading, 1.15); $('donePic').setAttribute('aria-label', `ภาพหน้า${d.name_th}`);
  $('doneTitle').textContent = `ถึง${d.name_th}แล้ว`; $('doneSub').textContent = d.next ? 'ไปจุดบริการถัดไปได้เลย' : full(d);
  $('nextStops').innerHTML = (d.next || []).map(id => `<button data-go="${id}">${ic(node(id).icon)}<span>ไป${esc(node(id).name_th)}</span></button>`).join('');
  speak(`ถึง${d.name_th}แล้ว`); show('done');
}
function navMap() {
  const s = S.steps[S.idx], f = node(s.from).floor; $('navMap').hidden = !S.showMap; $('shot').style.visibility = S.showMap ? 'hidden' : ''; if (S.showMap) maps($('navMap'), [f], { steps: S.steps.slice(S.idx), at: s.from, head: s.h, dest: S.dest, pos: S.real ? spotOf(s) : null });
  $('bMap').innerHTML = ic(S.showMap ? 'cube' : 'map') + (S.showMap ? 'ลูกศร' : 'แผนที่'); $('bVoice').innerHTML = ic(S.voice ? 'voice' : 'mute') + (S.voice ? 'เสียงเปิด' : 'เสียงปิด'); $('bCam').innerHTML = ic(S.real ? 'cube' : 'camera') + (S.real ? 'จำลอง' : 'กล้อง AR');
  $('bCam').hidden = !map.demo && S.real; $('auto').textContent = S.photo ? 'ถ่ายรูปใหม่' : S.real ? 'ตั้งทิศใหม่' : 'เดินอัตโนมัติ'; $('auto').setAttribute('aria-pressed', S.auto && !S.real);
}
function qr(id) {
  const base = map.qr_base ? map.qr_base.replace('{id}', id) : location.href.split(/[?#]/)[0] + `?openExternalBrowser=1#${id}`, q = qrcode(0, 'Q'); q.addData(base); q.make();
  const n = q.getModuleCount(); let d = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="QR ของป้าย" shape-rendering="crispEdges"><path d="${d}" fill="#2d1736"/></svg>`;
}

/* ---------- รู้ว่าเดินถึงไหน: นับก้าว + ป้ายเลขจุด + หันเลี้ยว ---------- */
const leg = { pg: 0, n: 0, clean: true, turned: 0 }, seen = { id: null, at: 0 }; // pg = เมตรที่เดินมาแล้วในช่วงนี้
let stepLen = 0; const pace = () => stepLen ||= store.get('stepLen') || map.step_m || .6;
const spotOf = s => { const a = node(s.from), b = node(s.to), k = s.dist ? leg.pg / s.dist : 0; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
const facing = (h, tol) => Math.abs(Route.diff(h, Scene.view.h)) < tol, onWalk = () => S.view === 'nav' && S.real && !S.photo && Scene.ok && S.steps[S.idx]?.kind === 'walk' ? S.steps[S.idx] : null;
function moveTo(m) { const s = onWalk(); if (!s) return; leg.pg = Math.max(0, Math.min(s.dist - .6, m)); const p = spotOf(s); Scene.put(p.x, p.y, node(s.from).floor); if (leg.pg > s.dist - 2) $('next').classList.add('near'); if (S.showMap) navMap(); }
const onStep = Sense.stepper(k => { const s = onWalk(); if (!s || S.wheel || $('dCal').open || !gotTilt || !facing(s.h, 60)) return; leg.n += k; moveTo(leg.pg + k * pace()); });
const onMotion = e => { const a = e.accelerationIncludingGravity; if (a?.x != null) onStep(a.x, a.y, a.z, e.timeStamp); };
// เดินจบช่วงแล้วรู้ระยะจริง จึงปรับความยาวก้าวให้ตรงกับคนนั้น
function learn(s) { if (S.real && leg.clean && leg.n >= 8 && s.kind === 'walk') { stepLen = Math.max(.35, Math.min(.85, (pace() + s.dist / leg.n) / 2)); store.set('stepLen', stepLen); } }
let ac = null; function chime() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); [660, 990].forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * .12; o.frequency.value = f; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.2, t + .02); v.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + .25); }); } catch {} navigator.vibrate?.(70); }
function reached(auto) { const s = onWalk(); if (!s) return; if (auto) leg.clean = false; const to = node(s.to); chime(); advance(); tip(`ถึงจุด ${to.mark || ''} ${to.short_th} แล้ว`, 2600); }
// กล้องเห็นป้ายจุดไหน ก็ย้ายตำแหน่งไปจุดนั้น
function onSign(text, at) {
  const id = [text.split('#')[1], (text.match(/[?&]start=([\w-]+)/) || [])[1]].find(k => k && node(k)), n = id && node(id); if (!n) return;
  if ($('dCal').open) { if (raw && n.id === S.steps[S.idx]?.from && n.sign_heading != null) { const h = Scene.view && Sense.wall(crop(at), Scene.view.fov, Scene.view.aspect, raw); if (h != null) { off = Route.diff(n.sign_heading, h); $('dCal').close(); chime(); tip('เห็นป้ายแล้ว ตั้งทิศให้เรียบร้อย', 3000); } } return; }
  const s = onWalk(), now = Date.now(); if (!s || seen.id === id && now - seen.at < 8000) { if (seen.id === id) seen.at = now; return; } seen.id = id; seen.at = now;
  if (id === s.to) return reached(); if (id === s.from) { leg.clean = false; return moveTo(0); }
  const a = node(s.from), b = node(s.to), on = n.floor === a.floor && Math.abs(Math.hypot(n.x - a.x, n.y - a.y) + Math.hypot(n.x - b.x, n.y - b.y) - s.dist) < .5;
  if (on) { leg.clean = false; moveTo(Math.hypot(n.x - a.x, n.y - a.y)); chime(); return tip(`ผ่านจุด ${n.mark || ''} ${n.short_th} มาถูกทางแล้ว`, 2600); }
  if (id === S.dest) { chime(); return arrive(); }
  const st = route(id, S.dest); if (!st) return; S.start = id; S.steps = st; S.idx = 0; chime(); step(); tip(`คุณอยู่ที่จุด ${n.mark || ''} ${n.short_th} เปลี่ยนเส้นทางให้แล้ว`, 5000);
}
// ภาพกล้องถูกครอปให้เต็มจอ แปลงพิกัดในวิดีโอเป็นพิกัดบนจอ
const view = () => { const v = $('cam'), W = v.clientWidth, H = v.clientHeight, k = Math.max(W / v.videoWidth, H / v.videoHeight); return { sw: W / k, sh: H / k, sx: (v.videoWidth - W / k) / 2, sy: (v.videoHeight - H / k) / 2, W, H }; };
const crop = at => { const v = $('cam'), c = view(); return at.map(([x, y]) => [(x * v.videoWidth - c.sx) / c.sw, (y * v.videoHeight - c.sy) / c.sh]); };
const cvQ = document.createElement('canvas'); let watching = 0;
async function watch() { // วนดูกล้องทุก 0.35 วินาที
  const me = ++watching; while (me === watching && stream) {
    try { const v = $('cam'); if (v.videoWidth && S.view === 'nav') { const r = await Sense.readQr(v, cvQ); if (me !== watching) return; if (r) onSign(r.text, r.at); turnCheck(); } } catch {}
    await new Promise(r => setTimeout(r, 350));
  }
}
// เดินใกล้ถึงทางเลี้ยวแล้วหันไปทางช่วงถัดไป = เลี้ยวแล้ว เลื่อนให้เอง
function turnCheck() { const s = onWalk(), nx = S.steps[S.idx + 1]; if (!s || !gotTilt || nx?.kind !== 'walk' || leg.n < 2 || leg.pg < s.dist * .6 || leg.pg < s.dist - 7 || !facing(nx.h, 28)) { leg.turned = 0; return; } leg.turned ||= Date.now(); if (Date.now() - leg.turned > 700) reached(true); }
// ป้ายชื่อหมุดลอยบนจอ
function onWay(p) {
  const e = $('wp'); if (!p || S.view !== 'nav' || S.showMap) { e.hidden = true; return; } e.hidden = false; e.classList.toggle('out', p.out);
  const m = p.out ? (p.side > 0 ? 'หันขวา' : 'หันซ้าย') : p.far < 1 ? 'ถึงแล้ว' : `${Math.round(p.far)} ม.`; if ($('wpFar').textContent !== m) $('wpFar').textContent = m; e.classList.toggle('right', p.out && p.side > 0);
  const hw = e.offsetWidth / 2 + 8, x = p.out ? (p.side > 0 ? p.w - hw : hw) : Math.max(hw, Math.min(p.w - hw, p.x)), y = p.out ? p.h * .4 : Math.max(168, Math.min(p.h * .5, p.y)); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
}

/* ---------- กล้องและทิศของเครื่องจริง ---------- */
let gotTilt = false, off = 0, raw = null, noCam = !navigator.mediaDevices?.getUserMedia, stream = null;
const q0 = new THREE.Quaternion(), qx = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), eu = new THREE.Euler(), Z = new THREE.Vector3(0, 0, 1), Yv = new THREE.Vector3(0, 1, 0), fv = new THREE.Vector3();
function onTilt(e) {
  if (e.beta == null || e.alpha == null) return; gotTilt = true; const r = Math.PI / 180, ang = (screen.orientation?.angle ?? window.orientation ?? 0) * r;
  raw = new THREE.Quaternion().setFromEuler(eu.set(e.beta * r, e.alpha * r, -e.gamma * r, 'YXZ')).multiply(qx).multiply(q0.setFromAxisAngle(Z, -ang));
  if (Scene.ok) Scene.orient(q0.setFromAxisAngle(Yv, -off * r).multiply(raw).clone());
}
// ทิศตั้งต้นมาจากป้าย (รู้ว่าป้ายติดผนังด้านไหน) แล้วใช้ไจโรหมุนตาม จึงไม่ต้องพึ่งเข็มทิศแม่เหล็กในอาคาร
function calibrate(h) { if (!raw) return; fv.set(0, 0, -1).applyQuaternion(raw); off = Route.diff(h, Math.atan2(fv.x, -fv.z) * 180 / Math.PI); }
const phone = () => innerWidth < 860 || matchMedia('(pointer: coarse)').matches;
async function startCam(again) {
  const s = S.steps[S.idx]; if (!s) return; clearTimeout(autoT); S.auto = false;
  if (noCam) return $('dAr').showModal();
  if (!again) store.set('back', { at: Date.now(), start: s.from, dest: S.dest, wheel: S.wheel, off: [...S.off] }); // บางเบราว์เซอร์โหลดหน้าใหม่หลังกดอนุญาต
  try {
    const motion = askMotion();
    if (perm?.request) await Promise.race([perm.request(['camera', 'motion']), new Promise(r => setTimeout(r, 30000))]).catch(() => {});
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); await motion; store.set('back', null);
    $('cam').srcObject = stream; $('cam').hidden = false; await $('cam').play(); S.real = true; addEventListener('deviceorientation', onTilt); addEventListener('devicemotion', onMotion); watch(); if (Scene.ok) Scene.real(true); step(); askTilt();
  } catch { stopCam(); setTimeout(() => { if (S.view === 'nav' && !S.real) $('dAr').showModal(); }, 900); }
}
const askMotion = () => Promise.all([window.DeviceOrientationEvent, window.DeviceMotionEvent].map(D => D?.requestPermission ? D.requestPermission().catch(() => {}) : null));
// กล้องสดใช้ไม่ได้ (เช่น เปิดในแอป): ถ่ายรูปทางเดินจริงแล้ววางลูกศรทับ
function usePhoto(file) {
  if (!file) return; stopCam(); const u = $('photo').src; $('photo').src = URL.createObjectURL(file); if (u) URL.revokeObjectURL(u); $('photo').hidden = false;
  S.real = S.photo = true; if (Scene.ok) Scene.real(true); const s = S.steps[S.idx], prev = S.steps[S.idx - 1]; if (Scene.ok) Scene.stand(node(s.from), prev?.kind === 'walk' ? prev.h : s.h); step(); tip('ลากบนรูปเพื่อหมุนลูกศรให้ตรงกับทางเดิน', 6000);
}
function stopCam() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; watching++; if ($('dCal').open) $('dCal').close(); removeEventListener('deviceorientation', onTilt); removeEventListener('devicemotion', onMotion); gotTilt = false; raw = null; $('cam').hidden = $('photo').hidden = true; S.photo = false; if (S.real) { S.real = false; if (Scene.ok) { Scene.real(false); const s = S.steps[S.idx]; if (s?.kind === 'walk') Scene.stand(node(s.from), s.h); } } }
function askTilt() { const n = node(S.steps[S.idx].from), atSign = n.qr && S.idx === 0; $('calText').textContent = atSign ? 'ส่องกล้องไปที่ป้าย QR บนผนัง ระบบจะตั้งทิศให้เอง ถ้าไม่มีป้าย ให้หันหน้าเข้าผนัง ถือมือถือตั้งตรง แล้วแตะปุ่ม' : 'หันหน้าไปตามทางเดินที่กำลังจะไป ถือมือถือตั้งตรง แล้วแตะปุ่ม'; $('calGo').onclick = async () => { const h = atSign ? n.sign_heading : S.steps[S.idx].h; if (!raw) { await askMotion(); await new Promise(r => setTimeout(r, 700)); } $('dCal').close(); if (raw) calibrate(h); else { if (Scene.ok) Scene.stand(n, S.steps[S.idx].h); tip('เครื่องนี้ไม่ส่งค่าทิศมา ลากบนจอเพื่อหมุนลูกศรให้ตรงกับทางเดิน', 9000); } }; $('dCal').showModal(); }

/* ---------- แผงจอกว้าง ---------- */
function stage() {
  if (!map) return; const s = S.steps[S.idx], going = S.dest && S.steps.length, fl = [...new Set(map.nodes.map(n => n.floor))], at = S.view === 'nav' && s ? s.from : S.start;
  maps($('bigMap'), fl, { steps: S.view === 'done' ? [] : S.view === 'nav' ? S.steps.slice(S.idx) : S.steps, at, dest: S.dest, head: S.view === 'nav' && s?.kind === 'walk' ? s.h : null, same: true });
  $('stSteps').innerHTML = going && S.view !== 'done' ? S.steps.map((x, i) => `<li class="${S.view === 'nav' && i < S.idx ? 'past' : S.view === 'nav' && i === S.idx ? 'on' : ''}">${ic(x.turn)}<span>${esc(x.title)}<small>${esc(x.sub)}</small></span></li>`).join('') : '';
  $('stSteps').hidden = !$('stSteps').innerHTML;
  $('stTitle').textContent = !going ? 'เลือกปลายทางบนมือถือด้านซ้าย' : S.view === 'done' ? `ถึง${node(S.dest).name_th}แล้ว` : `${node(at).name_th} ไป${node(S.dest).name_th}`;
  $('stSub').textContent = !going ? `ผังสมมติ ${map.nodes.filter(n => n.qr).length} ป้าย เส้นทางคำนวณในเครื่องผู้ใช้` : S.view === 'done' ? 'ผังสมมติ' : `เหลือ ${Route.total(S.steps.slice(S.view === 'nav' ? S.idx : 0))} เมตร ${S.wheel ? 'โหมดรถเข็น' : 'เดินปกติ'} ผังสมมติ`;
  document.querySelectorAll('[data-close]').forEach(b => b.setAttribute('aria-checked', S.off.has(b.dataset.close)));
}
function toggleClose(k) {
  S.off.has(k) ? S.off.delete(k) : S.off.add(k);
  if (S.view === 'home') home(); else if (S.view === 'plan') plan(S.dest);
  else if (S.view === 'nav' && !Scene.busy) { const at = S.steps[S.idx].from, st = route(at, S.dest); S.start = at; if (!st) return plan(S.dest); if (st.map(s => s.title).slice(1).join() !== S.steps.slice(S.idx + 1).map(s => s.title).join() || st.length !== S.steps.length - S.idx) { S.steps = st; S.idx = 0; step(); tip('ทางเดิมปิด เปลี่ยนเส้นทางให้แล้ว'); } }
  stage();
}

/* ---------- ปุ่ม ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) go(b.dataset.go); else if (b.dataset.close) toggleClose(b.dataset.close); else if ('x' in b.dataset) { const d = b.closest('dialog'); d.close(); if (d.id === 'dAr') S.sim = true; }
  else if (b.dataset.sign) { S.start = b.dataset.sign; $('dScan').close(); clearTimeout(autoT); home(); }
});
$('mWalk').onclick = () => { S.wheel = false; home(); }; $('mWheel').onclick = () => { S.wheel = true; home(); };
$('openScan').onclick = $('stScan').onclick = () => $('dScan').showModal(); $('openDemo').onclick = () => $('dDemo').showModal();
$('planBack').innerHTML = ic('prev'); $('planBack').onclick = home; $('start').onclick = () => { S.sim = true; begin(); }; $('startAr').onclick = () => { S.sim = false; begin(); if (S.view === 'nav') startCam(); }; $('next').onclick = advance; $('quit').onclick = () => { synth?.cancel(); store.set('trip', null); S.auto = false; S.start = S.steps[S.idx]?.from || S.start; home(); };
$('doneHome').onclick = home; $('liftGo').onclick = $('liftSkip').onclick = onFloor;
$('bMap').onclick = () => { S.showMap = !S.showMap; navMap(); }; $('bVoice').onclick = () => { S.voice = !S.voice; if (!S.voice) synth?.cancel(); navMap(); if (S.voice) { const s = S.steps[S.idx]; speak(`${s.title} ${s.sub}`); if (synth && !thai && synth.getVoices().length) tip('เครื่องนี้ยังไม่มีเสียงภาษาไทย ติดตั้งได้ในการตั้งค่าเครื่อง'); } };
$('bCam').onclick = () => { S.sim = S.real; if (S.real) { stopCam(); step(); } else startCam(); };
$('auto').onclick = () => { if (S.photo) return $('file').click(); if (S.real) return askTilt(); S.auto = !S.auto; navMap(); if (S.auto) advance(); else clearTimeout(autoT); };
$('arPhoto').onclick = () => { $('dAr').close(); $('file').click(); }; $('file').onchange = e => { usePhoto(e.target.files[0]); e.target.value = ''; };
$('arCopy').onclick = async () => { const link = map.qr_base ? map.qr_base.split('#')[0] : location.href; $('arLink').textContent = link; $('arLink').hidden = false; try { await navigator.clipboard.writeText(link); $('arCopy').textContent = 'คัดลอกแล้ว วางใน Chrome ได้เลย'; } catch { $('arCopy').textContent = 'กดค้างที่ลิงก์ด้านล่างเพื่อคัดลอก'; } };
$('resumeGo').onclick = () => { const t = store.get('trip'); if (!t) return home(); S.wheel = !!t.wheel; go(t.dest); if (S.view === 'plan' && S.steps.length) begin(); };
{ let p = null; const c = $('gl'); c.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!p || gotTilt || Scene.busy) return; Scene.look((p[0] - e.clientX) * .28, (e.clientY - p[1]) * .18); p = [e.clientX, e.clientY]; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { p = null; }); }

/* ---------- เริ่มทำงาน ---------- */
async function boot() {
  map = await (await fetch('map.json')).json(); g = Route.index(map);
  try { await Promise.race([Promise.all(['700 20px "Plex Thai"', '600 20px "Plex Thai"'].map(f => document.fonts.load(f, 'กA'))), new Promise(r => setTimeout(r, 2500))]); } catch {}
  try { Scene.init($('gl'), map, g); Scene.ok = true; Scene.onWay = onWay; } catch { Scene.ok = false; S.showMap = true; }
  const q = new URLSearchParams(location.search), [tag, tagTo, tagWheel] = decodeURIComponent(location.hash.slice(1)).split('/'), id = q.get('start') || tag; /* #จุดเริ่ม/ปลายทาง/w ส่วนหลัง # ไม่ถูกส่งไปเซิร์ฟเวอร์ */ const bk = store.get('back'), back = bk && Date.now() - bk.at < 90000 ? bk : null; store.set('back', null);
  S.start = node(id) ? id : map.default_start; $('homeTools').hidden = !map.demo; $('lab').hidden = !!window.claude;
  $('signs').innerHTML = map.nodes.filter(n => n.qr).map(n => `<button data-sign="${n.id}">${esc(n.name_th)}<small>ชั้น ${n.floor}</small></button>`).join('');
  if (tagWheel === 'w') S.wheel = true; home(); const to = q.get('dest') || tagTo; if (back && node(back.start) && node(back.dest)) { S.start = back.start; S.wheel = back.wheel; S.off = new Set(back.off); plan(back.dest); begin(); startCam(true); } else if (node(to) && to !== S.start) plan(to);
  addEventListener('hashchange', () => { const [h, to] = decodeURIComponent(location.hash.slice(1)).split('/'); if (node(h)) { S.start = h; home(); if (node(to) && to !== h) plan(to); } });
}
if (window.claude?.use) claude.use('permissions').then(async p => { perm = p; try { if (await p?.state?.('camera') === 'unavailable') noCam = true; } catch {} }).catch(() => {});
window.app = { mapSvg, S, plan, begin, advance, home, toggleClose, Scene, Route };
boot().catch(() => { $('pick').insertAdjacentHTML('afterbegin', '<p id="note">โหลดแผนที่ไม่สำเร็จ กรุณาลองใหม่ หรือสอบถามเจ้าหน้าที่</p>'); });
if ('serviceWorker' in navigator && !window.claude) {
  const had = navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {}); // เช็กรุ่นใหม่ทุกครั้งที่เปิด ไม่รอเบราว์เซอร์
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && S.view === 'home') location.reload(); }); // มีรุ่นใหม่ โหลดให้เองเมื่ออยู่หน้าแรก
}
}
