// ทุกคู่ต้นทาง-ปลายทางต้องมีทางไป ทั้งเดินและรถเข็น ทุกรอบการย้ายคลินิก และจุดต่อเนื่องกันจริง:  node draft/tests/pairs.js [map.json]
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..');
global.window = global; const Moves = require(path.join(root, 'js/moves.js')), Route = require(path.join(root, 'js/route.js'));
const raw = JSON.parse(fs.readFileSync(process.argv[2] || path.join(root, 'draft/map.json'))); let fail = 0;
for (const day of [Moves.today(), ...(raw.events || []).filter(e => e.on).map(e => e.on)]) {
  const m = Moves.apply(raw, day, true), g = Route.index(m), ids = m.nodes.filter(n => n.type !== 'junction' && !n.gone && !n.at).map(n => n.id); let n = 0, bad = 0, first = '', rides = 0;
  for (const wheel of [false, true]) for (const a of ids) for (const b of ids) if (a !== b) {
    n++; const p = Route.find(g, a, b, { wheel }); let at = a, ok = !!p;
    if (p) { for (const s of p) { if (s.from !== at || wheel && !s.e.wheelchair_ok) ok = false; at = s.to; if (s.e.kind !== 'walk') rides++; } if (at !== b) ok = false; }
    if (!ok) { bad++; first ||= `${a} > ${b}${wheel ? ' (รถเข็น)' : ''}`; }
  }
  fail += bad; console.log(day, `จุด ${ids.length}  คู่ ${n}  ไม่ผ่าน ${bad}  ขึ้นลงรวม ${rides}`, first);
}
process.exit(fail ? 1 : 0);
