// ทดสอบตัวกรองบนเส้นทางจริงของแผนที่ร่าง (ชุด locate.js เดิมใช้ทางสมมติ 3 ช่วง)
// node draft/tests/locate-real.js        ค่าความมั่นใจจาก js/locate.js ตามที่เป็น
// node draft/tests/locate-real.js alt    ลองเกณฑ์ที่เสนอ: จุดในรัศมี 3 ม. และออกนอกเส้นทางต่อเนื่อง 6 ก้าว
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '../..', f);
const raw = require('../map.json'), Moves = require('../../js/moves.js'), Route = require('../../js/route.js'), Locate = require('../../js/locate.js');
const walk = JSON.parse(fs.readFileSync(at('draft/walk.geojson'))), live = Moves.apply(raw, '2026-12-31', false), g = Route.index(live), alt = process.argv[2] === 'alt';
let seed = 12345; const R = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < 5; i++) R();
// สุ่มต้นทางปลายทาง หาเส้นด้วย Route.find แล้วตัดเป็นช่วงเดินต่อเนื่องชั้นเดียว 25-150 ม.
const ids = live.nodes.filter(n => n.x != null && g.adj[n.id]?.length).map(n => n.id), runs = [];
while (runs.length < 600) {
  const p = Route.find(g, ids[R() * ids.length | 0], ids[R() * ids.length | 0]) || []; let cur = [];
  const cut = () => { const d = cur.reduce((t, x) => t + x.e.distance_m, 0); if (d >= 25 && d <= 150) runs.push(cur); cur = []; };
  for (const x of p) x.e.kind === 'walk' && g.nodes[x.from].floor === g.nodes[x.to].floor ? cur.push(x) : cut(); cut();
}
const off = (q, r) => Math.min(...r.map(x => { const a = g.nodes[x.from], b = g.nodes[x.to], X = b.x - a.x, Y = b.y - a.y, t = Math.max(0, Math.min(1, ((q.x - a.x) * X + (q.y - a.y) * Y) / (X * X + Y * Y || 1))); return Math.hypot(q.x - a.x - t * X, q.y - a.y - t * Y); }));
function sim(name, { err = 0, scale = 0, glance = 0 } = {}) {
  const ends = []; let steps = 0, low = 0, falseLow = 0, falseEnd = 0, wrong = 0, wrongLine = 0, warned = 0;
  runs.forEach((r, i) => {
    const n0 = g.nodes[r[0].from], pf = Locate.create(), stride = .6 * (.85 + .3 * R()), k = 1 + (R() * 2 - 1) * scale, route = r.map(x => x.e.id);
    let q = pf.init({ walk, edges: live.edges, floor: n0.floor, x: n0.x, y: n0.y, heading: r[0].h + (R() < .5 ? -1 : 1) * err, yaw: r[0].h, edge: route[0], seed: i + 1, ...alt ? {} : { route } }), n = 0, carry = 0, out = 0, e = 0, c = 1, first = 1e9;
    for (const x of r) {
      const a = g.nodes[x.from], b = g.nodes[x.to], len = Math.hypot(b.x - a.x, b.y - a.y) * k; let d = carry;
      while (d + stride < len) {
        d += stride; n++; steps++; const f = Math.max(0, d / len);
        if (R() >= .05) q = pf.step({ k: 1, yaw: x.h + (n>=2 && n<2+glance ? 70 : 0) + 16 * R() - 8 + 3 * n / 102 });
        e = Math.hypot(q.x - a.x - (b.x - a.x) * f, q.y - a.y - (b.y - a.y) * f); c = q.conf;
        if (alt) { const P = pf.particles(), near = P.filter(p => Math.hypot(p.x - q.x, p.y - q.y) < 3).length / P.length; out = off(q, r) > 4 ? out + 1 : 0; c = q.conf === 0 || out >= 6 ? 0 : near; }
        if (c < .55) { low++; if (e < 3) falseLow++; first = Math.min(first, n * stride); } else if (e > 5) { wrong++; if (off(q, r) > 2) wrongLine++; }
      }
      carry = d - len;
    }
    ends.push(e); if (c < .55 && e < 3) falseEnd++; if (first <= 10) warned++;
  });
  ends.sort((a, b) => a - b); const N = runs.length, pct = v => (v * 100).toFixed(1) + '%';
  console.log(`${name}: ปลายทางคลาด มัธยฐาน ${ends[N >> 1].toFixed(1)} P95 ${ends[Math.ceil(N * .95) - 1].toFixed(1)} ม. | ไม่มั่นใจ ${pct(low / steps)} ของก้าว ทั้งที่ถูก ${pct(falseLow / steps)} | จบแล้วเตือนทั้งที่ถูก ${pct(falseEnd / N)} | มั่นใจแต่คลาด >5 ม. ${pct(wrong / steps)} ผิดเส้น ${pct(wrongLine / steps)} | เตือนใน 10 ม. แรก ${pct(warned / N)}`);
}
console.log(runs.length, 'ช่วงจากแผนที่จริง', alt ? 'เกณฑ์ที่เสนอ' : 'เกณฑ์เดิม');
const replaySeed=seed;
sim('ปกติ'); sim('แผนที่คลาด ±15%', { scale: .15 }); sim('ทิศตั้งต้นผิด 20°', { err: 20 }); sim('ผิด 90°', { err: 90 }); sim('ผิด 180°', { err: 180 });
// Same paths, stride noise, dropped steps and gyro noise as normal.
for(const glance of [1,2]) {
  seed=replaySeed;
  sim('หันข้าง 70° '+glance+' ก้าว',{glance});
}
// At the first fork with a 10 m alternative, follow the wrong edge.
// Only count warnings issued after leaving the fork.
const detected=[];
let forks=0;
for (const r of runs) {
  const route=r.map(x=>x.e.id);
  const fork=r.slice(0,-1).findIndex(x=>wrong(x));
  function wrong(x) {
    return g.adj[x.to].find(y=>y.e.kind==='walk' && !y.e.closed && !y.e.staff &&
      !route.includes(y.e.id) && g.nodes[x.to].floor===g.nodes[y.to].floor &&
      y.e.distance_m>=10 && Math.abs(Route.diff(y.h,x.h))<150);
  }
  if (fork<0) continue;
  const n=g.nodes[r[0].from], pf=Locate.create(), yaw=r[0].h;
  pf.init({walk,edges:live.edges,x:n.x,y:n.y,floor:n.floor,heading:yaw,yaw,route,edge:route[0],seed:++forks});
  let carry=0;
  for(const x of r.slice(0,fork+1)) {
    carry+=x.e.distance_m;
    while(carry>=.6) { pf.step({k:1,yaw:x.h}); carry-=.6; }
  }
  const exit=wrong(r[fork]);
  for(let i=1;i<=16;i++) {
    const q=pf.step({k:1,yaw:exit.h});
    if(q.conf<.55) { detected.push(.6*i); break; }
  }
}
detected.sort((a,b)=>a-b);
console.log('wrong fork warnings within 9.6 m',detected.length,'/',forks,
  'median',detected[detected.length>>1],'P95',detected[Math.ceil(.95*detected.length)-1]);
