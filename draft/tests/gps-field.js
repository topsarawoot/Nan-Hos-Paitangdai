// ใช้พิกัดสังเคราะห์ที่เส้นศูนย์สูตรเท่านั้น ไม่ใช่ข้อมูลโรงพยาบาล
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const dir = path.resolve(__dirname,'../../lab/system-b');
function checks() {
  const html = fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const code = html.split('<script id="engine">')[1].split('</script>')[0];
  const G = vm.runInNewContext(code + '\nGPS');
  const point = (x,y=0) => [x/111195,y/111195];
  const line = [point(-80),point(0)];
  const near = (a,b) => assert.ok(Math.abs(a-b)<.1, a+' ≠ '+b);
  near(G.distance(point(0), point(12)),12);
  near(G.bearing(point(0),point(0,5)),0);
  near(G.bearing(point(0),point(10)),90);
  near(G.snap(point(-10,4),line).gap,4);
  near(G.snap(point(6),line).gap,6);
  near(G.snap(point(-30,5),line).left,30);
  near(G.snap(point(-5,2),[point(-9),point(-9),point(0),point(0,30)]).left,35);
  let f=G.filter(), t=100000;
  const read=(x,y=0,accuracy=5,time=t+=1000,now=time) =>
    f.read({timestamp:time,coords:{longitude:point(x)[0],latitude:point(0,y)[1],accuracy}}, now, point(0),12,line);
  assert.equal(read(-30,0,25).state,'walking');
  near(G.distance(read(-10).smooth,point(-23)),0);
  assert.equal(read(0,0,26).state,'weak');
  assert.equal(read(-30,40).state,'off');
  f=G.filter();
  assert.equal(read(-5,15).hits,0,'ถ้าดึงเข้าเส้นแล้วดูใกล้แต่จุดจริงไกล ต้องไม่ยืนยัน');
  assert.equal(read(-5,15).hits,0);
  f=G.filter();
  assert.equal(read(-4).hits,1);
  assert.equal(read(-4,0,5,t).state,'stale');
  assert.equal(read(-4).hits,1);
  assert.equal(read(-3,0,22).hits,0);
  assert.equal(read(-4).hits,1);
  assert.equal(read(-3).state,'door');
  f=G.filter();
  assert.equal(read(0).hits,1);
  t+=12000; assert.equal(read(0).hits,1);
  assert.equal(read(0,0,5,t+1,t+10000).state,'stale');
  assert.equal(read(0,0,NaN).state,'weak');
  assert.equal(G.filter().read({timestamp:t,coords:{longitude:0,latitude:0,accuracy:8}},t).state,'survey');
  console.log('ok GPS filter, path projection, bearing, door and stale samples');
}
module.exports = {checks};
if (require.main === module) {
  checks();
  browserTest().catch(e=>{console.error(e); process.exit(1);});
}

async function browserTest() {
  const server = require('node:http').createServer((req,res)=>{
    const file = req.url === '/lab/system-b/' ? 'index.html' : req.url.split('/').pop();
    if (!['index.html','sw.js'].includes(file)) { res.writeHead(404).end(); return; }
    res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'text/html; charset=utf-8');
    res.end(fs.readFileSync(path.join(dir,file)));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url = 'http://127.0.0.1:'+server.address().port+'/lab/system-b/';
  const browser = await require('playwright').chromium.launch();
  try {
    const c = await browser.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true});
    const p=await c.newPage(), errors=[], calls=[];
    p.on('pageerror',e=>errors.push(e.message));
    c.on('request',r=>calls.push(r.url()));
    await p.addInitScript(()=>{
      window.seq=0;
      Object.defineProperty(navigator,'geolocation',{value:{
        watchPosition(ok,fail,opts){window.feed=ok;window.deny=fail;window.opts=opts;return 7},
        clearWatch(id){window.stopped=id}
      }});
      window.sendFix=(x,accuracy=5)=>feed({timestamp:window.seq=Math.max(Date.now(),window.seq+1),coords:{longitude:x/111195,latitude:0,accuracy}});
    });
    await p.goto(url);
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    const click=id=>p.locator('#'+id).click();
    const text=id=>p.locator('#'+id).innerText();
    await click('start');
    assert.deepEqual(await p.evaluate(()=>opts),{enableHighAccuracy:true,maximumAge:1000,timeout:5000});
    await p.evaluate(()=>sendFix(0,40)); assert.match(await text('status'),/ไม่นิ่ง/);
    await p.evaluate(()=>{for(let i=0;i<6;i++)sendFix(0)});
    assert.ok(await p.isVisible('#plot'), 'ผังต้องแสดงเมื่อมีตำแหน่ง');
    assert.ok(await p.locator('#pin').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
    await click('pin');
    await p.evaluate(()=>{sendFix(0);sendFix(0)});
    assert.ok(!await p.isVisible('#arrival'));
    await p.evaluate(()=>{for(let i=0;i<7;i++)sendFix(-32);for(let i=0;i<10;i++)sendFix(-3)});
    await p.waitForSelector('#arrival');
    assert.equal(await p.evaluate(()=>stopped),7);
    await click('inside');
    assert.match(await text('status'),/ครบ/);
    assert.ok(await p.evaluate(()=>!document.querySelector('#fixed').textContent && !document.querySelector('#plot').childElementCount && document.querySelector('#raw').textContent==='—'));
    await click('reset');
    await p.evaluate(()=>sendFix(-3)); assert.ok(!await p.isVisible('#arrival'));
    await click('start'); await p.evaluate(()=>deny({code:1})); assert.match(await text('status'),/อนุญาต/);
    await click('reset');
    const file=(name,data)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    const files=[
      file('walkways.geojson',{type:'FeatureCollection',features:[{type:'Feature',properties:{id:'W',name:'ทางทดสอบ',wheelchair:true},geometry:{type:'LineString',coordinates:[[-.0006,0],[0,0]]}}]}),
      file('nodes.json',{nodes:[{id:'E',label:'ประตู A',type:'entrance',coords:[0,0]},{id:'L',label:'จุด B',indoor_only:true}],edges:[{id:'X',from:'E',to:'L',mode:'indoor',wheelchair:true}]}),
      file('indoor_cards.json',{X:{title:'โถงทดสอบ',instruction:'ไปยังจุด B',image_url:'https://example.org/not-allowed.webp'}})
    ];
    await p.setInputFiles('#files',files); await p.waitForFunction(()=>document.querySelector('#door').options.length>1);
    await p.selectOption('#door','E');
    await p.check('#wheel');
    await click('start');
    await p.evaluate(()=>sendFix(-30));
    assert.ok(await p.isVisible('#plot'));
    assert.ok(await p.locator('#plot polyline').evaluate(el=>el.getTotalLength()>0));
    assert.ok(!await p.isVisible('#arrow'));
    await p.evaluate(()=>sendFix(-30,35));
    assert.ok(!await p.isVisible('#plot'));
    assert.ok(!await p.isVisible('#compass'));
    await p.evaluate(()=>{sendFix(-15);sendFix(-10);sendFix(-5);sendFix(-3);sendFix(-3)});
    await p.waitForSelector('#arrival'); await click('inside');
    assert.match(await text('card'),/โถงทดสอบ/);
    await click('nextCard'); assert.match(await text('status'),/ครบ/);
    await click('reset');
    assert.ok(await p.evaluate(()=>!document.querySelector('#stepText').textContent && !document.querySelector('#files').files.length));
    const stairs=file('walkways.geojson',{type:'FeatureCollection',features:[{properties:{id:'S',wheelchair:true,surface:'stairs'},geometry:{type:'LineString',coordinates:[[-.0006,0],[0,0]]}}]});
    await p.locator('#settings summary').click();
    await p.check('#wheel');
    await p.setInputFiles('#files',[stairs,files[1]]);
    await p.waitForFunction(()=>document.querySelector('#door').options.length>1);
    assert.ok(await p.isChecked('#wheel'));
    await p.selectOption('#door','E'); await click('start');
    assert.match(await text('status'),/เลือกทาง/);
    await click('lost');
    await p.locator('#choices button').first().click();
    assert.match(await text('status'),/ไม่มีการ์ด/);
    await click('reset');
    await p.setInputFiles('#files',[files[0],file('nodes.json',{nodes:[{id:'E',type:'entrance',coords:[1,111]}]})]);
    await p.waitForFunction(()=>document.querySelector('#dataStatus').textContent.includes('ตรวจ'));
    assert.equal(await p.evaluate(()=>document.querySelector('#door').options.length),1);
    assert.ok(await p.evaluate(()=>!localStorage.length && !sessionStorage.length));
    await c.setOffline(true); await p.reload(); await p.waitForSelector('#start');
    assert.equal(await p.evaluate(()=>document.querySelector('#door').options.length),1);
    assert.ok(calls.every(u=>[url,url+'index.html',url+'sw.js',new URL('/favicon.ico',url).href].includes(u)),calls.join(','));
    assert.deepEqual(errors,[]);
    console.log('ok survey, reset, permission, import, handoff, private/offline reload');
  } finally { await browser.close(); server.close(); }
}
