// node draft/tests/guidance-compare.js /path/to/clean/a835303
// Replay the same inputs in both engines. Run the real estimateStep decision
// with a simulated UI, stopping guidance at the first need for human input.
// Continue the independent positioning trial without inventing a user answer.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const Route=require('../../js/route.js');
const vertices={A:[0,0],B:[0,-20],C:[20,-20],D:[20,-44],E:[0,-34]};
const walk={units:'m',features:[],segments:{}};
const edges=['AB','BC','CD','BE'].map(id=>{
  const [from,to]=id, [x,y]=vertices[from], [u,v]=vertices[to];
  walk.segments[id]=[x,y,u,v,2];
  const a=x-2,b=v-2,c=u+2,d=y+2;
  walk.features.push({properties:{floor:1,edges:[id]},
    geometry:{type:'Polygon',coordinates:[[[a,b],[a,d],[c,d],[c,b],[a,b]]]}});
  return {id,kind:'walk',from,to,distance_m:Math.hypot(u-x,v-y)};
});
const steps=edges.slice(0,3).map((e,i)=>({...e,step:0,h:[0,90,0][i],edges:[e]}));
const start={walk,edges,route:steps.map(s=>s.id),directions:{AB:'A',BC:'B',CD:'C'},
  x:0,y:0,edge:'AB',floor:1,heading:0,yaw:0,n:500};
function engine(root) {
  const file=f=>path.resolve(root,'js',f+'.js');
  const source=fs.readFileSync(file('app'),'utf8');
  const block=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0 && j>i);return source.slice(i,j);};
  const policy=vm.runInNewContext('(function(sim){\n'+source.match(/const soft = .*;/)[0]+'\n'+
    block('function spans(','function syncPF(')+block('function estimateStep(','function resetLeg(')+
    `const steps=sim.steps, S={steps,idx:0},onWalk=()=>S.steps[S.idx],document={},raw=true,$=()=>({}),
       node=id=>sim.nodes[id],leg={n:0},rawYaw=()=>sim.yaw,
       pf={cancel(){}},tally=()=>{},orientNow=()=>{},moveTo=()=>{},checkDeparture=()=>false,
       confidence=r=>sim.low=r,confirmPosition=()=>sim.ask=true,askTilt=confirmPosition,
       reached=()=>{S.idx++;sim.low='';};
     let off=0,passingTurn=false;
     return (q,k)=>{estimateStep(onWalk(),q,k); return onWalk().h;};
   })`,{Route});
  return {holds:source.includes('used > 0 || c.pending'),policy,locate:require(file('locate'))};
}
function trace(name,seed) {
  let r=seed;
  const random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/2**32);
  random();random();
  const stride=.6*(.85+.3*random()), out=[];
  let x=0,y=0,n=0;
  function leg(m,h,correct=h) {
    for(let left=m;left>1e-6;left-=stride) {
      const d=Math.min(left,stride);
      x+=d*Math.sin(h*Math.PI/180); y-=d*Math.cos(h*Math.PI/180);
      n++;
      let yaw=h;
      if (name==='look' && (n===9 || n===10)) yaw=75;
      if (name==='slow' && h===90) yaw=Math.min(90,Math.ceil(x/stride)*18);
      if (random()<.05) continue;
      out.push({x,y,correct,yaw:yaw+random()*16-8+3*n/102});
    }
  }
  if (name==='reverse') {leg(13,0);leg(9,180,0);}
  else {
    leg(20,0);
    if (name==='wrong') leg(8,0,180);
    else {leg(20,90);leg(20,0);}
  }
  return out;
}
const synthetic=Object.fromEntries(Object.entries(vertices).map(([id,[x,y]])=>[id,{x,y,floor:1}]));
// Repeat the normal 600-section map corpus and RNG order from locate-real.js.
function* mapped() {
  const raw=require('../map.json'), live=require('../../js/moves.js').apply(raw,'2026-12-31',false);
  const g=Route.index(live), walk=JSON.parse(fs.readFileSync(require.resolve('../walk.geojson')));
  const ids=live.nodes.filter(n=>n.x!=null && g.adj[n.id]?.length).map(n=>n.id), paths=[];
  let seed=12345;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let i=0;i<5;i++) rand();
  while(paths.length<600) {
    const pick=()=>ids[Math.floor(rand()*ids.length)];
    let group=[];
    const cut=()=>{
      const length=group.reduce((d,p)=>d+p.e.distance_m,0);
      if(length>=25 && length<=150) paths.push(group);
      group=[];
    };
    for(const p of Route.find(g,pick(),pick())||[]) {
      if (p.e.kind==='walk' && g.nodes[p.from].floor===g.nodes[p.to].floor) group.push(p);
      else cut();
    }
    cut();
  }
  for (const path of paths) {
    const first=path[0], start=g.nodes[first.from], stride=.6*(.85+.3*rand());
    rand();rand(); // scale and heading noise draws, both zero in the normal scenario
    const out=[], route=path.map(p=>p.e.id);
    out.nodes=g.nodes;
    out.steps=Route.steps(g,path);
    out.options={walk,edges:live.edges,route,edge:route[0],x:start.x,y:start.y,
      floor:start.floor,heading:first.h,yaw:first.h,n:500,
      directions:Object.fromEntries(path.map(p=>[p.e.id,p.e.step?null:p.from]))};
    let carry=0,n=0;
    for (const p of path) {
      const a=g.nodes[p.from], b=g.nodes[p.to], length=Math.hypot(b.x-a.x,b.y-a.y);
      let d=carry;
      while (d+stride<length) {
        d+=stride;n++;
        if(rand()<.05)continue;
        const t=Math.max(0,d/length);
        out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,correct:p.h,yaw:p.h+16*rand()-8+3*n/102});
      }
      carry=d-length;
    }
    yield out;
  }
}
const percentile=(v,p)=>v.sort((a,b)=>a-b)[Math.ceil(v.length*p)-1];
function replay(engine,samples,stats,seed,outputs) {
  const sim={ask:false,low:'',steps:samples.steps||steps,nodes:samples.nodes||synthetic}, show=engine.policy(sim), pf=engine.locate.create();
  const initial=pf.init({...samples.options||start,seed});
  outputs?.push(initial);
  let heading=sim.steps[0].h, error, pending=0, wrong=false, large=false;
  for (const s of samples) {
    sim.yaw=s.yaw;
    const t=performance.now(), q=pf.step({k:1,yaw:s.yaw});
    stats.ms.push(performance.now()-t);
    outputs?.push(q);
    error=Math.hypot(q.x-s.x,q.y-s.y);
    if (q.conf>=.55 && error>5) { stats.largeSteps++; large=true; }
    if (sim.ask) continue;
    const used=1+pending-q.pending;
    pending=q.pending;
    if (used || (engine.holds && pending)) heading=show(q,used);
    if (sim.ask) { stats.asks++; continue; }
    // Count displayed, confident directions including those held during a glance.
    if (!sim.low && Math.abs(Route.diff(heading,s.correct))>45) {
      stats.badSteps++;wrong=true;
    }
    if (sim.low==='straight') {
      stats.shared++;
      if (Math.abs(Route.diff(heading,s.correct))>45) stats.badShared++;
    }
  }
  stats.ends.push(error);
  stats.badRuns+=+wrong;stats.largeRuns+=+large;
}
assert.ok(process.argv[2],'Pass a clean baseline checkout');
const engines=[engine(process.argv[2]),engine(path.resolve(__dirname,'../..'))];
const times=[[],[]], runs=Number(process.argv[3]||100);
for (const name of (process.argv[3]==='map'?['map']:['normal','wrong','slow','look','reverse'])) {
  const source=name==='map'?mapped():null, size=source?600:runs;
  const both=engines.map(()=>({ends:[],ms:[],asks:0,badRuns:0,badSteps:0,largeSteps:0,largeRuns:0,shared:0,badShared:0}));
  for(let seed=1;seed<=size;seed++){
    const samples=source?source.next().value:trace(name,seed);
    // Compare all fields, including confidence and pending steps, only when
    // the baseline exposes the same API. Keep comparisons outside step timing.
    const outputs=process.argv.includes('--exact') ? [[],[]] : null;
    for(const i of [seed%2,1-seed%2]) replay(engines[i],samples,both[i],seed,outputs?.[i]);
    if (outputs) assert.deepEqual(outputs[1],outputs[0],name+' seed '+seed);
  }
  both.forEach(({ends,ms,...counts},i)=>{
    times[i].push(...ms);
    console.log(name,i?'after':'before',JSON.stringify({runs:size,median:+percentile(ends,.5).toFixed(2),
      p95:+percentile(ends,.95).toFixed(2),...counts}));
  });
  if (both[1].badSteps>both[0].badSteps || both[1].badRuns>both[0].badRuns || both[1].badShared) process.exitCode=1;
}
times.forEach((ms,i)=>console.log(i?'after':'before',JSON.stringify({steps:ms.length,
  medianMs:percentile(ms,.5),p95Ms:percentile(ms,.95),maxMs:ms.at(-1),over8ms:ms.filter(x=>x>8).length})));
