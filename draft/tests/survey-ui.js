// Exercise the standalone repository page with synthetic fixes and no live permission.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const [width,colorScheme] of [[360,'light'],[430,'dark']]){
      const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width,height:760},colorScheme});
      page.setDefaultTimeout(4000);
      const errors=[],network=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
      page.on('dialog',d=>d.accept());
      await page.addInitScript(()=>{
        let time=100000;
        Date.now=()=>time;
        Object.defineProperty(navigator,'geolocation',{value:{
          watchPosition(ok,err){window.sampleFix=(accuracy=5)=>ok({timestamp:time+=1000,coords:{longitude:0,latitude:0,accuracy}});window.failFix=err;return 2},
          clearWatch(id){window.cleared=id}
        }});
      });
      await page.goto(pathToFileURL(path.resolve(__dirname,'../../lab/survey/index.html')).href);
      const click=id=>page.click('#'+id), text=id=>page.innerText('#'+id);
      const layout=async()=>assert.ok(await page.evaluate(()=>innerWidth>=document.documentElement.scrollWidth &&
        [...document.querySelectorAll('button,select')].every(el=>!el.offsetHeight||el.offsetHeight>=48)));
      const get=async id=>{
        const [download]=await Promise.all([page.waitForEvent('download'),click(id)]);
        return JSON.parse(fs.readFileSync(await download.path(),'utf8'));
      };
      await layout();
      await click('action');await page.evaluate(()=>failFix({code:1}));
      assert.match(await text('message'),/สิทธิ์/);
      await click('action');await page.evaluate(()=>sampleFix(27));
      assert.match(await text('message'),/ไม่นิ่ง/);
      await click('cancel');await page.evaluate(()=>sampleFix());assert.ok(!await page.isVisible('#values'));
      await click('skip');await page.click('[data-reason="รอตรวจซ้ำ"]');
      assert.match(await text('code'),/O-J/);
      await page.fill('#search','R1-MAIN');
      await page.click('[data-id="R1-MAIN"]');
      await click('action');await page.evaluate(()=>{for(let i=0;i<7;i++)sampleFix()});
      assert.equal(await page.evaluate(()=>window.cleared),2);
      await layout();
      assert.ok(await page.isDisabled('#action'));assert.match(await text('count'),/ 0 /);
      await page.selectOption('#cover','roof');await page.check('#entrance');await click('action');
      assert.match(await text('count'),/ 1 /);
      await click('again');await page.evaluate(()=>sampleFix());await click('cancel');
      await click('filesBtn');await layout();
      const data=await get('download'), doors=await get('doors');
      assert.equal(data.features.length,1);
      assert.equal(data.features[0].properties.id,'R1-MAIN');
      assert.equal(doors.nodes[0].id,'R1-MAIN');
      await click('clear');assert.match(await text('count'),/ 0 /);
      await click('filesBtn');
      const upload=()=>page.setInputFiles('#import',{name:'nan-survey-1.geojson',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
      await upload();await page.waitForFunction(()=>document.getElementById('notice').textContent.includes('เพิ่ม 1'));
      await upload();await page.waitForFunction(()=>document.getElementById('notice').textContent.includes('ข้ามรหัสที่มีแล้ว 1'));
      await click('close');assert.match(await text('count'),/ 1 /);
      assert.ok(await page.evaluate(()=>!localStorage.length&&!sessionStorage.length));
      assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
      console.log('ok survey UI',width,colorScheme,'permission, signal, cancel, skip, confirm, two downloads, import and deduplication');
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
