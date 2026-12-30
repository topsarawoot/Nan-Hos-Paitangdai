// เส้นนำทาง 3 มิติที่ใช้ร่วมกันทั้งหน้า AR และหน้าสแกน 3D
// พิกัดเส้นทาง: x ไปทางขวา (ตะวันออก) z ไปทางใต้ หน่วยเมตร พื้นอยู่ที่ y = 0
import * as THREE from 'three';
export { speak, hush } from './speak.js';
const RAD = Math.PI / 180;
export const diff = (a, b) => { const d = (((a - b) % 360) + 360) % 360; return d > 180 ? d - 360 : d; };
export const dir = h => [Math.sin(h * RAD), -Math.cos(h * RAD)];
const m1 = v => `${Math.max(1, Math.round(v))}\u00a0เมตร`;
export const turnText = d => Math.abs(d) < 30 ? 'เดินตรงต่อ' : Math.abs(d) > 150 ? 'กลับหลังหัน' : d > 0 ? 'เลี้ยวขวา' : 'เลี้ยวซ้าย';

export function legsOf(pts) {
  let cum = 0; const out = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b.x - a.x, b.z - a.z); if (len < .05) continue;
    out.push({ a, b, len, cum, ux: (b.x - a.x) / len, uz: (b.z - a.z) / len, h: Math.atan2(b.x - a.x, -(b.z - a.z)) / RAD, color: b.color || '#7d3fb0' }); cum += len;
  }
  return out;
}

// ติดตามว่าคนเดินถึงไหนของเส้น แล้วบอกว่าควรพูดอะไร
export class Walker {
  constructor(pts) { this.legs = legsOf(pts); this.i = 0; this.s = 0; this.off = 0; this.done = false; this.warned = -1; const l = this.legs[this.legs.length - 1]; this.total = l.cum + l.len; }
  get leg() { return this.legs[this.i]; }
  on(l, x, z) { const a = (x - l.a.x) * l.ux + (z - l.a.z) * l.uz, k = Math.max(0, Math.min(l.len, a)); return { k, d: Math.hypot(x - l.a.x - l.ux * k, z - l.a.z - l.uz * k) }; }
  title(i = this.i) { const l = this.legs[i], p = this.legs[i - 1]; return p ? `${turnText(diff(l.h, p.h))} เดินตรงไป ${m1(l.len)}` : `เดินตรงไป ${m1(l.len)}`; }
  move(x, z) {
    let c = this.on(this.leg, x, z), say = null; const n = this.legs[this.i + 1], q = this.legs[this.i - 1];
    if (n && c.k > this.leg.len - 1.6) { const e = this.on(n, x, z); if (e.k > .25 && e.d < c.d + .1) { this.i++; c = e; say = this.title(); } }
    if (q && c.k < .2 && say == null) { const e = this.on(q, x, z); if (e.k < q.len - .8 && e.d < c.d - .4) { this.i--; c = e; say = 'ย้อนกลับมาทางเดิม'; } }
    this.s = this.leg.cum + c.k; this.off = c.d; this.left = this.leg.len - c.k;
    const nx = this.legs[this.i + 1];
    if (nx && say == null && this.left < 2.6 && this.left > .8 && this.warned !== this.i && this.leg.len > 3.5) { this.warned = this.i; say = `อีก ${m1(this.left)} ${turnText(diff(nx.h, this.leg.h))}`; }
    if (!nx && this.left < .7 && !this.done) { this.done = true; say = 'ถึงปลายทางแล้ว'; }
    return say;
  }
}

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const font = px => `700 ${px}px "Plex Thai","Noto Sans Thai",sans-serif`;
const flat = (geo, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...o })); m.rotation.x = -Math.PI / 2; return m; };

function arrowGeo(k = 0, depth = .09) {
  const s = new THREE.Shape(), w = .15 + k, y0 = -.42 - k, hy = .04 - k * .4;
  s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, hy); s.lineTo(.38 + k * 2.1, hy); s.lineTo(0, .5 + k * 1.5); s.lineTo(-.38 - k * 2.1, hy); s.lineTo(-w, hy); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g;
}

export class Guide {
  constructor() {
    this.group = new THREE.Group(); this.line = new THREE.Group(); this.marks = new THREE.Group(); this.group.add(this.line, this.marks);
    const cs = new THREE.Shape(); [[-.42, -.2], [0, .16], [.42, -.2], [.42, .04], [0, .42], [-.42, .04]].forEach(([x, y], i) => i ? cs.lineTo(x, y) : cs.moveTo(x, y));
    const cg = new THREE.ShapeGeometry(cs); this.chev = Array.from({ length: 8 }, () => { const h = new THREE.Group(), o = flat(cg, { color: '#2d1736' }), i = flat(cg, { color: '#f2cf1c' }); o.scale.setScalar(.62); i.scale.setScalar(.46); i.position.y = .004; o.renderOrder = 4; i.renderOrder = 5; h.add(o, i); this.group.add(h); return h; });
    this.turn = new THREE.Group(); this.turn.rotation.order = 'YXZ'; const rim = new THREE.Mesh(arrowGeo(.05, .05), new THREE.MeshBasicMaterial({ color: '#4a2852', toneMapped: false })), body = new THREE.Mesh(arrowGeo(0, .12), new THREE.MeshBasicMaterial({ color: '#f2cf1c', toneMapped: false }));
    this.turn.add(rim, body); this.group.add(this.turn);
    this.label = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false })); this.label.renderOrder = 20; this.group.add(this.label);
  }
  set(pts) {
    for (const g of [this.line, this.marks]) for (const o of [...g.children]) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); g.remove(o); }
    this.pts = pts; this.legs = legsOf(pts); this.text = '';
    for (const l of this.legs) for (const [w, color, y, op, ro] of [[.42, '#ffffff', .008, .9, 1], [.3, l.color, .012, .95, 2]]) {
      const m = flat(new THREE.PlaneGeometry(w, l.len + w), { color, opacity: op }); m.position.set(l.a.x + l.ux * l.len / 2, y, l.a.z + l.uz * l.len / 2); m.rotation.z = -l.h * RAD; m.renderOrder = ro; m.userData.l = l; this.line.add(m);
    }
    this.legs.forEach((l, i) => {
      const goal = i === this.legs.length - 1, no = l.b.no ?? (goal ? '' : i + 1);
      const m = flat(new THREE.CircleGeometry(goal ? .55 : .4, 40), { map: canvasTex(200, 200, x => { x.fillStyle = goal ? '#f2cf1c' : l.color; x.beginPath(); x.arc(100, 100, 100, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(100, 100, 80, 0, 7); x.fill(); x.fillStyle = '#2d1736'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(goal && no === '' ? 62 : 104); x.fillText(goal && no === '' ? 'ถึง' : no, 100, 106); }) });
      m.position.set(l.b.x, .016, l.b.z); m.rotation.z = -l.h * RAD; m.renderOrder = 6; m.userData.i = i; this.marks.add(m);
    });
  }
  say(a, b) {
    const k = a + '|' + b; if (k === this.text) return; this.text = k; this.label.material.map?.dispose();
    this.label.material.map = canvasTex(560, 200, (x, w, h) => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 36); x.fill(); x.fillStyle = '#2d1736'; x.textAlign = 'center'; x.textBaseline = 'middle'; let p = 66; x.font = font(p); while (x.measureText(a).width > w - 48 && p > 30) x.font = font(p -= 3); x.fillText(a, w / 2, 70); x.fillStyle = '#7d3f9f'; x.font = font(52); x.fillText(b, w / 2, 146); });
    this.label.material.needsUpdate = true;
  }
  // t = วินาที, w = Walker, eye = ตำแหน่งคนในพิกัดเส้นทาง
  update(t, w, eye, still) {
    const i = w.i, l = this.legs[i], goal = i === this.legs.length - 1, nx = this.legs[i + 1];
    this.line.children.forEach(m => { const k = this.legs.indexOf(m.userData.l); m.visible = k >= i && k <= i + 1; }); this.marks.children.forEach(m => { m.visible = m.userData.i >= i && m.userData.i <= i + 1; });
    const ph = still ? .3 : (t * .8) % 1;
    this.chev.forEach((o, n) => { let s = w.s - l.cum + .7 + (n + ph) * .85, k = i; while (this.legs[k] && s > this.legs[k].len) s -= this.legs[k++].len; const q = this.legs[k]; o.visible = !!q && k <= i + 1; if (!o.visible) return; o.position.set(q.a.x + q.ux * s, .02, q.a.z + q.uz * s); o.rotation.y = -q.h * RAD; const op = Math.min(1, (n + ph) * 1.6) * (n + ph > 7 ? 8 - n - ph : 1); o.children.forEach(c => { c.material.opacity = op; }); });
    const far = Math.hypot(l.b.x - eye.x, l.b.z - eye.z), sc = Math.max(.34, Math.min(2, far * .2)), bob = still ? 0 : Math.sin(t * 2.6) * .03;
    this.turn.visible = true; this.turn.position.set(l.b.x, 1.12 + bob, l.b.z); this.turn.scale.setScalar(Math.min(1.5, sc));
    this.turn.rotation.set(0, 0, 0); if (nx) { this.turn.rotation.y = -(nx.h - 90) * RAD; this.turn.rotation.z = -Math.PI / 2; } else { this.turn.rotation.y = Math.atan2(eye.x - l.b.x, eye.z - l.b.z); this.turn.rotation.z = Math.PI; }
    this.say(l.b.name || (goal ? 'ปลายทาง' : turnText(diff(nx.h, l.h))), far < .8 ? 'ตรงนี้' : `อีก ${Math.max(1, Math.round(w.left ?? far))} ม.`);
    this.label.position.set(l.b.x, 1.12 + .66 * Math.min(1.5, sc) + .1 * sc, l.b.z); this.label.scale.set(.84 * sc, .3 * sc, 1);
  }
}
