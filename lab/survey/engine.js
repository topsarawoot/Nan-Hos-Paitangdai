'use strict';
const Survey=(()=>{
  const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<90;
  const meters=(p,q)=>111195*Math.hypot((p[0]-q[0])*Math.cos(q[1]*Math.PI/180),p[1]-q[1]);
  const acceptable=a=>Number.isFinite(a)&&a>0&&a<=12;
  const median=values=>values.sort((a,b)=>a-b)[3];
  function series(){
    let samples=[],last=-Infinity;
    function add(fix,now){
      const t=fix.timestamp, c=fix.coords, p=[c.longitude,c.latitude];
      const reset=reason=>{samples=[];return {count:0,reason}};
      if(!Number.isFinite(t)||now-t>5000||t>now+1000)return reset('ตำแหน่งเก่า รอค่าใหม่');
      if(t-last<1000)return {count:samples.length,reason:'รอค่าครั้งถัดไป'};
      if(t-last>6000)samples=[];
      last=t;
      if(!valid(p)||!acceptable(c.accuracy))return reset('สัญญาณไม่นิ่ง รอค่าคลาดเคลื่อนไม่เกิน 12 ม.');
      const moved=samples.some(s=>meters(s.p,p)>12);
      if(moved)samples=[];
      samples.push({p,accuracy:c.accuracy});
      if(samples.length<7)return {count:samples.length,reason:moved?'ตำแหน่งเปลี่ยนมาก เริ่มวัดชุดใหม่':'ยืนนิ่งที่จุดเดิม'};
      const coords=[0,1].map(i=>median(samples.map(s=>s.p[i])));
      const result={coords,accuracy:Math.max(...samples.map(s=>s.accuracy)),
        spread:Math.max(...samples.map(s=>meters(s.p,coords)))};
      samples=[];
      return {count:7,result};
    }
    return {add};
  }
  // Explicit allowlist. No sample stream, timestamps, device IDs or skipped items.
  function toFile(records,known){
    const features=[];
    for(const [id,r] of [...records].sort(([a],[b])=>a.localeCompare(b))){
      const properties={id,name:known.get(id).name,accuracy:r.accuracy,spread:r.spread,cover:r.cover,entrance:r.entrance};
      features.push({type:'Feature',properties,geometry:{type:'Point',coordinates:r.coords.slice()}});
    }
    return {type:'FeatureCollection',survey:'nan-gps-1',features};
  }
  function readFile(obj,known){
    const rows=new Map();
    if(obj?.type!=='FeatureCollection'||obj.survey!=='nan-gps-1'||!Array.isArray(obj.features)||
      !obj.features.length||obj.features.length>known.size)throw Error('file');
    for(const f of obj.features){
      const {id,accuracy,spread,cover,entrance}=f.properties;
      const coords=f.geometry.coordinates;
      if(!known.has(id)||rows.has(id)||f.type!=='Feature'||f.geometry.type!=='Point'||!valid(coords)||
        !acceptable(accuracy)||!Number.isFinite(spread)||spread<0||spread>18||
        !['open','roof'].includes(cover)||typeof entrance!=='boolean')throw Error('point');
      rows.set(id,{coords,accuracy,spread,cover,entrance});
    }
    return rows;
  }
  return {series,toFile,readFile,meters};
})();
