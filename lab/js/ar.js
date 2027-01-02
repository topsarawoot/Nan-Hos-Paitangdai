import * as THREE from 'three';
import { Guide, Walker, dir, diff, speak, hush } from './guide.js';
import { signPose, readQr, startXR, start8, load8 } from './track.js';
const $ = id => document.getElementById(id), RAD = Math.PI / 180, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const QR_M = .104 * 45 / 53, WALL = 1.5; // ขนาด QR บนป้าย A5 และระยะจากกลางทางเดินถึงผนังในผังสมมติ
const PATHS = {
  short: [{ x: 0, z: 0 }, { x: 0, z: -3, no: 1, color: '#7d3fb0' }, { x: 2, z: -3, no: 2, color: '#d45fb4' }],
  long: [{ x: 0, z: 0 }, { x: 0, z: -10, no: 1, color: '#7d3fb0' }, { x: 5, z: -10, no: 2, color: '#d45fb4' }],
};
let map, g, eng = null, S = {};
const scene = new THREE.Scene(), root = new THREE.Group(), guide = new Guide(), home = new THREE.Mesh(new THREE.RingGeometry(.2, .3, 40), new THREE.MeshBasicMaterial({ color: '#1f7fd6', transparent: true, opacity: .95, toneMapped: false })), aim = home.clone(); aim.material = home.material.clone(); aim.material.color.set('#ffffff');
home.rotation.x = aim.rotation.x = -Math.PI / 2; root.add(guide.group); scene.add(root, home, aim);
const val = n => document.querySelector(`input[name=${n}]:checked`)?.value;

/* ---------- เส้นทางจากผัง ---------- */
function fromMap(start, to) {
  const path = Route.find(g, start, to), st = path && Route.steps(g, path).filter((s, i, a) => a.slice(0, i + 1).every(x => x.kind === 'walk')); if (!st?.length) return null;
  const n0 = g.nodes[start], pts = [{ x: n0.x, z: n0.y }]; for (const s of st) { const n = g.nodes[s.to]; pts.push({ x: n.x, z: n.y, no: n.mark, name: n.short_th, color: g.lines[s.line]?.color }); } return pts;
}

/* ---------- วางเส้นลงในห้อง ---------- */
// ให้จุด (mx,mz) ทิศ mh ของผัง ตรงกับตำแหน่ง at ทิศ wh ของห้อง
function fix(mx, mz, mh, at, wh, floor) {
  const a = (mh - wh) * RAD, c = Math.cos(a), s = Math.sin(a); // หมุนรอบแกนตั้ง
  root.rotation.y = a; root.position.set(at.x - (mx * c + mz * s), floor, at.z - (-mx * s + mz * c)); root.updateMatrixWorld(true);
}
const heading = v => Math.atan2(v.x, -v.z) / RAD, F = new THREE.Vector3(), L = new THREE.Vector3();
function begin(pts, floor, pos) {
  S.pts = pts; S.w = new Walker(pts); guide.set(pts); S.mode = 'go'; S.walked = 0; S.last = pos.clone(); S.steps = 0; S.drift = null; S.t0 = performance.now(); S.floor = floor;
  home.visible = true; home.position.set(pos.x, floor + .02, pos.z); S.home = pos.clone(); const m = S.w.title(); line(m, 'เดินตามเส้น ถือมือถือตั้งไว้ กล้องต้องเห็นทาง'); speak(m); buttons();
}
function anchor(f) { F.set(0, 0, -1).applyQuaternion(f.quat); const h = heading(F), p = PATHS[S.kind] || fromMap(S.node || map.default_start, S.to); fix(p[0].x, p[0].z, heading(new THREE.Vector3(p[1].x - p[0].x, 0, p[1].z - p[0].z)), f.pos, h, f.floor); begin(p, f.floor, f.pos); }

/* ---------- เห็นป้าย: ตั้งตำแหน่งและทิศให้เอง ---------- */
function onSign(f) {
  const im = f.grab?.(); if (!im) return; const r = readQr(im), id = r?.text.split('#')[1]?.split('/')[0], n = g.nodes[id]; if (!n?.qr) { S.look = []; return; }
  const p = signPose(r.corners, f.P, QR_M, f.pos, f.quat); if (!p || p.far > 2.5 || Math.abs(p.normal.y) > .35) return;
  S.look = [...(S.id === id ? S.look : []), p].slice(-4); S.id = id; if (S.look.length < 3) return; // ต้องเห็นชัดต่อเนื่องก่อนเชื่อ
  const at = new THREE.Vector3(), nn = new THREE.Vector3(); for (const q of S.look) { at.add(q.at); nn.add(q.normal); } at.divideScalar(S.look.length); nn.setY(0).normalize(); if (S.look.some(q => q.at.distanceTo(at) > .12)) return;
  const [dx, dz] = dir(n.sign_heading), mx = n.x + dx * WALL, mz = n.y + dz * WALL, wh = heading(nn.negate());
  if (S.mode === 'place') { const pts = fromMap(id, S.to); if (!pts) return line(`อยู่ที่จุด ${n.mark} ${n.short_th} แล้ว`, 'เลือกปลายทางอื่น หรือเริ่มจากป้ายใบอื่น'); S.node = id; fix(mx, mz, n.sign_heading, at, wh, f.floor); begin(pts, f.floor, f.pos); navigator.vibrate?.(60); return; }
  if (S.mode === 'go' && S.kind === 'sign' && performance.now() - (S.signAt || 0) > 6000 && performance.now() - S.t0 > 4000) { // เจอป้ายใบต่อไป: บอกว่าเพี้ยนไปเท่าไร แล้วแก้ให้
    L.set(mx, 0, mz); root.localToWorld(L); const off = Math.hypot(L.x - at.x, L.z - at.z); S.signAt = performance.now(); (S.signs ||= []).push({ no: n.mark, off }); fix(mx, mz, n.sign_heading, at, wh, S.floor); note(`เห็นป้ายจุด ${n.mark} แก้ตำแหน่งให้ ${Math.round(off * 100)} ซม.`);
  }
}

/* ---------- ทุกเฟรม ---------- */
let noteT = 0; const note = t => { $('t2').textContent = t; noteT = performance.now() + 3500; };
function line(a, b) { if ($('t1').textContent !== a) $('t1').textContent = a; if (b != null && performance.now() > noteT && $('t2').textContent !== b) $('t2').textContent = b; }
const m1 = v => v.toFixed(1) + ' ม.', WHY = { floor: ['ส่องกล้องไปที่พื้น', 'ขยับมือถือช้า ๆ ซ้ายขวา จนระบบเจอพื้น'], move: ['กล้องหลงทิศ', 'ยืนนิ่ง ส่องไปที่พื้นหรือผนังที่มีลาย'] };
let qrAt = 0;
function tick(f) {
  S.f = f; $('ui').classList.toggle('wait', !f.ok); root.visible = S.mode === 'go' && (f.ok || S.w != null); aim.visible = false; if (!f.P) return S.mode === 'place' && line(...WHY[f.why]);
  if (S.kind === 'sign' && f.ok && f.t - qrAt > .3) { qrAt = f.t; onSign(f); }
  if (S.mode === 'place') {
    if (!f.ok) return line(...WHY[f.why]);
    if (S.kind === 'sign') return line(f.auto ? 'ส่องกล้องไปที่ป้าย' : 'หันหน้าเข้าหาทางที่จะเดิน', f.auto ? 'ยืนห่างราวครึ่งเมตร ให้ QR อยู่กลางจอ' : 'เครื่องนี้อ่านป้ายใน AR ไม่ได้ ยืนหน้าป้ายจุด 2 แล้วแตะวางเส้น');
    F.set(0, 0, -1).applyQuaternion(f.quat); const l = Math.hypot(F.x, F.z) || 1; aim.visible = true; aim.position.set(f.pos.x + F.x / l * 2, f.floor + .02, f.pos.z + F.z / l * 2); return line('หันไปทางที่จะเดิน', 'แล้วแตะวางเส้น เส้นจะเริ่มจากเท้าของคุณ');
  }
  if (S.mode !== 'go') return;
  const w = S.w, d = Math.hypot(f.pos.x - S.last.x, f.pos.z - S.last.z); if (d > .25) { if (d < 1.5) S.walked += d; S.last.copy(f.pos); }
  L.copy(f.pos); root.worldToLocal(L); const say = w.move(L.x, L.z); if (say) { speak(say); navigator.vibrate?.(40); if (w.done) { S.end = performance.now(); buttons(); } }
  guide.update(f.t, w, L, still); root.visible = true;
  $('n1').textContent = m1(S.walked); $('n2').textContent = m1(Math.max(0, w.total - w.s)); $('bar').firstElementChild.style.width = Math.min(100, w.s / w.total * 100) + '%';
  if (!f.ok) line(...WHY.move); else if (w.done) line('ถึงปลายทางแล้ว', 'เดินกลับไปยืนที่วงกลมสีน้ำเงิน แล้วแตะวัดผล'); else if (w.off > 2) line('ออกนอกเส้นแล้ว', 'หันหาเส้นสีบนพื้น'); else line(w.title(), `เหลืออีก ${m1(w.left)} ถึงจุด ${w.leg.b.no ?? ''} ${w.leg.b.name || ''}`);
}
function buttons() { const go = S.mode === 'go'; $('place').hidden = go || (S.kind === 'sign' && S.f?.auto); $('nums').hidden = $('bar').hidden = $('redo').hidden = !go; $('back').hidden = !(go && S.w.done); }

/* ---------- ปุ่ม ---------- */
function fail(t) { $('err').textContent = t; $('err').hidden = !t; if (t) $('err').scrollIntoView({ block: 'center' }); }
function shut() { eng = null; hush(); $('ui').hidden = $('cv').hidden = true; removeEventListener('devicemotion', S.motion); if (S.w) result(); else { $('home').hidden = false; } }
const stop = () => { const e = eng; if (e) e.stop(); else shut(); };
async function open() {
  fail(''); const e = val('e'); if (!navigator.mediaDevices) return fail('หน้านี้ต้องเปิดผ่าน https จึงใช้กล้องได้');
  S = { kind: val('k'), to: $('to').value, mode: 'place', look: [], eng: e, steps: 0 }; home.visible = root.visible = false; line('กำลังเปิดกล้อง', ''); $('go').disabled = true;
  try {
    const M = window.DeviceMotionEvent; if (M?.requestPermission && e === 'slam') { const r = await M.requestPermission().catch(() => 'denied'); if (r !== 'granted') throw new Error('motion'); }
    const ct = Sense.stepper(k => { S.steps += k; }); S.motion = v => { const a = v.accelerationIncludingGravity; if (a?.x != null && S.mode === 'go') ct(a.x, a.y, a.z, performance.now()); }; addEventListener('devicemotion', S.motion);
    $('home').hidden = $('res').hidden = true; $('ui').hidden = false; buttons(); $('place').hidden = S.kind === 'sign';
    if (e === 'webxr') eng = await startXR({ scene, ui: $('ui'), tick, ended: shut }); else { $('cv').hidden = false; eng = await start8({ scene, signs: S.kind === 'sign', tall: val('h') === 'sit' ? 1.1 : 1.4, canvas: $('cv'), tick, ended: shut, failed: err => { eng = null; S.w = null; shut(); fail(/camera/.test(err?.message) ? 'เปิดกล้องไม่ได้ กรุณาอนุญาตกล้องให้เว็บนี้ แล้วลองใหม่' : 'ตัวติดตามหยุดทำงานบนเครื่องนี้ ลองเปิดหน้าใหม่ หรือเลือกตัวติดตามอีกแบบ'); } }); }
    setTimeout(buttons, 1200);
  } catch (err) { console.warn(err); removeEventListener('devicemotion', S.motion); S.w = null; $('ui').hidden = $('cv').hidden = true; $('home').hidden = false; fail(err?.message === 'motion' ? 'ต้องอนุญาตการเคลื่อนไหวและทิศทางก่อน ปิดแท็บแล้วเปิดใหม่ แล้วแตะอนุญาต' : err?.name === 'NotAllowedError' ? 'ยังไม่ได้อนุญาตกล้อง แตะเปิดกล้อง AR อีกครั้งแล้วเลือกอนุญาต' : 'เปิด AR ไม่สำเร็จบนเครื่องนี้ ลองเลือกตัวติดตามอีกแบบด้านล่าง'); }
  finally { $('go').disabled = false; }
}
async function ready() { // โหลดตัวติดตามก่อน เพื่อให้แตะครั้งเดียวแล้วขออนุญาตได้ทันที
  const e = val('e'); $('lic').hidden = $('high').hidden = e !== 'slam'; $('need').textContent = e === 'webxr' ? 'ครั้งแรกเครื่องอาจขอติดตั้ง Google\u00a0Play\u00a0Services\u00a0for\u00a0AR' : window.XR8 ? 'แตะแล้วอนุญาตกล้องและการเคลื่อนไหว' : 'แตะครั้งแรกเพื่อโหลดตัวติดตาม'; $('go').textContent = e === 'slam' && !window.XR8 ? 'โหลดตัวติดตาม' : 'เปิดกล้อง AR';
}
$('go').onclick = async () => { if (val('e') === 'slam' && !window.XR8) { $('go').disabled = true; $('go').textContent = 'กำลังโหลด'; try { await load8(); } catch { fail('โหลดตัวติดตามไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); } $('go').disabled = false; return ready(); } open(); };
$('place').onclick = () => { if (S.f?.ok && S.mode === 'place') anchor(S.f); }; $('redo').onclick = () => { S.mode = 'place'; S.w = null; S.look = []; home.visible = root.visible = false; hush(); buttons(); }; $('end').onclick = stop;
$('back').onclick = () => { S.drift = Math.hypot(S.f.pos.x - S.home.x, S.f.pos.z - S.home.z); stop(); };
$('again').onclick = () => { $('res').hidden = true; $('home').hidden = false; }; $('eng').onchange = ready; $('kind').onchange = () => { $('toRow').hidden = val('k') !== 'sign'; };
for (const k of ['beforexrselect']) $('ui').addEventListener(k, e => e.preventDefault());

/* ---------- ผล ---------- */
function result() {
  const w = S.w, rows = [['ตัวติดตาม', S.eng === 'webxr' ? 'AR ของเครื่อง' : 'XR Engine'], ['ความยาวเส้น', m1(w.total)], ['ระยะที่กล้องวัดได้', m1(S.walked)], ['นับก้าวแบบรุ่น 7', S.steps ? `${m1(S.steps * (map.step_m || .6))} (${S.steps} ก้าว)` : 'ไม่ได้สัญญาณ'], ['ถึงปลายทาง', w.done ? 'ถึง' : 'ยังไม่ถึง']];
  if (S.drift != null) rows.push(['คลาดเคลื่อนที่จุดเริ่ม', `${Math.round(S.drift * 100)} ซม.`]); for (const s of S.signs || []) rows.push([`ป้ายจุด ${s.no}`, `${Math.round(s.off * 100)} ซม.`]);
  $('dl').replaceChildren(...rows.flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }));
  $('resNote').textContent = S.drift == null ? 'ถ้าเดินกลับมาที่วงกลมสีน้ำเงินก่อนจบ จะวัดความคลาดเคลื่อนให้ได้' : `คิดเป็น ${(S.drift / Math.max(1, S.walked) * 100).toFixed(1)}% ของระยะที่เดิน ยิ่งน้อยยิ่งแม่น`;
  S.text = rows.map(r => r.join(': ')).join('\n') + `\nเครื่อง: ${navigator.userAgent}`; $('res').hidden = false; scrollTo(0, 0);
}
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(S.text); $('copy').textContent = 'คัดลอกแล้ว'; } catch { $('copy').textContent = 'คัดลอกไม่ได้ จับภาพหน้าจอแทน'; } setTimeout(() => { $('copy').textContent = 'คัดลอกผลเพื่อส่งให้ทีม'; }, 2500); };

/* ---------- เริ่ม ---------- */
(async () => {
  map = await (await fetch('demo-map.json')).json(); g = Route.index(map); $('to').innerHTML = map.hot.map(id => `<option value="${id}">${g.nodes[id].name_th}</option>`).join(''); $('to').value = 'F1-PHARM';
  const xr = await navigator.xr?.isSessionSupported?.('immersive-ar').catch(() => false); const q = new URLSearchParams(location.search), want = q.get('engine') || (xr ? 'webxr' : 'slam'); document.querySelector(`input[name=e][value=${want === 'webxr' ? 'webxr' : 'slam'}]`).checked = true; if (!xr) document.querySelector('input[value=webxr]').disabled = true; ready();
  document.fonts?.load('700 40px "Plex Thai"', 'กA1').catch(() => {});
})().catch(() => fail('โหลดแผนที่ไม่สำเร็จ ลองเปิดหน้าใหม่'));
window.lab = { S: () => S, root, scene, THREE, guide };
