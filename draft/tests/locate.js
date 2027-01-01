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
const Locate = require('../../js/locate.js');
const { performance } = require('node:perf_hooks');
// Synthetic route with a straight continuation at the first turn, a nearby
// disconnected path and a copy upstairs. All truth positions use metres.
const segments = { AB:[0,0,0,-20,2], BC:[0,-20,20,-20,2], CD:[20,-20,20,-52,2],
  BE:[0,-20,0,-38,2], FG:[2,0,2,-35,2], HI:[0,0,0,-20,2] };
const edges = Object.keys(segments).map(id => ({ id, from:id[0], to:id[1], kind:'walk' }));
const features = edges.map(({id}) => {
  const [x,y,u,v,r] = segments[id], a = x-r, b = Math.min(y,v)-r, c = u+r, d = Math.max(y,v)+r;
  return { type:'Feature', properties:{floor:id === 'HI' ? 2 : 1,edges:[id]},
    geometry:{type:'Polygon',coordinates:[[[a,b],[c,b],[c,d],[a,d],[a,b]]]} };
});
const fixture = { type:'FeatureCollection', units:'m', segments, features };
const start = {walk:fixture, edges, floor:1, x:0, y:0, heading:0, yaw:0, n:500, seed:17};
function checks() {
  coverage();
  const a = Locate.create(), b = Locate.create();
  assert.deepEqual(a.init(start), b.init(start));
  for (let i=0;i<8;i++) assert.deepEqual(a.step({k:2,yaw:0}), b.step({k:2,yaw:0}));
  assert.equal(a.particles().length, 500);
  assert.ok(a.particles().every(p => p.edge === 'AB' && [p.x,p.y,p.w,p.stride,p.off].every(Number.isFinite)));
  assert.equal(a.fix({x:0,y:-8,heading:0,spread:0}).along,8);
  assert.equal(a.setFloor({floor:2,x:0,y:0,heading:0}).edge,'HI');
  assert.throws(() => a.step({k:1,yaw:NaN}));
  assert.throws(() => a.setFloor({floor:99,x:0,y:0,heading:0}));
  assert.equal(a.step({k:1,yaw:0}).edge,'HI');
  const real = Locate.create(), live = Moves.apply(raw,'2026-12-31',false);
  confidenceChecks(live);
  confidenceReasons();
  glanceChecks();
  const base = real.init({...start,walk,edges:live.edges,floor:3,x:62,y:-21.5,heading:0});
  assert.ok(base.conf>=.55, 'junction has a unique forward exit');
  let q;
  for (let i=0;i<27;i++) q=real.step({k:1,yaw:0});
  for (let i=0;i<10;i++) q=real.step({k:1,yaw:90});
  assert.equal(q.edge,'N3-Y__Y3-JS');
  assert.ok(Math.hypot(q.x-68,q.y+38)<2);
  // A physical overlap without a shared node needs confirmation, even with identical XY.
  const overlap=real.init({...start,walk,edges:live.edges,floor:4,x:70,y:33,heading:90});
  assert.ok(overlap.conf<.55);
  const confirmed=real.fix({x:70,y:33,heading:90,edge:'R4-EX__S5-W',spread:0});
  assert.ok(confirmed.conf>=.55 && confirmed.edge==='R4-EX__S5-W');
  for (const flag of ['staff','closed']) assert.throws(()=>a.init({...start,
    edges:edges.map(e=>e.id==='AB'?{...e,[flag]:true}:e),edge:'AB'}));
  const narrow={...fixture,segments:{...segments,AB:[0,0,0,-20,.1]}};
  a.init({...start,walk:narrow,heading:90});
  const lost=a.step({k:1,yaw:0});
  assert.ok(lost.alive<50 && lost.conf<.55);
  assert.equal(a.particles().length,500);
  assert.ok(a.fix({x:0,y:-3,heading:0,spread:0}).conf>=.55);
  assert.ok(a.step({k:1,yaw:0}).y < -3);
  console.log('ok seeded replay, 500 particles, batch step, fix, floors, N3-Y turn');
}
function simulation(runs) {
  const errors=[], times=[], cpu=[];
  let lowNormal=0, corrected20=0;
  let outside=0, bad20=0, bad90=0, missed=0, jumped=0, outputs=0;
  function verify(q) {
    outputs++;
    assert.ok([q.x,q.y,q.off,q.along,q.spread,q.conf,q.alive].every(Number.isFinite));
    assert.ok(q.conf>=0 && q.conf<=1 && q.alive>=0 && q.alive<=500);
    if (!features.some(f=>f.properties.floor===1 && f.properties.edges.includes(q.edge) &&
        inside([q.x,q.y],f))) outside++;
    assert.ok(!['FG','HI'].includes(q.edge));
  }
  for (let seed=1;seed<=runs;seed++) {
    for (const scenario of ['normal','20','90','miss','duplicate']) {
      let state=seed;
      function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
      // Warm up LCG to distribute the first stride across the whole ±15% interval.
      rand(); rand();
      const stride=.6*(.85+.30*rand()), pf=Locate.create();
      let q=pf.init({...start, seed, heading:Number(scenario)||0, route:['AB','BC','CD']});
      verify(q);
      let steps=0, warned=false, detected=false, falseTrust=false;
      function leg(distance,heading) {
        let remaining=distance;
        while (remaining>1e-8) {
          remaining-=Math.min(remaining,stride); steps++; // shorten last stride at each corner
          if (rand()<.05) continue;
          const yaw=heading+16*rand()-8+3*steps/(60*1.7);
          const before=process.threadCpuUsage?.(), t=performance.now();
          q=pf.step({k:1,yaw});
          times.push(performance.now()-t);
          if (before) { const cost=process.threadCpuUsage(before); cpu.push((cost.user+cost.system)/1000); }
          verify(q);
          if (q.conf<.55) warned=true;
          else if (scenario==='90') falseTrust=true;
          if (q.conf<.55 || q.edge==='BE') detected=true;
        }
      }
      if (scenario==='duplicate') {
        leg(8,0);
        const old=q;
        for(let i=0;i<2;i++) q=pf.fix({places:[{floor:1,x:0,y:-8},{floor:1,x:20,y:-30}]});
        verify(q);
        if(q.x!==old.x || q.y!==old.y || q.edge!==old.edge) jumped++;
        continue;
      }
      leg(20,0);
      if(scenario==='90') { if(!warned || falseTrust) bad90++; continue; }
      if(scenario==='miss') { detected=false; leg(8,0); if(!detected) missed++; continue; }
      leg(20,90); leg(20,0);
      if(scenario==='20') {
        if(Math.abs(q.off)<=10 && q.edge==='CD') corrected20++;
        else if(!warned) bad20++;
      } else { errors.push(Math.hypot(q.x-20,q.y+40)); if(q.conf<.55) lowNormal++; }
    }
  }
  const percentile=(arr,p)=>arr[Math.ceil(arr.length*p)-1];
  errors.sort((a,b)=>a-b); times.sort((a,b)=>a-b);
  const median=percentile(errors,.5), p95=percentile(errors,.95), max=times.at(-1);
  console.log({runs,outputs,outside,median,p95,bad20,bad90,missed,jumped,
    steps:times.length, medianMs:percentile(times,.5),p95Ms:percentile(times,.95),maxMs:max,
    over8ms:times.filter(t=>t>8).length, maxCpuMs:cpu.length ? Math.max(...cpu) : null,lowNormal,corrected20});
  assert.equal(outside+bad20+bad90+missed+jumped,0);
  assert.ok(median<=2 && p95<=5,'60 m accuracy');
  assert.ok(max<=8,'slowest step exceeded 8 ms');
}
if (require.main === module) { checks(); simulation(200); }
module.exports = { checks };
function confidenceChecks(live) {
  const first='N3-O__N3-Y', route=[first,'N3-Y__Y3-JS'];
  const options={walk,edges:live.edges,route,edge:first,x:62,y:-21.5,floor:3,heading:0,yaw:137,seed:91};
  const pf=Locate.create(), single=Locate.create();
  assert.throws(()=>pf.init({...options,yaw:undefined}),/yaw/);
  assert.throws(()=>pf.init({...options,yaw:NaN}),/yaw/);
  assert.equal(pf.init(options).off,-137);
  single.init(options);
  for(let i=0;i<10;i++) {
    const pair=pf.step({k:2,yaw:137});
    single.step({k:1,yaw:137});
    const q=single.step({k:1,yaw:137});
    assert.deepEqual([pair.edge,pair.along,pair.off],[q.edge,q.along,q.off]);
    assert.ok(pair.conf>=.55 && pair.edge===first);
  }
  for(const method of ['init','fix','setFloor']) {
    for(const heading of [90,180]) {
      pf[method]({...options,heading});
      const q=pf.step({k:2,yaw:137});
      assert.ok(q.conf<.55 && q.reason==='direction', method+' '+heading);
      pf[method](options);
      assert.ok(pf.step({k:2,yaw:137}).conf>=.55, method+' reset');
    }
  }
  for(const edge of ['R3-EX__S4-W','R4-EX__S5-W']) {
    const q=pf.init({...options,x:70,y:33,floor:4,edge,route:[edge],heading:90});
    assert.equal(q.edge,edge);
    assert.equal(pf.step({k:2,yaw:137}).edge,edge);
  }
  console.log('ok live map route, nonzero yaw, paired steps, resets and overlapping bridges');
}

// Isolate the three confidence signals from stochastic motion.
function confidenceReasons() {
  const Walk=require('../../js/walk.js'), all=Walk.index(fixture,edges,1);
  const at=(id,along)=>({s:all.find(s=>s.id===id),along});
  const base=at('AB',19.9), assess=Walk.confidence(all,['AB','BC','CD'],base);
  const seam=[base,base,at('BC',.2),at('BC',1)];
  const measure=(a,ps)=>assess(a,ps,ps.length,0,1,false);
  assert.equal(measure(base,seam).conf,1,'short graph distance across the corner');
  const parallel=at('FG',20);
  assert.equal(measure(base,[base,base,parallel,parallel]).reason,'split','no shortcut across a wall');
  assert.equal(measure(base,[base,base,at('AB',14),at('AB',15)]).reason,'along');
  const past=at('BE',3);
  assert.equal(measure(past,[past]).reason,null);
  assert.equal(measure(base,seam).reason,null,'rejoining the route clears the counter');
  for (let n=1;n<=3;n++) assert.equal(measure(past,[past]).reason,n<3 ? null : 'offRoute');
  assert.equal(measure(base,seam).reason,null);
  // Map matching alone cannot observe stride bias in a long straight hall.
  const straight=Walk.confidence(all,['AB','BE'],at('AB',0));
  const straightStep=h=>straight(base,seam,seam.length,h,1,false);
  for(let i=0;i<79;i++) assert.ok(straightStep(0).conf>=.55);
  assert.equal(straightStep(0).reason,'along');
  assert.ok(straightStep(90).conf>=.55);
  console.log('ok graph seam, separated paths, along-track spread and consecutive departures');
}

function glanceChecks() {
  const pf=Locate.create(), straight=Locate.create();
  for(const k of [1,2]) {
    pf.init(start); straight.init(start);
    pf.step({k:1,yaw:0}); straight.step({k:1,yaw:0});
    assert.equal(pf.step({k,yaw:70}).pending,k);
    straight.step({k,yaw:0});
    assert.deepEqual(pf.step({k:1,yaw:0}),straight.step({k:1,yaw:0}));
  }
  for (const action of ['init','fix','setFloor']) {
    pf.init(start); pf.step({k:2,yaw:70});
    const fixed=pf[action](start);
    assert.deepEqual(pf.flush(),fixed);
  }
  pf.init({...start,yaw:179});
  assert.equal(pf.step({k:1,yaw:-179}).pending,0);
  assert.equal(pf.step({k:2,yaw:90}).pending,2);
  const flushed=pf.flush();
  assert.equal(flushed.pending,0);
  assert.deepEqual(pf.flush(),flushed);
  console.log('ok short glances, reset, idle flush and yaw wrap');
}
