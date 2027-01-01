// ส่งกระดานของด่าน Extra 2 ให้ tour22.py: node draft/tools/tour22.js > /tmp/b22.json
const GL = require('../../js/game/levels.js'), path = require('path'), raw = JSON.parse(require('fs').readFileSync(path.join(__dirname, '../map.json')));
const L = GL.LEVELS.find(l => l.gift), B = GL.board(GL.graph(raw), L), E = new Map(); for (const a of B.ids) for (const e of B.adj[a]) E.set([a, e.to].sort().join('|') + e.kind, { a, b: e.to, kind: e.kind, t: e.t });
console.log(JSON.stringify({ ids: B.ids, from: L.from, gifts: B.gifts, edges: [...E.values()] }));
