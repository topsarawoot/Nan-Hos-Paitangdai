// Graph decision points only. These candidates do not certify the presence
// of a sign, furniture or any other object at the hospital.
var Landmarks = (() => {
  function candidates(path,{nodes,adj},wheel=false,closed=new Set()) {
    const out=[];
    let walked=0;
    for (let i=1;i<path.length;i++) {
      const prev=path[i-1], next=path[i], id=next.from, node=nodes[id];
      walked+=prev.e.distance_m;
      const exits=adj[id].filter(({e,to})=>!e.staff && !e.closed && !closed.has(e.id)
        && (!wheel || (e.wheelchair_ok && !e.step && e.kind!=='stairs')) && to!==prev.from);
      if (!exits.some(x=>x.e.id===next.e.id)) continue;
      const ride=next.e.kind!=='walk' || prev.e.kind!=='walk';
      const bridge=node.floor!==nodes[next.to].floor && !ride;
      const degrees=ride ? 0 : ((next.h-prev.h+540)%360)-180;
      const turn=Math.abs(degrees)>=35;
      if (!ride && !bridge && !turn && exits.length<2) continue;
      const early=turn && walked<=5;
      const score=1+Math.min(3,exits.length-1)+2*turn+3*early+3*ride+3*bridge;
      out.push({id,to:next.to,score,turn,early,bridge,ride,exits:exits.length});
    }
    return out;
  }
  // Only already existing tour stops are labelled. Preserve user order and
  // both routes, with no extra camera stops or routing work on the phone.
  function highlights(points,legs,limit=3) {
    const stops=new Set(legs.map(l=>l.a.id));
    return new Set(points.filter(p=>stops.has(p.id)).sort((a,b)=>b.score-a.score)
      .slice(0,limit).map(p=>p.id));
  }
  return {candidates,highlights};
})();
if (typeof module!=='undefined') module.exports=Landmarks;
