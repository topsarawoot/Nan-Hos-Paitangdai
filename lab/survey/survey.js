'use strict';
const $=id=>document.getElementById(id);
const put=(id,text)=>$(id).textContent=text;
const show=(id,on)=>$(id).hidden=!on;
const on=(id,fn)=>$(id).onclick=fn;
const fmt=m=>Number.isFinite(m)?m.toFixed(1)+' ม.':'—';
const label=i=>String(i+1).padStart(2,'0');
const points=PLAN.groups.flatMap((g,z)=>g.items.map((p,i)=>({...p,z,i})));
const primaryCount=points.filter(p=>p.primary).length;
const known=new Map(points.map(p=>[p.id,p]));
const records=new Map(), held=new Map();
let point=points[0], mode='idle', candidate=null, watch=null, epoch=0, timer, dirty=false;
const active=()=>mode==='measuring'||mode==='review';
const status=(text,style='')=>{put('message',text);$('message').className=style};
const doors=()=>[...records].filter(([id,r])=>r.entrance&&!['S1-EXIT','C1-GATE','B1-DOOR'].includes(id)).sort(([a],[b])=>a.localeCompare(b));
$('zone').add(new Option('ทุกโซน',''));
PLAN.groups.forEach((g,z)=>$('zone').add(new Option(label(z)+' · '+g.name,z)));
$('zone').value='0';
$('total').max=points.length;
function matches(){
  const query=$('search').value.trim().toLowerCase(),filter=$('filter').value,zone=$('zone').value;
  return points.filter(p=>(!zone||p.z===Number(zone))&&
    (!query||(p.name+' '+p.id).replace(/\u2060/g,'').toLowerCase().includes(query))&&
    ({all:true,primary:p.primary,check:!p.primary,todo:!records.has(p.id)&&!held.has(p.id),
      ok:records.has(p.id),skip:held.has(p.id)})[filter]);
}
function list(){
  const rows=matches(),panel=$('list');
  put('found',rows.length+' จุด');
  panel.replaceChildren();
  if(!rows.length){
    const empty=document.createElement('button');empty.textContent='ไม่พบจุด · ดูทุกโซน';
    empty.onclick=()=>{$('search').value=$('zone').value='';$('filter').value='all';list()};
    panel.append(empty);
  }
  for(const p of rows){
    const done=records.has(p.id);
    const b=document.createElement('button'),num=document.createElement('span'),name=document.createElement('span'),meta=document.createElement('small');
    b.className='item'+(done?' good':'');
    b.setAttribute('aria-current',String(p===point));
    b.dataset.id=p.id;
    num.className='num';num.textContent=label(p.i);
    name.textContent=p.name;
    meta.textContent=($('zone').value===''?'โซน '+label(p.z)+' · ':'')+p.id+' · '+(done?'ยืนยันแล้ว':held.get(p.id)||(p.primary?'จุดหลัก':'ตรวจหน้างาน'));
    name.append(meta);b.append(num,name);
    b.onclick=()=>select(p);panel.append(b);
  }
}
function diagram(){
  const area=$('diagram'),group=points.filter(p=>p.z===point.z);
  area.replaceChildren();
  function draw(tag,attrs,text){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    if(text)el.textContent=text;
    area.append(el);return el;
  }
  const xs=group.map(p=>p.x),ys=group.map(p=>p.y);
  const lo=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-lo,h=Math.max(...ys)-top;
  const scale=Math.min(372/Math.max(w,1),134/Math.max(h,1));
  const pos=p=>[220+(p.x-lo-w/2)*scale,95+(p.y-top-h/2)*scale];
  for(let i=0;i<440;i+=24)draw('path',{d:'M'+i+' 0v190 M0 '+i+'h440',stroke:'#513961','stroke-width':.75});
  for(const [a,b] of PLAN.edges){
    const n=known.get(a),m=known.get(b);
    if(n.z!==point.z||m.z!==point.z)continue;
    const [x1,y1]=pos(n),[x2,y2]=pos(m);
    draw('line',{x1,y1,x2,y2,stroke:'#ac8fc9','stroke-width':3,'stroke-dasharray':'5 4'});
  }
  // Keep every label readable, preserving an anchor at its exact draft location.
  const used=[];
  for(const p of [point,...group.filter(p=>p!==point)]){
    const [x,y]=pos(p);let cx=x,cy=y;
    search:for(let r=0;r<410;r+=6)for(let a=0;a<6.28;a+=.32){
      const u=x+r*Math.cos(a),v=y+r*Math.sin(a);
      if(u>18&&u<422&&v>18&&v<172&&used.every(([a,b])=>Math.hypot(a-u,b-v)>36)){
        cx=u;cy=v;break search;
      }
    }
    used.push([cx,cy]);
    if(cx!==x||cy!==y)draw('line',{x1:x,y1:y,x2:cx,y2:cy,stroke:'#cbbddb'});
    if(p===point)draw('circle',{cx,cy,r:23,fill:'#ffe49c30',stroke:'#ffe49c'});
    draw('circle',{cx,cy,r:16,fill:p===point?'#ffe49c':records.has(p.id)?'#9af0d5':'#f7efff'});
    draw('text',{x:cx,y:cy+6,fill:'#352344','font-size':18,'font-weight':700,'text-anchor':'middle'},label(p.i));
  }
}
function update(){
  const count=[...records.keys()].filter(id=>known.get(id).primary).length;
  put('count','ยืนยันแล้ว '+records.size+' / '+points.length+' จุด');
  put('scope','จุดหลัก '+count+' / '+primaryCount);
  $('total').value=records.size;
  show('saveNow',records.size>0&&!active());
  put('saveNow','ดาวน์โหลด '+records.size+' จุดที่ยืนยันแล้ว');
  put('kind',(point.primary?'จุดหลัก':'ตรวจหน้างาน')+' · โซน '+label(point.z));
  put('code',label(point.i)+' / '+point.id);
  put('pointName',point.name);
  const saved=records.get(point.id);
  show('map',!active()&&!saved);
  show('values',active()||saved);
  show('meta',mode==='review');
  $('entrance').disabled=['S1-EXIT','C1-GATE','B1-DOOR'].includes(point.id);
  show('hold',false);
  show('jump',!active());
  show('skip',!active()&&!saved);
  show('cancel',active());
  show('again',!active()&&saved);
  $('filesBtn').disabled=active();
  $('action').disabled=mode==='measuring'||(mode==='review'&&!$('cover').value);
  $('queue').inert=active();
  $('queue').hidden=active()&&matchMedia('(max-width:800px)').matches;
  if(mode==='measuring'){
    show('pair',false);put('samples','0 / 7');put('acc','—');put('action','กำลังวัด GPS');
    status('ยืนนิ่งใต้ท้องฟ้าเปิด รอตำแหน่งจากมือถือ');
    return;
  }
  const r=candidate||saved;
  if(r){
    show('pair',true);put('acc',fmt(r.accuracy));put('samples','7 / 7');
    put('coords',r.coords[1].toFixed(6)+' / '+r.coords[0].toFixed(6));
    put('spread','ห่างจากค่ากลางสูงสุด '+fmt(r.spread));
  }
  if(mode==='review'){
    const nearby=[...records].filter(([id,q])=>id!==point.id&&Survey.meters(q.coords,r.coords)<=12);
    const warning=nearby.length?' ใกล้ '+nearby.map(([id])=>id).join(', ')+' ภายใน 12 ม. โปรดตรวจป้ายอีกครั้ง':'';
    status('ตรวจชื่อจุดก่อนยืนยัน ค่าแสดงความคลาดเคลื่อนสูงสุดที่เครื่องรายงาน'+warning,warning?'warn':'');
    put('action',saved?'ยืนยันแทนพิกัดเดิม':'ยืนยันพิกัดจุดนี้');
    return;
  }
  const reason=held.get(point.id);
  if(saved)status('ยืนยันแล้ว · '+(saved.cover==='open'?'กลางแจ้ง':'มีหลังคา')+(saved.entrance?' · ประตูอาคาร':'')+' · ดาวน์โหลดไฟล์ก่อนปิดหน้า','ok');
  else if(reason)status('พักไว้ · '+reason+' วัดใหม่ได้เมื่อตรวจแล้วว่าจุดนี้อยู่นอกอาคาร','warn');
  else if(point.id==='K-EQ')status('ตำแหน่งศูนย์ยืมอุปกรณ์ยังไม่ยืนยัน โปรดตรวจป้ายจริง หากไม่พบให้พักไว้','warn');
  else if(point.id==='B1-DOOR')status('ทางเข้าบุญยงค์บริรักษ์อยู่ที่ B1-S ใต้ซุ้มไม้ หากจุดนี้อยู่ด้านในให้พักไว้','warn');
  else if(point.id==='C1-GATE')status('ทางเข้ารถ ห้ามยืนในช่องรถ หากไม่มีจุดปลอดภัยให้พักไว้','warn');
  else if(['E1-ER','S1-ENTRY'].includes(point.id))status('ตรวจป้ายและการเปิดใช้ประตูก่อน วัดจากด้านนอกเมื่อปลอดภัย ห้ามกีดขวางทางเข้า','warn');
  else status(point.primary?'ตรวจป้ายและยืนที่จุดปลอดภัยนอกอาคาร ห้ามยืนบนถนน':'ตรวจว่าอยู่นอกอาคารและเข้าถึงได้ก่อนวัด หากอยู่ในอาคารให้พักจุดนี้ไว้');
  put('action',saved?'เลือกจุดถัดไป':'เริ่มวัด GPS');
  diagram();list();
}
function stop(){
  epoch++;clearTimeout(timer);
  if(watch!==null)navigator.geolocation.clearWatch(watch);
  watch=null;candidate=null;mode='idle';
  for(const id of ['acc','samples','coords','spread'])put(id,'');
  $('cover').value='';$('entrance').checked=false;
}
function select(p){
  if(active())return;
  point=p;update();
  if(matchMedia('(max-width:800px)').matches)$('point').scrollIntoView({block:'start'});
  else $('list').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
}
function next(){
  const todo=p=>!records.has(p.id)&&!held.has(p.id);
  const rows=matches(),start=points.indexOf(point);
  const ordered=points.slice(start+1).concat(points.slice(0,start));
  let p=ordered.find(q=>rows.includes(q)&&todo(q));
  if(!p){
    p=ordered.find(todo);
    if(p){$('zone').value=String(p.z);$('search').value='';$('filter').value='all'}
  }
  if(p)select(p);
  else {update();status('ตรวจครบรายการแล้ว พักไว้ '+held.size+' จุด ตรวจรายการและดาวน์โหลดก่อนปิดหน้า','ok')}
}
function start(){
  if(!isSecureContext||!navigator.geolocation)return status('เปิดหน้า HTTPS ในเบราว์เซอร์ที่รองรับ GPS','warn');
  stop();mode='measuring';update();
  const token=epoch;
  let series=Survey.series();
  function stale(){
    if(token!==epoch)return;
    series=Survey.series();put('acc','—');put('samples','0 / 7');
    status('ไม่มีค่าตำแหน่งใหม่ รอสัญญาณหรือยกเลิกแล้วพักจุดนี้ไว้','warn');
  }
  function failed(e){
    if(token!==epoch)return;
    if(e.code===1){stop();update();status('ไม่ได้รับสิทธิ์ตำแหน่ง ตรวจสิทธิ์ของเว็บไซต์แล้วลองอีกครั้ง','warn')}
    else stale();
  }
  function read(fix){
    if(token!==epoch)return;
    clearTimeout(timer);timer=setTimeout(stale,6000);
    const sample=series.add(fix,Date.now());
    put('acc',fmt(fix.coords.accuracy));put('samples',sample.count+' / 7');
    if(!sample.result)return status(sample.reason,sample.count?'':'warn');
    stop();candidate=sample.result;mode='review';update();
  }
  timer=setTimeout(stale,6000);
  try{watch=navigator.geolocation.watchPosition(read,failed,{enableHighAccuracy:true,maximumAge:0,timeout:5000})}
  catch{failed({code:1})}
}
on('action',()=>{
  if(mode==='review'){
    if(!candidate||!$('cover').value)return;
    if(records.has(point.id)&&!confirm('ใช้พิกัดใหม่แทนค่าที่เคยยืนยันของ '+point.id+' หรือไม่'))return;
    records.set(point.id,{...candidate,cover:$('cover').value,entrance:$('entrance').checked});
    held.delete(point.id);dirty=true;stop();update();
  }else if(!active()){
    if(records.has(point.id))next();else start();
  }
});
$('cover').onchange=()=>$('action').disabled=!$('cover').value;
on('again',start);
on('cancel',()=>{stop();update()});
on('skip',()=>show('hold',$('hold').hidden));
for(const b of document.querySelectorAll('[data-reason]'))b.onclick=()=>{held.set(point.id,b.dataset.reason);next()};
on('jump',()=>$('queue').scrollIntoView({block:'start'}));
$('zone').onchange=()=>{$('search').value='';$('filter').value='all';list();$('list').scrollTop=0};
$('search').oninput=()=>{if($('search').value)$('zone').value='';list();$('list').scrollTop=0};
$('filter').onchange=()=>{list();$('list').scrollTop=0};
function stats(){
  put('stats','ยืนยัน '+records.size+' จุด · ประตูอาคาร '+doors().length+' จุด · พักไว้ '+held.size+' จุด');
  $('download').disabled=!records.size;$('doors').disabled=!doors().length;
  $('clear').disabled=!records.size&&!held.size;
}
on('filesBtn',()=>{stats();put('notice','');$('files').showModal()});
on('close',()=>$('files').close());
function download(name,obj){
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function save(){
  if(!records.size||active())return;
  download('nan-survey-'+records.size+'.geojson',Survey.toFile(records,known));
  dirty=false;
  const msg='ตรวจไฟล์ในรายการดาวน์โหลดของเครื่องก่อนปิดหน้า';
  if($('files').open)put('notice',msg);else status(msg,'ok');
}
on('download',save);on('saveNow',save);
on('doors',()=>{
  const nodes=doors().map(([id,r])=>({id,label:known.get(id).name,coords:r.coords,type:'entrance',geofence_m:12}));
  if(nodes.length)download('nodes.json',{nodes,edges:[]});
  put('notice','ใช้ไฟล์ nodes.json ทดสอบประตูเท่านั้น หากต้องการทำต่อให้ดาวน์โหลดไฟล์สำรวจด้วย');
});
let generation=0;
$('import').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const token=++generation;
  try{
    if(file.size>500000)throw Error();
    const rows=Survey.readFile(JSON.parse(await file.text()),known);
    if(token!==generation||!$('files').open)return;
    let n=0;
    for(const [id,r] of rows)if(!records.has(id)){records.set(id,r);held.delete(id);n++}
    if(n&&records.size>n)dirty=true;
    stats();update();put('notice','เพิ่ม '+n+' จุด · ข้ามรหัสที่มีแล้ว '+(rows.size-n)+' จุด');
  }catch{if(token===generation)put('notice','เปิดไม่ได้ กรุณาใช้ไฟล์ nan-survey ที่ดาวน์โหลดจากหน้านี้')}
};
$('files').onclose=()=>generation++;
function clear(){
  generation++;stop();records.clear();held.clear();dirty=false;
  $('zone').value='0';$('filter').value='all';$('search').value='';point=points[0];
  $('files').close();put('notice','');update();
}
on('clear',()=>{if(confirm('ล้างทุกจุดในหน้านี้หรือไม่ ไฟล์ที่ดาวน์โหลดแล้วจะยังอยู่'))clear()});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
window.addEventListener('pagehide',clear);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&mode==='measuring'){stop();update();status('หยุดวัดเมื่อออกจากหน้า กดเริ่มวัดใหม่เมื่อพร้อม','warn')}
});
update();
if(isSecureContext&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{
    put('offline','เตรียมหน้าสำรวจสำหรับออฟไลน์แล้ว โปรดลองเปิดซ้ำก่อนเดิน');
  }).catch(()=>put('offline','ยังไม่พร้อมออฟไลน์ เปิดหน้านี้ค้างไว้ขณะเดินสำรวจ'));
}else put('offline','เปิดผ่าน HTTPS เพื่อใช้ GPS และเตรียมหน้าออฟไลน์');
