// หน้าแรกของแอป: แผนที่ทั้งโรงพยาบาลแบบ 3 มิติ ลำดับเดียวกับแอปแผนที่ทั่วไป
//   home ค้นหาว่าจะไปไหน > where บอกว่าอยู่ที่ไหน > route เห็นเส้นทาง ระยะ เวลา > nav นำทางทีละช่วงบนแผนที่ 3 มิติ  (find = กำลังพิมพ์)
// ในอาคาร = เปิดหลังคาตึกที่ชั้นหนึ่ง เห็นห้องและทางเดิน (floors.js) ใช้ได้ทั้งตอนเลือกห้องและตอนนำทาง
// เลือกได้สามทางเหมือนกันทุกขั้น: พิมพ์หรือพูด สแกนป้าย QR หรือแตะตึกแล้วเลือกจากป๊อปอัป (มีผัง 2 มิติทีละชั้น)
// ตัวตึกสร้างจาก buildings ใน map.json เพิ่มหรือย้ายตึกได้โดยไม่ต้องแก้โค้ด
const Campus = (() => {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), H = 4.4, still = matchMedia('(prefers-reduced-motion: reduce)');
  const C = { from: null, to: null, pick: 'to', b: null, f: 1, only: null, find: false, plan: false, turn: false, moved: false, prev: null, inside: false, F: 1, nav: null }, // inside = เปิดหลังคาทั้งโรงพยาบาลที่ชั้น F nav = กำลังนำทาง { st ขั้นทั้งหมด, i ขั้นที่อยู่, d ระยะบนเส้น, to ระยะที่กำลังไป, inside, look ชั้นที่แตะดูเอง, over ยังดูภาพรวม }
    // find = ช่องพิมพ์เปิดอยู่ turn = ลากแล้วหมุน moved = ผู้ใช้ขยับภาพเอง prev = มุมก่อนเปิดป๊อปอัป
    ZOOM = [50, 950], A = () => window.app, n = id => A().node(id);
  let ren = null, scene, cam, root, path, dots = [], tags = [], night = null, dead = false, loop = 0, orbit = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, d: 200, ox: 0, oy: 0 }, goal = null, pts = [], cuts = new Map(), rooms = new Map();

  // ระดับพื้นชั้น f (เมตร) ใช้ levels จริงของตึกถ้ามี ทางเชื่อมที่ต่อชั้น 4 กับชั้น 5 จึงอยู่ระดับเดียวกันในภาพ
  const lvl = (b, f) => b.levels ? b.levels[f - 1] ?? b.levels[b.levels.length - 1] + 4 : (f - 1) * H, tall = b => lvl(b, b.floors + 1), real = () => A().map.buildings.filter(b => !b.walkway && !b.context && !b.hidden);
  const DEMO = { ground: [60, 46, 210], pave: [[-12, -6, 150, 108]], lawns: [[48.5, 30, 20, 13], [-3, 35.5, 24, 8], [56, 56, 12, 34], [-8, 56, 13, 34]], range: [-20, 140, -20, 110], parking: true,
    trees: [[52, 34], [57, 38], [64, 33], [53, 40], [0, 39], [6, 38], [12, 40], [17, 38], [59, 60], [64, 66], [58, 73], [64, 80], [59, 87], [-4, 60], [1, 68], [-4, 77], [1, 86], [66, 4], [67, 14], [66, 23], [118, 12], [119, 24], [118, 66], [119, 78], [-8, 12], [-8, 24]] };
  const site = () => A().map.site || DEMO;

  /* ---------- สร้างฉากภายนอก ---------- */
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const isDark = () => getComputedStyle($('campus')).getPropertyValue('--night').trim() === '1';
  function facade() { // หนึ่งช่วงหน้าต่างกว้าง 6 เมตร สูงหนึ่งชั้น
    return paint(128, 96, (x, w, h) => {
      x.fillStyle = '#fbf8fd'; x.fillRect(0, 0, w, h); x.fillStyle = '#e6d8ee'; x.fillRect(0, h - 12, w, 12);
      for (const a of [14, 70]) { const gr = x.createLinearGradient(0, 18, 0, 70); gr.addColorStop(0, '#8f6fb0'); gr.addColorStop(1, '#c9b2dc'); x.fillStyle = gr; x.fillRect(a, 18, 44, 52); x.fillStyle = '#fbf8fd'; x.fillRect(a + 21, 18, 3, 52); }
    });
  }
  // ผิวตึกตามของจริง: band ขาวสลับหน้าต่างกรอบน้ำตาล, plain ขาวเรียบ, deck อาคารจอดรถเปิดโล่ง
  const SKIN = {
    band: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); x.fillStyle = '#cda878'; x.fillRect(0, 14, w, 20); const g = x.createLinearGradient(0, 30, 0, 66); g.addColorStop(0, '#59525c'); g.addColorStop(1, '#9d97a6'); x.fillStyle = g; x.fillRect(0, 32, w, 32); x.fillStyle = '#86593b'; for (const a of [0, 32, 64, 96]) x.fillRect(a, 14, a % 64 ? 3 : 6, 50); x.fillRect(0, 62, w, 4); x.fillStyle = '#d9d5de'; x.fillRect(0, h - 5, w, 5); }),
    // ชั้นล่างของตึกใหม่: เสาเทา แผงไม้อ่อน กระจกเข้ม
    base: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#c79a66'; x.fillRect(0, 0, w, h); x.fillStyle = '#4b4650'; x.fillRect(0, 34, w, 34); x.fillStyle = '#86593b'; for (const a of [32, 64, 96]) x.fillRect(a, 6, 4, 62); x.fillRect(0, 32, w, 3); x.fillStyle = '#f5f2f6'; x.fillRect(0, 68, w, 16); x.fillStyle = '#a3a2b2'; x.fillRect(0, 0, w, 7); x.fillRect(0, 84, w, 12); x.fillRect(0, 0, 14, h); }),
    tower: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a7382'; x.fillRect(18, 26, 14, 40); x.fillRect(84, 34, 26, 28); x.fillStyle = '#86593b'; x.fillRect(24, 26, 2, 40); x.fillRect(96, 34, 2, 28); x.fillStyle = '#ece8ef'; x.fillRect(0, h - 2, w, 2); }),
    plain: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); for (const a of [14, 74]) { const g = x.createLinearGradient(0, 22, 0, 62); g.addColorStop(0, '#8a8499'); g.addColorStop(1, '#c3bdcf'); x.fillStyle = g; x.fillRect(a, 22, 40, 42); x.fillStyle = '#fbf9fb'; x.fillRect(a + 19, 22, 3, 42); } x.fillStyle = '#e6e1ea'; x.fillRect(0, h - 7, w, 7); }),
    // อาคารสิริเวชรักษ์: ผนังหลังระเบียงมีหน้าต่างกรอบดำ, ระเบียงมองจากข้าง, ผนังม่วงอ่อนชั้นล่าง, ประตูเข้าออก, จอหน้าตึก
    wall: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#efebf0'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f2c36'; x.fillRect(12, 20, 104, 46); for (const a of [15, 41, 67, 93]) { const g = x.createLinearGradient(0, 22, 0, 64); g.addColorStop(0, '#5d6472'); g.addColorStop(1, '#aeb3bd'); x.fillStyle = g; x.fillRect(a, 23, 22, 40); } }),
    loggia: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 8, 0, 56); g.addColorStop(0, '#4d4956'); g.addColorStop(1, '#8b8794'); x.fillStyle = g; x.fillRect(6, 8, w - 12, 50); }),
    lilac: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#d9c8ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#c4abdf'; x.beginPath(); x.moveTo(0, 60); x.lineTo(50, 34); x.lineTo(128, 66); x.lineTo(128, 96); x.lineTo(0, 96); x.fill(); x.fillStyle = '#3b3644'; x.fillRect(38, 34, 52, 30); x.fillStyle = '#8f8aa0'; x.fillRect(41, 37, 22, 24); x.fillRect(66, 37, 21, 24); }),
    doors: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#c9bfb8'; x.fillRect(0, 0, w, h); for (const a of [10, 72]) { x.fillStyle = '#26232b'; x.fillRect(a, 18, 46, 78); x.fillStyle = '#d3b6e6'; x.fillRect(a + 3, 21, 40, 14); x.fillStyle = '#7f7a8c'; x.fillRect(a + 3, 38, 18, 58); x.fillRect(a + 25, 38, 18, 58); } }),
    led: () => paint(128, 96, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1f5f8a'); g.addColorStop(.55, '#3a8fb0'); g.addColorStop(1, '#7b4fa0'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(12, 16, 62, 9); x.fillRect(12, 32, 44, 6); x.fillRect(12, 44, 52, 6); }),
    // บุญยงค์บริรักษ์: ชั้นล่างขาวกระจกกรอบดำ, ชั้นบนไม้ซ้อนเกล็ดบานหน้าต่างขาว, บล็อกช่องลม
    cafe: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9f6'; x.fillRect(0, 0, w, h); x.fillStyle = '#2e2623'; x.fillRect(14, 16, 100, 52); for (const a of [18, 43, 68, 93]) { const g = x.createLinearGradient(0, 18, 0, 66); g.addColorStop(0, '#6f757c'); g.addColorStop(1, '#aab0b2'); x.fillStyle = g; x.fillRect(a, 20, 20, 12); x.fillRect(a, 35, 20, 30); } }),
    clap: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#a8bcc0'; x.fillRect(0, 0, w, h); x.fillStyle = '#8ca2a7'; for (let a = 6; a < h; a += 8) x.fillRect(0, a, w, 1.500); x.fillStyle = '#4a3a34'; x.fillRect(44, 22, 40, 46); x.fillStyle = '#767f86'; x.fillRect(48, 26, 15, 38); x.fillRect(65, 26, 15, 38); x.fillStyle = '#e4ecec'; x.fillRect(26, 22, 16, 46); x.fillRect(86, 22, 16, 46); }),
    breeze: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#e9eeec'; x.fillRect(0, 0, w, h); x.fillStyle = '#56686b'; for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) x.fillRect(i * 10.700 + 2, j * 10.700 + (i % 2 ? 2 : 5), 6.500, 5); }),
    louv: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#c3ccd6'; x.fillRect(0, 0, w, h); x.fillStyle = '#7f8b9a'; for (let a = 4; a < h; a += 14) x.fillRect(0, a, w, 6); x.fillStyle = '#eef1f4'; x.fillRect(0, 0, 3, h); }),
    teal: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#f4f5f6'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f6f70'); g.addColorStop(1, '#86b9b6'); x.fillStyle = g; for (const a of [4, 45, 86]) x.fillRect(a, 5, 37, h - 10); x.fillStyle = '#f4f5f6'; x.fillRect(0, 58, w, 4); }),
    deck: () => paint(128, 96, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); x.fillStyle = '#6d6774'; x.fillRect(0, 12, w, 40); x.fillStyle = '#fbf9fb'; x.fillRect(0, 12, 8, 40); }),
  };
  const chevron = () => paint(512, 256, (x, w, h) => { x.fillStyle = '#b5733f'; x.fillRect(0, 0, w, h); x.lineWidth = 34; x.strokeStyle = '#8c532c'; for (let i = -1; i < 7; i++) { x.beginPath(); x.moveTo(i * 92, -20); x.lineTo(i * 92 + 70, 88); x.lineTo(i * 92, 190); x.lineTo(i * 92 + 50, 276); x.stroke(); } x.fillStyle = 'rgba(255,230,200,.16)'; for (let a = 0; a < w; a += 8) x.fillRect(a, 0, 2, h); });
  const words = (t, W, H2) => paint(Math.round(64 * W / H2), 64, (x, w, h) => { x.fillStyle = '#fbf9fb'; x.fillRect(0, 0, w, h); let px = 50; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(t).width > w * .96 && (px -= 2) > 14); x.fillStyle = '#2f2636'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 4); });
  // ผนังกระจกดำกลางตึก มีวงรีแทนตำแหน่งตราและชื่ออาคาร (ไม่วาดตราเลียนแบบของจริง)
  const glass = (t, W, H2) => paint(256, Math.round(256 * H2 / W), (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2b303c'); g.addColorStop(.5, '#3f4757'); g.addColorStop(1, '#1f232c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#12141a'; for (let i = 0; i <= 5; i++) x.fillRect(i * w / 5 - 1.5, 0, 3, h); for (let i = 0; i <= 12; i++) x.fillRect(0, i * h / 12 - 1.5, w, 3); x.beginPath(); x.ellipse(w / 2, h * .14, 46, 60, 0, 0, 7); x.fillStyle = '#d9ab4a'; x.fill(); x.beginPath(); x.ellipse(w / 2, h * .14, 37, 51, 0, 0, 7); x.fillStyle = '#8c1f6b'; x.fill(); let px = 60; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(t).width > w * .95 && (px -= 1) > 14); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h * .305); });
  const sign = (t, W, H2) => paint(Math.round(96 * W / H2), 96, (x, w, h) => { x.fillStyle = '#8f8d99'; x.fillRect(0, 0, w, h); let px = 80; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(t).width > w * .96 && (px -= 2) > 14); x.fillStyle = '#2f2c36'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 5); });
  const gold = (t, W, H2) => paint(Math.round(96 * W / H2), 96, (x, w, h) => { x.fillStyle = '#a8bcc0'; x.fillRect(0, 0, w, h); let px = 78; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(t).width > w * .96 && (px -= 2) > 14); x.lineWidth = 5; x.strokeStyle = '#6d4d12'; x.fillStyle = '#ffdf7a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(t, w / 2, h / 2 + 5); x.fillText(t, w / 2, h / 2 + 5); });
  // ป้ายระแนงไม้สีน้ำตาล ตัวหนังสือขาว บรรทัดคั่นด้วย |
  const slat = (t, W, H2) => paint(Math.round(128 * W / H2), 128, (x, w, h) => { x.fillStyle = '#7d5546'; x.fillRect(0, 0, w, h); x.fillStyle = '#9b6f5d'; for (let y = 2; y < h; y += 14) x.fillRect(0, y, w, 9); const L = t ? t.split('|') : []; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; L.forEach((s, i) => { let px = i ? 44 : 50; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(s).width > w * .92 && (px -= 2) > 14); x.fillText(s, w / 2, h * (i + .5) / L.length + 4); }); });
  const plaque = (t, W, H2) => paint(Math.round(128 * W / H2), 128, (x, w, h) => { x.fillStyle = '#8b8186'; x.fillRect(0, 0, w, h); x.fillStyle = '#5c1f22'; x.fillRect(10, 10, w - 20, h - 20); let px = 76; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(t).width > w * .84 && (px -= 2) > 14); x.fillStyle = '#f0c560'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 6); });
  const weave = () => paint(180, 60, (x, w, h) => { // ลายน้ำไหลรอบขอบดาดฟ้า
    x.fillStyle = '#7d3f9f'; x.fillRect(0, 0, w, h); const st = i => (i < 5 ? i : 10 - i) * 7; for (let i = 0; i < 10; i++) { x.fillStyle = '#f2cf1c'; x.fillRect(i * 18, 40 - st(i), 18, 7); x.fillStyle = '#c79ad9'; x.fillRect(i * 18, 49 - st(i), 18, 5); }
  });
  const roofTex = (letter, clear) => paint(clear ? 512 : 256, clear ? 128 : 256, (x, w, h) => { if (!clear) { x.fillStyle = '#e9dcf0'; x.fillRect(0, 0, w, h); } x.fillStyle = '#4a2852'; let px = clear ? 104 : 190; do x.font = `700 ${px}px "Plex Thai",sans-serif`; while (x.measureText(letter).width > w * .94 && (px -= 6) > 20); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter, w / 2, h / 2 + 12); });
  const lam = o => new THREE.MeshLambertMaterial(o);
  function box(w, h, d, x, y, z, m) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; root.add(o); return o; }
  // กล่องสีเดียวกันหลายกล่องรวมเป็นชิ้นเดียว ตึกที่ปั้นละเอียดจึงไม่ทำให้มือถือวาดช้า
  function boxes(list, m) {
    const pos = [], nor = [], idx = []; for (const [x, z, w, d, y, h] of list) { const g = new THREE.BoxGeometry(w, h, d).translate(x + w / 2, y + h / 2, z + d / 2), n0 = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(i + n0); g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; root.add(o); return o;
  }
  // หลังคาจั่วสันแนวเหนือ-ใต้: k = ตำแหน่งสัน (0 ซ้าย .5 กลาง) แผ่นหลังคาหนา .22 ม. กับผนังสามเหลี่ยมใต้จั่ว
  function gable(x, z, w, d, y, h, k, wall, tile, tint = '#ffffff') {
    const up = (P, z0, len, m) => { const s = new THREE.Shape(); P.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }), m); o.position.set(x, y, z0); o.castShadow = o.receiveShadow = true; root.add(o); return o; };
    const r = w * k, t = .22, at = a => a < r ? h * a / r : h * (w - a) / (w - r), i = k ? .9 : .05, j = w - .9, top = k ? [[0, 0], [r, h], [w, 0], [w, -t], [r, h - t], [0, -t]] : [[0, h], [w, 0], [w, -t], [0, h - t]];
    return [up(top, z, d, [lam({ color: '#6a4534' }), lam({ map: wrap(tile, 1, 1), color: tint })]), up([[i, -.3], [i, at(i) - t], ...(k ? [[r, h - t]] : []), [j, at(j) - t], [j, -.3]], z + 1.05, d - 2.1, lam({ color: wall }))];
  }
  // หลังคาปั้นหยา: ลาดสี่ด้าน k = สัดส่วนที่ลาดเข้าหาสัน (1 = ถึงสัน น้อยกว่า 1 = ตัดยอดไว้รับหลังคาชั้นบน)
  function hip(x, z, w, d, y, h, c, k, tile) {
    const i = Math.min(w, d) / 2 * k, A = [[0, 0], [w, 0], [w, d], [0, d]], B = [[i, i], [w - i, i], [w - i, d - i], [i, d - i]], pos = [], uv = [], q = Math.hypot(i, h) / 2.4;
    for (let n = 0; n < 4; n++) { const m = (n + 1) % 4, L = (n % 2 ? d : w) / 2.4, e = i / 2.4, P = [[...A[n], 0, 0, 0], [...A[m], 0, L, 0], [...B[m], h, L - e, q], [...B[n], h, e, q]]; for (const t of [2, 1, 0, 3, 2, 0]) { const v = P[t]; pos.push(v[0], v[2], v[1]); uv.push(v[4] * 1, v[3]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: wrap(tile, 1, 1), color: c, side: THREE.DoubleSide })); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; root.add(o); return o;
  }
  const wrap = (t, u, v) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; return c; };

  // โหมดมืดเปลี่ยนเฉพาะฟ้า พื้น และต้นไม้ ตัวตึกกับทางเชื่อมสว่างเท่าเดิม ให้เห็นชัด
  function build() {
    night = isDark(); if (root) { scene.remove(root); root.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); }); }
    root = new THREE.Group(); scene.add(root); const sky = night ? '#1c1022' : '#efe3f4'; scene.background = null; scene.fog = new THREE.Fog(sky, site() === DEMO ? 420 : 900, site() === DEMO ? 900 : 1700);
    const wall = facade(), belt = weave(), M = A().map, side = (u, v, k) => lam({ map: wrap(skins[k] ||= SKIN[k]?.() || wall, u, v) }), skins = {};
    const ground = new THREE.Mesh(new THREE.CircleGeometry(site().ground[2], 64), lam({ color: night ? '#2a1935' : '#e4d6eb' })); ground.rotation.x = -Math.PI / 2; ground.position.set(site().ground[0], -.06, site().ground[1]); ground.receiveShadow = true; ground.userData.t = 'ground'; root.add(ground);
    const flat = (x, z, w, d, c, y = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lam({ color: c })); o.rotation.x = -Math.PI / 2; o.position.set(x + w / 2, y, z + d / 2); o.receiveShadow = true; root.add(o); };
    const lawn = night ? '#3f6347' : '#cfe3c0'; for (const [c, P, y] of site().polys || []) { const sh = new THREE.Shape(); P.forEach(([a, b], i) => i ? sh.lineTo(a, -b) : sh.moveTo(a, -b)); const o = new THREE.Mesh(new THREE.ShapeGeometry(sh), lam({ color: c === 'lawn' ? lawn : c === 'road' ? night ? '#3b2949' : '#bfb3c8' : night ? '#4a3459' : '#dfd6e5' })); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; o.userData.t = c; root.add(o); }
    for (const q of site().pave) flat(...q, night ? '#4a3459' : '#f3ebf7', -.03); for (const q of site().roads || []) flat(...q, night ? '#3b2949' : '#cdbdd6', -.01); for (const q of site().lawns) flat(...q, lawn);
    pts = [];
    for (const b of M.buildings) {
      if (b.walkway) { const n0 = root.children.length; // หลังคาทางเชื่อม
        for (const e of M.edges) { const p = n(e.from), q = n(e.to); if (e.kind !== 'walk' || p.building !== b.id && q.building !== b.id) continue; const w = Math.abs(p.x - q.x), d = Math.abs(p.y - q.y), cx = (p.x + q.x) / 2, cz = (p.y + q.y) / 2; flat(cx - w / 2 - 2, cz - d / 2 - 2, w + 4, d + 4, '#d9c7e2', .02); box(w + 3.4, .35, d + 3.4, cx, 3.3, cz, lam({ color: '#9a63b8' })); const k = Math.max(1, Math.round((w + d) / 8)); for (let i = 0; i <= k; i++) for (const s of [-1.500, 1.500]) box(.25, 3.2, .25, p.x + (q.x - p.x) * i / k + (d > w ? s : 0), 1.6, p.y + (q.y - p.y) * i / k + (d > w ? 0 : s), lam({ color: '#cbb4d6' })); }
        root.children.slice(n0).forEach(o => { if (o.geometry.type === 'BoxGeometry') o.userData.l = 'w' + b.id; }); continue;
      }
      // blocks = [x, y, กว้าง, ลึก, จากชั้น, ถึงชั้น] ใช้เมื่อชั้นบนเล็กกว่าชั้นล่าง ไม่ใส่ก็เป็นกล่องเดียวตาม plates
      if (b.future || b.hidden) continue; // ตึกในอนาคตเก็บข้อมูลไว้ ยังไม่แสดงให้คนไข้เห็น
      const [x, z, w, d] = b.plates['*'][0], h = tall(b), roof = lam({ color: b.skin ? '#f0ebf3' : '#e9dcf0' }), own = o => { o.userData.b = b.id; return o; };
      for (const [bx, bz, bw, bd, f0, f1, face, trim] of b.blocks || [[x, z, w, d, 0, b.floors]]) {
        const y0 = lvl(b, f0 + 1), y1 = lvl(b, f1 + 1), v = f1 - f0, sideX = side(Math.max(1, Math.round(bd / 6)), v, face || b.skin), sideZ = side(Math.max(1, Math.round(bw / 6)), v, face || b.skin);
        own(box(bw, y1 - y0, bd, bx + bw / 2, (y0 + y1) / 2, bz + bd / 2, [sideX, sideX, roof, roof, sideZ, sideZ]));
        const edge = b.blocks || b.context, rimOf = k => edge ? lam({ color: trim || b.rim || '#c9b2dc' }) : lam({ map: wrap(belt, k / 14, 1) }), rx = rimOf(bd), rz = rimOf(bw);
        own(box(bw + .8, edge ? .7 : 1.3, bd + .8, bx + bw / 2, y1 + (edge ? .1 : .3), bz + bd / 2, [rx, rx, roof, roof, rz, rz]));
      }
      const [tx, tz, tw, td] = b.roof || [x, z, w, d, 0], s = Math.min(tw, td * (b.sign ? 3 : 1)) * (b.sign ? .8 : .62), top = new THREE.Mesh(new THREE.PlaneGeometry(s, b.sign ? s / 4 : s), lam({ map: roofTex(b.sign || b.id, !!b.sign), transparent: !!b.sign })); top.rotation.set(-Math.PI / 2, 0, b.sign ? 0 : innerWidth >= 860 ? -.42 : -Math.PI / 2); top.position.set(tx + tw / 2, (b.roof ? lvl(b, b.roof[4] + 1) : h) + .98, tz + td / 2); if (b.lay) { const [lx, ly, lz, len, t] = b.lay, k = len / s; top.matrixAutoUpdate = false; top.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(t), Math.sin(t), 0), new THREE.Vector3(-Math.sin(t), Math.cos(t), 0)).scale(new THREE.Vector3(k, k, 1)).setPosition(lx, ly, lz); } /* ชื่อตึกบนหลังคาลาด อ่านจากฝั่งตะวันตก */ if (!b.context && !b.bare) root.add(own(top));
      if (!b.blocks && !b.context) { own(box(5, 2.2, 4, x + 6, h + 2, z + 5.500, lam({ color: '#d3bfde' }))); own(box(4, 1.6, 5, x + w - 6, h + 1.7, z + 6, lam({ color: '#d3bfde' }))); }
      if (!b.blocks) for (const q of (b.plates[1] || []).slice(1)) own(box(q[2], H, q[3], q[0] + q[2] / 2, H / 2, q[1] + q[3] / 2, [side(2, 1), side(2, 1), roof, roof, side(3, 1), side(3, 1)]));
      const en = !b.blocks && M.nodes.find(k => k.building === b.id && k.type === 'entry'); if (en) own(box(9, .5, 6, en.x, 3.7, en.y, lam({ color: '#f2cf1c' })));
      const tileOf = () => skins.tile ||= paint(64, 64, (x, w, h) => { x.fillStyle = '#d3ced2'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3adb3'; x.fillRect(0, 0, w, 9); x.fillRect(0, 32, w, 9); x.fillStyle = '#c3bdc3'; x.fillRect(0, 0, 3, h); }), plain = {}; for (const q of b.parts || []) if (q[6][0] === '#') (plain[q[6]] ||= []).push(q); for (const c in plain) own(boxes(plain[c], lam({ color: c })));
      for (const [px, pz, pw, pd, p0, ph, c] of (b.parts || []).filter(q => q[6][0] !== '#')) if (c.startsWith('hip:')) { const [, col, k] = c.split(':'); own(hip(px, pz, pw, pd, p0, ph, col, +k, tileOf())); } else if (c.startsWith('roof:')) { const [, k, wall, tint] = c.split(':'); gable(px, pz, pw, pd, p0, ph, +k, wall, tileOf(), tint).forEach(own); } else own(box(pw, ph, pd, px + pw / 2, p0 + ph / 2, pz + pd / 2, c.startsWith('skin:') ? (m => [m, m, roof, roof, m, m])(side(Math.max(1, Math.round(Math.max(pw, pd) / 6)), Math.max(1, Math.round(ph / 5)), c.slice(5))) : c === 'chevron' ? lam({ map: skins.chev ||= chevron() }) : c.startsWith('text:') ? Object.assign(lam({ map: words(c.slice(5), Math.max(pw, pd), ph) }), { userData: { word: '#fbf9fb' } }) : /^(glass|plaque|gold|sign|slat):/.test(c) ? (([k, t]) => { const e = lam({ color: { glass: '#262a34', plaque: '#8b8186', gold: '#a8bcc0', sign: '#8f8d99', slat: '#7d5546' }[k] }), f = lam({ map: { glass, plaque, gold, sign, slat }[k](t, Math.max(pw, pd), ph) }); f.userData.word = { glass: '#262a34', plaque: '#8b8186', gold: '#a8bcc0', sign: '#8f8d99', slat: '#7d5546' }[k]; return pw > pd ? [e, e, e, e, f, f] : [f, f, e, e, e, e]; })(c.split(':')) : null)); // ชิ้นส่วนเด่นของตึก เช่น กันสาด แผงไม้
      if ((b.frame ?? !b.context) || weight(b) >= 5) pts.push(...[0, 1].flatMap(i => [0, 1].flatMap(j => [0, h + 6].map(y => new THREE.Vector3(x + w * i, y, z + d * j)))));
    }
    // ทางเชื่อมระหว่างตึก: [x, y, กว้าง, ลึก, [ระดับพื้นแต่ละชั้น]]
    for (const [lx, lz, lw, ld, ys, staff, look, eave] of M.links || []) { const n0 = root.children.length; if (look === 'wood') { /* ทางเดินเสาไม้ หลังคากระเบื้อง (รูปหน้างาน) ช่วงคร่อมถนนยกสูง */ const wood = lam({ color: '#6b4a3a' }), high = eave > 4, k = Math.max(1, Math.round(lw / 4)); box(lw, high ? .12 : .4, ld, lx + lw / 2, high ? .06 : ys[0], lz + ld / 2, lam({ color: '#d9d4cf' })); for (let q = 0; q <= k; q++) for (const s of [0, 1]) box(.3, eave, .3, lx + .4 + (lw - .8) * q / k, eave / 2, lz + s * ld, wood); if (high) { box(lw, .35, ld + 1.6, lx + lw / 2, eave + .17, lz + ld / 2, wood); } else { for (const s of [0, 1]) for (const y of [.55, 1.15]) box(lw, .1, .1, lx + lw / 2, y, lz + s * ld, lam({ color: '#a5694a' })); if (skins.tile) hip(lx, lz - .7, lw, ld + 1.4, eave, 1.3, '#a8705a', 1, skins.tile); } root.children.slice(n0).forEach(o => { o.userData.l = `${lx},${lz}`; }); continue; } const long = lw > ld, br = look === 'bridge', m = lam({ color: br ? '#f4f1f4' : '#cbb4d6' }); for (const y of ys) { box(lw, .4, ld, lx + lw / 2, y, lz + ld / 2, lam({ color: '#efe6f4' })); if (br && y > 3) for (const s of [0, 1]) { const zz = lz + s * ld; box(lw, .9, .3, lx + lw / 2, y - .1, zz, lam({ color: '#6b5148' })); box(lw, .1, .1, lx + lw / 2, y + 1.9, zz, lam({ color: '#f4f1f4' })); box(lw, 1.1, .08, lx + lw / 2, y + 2.75, zz, lam({ color: '#cfd6de' })); for (let q = 0; q <= 6; q++) box(.12, 2, .14, lx + lw * q / 6, y + 2.3, zz, lam({ color: '#f4f1f4' })); } for (const s of [0, 1]) box(long ? lw : .2, 1.1, long ? .2 : ld, lx + (long ? lw / 2 : s * lw), y + .75, lz + (long ? s * ld : ld / 2), lam({ color: '#fbf8fd' })); } const topY = Math.max(...ys) + 3.6; box(lw, .4, ld + .6, lx + lw / 2, topY, lz + ld / 2, lam({ color: br ? '#6b5148' : staff ? '#c3bdc9' : '#9a63b8' })); /* สีเทา = ทางเฉพาะเจ้าหน้าที่ */ const L = long ? lw : ld, k = Math.max(1, Math.round(L / 9)); for (let q = 0; q <= k; q++) for (const s of [.06, .94]) { const a = (1.5 + (L - 3) * q / k) / L; box(.45, topY, .45, lx + lw * (long ? a : s), topY / 2, lz + ld * (long ? s : a), m); } root.children.slice(n0).forEach(o => { o.userData.l = `${lx},${lz}`; }); }
    // ต้นไม้และรถ
    for (const [spots, roofed] of [[site().trees.filter(t => !t[2]), false], [site().trees.filter(t => t[2]), true]]) { if (!spots.length) continue;
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.35, .5, 2.4, 6), lam({ color: '#8a6a56' }), spots.length), lf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 1), lam({ color: night ? '#6a9a68' : '#8fbf78', flatShading: true }), spots.length), m4 = new THREE.Matrix4();
    spots.forEach(([x, z, up = 0, big = 1], i) => { const k = (.8 + (i * 37 % 10) / 22) * big; tr.setMatrixAt(i, m4.makeScale(big, big, big).setPosition(x, up + 1.2 * big, z)); lf.setMatrixAt(i, m4.makeScale(k, k * 1.15, k).setPosition(x, up + 3.7 * k + .6 * big, z)); }); tr.castShadow = lf.castShadow = true; root.add(tr, lf); if (roofed) tr.userData.l = lf.userData.l = 'roof'; } // ต้นไม้บนดาดฟ้าหายไปพร้อมหลังคา
    if (site().parking) { flat(114, 42, 20, 5, night ? '#3b2949' : '#cdbdd6', .01); flat(114, 53, 20, 5, night ? '#3b2949' : '#cdbdd6', .01); ['#f7f2fa', '#7d3f9f', '#c9b2dc', '#4a2852', '#f2cf1c', '#e8dcef'].forEach((c, i) => { const x = 117 + (i % 3) * 6, z = i < 3 ? 44.500 : 55.500; box(2, 1, 4.2, x, .8, z, lam({ color: c })); box(1.8, .8, 2.2, x, 1.6, z, lam({ color: '#8f7aa3' })); }); pts.push(new THREE.Vector3(132, 0, 40), new THREE.Vector3(132, 0, 60)); }
    const sun = new THREE.DirectionalLight('#fff6e6', site() === DEMO ? .58 : .6); { const [gx, gz] = site().ground; sun.position.set(gx - 100, 120, gz + (site() === DEMO ? 24 : 110)); sun.target.position.set(gx, 0, gz); } sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 90, bottom: -90, near: 20, far: 320 }); sun.shadow.bias = -.0008; root.add(sun, sun.target, new THREE.HemisphereLight('#ffffff', '#d8c6e2', site() === DEMO ? .62 : .64));
    // ระนาบตัดของแต่ละตึก: เลื่อนลงมาที่ชั้นไหน ส่วนที่อยู่เหนือชั้นนั้นหายไป เห็นข้างในแทน
    const old = cuts; cuts = new Map(); rooms = new Map();
    for (const o of root.children) { const k = o.userData.b || (o.userData.l != null ? '~' : null); if (!k) continue; if (!cuts.has(k)) { const b = k === '~' ? null : A().bld(k), y = old.get(k)?.y ?? 9e3; cuts.set(k, { b, y, to: old.get(k)?.to ?? 9e3, f: null, p: new THREE.Plane(new THREE.Vector3(0, -1, 0), y) }); } for (const m of [].concat(o.material)) { m.clippingPlanes = [cuts.get(k).p]; m.clipShadows = true; } }
    for (const c of cuts.values()) if (c.b) { c.cap = Floors.cap(c.b); root.add(c.cap); }
    path = new THREE.Group(); root.add(path); ren.shadowMap.needsUpdate = true;
  }
  function init() {
    if (ren || dead) return; try { ren = new THREE.WebGLRenderer({ canvas: $('c3'), antialias: true, alpha: true }); } catch { dead = true; return; }
    ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; ren.localClippingEnabled = true; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, 1, 1600); gestures();
  }

  /* ---------- เปิดหลังคา: ตึกไหน ชั้นไหน ---------- */
  const onWay = () => new Set((C.nav?.st || steps() || []).flatMap(s => [n(s.from).building, n(s.to).building]));
  // จุดที่กำลังดูอยู่: ตึก ชั้น และระดับความสูงจริง
  function focus() {
    const N = C.nav; if (C.b) { const b = A().bld(C.b); return { b, f: C.f || 1, h: lvl(b, C.f || 1) }; }
    if (N?.look) { const b = A().bld(N.look.b); return { b, f: N.look.f, h: lvl(b, N.look.f) }; }
    const k = N?.z ? { building: N.z.b, floor: N.z.f } : N ? n(N.i < N.st.length ? N.st[N.i].from : C.to) : n(C.from), b = A().bld(k.building), out = b.walkway || b.hidden; return { b: out ? null : b, f: k.floor, h: lvl(b, k.floor), at: k };
  }
  // แบ่งเส้นทางตามที่ที่กำลังเดิน: ตึก ชั้น และอยู่นอกอาคารหรือไม่ [{ d0, d1, b, f, out }] ระยะเดียวกับ C.nav.d
  function zones(st) {
    const M = marks(), Z = [], add = (d0, d1, k, f, open) => { if (d1 - d0 < .01) return; const b = A().bld(k.building), out = !!(open || b.walkway || b.hidden || b.solid), l = Z[Z.length - 1]; if (l && l.b === b.id && l.f === f && l.out === out) l.d1 = d1; else Z.push({ d0, d1, b: b.id, f, out }); };
    st.forEach((s, i) => { const a = M[i], b = M[i + 1], p = n(s.from), q = n(s.to);
      if (s.kind !== 'walk') { const m = a + (b - a) * (q.floor > p.floor ? .82 : .04); add(a, m, p, p.floor); return add(m, b, q, q.floor); } // ขึ้น: เปิดหลังคาเมื่อใกล้ถึง ลง: เปิดก่อน กล่องลิฟต์จึงไม่โดนพื้นบัง
      const P = [p], E = s.edges || []; for (const e of E) P.push(n(e.from === P[P.length - 1].id ? e.to : e.from)); if (P.length < 2) P.push(q); const len = P.slice(1).map((k, j) => Math.hypot(k.x - P[j].x, k.y - P[j].y)), sum = len.reduce((x, y) => x + y, 0) || 1; let d = a;
      len.forEach((l, j) => { const w = (b - a) * l / sum, o = E[j]?.outdoor; add(d, d + w / 2, P[j], P[j].floor, o); add(d + w / 2, d + w, P[j + 1], P[j + 1].floor, o); d += w; }); });
    for (let i = 1; i < Z.length - 1; i++) if (Z[i].d1 - Z[i].d0 < 6 && Z[i].out !== Z[i - 1].out && Z[i - 1].out === Z[i + 1].out) Object.assign(Z[i], { out: Z[i - 1].out, b: Z[i - 1].b, f: Z[i - 1].f }); // ผ่านแค่ไม่กี่ก้าว ไม่ต้องสลับไปมา
    return Z;
  }
  function sync() { // อัปเดตว่าตอนนี้อยู่ตรงไหน โหมดอัตโนมัติสลับใน/นอกอาคารให้ คืนค่าว่าเปลี่ยนที่หรือไม่
    const N = C.nav; if (!N || N.over || !path.userData.mark) return false; N.Z ||= zones(N.st); const z = N.Z.find(z => N.d < z.d1 - 1e-6) || N.Z[N.Z.length - 1], o = N.z; if (!z) return false; N.z = z; if (N.auto && !N.look) N.inside = !z.out; return !o || o.out !== z.out || o.f !== z.f || !z.out && o.b !== z.b;
  }
  // กล่องลิฟต์สีเหลืองเลื่อนขึ้นลงพร้อมจุดบอกตำแหน่ง คืนตำแหน่งของจุด
  function ride() {
    const N = C.nav, U = path.userData, P = U.at(N.d), M = marks(); let i = 0; while (i < N.st.length - 1 && N.d >= M[i + 1] - 1e-6) i++; const s = N.st[i], on = !N.over && s.kind === 'lift' && N.d < M[i + 1] - 1e-6; let q = null;
    if (on) { const k = (N.d - M[i]) / (M[i + 1] - M[i] || 1), e = lim(Math.min(k, 1 - k) / .08, 0, 1), at = n(s.from), l = at.type === 'lift' ? at : A().map.nodes.filter(k => k.type === 'lift' && k.building === at.building && k.floor === at.floor).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0] || at; q = Floors.inset(l);
      if (!U.car) { U.car = Floors.car(); Object.assign(U.car.material, { depthTest: false, transparent: true, fog: false }); U.car.renderOrder = 22; path.add(U.car); } U.car.position.set(q[0], P.y - .9, q[1]); P.x += (q[0] - P.x) * e; P.z += (q[1] - P.z) * e; }
    if (U.car) U.car.visible = on; for (const m of rooms.values()) for (const c of m.children) if (c.userData.lift) c.visible = !q || Math.hypot(c.userData.lift[0] - q[0], c.userData.lift[1] - q[1]) > 2; return P;
  }
  const level = (b, h) => { let f = 1; while (f < b.floors && lvl(b, f + 1) <= h + 1.6) f++; return f; }; // ชั้นที่อยู่ระดับเดียวกันของอีกตึก เลขชั้นอาจไม่ตรงกัน
  const opened = () => !!(C.nav ? C.nav.inside : C.b || (mode() === 'route' ? C.solo : C.inside));
  function aim() {
    const on = opened(), all = on && !C.nav && !C.b && mode() !== 'route', F = on && !all ? focus() : null, way = C.nav ? onWay() : null; let top = 0;
    for (const [k, c] of cuts) { if (!c.b) continue; const b = c.b, has = !b.context && !b.hidden;
      c.f = !on || b.solid ? null : all ? has && C.F <= b.floors ? C.F : null : F.b === b ? F.f : way?.has(b.id) && has && tall(b) > F.h + 1 ? level(b, F.h) : 0;
      if (c.f === 0 && tall(b) <= Floors.LOW + .5) c.f = null; const was = c.to; c.to = c.f == null ? 9e3 : c.f ? lvl(b, c.f) : Floors.LOW; if (c.f && all) top = Math.max(top, c.to);
      if (c.y > 1e3 && c.to < 1e3) c.y = tall(b) + 5; if (c.f) { const id = `${b.id}:${c.f}`; if (!rooms.has(id)) { const m = Floors.build(b, c.f, c.to); m.visible = false; root.add(m); rooms.set(id, m); } } if (was !== c.to) c.fresh = true; }
    const l = cuts.get('~'); if (l) { l.to = !on ? 9e3 : (all ? top : F.h) + 1.35; if (l.y > 1e3 && l.to < 1e3) l.y = 30; }
    return F;
  }
  function slide(dt) { // เลื่อนระนาบตัดเข้าหาเป้าหมายทุกเฟรม คืนค่าว่ายังขยับอยู่ไหม
    let busy = false; for (const c of cuts.values()) { const goto = c.to > 1e3 ? (c.b ? tall(c.b) + 5 : 30) : c.to; if (c.y < 1e3 && Math.abs(c.y - goto) > .04) { c.y = still.matches ? goto : c.y + (goto - c.y) * Math.min(1, dt * 7); busy = true; } else if (c.y < 1e3 || c.to < 1e3) { c.y = c.to > 1e3 ? 9e3 : c.to; if (c.fresh) { c.fresh = false; busy = true; ren.shadowMap.needsUpdate = true; } } c.p.constant = c.y; if (c.cap) c.cap.visible = c.f === 0 && c.y < Floors.LOW + 1; }
    for (const [id, m] of rooms) { const c = cuts.get(m.userData.b); m.visible = c.f === m.userData.room && Math.abs(c.y - m.position.y) < 1.6; } return busy;
  }
  function peek(b) { const N = C.nav, F = focus(), f = b === F.b ? F.f : level(b, F.h); N.look = null; const me = focus(); N.inside = true; N.over = false; if (me.b !== b) N.look = { b: b.id, f }; navShow(); } // แตะตึกระหว่างนำทาง
  const roofOf = b => { const c = cuts.get(b.id); return c && c.to < tall(b) ? c.to + .5 : tall(b) + .6; };

  /* ---------- กล้อง ---------- */
  // ox, oy = เลื่อนกลางภาพให้พ้นแผ่นบนกับป๊อปอัป เก็บไว้กับมุมกล้องจึงเลื่อนนุ่มไปพร้อมกัน
  const place = o => { const el = $('c3'), w = el.clientWidth, h = el.clientHeight, c = Math.cos(o.pitch); cam.aspect = w / h; cam.setViewOffset(w, h, o.ox, o.oy, w, h); cam.position.set(o.x + Math.sin(o.yaw) * c * o.d, o.y + Math.sin(o.pitch) * o.d, o.z + Math.cos(o.yaw) * c * o.d); cam.lookAt(o.x, o.y, o.z); cam.updateMatrixWorld(); };
  // ถอยกล้องให้เห็นจุดที่กำหนดครบ ในพื้นที่ว่างระหว่างแผ่นบนกับแผ่นล่าง
  const topH = () => ui() === 'nav' ? $('nTop').offsetHeight : ui() === 'home' ? $('xTop').offsetHeight + ($('xHere').hidden ? 0 : $('xHere').offsetHeight + 8) : $('cEnds').offsetHeight + 12, botH = () => $('cPop').offsetHeight || $(ui() === 'nav' ? 'nFoot' : ui() === 'route' ? 'cSheet' : 'xDock').offsetHeight;
  function frameOn(list, yaw, pitch, side = 0) {
    const c = $('c3'), w = c.clientWidth, h = c.clientHeight, wide = innerWidth >= 860, top = wide ? 40 : topH() + (C.b ? 16 : 22), bot = wide ? 40 : botH() + 20, free = Math.max(160, h - top - bot), left = wide ? ($('cTop').offsetWidth || $('xTop').offsetWidth) + 60 : 14, ctl = !wide && !C.pick ? 46 : 0, room = w - left - ctl - (wide ? 40 : 14) - side; // ctl = เว้นที่ให้ปุ่มซูมด้านขวา
    const mid = new THREE.Box3().setFromPoints(list).getCenter(new THREE.Vector3()), o = { x: mid.x, y: mid.y * .6, z: mid.z, yaw, pitch, d: 60, ox: wide ? -(left - 40) / 2 : ctl / 2, oy: -(top - bot) / 2 }, v = new THREE.Vector3();
    for (; o.d < 900; o.d *= 1.05) { place(o); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of list) { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } if ((x1 - x0) * w / 2 < room && (y1 - y0) * h / 2 < free) { const dx = (x0 + x1) / 2 * w / 2 + o.ox, dy = (y0 + y1) / 2 * h / 2 - (bot - top) / 2; const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), k = 2 * o.d * Math.tan(cam.fov * Math.PI / 360) / h; o.x += r.x * dx * k + u.x * dy * k; o.y += u.y * dy * k; o.z += r.z * dx * k + u.z * dy * k; break; } }
    return o;
  }
  const baseYaw = () => innerWidth >= 860 ? -.42 : site().yaw ?? -1.32;
  function fly(o, now, ms = 520) { const d = Math.atan2(Math.sin(o.yaw - orbit.yaw), Math.cos(o.yaw - orbit.yaw)); o.yaw = orbit.yaw + d; if (now || still.matches) { orbit = { ...o }; goal = null; } else goal = { a: { ...orbit }, b: o, k: 0, ms, t0: 0 }; }
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  function pan(dx, dy) { // เลื่อนตามนิ้วบนระนาบพื้น จุดที่แตะจึงอยู่ใต้นิ้วตลอด
    const k = 2 * orbit.d * Math.tan(cam.fov * Math.PI / 360) / $('c3').clientHeight, my = dy * k / Math.max(.45, Math.sin(orbit.pitch)), mx = dx * k, R = site().range;
    orbit.x = lim(orbit.x - Math.cos(orbit.yaw) * mx - Math.sin(orbit.yaw) * my, R[0], R[1]); orbit.z = lim(orbit.z + Math.sin(orbit.yaw) * mx - Math.cos(orbit.yaw) * my, R[2], R[3]);
  }
  const touched = () => { goal = null; if (!C.moved) { C.moved = true; controls(); } };
  const zoomBy = k => { const o = { ...(goal?.b || orbit) }; o.d = lim(o.d * k, ...ZOOM); C.moved = true; fly(o, false, 240); controls(o.d); wake(); };
  function controls(d = orbit.d) { $('cFitBox').hidden = !C.moved && !C.nav?.look; $('cPan').setAttribute('aria-pressed', !C.turn); $('cTurn').setAttribute('aria-pressed', C.turn); $('cIn').disabled = d <= ZOOM[0] + 1; $('cOut').disabled = d >= ZOOM[1] - 1; }
  function gestures() { // นิ้วเดียว = เลื่อนหรือหมุนตามปุ่ม สองนิ้ว = ซูม เลื่อน และบิดเพื่อหมุน
    const el = $('c3'), P = new Map(); let moved = 0, gap = 0, mid = null, ang = 0;
    el.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); if (P.size === 1) moved = 0; gap = 0; mid = null; });
    el.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, [e.clientX, e.clientY]); if (moved > 8) touched();
      if (P.size === 1) { if (C.turn) { orbit.yaw -= dx * .006; orbit.pitch = lim(orbit.pitch + dy * .005, .28, 1.45); } else pan(dx, dy); }
      else { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = Math.atan2(b[1] - a[1], b[0] - a[0]); if (gap) { orbit.d = lim(orbit.d * gap / g, ...ZOOM); orbit.yaw += Math.atan2(Math.sin(t - ang), Math.cos(t - ang)); pan(m[0] - mid[0], m[1] - mid[1]); } gap = g; mid = m; ang = t; }
    });
    const up = e => { const tap = P.size === 1 && moved < 9 && e.type === 'pointerup'; P.delete(e.pointerId); gap = 0; controls(); if (tap) pick(e); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', e => { e.preventDefault(); goal = null; touched(); orbit.d = lim(orbit.d * Math.exp(e.deltaY * .001), ...ZOOM); controls(); }, { passive: false });
  }
  const ray = typeof THREE === 'undefined' ? null : new THREE.Raycaster();
  // ยิ่งมีห้องให้ไปมาก ยิ่งแตะติดง่าย: วันน่าน 7 ที่รับนิ้วไกลถึง 28 พิกเซล ศูนย์การเรียนรู้ 1 ที่ 4 พิกเซล ซูมใกล้แล้วยังแตะตึกเล็กได้
  let sizeOf = null; const weight = b => { const M = A().map; if (sizeOf?.M !== M) { sizeOf = { M }; for (const k of M.nodes) { const id = k.building || n(k.at)?.building; if (k.type === 'poi' && id && !k.gone) sizeOf[id] = (sizeOf[id] || 0) + 1; } } return b.context ? 0 : Math.min(7, sizeOf[b.id] || 0); };
  function gap(b, x, y) { // ระยะบนจอจากจุดที่แตะถึงเงาของตึก 0 = อยู่ในตึก
    const r = $('c3').getBoundingClientRect(), v = new THREE.Vector3(), top = roofOf(b), Q = b.plates['*'].slice(0, 1).flatMap(([a, c, w, d]) => [[a, c], [a + w, c], [a + w, c + d], [a, c + d]]).flatMap(([a, c]) => [0, top].map(h => { v.set(a, h, c).project(cam); return v.z > 1 ? null : [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; })).filter(Boolean).sort((p, q) => p[0] - q[0] || p[1] - q[1]); if (Q.length < 3) return 1e3;
    const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); }, H = [...half(Q), ...half([...Q].reverse())];
    let far = 1e3, inside = true; H.forEach((a, i) => { const c = H[(i + 1) % H.length], w = c[0] - a[0], h = c[1] - a[1], t = lim(((x - a[0]) * w + (y - a[1]) * h) / (w * w + h * h || 1), 0, 1); far = Math.min(far, Math.hypot(x - a[0] - w * t, y - a[1] - h * t)); if (turn(a, c, [x, y]) < 0) inside = false; }); return inside ? 0 : far; }
  function wanted(x, y, got, sure = 8) { return [...real().map(b => [(b === got ? 0 : gap(b, x, y)) - weight(b) * 4 - (b === got ? sure : 0), b]), ...(got && !real().includes(got) ? [[-sure, got]] : [])].filter(q => q[0] <= 0).sort((p, q) => p[0] - q[0])[0]?.[1]; } // got = ตึกที่นิ้วโดนตรง ๆ ได้แต้มต่อ
  function pick(e) { if (C.find) return shutFind(true);
    const on = tags.find(g => g.e.onclick && g.e.style.visibility !== 'hidden' && (q => e.clientX >= q.left - 4 && e.clientX <= q.right + 4 && e.clientY >= q.top - 4 && e.clientY <= q.bottom + 4)(g.e.getBoundingClientRect())); if (on) { if (!on.b || C.b || C.nav) return on.e.click(); return enter(wanted(e.clientX, e.clientY, A().bld(on.b), 18).id); } if (mode() === 'route' && !C.nav) return; // ป้ายไม่รับนิ้วเอง ลากผ่านป้ายจึงเลื่อนแผนที่ได้
    const r = $('c3').getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const hit = ray.intersectObjects(root.children, false).find(h => h.object.visible && (h.object.userData.b || h.object.userData.cap) && h.point.y <= (cuts.get(h.object.userData.b)?.y ?? 9e3) + (h.object.userData.room ? 9 : .2)); const free = !C.b && !C.nav; if (!hit && !free) { if (C.b) leave(); return; }
    const u = hit?.object.userData || {}, first = hit && A().bld(u.b || u.cap), b = free && !(u.room && orbit.d < NEAR) ? wanted(e.clientX, e.clientY, first) : first; if (!b) return; if (b.context) return A().tip(L(`${b.short_th} ยังไม่มีแผนที่ในแอป`, `No map of ${b.short_en} yet`), 2600);
    if (C.nav) return peek(b);
    if (u.room && (C.b === b.id || orbit.d < NEAR)) { const k = spots(b, u.room).map(k => [Math.hypot(...Floors.inset(k).map((v, i) => v - [hit.point.x, hit.point.z][i])), k.id]).sort((a, c) => a[0] - c[0])[0]; if (k && k[0] < 3.2) return choose(k[1]); } // แตะที่ห้องได้เลย
    if (C.b !== b.id) enter(b.id, u.room); }

  /* ---------- วาดทุกเฟรมเฉพาะตอนเห็น ---------- */
  let last = '', clock = 0;
  function frame(t) {
    loop = 0; const c = $('c3'); if ($('campus').hidden || c.hidden) return; const w = c.clientWidth, h = c.clientHeight, pr = ren.getPixelRatio();
    if (c.width !== Math.floor(w * pr) || c.height !== Math.floor(h * pr)) { ren.setSize(w, h, false); if (!C.moved && !C.find) view(true); }
    const dt = Math.min(.2, (t - (clock || t)) / 1000); clock = t; if (slide(dt)) last = ''; walk(dt);
    if (goal) { goal.t0 ||= t; goal.k = Math.min(1, (t - goal.t0 + 8) / goal.ms); const k = 1 - Math.pow(1 - goal.k, 3); for (const q in orbit) orbit[q] = goal.a[q] + (goal.b[q] - goal.a[q]) * k; if (goal.k === 1) goal = null; }
    place(orbit); if (dots.length) { const L = path.userData.len, S = path.userData.at; dots.forEach((o, i) => { o.position.copy(S(((still.matches ? 0 : t * .014) + i * L / dots.length) % L)); o.visible = path.userData.h == null || Math.abs(o.position.y - path.userData.h) < 1.4; }); } const now = Object.values(orbit).map(v => v.toFixed(4)).join() + w + h + night; if (now === last && !dots.length) return void (cancelAnimationFrame(loop), loop = requestAnimationFrame(frame)); last = now; ren.render(scene, cam); // นิ่งแล้วไม่วาดซ้ำ ประหยัดแบตเตอรี่
    const v = new THREE.Vector3(), used = [], box0 = c.getBoundingClientRect(); for (const id of ['cTop', 'cSheet', 'cPop', 'cCtl', 'cLvl', 'cMode', 'cAutoBox', 'xTop', 'xHere', 'xDock', 'nTop', 'nFoot']) if (!$(id).hidden && $(id).offsetWidth) { const q = $(id).getBoundingClientRect(); used.push([q.left - box0.left - 6, q.top - box0.top - 6, q.right - box0.left + 6, q.bottom - box0.top + 6]); }
    for (const g of tags) {
      if (g.near && orbit.d > g.near) { g.e.style.visibility = 'hidden'; continue; }
      let half, th, gx, gy, r, hit; g.box ||= (g.b && g.e.querySelector('small') ? [true, false] : [false]).map(m => { g.e.classList.toggle('mini', m); return [g.e.offsetWidth, g.e.offsetHeight, m]; });
      half = g.box[0][0] / 2; th = g.box[0][1]; // ป้ายตึกจองที่ด้วยชื่ออย่างเดียวก่อน ที่เหลือพอจึงเติมคำอธิบายหลังวางครบทุกป้าย
      const at = y => [gx - half - 2, y - th - 2, gx + half + 2, y + 2], bad = r => r[0] < 2 || r[2] > w - 2 || used.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
      for (const p of g.alts || [g.p]) { // ป้ายเลขชั้นเลื่อนไปตามเส้นได้จนกว่าจะไม่ทับป้ายอื่น
        v.copy(p).project(cam); gx = (v.x + 1) / 2 * w; gy = (1 - v.y) / 2 * h; if (!g.end && gx > -half && gx < w + half) gx = lim(gx, half + 8, w - half - 8); // ธงกับจุดเริ่มอยู่ตรงจุดจริงเสมอ เลื่อนเฉพาะป้าย ป้ายริมจอขยับเข้ามาให้อ่านครบ
        if (g.alts) gy += th / 2; r = at(gy); if (g.end) { const k = lim(gx, half + 8, w - half - 8) - gx; r[0] += Math.min(0, k); r[2] += Math.max(0, k); } hit = g.end ? r[2] < 0 || r[0] > w : bad(r); if (!hit) break;
      }
      g.e.style.visibility = hit ? 'hidden' : ''; if (!hit && !g.me) used.push(r); g.spot = !hit && g.box.length > 1 && [r, gx, gy]; if (g.end) g.now = !hit && [gx, gy];
      g.e.style.transform = `translate(${gx.toFixed(1)}px,${gy.toFixed(1)}px) translate(-50%,-100%)`;
    }
    { const E = tags.filter(g => g.end).map(g => [g, g.lb ??= g.e.querySelector('.lb')]).filter(q => q[1]).map(([g, l]) => { g.lw ||= [l.offsetWidth, l.offsetHeight, g.e.offsetHeight]; return { g, l, x: g.now[0], y: g.now[1] - g.lw[2], w: g.lw[0], h: g.lw[1] }; }), move = (q, d) => { d = q.g.now ? lim(q.x + d, q.w / 2 + 6, w - q.w / 2 - 6) - q.x : 0; if (q.g.dx !== d) { q.g.dx = d; q.l.style.transform = d ? `translateX(${d.toFixed(1)}px)` : ''; } }; // ป้ายต้นทางกับปลายทางอยู่ใกล้กัน ขยับออกข้างละครึ่ง
      if (E.length === 2 && E[0].g.now && E[1].g.now && Math.max(E[0].y, E[1].y) < Math.min(E[0].y + E[0].h, E[1].y + E[1].h)) { const [a, b] = E[0].x <= E[1].x ? E : [E[1], E[0]], over = a.x + a.w / 2 + 5 - (b.x - b.w / 2); move(a, over > 0 ? -over / 2 : 0); const left = over > 0 ? a.x + a.g.dx + a.w / 2 + 5 - (b.x - b.w / 2) : 0; move(b, left > 0 ? left : 0); } else E.forEach(q => move(q, 0)); }
    for (const g of tags) if (g.spot) { const [r, gx, gy] = g.spot, [fw, fh] = g.box[1], q = [gx - fw / 2 - 2, gy - fh - 2, gx + fw / 2 + 2, gy + 2], mini = q[0] < 2 || q[2] > w - 2 || used.some(o => o !== r && q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]); if (!mini) used[used.indexOf(r)] = q; if (g.mini !== mini) { g.mini = mini; g.e.classList.toggle('mini', mini); } }
    cancelAnimationFrame(loop); loop = requestAnimationFrame(frame);
  }
  const wake = () => { last = ''; if (!loop) loop = requestAnimationFrame(frame); };

  /* ---------- เส้นทางบนฉาก ---------- */
  const spot = k => new THREE.Vector3(k.x, lvl(A().bld(k.building), k.floor) + .9, k.y);
  function drawOther(way, thin) { // อีกทางหนึ่ง เส้นเทาบางใต้เส้นหลัก แตะป้ายเพื่อเลือก
    const P = [way.path[0].from, ...way.path.map(x => x.to)].map(id => spot(n(id))), ball = new THREE.SphereGeometry(1, 10, 8), segs = path.userData.segs, main = path.userData.pts;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = a.distanceTo(b); if (L < .1) continue; const seg = { y: Math.min(a.y, b.y), y1: Math.max(a.y, b.y), m: [], soft: true };
      for (const [r, c, o] of [[thin ? .74 : 1.3, '#ffffff', 16], [thin ? .44 : .8, '#6b6272', 17]]) { const m = new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, fog: false }), g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), m); g.position.copy(a).add(b).multiplyScalar(.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.renderOrder = o; path.add(g); for (const q of [a, b]) { const e = new THREE.Mesh(ball, m); e.scale.setScalar(r); e.position.copy(q); e.renderOrder = o; path.add(e); } seg.m.push(m); } segs.push(seg); }
    const far = p => Math.min(...main.slice(1).map((b, i) => new THREE.Line3(main[i], b).closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p))), mid = P.slice(1).flatMap((b, i) => [.25, .5, .75, 1].map(t => P[i].clone().lerp(b, t))).map(p => [far(p), p]).sort((a, b) => b[0] - a[0]); // ป้ายอยู่ตรงที่ห่างจากเส้นหลักที่สุด
    path.userData.other = P; path.userData.fork = mid.slice(0, 40).flatMap(([d, q]) => d > 3 ? [q, q.clone().setY(q.y - 7)] : []);
  }
  function drawPath(steps, thin) { // thin = ดูในอาคาร เส้นต้องแคบกว่าทางเดิน
    path.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); path.clear(); dots = []; if (!steps) return;
    const at = k => new THREE.Vector3(k.x, lvl(A().bld(k.building), k.floor) + .9, k.y), P = [at(n(steps[0].from))], cut = [0], mark = [], lv = [], [r0, r1] = thin ? [.92, .58] : [1.55, 1];
    const add = (b, f) => { const L = b.distanceTo(P[P.length - 1]); if (L > .1) { P.push(b); cut.push(cut[cut.length - 1] + L); lv.push(f); } };
    for (const s of steps) { // เลขชั้นเปลี่ยนกลางทางได้ (ทางเชื่อมสองตึกที่นับชั้นไม่ตรงกัน) จึงแบ่งสีตรงจุดนั้น
      let k = n(s.from); for (const e of s.edges || []) { const q = n(e.from === k.id ? e.to : e.from); if (q.floor !== k.floor) { const a = at(k), b = at(q); if (e.distance_m > 6) add(a.clone().lerp(b, .5), k.floor); else add(a, k.floor); k = { ...q, floor: q.floor }; } else k = q; }
      add(at(n(s.to)), n(s.to).floor); mark.push(cut[cut.length - 1]); }
    const segs = [], ball = new THREE.SphereGeometry(1, 12, 10); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = a.distanceTo(b), seg = { y: Math.min(a.y, b.y), y1: Math.max(a.y, b.y), m: [] }; for (const [r, c, o] of [[r0, '#ffffff', 20], [r1, A().ftone(lv[i - 1]), 21]]) { const m = new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, fog: false }), g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 10), m); g.position.copy(a).add(b).multiplyScalar(.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.renderOrder = o; path.add(g); for (const q of [a, b]) { const e = new THREE.Mesh(ball, m); e.scale.setScalar(r); e.position.copy(q); e.renderOrder = o; path.add(e); } seg.m.push(m); } segs.push(seg); }
    const L = cut[cut.length - 1]; path.userData = { len: L, mark, lv, cut, segs, h: null, pts: P, at: d => { let i = 1; while (i < cut.length - 1 && cut[i] < d) i++; return P[i - 1].clone().lerp(P[i], Math.max(0, Math.min(1, (d - cut[i - 1]) / (cut[i] - cut[i - 1] || 1)))); } };
    for (let i = 0; i < Math.max(3, Math.round(L / 14)); i++) { const o = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, fog: false })); o.scale.setScalar(thin ? .5 : .85); o.renderOrder = 23; path.add(o); dots.push(o); }
    return P;
  }
  function tint(h) { path.userData.h = h == null ? null : h + .9; for (const s of path.userData.segs || []) { const on = h == null || s.y - .9 < h + 1.2 && s.y1 - .9 > h - 1.2, top = s.soft ? .8 : 1; const up = s.y1 - s.y > 1, k = !C.nav || h == null ? on ? 1 : .22 : up ? C.nav.st[C.nav.i]?.kind === 'walk' ? 0 : .75 : on ? 1 : 0; s.m.forEach(m => { m.opacity = k * top; m.visible = k > 0; }); } } // เส้นของชั้นอื่นจางลง
  // วงกลมน้ำเงิน = คุณอยู่ตรงนี้  ธงแดง = ที่ที่จะไป  ธงตาหมากรุก = เส้นชัยตอนนำทาง
  const FLAG = done => `<svg class="flag" viewBox="0 0 72 54" aria-hidden="true"><ellipse cx="36" cy="50.500" rx="8" ry="3" fill="rgba(20,6,26,.35)"/><path d="M36 50V5" stroke="#2d1736" stroke-width="5" stroke-linecap="round"/><path d="M36 50V5" stroke="#fff" stroke-width="2" stroke-linecap="round"/><g class="cloth">${done ? `<path d="M37.500 6h30v21h-30z" fill="#fff" stroke="#1c1022" stroke-width="2"/><path d="M37.500 6h7.500v7h-7.500zM52.500 6h7.500v7h-7.500zM45 13h7.500v7H45zM60 13h7.500v7H60zM37.500 20h7.500v7h-7.500zM52.500 20h7.500v7h-7.500z" fill="#1c1022"/>` : '<path d="M37.500 5.500c7-3 13 4 28 0-3.500 4-3.500 13 0 18-13 4-20-3-28 .5z" fill="#e0162b" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'}</g></svg>`;
  const flagAt = (id, p, done) => { const g = tag(`<span class="lb"><b>${esc(A().sh(n(id)))}</b><small>${esc(A().full(n(id)).replace(/\s*\([^)]*\)$/, ''))}</small></span>${FLAG(done)}`, p, 'end goal', null); g.e.setAttribute('aria-label', L('จุดหมาย', 'Destination')); return g; };
  const meAt = (p, text) => { const g = tag(`${text ? `<span class="lb"><b>${esc(text)}</b></span>` : ''}<i class="dot"></i>`, p, 'end me', null); g.me = !text; return g; };
  function tag(html, p, cls, click) { const e = document.createElement(click ? 'button' : 'div'); e.className = 'tag3 ' + cls; e.innerHTML = html; if (click) e.onclick = click; $('c3tags').append(e); tags.push({ e, p, end: cls.startsWith('end'), far: cls === 'far', rank: 0 }); return tags[tags.length - 1]; }

  /* ---------- หน้าจอ ---------- */
  const ways = () => C.from && C.to ? A().ways(C.from, C.to) : [], chosen = () => { const l = ways(), k = [C.from, C.to, A().S.wheel].join(); if (C.wayOf !== k) { C.wayOf = k; C.way = 0; } return l[C.way = Math.min(C.way, l.length - 1)] || (C.way = 0, null); };
  const steps = () => chosen()?.st || null, outside = s => { const l = [...new Set(s.flatMap(x => (x.edges || []).flatMap(e => [n(e.from).building, n(e.to).building])))]; return l.length > 1 || l.some(id => A().bld(id).walkway || A().bld(id).hidden); }; // ทางเดินนอกตึกไม่มีชั้นให้เปิดดู
  const NEAR = 170, mode = () => C.pick ? C.b ? 'floor' : 'all' : 'route', other = () => C.pick === 'from' ? 'to' : 'from', ui = () => C.nav ? 'nav' : C.find ? 'find' : !C.pick ? 'route' : C.to ? 'where' : 'home';
  const what = b => L(b.note_th, b.note_en) || A().nm(b).replace(/^(อาคาร|Building) \S+?,? /, '');
  const label = id => { const k = n(id); return `${esc(A().tie(A().nm(k)))}<small>${esc(A().tie(A().full(k)))}</small>`; };
  function view(now) { // จัดมุมกล้องตามโหมด
    if (!ren || $('c3').hidden) return; C.moved = false; const wide = innerWidth >= 860, around = (x, z, w, d, y0, y1) => [[x, z], [x + w, z], [x, z + d], [x + w, z + d]].flatMap(([a, c]) => [y0, y1].map(y => new THREE.Vector3(a, y, c)));
    const footprint = (b, f) => { const P = Floors.plates(b, f), x = Math.min(...P.map(p => p[0])), z = Math.min(...P.map(p => p[1])); return [x, z, Math.max(...P.map(p => p[0] + p[2])) - x, Math.max(...P.map(p => p[1] + p[3])) - z]; };
    if (C.b && A().bld(C.b).solid) { const b = A().bld(C.b); return fly(frameOn(around(...footprint(b, 1), 0, lvl(b, 2)), .62, .5), now); } // ตึกที่ไม่มีแปลนข้างใน โชว์หน้าตึกแทน ไม่เปิดหลังคา
    if (C.b) { const b = A().bld(C.b), y = lvl(b, C.f || 1); return fly(frameOn(around(...footprint(b, C.f || 1), y, y + 3), baseYaw(), 1), now); }
    if (C.nav) return navView(now, around, footprint);
    if (mode() === 'route' && path.userData.pts) { const P = [...path.userData.pts, ...(C.solo ? [] : path.userData.other || [])], T = path.userData.pts, box = new THREE.Box3().setFromPoints(P).getSize(new THREE.Vector3()), rise = C.solo ? 3 : Math.max(10, Math.hypot(box.x, box.z) * .7); /* เผื่อความสูงป้ายปลายทางและต้นทาง ไม่ให้แถบบนบัง */ return fly(frameOn([...P, ...[T[0], T[T.length - 1]].map(p => p.clone().setY(p.y + rise)), ...P.map(p => p.clone().setY(p.y + (C.solo ? 3 : 10))), ...(C.solo ? around(...footprint(focus().b, focus().f), focus().h, focus().h) : [])], wide ? -.42 : -.98, C.solo ? 1 : .8, C.solo ? 0 : 130), now); }
    const o = C.pick && C[other()] && n(C[other()]); // รู้ปลายทางหรือจุดที่ยืนแล้ว พาแผนที่ไปตรงนั้น
    if (o) { const g = 34, h = A().bld(o.building).walkway ? 6 : roofOf(A().bld(o.building)) + 12; return fly(frameOn(around(o.x - g, o.y - g, g * 2, g * 2, 0, h), baseYaw(), .88), now); }
    if (mode() !== 'route') fly(frameOn(pts, baseYaw(), wide ? .72 : C.inside ? 1.02 : .88), now);
  }
  const asks = k => k === 'from' ? L('คุณอยู่ที่ไหน', 'Where are you?') : L('คุณจะไปที่ไหน', 'Where to?');
  function modes() {
    const w0 = A().S.wheel, no = w => w === w0 || A().can(C.from, C.to, w) ? '' : ` ${L('ไม่มีทาง', 'no route')}`;
    $('mWalk').innerHTML = `${A().ic('walk')}<span>${L('เดิน', 'Walk')}${no(false)}</span>`; $('mWheel').innerHTML = `${A().ic('wheel')}<span>${L('รถเข็น', 'Chair')}${no(true)}</span>`; $('mWalk').setAttribute('aria-pressed', !w0); $('mWheel').setAttribute('aria-pressed', w0);
  }

  /* ---------- ให้เลือกได้ 2 ทาง ---------- */
  const mins = st => `${Route.minutes(st, A().speed())}\u00a0${L('นาที', 'min')}`, bare = t => t.replace(/^the /, '');
  function rideName(x) { const k = n(x.from), b = A().bld(k.building), at = A().sh(b), nm = bare(A().sh(k)), Up = nm[0].toUpperCase() + nm.slice(1); if (x.e.kind === 'lift') return L(`ลิฟต์${Route.tower(at)}`, `${at} lift`); return b.hidden || b.walkway || nm.includes(at) ? Up : /^(บันได|stairs)$/.test(nm) ? L(`บันได${Route.tower(at)}`, `${at} stairs`) : L(`${nm} ${at}`, `${Up}, ${at}`); }
  function about(w, o) { // บอกสิ่งที่ทำให้ทางนี้ต่างจากอีกทาง: ขึ้นลงตรงไหน ถ้าเหมือนกันจึงบอกว่าผ่านอะไร
    const ride = p => p.filter(x => x.e.kind !== 'walk'), names = p => [...new Set(ride(p).map(rideName))], mine = names(w.path), out = [mine.join(L(' แล้ว', ', then '))];
    if (o && mine.join() === names(o.path).join()) { const seen = new Set(o.path.flatMap(x => [x.from, x.to])), went = new Set([...seen].map(id => n(id).building)), sum = {}; for (const x of w.path) if (x.e.kind === 'walk' && !seen.has(x.to)) { const b = n(x.to).building; sum[b] = (sum[b] || 0) + x.e.distance_m; }
      const b = Object.keys(sum).filter(b => !went.has(b)).sort((a, c) => sum[c] - sum[a])[0], ks = w.path.map(x => n(x.to)).filter(k => !seen.has(k.id) && A().sh(k)), k = ks.find(k => k.type === 'poi') || ks[ks.length >> 1], d = Route.total(w.st) - Route.total(o.st);
      const nm = b ? Route.tower(A().sh(A().bld(b))) : k && bare(A().sh(k)); out.push(nm ? L(/^[ก-๙]/.test(nm) ? 'ผ่าน' : 'ผ่าน ', 'Past ') + nm : d < 0 ? L(`สั้นกว่า ${-d}\u00a0เมตร`, `${-d}\u00a0m shorter`) : L(`ไกลกว่า ${d}\u00a0เมตร`, `${d}\u00a0m longer`)); }
    const up = w.st.reduce((s, x) => s + (x.step || 0), 0); if (w.path.some(x => x.e.sun)) out.push(L('กลางแจ้ง แดดร้อน', 'Outdoors, no shade')); if (up) out.push(L(`มีบันได\u00a0${up}\u00a0ขั้น`, `${up} steps`)); if (!mine.length && !o) out.push(up ? '' : L('ไม่ผ่านบันได', 'No stairs'));
    const k = ride(w.path); return [k.some(x => x.e.kind === 'stairs') || up ? 'stairs' : k.length ? 'lift' : 'walk', out.filter(Boolean).join(' ')];
  }
  function wayList() { const l = ways(); $('cWays').hidden = !l.length; $('cWays').classList.toggle('one', l.length === 1);
    $('cWays').innerHTML = l.map((w, i) => { const [ic, t] = about(w, l[1 - i]), row = `${l.length > 1 ? `<i class="no">${i + 1}</i>` : ''}<span class="t"><b>${mins(w.st)}</b> <span>${Route.total(w.st)}\u00a0${L('เมตร', 'm')}</span>${l.length > 1 && !i ? `<em>${L('แนะนำ', 'Best')}</em>` : ''}</span><small>${A().ic(ic)}<span>${esc(A().tie(t))}</span></small>`; return l.length > 1 ? `<button data-way="${i}" aria-pressed="${i === C.way}">${row}<i class="ck">${A().ic('check')}</i></button>` : `<div>${row}</div>`; }).join(''); }
  function setWay(i) { if (C.way === i || !ways()[i]) return; C.way = i; render(false, C.moved); A().speak(`${L('เลือกทาง', 'Way')} ${i + 1} ${mins(steps())}`); $('cWays').querySelector(`[data-way="${i}"]`)?.focus({ preventScroll: true }); }

  function chrome(u) { // แถบบน แถบล่าง และช่องพิมพ์ ตามขั้นที่อยู่
    const S = A().S;
    for (const [k, el] of [['from', 'cFrom'], ['to', 'cTo']]) {
      const typing = C.find && C.pick === k, q = $('cq' + el.slice(1)), was = C[k] && A().nm(n(C[k]));
      $(el).classList.toggle('on', C.pick === k); $(el).classList.toggle('typing', typing); $(el).classList.toggle('has', !!C[k]); $(el).classList.toggle('text', !!q.value); $(el + 'T').innerHTML = C[k] ? label(C[k]) : '';
      q.placeholder = typing && was ? was : asks(k); q.setAttribute('aria-label', was ? `${asks(k)} ${was}` : asks(k));
    }
    $('campus').dataset.ui = u; $('xAskT').textContent = asks(C.pick || 'to');
    const here = u === 'home' && C.from && n(C.from); $('xHere').hidden = !here; if (here) $('hereT').innerHTML = `${L('คุณอยู่ที่', 'You are at')}<b>${esc(A().nm(here))}</b>`;
    const past = u === 'home' ? A().recent().filter(x => x.id !== C.from).slice(0, 3) : []; $('recent').hidden = !past.length; // ห้องที่ไปล่าสุด อยู่ในเครื่องนี้เท่านั้น ลบเองใน 7 วัน
    $('recentList').innerHTML = past.map(x => `<button data-pick="${x.id}">${A().ic('clock')}<span>${esc(A().sh(n(x.id)))}</span></button>`).join('') + (past.length ? `<button id="recentClear" aria-label="${L('ล้างที่ไปล่าสุด', 'Clear recent places')}">${A().ic('close')}</button>` : '');
    const gps = window.Gps?.on && !dead; $('gpsGo').hidden = !gps || u !== 'where' || !!C.gps; $('gpsBox').hidden = !C.gps || u !== 'where'; $('xHint').hidden = !!C.gps; if (u !== 'where' && C.gps) gpsOff(true);
    if (u === 'route') modes(); side();
  }
  /* ---------- หาจุดที่ยืนด้วย GPS ---------- */
  function gpsOff(quiet) { window.Gps?.cancel(); C.gps = null; if (halo) { root?.remove(halo); halo = null; } $('gpsBox').hidden = true; if (!quiet) render(false, true); }
  let halo = null; function gpsRing() { // วงฟ้า = บริเวณที่น่าจะอยู่ตามความคลาดเคลื่อนของ GPS
    if (halo) { root.remove(halo); halo = null; } const p = C.gps?.p; if (!p || dead) return; const r = Math.max(6, Math.min(60, p.acc)), m = o => new THREE.MeshBasicMaterial({ color: '#1f7fd6', transparent: true, depthTest: false, fog: false, ...o }); halo = new THREE.Group(); const a = new THREE.Mesh(new THREE.CircleGeometry(r, 48), m({ opacity: .2 })), b = new THREE.Mesh(new THREE.RingGeometry(r - .9, r, 64), m({ opacity: .95 })), c = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), m({ color: '#ffffff' })), d = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), m({})); [a, b, c, d].forEach((o, i) => { o.renderOrder = 30 + i; o.rotation.x = -Math.PI / 2; halo.add(o); }); halo.position.set(p.x, .6, p.y); root.add(halo); wake();
  }
  function gpsSay(t, s, ids = []) { $('gpsT').textContent = t; $('gpsS').textContent = s; $('gpsL').innerHTML = ids.map(({ n: k, d }) => `<button data-pick="${k.id}">${A().ic(k.icon || k.type)}<b>${esc(A().tie(A().nm(k)))}</b><small>${esc(A().tie(A().full(k)))} ${L(`ห่างราว\u00a0${Math.max(1, Math.round(d))}\u00a0เมตร`, `about ${Math.max(1, Math.round(d))}\u00a0m`)}</small></button>`).join(''); }
  async function gpsFind() {
    const my = C.gps = { p: null }; $('gpsBox').classList.add('find'); gpsSay(L('กำลังหาตำแหน่ง', 'Finding you'), L('ถือมือถือนิ่ง ๆ ถ้าอยู่ริมหน้าต่างหรือกลางแจ้งจะแม่นกว่า', 'Hold still. It works better outdoors or by a window.')); render(false, true);
    try { const p = await Gps.find(q => { if (C.gps === my) $('gpsS').textContent = L(`ตอนนี้คลาดได้ราว ${Math.round(q.acc)} เมตร`, `Within about ${Math.round(q.acc)} m so far`); }); if (C.gps !== my) return; my.p = p; const r = Gps.near(p); $('gpsBox').classList.remove('find');
      if (r.out) { gpsSay(L('ดูเหมือนคุณอยู่นอกโรงพยาบาล', 'You seem to be outside the hospital'), L('เข้ามาในเขตโรงพยาบาลก่อน หรือเลือกจุดเริ่มจากแผนที่', 'Come closer first, or choose a start on the map.')); my.p = null; }
      else { gpsSay(L('คุณอยู่ใกล้จุดไหน', 'Which one are you near?'), L(`GPS คลาดได้ราว ${Math.round(p.acc)} เมตร และบอกชั้นไม่ได้ ถ้าอยู่ชั้นบน แตะตึกบนแผนที่แทน`, `GPS is within about ${Math.round(p.acc)} m and cannot tell the floor. If you are upstairs, tap the building instead.`), r.list); gpsRing(); }
    } catch (why) { if (C.gps !== my || why === 'stop') return; $('gpsBox').classList.remove('find'); gpsSay(L('หาตำแหน่งไม่ได้', 'Could not find you'), why === 'denied' ? L('ยังไม่ได้อนุญาตให้ใช้ตำแหน่ง เปิดสิทธิ์ตำแหน่งของเว็บนี้ก่อน หรือสแกนป้าย QR', 'Location is not allowed. Turn it on for this site, or scan a QR sign.') : why === 'none' ? L('หน้านี้ใช้ GPS ไม่ได้ ลองสแกนป้าย QR หรือแตะบนแผนที่', 'GPS is not available here. Scan a QR sign or tap the map.') : L('ไม่มีสัญญาณ GPS ตรงนี้ ลองสแกนป้าย QR หรือแตะบนแผนที่', 'No GPS signal here. Scan a QR sign or tap the map.')); }
    render(false, true); if (my.p) { const p = my.p, g = Math.max(26, Math.min(60, p.acc * 1.6)); requestAnimationFrame(() => requestAnimationFrame(() => { if (C.gps !== my) return; gpsRing(); C.moved = true; fly(frameOn([[-g, -g], [g, -g], [-g, g], [g, g]].map(([a, b]) => new THREE.Vector3(p.x + a, 0, p.y + b)), baseYaw(), 1.02), false, 700); wake(); })); } $('gpsL').querySelector('button')?.focus({ preventScroll: true });
  }
  // ปุ่มสลับ นอกอาคาร/ในอาคาร และปุ่มเลือกชั้น ที่เดียวกันทุกขั้น
  function side() {
    const N = C.nav, can = !dead && !C.b && (N || C.pick && !C.find), on = N ? N.inside : C.inside, row = $(ui() === 'home' ? 'xLabs' : 'cLeft'), seg = $('cMode'); if (seg.parentNode !== row) { if (row.id === 'xLabs') row.prepend(seg); else row.append(seg); } seg.hidden = $('cLeft').hidden = !can; if (!can) return;
    $('cAutoBox').hidden = !N; if (N) { $('cAuto').setAttribute('aria-pressed', N.auto); $('cHand').setAttribute('aria-pressed', !N.auto); }
    $('cOutM').setAttribute('aria-pressed', !on); $('cInM').setAttribute('aria-pressed', !!on);
    const F = N && on ? focus() : null, list = !on ? [] : N ? F.b ? A().floorsOf(F.b) : [] : Array.from({ length: Math.max(...real().map(b => b.floors)) }, (_, i) => i + 1), at = N ? F?.f : C.F;
    $('cLvl').hidden = list.length < 2; $('cLvl').innerHTML = `<small>${L('ชั้น', 'Floor')}</small>` + list.reverse().map(f => `<button data-l="${f}" style="--f:${A().ftone(f)}" aria-pressed="${f === at}" aria-label="${A().fl(f)}">${f}</button>`).join('');
  }
  // ชื่อห้องของชั้นที่เปิดดูอยู่ near = แสดงเมื่อซูมใกล้พอ
  const spots = (b, f) => { const seen = new Set(); return A().map.nodes.filter(k => k.building === b.id && k.floor === f && !k.gone && !k.hub && (!k.up || k.up === f) && ['poi', 'lift', 'stairs', 'entry'].includes(k.type) && !(C.pick === 'to' && k.type !== 'poi') && !seen.has(A().sh(k)) && seen.add(A().sh(k))); };
  function names(b, f, near, tap) { const y = lvl(b, f) + 2.2; for (const h of b.halls?.[f] || []) if (h[4]) Object.assign(tag(`<b>${esc(L(h[4], h[5]))}</b>`, new THREE.Vector3(h[0] + h[2] / 2, y - 1, h[6] ?? h[1] + h[3] / 2), 'rm hall', null), { rank: 2.4, near }); for (const k of spots(b, f)) { const [x, z] = Floors.inset(k), go = tap && !(C.pick === 'to' && k.type !== 'poi'); Object.assign(tag(`${A().ic(k.icon || k.type)}<b>${esc(A().sh(k))}</b>`, new THREE.Vector3(x, y, z), 'rm', go ? () => choose(k.id) : null), { rank: k.type === 'poi' ? 2.5 : 2.7, near }); } }
  // ป้ายเลขชั้นบนเส้นทาง สีเดียวกับเส้น หนึ่งป้ายต่อหนึ่งช่วงชั้น วางกลางท่อนที่ยาวที่สุด
  function floorTags() {
    const { pts: P, lv, cut } = path.userData; if (new Set(lv).size < 2) return;
    for (let i = 0; i < lv.length;) { let j = i; const len = k => (Math.abs(P[k].y - P[k + 1].y) < 1 ? 1e3 : 0) + cut[k + 1] - cut[k], seg = []; while (j < lv.length && lv[j] === lv[i]) seg.push(j++); seg.sort((a, b) => len(b) - len(a));
      const g = tag(`<em class="lv" style="--f:${A().ftone(lv[i])}">${L('ชั้น', 'Floor')} ${lv[i]}</em>`, P[seg[0]], 'floor', null); g.rank = .1; g.alts = [0, -5, 6, -9].flatMap(up => seg.flatMap(k => [.5, .3, .7, .1, .9].map(t => { const p = P[k].clone().lerp(P[k + 1], t); return p.setY(p.y + up); }))); i = j; }
  }
  function labels() { // ป้ายชื่อทั้งหมดบนแผนที่ มีแค่ชื่อตึกกับชื่อห้อง ไม่มีประตู
    tags = []; $('c3tags').replaceChildren(); const N = C.nav, on = opened(), F = on && (N || C.b || mode() === 'route') ? focus() : null, set = C.pick && C[other()] && n(C[other()]), way = N || mode() === 'route' ? onWay() : null, P = path.userData.pts;
    if (set) { const b = A().bld(set.building), p = new THREE.Vector3(set.x, b.walkway ? 1 : roofOf(b), set.y); C.pick === 'from' ? flagAt(set.id, p) : meAt(p, L('คุณอยู่ที่นี่', 'You are here')); }
    if (N) { flagAt(C.to, P[P.length - 1].clone(), true); N.me = meAt(ride()); }
    else if (way && P) { meAt(P[0].clone(), A().sh(n(C.from))); flagAt(C.to, P[P.length - 1].clone()); }
    if (way && P && !F) floorTags();
    if (!N && way && path.userData.fork?.length) { const o = 1 - C.way, w = ways()[o], g = tag(`<b>${L('ทาง', 'Way')} ${o + 1}</b><small>${mins(w.st)}</small>`, path.userData.fork[0], 'way2', () => setWay(o)); g.rank = .2; g.alts = path.userData.fork; }
    for (const b of real()) { if (b.id === set?.building || F && b === F.b || N && !on && !N.over && way.has(b.id)) continue; // ไม่ให้ชื่อตึกทับเส้นทาง
      const [x, z, w, d] = b.plates['*'][0], c = cuts.get(b.id), y = c && c.to < tall(b) ? c.to + 4 : tall(b) + 9; tag(`<b>${esc(A().sh(b))}</b>${way ? '' : `<small>${esc(what(b))}</small>`}`, new THREE.Vector3(x + w / 2, y, z + d / 2), 'bld', way && !N ? null : () => N ? peek(b) : enter(b.id)).rank = way ? way.has(b.id) ? 2 : 5 : 3 - weight(b) * .3; tags[tags.length - 1].b = b.id; }
    if (!way) for (const b of A().map.buildings.filter(b => b.context && !b.future && !b.quiet)) { const [x, z, w, d] = b.plates['*'][0]; tag(`<b>${esc(A().sh(b))}</b>`, new THREE.Vector3(x + w / 2, tall(b) + 2, z + d / 2), 'far', null).rank = 6; }
    if (F?.b && !F.b.solid) names(F.b, F.f, 0, !!C.b); else if (on && !N && C.inside) for (const b of real()) if (C.F <= b.floors) names(b, C.F, NEAR, true);
    tags.sort((a, b) => a.rank - b.rank); // ป้ายสำคัญจองที่ก่อน ที่เหลือโผล่เมื่อซูมเข้า
  }
  function render(now, keep) {
    if (!dead) { init(); if (!dead && night !== isDark()) build(); }
    const m = mode(), u = ui(), S = A().S, st = m === 'route' ? steps() : null, out = st && outside(st); C.solo = !!st && !out; if (C.b) { const l = inside(A().bld(C.b)); if (!l.some(x => x[0] === C.f)) C.f = l[0]?.[0] ?? 1; } chrome(u);
    const flat = dead && m === 'route', sheet = m === 'route' && !C.nav || dead && m === 'all' && !C.find;
    $('campus').classList.toggle('flat', dead); $('campus').classList.toggle('dead', dead); $('campus').classList.toggle('finding', C.find); $('c3').hidden = $('c3tags').hidden = dead; $('nTop').hidden = $('nFoot').hidden = !C.nav; $('c2').hidden = !flat; $('cSheet').hidden = !sheet; $('cPop').hidden = m !== 'floor';
    $('cTour').hidden = !A().Scene.ok || !A().map.draft || !st?.length || dead;
    $('c3dNav').hidden = !st || dead; $('cGo').hidden = $('cSteps').hidden = !st; $('cNote').hidden = $('cWays').hidden = true; $('cSum').hidden = !!st && m === 'route'; if (st) A().keep(chosen().path);
    $('campus').dataset.mode = m; $('cList').className = m === 'route' ? 'rows' : 'cards'; if (!dead) aim();
    const B = real(), who = C.pick === 'from', gates = A().map.nodes.filter(k => k.type === 'entry' && (A().bld(k.building).walkway || k.gate));
    if (m !== 'route') {
      if (dead) { $('cTitle').textContent = who ? L('ตอนนี้คุณอยู่ตึกไหน', 'Which building are you in?') : L('จะไปตึกไหน', 'Which building are you going to?');
        $('cList').innerHTML = B.map(b => `<button data-b="${b.id}"><i>${b.icon ? A().ic(b.icon) : esc(b.id)}</i><b>${esc(b.icon ? A().sh(b) : what(b))}</b><small>${b.icon ? esc(what(b)) : L(`${b.floors} ชั้น`, b.floors > 1 ? `${b.floors} floors` : '1 floor')}</small></button>`).join('') + gates.map(k => `<button data-pick="${k.id}">${A().ic(k.icon)}<b>${esc(A().nm(k))}</b><small>${L('ด้านนอก', 'Outside')}</small></button>`).join(''); }
      else { drawPath(null); glow(); labels(); }
      if (m === 'floor') popup();
    } else {
      $('cList').innerHTML = ''; if (!dead) { glow(); drawPath(st, opened()); if (st && !C.nav && ways()[1]) drawOther(ways()[1 - C.way], opened()); if (st && opened()) tint(focus().h); if (st) labels(); else { tags = []; $('c3tags').replaceChildren(); } } if (!st) { $('cTitle').textContent = L('ยังไม่มีทางไป ทางที่ใช้ได้ปิดอยู่', 'No route right now'); $('cSub').innerHTML = ''; $('cList').innerHTML = roomSearch.call; }
      else {
        wayList();
        const t = [A().climb(n(C.to)) ? L('ถึงตึกแล้วขึ้นบันได ตึกนี้ไม่มีลิฟต์', 'Then stairs inside. No lift there.') : '', A().notes(C.from, C.to, st)].filter(Boolean).join(' '); $('cNote').hidden = !t; $('cNote').textContent = t;
        if (dead) A().maps($('c2'), A().routeZones(st), { steps: st, at: C.from, dest: C.to });
      }
    }
    requestAnimationFrame(() => { const st = document.documentElement.style; st.setProperty('--ctop', `${topH()}px`); st.setProperty('--csheet', `${$('cSheet').offsetHeight}px`); st.setProperty('--cbot', `${$(u === 'nav' ? 'nFoot' : u === 'route' ? 'cSheet' : 'xDock').offsetHeight + 15}px`); fitFound(); if (!$('c3').hidden) { if (now) slide(9); if (!keep) view(now); controls(goal?.b.d); wake(); } document.body.dataset.ready = 1; });
  }
  // ย้อมสีตึกที่เลือกอยู่ ให้รู้ว่าป๊อปอัปเป็นของตึกไหน
  function glow() { const o = C.pick && C[other()], on = C.b || (C.pick === 'from' && o ? n(o).building : null); root?.traverse(o => { if (o.userData.b && o.material) for (const m of [].concat(o.material)) m.emissive?.set(o.userData.b === on && !opened() ? '#4b1c66' : '#000000'); }); }

  /* ---------- ป๊อปอัปของตึก ---------- */
  const inside = b => { const who = C.pick === 'from', order = { entry: 0, poi: 1, lift: 2, stairs: 3 }; return A().floorsOf(b).map(f => [f, A().map.nodes.filter(k => k.building === b.id && (k.up || k.floor) === f && !k.gone && (k.type === 'poi' && !k.hub || who && k.type in order && k.type !== 'poi')).sort((x, y) => order[x.type] - order[y.type])]).filter(x => x[1].length); };
  function popup() {
    const b = A().bld(C.b), list = inside(b), who = C.pick === 'from', has = $('campus').dataset.pop === b.id + C.pick; $('campus').dataset.pop = b.id + C.pick;
    $('cPopT').textContent = A().tie(A().sh(b)); $('cPopS').textContent = who ? L('คุณอยู่ใกล้ห้องไหน', 'Which room are you near?') : L('จะไปห้องไหน', 'Which room?');
    $('cFr').hidden = list.length < 2; $('cFloors').innerHTML = list.map(([f]) => `<button data-f="${f}" style="--f:${A().ftone(f)}" aria-pressed="${f === C.f}" aria-label="${A().fl(f)}">${f}</button>`).join('');
    if (!has) $('cRooms').innerHTML = list.length ? list.map(([f, r]) => `<section data-f="${f}">${list.length > 1 || b.floors > 1 ? `<h3>${A().fl(f)}${C.from && n(C.from).building === b.id && n(C.from).floor === f && !who ? ` <small>${L('คุณอยู่ชั้นนี้', 'You are on this floor')}</small>` : ''}</h3>` : ''}<div class="rows">${r.map(k => `<button data-pick="${k.id}">${A().ic(k.icon || k.type)}<b>${esc(A().nm(k))}</b></button>`).join('')}</div></section>`).join('') : `<p class="say">${L('ยังไม่มีห้องของตึกนี้ในแอป', 'No rooms in this building yet')}</p>`;
    $('cPlan').setAttribute('aria-pressed', C.plan); $('cPlan').innerHTML = `${A().ic(C.plan ? 'list' : 'layers')}<span>${C.plan ? L('รายชื่อ', 'List') : dead ? L('ผัง', 'Plan') : L('ดูห้อง 3 มิติ', '3D rooms')}</span>`; $('cPlan').hidden = !dead && !!A().bld(C.b)?.solid; $('cRooms').hidden = C.plan; $('cpMap').hidden = !C.plan || !dead; $('cPop').classList.toggle('slim', C.plan && !dead);
    if (C.plan && dead) A().maps($('cpMap'), [{ b: C.b, f: C.f }], { at: C.from && !who ? C.from : null, dest: C.to, tap: true });
    if (!has) $('cRooms').scrollTop = 0; only();
  }
  // กดเลขชั้น = แสดงเฉพาะชั้นนั้น กดซ้ำ = กลับมาแสดงทั้งหมด ความสูงแผ่นคงเดิม ปุ่มจึงอยู่ใต้นิ้วที่เดิม
  function only() {
    const f = C.plan ? null : C.only, R = $('cRooms'); if (f != null && !R.style.minHeight) R.style.minHeight = `${R.offsetHeight}px`; if (f == null) R.style.minHeight = ''; for (const s of R.querySelectorAll('section')) s.hidden = f != null && +s.dataset.f !== f;
    const who = C.pick === 'from'; R.querySelector('.again')?.remove(); if (f != null) R.insertAdjacentHTML('beforeend', `<p class="again">${L(`กดเลข ${f} อีกครั้งเพื่อดูทุกชั้น`, `Press ${f} again to see every floor`)}</p>`); $('cPopS').textContent = f != null ? L(`เฉพาะชั้น ${f}`, `Floor ${f} only`) : who ? L('คุณอยู่ใกล้ห้องไหน', 'Which room are you near?') : L('จะไปห้องไหน', 'Which room?'); mark();
  }
  function tapFloor(f) { if (C.plan) return toFloor(f); const off = C.only === f, was = C.f; C.only = off ? null : f; C.f = f; only(); if (off) return toFloor(f); $('cRooms').scrollTop = 0; if (was !== f) refloor(); }
  const mark = () => { for (const b of $('cFloors').querySelectorAll('button')) { const on = +b.dataset.f === C.f; if (on && !b.classList.contains('at')) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); b.classList.toggle('at', on); b.setAttribute('aria-pressed', C.plan ? on : +b.dataset.f === C.only); } };
  const refloor = () => { if (dead) return; aim(); labels(); requestAnimationFrame(() => { document.documentElement.style.setProperty('--cbot', '14px'); view(); wake(); }); }; // เปลี่ยนชั้นในป๊อปอัป ตึกบนแผนที่เปิดชั้นนั้นตาม
  let hold = 0; // กดเลขชั้นแล้วรายการกำลังเลื่อน อย่าเพิ่งเปลี่ยนเลขตาม
  function toFloor(f) { const was = C.f; C.f = f; if (was !== f) refloor(); if (C.plan) return popup(); mark(); const s = $('cRooms').querySelector(`[data-f="${f}"]`); if (s) { hold = Date.now() + 600; $('cRooms').scrollTo({ top: s.offsetTop, behavior: still.matches ? 'auto' : 'smooth' }); } }

  const blur = () => document.activeElement?.closest?.('#cEnds') && document.activeElement.blur(), wipe = () => { $('cqFrom').value = $('cqTo').value = ''; $('cFound').hidden = true; $('cFound').replaceChildren(); };
  function enter(b, floor) { if (A().bld(b).walkway) return; const o = C[C.pick]; if (!C.b) C.prev = { ...(goal ? goal.b : orbit) }; C.b = b; C.only = null; C.plan = false; C.find = false; wipe(); blur(); $('campus').dataset.pop = ''; const f = C.f = floor || (o && n(o).building === b ? n(o).up || n(o).floor : 0) || (C.inside && C.F <= A().bld(b).floors ? C.F : 0); render(); if (f) toFloor(f); }
  function leave() { C.b = null; const o = C.prev; C.prev = null; render(false, !!o); if (o) { C.moved = true; fly(o); } }
  const next = () => { C.pick = !C.to ? 'to' : !C.from ? 'from' : null; C.b = C.prev = null; C.find = false; wipe(); blur(); }; // ถามปลายทางก่อนเสมอ
  function choose(id) {
    if (A().pl(id) === A().pl(C[other()])) return A().tip(L('ต้นทางกับปลายทางเป็นที่เดียวกัน เลือกใหม่อีกครั้ง', 'Start and end are the same place. Choose again.'), 3500);
    C[C.pick] = id; next(); render();
  }

  /* ---------- พิมพ์หรือพูดในช่อง จาก/ไป ---------- */
  function openFind(k) { if (C.find && C.pick === k) return; C.pick = k; C.b = null; C.prev = null; C.find = true; wipe(); render(); search(''); }
  function shutFind(map) { C.find = false; wipe(); blur(); if (!map && C.from && C.to) C.pick = null; render(); } // map = แตะแผนที่เพื่อเลือกเองต่อ
  const typeIn = k => { openFind(k); $(k === 'to' ? 'cqTo' : 'cqFrom').focus(); };
  const speakIn = k => roomSearch.listen({ ask: () => k === 'from' ? L('พูดชื่อที่ที่คุณอยู่', 'Say where you are') : L('พูดชื่อห้องที่จะไป', 'Say the room you want'), type: () => typeIn(k), done(t) { openFind(k); $(k === 'to' ? 'cqTo' : 'cqFrom').value = t; const r = search(t); if (r?.wheel) A().S.wheel = true; return r; } });
  function fitFound() { if ($('cFound').hidden) return; const v = window.visualViewport, end = Math.min(v ? v.offsetTop + v.height : innerHeight, $('campus').getBoundingClientRect().bottom); $('cFound').style.maxHeight = `${Math.max(140, end - $('cFound').getBoundingClientRect().top - 22)}px`; }
  const line = (id, i) => { const k = n(id), st = i < 12 && C.pick === 'to' && C.from ? A().route(C.from, id) : null; return `<button data-pick="${id}">${A().ic(k.icon || k.type)}<b>${esc(A().tie(A().nm(k)))}</b><small>${esc(A().tie(A().full(k)))}${st ? L(` ราว\u00a0${Route.minutes(st, A().speed())}\u00a0นาที`, `, ${Route.minutes(st, A().speed())}\u00a0min`) : ''}${k.fresh ? `<em>${L('ย้ายมาใหม่', 'New place')}</em>` : ''}</small></button>`; };
  function search(t) {
    const on = !!t.trim(), who = C.pick === 'from'; $(who ? 'cFrom' : 'cTo').classList.toggle('text', !!t); $('cFound').hidden = !C.find; $('cFound').scrollTop = 0; let r = null;
    if (!on) { const M = A().map, skip = A().pl(C[other()]), ids = (who ? [...(M.hot_from || []), ...M.nodes.filter(k => k.type === 'entry').map(k => k.id)] : M.hot).filter((id, i, l) => n(id) && l.indexOf(id) === i && A().pl(id) !== skip).slice(0, 3); // ยังไม่พิมพ์ แสดงที่ยอดนิยม 3 ที่
      $('cFound').innerHTML = (who ? `<div class="quick"><button data-scan>${A().ic('scan')}<b>${L('สแกน QR', 'Scan QR')}</b></button><button data-map>${A().ic('map')}<b>${L('แตะแผนที่', 'Map')}</b></button>${window.Gps?.on && !dead ? `<button data-gps>${A().ic('gps')}<b>GPS</b></button>` : ''}</div>` : '') + `<h3>${who ? L('จุดเริ่มยอดนิยม', 'Popular starts') : L('สถานที่ยอดนิยม', 'Popular places')}</h3>` + ids.map(line).join(''); }
    else { r = roomSearch.match(t); const lost = r.lost || [], q = t.trim().toLowerCase(), more = who ? A().map.nodes.filter(k => ['lift', 'stairs'].includes(k.type) && (k.name_th.includes(q) || k.name_en.toLowerCase().includes(q))).map(k => k.id) : [], ids = r.ids = [...new Set([...r.ids, ...more])];
      $('cFound').innerHTML = r.kind === 'urgent' ? `<div id="urgent" role="alert"><b>${L('บอกเจ้าหน้าที่ใกล้ที่สุดทันที', 'Tell the nearest staff member now')}</b><p>${L('เรียกคนข้าง ๆ ให้ช่วยได้เลย<br>ถ้าอยู่คนเดียว โทร', 'Ask anyone beside you for help.<br>If you are alone, call')} <a href="tel:1669">1669</a></p></div>` : ids.length ? ids.map(line).join('') : `<p class="say">${lost.length ? esc(lost[0].to_th ? L(`${lost[0].name_th} ย้ายไป${lost[0].to_th}แล้ว ไม่ได้อยู่ที่นี่`, `${A().nm(lost[0])} has moved to ${lost[0].to_en}. It is not at this site.`) : L(`${lost[0].name_th} ย้ายแล้ว ยังไม่มีที่ใหม่ในแผนที่ โทรถาม 054-719000`, `${A().nm(lost[0])} has moved. Please call 054-719000.`)) : L('ไม่พบห้องนี้ ลองคำอื่น หรือแตะที่แผนที่', 'No room found. Try another word, or tap the map.')}</p>${roomSearch.call}`; }
    fitFound(); return r;
  }
  /* ---------- นำทางบนแผนที่ 3 มิติ ทีละช่วง ---------- */
  // ในตึกไม่มี GPS ผู้ใช้กด "ถัดไป" เองเมื่อเดินถึง เริ่มจากมุมนอกอาคาร แล้วกดตึกหรือปุ่ม "ในอาคาร" เพื่อเปิดดูชั้นที่กำลังเดิน
  function navStart() { const st = steps(); if (!st || dead) return; C.nav = { st, i: 0, d: 0, to: 0, t: 0, play: false, inside: !outside(st), look: null, over: outside(st), auto: C.auto !== false }; navShow(); navSay(); if (!C.nav.inside) A().tip(C.nav.auto ? L('กดเล่นหรือลากแถบเพื่อดูทาง แผนที่สลับในและนอกอาคารให้เอง', 'Press play or drag the bar. The map opens and closes buildings as you go.') : L('กดเล่นหรือลากแถบเพื่อดูทาง กด "ในอาคาร" เพื่อเห็นข้างใน', 'Press play or drag the bar to watch the way. "Inside" opens the buildings.'), 4200); }
  function navShow() { sync(); render(); hud(); }
  function hud() {
    const N = C.nav, s = N.st[N.i], end = n(C.to), last = N.i === N.st.length - 1, up = end.up && end.up !== end.floor;
    $('nTurn').innerHTML = A().ic(s ? s.turn : 'check'); $('nSay').textContent = s ? s.title : A().tie(L(`ถึง${end.name_th}${/[\w)]$/.test(end.name_th) ? ' ' : ''}แล้ว`, `Arrived at ${A().nm(end)}`)); $('nSub').textContent = s ? s.sub : up ? A().climb(end) ? L(`อยู่ชั้น\u00a0${end.up} ขึ้นบันไดในตึกต่อ`, `It is on Floor\u00a0${end.up}, by stairs`) : L(`อยู่ชั้น\u00a0${end.up} ของตึกนี้`, `It is on Floor\u00a0${end.up} of this building`) : A().full(end);
    { const f = s ? n(s.to).floor : end.floor; $('nSub').insertAdjacentHTML('afterbegin', `<em class="lv" style="--f:${A().ftone(f)}">${L('ชั้น', 'Floor')} ${f}</em> `); }
    $('nCount').textContent = s ? `${N.i + 1}/${N.st.length}` : '';
    $('nPrev').disabled = !N.i; $('nNextT').textContent = !s ? N.seen ? L('กลับไปต้นทาง', 'Back to the start') : L('เสร็จสิ้น', 'Done') : s.kind !== 'walk' ? L(`ถึงชั้น\u00a0${n(s.to).floor} แล้ว`, `I am on Floor\u00a0${n(s.to).floor}`) : last ? L('ถึงแล้ว', 'I am here') : L('ถัดไป', 'Next'); $('nAr').hidden = !s; $('nNext').classList.toggle('back', !s && !!N.seen); clip();
  }
  const navSay = () => { const N = C.nav, s = N.st[N.i]; A().speak(s ? s.title : $('nSay').textContent); };
  function navGo(k) {
    const N = C.nav; N.play = false; if (N.i === N.st.length && k > 0 && N.seen) return seek(0, true); if (N.i === N.st.length && k > 0) { const to = C.to; navStop(); return A().reach(to); }
    N.i = lim(N.i + k, 0, N.st.length); N.to = N.i ? path.userData.mark[N.i - 1] : 0; N.look = null; N.over = N.seen = false; if (N.i === 1 && k > 0) A().visit(C.to); navShow(); navSay();
  }
  function navStop() { C.nav = null; window.speechSynthesis?.cancel(); }
  function walk(dt) { const N = C.nav; if (N?.play) return seek(N.t + dt, true); if (!N || N.d === N.to) return; const M = marks(), i = M.findIndex((m, j) => N.d >= m - 1e-6 && N.d < M[j + 1] - 1e-6), lift = N.st[i]?.kind === 'lift' && Math.abs(N.to - N.d) < M[i + 1] - M[i] + 1, v = lift ? (M[i + 1] - M[i]) / 1.7 : Math.max(9, Math.abs(N.to - N.d) * 2.4), k = v * dt; N.d = still.matches || Math.abs(N.to - N.d) <= k ? N.to : N.d + Math.sign(N.to - N.d) * k; put(); N.t = timeAt(N.d); bar(); }
  const put = () => { const N = C.nav; const p = ride(); if (N.me) N.me.p.copy(p); last = ''; if (sync() && (N.auto || N.inside)) navShow(); };

  /* ---------- แถบเลื่อนดูทาง ตั้งแต่ต้นทางถึงปลายทาง ---------- */
  // N.at = เวลาเริ่มของแต่ละช่วงในแถบ (วินาทีที่ใช้เล่น ไม่ใช่เวลาเดินจริง) ช่วงสั้นยังนานพอให้อ่านและฟังทัน
  const marks = () => [0, ...path.userData.mark], ends = () => { const a = C.nav.at; return a[a.length - 1]; };
  const timeAt = d => { const N = C.nav, M = marks(); let i = 0; while (i < N.st.length - 1 && d >= M[i + 1] - 1e-6) i++; return N.at[i] + (N.at[i + 1] - N.at[i]) * lim((d - M[i]) / (M[i + 1] - M[i] || 1), 0, 1); };
  function clip() { // แบ่งแถบตามช่วง สีตามชั้น พร้อมเลขชั้นกำกับ
    const N = C.nav, M = marks(); if (!N.at) { N.at = [0]; N.st.forEach((s, i) => N.at.push(N.at[i] + lim((M[i + 1] - M[i]) / 7, 3.4, 9))); $('nSeek').max = ends(); const T = ends(), fl = N.st.map(s => n(s.kind === 'walk' ? s.from : s.to).floor), html = N.st.map((s, i) => `<i style="flex-grow:${(N.at[i + 1] - N.at[i]).toFixed(2)};--f:${A().ftone(fl[i])}"></i>`).join(''); $('nSegs').innerHTML = html; $('nDone').innerHTML = html;
      const W = $('nSegs').offsetWidth || 220; let free = 0; $('nFl').innerHTML = fl.map((f, i) => { if (i && fl[i - 1] === f) return ''; const x = Math.min(Math.max(N.at[i] / T * W, free), W - 46); if (x < free) return ''; free = x + 52; return `<span style="left:${x.toFixed(0)}px;--f:${A().ftone(f)}">${L('ชั้น', 'Fl.')}\u00a0${f}</span>`; }).join(''); N.t = timeAt(N.d); }
    const s = N.st[N.i]; $('nSeek').setAttribute('aria-valuetext', `${$('nSay').textContent} ${s ? `${N.i + 1}/${N.st.length}` : ''}`); bar();
  }
  function bar() { const N = C.nav, T = ends(), end = N.t >= T - .01; $('nSeek').value = N.t; $('nDone').style.clipPath = `inset(-4px ${(100 - N.t / T * 100).toFixed(2)}% -4px 0)`; const k = N.play ? 'pause' : end ? 'again' : 'play'; if ($('nRun').dataset.k !== k) { $('nRun').dataset.k = k; $('nRun').innerHTML = A().ic(k); } $('nRun').setAttribute('aria-label', N.play ? L('หยุดชั่วคราว', 'Pause') : end ? L('ดูใหม่ตั้งแต่ต้น', 'Watch again') : L('เล่นดูทาง', 'Play')); }
  function seek(t, say) {
    const N = C.nav, M = marks(), T = ends(), was = N.i, over = N.over; N.t = t > T - .02 ? T : Math.max(0, t); let i = 0; while (i < N.st.length && N.t >= N.at[i + 1] - 1e-6) i++; N.i = i; N.look = null; N.over = false; N.seen = i === N.st.length; if (N.seen) N.play = false;
    N.d = N.to = i < N.st.length ? M[i] + (M[i + 1] - M[i]) * (N.t - N.at[i]) / (N.at[i + 1] - N.at[i]) : path.userData.len; if (i !== was || over) { navShow(); if (say) navSay(); } put(); bar(); // เรียกจากในรอบวาดด้วย ห้ามสั่งวาดซ้ำตรงนี้
  }
  function run() { const N = C.nav, end = N.t >= ends() - .01; N.play = !N.play; if (N.play) { seek(end ? 0 : N.t, true); if (!N.t && !end) navSay(); } bar(); wake(); }
  function navView(now, around, footprint) { // หันภาพให้ทิศที่ต้องเดินชี้ขึ้นบนจอ คำว่าซ้ายขวาจึงตรงกับภาพ
    const N = C.nav, U = path.userData, pitch = N.inside ? 1.02 : .82; if (N.over) return fly(frameOn([...U.pts, ...U.pts.map(p => p.clone().setY(p.y + 10))], innerWidth >= 860 ? -.42 : -.98, .8, 90), now);
    if (N.look) { const F = focus(); return fly(frameOn(around(...footprint(F.b, F.f), F.h, F.h + 3), orbit.yaw, 1), now); }
    const a = U.at(N.i ? U.mark[N.i - 1] : 0), b = N.i < N.st.length ? U.at(U.mark[N.i]) : a, w = N.st[N.i]?.kind === 'walk' ? N.st[N.i] : N.st.slice(N.i).find(s => s.kind === 'walk') || N.st[N.i - 1], g = N.inside ? 11 : 20, y = Math.min(a.y, b.y);
    fly(frameOn(around(Math.min(a.x, b.x) - g, Math.min(a.z, b.z) - g, Math.abs(a.x - b.x) + g * 2, Math.abs(a.z - b.z) + g * 2, y, Math.max(a.y, b.y) + (N.i >= N.st.length - 1 ? 7 : 2)), w?.h != null ? -w.h * Math.PI / 180 : orbit.yaw, pitch), now, 800);
  }

  function open({ from, to, ask } = {}) { if (C.nav) navStop(); const S = A().S; C.from = from ?? (S.known && !ask ? S.start : null); C.to = to ?? null; if (C.from === C.to) C.to = null; next(); A().show('campus'); render(true); } // ask = ให้บอกจุดเริ่มใหม่
  function home(hub) { C.inside = false; open(); if (hub) requestAnimationFrame(() => { if (ui() === 'home' && !C.b && C.from === hub.id) enter(hub.building, hub.floor); }); } // สแกนป้ายหน้าลิฟต์ เปิดรายชื่อห้องของตึกนั้นให้เลย

  $('cBack').onclick = () => { if (C.find) return shutFind(); if (C.b) return leave(); if (C.pick && C.from && C.to) { C.pick = null; return render(); } A().home(); };
  $('xAsk').onclick = () => typeIn(C.pick); $('xMic').onclick = () => speakIn(C.pick);
  $('gpsGo').onclick = gpsFind; $('gpsX').onclick = () => gpsOff(); $('gpsL').onclick = e => { const b = e.target.closest('button'); if (b) { const id = b.dataset.pick; gpsOff(true); choose(id); } };
  $('hereX').onclick = () => { A().S.known = false; A().home(); };
  $('recentList').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'recentClear') { A().forget(); return chrome('home'); } choose(b.dataset.pick); };
  $('c3dNav').onclick = navStart; $('nNext').onclick = () => navGo(1); $('nPrev').onclick = () => navGo(-1); $('nExit').onclick = () => { navStop(); render(); };
  $('nRun').onclick = run; { const q = $('nSeek'); let held = false; q.oninput = () => { const N = C.nav; held ||= N.play; N.play = false; seek(+q.value); wake(); }; q.onchange = () => { const N = C.nav; if (!N) return; if (held && !N.seen) { N.play = true; bar(); wake(); } held = false; navSay(); };
    q.onkeydown = e => { const k = { ArrowRight: 3, ArrowUp: 3, ArrowLeft: -3, ArrowDown: -3, PageUp: 10, PageDown: -10 }[e.key]; if (k) { e.preventDefault(); C.nav.play = false; seek(C.nav.t + k, true); wake(); } }; }
  $('nAr').onclick = () => { const N = C.nav, at = n(N.st[N.i].from).id, to = C.to; navStop(); A().launch(at, to); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && C.nav?.play) { C.nav.play = false; bar(); } });
  $('cOutM').onclick = $('cInM').onclick = e => { const N = C.nav, on = e.currentTarget.id === 'cInM'; if (N) { N.auto = C.auto = false; N.inside = on; N.look = null; if (on) N.over = false; return navShow(); } if (C.inside === on) return; C.inside = on; render(false, C.moved); if (on) A().tip(L('ซูมเข้าเพื่อดูชื่อห้อง หรือแตะตึกเพื่อดูทีละตึก', 'Zoom in for room names, or tap one building'), 3200); };
  $('cAuto').onclick = $('cHand').onclick = e => { const N = C.nav, on = e.currentTarget.id === 'cAuto'; if (!N || N.auto === on) return; N.auto = C.auto = on; if (on) { N.look = null; N.over = false; } navShow(); A().tip(on ? L('สลับในและนอกอาคารให้เองตามที่เดิน', 'Switches inside and outside as you walk') : L('เลือกในหรือนอกอาคารได้เอง', 'You choose inside or outside'), 2200); };
  $('cLvl').onclick = e => { const b = e.target.closest('button'); if (!b) return; const f = +b.dataset.l, N = C.nav; if (N) { const k = focus(); N.look = null; const t = focus(); N.look = t.b === k.b && t.f === f ? null : { b: k.b.id, f }; return navShow(); } C.F = f; render(false, true); };
  $('cScan').onclick = () => A().scanSign(false, C.pick === 'from' ? C.to : null);
  $('cAll').onclick = leave; $('cPlan').onclick = () => { C.plan = !C.plan; if (C.only != null) C.only = C.f; popup(); refloor(); if (!C.plan) toFloor(C.f); };
  $('cFloors').onclick = e => { const b = e.target.closest('button'); if (b) tapFloor(+b.dataset.f); };
  $('cRooms').addEventListener('scroll', () => { if (Date.now() < hold || C.only != null) return; const el = $('cRooms'), all = [...el.querySelectorAll('section')], end = el.scrollTop + el.clientHeight >= el.scrollHeight - 4, s = end && el.scrollTop > 4 ? all[all.length - 1] : all.filter(x => x.offsetTop <= el.scrollTop + 40).pop(); if (s && +s.dataset.f !== C.f) { C.f = +s.dataset.f; mark(); refloor(); } }, { passive: true });
  for (const [K, k] of [['From', 'from'], ['To', 'to']]) {
    const q = $('cq' + K); q.addEventListener('focus', () => openFind(k)); q.addEventListener('input', () => { const t = q.value; openFind(k); q.value = t; search(t); });
    $('c' + K).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return q.focus(); if (b.dataset.clear) { q.value = ''; q.focus(); return search(''); } if (b.dataset.mic) speakIn(k); });
  }
  $('cEnds').addEventListener('submit', e => { e.preventDefault(); blur(); });
  window.visualViewport?.addEventListener('resize', fitFound); addEventListener('resize', fitFound);
  $('cSwap').onclick = () => { [C.from, C.to] = [C.to, C.from]; next(); render(); };
  for (const id of ['cFound', 'cRooms', 'cSheet']) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.b) enter(b.dataset.b); else if (b.dataset.pick) choose(b.dataset.pick); else if (b.dataset.way) setWay(+b.dataset.way); else if ('gps' in b.dataset) { C.find = false; wipe(); blur(); gpsFind(); } else if ('map' in b.dataset) shutFind(true); else if ('scan' in b.dataset) { C.find = false; wipe(); blur(); A().scanSign(false, C.to); } });
  $('cpMap').addEventListener('click', e => { const h = e.target.closest('[data-room]'); if (h) { const k = n(h.dataset.room); if (C.pick === 'to' && ['lift', 'stairs', 'entry'].includes(k.type)) return A().tip(L('จุดนี้เป็นทางผ่าน แตะที่ห้องแทน', 'That is a passage. Tap a room instead.'), 2600); choose(k.id); } });
  $('cIn').onclick = () => zoomBy(.68); $('cOut').onclick = () => zoomBy(1 / .68); $('cFit').onclick = () => { if (C.nav?.look) { C.nav.look = null; return navShow(); } view(); controls(goal?.b.d); wake(); };
  $('cPan').onclick = $('cTurn').onclick = e => { C.turn = e.currentTarget.id === 'cTurn'; controls(); A().tip(C.turn ? L('ลากเพื่อหมุนภาพ', 'Drag to turn the map') : L('ลากเพื่อเลื่อนภาพ', 'Drag to move the map'), 1800); };
  $('mWalk').onclick = () => { A().S.wheel = false; render(); }; $('mWheel').onclick = () => { A().S.wheel = true; render(); };
  $('cTour').onclick = () => A().tour(C.from, C.to, C.way);
  $('flatLab').onclick = $('cFlat').onclick = () => { const s = C.from && C.to && !C.pick ? steps() : null; Map2D.open(s?.length ? { steps: s, at: C.from, dest: C.to } : { all: true, b: C.from && n(C.from).building || 'SIRI', choose }); };
  $('cGo').onclick = () => A().launch(C.from, C.to); $('cSteps').onclick = () => A().launch(C.from, C.to, true);
  // ตัวตึก (ER) หรือทางเชื่อม ('x,z' ของทางเชื่อม) จากแผนที่นี้ ให้เกมยืมไปวางในฉากของตัวเอง (ใช้รูปทรงและลายเดียวกัน แก้ตึกที่นี่แล้วเกมเปลี่ยนตาม) ไม่มีฉาก = null
  function model(id) { const L = (root?.children || []).filter(o => (o.userData.b === id || o.userData.l === id) && o.geometry.type !== 'PlaneGeometry'); if (!L.length) return null; const g = new THREE.Group(), own = m => { const c = m.clone(); c.clippingPlanes = null; return c; }; for (const o of L) { const q = o.clone(); q.visible = true; q.userData = { shared: true }; q.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material); g.add(q); } return g; }
  return { model, open, home, back() { render(true); }, paint() { if (!$('campus').hidden && A()?.map) render(false, true); }, get idle() { return !$('campus').hidden && ui() === 'home' && !C.b; }, get debug() { return { wanted, first(x, y) { const r = $('c3').getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); const h = ray.intersectObjects(root.children, false).find(h => h.object.visible && (h.object.userData.b || h.object.userData.cap)); return h && A().bld(h.object.userData.b || h.object.userData.cap); }, scene, cam, cuts, rooms, night, path, tags }; }, get state() { return { ...C, mode: mode(), ui: ui(), gl: !!ren, open: opened() }; } };
})();
window.Campus = Campus;
