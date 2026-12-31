// Pure filter, no sensor, DOM or storage access. Yaw is relative to the gyro
// reference (zero at init unless yaw is supplied); heading is in map degrees.
const Locate = (() => {
  const W = typeof module === 'undefined' ? Walk : require('./walk.js');
  function create() {
    let cfg, n, seed, cloud, next, anchor, floor, yaw, result, lost;
    const survivors=[], xy=[0,0];
    const rand = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const noise = () => rand()+rand()+rand()-1.5;
    function spawn(p,a,spread,explore=false) {
      let s=a.s, t=a.along+noise()*spread;
      if (explore && (t<0 || t>s.length)) ({s,t}=W.explore(s,t,rand));
      else t=Math.min(s.length,Math.max(0,t));
      p.s=s; p.along=t; p.x=s.x+t*s.ux; p.y=s.y+t*s.uy; p.off=W.delta(a.off+noise()*12);
      p.stride=(cfg.stride ?? .63)*(1+noise()*.22); p.w=1/n;
      p.dist=0; p.error=0; p.total=0;
      return p;
    }
    function report(alive,quality) {
      const {s,x,y,along,off,spread,share}=anchor;
      const conf=lost || (cfg.route && !cfg.route.includes(s.id)) ? 0 :
        Math.min(1,quality,share/(1+spread/4));
      result={x,y,off,edge:s.id,along,conf,spread,alive};
      return {...result};
    }
    function reset(o,f) {
      const {x,y,heading,spread=.7,edge}=o, ref=o.yaw ?? yaw;
      if (![x,y,heading,spread,ref].every(Number.isFinite) || spread<0) throw RangeError('fix');
      const base=W.anchor(W.index(cfg.walk,cfg.edges,f),x,y,heading,edge);
      floor=f; yaw=ref; lost=base.ambiguous;
      anchor={...base, off:W.delta(heading-ref), spread, share:1};
      cloud=Array.from({length:n},()=>spawn({},anchor,spread));
      next=cloud.map(p=>({...p}));
      return report(n,base.mismatch>60 && !edge ? .4 : 1);
    }
    function init(o) {
      const size=o.n ?? 500;
      if (!Number.isInteger(size) || size<1 || size>5000 || !(o.stride == null ||
        Number.isFinite(o.stride) && o.stride>0 && o.stride<=2)) throw RangeError('init');
      cfg=o; n=size; seed=o.seed ?? 1; yaw=0; result=null;
      return reset(o,o.floor);
    }
    function advance() {
      let sum=0, alive=0;
      for (const p of cloud) {
        p.off=W.delta(p.off+noise()*.7);
        const h=yaw+p.off+noise()*5, r=h*Math.PI/180, d=p.stride*(1+noise()*.06);
        p.x+=d*Math.sin(r); p.y-=d*Math.cos(r);
        if (!W.match(p,h,xy)) continue;
        p.w=Math.exp(-p.dist*.28-.5*(p.error/28)**2);
        sum+=p.w; p.total=sum; survivors[alive++]=p;
      }
      if (alive<n*.1) {
        lost=true;
        for (const p of cloud) spawn(p,anchor,1.5,true);
        return report(alive,0);
      }
      // Systematic resampling plus 5% local exploration. Reuse both buffers.
      const keep=Math.round(.95*n), start=rand();
      for (let i=0,j=0;i<keep;i++) {
        const target=(start+i)*sum/keep;
        while (j<alive-1 && survivors[j].total<target) j++;
        const p=survivors[j], q=next[i];
        q.s=p.s; q.along=p.along; q.x=p.x; q.y=p.y;
        q.off=p.off; q.stride=p.stride; q.w=1/n;
      }
      anchor=W.mode(next,keep);
      for (let i=keep;i<n;i++) spawn(next[i],anchor,1.5,true);
      const old=cloud; cloud=next; next=old;
      if (sum/n<.05) lost=true;
      return report(alive,Math.min(1,sum/n*1.6));
    }
    function step({k,yaw:raw}) {
      if (!result || ![1,2].includes(k) || !Number.isFinite(raw)) throw RangeError('step');
      yaw=raw;
      let q=advance();
      if (k===2) {
        const first=q;
        q=advance();
        result.conf=q.conf=Math.min(first.conf,q.conf);
        result.alive=q.alive=Math.min(first.alive,q.alive);
      }
      return q;
    }
    // A raw multi-place detection is never a confirmed fix.
    function fix(o) {
      if (!result) throw Error('init first');
      if (o.places) return {...result};
      return reset(o,floor);
    }
    return {init,step,fix,setFloor:o=>reset(o,o.floor),
      particles:()=>cloud.map(({x,y,off,stride,w,s})=>({x,y,off,stride,w,edge:s.id}))};
  }
  return {create,...create()};
})();
if (typeof module !== 'undefined') module.exports=Locate;
