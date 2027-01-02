// Geometry for Node and classic workers. Map units are metres, never degrees.
const Walk = (() => {
  const inside = typeof module === 'undefined' ? booleanPointInPolygon :
    require('../vendor/turf-boolean-point-in-polygon.js');
  const delta = a => a >= -180 && a < 180 ? a : ((a % 360 + 540) % 360) - 180;
  // A conservative inner band, in metres. If the segment starts inside and
  // stays on the same side of every boundary line, its distance to any
  // boundary is at least the smaller endpoint distance. Include hole rings.
  // Outside this band (including all uncertain cases), use Turf as usual.
  function clearance2(polygon,x,y,u,v,r) {
    if (polygon.geometry.type!=='Polygon' || polygon.bbox || !inside([x,y],polygon)) return 0;
    let limit=r;
    for (const ring of polygon.geometry.coordinates) {
      for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const a=ring[j][0], b=ring[j][1], dx=ring[i][0]-a, dy=ring[i][1]-b;
        if (dx===0 && dy===0) continue;
        const start=dx*(y-b)-dy*(x-a), end=dx*(v-b)-dy*(u-a);
        if (!(start*end>0)) return 0;
        limit=Math.min(limit,Math.min(Math.abs(start),Math.abs(end))/Math.hypot(dx,dy));
      }
    }
    return Math.max(0,limit-1e-6)**2;
  }
  function index(walk, edges, floor) {
    if (walk.units !== 'm' || !Number.isFinite(floor)) throw RangeError('floor or units');
    const live = new Map(edges.filter(e => e.kind === 'walk' && !e.closed && !e.staff).map(e => [e.id,e]));
    const all = [], ends = new Map();
    for (const polygon of walk.features) {
      if (polygon.properties.floor !== floor) continue;
      for (const id of polygon.properties.edges) {
        const edge = live.get(id);
        if (!edge) continue;
        const [x,y,u,v,r] = walk.segments[id], length = Math.hypot(u-x,v-y);
        if (!(length > 0 && r > 0)) throw RangeError('invalid segment');
        const s = { id,x,y,r,length,ux:(u-x)/length,uy:(v-y)/length,polygon,
          heading:Math.atan2(u-x,y-v)*180/Math.PI, edge, group:null,
          clear2:clearance2(polygon,x,y,u,v,r) };
        all.push(s);
        for (const node of [edge.from, edge.to]) {
          if (!ends.has(node)) ends.set(node, []);
          ends.get(node).push(s);
        }
      }
    }
    for (const s of all) {
      s.start = ends.get(s.edge.from);
      s.end = ends.get(s.edge.to);
      s.near = [...new Set([s,...s.start,...s.end])];
    }
    return all;
  }
  function project(s,x,y) {
    return Math.max(0,Math.min(s.length,(x-s.x)*s.ux+(y-s.y)*s.uy));
  }
  function distance2(s,x,y,t) {
    return (s.x+t*s.ux-x)**2 + (s.y+t*s.uy-y)**2;
  }
  // Only move via a common endpoint, even where buffers overlap. Check the
  // actual 2D candidate before projecting, so parallel paths cannot rescue it.
  function match(p,heading,xy) {
    // The filter already stored h on the particle. Standalone callers may
    // still supply heading and their own scratch coordinates.
    if (heading!==undefined) p.h=heading;
    const old=p.s, h=p.h;
    let best = Infinity;
    const near=old.near, reach=old.r+1;
    for (let i=0;i<near.length;i++) {
      const s=near[i];
      if (s !== old) {
        const start = old.start===s.start || old.start===s.end;
        if ((start ? p.along : old.length-p.along) > reach) continue;
      }
      const t = project(s,p.x,p.y), d = distance2(s,p.x,p.y,t);
      if (d > s.r*s.r) continue;
      const a = Math.abs(delta(h-s.heading)), err = Math.min(a,180-a);
      const score = d + (err/65)**2;
      if (score >= best) continue;
      best = score;
      p.s = s; p.along = t; p.error = err; p.dist = d;
      if (i===0 && t>reach && old.length-t>reach) break;
    }
    if (best===Infinity) return false;
    if (p.dist<p.s.clear2) return true;
    xy ??= [0,0];
    xy[0]=p.x; xy[1]=p.y;
    return inside(xy, p.s.polygon);
  }
  function anchor(segments,x,y,h,id) {
    let best = Infinity, pick, ambiguous = false;
    for (const s of segments) {
      if (id && id !== s.id) continue;
      const t = project(s,x,y), d = distance2(s,x,y,t);
      if (d > s.r*s.r || !inside([x,y],s.polygon)) continue;
      const a = Math.abs(delta(h-s.heading));
      // At a common endpoint the forward and backward exits are distinct.
      const mismatch = t===0 ? a : t===s.length ? 180-a : Math.min(a,180-a);
      const cost = d + (mismatch/180)**2;
      if (cost < best-1e-7) {
        pick = {s,mismatch,along:t,x:s.x+t*s.ux,y:s.y+t*s.uy};
        best = cost; ambiguous = false;
      } else if (Math.abs(cost-best)<1e-7) ambiguous = true;
    }
    if (!pick) throw RangeError('no open walk near fix');
    return { ...pick, ambiguous };
  }
  // Select the largest posterior cluster before projecting, never a centroid
  // across corridors. Particles have equal weight after systematic resampling.
  function mode(cloud,count) {
    let groups=null, top;
    for (let i=0;i<count;i++) {
      const p=cloud[i];
      // Reuse a per-segment accumulator and link only this step's groups.
      const g = p.s.group ??= {s:p.s, count:0, t:0, square:0, offset:0, sum:0, next:null};
      if (!g.count) {
        g.offset=p.off; g.t=g.square=g.sum=0;
        g.next=groups; groups=g;
      }
      g.count++; g.t+=p.along; g.square+=p.along*p.along;
      g.sum+=delta(p.off-g.offset);
      if (!top || g.count>top.count) top=g;
    }
    const s=top.s, countTop=top.count, along=top.t/countTop;
    for (let g=groups;g;g=g.next) g.count=0;
    return {s, along, x:s.x+along*s.ux, y:s.y+along*s.uy, off:delta(top.offset+top.sum/countTop),
      spread:Math.sqrt(Math.max(0,top.square/countTop-along*along))};
  }
  // Explore a neighbouring walk only when the new sample actually reaches
  // a graph endpoint. Never jump to a disconnected line in an overlapping band.
  function explore(s,t,rand) {
    const start = t<0, exits = start ? s.start : s.end;
    const node = start ? s.edge.from : s.edge.to;
    const next = exits[Math.floor(rand()*exits.length)];
    const extra = Math.min(next.length,start ? -t : t-s.length);
    return {s:next,t:next.edge.from===node ? extra : next.length-extra};
  }
  // Endpoint arrays are shared by graph neighbours on this floor. Relax only
  // short paths: a disconnected or more distant node is outside the radius.
  function distances(sources, radius) {
    const dist = new Map(), queue = [];
    function visit(node, d) {
      if (d <= radius && d < (dist.get(node) ?? Infinity)) {
        dist.set(node,d);
        queue.push(node);
      }
    }
    for (const [node,d] of sources) visit(node,d);
    for (let i=0; i<queue.length; i++) {
      const node=queue[i];
      for (const s of node) visit(s.start===node ? s.end : s.start, dist.get(node)+s.length);
    }
    return ({s,along}) => Math.min((dist.get(s.start) ?? Infinity)+along,
      (dist.get(s.end) ?? Infinity)+s.length-along);
  }

  // Compare the first actual steps to the directed route, not to the phone's
  // pose while scanning a sign. Stop checking before the first possible turn.
  function departure(a, route) {
    const {s,along}=a, i=route.indexOf(s.id);
    if (i<0) return null;
    const next=route[i+1];
    let forward;
    if (next && s.end.some(e=>e.id===next)) forward=true;
    else if (next && s.start.some(e=>e.id===next)) forward=false;
    else if (along<.01 || s.length-along<.01) forward=along<.01;
    else return null;
    const room=forward ? s.length-along : along;
    return {heading:s.heading+(forward ? 0 : 180), count:Math.min(3,Math.floor(room/.9))};
  }

  function confidence(segments, route=[], base, stride=.63) {
    const planned=new Set(route), initial=departure(base,route);
    const sources=[];
    for (const s of segments) if (planned.has(s.id)) sources.push([s.start,0],[s.end,0]);
    const toRoute=distances(sources,3);
    let outside=0, direction=false, reference, straight=0;
    return (a,points,n,h,quality,lost) => {
      // A common stride bias is invisible to the particle spread. Without
      // a turn or fix, budget 10% distance drift (5 m at 50 m) in simulation.
      if (reference===undefined || Math.abs(delta(h-reference))>50) {
        reference=h;
        straight=0;
      }
      straight+=stride;
      if (initial && initial.count>0) {
        initial.count--;
        if (Math.abs(delta(h-initial.heading))>60) direction=true;
      }
      const onRoute=planned.has(a.s.id);
      outside=planned.size && !onRoute && toRoute(a)>2.5 ? outside+1 : 0;
      if (direction) return {conf:0,reason:'direction'};
      if (lost) return {conf:0,reason:'lost'};
      if (outside>=3) return {conf:0,reason:'offRoute'};

      // Count nearby mass across seams, even across several short edges.
      // A parallel corridor across a wall has no shortcut through XY space.
      let other, near=0, divergent=0;
      for (let i=0; i<n; i++) {
        const p=points[i];
        if (p.s===a.s) {
          if (Math.abs(p.along-a.along)<=3) near++;
        } else {
          other ??= distances([[a.s.start,a.along],[a.s.end,a.s.length-a.along]],3);
          if (other(p)<=3) near++;
          else if (!onRoute || !planned.has(p.s.id)) divergent++;
        }
      }
      const alongLimit=.55*5/(straight*.1);
      const conf=Math.min(near/n,quality,alongLimit);
      if (conf>=.55) return {conf,reason:null};
      if (near/n<.55 && divergent>=(n-near)/2) return {conf,reason:'split'};
      return {conf,margin:3+straight*.1,reason:near/n<.55 || alongLimit<.55 ? 'along' : 'weak'};
    };
  }
  return {index, match, anchor, mode, delta, project, explore, confidence};
})();
if (typeof module !== 'undefined') module.exports = Walk;
