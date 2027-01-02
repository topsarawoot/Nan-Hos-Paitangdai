// จำลองเซนเซอร์มือถือซ้ำเหตุการณ์จริงหน้าห้องผ่าตัด 31 ธ.ค. 2569 (เปิด draft/run.sh ค้างไว้ก่อน แล้ว npm i playwright)
const assert = require('node:assert/strict');
require('./gps-field.js').checks();
require('./survey.js').checks();
require('./locate.js').checks();
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const c=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2,hasTouch:true,isMobile:true,permissions:['camera']});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
// Run a real classic Worker in Chromium with the same local assets as the draft.
await p.goto('http://localhost:8140/manifest.json');
const workerResult = await p.evaluate(async () => {
  const [map, walk] = await Promise.all(['map.json','walk.geojson'].map(url=>fetch(url).then(r=>r.json())));
  const worker = new Worker('js/locate.worker.js');
  let id=0;
  const send = (type, payload) => new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('worker timeout')),5000);
    worker.onerror=e=>reject(Error(e.message));
    worker.onmessage=({data})=>{
      clearTimeout(timer);
      if(data.error || data.id!==id) reject(Error(data.error||'worker order'));
      else resolve(data);
    };
    worker.postMessage({type,id:++id,...payload});
  });
  try {
    await send('init',{walk,edges:map.edges,x:62,y:-21.5,heading:0,yaw:137,edge:'N3-O__N3-Y',route:['N3-O__N3-Y','N3-Y__Y3-JS'],floor:3,seed:7});
    const step=await send('step',{k:2,yaw:137});
    const fix=await send('fix',{x:62,y:-26,heading:0,spread:0});
    const floor=await send('setFloor',{x:36,y:62,heading:0,floor:1});
    return [step.y < -22 && step.conf >= .55,fix.y,floor.edge,step.action,fix.turns,floor.turns];
  } finally { worker.terminate(); }
});
assert.deepEqual(workerResult,[true,-26,'R1-OUT__R1-MAIN','straight',0,0]);
console.log('ok locate Worker init, step, fix, setFloor');
async function open(a,d,choice=0,pf=0){await p.goto('http://localhost:8140/?pf='+pf+'&r='+Math.random(),{waitUntil:'load'});await p.waitForFunction(()=>window.app?.map);await p.waitForTimeout(1500);
 if (pf) await p.evaluate(()=>{
   window.requests=[]; window.replies=[];
   const WorkerImpl=window.Worker;
   window.Worker=class extends WorkerImpl {
     postMessage(m) {
       requests.push({type:m.type,id:m.id,edge:m.edge,route:m.route,yaw:m.yaw,k:m.k});
       if (m.type==='step' && window.testAction) {
         const action=window.testAction;
         queueMicrotask(()=>this.onmessage({data:{id:m.id,edge:'N3-O__N3-Y',along:4,
           conf:.4,reason:'along',off:0,action}}));
         return;
       }
       if (m.type==='step' && window.hang) {
         const handler=this.onmessage;
         window.late=()=>handler.call(this,{data:{id:m.id,conf:0,reason:'direction',edge:'N3-O__N3-Y',along:12,off:0}});
         return;
       }
       super.postMessage(m);
     }
     constructor(...args) {
       super(...args);
       this.addEventListener('message',e=>replies.push(e.data));
     }
   };
 });
 await p.evaluate(() => {
   window.T = 0; window.base = 137; window.go = true;
   window.rotate = () => dispatchEvent(new DeviceOrientationEvent('deviceorientation', {
     alpha: ((base - T) % 360 + 360) % 360, beta: 90, gamma: 0
   }));
   window.steadyMotion = () => dispatchEvent(new DeviceMotionEvent('devicemotion', {
     accelerationIncludingGravity: { x: 0, y: 9.8, z: 0 }, interval: 50
   }));
   setInterval(() => { if (go) { rotate(); steadyMotion(); } }, 50);
 });
 await p.evaluate(([a,d,choice])=>{const A=app;A.keep(A.ways(a,d)[choice].path);A.S.start=a;A.S.known=true;A.S.manual=true;A.S.sim=true;A.plan(d);A.S.sim=false;},[a,d,choice]);await p.evaluate(()=>document.getElementById('startAr').click());await p.waitForFunction(()=>document.getElementById('dCal').open,null,{timeout:30000});await p.waitForTimeout(400)}
const st=()=>p.evaluate(()=>{const s=app.S.steps[app.S.idx];return{idx:app.S.idx,leg:s?.from+'>'+s?.to,want:s?.h,dist:s?.dist,cam:Math.round(((app.Scene.view.h%360)+360)%360),true:T,pos:[app.Scene.pose.x,app.Scene.pose.z].map(v=>+v.toFixed(1)),dlg:document.getElementById('dCal').open&&document.getElementById('dCalT').textContent,opts:[...document.querySelectorAll('#calPick button')].map(b=>b.textContent.trim()).join('|')}});
const tap = async t => {
  await p.evaluate(t => {
    // ส่งตัวอย่างล่าสุดก่อนยืนยันทิศ แม้เฟรมกล้องทำให้ timer มาช้า
    if (go) { rotate(); steadyMotion(); }
    const button = [...document.querySelectorAll('#calPick button')].find(b => b.textContent.includes(t));
    if (!button || !document.getElementById('dCal').open) throw Error('Missing choice: ' + t);
    button.click();
  }, t);
  await p.waitForTimeout(900);
};
// ส่งตัวอย่างครบทุกก้าวแม้การวาด WebGL จะช้ากว่าเซ็นเซอร์
const walk=async ms=>{await stride(Math.round(ms * .0017), await p.evaluate(()=>T)); await p.waitForTimeout(500)};
const turn=async t=>{await p.evaluate(t=>{T=t},t);await p.waitForTimeout(1200)};
// A เหตุการณ์จริง: ยืนในทางเดินหน้า OR หันไปทางกระถางต้นไม้ (เหนือ) ห้องอยู่ซ้าย
await open('O3-OR','V3-URO');await turn(0);console.log('A0',await st());await p.screenshot({path:'/tmp/ar0.png'});await tap('ซ้ายมือ');console.log('A1',await st());await p.screenshot({path:'/tmp/ar1.png'});await walk(6000);console.log('A2 เดินเหนือ',await st());assert.ok((await st()).pos[1] < (await p.evaluate(()=>app.node('N3-O').y)) - 4);await p.evaluate(()=>document.getElementById('next').click());await p.waitForTimeout(700);await turn(90);console.log('A3 เลี้ยวขวาขึ้นทางลาด',await st());await p.screenshot({path:'/tmp/ar2.png'});
// B ตอบผิด แล้วเดินไปตามทางจริง
await open('O3-OR','V3-URO');await turn(0);await tap('ซ้ายมือ');await p.evaluate(()=>{base+=80});await p.waitForTimeout(900);console.log('B1 ทิศเพี้ยน 80',await st());await walk(6000);console.log('B2',await st());await p.screenshot({path:'/tmp/ar3.png'});assert.ok((await st()).dlg);await tap('มาถูกทาง');console.log('B3',await st());
// C เพี้ยน 40 องศา เดินจบช่วงแล้วกดถึงจุดนี้
await open('O3-OR','V3-URO');await turn(0);await tap('ซ้ายมือ');await p.evaluate(()=>{base+=40});await walk(7000);console.log('C1',await st());if((await st()).dlg)await tap('มาถูกทาง');await p.evaluate(()=>document.getElementById('next').click());await p.waitForTimeout(900);console.log('C2',await st());
// D เริ่มที่ทางแยก
await open('N3-Y','V3-URO');await turn(90);console.log('D0',await st());await p.screenshot({path:'/tmp/ar4.png'});
// E เลี้ยวแล้วแต่แผนที่ยาวกว่าจริง
await open('O3-OR','V3-URO');await turn(0);await tap('ซ้ายมือ');await walk(2500);await turn(90);await walk(5500);console.log('E',await st());assert.equal((await st()).idx,0,'ยังไม่ถึงทางแยก');await p.screenshot({path:'/tmp/ar5.png'});
// ก้าวที่กำหนดเวลาจากข้อมูลจำลอง ไม่ขึ้นกับความเร็วการวาดภาพของเครื่องทดสอบ
async function stride(n, heading) {
  await p.evaluate(([n, h]) => {
    window.T = h; rotate();
    window.simClock ??= performance.now() + 2500;
    for (let i = 0; i < n * 12; i++) {
      const e = new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: {
        x: 0, y: 9.8 + 3 * Math.sin(i * Math.PI / 6), z: 0 }, interval: 50 });
      Object.defineProperty(e, 'timeStamp', { value: simClock += 50 });
      dispatchEvent(e);
    }
  }, [n, heading]);
}
async function corridor() {
  await open('O3-OR','V3-URO'); await tap('ซ้ายมือ');
  assert.equal((await st()).leg, 'N3-O>N3-Y');
}
async function guidance() {
  await p.waitForTimeout(300);
  return p.evaluate(() => ({
    low: !document.getElementById('uncertain').hidden,
    pin: !document.getElementById('wp').hidden,
    detail: app.Scene.view.detail,
    text: document.getElementById('say').textContent
  }));
}
// F มองทางขวาขณะหยุดอยู่ใกล้แยก ต้องไม่ข้ามจุดเอง
await corridor(); await stride(24, 0); await stride(0, 90); await p.waitForTimeout(2200);
assert.equal((await st()).idx, 0, 'หันมือถืออย่างเดียวไม่ใช่การเลี้ยว');
await stride(3, 90);
assert.equal((await st()).leg, 'N3-Y>Y3-J', 'ต้องเดินต่อในทิศใหม่จึงจะข้ามแยก');
assert.ok((await st()).pos[0] > await p.evaluate(()=>app.node('N3-Y').x), 'เก็บระยะหลังเลี้ยว');
console.log('ok F stationary turn, then walk');
// G ทิศเพี้ยนตั้งแต่เริ่ม ต้องไม่เพิ่มระยะจนกว่าจะยืนยัน
await corridor(); const origin = (await st()).pos;
await stride(6, 80);
assert.deepEqual((await st()).pos, origin);
assert.ok((await st()).dlg, JSON.stringify(await guidance()));
let ui = await guidance();
assert.ok(ui.low && !ui.detail && !ui.pin && !/เมตร/.test(ui.text));
await tap('มาถูกทาง'); assert.ok(!(await guidance()).low);
await p.waitForFunction(() => Math.abs(app.Scene.view.h) < 8, null, {timeout: 8000});
console.log('ok G conflicting heading and recovery');
// H เดินเลยระยะในแผนที่โดยไม่เลี้ยว ต้องให้ยืนยัน ไม่เลื่อนไปช่วงถัดไปเอง
await corridor(); await stride(36, 0); ui = await guidance();
assert.ok(ui.low && !ui.detail && !ui.pin); assert.equal((await st()).idx,0);
for (const width of [360, 430]) {
  await p.setViewportSize({ width, height: 700 });
  const hud = await p.evaluate(() => {
    const get = id => document.getElementById(id).getBoundingClientRect();
    const note = document.getElementById('uncertain');
    return { fits: note.scrollWidth <= note.clientWidth, size: parseFloat(getComputedStyle(note).fontSize),
      tap: get('next').height, clear: get('top').bottom < 350 && get('foot').top > 350 };
  });
  assert.ok(hud.fits && hud.size >= 16 && hud.tap >= 48 && hud.clear, JSON.stringify(hud));
}
await p.setViewportSize({ width: 390, height: 700 });
await p.evaluate(()=>document.getElementById('next').click()); assert.equal((await st()).idx,0);
await tap('ถึงจุดนี้แล้ว'); assert.equal((await st()).idx,1);
assert.ok((await guidance()).detail);
console.log('ok H distance uncertainty and confirmation');
// I รถเข็นไม่นับก้าว และข้อมูลทิศที่หยุดส่งต้องไม่ขยับจุด
await corridor(); await p.evaluate(()=>{app.S.wheel=true}); await stride(8, 0);
assert.deepEqual((await st()).pos,origin);
await p.evaluate(()=>{app.S.wheel=false});
await stride(12, 12);
await p.waitForFunction(()=>Math.abs(app.Scene.view.h) < 8);
assert.ok((await st()).pos[1] < origin[1] - 5);
await p.evaluate(()=>{window.go=false});
await p.waitForFunction(()=>!document.getElementById('uncertain').hidden,null,{timeout:10000});
assert.ok((await guidance()).low, 'ไม่มีข้อมูลทิศใหม่');
console.log('ok I wheelchair and stale sensor');
// J เมื่อทิศแกว่งซ้ายขวา ไม่แก้ทิศตามค่าสุดท้าย
await corridor();
await stride(2, 65); await stride(2, -65); await stride(2, 65);
assert.ok((await guidance()).low);
assert.ok(!(await st()).opts.includes('มาถูกทาง'));
await tap('ยืนยันจุดที่อยู่'); await tap('เลือกจุดอื่น');
assert.equal(await p.evaluate(()=>Campus.state.to),'V3-URO');
assert.equal(await p.evaluate(()=>app.S.view),'campus');
console.log('ok J mixed headings and choose another point');
// J2 ตั้งทิศจากหน้า รพ.: ใช้ได้ทุกจุดเริ่ม ทั้งจุดที่มีประตูและทางแยก
for (const [a,d] of [['O3-OR','V3-URO'],['O-GATE','S1-DROP'],['N-CAFE','S1-DROP']]) { await open(a,d); assert.ok((await st()).opts.includes('หันไปทางหน้า รพ.'),a); await tap('หันไปทางหน้า รพ.'); const c=(await st()).cam; assert.ok(Math.abs(c-180)<=3,`${a} กล้องควรหัน 180 ได้ ${c}`); }
console.log('ok J2 hospital front as a heading choice');
// K เดินมาถึงลานหน้า รพ. แล้วเลี้ยวผิดฝั่ง ห้ามย้ายเพราะหันเครื่องหรือแค่สองก้าว
await open('O-GATE','S1-DROP');await tap('ข้างหน้า');
await stride(13,0);await stride(2,270);
assert.equal((await st()).leg,'O-GATE>O-J');
await stride(4,270);
assert.equal((await st()).leg,'O-LN>S1-DROP','คิดทางกลับจากแขนงที่เดินผิด');
assert.equal(await p.evaluate(()=>app.S.dest),'S1-DROP');
assert.ok((await st()).pos[0] > 62 && (await st()).pos[0] < 65,'ไม่กระโดดถึงปลายแขนง');
assert.ok((await guidance()).low && !(await guidance()).detail);
await p.evaluate(()=>document.getElementById('next').click());
await tap('ใช้ทางใหม่');
assert.ok(!(await guidance()).low);
assert.ok(!/เมตร/.test((await guidance()).text),'ไม่อ่านระยะเต็มเมื่อเริ่มกลางช่วง');
assert.equal(await p.evaluate(()=>app.S.steps.at(-1).to),'S1-DROP');
console.log('ok K wrong turn, projected return and confirmation');
// L ทางแยกกลางช่วงยาวที่ถูกรวมเป็นคำสั่งเดียว
await open('N3-Y','V3-URO'); await turn(90);await tap('หน้าบันได');
await stride(18,90); await stride(6,180);
assert.equal((await st()).leg,'Y3-ST>Y3-JS');
assert.equal(await p.evaluate(()=>app.S.dest),'V3-URO');
await p.evaluate(()=>document.getElementById('next').click());
await tap('ยังอยู่ทางเดิม');
assert.equal((await st()).leg,'N3-Y>Y3-J');
assert.ok((await guidance()).low,'ต้องตรวจทิศก่อนเดินต่อ');
console.log('ok L internal fork and rejection of estimated position');
// M เดินเลยจุดที่ต้องเลี้ยว ต้องมีทางตรงจริงจึงจะคิดใหม่
await open('O-GATE','S1-RP');await tap('ข้างหน้า');
await stride(13,0);await stride(3,90);assert.equal((await st()).leg,'O-J>S1-DROP');
await stride(18,90);
assert.ok((await guidance()).low && !(await guidance()).detail, 'เดินเลยแยกต้องซ่อนระยะระหว่างประเมิน');
await stride(5,90);
assert.equal((await st()).leg,'S1-OUT>S1-DROP');
assert.equal(await p.evaluate(()=>app.S.steps.at(-1).to),'S1-RP');
console.log('ok M missed turn with straight continuation');
// N เคารพทางที่สอง และไม่ย้ายผู้ใช้ไปทางปิด
await open('O-GATE','V3-URO',1);await tap('ข้างหน้า');
assert.equal(await p.evaluate(()=>app.S.steps[1].to),'O-LN');
await stride(13,0);await stride(3,270);
assert.equal((await st()).leg,'O-J>O-LN');
console.log('ok N correct turn on second choice');
await open('O-GATE','S1-DROP');await tap('ข้างหน้า');
await p.evaluate(()=>{app.map.edges.find(e=>e.id==='O-LN__O-J').closed=true});
await stride(13,0);await stride(6,270);
assert.equal((await st()).leg,'O-GATE>O-J');
assert.ok((await st()).dlg);
console.log('ok O closed branch cannot be inferred');
// Worker enabled. Observe the real worker, then deliberately suppress one reply.
async function tracked(gate=false) {
  if (gate) await open('O-GATE','S1-DROP',0,1);
  else await open('O3-OR','V3-URO',0,1);
  // Isolate the real 100 ms worker deadline from software GPU and QR decoding.
  // A–O above exercise the full renderer. The sensor events and worker stay real.
  await p.evaluate(()=>{ document.getElementById('gl').style.display='none'; Sense.readQr=async()=>null; });
  await p.waitForTimeout(800);
  await tap(gate?'ข้างหน้า':'ซ้ายมือ');
  await p.waitForFunction(()=>window.requests.some(m=>m.type==='init'),null,{timeout:5000});
  const m=await p.evaluate(()=>requests.find(m=>m.type==='init'));
  assert.ok(Number.isFinite(m.yaw) && Math.abs(m.yaw)>1 && m.route[0]===m.edge);
  assert.equal(m.edge,gate?'O-J__O-GATE':'N3-O__N3-Y');
}
await tracked();
const initial=(await st()).pos;
await stride(4,0);
await p.waitForFunction(()=>replies.some(q=>q.along>1.5),null,{timeout:5000});
await stride(1,70); await stride(2,0);
await p.waitForFunction(()=>replies.some(q=>q.pending===1),null,{timeout:5000});
assert.ok(!(await guidance()).low && !(await st()).dlg);
assert.ok((await st()).pos[1]<initial[1]-2);
await stride(2,70);
await p.waitForFunction(()=>requests.some(m=>m.type==='flush'),null,{timeout:5000});
console.log('ok P active PF, short glance and idle flush');
await tracked();
await p.evaluate(()=>window.hang=true);
await stride(5,0); await p.waitForTimeout(350);
const timeoutPos=(await st()).pos;
assert.ok(timeoutPos[1]<initial[1]-2,'use pending steps on timeout');
const sent=await p.evaluate(()=>requests.length);
await p.evaluate(()=>window.late());
await p.waitForTimeout(200);
assert.deepEqual((await st()).pos,timeoutPos);
await stride(3,0);
assert.equal(await p.evaluate(()=>requests.length),sent,'no retry in same leg');
assert.ok((await st()).pos[1]<timeoutPos[1]-1);
console.log('ok Q hung worker, delayed answer ignored, fallback locked');
await tracked();
await p.evaluate(()=>{
  window.hang=true;
  window.oldStep=app.S.idx;
});
await stride(3,0);
await p.evaluate(()=>{document.getElementById('next').click(); window.late()});
assert.equal((await st()).idx,1);
assert.ok(!(await st()).dlg && !(await guidance()).low);
console.log('ok R old leg answer ignored');
await tracked();
await stride(27,0); await stride(5,90);
await p.waitForFunction(()=>app.S.idx===1,null,{timeout:5000});
assert.equal((await st()).leg,'N3-Y>Y3-J');
assert.ok((await st()).pos[0]>62);
assert.equal(await p.evaluate(()=>requests.filter(m=>m.type==='fix').length),1);
console.log('ok S automatic turn across instructions without a new fix');
await tracked(true);
await stride(13,0); await stride(9,270);
await p.waitForFunction(()=>app.S.steps[0].from==='O-LN',null,{timeout:5000});
assert.equal((await st()).leg,'O-LN>S1-DROP');
assert.ok((await guidance()).low);
await p.evaluate(()=>document.getElementById('next').click());
assert.ok((await st()).opts.includes('ใช้ทางใหม่'));
console.log('ok T PF wrong fork requires route review');
await tracked();
await p.evaluate(()=>window.testAction='straight');
await stride(3,0);
assert.match((await guidance()).text,/ตรง/);
assert.ok(!(await st()).dlg && !(await guidance()).detail);
await p.evaluate(()=>window.testAction='conflict');
await stride(2,0);
await p.waitForFunction(()=>document.getElementById('dCal').open);
assert.ok(!(await p.evaluate(()=>app.Scene.view.guiding)));
assert.equal((await st()).idx,0);
console.log('ok U shared straight cue, conflicting actions hide arrow and ask');
assert.deepEqual(er, []); console.log('errors',er);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
