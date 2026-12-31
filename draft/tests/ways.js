// ทางเลือก 2 ทาง: ต่อเนื่อง ไม่ใช้ทางที่ปิดหรือทางเจ้าหน้าที่ รถเข็นไม่เจอบันได และไม่อ้อมเกินกำหนด
// ใช้: node draft/tests/ways.js [ทุกกี่จุดเริ่ม=11]
const fs = require('fs'), vm = require('vm'), path = require('path'), at = p => path.join(__dirname, '../..', p); global.window = global;
vm.runInThisContext(fs.readFileSync(at('js/moves.js'), 'utf8').replace(/^\s*const Moves/m, 'var Moves')); const R = require(at('js/route.js')), raw = JSON.parse(fs.readFileSync(at('draft/map.json'))), skip = +process.argv[2] || 11; let bad = 0;
for (const day of ['2026-12-31', '2027-02-02']) { const m = Moves.apply(raw, day, true), g = R.index(m), ids = m.nodes.filter(n => n.type !== 'junction' && !n.gone && !n.at).map(n => n.id), n = { pairs: 0, two: 0, none: 0 };
  for (const a of ids.filter((_, i) => i % skip === 3)) for (const b of ids) if (a !== b) for (const wheel of [false, true]) { const l = R.options(g, a, b, { wheel }), f = R.find(g, a, b, { wheel }), say = t => { bad++; console.log(t, a, b, wheel); }; n.pairs++; if (!l.length) { n.none++; continue; } if (l.length > 1) n.two++; if (l.length > 2) say('more than two'); if (l[0].map(x => x.e.id).join() !== f.map(x => x.e.id).join()) say('first is not the rule'); const L = l.map(p => p.reduce((s, x) => s + x.e.distance_m, 0)); if (L[1] > L[0] * 1.6 + 31) say('too long');
    for (const p of l) { let k = a; for (const x of p) { if (x.from !== k) say('broken'); k = x.to; if (x.e.closed && !g.nodes[a].gone || x.e.staff) say('closed'); if (wheel && !x.e.wheelchair_ok) say('stairs'); } if (k !== b) say('wrong end'); } }
  console.log(day, n); }
console.log(bad ? `FAIL ${bad}` : 'ok'); process.exit(bad ? 1 : 0);
