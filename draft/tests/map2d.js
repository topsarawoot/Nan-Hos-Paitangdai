// แผนที่ 2 มิติ: ทุกตึกทุกชั้นเปิดได้ ป้ายไม่ทับกัน เส้นทางไม่ทะลุผนัง และพื้นที่เจ้าหน้าที่ไม่มีผนังข้างในหลุดออกมา
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..','..'), URL_=process.env.URL||'http://localhost:8140/', plans=JSON.parse(fs.readFileSync(path.join(root,'plans.json'))), map=JSON.parse(fs.readFileSync(path.join(root,'draft','map.json')));
const inPoly=(x,y,r)=>{let on=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if(r[i+1]>y!==r[j+1]>y&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])on=!on;return on;};
const node=Object.fromEntries(map.nodes.map(n=>[n.id,n]));
let floors=0,cross=[];
for(const b in plans)for(const f in plans[b]){
  const p=plans[b][f];floors++;assert.equal(p.w.length%4,0);
  for(let i=0;i<p.w.length;i+=4){const [x1,y1,x2,y2]=p.w.slice(i,i+4),x=(x1+x2)/2,y=(y1+y2)/2;for(const s of p.s)assert.ok(![[3,3],[-3,3],[3,-3],[-3,-3]].every(([a,c])=>inPoly(x+a*1.4,y+c*1.4,s)),`${b}${f}: ผนังในพื้นที่เจ้าหน้าที่ ${[x1,y1,x2,y2]}`);}
  const at=id=>{const k=p.n?.[id];return k?[k[0]*10,k[1]*10]:[node[id].x*10,node[id].y*10];},ids=new Set(map.nodes.filter(n=>n.building===b&&n.floor===+f&&!n.at).map(n=>n.id));
  for(const e of map.edges)if(e.kind==='walk'&&ids.has(e.from)&&ids.has(e.to)){const [ax,ay]=at(e.from),[bx,by]=at(e.to);for(let i=0;i<p.w.length;i+=4){const [x1,y1,x2,y2]=p.w.slice(i,i+4),o=(px,py,qx,qy,rx,ry)=>Math.sign((qx-px)*(ry-py)-(qy-py)*(rx-px));if(o(ax,ay,bx,by,x1,y1)*o(ax,ay,bx,by,x2,y2)<0&&o(x1,y1,x2,y2,ax,ay)*o(x1,y1,x2,y2,bx,by)<0)cross.push(`${b}${f} ${e.id}`);}}
  for(const n of ids)if(['poi','lift','stairs'].includes(node[n].type)&&!p.at?.[n])console.log('ไม่มีห้องรองรับ',b+f,n);
}
assert.deepEqual(cross,[],'เส้นทางทะลุผนัง');
(async()=>{const br=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let errors=[],shots=0;
  for(const [w,h,en] of [[360,740,0],[430,932,1]]){
    const c=await br.newContext({viewport:{width:w,height:h},hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.stack));await p.goto(URL_);await p.waitForFunction(()=>window.app?.map&&window.Map2D!==undefined||typeof Map2D!=='undefined'&&window.app?.map);await p.evaluate(()=>Map2D.ready);
    if(en)await p.evaluate(()=>{document.querySelector('#xTop button[id*=ang],#lang')?.click();});
    const list=await p.evaluate(()=>app.map.buildings.filter(b=>!b.walkway&&!b.hidden).flatMap(b=>app.floorsOf(b).filter(f=>app.map.nodes.some(n=>n.building===b.id&&n.floor===f&&!n.at&&!n.gone)).map(f=>[b.id,f])).filter(([b])=>app.map.nodes.some(n=>n.building===b&&n.type==='poi'&&!n.gone)));
    for(const [b,f] of list){
      const bad=await p.evaluate(async([b,f])=>{Map2D.open({b,f});await new Promise(r=>setTimeout(r,60));const F=Map2D.debug.F,out=[];if(Map2D.debug.mode.f!==f)out.push('ชั้นไม่ตรง '+Map2D.debug.mode.f);
        for(const z of [1,2.2]){if(z>1)F.zoom(z);F.tags();await new Promise(r=>requestAnimationFrame(r));const T=[...document.querySelectorAll('#m2v .m-tags>*')].map(e=>({e,r:e.getBoundingClientRect()}));
          for(let i=0;i<T.length;i++){if(T[i].e.tagName==='B'&&parseFloat(getComputedStyle(T[i].e).fontSize)<16)out.push('ตัวเล็ก '+T[i].e.textContent);if(T[i].e.tagName==='B'&&T[i].e.scrollWidth>T[i].e.clientWidth+1)out.push('ป้ายล้น '+T[i].e.textContent);for(let j=i+1;j<T.length;j++){const a=T[i].r,c=T[j].r;if(a.left<c.right-1&&a.right>c.left+1&&a.top<c.bottom-1&&a.bottom>c.top+1)out.push(`ทับ ${T[i].e.textContent||T[i].e.className} / ${T[j].e.textContent||T[j].e.className}`);}}
          if(z===1&&!T.length)out.push('ไม่มีป้ายเลย');}
        for(const q of document.querySelectorAll('#m2 button'))if(q.offsetParent){const r=q.getBoundingClientRect();if(r.width<48||r.height<48)out.push('ปุ่มเล็ก '+q.id+r.width);}
        if(document.documentElement.scrollWidth>innerWidth)out.push('ล้นจอ');return out;},[b,f]);
      assert.deepEqual(bad,[],`${w}px ${b}${f}`);shots++;
    }
    // แตะห้อง แล้วกดไป
    await p.evaluate(()=>{Map2D.open({b:'SIRI',f:3});});await p.waitForTimeout(200);const q=await p.evaluate(()=>{const F=Map2D.debug.F;return F.px(...Map2D.spot(app.node('S3-SUR')));});await p.touchscreen.tap(q[0],q[1]);await p.waitForSelector('#m2card:not([hidden])');assert.equal(await p.evaluate(()=>Map2D.debug.sel),'S3-SUR');await p.tap('#m2go');await p.waitForFunction(()=>document.getElementById('m2').hidden&&Campus.state.to==='S3-SUR');
    // ปุ่มย้อนกลับของเครื่องปิดแผนที่ ไม่ออกจากแอป
    await p.evaluate(()=>{Map2D.open({b:'RAD',f:1});});await p.waitForTimeout(100);await p.goBack();await p.waitForFunction(()=>document.getElementById('m2').hidden);assert.ok(await p.evaluate(()=>!!window.app?.map));
    // ภาพรวมทั้ง รพ.: เปิดมาเจอก่อน มีชื่อครบทุกตึก แตะหรือซูมเข้าไปในตึกได้ ซูมออกกลับมา ปุ่มกลับพากลับภาพรวมก่อนปิด
    await p.evaluate(()=>{document.documentElement.scrollTop=0;Campus.home?.();});await p.waitForTimeout(900);
    const st=()=>p.evaluate(()=>({all:Map2D.debug.mode.all,b:Map2D.debug.mode.B[Map2D.debug.mode.i].id,s:Map2D.debug.F.s,hid:document.getElementById('m2').hidden,fly:Map2D.debug.F.flying()}));
    const see=await p.evaluate(()=>{const r=['cMode','flatLab'].map(i=>document.getElementById(i).getBoundingClientRect());return{row:r.every((q,i)=>q.height>=48&&Math.abs(q.top+q.height/2-r[0].top-r[0].height/2)<2&&q.right<=innerWidth&&(!i||q.left>=r[i-1].right))&&r[1].right-r[0].left>innerWidth-30&&document.querySelector('#cCtl #tourLab').offsetWidth>0,over:[...document.querySelectorAll('#xLabs button')].filter(b=>b.offsetWidth&&b.scrollWidth>b.clientWidth+1).map(b=>b.innerText)}});assert.deepEqual(see,{row:true,over:[]},w+' แถวปุ่ม');
    await p.tap('#flatLab');await p.waitForTimeout(400);let z=await st();assert.ok(z.all&&!z.hid);
    assert.equal(await p.getAttribute('#m2v','aria-label'),await p.evaluate(()=>L('แผนที่ทั้งโรงพยาบาล','Map of the whole hospital')));
    assert.equal(await p.locator('#m2v .tPoint').count(),0);
    const o=await p.evaluate(()=>{const F=Map2D.debug.F,t=new Set(F.hits.map(h=>h.k.go.b)),R=[...document.querySelectorAll('#m2v .m-tags b')].map(e=>e.getBoundingClientRect());return{miss:F.near.filter(k=>k.on&&!t.has(k.b)).map(k=>k.b),hit:R.some((a,i)=>R.some((c,j)=>j>i&&a.left<c.right-1&&a.right>c.left+1&&a.top<c.bottom-1&&a.bottom>c.top+1)),icon:document.querySelectorAll('#m2v .m-tags i').length,wall:document.querySelectorAll('#m2v .m-wall').length,floor:document.getElementById('m2f').hidden,pt:F.px(95,30)}});assert.deepEqual([o.miss,o.hit,o.icon,o.wall,o.floor],[[],false,0,0,true],w+' ภาพรวม');
    await p.touchscreen.tap(...o.pt);await p.waitForTimeout(250);z=await st();assert.ok(z.fly&&!z.all&&z.b==='SIRI','บินเข้าตึก');await p.waitForTimeout(900);z=await st();assert.ok(!z.fly&&z.s>4);assert.ok(await p.evaluate(()=>document.querySelectorAll('#m2v .m-wall').length>3&&!document.querySelector('.m-fade')&&document.querySelector('#m2f em').offsetWidth>0));
    await p.goBack();await p.waitForTimeout(1000);z=await st();assert.ok(z.all&&!z.hid,'ย้อนกลับไปภาพรวม');
    await p.evaluate(()=>{const F=Map2D.debug.F,a=F.px(-35,-24);for(let i=0;i<8;i++)F.zoom(1.17,...a);});z=await st();assert.ok(!z.all&&z.b==='IM','ซูมเข้าตรงอายุรกรรม '+z.b);await p.evaluate(()=>{for(let i=0;i<8;i++)Map2D.debug.F.zoom(.85);});z=await st();assert.ok(z.all,'ซูมออกกลับภาพรวม');await p.tap('#m2x');await p.waitForFunction(()=>document.getElementById('m2').hidden);
    // เส้นทางทุกปลายทางจากทางเข้า: ทุกแผ่นมีเส้นหรือหมุด และปลายทางอยู่ในจอ
    const miss=await p.evaluate(async()=>{const out=[];for(const d of app.map.nodes.filter(n=>n.type==='poi'&&!n.gone)){const st=app.route('S1-ENTRY',d.id);if(!st?.length)continue;Map2D.open({steps:st,at:'S1-ENTRY',dest:d.id});const n=Map2D.debug.mode.groups.length;Map2D.open({steps:st,at:'S1-ENTRY',dest:d.id,i:n-1});Map2D.debug.F.tags();if(!document.querySelector('#m2v i.goal'))out.push(d.id);}Map2D.close();return out;});
    assert.deepEqual(miss,[],'ไม่เห็นปลายทาง');await c.close();
  }
  assert.deepEqual(errors,[]);await br.close();console.log(`แผนที่ 2 มิติ ผ่าน: แปลน ${floors} ชั้น เปิดดู ${shots} หน้า`);
})().catch(e=>{console.error(e);process.exit(1);});
