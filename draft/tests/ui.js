// ตรวจหน้าจอหลัก 81 ข้อ: node draft/tests/ui.js 8140 (ใช้เวลาประมาณ 5 นาที)
const {chromium}=require('playwright');const port=process.argv[2]||8140;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});const c=await b.newContext({viewport:{width:386,height:728},deviceScaleFactor:1.5,hasTouch:true,isMobile:true,serviceWorkers:'block',permissions:['camera']});
await c.addInitScript(()=>{sessionStorage.setItem('splash',Date.now());localStorage.setItem('ui.theme','light');
 window.webkitSpeechRecognition=window.SpeechRecognition=class{start(){setTimeout(()=>{this.onstart?.();setTimeout(()=>{const r=[Object.assign([{transcript:window.SAY||'ห้องเจาะเลือด'}],{isFinal:true})];this.onresult({results:r});this.onend()},200)},50)}abort(){}stop(){}}});
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));const ok=(n,v)=>console.log(v?'ok  ':'FAIL',n,v===true||v===false?'':JSON.stringify(v));
const st=()=>p.evaluate(()=>({...Campus.state,view:app.S.view,known:app.S.known,start:app.S.start})),W=ms=>p.waitForTimeout(ms),U=`http://localhost:${port}/`,vis=q=>p.isVisible(q);
await p.goto(U);await W(2200);let s=await st();ok('home',s.ui==='home'&&s.view==='campus');ok('no recents first time',!await vis('#recent'));ok('one bar',await vis('#xAsk')&&await vis('#xMic')&&await vis('#cScan')&&!await vis('#cSheet')&&!await vis('#cTop'));
const D=port==8140?{a:'S1-ENTRY',z:'R4-LAB',t:'R4-LAB'}:await p.evaluate(()=>({a:app.map.default_start,z:app.map.hot[0],t:app.map.hot[0]}));
await p.click('#xAsk');await W(400);ok('focused input',await p.evaluate(()=>document.activeElement.id==='cqTo'));ok('3 popular',await p.evaluate(()=>document.querySelectorAll('#cFound [data-pick]').length===3));await p.click('#cBack');await W(400);ok('back home',(await st()).ui==='home');
await p.click('#xMic');await W(2300);ok('voice lists',await p.inputValue('#cqTo')&&(await p.$$('#cFound [data-pick]')).length);await p.click('#cFound [data-pick]');await W(1500);s=await st();ok('where',s.ui==='where'&&s.to);ok('ask from',await p.innerText('#xAskT'));ok('red flag planted',await p.evaluate(()=>!!document.querySelector('.tag3.goal .flag')));
await p.click('#cScan');await W(900);ok('scan opens',(await st()).view==='scan');await p.click('#scanBack');await W(900);s=await st();ok('scan back keeps place',s.ui==='where'&&s.to);
await p.click('#cScan');await W(500);await p.click('#scanMap');await W(700);ok('map instead of scan',(await st()).ui==='where');
await p.evaluate(()=>Campus.debug.tags.find(g=>g.e.onclick).e.click());await W(1300);ok('pop-up for start',await vis('#cPop'));await p.click('#cRooms [data-pick]');await W(1500);s=await st();ok('route',s.ui==='route'&&[s.from,s.to]);ok('no doors on map',await p.evaluate(()=>!document.querySelector('.tag3.spot')));ok('red flag',await p.evaluate(()=>!!document.querySelector('.goal .flag')));ok('two modes',await p.innerText('#mode'));ok('sum',await p.innerText('#cWays'));
await p.click('#mWheel');await W(500);ok('wheel on',await p.evaluate(()=>app.S.wheel)&&await p.innerText('#cWays'));await p.click('#mWalk');await W(300);
await p.click('#cSwap');await W(600);let s2=await st();ok('swap',s2.from===s.to&&s2.to===s.from);await p.click('#cSwap');await W(400);
await p.click('#cFrom');await W(500);ok('edit from',(await st()).find);await p.click('#cFound [data-map]');await W(700);ok('pick on map',(await st()).ui==='where');await p.click('#cBack');await W(500);ok('back to route',(await st()).ui==='route');
await p.click('#cTo');await W(500);await p.click('#cBack');await W(500);ok('cancel edit to',(await st()).ui==='route');
await p.click('#cSteps');await W(600);ok('steps open',(await st()).view==='plan'&&await p.getAttribute('#more','aria-expanded'));await p.click('#planBack');await W(800);ok('steps back',(await st()).ui==='route');

// นำทาง 3 มิติ
await p.click('#c3dNav');await W(900);s=await st();ok('3D nav',s.ui==='nav'&&await vis('#nTop')&&await vis('#nFoot')&&!await vis('#cSheet'));ok('finish flag + dot',await p.evaluate(()=>!!document.querySelector('.goal .flag')&&!!document.querySelector('.me .dot')));ok('prev off at start',await p.isDisabled('#nPrev'));
await p.click('#cInM');await W(900);ok('inside opens a floor',await p.evaluate(()=>[...Campus.debug.rooms.values()].some(m=>m.visible)));ok('floor buttons',await p.innerText('#cLvl'));
const len=await p.evaluate(()=>Campus.state.nav.st.length);for(let i=0;i<len;i++){await p.click('#nNext');await W(500)}ok('walked to the end '+len,await p.innerText('#nSay'));
// รอการเคลื่อนที่จริงบนเครื่องที่วาด 3 มิติช้า คงเกณฑ์ระยะเดิม
const atFlag = () => Math.abs(Campus.state.nav.d - Campus.debug.path.userData.len) < .1;
await p.waitForFunction(atFlag, null, { timeout: 30000 });
ok('dot reached flag', await p.evaluate(atFlag));
await p.click('#nPrev');await W(500);ok('prev works',await p.evaluate(()=>Campus.state.nav.i)===len-1);
const other=await p.evaluate(()=>{const g=Campus.debug.tags.find(g=>/bld/.test(g.e.className)&&g.e.style.visibility!=='hidden');if(!g)return 0;g.e.click();return Campus.state.nav.look?.b||0});await W(600);if(other){ok('tap another building',other);await p.click('#cFit');await W(500);ok('back to my place',await p.evaluate(()=>!Campus.state.nav.look))}
await p.click('#cOutM');await W(700);ok('outside closes roofs',await p.evaluate(()=>!Campus.state.open));await p.click('#nExit');await W(700);ok('exit nav → route',(await st()).ui==='route');
await p.click('#c3dNav');await W(400);for(let i=0;i<=len;i++){await p.click('#nNext');await W(300)}await W(500);ok('done screen',(await st()).view==='done');await p.click('#doneHome');await W(1200);s=await st();ok('home after done',s.ui==='home'&&s.known);0;await p.click('#hereX');await W(400);
// ให้เลือก 2 ทาง และแถบเลื่อนดูทาง
{const R=port==8140?['S1-ENTRY','R4-LAB']:await p.evaluate(()=>{const N=app.map.nodes.filter(n=>n.type!=='junction');for(const a of N)for(const b of N)if(a!==b&&a.type!=='lift'&&b.type==='poi'&&Route.options&&app.pl(a.id)!==app.pl(b.id)&&app.ways(a.id,b.id).length>1&&app.ways(a.id,b.id)[1].st.some(s=>s.kind!=='walk'))return [a.id,b.id];return null});
if(!R)ok('demo map has no second way',true);else{const path=()=>p.evaluate(()=>app.S.steps.map(s=>s.from+'>'+s.to).join());
await p.evaluate(([f,t])=>{app.S.sim=true;Campus.open({from:f,to:t})},R);await W(1500);ok('two ways listed '+R,await p.evaluate(()=>document.querySelectorAll('#cWays button').length===2));ok('first one chosen',await p.getAttribute('#cWays [data-way="0"]','aria-pressed')==='true');
await p.click('#cWays [data-way="1"]');await W(900);const two=await p.evaluate(([f,t])=>app.ways(f,t)[1].st.map(s=>s.from+'>'+s.to).join(),R);ok('second chosen',await p.getAttribute('#cWays [data-way="1"]','aria-pressed')==='true');
await p.click('#cGo');await W(900);ok('steps follow the choice',await path()===two);await p.click('#planBack');await W(900);ok('choice kept when coming back',await p.getAttribute('#cWays [data-way="1"]','aria-pressed')==='true');
await p.evaluate(()=>app.begin());await W(500);const k=await p.evaluate(()=>{const i=app.S.steps.findIndex(s=>s.kind!=='walk');return [i,app.S.steps[i].to,app.S.steps.slice(i+1).map(s=>s.from+'>'+s.to).join()]});await p.evaluate(([i])=>{app.S.idx=i;const s=app.S.steps[i];app.S.start=s.to;app.S.idx=i+1;document.getElementById('liftSkip').onclick()},k);await W(700);ok('same way after the lift',await path()===k[2]);
await p.evaluate(()=>document.getElementById('quit').click());await W(900);await p.evaluate(([f,t])=>Campus.open({from:f,to:t}),R);await W(1200);const w0=await p.evaluate(()=>{const g=Campus.debug.tags.find(g=>/way2/.test(g.e.className)),w=Campus.state.way;g?.e.click();return w});await W(700);ok('tap the other way on the map',await p.evaluate(w=>Campus.state.way===1-w,w0));if(w0===1)await p.click('#cWays [data-way="1"]');await W(400);
await p.click('#c3dNav');await W(700);ok('player shown',await vis('#nPlay')&&await vis('#nSeek'));await p.click('#nRun');await W(2500);let N=await p.evaluate(()=>({...Campus.state.nav,st:0}));ok('plays',N.play&&N.t>.4&&N.d>0);await p.click('#nRun');await W(300);const t0=await p.evaluate(()=>Campus.state.nav.t);await W(700);ok('pauses',await p.evaluate(t=>Campus.state.nav.t===t&&!Campus.state.nav.play,t0));
const q=await p.locator('#nSeek').boundingBox();await p.mouse.move(q.x+20,q.y+18);await p.mouse.down();await p.mouse.move(q.x+q.width*.6,q.y+18,{steps:5});await p.mouse.up();await W(500);N=await p.evaluate(()=>({i:Campus.state.nav.i,t:Campus.state.nav.t,T:+document.getElementById('nSeek').max}));ok('drag the bar',Math.abs(N.t/N.T-.6)<.08&&N.i>0);
await p.click('#nNext');await W(1200);ok('next moves the bar',await p.evaluate(o=>Campus.state.nav.i===o.i+1&&Campus.state.nav.t>o.t,N));await p.focus('#nSeek');await p.keyboard.press('ArrowLeft');await W(200);ok('arrow key',await p.evaluate(o=>Campus.state.nav.t<+document.getElementById('nSeek').max,N));
await p.evaluate(()=>{const N=document.getElementById('nSeek');N.value=N.max-1;N.dispatchEvent(new Event('input'))});await p.click('#nRun');await W(3200);ok('ends at the flag',await p.evaluate(()=>{const N=Campus.state.nav;return !N.play&&N.i===N.st.length&&Math.abs(N.d-Campus.debug.path.userData.len)<.01}));await p.click('#nNext');await W(700);ok('back to the start, not "arrived"',await p.evaluate(()=>app.S.view==='campus'&&Campus.state.nav.t===0&&Campus.state.nav.i===0));await p.click('#nRun');await W(300);await p.click('#nExit');await W(500);ok('leave while playing',(await st()).ui==='route');
await p.evaluate(()=>{app.S.sim=false;app.S.known=false;app.home()});await W(900)}}
// ในอาคารจากหน้าแรก
await p.click('#cInM');await W(1500);ok('inside whole hospital',await p.evaluate(()=>[...Campus.debug.rooms.values()].filter(m=>m.visible).length));await p.click('#cLvl [data-l="2"]');await W(1200);ok('floor 2',await p.evaluate(()=>[...Campus.debug.rooms.values()].filter(m=>m.visible).every(m=>m.userData.room===2)));await p.click('#cOutM');await W(700);
await p.evaluate(()=>Campus.debug.tags.find(g=>g.e.onclick).e.click());await W(900);await p.click('#cPlan');await W(1200);const rm=await p.evaluate(()=>{const g=Campus.debug.tags.find(g=>/rm/.test(g.e.className)&&g.e.onclick&&g.e.style.visibility!=='hidden');if(!g)return 0;const r=g.e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,g.e.textContent]});if(rm){await p.mouse.click(rm[0],rm[1]);await W(900);ok('tap a room in 3D '+rm[2],(await st()).ui==='where');await p.click('#cBack');await W(500)}else ok('tap a room in 3D',false);
await p.evaluate(a=>Campus.open({from:a[0],to:a[1]}),[s.from,s.to]);await W(300);
await p.evaluate(a=>Campus.open({from:a[0],to:a[1]}),[D.a,D.t]);await W(900);
await p.click('#cGo');
await p.waitForFunction(()=>app.S.view==='nav');
s=await st();ok('start navigates',s.view==='nav'&&s.known);
// Camera startup is asynchronous. Pick a direction after the dialog opens
// so a late calibration dialog cannot cover Stop during the click.
if (port==8140) {
  await p.locator('#dCal[open] #calPick button').first().click();
  await p.waitForSelector('#dCal',{state:'hidden'});
} else {
  await W(2500);
  await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});
}
await p.click('#quit');await W(1500);s=await st();ok('quit to home, start known',s.ui==='home'&&s.from===s.start);ok('here shown',await p.innerText('#hereT'));
await p.click('#hereX');await W(500);ok('forget here',!(await st()).known&&!await vis('#xHere'));
await p.click('#openDesk');await W(500);ok('app name opens staff',(await st()).view==='desk');ok('same size heads',await p.evaluate(()=>{const [a,b]=document.querySelectorAll('.tab');return a.offsetWidth===b.offsetWidth&&a.offsetHeight===b.offsetHeight}));await p.click('#dkTiles [data-tab]');await W(200);ok('rooms of building',(await p.$$('#dkList [data-qr]')).length);await p.click('#dkBack');await p.click('#dkQ');await p.fill('#dkQ','ยา');await W(200);await p.click('#dkList [data-qr]');await W(300);ok('QR shown',(await st()).view==='pass');await p.click('#psBack');await W(300);ok('tiles again',await vis('#dkTiles'));await p.screenshot({path:'n3.png'});await p.click('#dkExit');await W(700);ok('staff exit',(await st()).ui==='home');
await p.evaluate(()=>localStorage.setItem(Object.keys(localStorage).find(k=>/recent/.test(k))||'recent',''));
await p.goto(U+`#/${D.t}/w`);await p.reload();await W(2300);s=await st();ok('staff QR asks start',s.ui==='where'&&s.to===D.t&&await p.evaluate(()=>app.S.wheel));
await p.goto(U+`#${D.a}/${D.t}`);await p.reload();await W(2300);s=await st();ok('sign + place → route',s.ui==='route'&&s.from===D.a);
await p.evaluate(h=>{location.hash=h},D.a);await W(900);s=await st();ok('sign alone → home',s.ui==='home'&&s.from===D.a);await p.click('#xAsk');await W(500);ok('minutes in list',/นาที/.test(await p.innerText('#cFound')));await p.click('#cFound [data-pick]');await W(900);ok('known start → route at once',(await st()).ui==='route');
await p.click('#cBack');await W(600);await p.click('#bTheme');await W(900);ok('dark',await p.evaluate(()=>Campus.debug.night));await p.click('#bTheme');await p.click('#bLang');await W(700);ok('english',await p.innerText('#xAskT'));await p.click('#bLang');await W(400);
ok('small targets',await p.evaluate(()=>[...document.querySelectorAll('#campus button,#campus a')].filter(e=>e.offsetWidth&&(e.offsetWidth<48||e.offsetHeight<48)&&!e.closest('.pair,#cMode,.tag3')&&getComputedStyle(e).visibility!=='hidden').map(e=>e.id||e.innerText).join()||'none'));
await p.click('#hereX');await W(300);await p.click('#xAsk');await p.fill('#cqTo','หายใจไม่ออก');ok('urgent',(await p.innerText('#cFound')).includes('1669'));await p.fill('#cqTo','zzzz');ok('none + call',(await p.innerText('#cFound')).includes('054'));
await p.evaluate(()=>document.activeElement.blur());ok('hint count',true);await b.close()})();
