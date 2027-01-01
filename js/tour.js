// Live pilot. Positions here belong to the preview, never to app.S or the AR tracker.
window.Tour = (() => {
  const A = window.app, from = 'S1-ENTRY', dest = 'R4-LAB', rad = Math.PI / 180;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const floor = f => L(`ชั้น ${f}`, `Floor ${f}`), zone = n => A.sh(A.bld(n.building));
  let session;
  // Keep each graph vertex, even when Route.steps combined several straight edges.
  // The two ends of a bridge are decisions even if the heading never changes.
  function plan() {
    const legs = [];
    for (const s of A.ways(from, dest)[0]?.st || []) {
      let a = A.node(s.from), part;
      if (s.kind !== 'walk') {
        legs.push({kind:s.kind, a, b:A.node(s.to), h:a.door_heading, points:[a,A.node(s.to)]});
        continue;
      }
      for (const e of s.edges) {
        const b = A.node(e.from === a.id ? e.to : e.from);
        const cross = a.floor !== b.floor || a.building !== b.building;
        if (!part || cross || part.cross) {
          part = {kind:'walk', a, h:s.h, points:[a], cross, metres:0};
          legs.push(part);
        }
        part.points.push(b);
        part.b = b;
        part.metres += Math.hypot(b.x-a.x,b.y-a.y);
        a = b;
      }
    }
    return legs;
  }

  function open(onClose) {
    if (session || !A.Scene.ok) return;
    const legs = plan();
    if (!legs.length) return;
    const stops = [...legs.map(l => l.a), legs.at(-1).b];
    const last = legs.length, root = document.createElement('section');
    const $ = id => root.querySelector('#'+id), controls = new AbortController();
    const listen = (el, name, fn) => el.addEventListener(name,fn,{signal:controls.signal});
    const lens = new THREE.PerspectiveCamera(72,1,.05,90);
    const eye = {x:stops[0].x,y:stops[0].y,h:legs[0].h,p:0,floor:stops[0].floor};
    let i=0, motion=null, paused=false, auto=false, wait=0, frame=0, stamp=0, zones=[], mapFloor;
    const view = A.Scene.preview(), canvas = view.canvas, parent = canvas.parentNode;
    const sibling = canvas.nextSibling, focus = document.activeElement, hidden = canvas.hidden;
    const behind = [...document.querySelectorAll('#app > .view:not([inert])')];
    const opened = new Set(legs.filter(l => l.a.type==='entry' && l.kind==='walk' &&
      Math.abs(Route.diff(l.h,l.a.door_heading))<15).map(l=>l.a.id));
    const close = (back=false) => {
      if (!session) return;
      cancelAnimationFrame(frame);
      controls.abort();
      parent.insertBefore(canvas,sibling);
      canvas.hidden=hidden;
      view.release();
      root.remove();
      behind.forEach(el=>el.inert=false);
      session=null;
      focus?.focus({preventScroll:true});
      onClose?.();
      if (!back && history.state?.tourLab) history.back();
    };
    session = {close, get debug() {
      return {i,last,stops,legs,eye:{...eye},zones,auto,paused,busy:!!motion,frames:drawn};
    }};
    let drawn=0;
    try {
      root.id='tour';
      root.setAttribute('role','dialog');
      root.setAttribute('aria-modal','true');
      root.setAttribute('aria-labelledby','tName');
      root.innerHTML=`
        <div id="tView"></div>
        <button id="tWalk" aria-label="${L('เดินต่อ','Walk on')}"><svg viewBox="0 0 100 60" aria-hidden="true"><path d="M50 5L95 45 82 55 50 29 18 55 5 45Z"/></svg></button>
        <div class="tTop">
          <button class="tc" id="tX" aria-label="${L('ปิดทัวร์','Close tour')}">${A.ic('close')}</button>
          <div class="tc" id="tName"><img src="icons/mark.png" alt=""><b></b></div>
          <button class="tc" id="tMap" aria-expanded="false" aria-label="${L('ขยายแผนที่','Enlarge map')}"></button>
        </div>
        <div class="tc" id="tCard">
          <div id="tBar"><i></i></div>
          <div class="tLine"><div id="tSay" aria-live="polite"><b></b><span></span></div><span id="tNo"></span></div>
          <div class="tActions">
            <button class="alt" id="tPrev" aria-label="${L('ย้อนกลับ','Previous stop')}">${A.ic('prev')}</button>
            <button class="go" id="tNext"></button>
            <button class="alt" id="tAuto" aria-pressed="false">${A.ic('play')}<span>${L('อัตโนมัติ','Auto')}</span></button>
          </div>
        </div>`;
      $('tName').querySelector('b').textContent=L('ไป'+A.nm(stops[last]),'To '+A.sh(stops[last]));
      behind.forEach(el=>el.inert=true);
      document.getElementById('app').append(root);
      $('tView').append(canvas);
      canvas.hidden=false;
      $('tX').onclick=()=>close();
      $('tNext').onclick=next;
      $('tPrev').onclick=()=>start(-1);
      $('tWalk').onclick=()=>start(1);
      $('tAuto').onclick=()=>{
        auto=!auto;
        if (auto && !motion) start(1);
        else if (motion && auto) { paused=false; stamp=0; schedule(); }
        update();
      };
      $('tMap').onclick=()=>{
        const big=$('tMap').classList.toggle('big');
        $('tMap').setAttribute('aria-expanded',big);
        $('tMap').setAttribute('aria-label',big ? L('ย่อแผนที่','Shrink map') : L('ขยายแผนที่','Enlarge map'));
      };
      let drag;
      $('tView').onpointerdown=e=>{
        if (motion || auto) return;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY};
        $('tView').setPointerCapture(e.pointerId);
      };
      $('tView').onpointermove=e=>{
        if (drag?.id!==e.pointerId || motion) return;
        eye.h=Route.mod(eye.h+(drag.x-e.clientX)*180/root.clientWidth);
        eye.p=Math.max(-35,Math.min(30,eye.p+(e.clientY-drag.y)*.2));
        drag.x=e.clientX; drag.y=e.clientY;
        schedule();
      };
      $('tView').onlostpointercapture=()=>{drag=null;};
      listen(window,'resize',schedule);
      listen(document,'visibilitychange',()=>{stamp=0; if (!document.hidden) schedule();});
      listen(window,'popstate',()=>close(true));
      listen(document,'keydown',e=>{
        if (e.key==='Escape') { e.preventDefault(); close(); }
        if (e.repeat) return;
        if (e.key==='ArrowRight') start(1);
        if (e.key==='ArrowLeft') start(-1);
      });
      try { history.pushState({tourLab:true},''); } catch {}
      settle(0);
      $('tX').focus({preventScroll:true});
    } catch (err) { close(); throw err; }

    function heading(k) {
      const n=stops[k], prev=legs[k-1];
      if (!k) return legs[0].h;
      if (prev.kind!=='walk') return Route.mod((n.door_heading ?? prev.h)+180);
      if (legs[k]?.kind!=='walk') return n.door_heading ?? prev.h;
      return prev.h;
    }
    // At a door, tilt up to include the name above it. Keep the eye on the graph.
    function pitch(k) { return !k ? -10 : !legs[k] || legs[k].kind!=='walk' ? 13 : 0; }
    function settle(k) {
      i=k; motion=null; paused=false;
      if (i===last) auto=false;
      const n=stops[i];
      Object.assign(eye,{x:n.x,y:n.y,floor:n.floor,h:heading(i),p:pitch(i)});
      // The connecting corridor must remain open on both sides of the seam.
      zones=view.zones([n,...[legs[i-1],legs[i]].filter(l=>l?.cross).flatMap(l=>[l.a,l.b])],opened);
      wait=auto ? (legs[i].cross || legs[i].kind!=='walk' ? 2.8 : 1.35) : 0;
      $('tView').style.opacity=1;
      update();
      schedule();
    }
    function update() {
      const l=legs[i], n=stops[i], reverse=motion?.dir===-1;
      let title, sub=zone(n)+' · '+floor(n.floor), label=L('เดินต่อ','Walk on');
      if (reverse) title=L('ย้อนกลับไป'+A.sh(stops[i-1]),'Back to '+A.sh(stops[i-1]));
      else if (!l) {
        title=L('ถึง'+A.nm(n)+'แล้ว','Arrived at '+A.sh(n));
        label=L('เริ่มนำทางไปที่นี่','Guide me here');
      } else if (l.kind!=='walk') {
        const up=l.b.floor>n.floor, lift=l.kind==='lift';
        title=L(`${up?'ขึ้น':'ลง'}${lift?'ลิฟต์':'บันได'}ไป${floor(l.b.floor)}`,
          `Take the ${lift?'lift':'stairs'} ${up?'up':'down'} to ${floor(l.b.floor)}`);
        label=L('ไป'+floor(l.b.floor),'Go to '+floor(l.b.floor));
      } else if (l.cross) {
        title=L('เดินตรงไปตามทางเชื่อม','Cross the bridge straight ahead');
        sub=L(`จาก${zone(n)} ${floor(n.floor)} ไป${zone(l.b)} ${floor(l.b.floor)}`,
          `${zone(n)} ${floor(n.floor)} → ${zone(l.b)} ${floor(l.b.floor)}`);
        label=L('ข้ามทางเชื่อม','Cross bridge');
      } else {
        const d=Route.diff(l.h,heading(i));
        if (Math.abs(d)>35) label=d>0 ? L('เลี้ยวขวา','Turn right') : L('เลี้ยวซ้าย','Turn left');
        const name=l.b.type==='poi' ? A.nm(l.b) : A.sh(l.b);
        title=L('เดินไปทาง'+name,'Walk toward '+name);
        sub=(i ? zone(n) : A.nm(n))+' · '+floor(n.floor)+L(` · ${Math.round(l.metres)} ม.`,` · ${Math.round(l.metres)} m`);
      }
      $('tSay').querySelector('b').textContent=title;
      $('tSay').querySelector('span').textContent=sub;
      $('tNo').textContent=`${i+1}/${last+1}`;
      $('tBar').style.setProperty('--p',(i+1)/(last+1));
      $('tPrev').disabled=!i || !!motion || auto;
      $('tNext').textContent=paused ? L('เดินต่อ','Resume') : motion || auto ? L('หยุด','Pause') : label;
      $('tAuto').hidden=!l && !motion;
      $('tAuto').querySelector('span').textContent=auto ? L('ทีละจุด','Manual') : L('อัตโนมัติ','Auto');
      $('tAuto').querySelector('svg').outerHTML=A.ic(auto ? 'walk' : 'play');
      $('tAuto').setAttribute('aria-pressed',auto);
      $('tWalk').hidden=!l || !!motion || auto;
      $('tWalk').setAttribute('aria-label',label);
      $('tWalk').classList.toggle('vertical',l?.kind!=='walk');
      root.classList.toggle('arrived',!l && !motion);
    }
    function next() {
      if (motion) {
        paused=!paused;
        stamp=0; update(); schedule();
      } else if (auto) {
        auto=false; update();
      } else if (i===last) {
        close(); A.go(dest);
      } else start(1);
    }

    function start(dir) {
      if (motion || !stops[i+dir]) return;
      const l=legs[dir===1 ? i : i-1], points=dir===1 ? l.points : [...l.points].reverse();
      const cut=reduced.matches || l.kind!=='walk';
      const target=Route.mod((l.h??eye.h)+(dir===1 ? 0 : 180));
      const angle=Route.diff(target,eye.h), end=Route.diff(heading(i+dir),target);
      const turn=Math.abs(angle)/155+Math.abs(eye.p)/90, walk=l.metres/4;
      const duration=cut ? .42 : turn+walk+Math.abs(end)/155;
      motion={dir,l,points,cut,target,angle,end,turn,walk,duration,t:0,h:eye.h,p:eye.p};
      stamp=0; paused=false;
      if (l.cross) zones=view.zones(points,opened);
      update(); schedule();
    }
    function move(dt) {
      const m=motion;
      m.t=Math.min(m.t+dt,m.duration);
      const ease=k=>k*k*(3-2*k);
      if (m.cut) {
        const f=m.t/m.duration;
        $('tView').style.opacity=Math.abs(1-2*f);
        if (f>=.5 && !m.changed) {
          const n=stops[i+m.dir];
          zones=view.zones([n],opened);
          Object.assign(eye,{x:n.x,y:n.y,floor:n.floor,h:heading(i+m.dir),p:pitch(i+m.dir)});
          m.changed=true;
        }
      } else if (m.t<m.turn) {
        const k=ease(m.t/m.turn);
        eye.h=m.h+m.angle*k; eye.p=m.p*(1-k);
      } else {
        // Interpolate by arc length along the ordered edges, never through a corner.
        let d=Math.min(m.l.metres,(m.t-m.turn)*4);
        for (let j=1;j<m.points.length;j++) {
          const a=m.points[j-1], b=m.points[j], length=Math.hypot(b.x-a.x,b.y-a.y);
          if (d>length && j<m.points.length-1) { d-=length; continue; }
          const f=length ? Math.min(1,d/length) : 1;
          eye.x=a.x+(b.x-a.x)*f; eye.y=a.y+(b.y-a.y)*f;
          eye.floor=f<.5 ? a.floor : b.floor;
          break;
        }
        eye.p=0; eye.h=m.target;
        if (m.t>m.turn+m.walk) {
          const f=ease((m.t-m.turn-m.walk)/(m.duration-m.turn-m.walk));
          eye.h+=m.end*f;
          eye.p=pitch(i+m.dir)*f;
        }
      }
      if (m.t>=m.duration) settle(i+m.dir);
    }
    function schedule() { if (!frame && session) frame=requestAnimationFrame(draw); }
    function draw(now) {
      frame=0;
      const dt=stamp ? Math.min(.25,(now-stamp)/1000) : 0;
      stamp=now;
      if (motion && !paused) move(dt);
      else if (!motion && auto && (wait-=dt)<=0) start(1);
      lens.position.set(eye.x,1.55,eye.y);
      lens.rotation.set(eye.p*rad,-eye.h*rad,0,'YXZ');
      // Fit the overhead sign on tall phones without moving behind the route.
      const doorFov=Math.min(119,Math.max(96,2*Math.atan(.8*root.clientHeight/root.clientWidth)/rad));
      lens.fov=76+Math.min(1,Math.max(0,eye.p/13))*(doorFov-76);
      view.render(lens);
      drawn++;
      mini();
      const l=legs[i];
      if (l && !motion) {
        const d=l.kind==='walk' ? Route.diff(l.h,eye.h) : l.b.floor>l.a.floor ? 0 : 180;
        $('tWalk').style.setProperty('--angle',d+'deg');
      }
      if (!paused && (motion || auto)) schedule();
    }
    function mini() {
      if (mapFloor!==eye.floor) {
        mapFloor=eye.floor;
        const nodes=legs.flatMap(l=>l.points).filter(n=>n.floor===mapFloor);
        const xs=nodes.map(n=>n.x), ys=nodes.map(n=>n.y);
        const size=Math.max(16,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))+14;
        const x=(Math.min(...xs)+Math.max(...xs)-size)/2, y=(Math.min(...ys)+Math.max(...ys)-size)/2;
        const plates=A.map.buildings.flatMap(b=>b.walkway ? [] : b.plates?.[mapFloor] || b.plates?.['*'] || []);
        const line=(a,b)=>`M${a.x} ${a.y}L${b.x} ${b.y}`;
        const paths=A.map.edges.filter(e=>e.kind==='walk' && !e.closed && !e.staff && !e.leave)
          .map(e=>[A.node(e.from),A.node(e.to)]).filter(([a,b])=>a.floor===mapFloor && b.floor===mapFloor);
        const route=legs.filter(l=>l.kind==='walk' && (l.a.floor===mapFloor || l.b.floor===mapFloor));
        $('tMap').innerHTML=`<svg viewBox="${x} ${y} ${size} ${size}" aria-hidden="true">
          ${plates.map(([x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}
          <path class="tw" stroke-width="${size*.064}" d="${paths.map(p=>line(...p)).join('')}"/>
          <path class="tr" stroke-width="${size*.042}" d="${route.map(l=>'M'+l.points.map(n=>n.x+' '+n.y).join('L')).join('')}"/>
          <g><path d="M0 -3.6L2.5 2.5 0 1.5 -2.5 2.5Z"/></g></svg><b>${floor(mapFloor)}</b>`;
        $('tMap').dataset.scale=size/27;
      }
      $('tMap').querySelector('g').setAttribute('transform',`translate(${eye.x} ${eye.y}) rotate(${eye.h}) scale(${$('tMap').dataset.scale})`);
    }
  }
  return {open,close:()=>session?.close(),get debug(){return session?.debug;}};
})();
