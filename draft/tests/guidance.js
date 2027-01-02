// node draft/tests/guidance.js
const assert = require('node:assert/strict');
const Guidance = require('../../js/guidance.js');
const Landmarks = require('../../js/landmarks.js');
const {report} = require('../tools/landmarks.js');
const map = require('../map.json');
const Moves = require('../../js/moves.js'), Route = require('../../js/route.js');
const day='2027-01-01', live=Moves.apply(map,day,false), g=Route.index(live);

function trace() {
  const seq=Guidance.sequence();
  const p={run:0,tail:null,stride:.6};
  const leg=(start,end,heading,length)=>({id:start+end,start,end,heading,length});
  const ab=leg('A','B',0,10), cb=leg('C','B',270,3), cd=leg('C','D',90,9);
  const de=leg('D','E',0,10), df=leg('D','F',180,10);
  for (let i=0;i<15;i++) seq.observe(359);
  seq.observe(89);
  seq.cross(Object.assign(p,{s:cb}),ab);
  for (let i=0;i<19;i++) seq.observe(90);
  seq.cross(Object.assign(p,{s:cd}),cb);
  seq.observe(1);
  const matched={...p,s:de,w:1},wrong={...p,s:df,w:1},far={...p,s:{...de,id:'DG'},w:1};
  seq.cross(matched,cd);
  seq.cross(wrong,cd);
  seq.cross(far,{...cd,length:21});
  seq.observe(0);seq.observe(0);
  assert.equal(seq.weigh([wrong],1,1),1,'one hypothesis is left alone');
  const sum=seq.weigh([matched,wrong,far],3,3);
  assert.equal(matched.w,1);
  assert.ok(wrong.w<matched.w,'wrong signed turn');
  assert.ok(far.w<matched.w,'wrong spacing');
  assert.ok(wrong.w>=.9 && far.w>=.9,'bounded penalty');
  assert.equal(seq.weigh([matched,wrong,far],3,sum),sum,'no repeated evidence');
  assert.equal(far.total,sum);
  assert.equal(seq.size,2);
  for (const angle of [90,0,90,0]) seq.observe(angle);
  assert.equal(seq.size,3);
  console.log('ok recent turns, reverse edge, straight seams, sign, distance, bounded memory');
}

function commands() {
  const a={id:'a',edge:{from:'A',to:'B'},length:50,heading:0};
  const b={id:'b',edge:{from:'C',to:'B'},length:40,heading:180};
  const c={id:'c',edge:{from:'C',to:'D'},length:10,heading:90};
  const vote=Guidance.instructions([a,b,c],['a','b','c'],{a:'A',b:'B',c:'C'});
  const at=(s,along)=>({s,along,off:-137});
  const ps=[at(a,1),at(a,15),at(a,25),at(a,35)];
  const check=(p=ps,reason='along',yaw=137)=>vote(p,yaw,{reason},1,3);
  assert.equal(check(),'straight');
  assert.equal(check([at(b,32),at(b,15)]),'straight');
  assert.equal(check([at(b,32),at(a,15)]),'unknown');
  const reverse={...c,heading:180};
  const backwards=Guidance.instructions([a,reverse],['a','c'],{a:'A',c:'C'});
  assert.equal(backwards([at(a,1),{...at(reverse,2),off:43}],137,{},1,3),'conflict');
  const opposite={...at(a,10),off:43};
  assert.equal(check([...Array(99).fill(ps[0]),opposite]),'conflict');
  assert.equal(check([...ps,at(c,2)]),'conflict');
  assert.equal(check([...ps,at(a,49)]),'unknown');
  assert.equal(check([at(b,2)]),'unknown');
  for (const reason of ['direction','lost','split','offRoute']) assert.equal(check(ps,reason),'unknown');
  assert.notEqual(check(ps,'along',317),'straight');
  assert.notEqual(Guidance.instructions([a],['a'],{a:null})([at(a,1)],137,{},1,3),'straight');
  assert.equal(vote(ps,137,{},.2,3),'unknown');
  for (const edge of [{kind:'walk',step:1},{kind:'lift'},{kind:'stairs'}]) {
    const unsafe={...a,edge:{...a.edge,...edge}};
    assert.notEqual(Guidance.instructions([unsafe],['a'],{a:'A'})([at(unsafe,1)],137,{},1,3),'straight');
  }
  console.log('ok independent action confidence, opposite directions, junction and floor guards');
}

function replay() {
  const pf=require('../../js/locate.js').create();
  const walk=JSON.parse(require('node:fs').readFileSync(require.resolve('../walk.geojson')));
  const start={walk,edges:live.edges,edge:'N3-O__N3-Y',route:['N3-O__N3-Y','N3-Y__Y3-JS'],
    x:62,y:-21.5,floor:3,heading:0,yaw:137,seed:7};
  pf.init(start);
  const step=yaw=>pf.step({k:1,yaw});
  for(let i=0;i<20;i++) step(137);
  assert.equal(step(207).turns,0);
  assert.equal(step(137).turns,0);
  for(let i=0;i<6;i++) step(137);
  for(let i=0;i<3;i++) step(227);
  assert.equal(step(227).turns,1);
  assert.equal(pf.fix(start).turns,0);
  pf.init({...start,heading:180});
  assert.equal(step(137).reason,'direction');
  for(let i=0;i<8;i++) assert.equal(step(317).reason,'direction');
  assert.equal(pf.fix(start).reason,null);
  const ambiguous={x:70,y:33,floor:4,heading:90,yaw:90};
  assert.equal(pf.setFloor(ambiguous).reason,'lost');
  for(let i=0;i<5;i++) assert.equal(step(90).reason,'lost');
  assert.equal(pf.fix({...ambiguous,edge:'R4-EX__S5-W'}).reason,null);
  assert.equal(pf.setFloor({floor:1,x:36,y:62,heading:0,yaw:0}).turns,0);
  console.log('ok real-map gyro replay and resets');
}

function landmarks() {
  for (const wheel of [false,true]) {
    const result=report(map,day,map.default_start,wheel);
    assert.equal(result.routes,165);
    assert.deepEqual(result.missing,[]);
    const top=result.ranked[0];
    assert.equal(top.id,'S1-XA');
    assert.equal(top.services,159);
    assert.equal(top.places,145);
    assert.deepEqual(top.exits,{'S1-XE':132,'S1-SCR':1,'S1-XK':26});
    const path=Route.find(g,map.default_start,'R4-LAB',{wheel});
    const points=Landmarks.candidates(path,g,wheel);
    assert.ok(points.some(p=>p.id==='S1-XA' && p.early));
    assert.ok(points.some(p=>p.id==='S5-W' && p.bridge));
    const shut=new Set([path[1].e.id]);
    assert.ok(!Landmarks.candidates(path,g,wheel,shut).some(p=>p.id==='S1-XA'));
    assert.ok(!report(map,day,map.default_start,wheel,shut).ranked.find(p=>p.id==='S1-XA')?.exits['S1-XE']);
    console.log(wheel?'wheel':'walk',result.ranked.slice(0,7).map(r=>[r.id,r.services,r.score]));
  }
  for (const e of [{kind:'walk',step:1},{kind:'stairs'}]) {
    e.wheelchair_ok=true;
    assert.ok(!Route.wheelchair(e));
    const fake=Route.index({nodes:[{id:'a',x:0,y:0},{id:'b',x:0,y:2}],
      edges:[{...e,id:'ab',from:'a',to:'b',distance_m:2,heading_deg:0}]});
    assert.deepEqual(Route.options(fake,'a','b',{wheel:true}),[]);
  }
}
trace(); commands(); replay(); landmarks();
