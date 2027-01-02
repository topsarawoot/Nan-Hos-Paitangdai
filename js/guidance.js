// A short gyro signature, independent of the planned route. Particle histories
// hold up to three angle, length and exit records. All resampled copies share immutable tails.
const Guidance = (() => {
  const wrap = a => ((a % 360 + 540) % 360) - 180;
  function sequence() {
    let reference, steps=0;
    const turns=[];
    let key=0, applied=0;
    let previous, appended;
    function observe(yaw) {
      steps++;
      if (reference===undefined) reference=yaw;
      const angle=wrap(yaw-reference);
      if (Math.abs(angle)<40) { reference+=angle*.2; return; }
      turns.push({angle,steps});
      key=steps;
      if (turns.length>3) turns.shift();
      reference=yaw;
    }
    // Record once on entering an adjacent edge. Ignore ambiguous timing,
    // first turns and reversals. Never move a particle through a wall.
    function cross(p,old) {
      const s=p.s, end=old.end===s.start || old.end===s.end;
      const corner=end ? old.end : old.start;
      const angle=wrap(s.heading+(corner===s.start ? 0 : 180)-old.heading-(end ? 0 : 180));
      const distance=p.run+old.length;
      if (Math.abs(angle)<35) { p.run=distance; return; }
      p.run=0;
      const last=turns.at(-1);
      if (!last || steps-last.steps>2 || Math.abs(angle)>150 || last.steps===p.tail?.at(-1).steps) {
        p.tail=null;
        return;
      }
      // Neighbours from the same resampling pass often have identical
      // histories. Share only exact, immutable transitions for this turn.
      const head=appended?.at(-1);
      if (p.tail!==previous || !head || head.steps!==last.steps || head.edge!==s.id ||
          head.angle!==angle || head.distance!==distance) {
        previous=p.tail;
        appended=p.tail ? p.tail.slice(-2) : [];
        appended.push({angle,distance,steps:last.steps,edge:s.id});
      }
      p.tail=appended;
    }
    // Wait two steps for late corner crossings. Only compare competing
    // connected paths, never penalise the sole exit for stride noise.
    function weigh(points,n,sum) {
      if (turns.length<2 || steps!==key+2 || applied===key) return sum;
      const groups=new Map();
      for (let i=0;i<n;i++) {
        const p=points[i], h=p.tail;
        if (!h || h.length<2 || h.at(-1).steps!==key || h.at(-2).steps!==turns.at(-2).steps) continue;
        const id=h.at(-2).edge+'|'+h.at(-1).edge;
        let group=groups.get(id);
        if (!group) groups.set(id,group={mass:0,fit:0,members:[]});
        group.mass+=p.w;
        group.members.push(p);
      }
      const options=[...groups.values()].filter(g=>g.mass>=sum*.02 && g.mass>0);
      if (options.length<2) return sum;
      applied=key;
      for (const g of options) for (const p of g.members)
        g.fit+=p.w*likelihood(turns,p.tail,p.stride);
      // Already weighted by per-step distance and heading. Apply at most a
      // 10% relative penalty, once per distinct observation, no confidence bonus.
      const best=Math.max(...options.map(g=>g.fit/g.mass));
      for (const g of options) for (const p of g.members) p.w*=.9+.1*g.fit/g.mass/best;
      sum=0;
      for (let i=0;i<n;i++) points[i].total=(sum+=points[i].w);
      return sum;
    }
    return {observe,cross,weigh,get size(){return turns.length;}};
  }
  function likelihood(observed,path,stride) {
    const count=Math.min(observed.length,path.length);
    if (count<2) return 1;
    let cost=0;
    for (let j=1;j<=count;j++) {
      const a=observed.at(-j), b=path.at(-j);
      if (a.steps!==b.steps) return 1;
      // Do not discriminate within the gyro noise or map/stride tolerance.
      cost+=(Math.max(0,Math.abs(wrap(a.angle-b.angle))-18)/25)**2;
      if (j<count) {
        const metres=(a.steps-observed.at(-j-1).steps)*stride;
        const residual=Math.abs(b.distance-metres);
        cost+=(Math.max(0,residual-1.2-.18*b.distance)/(1+.1*b.distance))**2;
      }
    }
    return .35+.65*Math.exp(-.5*cost);
  }

  // Votes concern only the short safe horizon ahead. Never extrapolate
  // through a junction, lift, destination, floor change or unplanned edge.
  function instructions(segments,route=[],directions={}) {
    const byId=new Map(segments.map(s=>[s.id,s]));
    const planned=new Map();
    route.forEach((id,i)=>{
      const s=byId.get(id), next=byId.get(route[i+1]);
      if (!s) return;
      const from=Object.hasOwn(directions,id) ? directions[id] : (next && s.end.includes(next) ? s.edge.from :
        next && s.start.includes(next) ? s.edge.to : null);
      if (s.edge.step || (s.edge.kind && s.edge.kind!=='walk') || planned.has(s) || (from!==s.edge.from && from!==s.edge.to)) planned.set(s,null);
      else planned.set(s,from===s.edge.from);
    });
    return (points,yaw,state,quality,margin,count=points.length)=>{
      if (state.reason && !['weak','along'].includes(state.reason)) return 'unknown';
      let ahead=0, divergent=0, min=Infinity, max=-Infinity, reference, segment;
      let last, forward, h, difference;
      // Exclude the freshly injected exploration samples until they take a step.
      for (let i=0;i<count;i++) {
        const p=points[i];
        if (last!==p.s) {
          last=p.s;
          forward=planned.get(last);
          if (forward!=null) {
            h=last.heading+(forward ? 0 : 180);
            reference ??= h;
            difference=Math.abs(wrap(h-reference));
          }
        }
        if (forward==null) continue;
        // A different directed corridor can have the same relative bearing
        // when the two particle groups disagree by 180 degrees.
        const d=wrap(h-yaw-p.off);
        if (difference>130 || Math.abs(d)>130) {
          state.opposed=true;
          return 'conflict';
        }
        // Even two collinear groups may straddle a decision point. Do not
        // carry a shared instruction beyond the first edge endpoint.
        segment ??= p.s;
        if (Math.abs(d)>30 || difference>35) { divergent++; continue; }
        if (segment!==p.s) continue;
        min=Math.min(min,d); max=Math.max(max,d);
        if ((forward ? p.s.length-p.along : p.along)>margin) ahead++;
      }
      if (quality>=.55 && ahead===count && count>0 && max-min<=35) return 'straight';
      // Uncertain distance on one bearing is not conflicting evidence.
      // Hide the arrow as the closest candidate reaches the decision buffer.
      if (divergent>=count*.15 || max-min>35)
        return 'conflict';
      return 'unknown';
    };
  }
  return {sequence,likelihood,instructions};
})();
if (typeof module!=='undefined') module.exports=Guidance;
