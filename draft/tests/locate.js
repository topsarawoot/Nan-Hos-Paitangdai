// node draft/tests/locate.js
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const raw = require('../map.json'), Moves = require('../../js/moves.js');
const read = file => JSON.parse(fs.readFileSync(path.join(__dirname, '..', file)));
const inside = require('../../vendor/turf-boolean-point-in-polygon.js');
const walk = read('walk.geojson');
function coverage() {
  const nodes = new Map(raw.nodes.map(n => [n.id, n]));
  const live = Moves.apply(raw, '2026-12-31', false);
  assert.equal(walk.units, 'm');
  const seen = new Set();
  for (const f of walk.features) {
    assert.equal(f.geometry.type, 'Polygon');
    for (const id of f.properties.edges) {
      const e = live.edges.find(e => e.id === id);
      assert.ok(e.kind === 'walk' && !e.closed && !e.staff);
      const a = nodes.get(e.from), b = nodes.get(e.to);
      assert.ok([a.floor,b.floor].includes(f.properties.floor));
      for (const t of [0,.25,.5,.75,1])
        assert.ok(inside([a.x + t*(b.x-a.x), a.y + t*(b.y-a.y)], f), id);
      seen.add(f.properties.floor + '/' + id);
    }
  }
  const expected = new Set();
  for (const e of live.edges) if (e.kind === 'walk' && !e.closed && !e.staff)
    for (const id of [e.from, e.to]) expected.add(nodes.get(id).floor + '/' + e.id);
  assert.deepEqual(seen, expected);
  console.log('ok', seen.size, 'floor/edge pairs in', walk.features.length, 'polygons');
}
function checks() { coverage(); }
if (require.main === module) checks();
module.exports = { checks };
