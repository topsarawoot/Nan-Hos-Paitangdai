// จำลองเซนเซอร์มือถือซ้ำเหตุการณ์จริงหน้าห้องผ่าตัด 31 ธ.ค. 2569 (เปิด draft/run.sh ค้างไว้ก่อน แล้ว npm i playwright)
const assert = require('node:assert/strict');
require('./gps-field.js').checks();
require('./survey.js').checks();
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const c=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2,hasTouch:true,isMobile:true,permissions:['camera']});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
async function open(a,d){await p.goto('http://localhost:8140/?r='+Math.random(),{waitUntil:'load'});await p.waitForFunction(()=>window.app?.map);await p.waitForTimeout(1500);
 await p.evaluate(() => {
   window.T = 0; window.base = 137; window.go = true;
   window.rotate = () => dispatchEvent(new DeviceOrientationEvent('deviceorientation', {
     alpha: ((base - T) % 360 + 360) % 360, beta: 90, gamma: 0
   }));
   window.rest = () => dispatchEvent(new DeviceMotionEvent('devicemotion', {
     accelerationIncludingGravity: { x: 0, y: 9.8, z: 0 }, interval: 50
   }));
   setInterval(() => { if (go) { rotate(); rest(); } }, 50);
 });
 await p.evaluate(([a,d])=>{const A=app;A.S.start=a;A.S.known=true;A.S.manual=true;A.S.sim=true;A.plan(d);A.S.sim=false;},[a,d]);await p.evaluate(()=>document.getElementById('startAr').click());await p.waitForFunction(()=>document.getElementById('dCal').open,null,{timeout:30000});await p.waitForTimeout(400)}
const st=()=>p.evaluate(()=>{const s=app.S.steps[app.S.idx];return{idx:app.S.idx,leg:s?.from+'>'+s?.to,want:s?.h,dist:s?.dist,cam:Math.round(((app.Scene.view.h%360)+360)%360),true:T,pos:[app.Scene.pose.x,app.Scene.pose.z].map(v=>+v.toFixed(1)),dlg:document.getElementById('dCal').open&&document.getElementById('dCalT').textContent,opts:[...document.querySelectorAll('#calPick button')].map(b=>b.textContent.trim()).join('|')}});
const tap = async t => {
  await p.evaluate(t => {
    // ส่งตัวอย่างล่าสุดก่อนยืนยันทิศ แม้เฟรมกล้องทำให้ timer มาช้า
    if (go) { rotate(); rest(); }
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
assert.deepEqual(er, []); console.log('errors',er);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
