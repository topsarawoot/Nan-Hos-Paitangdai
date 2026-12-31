// Geometry for Node and classic workers. Map units are metres, never degrees.
const Walk = (() => {
  const inside = typeof module === 'undefined' ? booleanPointInPolygon :
    require('../vendor/turf-boolean-point-in-polygon.js');
  const delta = a => a >= -180 && a < 180 ? a : ((a % 360 + 540) % 360) - 180;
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
          heading:Math.atan2(u-x,y-v)*180/Math.PI, edge };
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
  function match(p,h,xy) {
    const old = p.s;
    let best = Infinity;
    for (const s of old.near) {
      if (s !== old) {
        const start = old.edge.from === s.edge.from || old.edge.from === s.edge.to;
        if ((start ? p.along : old.length-p.along) > old.r + 1) continue;
      }
      const t = project(s,p.x,p.y), d = distance2(s,p.x,p.y,t);
      if (d > s.r*s.r) continue;
      const a = Math.abs(delta(h-s.heading)), err = Math.min(a,180-a);
      const score = d + (err/65)**2;
      if (score >= best) continue;
      best = score;
      p.s = s; p.along = t; p.error = err; p.dist = d;
    }
    xy[0]=p.x; xy[1]=p.y;
    return best < Infinity && inside(xy, p.s.polygon);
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
    const groups = [];
    let top;
    for (let i=0;i<count;i++) {
      const p=cloud[i];
      let g = p.s.group;
      if (!g) {
        g = {s:p.s, count:0, t:0, square:0, offset:p.off, sum:0};
        p.s.group=g; groups.push(g);
      }
      g.count++; g.t+=p.along; g.square+=p.along*p.along;
      g.sum+=delta(p.off-g.offset);
      if (!top || g.count>top.count) top=g;
    }
    for (const g of groups) g.s.group=null;
    const s=top.s, along=top.t/top.count;
    return {s, along, x:s.x+along*s.ux, y:s.y+along*s.uy, off:delta(top.offset+top.sum/top.count),
      spread:Math.sqrt(Math.max(0,top.square/top.count-along*along)), share:top.count/count};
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
  return {index, match, anchor, mode, delta, project, explore};
})();
if (typeof module !== 'undefined') module.exports = Walk;
