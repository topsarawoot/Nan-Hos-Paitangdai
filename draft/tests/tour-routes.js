// node draft/tests/tour-routes.js 8140 — use the draft site, no camera or sensors.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:'+(process.argv[2]||8140)+'/';
const errors=[];
const tap=(p,id)=>p.evaluate(id=>document.getElementById(id).click(),id);
const at=(p,i)=>p.waitForFunction(k=>window.Tour?.debug?.frames>0 && !Tour.debug.busy &&
  Tour.debug.i===k,i,{timeout:90000});
async function close(p) {
  await tap(p,'tX');
  await p.waitForFunction(()=>!Tour.debug && !history.state?.tourLab);
}
function checkRoutes() {
  const from='S1-ENTRY', pois=app.map.nodes.filter(n=>n.type==='poi');
  const report={pois:pois.length,reachable:0,aliases:0,plans:0,rays:0,failures:[],buildings:[]};
  const view=app.Scene.preview(), seen=new Set();
  try {
    for (const n of pois) {
      const dest=n.id, ways=app.ways(from,dest);
      if (!ways.length) {
        if (Tour.plan({from,dest}).length) report.failures.push(['unreachable',dest]);
        continue;
      }
      report.reachable++;
      if (n.at) report.aliases++;
      if (!seen.has(n.building)) { seen.add(n.building); report.buildings.push(dest); }
      ways.forEach(({path},way)=>{
        const legs=Tour.plan({from,dest,way}), env=Tour.environment(view,legs);
        report.plans++;
        let current=from, d=0;
        const edges=[];
        const fail=(...why)=>report.failures.push([dest,way,...why]);
        for (const l of legs) {
          if (l.a.id!==current || l.points[0]!==l.a || l.points.at(-1)!==l.b) fail('gap',current);
          if (!Number.isFinite(l.h) || !l.points.every(n=>[n.x,n.y,n.floor].every(Number.isFinite))) fail('coordinates');
          current=l.b.id;
          if (l.kind!=='walk') continue;
          d+=l.metres;
          const zones=env.travel(l), meshes=[];
          if (zones.some(z=>z.name==='outdoor')!==l.outdoor) fail('environment',l.a.id);
          for (const z of zones) z.traverseVisible(o=>{if (o.isMesh) meshes.push(o);});
          for (let j=1;j<l.points.length;j++) {
            edges.push([l.points[j-1].id,l.points[j].id].join('>'));
            for (const rev of [false,true]) {
              const a=l.points[rev?j:j-1], b=l.points[rev?j-1:j];
              const dir=new THREE.Vector3(b.x-a.x,0,b.y-a.y), length=dir.length();
              const ray=new THREE.Raycaster(new THREE.Vector3(a.x,1.55,a.y),dir.normalize(),0,length);
              report.rays++;
              for (const hit of ray.intersectObjects(meshes,false)) {
                const o=hit.object;
                fail('obstacle',a.id,b.id,o.name,o.userData.door || o.parent.userData.z || o.parent.name,hit.point.toArray());
              }
            }
          }
        }
        if (current!==app.pl(dest)) fail('wrong endpoint',current);
        const actual=path.filter(x=>x.e.kind==='walk').map(x=>x.from+'>'+x.to);
        if (edges.join()!==actual.join()) fail('lost a walk edge');
        if (!way && (!report.longest || d>report.longest.d)) report.longest={dest,way,d};
        if (!report.stairs && legs.some(l=>l.kind==='stairs')) report.stairs={dest,way};
        if (legs.some(l=>l.outdoor) && (!report.outside || d<report.outside.d)) report.outside={dest,way,d};
        for (const z of [...view.stage.children]) view.dispose(z);
      });
    }
    // Synthetic style and primitives in memory only. No site data in looks.json.
    const sample=Tour.plan(), id=sample[0].a.building+':'+sample[0].a.floor;
    const kinds=['sign','chairs','counter','plant','poster'];
    const config={zones:{[id]:{wall:'#abc123',rail:'#123abc',floor:'#123456'}},
      things:kinds.map(kind=>({kind,zone:id,x:0,y:0,h:90,text:'TEST'}))};
    const [styled]=Tour.environment(view,sample,config).stop(0);
    for (const k of kinds) if (!styled.getObjectByName(k)) report.failures.push(['missing primitive',k]);
    for (const [k,color] of Object.entries(config.zones[id])) {
      if (styled.getObjectByName(k).material.color.getHexString()!==color.slice(1)) report.failures.push(['style',k]);
    }
  } finally { view.release(); }
  return report;
}
async function play(p,{dest,way},type) {
  await p.evaluate(dest=>Campus.open({from:'S1-ENTRY',to:dest}),dest);
  if (way) await p.click('#cWays [data-way="'+way+'"]');
  await p.tap('#cTour');
  await at(p,0);
  const last=await p.evaluate(([dest,way])=>{
    const d=Tour.debug;
    if (d.dest!==dest || d.way!==way || d.stops.at(-1).id!==app.pl(dest)) throw Error('selected route lost');
    return d.last;
  },[dest,way]);
  let outdoor=0,stairs=0;
  for (let i=0;i<last;i++) {
    const s=await p.evaluate(()=>{
      const d=Tour.debug,l=d.legs[d.i];
      const n=d.stops[d.i];
      return {kind:l.kind,outdoor:l.outdoor,sky:d.zones[0].name==='outdoor',
        text:document.getElementById('tSay').innerText,aligned:n.x===d.eye.x && n.y===d.eye.y && n.floor===d.eye.floor};
    });
    assert.ok(s.aligned);
    if (s.outdoor) { outdoor++; assert.ok(s.sky);assert.match(s.text,/ช่วงนี้เดินนอกอาคาร/); }
    if (s.kind==='stairs') {stairs++; assert.match(s.text,/บันได/);}
    await tap(p,'tNext'); await at(p,i+1);
  }
  if (type==='stairs') assert.ok(stairs);
  if (type==='outside') assert.ok(outdoor);
  const observed=await p.evaluate(()=>window.observed);
  assert.ok(observed.interior>0 && !observed.off);
  console.log('ok played',type,dest,'choice',way+1,'stops',last+1,observed);
  await close(p);
  assert.equal(await p.evaluate(()=>Campus.state.way),way);
}
async function memory(p,ids) {
  const records=[];
  await p.emulateMedia({reducedMotion:'reduce'});
  for (const id of ids) {
    await p.evaluate(dest=>app.tour('S1-ENTRY',dest),id);
    await at(p,0);
    const last=await p.evaluate(()=>Tour.debug.last);
    for(let i=1;i<=last;i++){await tap(p,'tNext');await at(p,i);}
    await close(p);
    records.push(await p.evaluate(()=>app.Scene.memory));
    console.log('released',id,records.at(-1));
  }
  console.log('ten destinations',ids,records);
  assert.equal(records.length,10);
  for(const r of records.slice(1)) assert.deepEqual(r,records[0]);
}
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try {
    const p=await b.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'no-preference'});
    p.on('pageerror',e=>errors.push(e.stack));
    await p.addInitScript(()=>{sessionStorage.setItem('splash',Date.now());localStorage.setItem('ui.lang','th');});
    await p.route('**/looks.json',r=>r.fulfill({status:404,body:''}));
    await p.goto(url+'#tour/R4-LAB');await at(p,0);
    assert.equal(await p.evaluate(()=>Tour.debug.dest),'R4-LAB');
    assert.ok(await p.evaluate(()=>Tour.debug.highlights.includes('S1-XA')));
    assert.match(await p.innerText('#tSay'),/แล้วเลี้ยวซ้าย/);
    assert.ok(await p.locator('#tMap .tPoint').count()>0);
    await tap(p,'tNext');await at(p,1);
    assert.match(await p.innerText('#tSay'),/จุดสังเกต/);
    await close(p);
    await p.evaluate(()=>location.hash='tour/unknown-destination');
    await p.waitForFunction(()=>!location.hash);
    assert.equal(await p.isVisible('#tour'),false);
    await p.evaluate(()=>location.hash='tour');await at(p,0);await close(p);
    await p.evaluate(()=>{
      const old=app.Scene.preview;
      app.Scene.preview=()=>{
        const view=old(), render=view.render;
        window.observed={frames:0,interior:0,off:0};
        view.render=lens=>{
          render(lens);
          const d=Tour.debug; let {x,z}=lens.position;
          // หน้าประตูที่ผนังใกล้กว่า 1.5 ม. กล้องถอยจากจุดยืนได้ไม่เกิน 0.5 ม. ขณะเงยดูป้าย จุดยืนต้องอยู่บนเส้นทางเสมอ
          if (d.eye.p>0 && Math.hypot(x-d.eye.x,z-d.eye.y)<=.51) ({x,y:z}=d.eye);
          observed.frames++;
          if(d.stops.some(n=>n.x===x && n.y===z && n.floor===d.eye.floor)) return;
          observed.interior++;
          if(!d.legs.some(l=>l.kind==='walk' && l.points.slice(1).some((b,j)=>{
            const a=l.points[j], dx=b.x-a.x,dy=b.y-a.y;
            const f=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.y)*dy)/(dx*dx+dy*dy)));
            return [a.floor,b.floor].includes(d.eye.floor) && Math.hypot(x-a.x-f*dx,z-a.y-f*dy)<1e-5;
          }))) observed.off++;
        };
        return view;
      };
    });
    await p.evaluate(()=>Campus.open({from:'S1-ENTRY',to:'R4-LAB'}));
    await p.evaluate(()=>{
      const original=app.ways;
      try {
        app.ways=()=>[];
        Campus.open({from:'S1-ENTRY',to:'R4-LAB'});
        if (!document.getElementById('cTour').hidden || Tour.plan().length) throw Error('no route');
      } finally {
        app.ways=original;
        Campus.open({from:'S1-ENTRY',to:'R4-LAB'});
      }
    });
    await p.tap('#mWheel');
    await p.tap('#cTour'); await at(p,0);
    assert.ok(await p.evaluate(()=>app.S.wheel && Tour.debug.legs.every(l=>l.kind!=='stairs') &&
      app.ways('S1-ENTRY','R4-LAB')[Tour.debug.way].path.every(x=>x.e.wheelchair_ok)));
    await close(p);await p.tap('#mWalk');
    const report=await p.evaluate(checkRoutes);
    console.log('coverage',JSON.stringify(report));
    assert.ok(report.reachable>0);assert.deepEqual(report.failures,[]);
    for (const t of ['longest','stairs','outside']) await play(p,report[t],t);
    await memory(p,report.buildings.slice(0,10));
    assert.deepEqual(errors,[]);console.log('ok tours B+C');
  }finally{await b.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1;});
