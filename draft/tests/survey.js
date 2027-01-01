// หน้าสำรวจ GPS: รายการจุด การรวมจุดใกล้กัน สูตรแปลงพิกัด และการวัด ใช้ข้อมูลจำลองทั้งหมด
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
function checks() {
  const map = require('../map.json'), load = n => fs.readFileSync(path.resolve(__dirname, '../../lab/survey/' + n + '.js'), 'utf8');
  const { plan, S } = vm.runInNewContext(load('plan') + '\n' + load('engine') + '\n;({plan:PLAN,S:Survey})'), P = Array.from(plan.points), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), todo = P.filter(p => !p.done);
  assert.equal(new Set(P.map(p => p.id)).size, P.length);
  for (const p of P) { const n = map.nodes.find(n => n.id === p.id); assert.ok(n && n.floor === 1 && n.x === p.x && n.y === p.y, p.id); }
  for (const p of todo) if (!p.tip) for (const q of P) if (q !== p) assert.ok(far(p, q) > 10, `${p.id} ใกล้ ${q.id} เกินไป`);
  assert.ok(todo.length <= 40 && P.filter(p => p.need).length >= 1 && P.filter(p => p.need).every(p => !p.done));
  for (const p of P) if (p.need) for (const q of P) if (q.need && q !== p) assert.ok(far(p, q) > 20);
  const g = plan.geo, r = g.bearing * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); for (const [x, y] of [[0, 0], [95, 60], [-80, 16]]) { const e = x * c - y * s, n = -x * s - y * c; assert.ok(Math.abs(e * c - n * s - x) < 1e-9 && Math.abs(-e * s - n * c - y) < 1e-9); }
  let series = S.series(), t = 10000; const fix = (x = 0, accuracy = 7, time = t += 1000, now = time) => series.add({ timestamp: time, coords: { accuracy, latitude: 0, longitude: x / 111195 } }, now);
  assert.equal(fix(0, 30).count, 0); assert.equal(fix(0, 13).count, 0); assert.equal(fix(0, 7, t + 1, t + 9000).count, 0); assert.equal(fix().count, 1); assert.equal(fix(0, 7, t).count, 1); t += 9000; assert.equal(fix().count, 1); assert.equal(fix(70).count, 1); assert.equal(fix(NaN).count, 0);
  for (const d of [0, 2, -2, 1, -1, 2]) assert.ok(!fix(d).result); const q = fix(0).result; assert.ok(q && Math.abs(q.coords[0]) < 1e-8 && q.accuracy === 7);
  const known = new Map(P.map(p => [p.id, p])), obj = S.toFile(new Map([['O-GATE', { ...q, cover: 'open', entrance: false, raw: [1], timestamp: 42 }]]), known); assert.doesNotMatch(JSON.stringify(obj), /timestamp|raw|track/); assert.equal(S.readFile(obj, known).get('O-GATE').accuracy, 7);
  const bad = structuredClone(obj); bad.features[0].geometry.coordinates = [100, 95]; assert.throws(() => S.readFile(bad, known)); obj.features[0].properties.id = 'unknown'; assert.throws(() => S.readFile(obj, known));
  console.log(`ok survey: เหลือ ${todo.length} จุด ควรวัด ${P.filter(p => p.need).length} จุด ไม่มีจุดห่างกันไม่เกิน 10 ม. สูตรพิกัดไปกลับตรง ไฟล์ไม่มีเวลาและเส้นทาง`);
}
module.exports = { checks }; if (require.main === module) checks();
