// Pure filter, no sensor, DOM or storage access. Supply raw gyro yaw at init.
// Heading is in map degrees. A confirmed fix resets the reference.
const Locate = (() => {
  const W = typeof module === 'undefined' ? Walk : require('./walk.js');
  const G = typeof module === 'undefined' ? Guidance : require('./guidance.js');
  // Hold at most two readings before moving any particles. The caller
  // schedules flush() after 1.5 s without another step; no wall clock in replays.
  function gate(consume, delta) {
    let last, held=[];
    function push(raw) {
      if (Math.abs(delta(raw-last))<=35) {
        for (let i=0;i<held.length;i++) consume(last);
        held.length=0;
        consume(last=raw);
      } else {
        held.push(raw);
        if (held.length===3) {
          for (const h of held) consume(h);
          last=raw;
          held.length=0;
        }
      }
    }
    return {
      reset(h) { last=h; held.length=0; },
      pending:()=>held.length, push,
      flush() {
        if (held.length) last=held[held.length-1];
        for (let i=0;i<held.length;i++) consume(last);
        held.length=0;
      }
    };
  }
  function create() {
    let cfg, n, seed, cloud, next, anchor, floor, yaw, result, lost, assess, signature, vote, blocked;
    const survivors=[], xy=[0,0], turns=gate(h=>{ yaw=h; advance(); },W.delta);
    const rand = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const noise = () => rand()+rand()+rand()-1.5;
    function spawn(p,a,spread,explore=false) {
      let s=a.s, t=a.along+noise()*spread;
      if (explore && (t<0 || t>s.length)) ({s,t}=W.explore(s,t,rand));
      else t=Math.min(s.length,Math.max(0,t));
      p.s=s; p.along=t; p.x=s.x+t*s.ux; p.y=s.y+t*s.uy; p.off=W.delta(a.off+noise()*12);
      p.stride=(cfg.stride ?? .63)*(1+noise()*.22); p.w=1/n;
      p.tail=null; p.run=0; p.dist=0; p.error=0; p.total=0;
      return p;
    }
    function report(alive,quality,heading) {
      const {s,x,y,along,off,spread}=anchor;
      const state=heading===undefined ? {conf:lost ? 0 : quality,reason:lost ? 'lost' : quality<.55 ? 'direction' : null}
        : assess(anchor,cloud,n,heading,quality,lost);
      if (state.reason==='direction' || state.reason==='lost') blocked ||= state.reason;
      if (blocked) { state.reason=blocked; state.conf=0; }
      const action=heading===undefined ? 'unknown' : vote(cloud,yaw,state,quality,state.margin ?? 3,Math.max(1,Math.round(n*.95)));
      result={x,y,off,edge:s.id,along,spread,alive,...state,action,turns:signature.size};
      return {...result,pending:turns.pending()};
    }
    function reset(o,f) {
      const {x,y,heading,spread=.7,edge}=o, ref=o.yaw ?? yaw;
      if (![x,y,heading,spread,ref].every(Number.isFinite) || spread<0) throw RangeError('fix');
      const segments=W.index(cfg.walk,cfg.edges,f), base=W.anchor(segments,x,y,heading,edge);
      assess=W.confidence(segments,cfg.route,base,cfg.stride ?? .63);
      blocked=null; signature=G.sequence();
      vote=G.instructions(segments,cfg.route,cfg.directions);
      turns.reset(ref); floor=f; yaw=ref; lost=base.ambiguous;
      anchor={...base, off:W.delta(heading-ref), spread};
      cloud=Array.from({length:n},()=>spawn({},anchor,spread));
      next=cloud.map(p=>({...p}));
      return report(n,base.mismatch>60 && !edge ? .4 : 1);
    }
    function init(o) {
      if (!Number.isFinite(o.yaw)) throw RangeError('init requires yaw');
      const size=o.n ?? 500;
      if (!Number.isInteger(size) || size<1 || size>5000 || !(o.stride == null ||
        Number.isFinite(o.stride) && o.stride>0 && o.stride<=2)) throw RangeError('init');
      cfg=o; n=size; seed=o.seed ?? 1; yaw=0; result=null;
      return reset(o,o.floor);
    }
    function advance() {
      const heading=yaw+anchor.off;
      signature.observe(yaw);
      let sum=0, alive=0;
      for (const p of cloud) {
        p.off=W.delta(p.off+noise()*.7);
        const h=yaw+p.off+noise()*5, r=h*Math.PI/180, d=p.stride*(1+noise()*.06);
        p.x+=d*Math.sin(r); p.y-=d*Math.cos(r);
        const old=p.s;
        if (!W.match(p,h,xy)) continue;
        p.w=Math.exp(-p.dist*.28-.5*(p.error/28)**2);
        if (old!==p.s) signature.cross(p,old);
        sum+=p.w; p.total=sum; survivors[alive++]=p;
      }
      if (alive<n*.1) {
        lost=true;
        for (const p of cloud) spawn(p,anchor,1.5,true);
        return report(alive,0,heading);
      }
      const evidence=sum;
      if (!blocked && !lost) sum=signature.weigh(survivors,alive,sum);
      // Systematic resampling plus 5% local exploration. Reuse both buffers.
      const keep=Math.round(.95*n), start=rand();
      for (let i=0,j=0;i<keep;i++) {
        const target=(start+i)*sum/keep;
        while (j<alive-1 && survivors[j].total<target) j++;
        const p=survivors[j], q=next[i];
        q.s=p.s; q.along=p.along; q.x=p.x; q.y=p.y;
        q.tail=p.tail; q.run=p.run; q.off=p.off; q.stride=p.stride; q.w=1/n;
      }
      anchor=W.mode(next,keep);
      for (let i=keep;i<n;i++) spawn(next[i],anchor,1.5,true);
      const old=cloud; cloud=next; next=old;
      if (evidence/n<.05) lost=true;
      return report(alive,Math.min(1,evidence/n*2.5),heading);
    }
    function step({k,yaw:raw}) {
      if (!result || ![1,2].includes(k) || !Number.isFinite(raw)) throw RangeError('step');
      turns.push(raw);
      const first=result;
      if (k===2) turns.push(raw);
      const q={...result,pending:turns.pending()};
      if (first.conf<q.conf) { q.conf=first.conf; q.reason=first.reason; }
      if (first.opposed && !blocked) q.opposed=true;
      if (first.action!==q.action) q.action=[first.action,q.action].includes('conflict') ? 'conflict' : 'unknown';
      q.alive=Math.min(first.alive,q.alive);
      return q;
    }
    function flush() { turns.flush(); return {...result,pending:0}; }
    // A raw multi-place detection is never a confirmed fix.
    function fix(o) {
      if (!result) throw Error('init first');
      if (o.places) return {...result,pending:turns.pending()};
      return reset(o,floor);
    }
    return {init,step,flush,fix,setFloor:o=>reset(o,o.floor),
      particles:()=>cloud.map(({x,y,off,stride,w,s})=>({x,y,off,stride,w,edge:s.id}))};
  }
  return {create,...create()};
})();
if (typeof module !== 'undefined') module.exports=Locate;
