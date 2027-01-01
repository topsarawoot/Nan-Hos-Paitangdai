const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
function checks(){
  const map = require('../map.json');
  const load = name => fs.readFileSync(path.resolve(__dirname,'../../lab/survey/'+name+'.js'),'utf8');
  const {plan,S} = vm.runInNewContext(load('plan')+'\n'+load('engine')+'\n;({plan:PLAN,S:Survey})');
  const points = Array.from(plan.groups.flatMap(g=>g.items));
  const ids = new Set(points.map(p=>p.id));
  const outdoor = map.edges.filter(e=>e.outdoor);
  assert.equal(points.length,ids.size);
  assert.deepEqual(new Set(points.filter(p=>p.primary).map(p=>p.id)),new Set(outdoor.flatMap(e=>[e.from,e.to])));
  assert.deepEqual(new Set(plan.edges.map(pair=>pair.join('/'))),new Set(outdoor.map(e=>[e.from,e.to].join('/'))));
  for(const n of map.nodes)if(n.type==='entry'||(n.floor===1&&n.id.endsWith('-DOOR')))assert.ok(ids.has(n.id),n.id);
  for(const p of points){
    const n=map.nodes.find(n=>n.id===p.id);
    assert.ok(n && n.floor===1 && n.x===p.x && n.y===p.y && n.name_th===p.name,p.id);
  }
  let series=S.series(), t=10000;
  function fix(x=0,accuracy=7,time=t+=1000,now=time){
    return series.add({timestamp:time,coords:{accuracy,latitude:0,longitude:x/111195}},now);
  }
  assert.equal(fix(0,30).count,0);
  assert.equal(fix(0,13).count,0);
  assert.equal(fix(0,7,t+1,t+9000).count,0);
  assert.equal(fix().count,1);
  assert.equal(fix(0,7,t).count,1);
  assert.equal(fix(0,7,t+=100).count,1);
  t+=9000;assert.equal(fix().count,1);
  assert.equal(fix(70).count,1);
  assert.equal(fix(NaN).count,0);
  for(const d of [0,2,-2,1,-1,2])assert.ok(!fix(d).result);
  const r=fix(0).result;
  assert.ok(r && Math.abs(r.coords[0])<.00000001 && r.accuracy===7);
  const known=new Map(points.map(p=>[p.id,p]));
  const records=new Map([['O-GATE',{...r,cover:'open',entrance:false,raw:[10,1],timestamp:42}]]);
  const obj=S.toFile(records,known);
  assert.equal(obj.type,'FeatureCollection');
  assert.equal(obj.features.length,1);
  assert.doesNotMatch(JSON.stringify(obj),/timestamp|raw|track/);
  assert.equal(S.readFile(obj,known).get('O-GATE').accuracy,7);
  const bad=structuredClone(obj);
  bad.features[0].geometry.coordinates=[100,95];assert.throws(()=>S.readFile(bad,known));
  const dup=structuredClone(obj);dup.features.push(dup.features[0]);assert.throws(()=>S.readFile(dup,known));
  obj.features[0].properties.id='unknown';assert.throws(()=>S.readFile(obj,known));
  console.log('ok survey plan, stable samples, confirmed GeoJSON round trip and validation');
}
module.exports={checks};
if(require.main===module)checks();
