// node draft/tests/tour.js 8140  (serve the draft map, include sw.js to check offline)
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const url='http://127.0.0.1:'+(process.argv[2]||8140)+'/';
const pilot=['S1-ENTRY','S1-XA','S1-XE','S1-JP','S1-LIFT','S5-LIFT','S5-W','R4-EX','R4-LAB'];
const errors=[];
async function page(browser,width,height,lang,theme,reduced,offline=false,noGL=false) {
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
    reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:offline?'allow':'block'});
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(({lang,theme,noGL})=>{
    sessionStorage.setItem('splash',Date.now());
    localStorage.setItem('ui.lang',lang);
    localStorage.setItem('ui.theme',theme);
    if (noGL) {
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...rest) {
        return type.includes('webgl') ? null : get.call(this,type,...rest);
      };
    }
  },{lang,theme,noGL});
  await p.goto(url);
  await p.waitForFunction(()=>window.app?.map && typeof app.Scene.ok==='boolean' && window.Campus?.state.ui==='home');
  assert.equal(await p.evaluate(()=>!!window.Tour || !!document.querySelector('script[src$="tour.js"]')),false);
  return p;
}

// Observe the rendered camera, not just the stop counter. Test each straight segment
// in both directions against the visible meshes (including instanced walls).
function observe() {
  const preview=app.Scene.preview;
  window.audit={frames:0,off:0,fade:0,interior:0,hits:[],rays:0};
  app.Scene.preview=()=>{
    const v=preview(), render=v.render;
    v.render=lens=>{
      render(lens);
      const d=Tour.debug, pos=lens.position, all=d.legs.filter(l=>l.kind==='walk');
      audit.frames++;
      const opacity=Number(document.getElementById('tView').style.opacity);
      if (opacity<1) audit.fade++;
      const match=all.some(l=>l.points.slice(1).some((b,j)=>{
        const a=l.points[j];
        if (![a.floor,b.floor].includes(d.eye.floor)) return false;
        const dx=b.x-a.x, dy=b.y-a.y;
        const k=Math.min(1,Math.max(0,((pos.x-a.x)*dx+(pos.z-a.y)*dy)/(dx*dx+dy*dy)));
        return Math.hypot(pos.x-a.x-k*dx,pos.z-a.y-k*dy)<1e-5;
      }));
      if (!match || pos.y!==1.55) audit.off++;
      if (!d.stops.some(n=>Math.hypot(n.x-pos.x,n.y-pos.z)<1e-5)) audit.interior++;
    };
    return v;
  };
  window.trace=()=>{
    const d=Tour.debug, s=d.legs[d.i];
    if (s?.kind!=='walk') return;
    const meshes=[];
    d.zones.forEach(z=>z.traverseVisible(o=>{ if(o.isMesh) meshes.push(o); }));
    for (let j=1;j<s.points.length;j++) for (const rev of [false,true]) {
      const a=s.points[rev?j:j-1], b=s.points[rev?j-1:j];
      const dir=new THREE.Vector3(b.x-a.x,0,b.y-a.y), length=dir.length();
      const ray=new THREE.Raycaster(new THREE.Vector3(a.x,1.55,a.y),dir.normalize(),0,length);
      audit.rays++;
      for (const h of ray.intersectObjects(meshes,false)) audit.hits.push([a.id,b.id,h.object.geometry.type,h.point.toArray()]);
    }
  };
}
const state=p=>p.evaluate(()=>{const {i,busy,paused,eye,auto}=Tour.debug;return {i,busy,paused,eye,auto};});
const at=(p,k)=>p.waitForFunction(k=>window.Tour?.debug?.i===k && !Tour.debug.busy && Tour.debug.frames>0,k,{timeout:60000});
const closed=p=>p.waitForFunction(()=>!window.Tour?.debug && !history.state?.tourLab);
const tap=(p,id)=>p.evaluate(id=>document.getElementById(id).click(),id);
async function check(p,i,lang) {
  await at(p,i);
  const info=await p.evaluate(()=>{
    trace();
    const {i,stops,eye}=Tour.debug, n=stops[i], r=document.getElementById('tour');
    const small=[...r.querySelectorAll('button')].filter(e=>e.offsetWidth && (e.offsetWidth<48||e.offsetHeight<48));
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    return {id:n.id,aligned:n.x===eye.x&&n.y===eye.y&&n.floor===eye.floor,small:small.map(el=>el.id),
      text:r.querySelector('#tSay').innerText,label:r.querySelector('#tNext').innerText,heading:eye.h,
      fits:r.scrollWidth<=r.clientWidth+1 && rect('tCard').bottom<=rect('tour').bottom &&
        (!rect('tWalk').height || rect('tWalk').bottom<=rect('tCard').top)};
  });
  assert.equal(info.id,pilot[i]);assert.ok(info.aligned);assert.deepEqual(info.small,[]);assert.ok(info.fits,JSON.stringify(info));
  if (i===2) assert.equal(info.heading,0,'face the corridor at S1-XE, not the end wall');
  if (i===4) assert.match(info.text,lang==='th'?/ขึ้นลิฟต์ไปชั้น\s*5/:/lift up to Floor\s*5/);
  if (i===5) assert.equal(info.heading,180);
  if (i===6) assert.match(info.text,lang==='th'?/สิริ.*5.*รังสี.*4/s:/5.*4/s);
  if (i===8) assert.equal(info.label,lang==='th'?'เริ่มนำทางไปที่นี่':'Guide me here');
}
async function run(browser,w,h,lang,theme,reduced,extra) {
  const p=await page(browser,w,h,lang,theme,reduced);
  await p.evaluate(observe);
  await p.tap('#tourLab'); await at(p,0);
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),theme);
  assert.deepEqual(await p.evaluate(()=>Tour.debug.stops.map(n=>n.id)),pilot);
  if (extra) {
    await p.tap('#tMap');
    assert.equal(await p.getAttribute('#tMap','aria-expanded'),'true');
    await p.tap('#tMap');
    const y=Math.floor(h*.4);
    for (let j=0;j<4;j++) {
      await p.mouse.move(w*.75,y);await p.mouse.down();await p.mouse.move(w*.25,y,{steps:4});await p.mouse.up();
      await p.waitForFunction(()=>document.querySelector('#tMap svg>g').getAttribute('transform').includes('rotate('+-Tour.debug.eye.h+')'));
      assert.ok(Math.abs(await p.evaluate(k=>Route.diff(Tour.debug.eye.h,k),(j+1)*90))<1);
    }
    await p.mouse.move(w*.75,y);await p.mouse.down();await p.mouse.move(w*.25,y);await p.mouse.up();
    await p.waitForTimeout(250);assert.ok(Math.abs((await state(p)).eye.h-90)<1);
  }
  for (let i=0;i<=8;i++) {
    await check(p,i,lang);
    if (i===8) break;
    if (extra && i===1) {
      assert.equal(await p.innerText('#tNext'),'เลี้ยวซ้าย');
      const y=Math.floor(h*.4);
      await p.mouse.move(w*.75,y);await p.mouse.down();await p.mouse.move(w*.25,y);await p.mouse.up();
      await p.waitForFunction(()=>document.getElementById('tNext').innerText==='เดินต่อ');
      assert.equal(await p.getAttribute('#tWalk','aria-label'),'เดินต่อ');
    }
    if (extra && i===0) {
      await p.evaluate(()=>{for (let n=0;n<15;n++) document.getElementById('tWalk').click();});
    } else if (extra && i===2) {
      await p.evaluate(()=>{const b=document.getElementById('tNext');b.click();b.click();});
      const paused=await state(p);assert.ok(paused.paused);
      await p.waitForTimeout(400); assert.deepEqual(await state(p),paused);
      await tap(p,'tNext');
    } else if (i===3) await p.tap('#tWalk');
    else await tap(p,'tNext');
  }
  for (let i=7;i>=0;i--) { await tap(p,'tPrev');await at(p,i); }
  const audit=await p.evaluate(()=>window.audit);
  assert.equal(audit.off,0);assert.deepEqual(audit.hits,[]);assert.equal(audit.rays,22);
  if (reduced) {assert.equal(audit.interior,0); assert.ok(audit.fade>0);}
  else assert.ok(audit.interior>20);
  console.log('ok',w,h,lang,theme,reduced?'fade':'walk',audit);
  await p.keyboard.press('Escape');await closed(p);
  if (extra) await lifecycle(p);
  await p.close();
}
async function lifecycle(p) {
  const before=await p.evaluate(()=>app.Scene.memory);
  for (let j=0;j<20;j++) {
    await p.evaluate(()=>app.tour());await at(p,0);
    if (!j) await p.goBack();
    else await tap(p,'tX');
    await closed(p);
  }
  const after=await p.evaluate(()=>app.Scene.memory);
  assert.deepEqual(after,before);
  const frames=await p.evaluate(()=>audit.frames);await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>audit.frames),frames);
  console.log('ok Back, Esc, 20 cycles, stopped rendering',before,after);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.evaluate(()=>app.tour()); await at(p,0);
  await tap(p,'tAuto');
  await p.waitForFunction(()=>Tour.debug.i===8 && !Tour.debug.auto,null,{timeout:90000});
  assert.equal(await p.evaluate(()=>app.S.known),false);
  await tap(p,'tNext');await closed(p);
  await p.waitForFunction(()=>Campus.state.ui==='where' && Campus.state.to==='R4-LAB');
  assert.equal(await p.evaluate(()=>app.S.known),false);
  await p.evaluate(()=>{
    const s=app.S; s.sim=true;s.voice=false;s.known=true;s.start='S1-ENTRY';s.dest='S1-LIFT';s.idx=0;
    s.steps=app.route(s.start,s.dest);app.begin();app.Scene.look(22,3);
  });
  await p.waitForFunction(()=>Math.abs(app.Scene.view.h-22)<1);
  const nav=()=>p.evaluate(()=>({pose:app.Scene.pose,view:app.S.view,idx:app.S.idx,start:app.S.start,dest:app.S.dest,
    steps:app.S.steps,detail:app.Scene.view.detail,parent:document.getElementById('gl').parentElement.id,
    label:document.getElementById('say').innerText,pin:document.getElementById('wpName').innerText}));
  const was=await nav();
  await p.evaluate(()=>app.tour());await at(p,0);
  await tap(p,'tNext');await at(p,1);await tap(p,'tNext');await tap(p,'tX');await closed(p);
  assert.deepEqual(await nav(),was);
  await p.evaluate(()=>app.advance());await p.waitForFunction(()=>app.S.idx===1);
  console.log('ok automatic playback, ask start, restore running navigation and advance');
}
async function modes(browser) {
  const n=await page(browser,360,640,'th','light',true,false,true);
  assert.equal(await n.isVisible('#tourLab'),false);
  await n.tap('#xAsk');await n.waitForSelector('#cqTo');
  await n.close();console.log('ok no WebGL, search available');
  if ((await (await fetch(url+'sw.js')).status)!==200) return console.log('SKIP offline (serve sw.js to enable)');
  const p=await page(browser,360,640,'th','dark',true,true);
  await p.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(r=>navigator.serviceWorker.oncontrollerchange=r);
    for (const url of ['js/tour.js','js/tour.css','js/landmarks.js','js/guidance.js','js/locate.worker.js',
      'js/gps.js','js/game/plaza.js','js/game/atlas.js','looks.json']) if (!await caches.match(url)) throw Error(url);
  });
  await p.context().setOffline(true);
  await p.evaluate(async()=>{
    const [map,walk]=await Promise.all(['map.json','walk.geojson'].map(url=>fetch(url).then(r=>r.json())));
    const w=new Worker('js/locate.worker.js');
    let timer;
    try {
      await new Promise((resolve,reject)=>{
        timer=setTimeout(()=>reject(Error('offline worker timeout')),5000);
        w.onerror=()=>reject(Error('offline worker import'));
        w.onmessage=({data})=>data.id===1 && data.edge==='N3-O__N3-Y' && data.turns===0
          ? resolve() : reject(Error(data.error || 'offline worker init'));
        w.postMessage({type:'init',id:1,walk,edges:map.edges,x:62,y:-21.5,heading:0,
          yaw:137,edge:'N3-O__N3-Y',floor:3,seed:7});
      });
    } finally { clearTimeout(timer); w.terminate(); }
  });
  await p.tap('#tourLab');await at(p,0);await tap(p,'tNext');await at(p,1);
  await p.close();console.log('ok offline first open from cache');
}
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try {
    await modes(browser);
    for (const [w,h] of [[360,640],[430,900]]) for (const lang of ['th','en']) for (const theme of ['light','dark']) {
      const live=w===360 ? lang==='th' && theme==='light' : lang==='en' && theme==='dark';
      await run(browser,w,h,lang,theme,!live,w===360 && live);
    }
    assert.deepEqual(errors,[]);console.log('ok tour A');
  } finally {await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1;});
