import * as THREE from 'three';
import { SparkRenderer, SplatMesh } from 'spark';
import { Guide, Walker, diff, speak, hush } from './guide.js';
const $ = id => document.getElementById(id), RAD = Math.PI / 180, still = matchMedia('(prefers-reduced-motion: reduce)').matches, EYE = 1.5, SPEED = 1.15;
const cv = $('cv'), ren = new THREE.WebGLRenderer({ canvas: cv, antialias: false }); ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, .05, 200), spark = new SparkRenderer({ renderer: ren }), guide = new Guide(), dots = new THREE.Group(); cam.rotation.order = 'YXZ'; scene.background = new THREE.Color('#241529'); scene.add(spark, guide.group, dots); guide.group.visible = false;
const TURNS = [[0, 0, 0], [Math.PI, 0, 0], [-Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0]]; // ไฟล์สแกนแต่ละแอปตั้งแกนไม่เหมือนกัน
let mesh = null, S = { x: 0, z: 0, h: 0, p: -6, lh: 0, lp: 0, floor: 0, pts: [], w: null, go: false, edit: false, turn: 0, src: '' };
const line = (a, b = '') => { if ($('t1').textContent !== a) $('t1').textContent = a; if ($('t2').textContent !== b) $('t2').textContent = b; }, m1 = v => v.toFixed(1) + ' ม.';

/* ---------- โหลดภาพสแกน ---------- */
async function show(opt, info) {
  if (mesh) { scene.remove(mesh); mesh.dispose(); mesh = null; } hush(); S.go = false; S.w = null; guide.group.visible = false; dots.clear(); $('bar').hidden = true; $('act').hidden = $('edit').hidden = true;
  const m = new SplatMesh({ ...opt, onProgress: e => { if (e?.lengthComputable) line('กำลังโหลดภาพสแกน', `${Math.round(e.loaded / e.total * 100)}%`); } }); await m.initialized; mesh = m; scene.add(m);
  S.src = info.name; $('src').textContent = info.name; S.turn = info.turn ?? guess(m); m.rotation.set(...TURNS[S.turn]); m.updateMatrixWorld(true);
  if (info.pts) { S.floor = info.floor || 0; use(info.pts); } else { S.pts = []; fit(); edit(true); }
  $('act').hidden = S.edit; 
}
// เดาด้านพื้น: พื้นมักมีจุดหนาแน่นกว่าเพดาน เพราะคนสแกนส่องลงล่าง
function sample(m, turn) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...TURNS[turn])), out = [], n = m.numSplats || 1, k = Math.max(1, Math.floor(n / 40000)); m.forEachSplat((i, c, s, r, o) => { if (i % k === 0 && o > .3) out.push(c.clone().applyQuaternion(q)); }); return out; }
const pct = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * p)))];
function guess(m) { let best = [-1, 0]; for (let t = 0; t < 4; t++) { const y = sample(m, t).map(v => v.y).sort((a, b) => a - b); if (!y.length) return 0; const lo = pct(y, .02), hi = pct(y, .98), b = (hi - lo) / 12, d = y.filter(v => v < lo + b).length / y.length - .3 * y.filter(v => v > hi - b).length / y.length; if (d > best[0]) best = [d, t]; } return best[1]; }
function fit() { const s = sample(mesh, S.turn), ax = k => s.map(v => v[k]).sort((a, b) => a - b), x = ax('x'), y = ax('y'), z = ax('z'); S.floor = pct(y, .04); S.x = pct(x, .5); S.z = pct(z, .5); S.h = pct(x, .95) - pct(x, .05) > pct(z, .95) - pct(z, .05) ? 90 : 0; S.p = -14; S.lh = S.lp = 0; }

/* ---------- เส้นทาง ---------- */
function use(pts) {
  S.pts = pts; S.w = new Walker(pts); guide.set(pts); guide.group.position.y = S.floor; guide.group.visible = true; edit(false); restart();
}
function restart() { const l = S.w.legs[0]; S.w = new Walker(S.pts); S.x = l.a.x; S.z = l.a.z; S.h = l.h; S.p = -8; S.lh = S.lp = 0; S.d = 0; S.w.move(S.x, S.z); $('bar').hidden = false; $('walk').textContent = 'เริ่มเดินซ้อม'; line(S.w.title(), 'ลากหน้าจอเพื่อมองรอบตัว'); }
function edit(on) { S.edit = on; $('act').hidden = on; $('edit').hidden = !on; dots.clear(); S.to = null; if (on) { S.go = false; hush(); S.old = S.w ? S.pts : null; S.w = null; S.new = []; guide.group.visible = false; $('bar').hidden = true; $('undo').disabled = !S.old; $('undo').textContent = S.old ? 'ยกเลิก' : 'ลบจุดล่าสุด'; $('done').disabled = true; line('แตะพื้นตรงจุดเริ่ม', 'ลากเพื่อหันกล้อง แตะเพื่อวางจุด'); } }
const ray = new THREE.Raycaster();
function tap(px, py) {
  if (!S.edit || !mesh) return; const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2), cam); ray.far = 60; const hit = ray.intersectObject(mesh, false).sort((a, b) => a.distance - b.distance)[0]; if (!hit) return line('แตะไม่โดนพื้น', 'ลองแตะบริเวณที่ภาพชัดกว่านี้');
  const p = hit.point; if (!S.new.length) S.floor = p.y; else if (Math.abs(p.y - S.floor) > .5) return line('จุดนี้ไม่ใช่พื้น', 'แตะที่พื้นทางเดิน');
  const l = S.new[S.new.length - 1]; if (l && Math.hypot(p.x - l.x, p.z - l.z) < .4) return; S.new.push({ x: p.x, z: p.z }); mark(); }
function mark() {
  dots.clear(); const mat = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: .95, depthTest: false }); S.new.forEach((p, i) => { const d = new THREE.Mesh(new THREE.CircleGeometry(.16, 32), mat(i ? '#7d3fb0' : '#f2cf1c')); d.rotation.x = -Math.PI / 2; d.position.set(p.x, S.floor + .02, p.z); dots.add(d); const q = S.new[i - 1]; if (q) { const len = Math.hypot(p.x - q.x, p.z - q.z), s = new THREE.Mesh(new THREE.PlaneGeometry(.12, len), mat('#7d3fb0')); s.rotation.set(-Math.PI / 2, 0, -Math.atan2(p.x - q.x, -(p.z - q.z))); s.position.set((p.x + q.x) / 2, S.floor + .015, (p.z + q.z) / 2); dots.add(s); } });
  const n = S.new.length; $('undo').disabled = !n && !S.old; $('undo').textContent = n ? 'ลบจุดล่าสุด' : S.old ? 'ยกเลิก' : 'ลบจุดล่าสุด'; $('done').disabled = n < 2;
  const go = S.new[n - 1]; if (n > 1) { const q = S.new[n - 2]; S.to = { x: go.x - (go.x - q.x) * .25, z: go.z - (go.z - q.z) * .25 }; } line(n < 1 ? 'แตะพื้นตรงจุดเริ่ม' : n < 2 ? 'แตะพื้นตรงจุดเลี้ยวหรือปลายทาง' : `วางแล้ว ${n} จุด`, n < 2 ? 'ลากเพื่อหันกล้อง แตะเพื่อวางจุด' : 'แตะเพิ่มได้ หรือแตะใช้เส้นนี้');
}

/* ---------- เดินและวาดภาพ ---------- */
let last = 0; const fwd = new THREE.Vector3();
function size() { const w = innerWidth, h = innerHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w > h ? 56 : 68; cam.updateProjectionMatrix(); } size(); addEventListener('resize', size);
ren.setAnimationLoop(t => {
  const dt = Math.min(.05, (t - last) / 1000); last = t; const w = S.w;
  if (S.edit && S.to) { const k = 1 - Math.pow(.02, dt); S.x += (S.to.x - S.x) * k; S.z += (S.to.z - S.z) * k; if (Math.hypot(S.to.x - S.x, S.to.z - S.z) < .03) S.to = null; } // เลื่อนตามไปใกล้จุดล่าสุด จะได้แตะต่อได้
  if (w && S.go) {
    S.d = Math.min(w.total, S.d + dt * SPEED); let i = w.legs.findIndex(l => S.d <= l.cum + l.len + 1e-6); if (i < 0) i = w.legs.length - 1; const l = w.legs[i], a = S.d - l.cum; S.x = l.a.x + l.ux * a; S.z = l.a.z + l.uz * a;
    const nx = w.legs[i + 1], near = nx && l.len - a < .5 ? (0.5 - (l.len - a)) : 0, want = nx ? l.h + diff(nx.h, l.h) * near : l.h; S.h += diff(want, S.h) * Math.min(1, dt * 3.2); S.lh *= Math.pow(.25, dt); S.lp *= Math.pow(.25, dt);
    const say = w.move(S.x, S.z); if (say) speak(say); if (w.done && S.d >= w.total - .05) { S.go = false; $('walk').textContent = 'เดินซ้อมอีกครั้ง'; line(`ถึง${w.leg.b.name || 'ปลายทาง'}แล้ว`, 'วันจริงเดินตามเส้นแบบเดียวกันนี้'); } else line(w.title(), `อีก ${m1(w.left)} ถึง${w.leg.b.name || (nx ? 'จุดเลี้ยว' : 'ปลายทาง')}`);
  }
  if (w) { guide.update(t / 1000, w, { x: S.x, z: S.z }, still); $('bar').firstElementChild.style.width = w.s / w.total * 100 + '%'; }
  const bob = S.go && !still ? Math.sin(S.d * 5.2) * .012 : 0; cam.position.set(S.x, S.floor + EYE + bob, S.z); cam.rotation.set((S.p + S.lp) * RAD, -(S.h + S.lh) * RAD, 0); ren.render(scene, cam);
});
{ let p = null, moved = 0; cv.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 8) { S.lh -= dx * .22; S.lp = Math.max(-60 - S.p, Math.min(60 - S.p, S.lp + dy * .18)); } p = [e.clientX, e.clientY]; }); cv.addEventListener('pointerup', e => { if (p && moved <= 8) tap(e.clientX, e.clientY); p = null; }); cv.addEventListener('pointercancel', () => { p = null; }); }
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (k) { S.lh += k[0]; S.lp += k[1]; e.preventDefault(); } });

$('walk').onclick = () => { if (S.go) { S.go = false; hush(); $('walk').textContent = 'เดินต่อ'; return; } if (!S.w || S.w.done) { restart(); } if (S.d < .05) speak(S.w.title()); S.go = true; $('walk').textContent = 'หยุดก่อน'; };
$('draw').onclick = () => edit(true); $('undo').onclick = () => { if (S.new.length) { S.new.pop(); mark(); } else if (S.old) use(S.old); };
$('flip').onclick = () => { S.turn = (S.turn + 1) % 4; mesh.rotation.set(...TURNS[S.turn]); mesh.updateMatrixWorld(true); S.new = []; S.old = null; fit(); mark(); };
$('done').onclick = () => { const n = S.new.length, name = $('name').value.trim(), pts = S.new.map((p, i) => ({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), ...(i ? { no: i, color: i % 2 ? '#7d3fb0' : '#d45fb4' } : {}), ...(i === n - 1 && name ? { name } : {}) })); console.info(JSON.stringify({ file: S.src, turn: S.turn, floor: +S.floor.toFixed(2), pts })); use(pts); };
$('pick').onclick = () => $('file').click();
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!/\.(ply|spz|splat|ksplat|sog)$/i.test(f.name)) { $('act').hidden = false; return line('ไฟล์นี้เปิดไม่ได้', 'ใช้ไฟล์ .ply .spz .splat .ksplat หรือ .sog จากแอปสแกน'); } line('กำลังเปิดไฟล์', 'เปิดในเครื่องเท่านั้น ไม่ได้อัปโหลด'); try { await show({ fileBytes: new Uint8Array(await f.arrayBuffer()), fileName: f.name }, { name: f.name.slice(0, 28) }); } catch (err) { console.warn(err); $('act').hidden = false; line('เปิดไฟล์ไม่สำเร็จ', 'ไฟล์อาจใหญ่เกินไป หรือไม่ใช่ภาพสแกนแบบ Gaussian Splat'); } };
(async () => { const list = await (await fetch('demo/tours.json')).json(), id = new URLSearchParams(location.search).get('tour'), t = list.find(v => v.id === id) || list[0]; await document.fonts?.load('700 40px "Plex Thai"', 'กA1').catch(() => {}); await show({ url: 'demo/' + t.file }, t); })().catch(err => { console.warn(err); $('act').hidden = false; line('โหลดภาพสแกนไม่สำเร็จ', 'ตรวจอินเทอร์เน็ต แล้วเปิดหน้านี้ใหม่'); });
window.lab = { S, cam, get mesh() { return mesh; } };
