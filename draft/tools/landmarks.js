// node draft/tools/landmarks.js [YYYY-MM-DD] [origin] [--wheel]
// Only approved moves apply. No sensor data, patient history or map writes.
const Moves=require('../../js/moves.js'), Route=require('../../js/route.js');
const Landmarks=require('../../js/landmarks.js');
function report(raw,day,from=raw.default_start,wheel=false,closed=new Set()) {
  const map=Moves.apply(raw,day,false), g=Route.index(map);
  if (!g.nodes[from] || g.nodes[from].gone || g.nodes[from].at) throw Error('Invalid origin');
  const rows=new Map(), missing=[];
  let routes=0;
  for (const n of map.nodes.filter(n=>n.type==='poi' && !n.gone)) {
    const dest=n.at || n.id;
    if (dest===from) continue;
    const path=Route.find(g,from,dest,{wheel,closed});
    if (!path?.length) { missing.push(n.id); continue; }
    routes++;
    for (const p of Landmarks.candidates(path,g,wheel,closed)) {
      const {id}=p;
      if (!rows.has(id)) rows.set(id,{id,name:g.nodes[id].name_th,services:0,places:new Set(),
        exits:new Map(),score:0,early:0,turns:0,transfers:0});
      const r=rows.get(id);
      r.services++;
      r.places.add(dest);
      r.exits.set(p.to,(r.exits.get(p.to)||0)+1);
      r.early+=+p.early; r.turns+=+p.turn; r.transfers+=+(p.ride||p.bridge);
      r.score+=p.score;
    }
  }
  const ranked=[...rows.values()].sort((a,b)=>b.score-a.score || a.id.localeCompare(b.id))
    .map(r=>({...r,places:r.places.size,exits:Object.fromEntries(r.exits)}));
  return {from,day,wheel,routes,missing,ranked};
}
if (require.main===module) {
  const args=process.argv.slice(2), [day=Moves.today(),from]=args.filter(a=>a!=='--wheel');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || new Date(day).toISOString().slice(0,10)!==day)
    throw Error('Expected YYYY-MM-DD');
  console.log(JSON.stringify(report(require('../map.json'),day,from,args.includes('--wheel')),null,2));
}
module.exports={report};
