// Only the preview camera moves here. It never updates app.S or AR positioning.
window.Tour = (() => {
  const A = window.app, rad = Math.PI / 180;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const floor = f => L(`ชั้น ${f}`, `Floor ${f}`), zone = n => A.sh(A.bld(n.building));
  let session;
  // Use the selected Route.steps in traversal order. Keep every intermediate
  // vertex for interpolation, even when a short straight needs no separate stop.
  function plan({from='S1-ENTRY',dest='R4-LAB',way=0}={}) {
    if (!A.node(from) || !A.node(dest) || A.pl(from)===A.pl(dest)) return [];
    const steps=A.ways(from,dest)[way]?.st;
    if (!steps?.length) return [];
    const legs=[];
    for (const s of steps) {
      let a=A.node(s.from);
      if (s.kind!=='walk') {
        legs.push({kind:s.kind,a,b:A.node(s.to),h:a.door_heading??0,points:[a,A.node(s.to)]});
        continue;
      }
      for (const e of s.edges) {
        const forward=e.from===a.id, b=A.node(forward ? e.to : e.from);
        const h=Route.mod(e.heading_deg+(forward?0:180)), outdoor=!!e.outdoor;
        const cross=a.floor!==b.floor || a.building!==b.building;
        let part=legs.at(-1);
        const delta=part ? Math.abs(Route.diff(h,part.h)) : 180;
        if (part?.kind!=='walk' || cross || part.cross || part.outdoor!==outdoor ||
            delta>=35 || (delta>=15 && part.metres>=3)) {
          part={kind:'walk',a,h,points:[a],cross,outdoor,metres:0,steps:0};
          legs.push(part);
        }
        part.points.push(b);
        part.b=b;
        part.steps+=e.step||0;
        part.metres+=Math.hypot(b.x-a.x,b.y-a.y);
        a=b;
      }
    }
    return legs;
  }

  const key=n=>n.building+':'+n.floor;
  let looks={}, loading;
  function loadLooks() {
    return loading ||= fetch('looks.json').then(r=>r.ok ? r.json() : {})
      .then(data=>{ looks=data || {}; }).catch(()=>{ looks={}; });
  }

  // Optional, local authoring data only. No objects are inferred from a room name.
  function decorate(group,id,config) {
    const colors=config.zones?.[id];
    if (colors) for (const o of group.children) {
      const color=colors[o.name];
      if (['wall','floor','rail'].includes(o.name) && /^#[\da-f]{6}$/i.test(color)) {
        o.material.color.set(color);
        if (o.instanceColor) o.instanceColor=null;
      }
    }
    if (!Array.isArray(config.things)) return;
    for (const item of config.things) {
      if (item?.zone!==id || ![item.x,item.y,item.h].every(Number.isFinite)) continue;
      const obj=new THREE.Group();
      obj.name=item.kind;
      obj.position.set(item.x,0,item.y);
      obj.rotation.y=-item.h*rad;
      function box(w,h,d,x,y,z,color) {
        const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color}));
        mesh.position.set(x,y,z);
        obj.add(mesh);
      }
      switch (item.kind) {
        case 'counter':
          box(2,1,.65,0,.5,0,0x957aa5);
          box(2.1,.08,.75,0,1.04,0,0xe8d9bf);
          break;
        case 'chairs':
          for (const x of [-.56,0,.56]) {
            box(.5,.09,.48,x,.45,0,0x735292);
            box(.5,.45,.06,x,.7,.21,0x9373ae);
            for (const z of [-.18,.18]) box(.36,.42,.04,x,.21,z,0x666577);
          }
          break;
        case 'plant':
          box(.42,.44,.42,0,.22,0,0xb8775e);
          box(.07,.65,.07,0,.72,0,0x674b36);
          for (const x of [-.18,0,.18]) {
            const leaf=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),new THREE.MeshBasicMaterial({color:x?0x348264:0x539a55}));
            leaf.position.set(x,x ? .94 : 1.24,0);
            leaf.scale.y=1.55;
            obj.add(leaf);
          }
          break;
        case 'poster':
        case 'sign': {
          const tall=item.kind==='poster', c=document.createElement('canvas');
          c.width=tall?384:768; c.height=tall?512:192;
          const ctx=c.getContext('2d');
          ctx.fillStyle=tall?'#fff7e7':'#482154'; ctx.fillRect(0,0,c.width,c.height);
          ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='700 54px "Plex Thai", sans-serif';
          ctx.fillStyle=tall?'#482154':'white';
          ctx.fillText(String(item.text||''),c.width/2,c.height/2,c.width-28);
          const label=new THREE.Mesh(new THREE.PlaneGeometry(c.width/512,c.height/512),
            new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));
          label.rotation.y=Math.PI;
          label.position.y=tall?1.55:2.2;
          obj.add(label);
          break;
        }
        default: continue;
      }
      group.add(obj);
    }
  }
  function outside() {
    const group=new THREE.Group();
    group.name='outdoor';
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.MeshBasicMaterial({color:0xbdb6ac}));
    ground.rotation.x=-Math.PI/2;
    group.add(ground);
    const grid=new THREE.GridHelper(1000,500,0xa8a49e,0xa8a49e);
    grid.position.y=.006;
    group.add(grid);
    return group;
  }

  // Keep the visible zones only. A route may visit many buildings over its lifetime.
  function environment(view,legs,config=looks) {
    const active=new Map(), fog=view.stage.fog;
    const sky=new THREE.Color(0xb7e1ff), haze=new THREE.Fog(0xdcecff,8,65);
    function show(nodes,outdoor=false) {
      const wanted=outdoor ? new Map([['sky',null]]) : new Map(nodes.map(n=>[key(n),n]));
      for (const [id,group] of active) if (!wanted.has(id)) {
        view.dispose(group);
        active.delete(id);
      }
      view.stage.background=outdoor ? sky : null;
      view.stage.fog=outdoor ? haze : fog;
      for (const [id,n] of wanted) {
        if (!active.has(id)) {
          const group=n ? view.build(n) : outside();
          if (!n) view.stage.add(group);
          else {
            group.name=id;
            decorate(group,id,config);
            for (const o of group.children) if (o.userData.door) {
              const a=A.node(o.userData.door);
              o.visible=!legs.some(l=>l.kind==='walk' && !l.outdoor &&
                l.points.some((p,j)=>p.id===a.id && [l.points[j-1],l.points[j+1]].some(b=>
                  b && Math.abs(Route.diff(Math.atan2(b.x-p.x,p.y-b.y)/rad,a.door_heading))<20)));
            }
          }
          group.visible=true;
          active.set(id,group);
        }
        for (const cap of active.get(id).userData.caps || []) cap.visible=!wanted.has(cap.userData.z);
      }
      view.stage.updateMatrixWorld(true);
      return [...active.values()];
    }
    function stop(i) {
      const n=legs[i]?.a || legs.at(-1).b;
      const adjacent=[legs[i-1],legs[i]].filter(l=>l?.cross && !l.outdoor);
      return show([n,...adjacent.flatMap(l=>[l.a,l.b])],legs[i]?.outdoor ?? legs[i-1]?.outdoor);
    }
    return {stop, travel:l=>show(l.points,l.outdoor)};
  }

  function open({from='S1-ENTRY',dest='R4-LAB',way=0}={},onClose) {
    if (session || !A.Scene.ok) return;
    const legs = plan({from,dest,way});
    if (!legs.length) return;
    const path=A.ways(from,dest)[way].path;
    const points=Landmarks.candidates(path,A.graph,A.S.wheel,A.closed());
    const highlights=Landmarks.highlights(points,legs);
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
    const env=environment(view,legs), chosen=A.node(dest);
    const arrival=new Map();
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
      return {i,last,from,dest,way,stops,legs,highlights:[...highlights],eye:{...eye},zones,auto,paused,busy:!!motion,frames:drawn};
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
          <button class="tc" id="tX" aria-label="${L('ปิดทางเดิน 3 มิติ','Close tour')}">${A.ic('close')}</button>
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
      $('tName').querySelector('b').textContent=L('ไป'+A.nm(chosen),'To '+A.sh(chosen));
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
      return arrival.get(k) ?? prev.h;
    }
    // At a blind turn, face the outgoing corridor before stopping. Only the
    // approach direction matters, so the same stop also works in reverse.
    function faceTurn(k) {
      const prev=legs[k-1], next=legs[k];
      if (prev?.kind!=='walk' || next?.kind!=='walk' || prev.outdoor || next.outdoor ||
          Math.abs(Route.diff(next.h,prev.h))<35 || arrival.has(k)) return;
      const a=stops[k], ray=new THREE.Raycaster(new THREE.Vector3(a.x,1.55,a.y),
        new THREE.Vector3(Math.sin(prev.h*rad),0,-Math.cos(prev.h*rad)),.01,3);
      const surfaces=[];
      zones.forEach(z=>z.traverseVisible(o=>{ if (o.isMesh) surfaces.push(o); }));
      arrival.set(k,ray.intersectObjects(surfaces,false).length ? next.h : prev.h);
    }
    // At a door, tilt up to include the name above it. Keep the eye on the graph.
    function pitch(k) { return stops[k].door_heading!=null && (!legs[k] || legs[k].kind!=='walk') ? 13 : !k ? -10 : 0; }
    function settle(k) {
      i=k; motion=null; paused=false;
      if (i===last) auto=false;
      const n=stops[i];
      Object.assign(eye,{x:n.x,y:n.y,floor:n.floor,h:heading(i),p:pitch(i)});
      // The connecting corridor must remain open on both sides of the seam.
      zones=env.stop(i);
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
        title=L('ถึง'+A.nm(chosen)+'แล้ว','Arrived at '+A.sh(chosen));
        if (chosen.up>n.floor) {
          title=L('ถึงทางเข้า'+zone(n),'Entrance to '+zone(n));
          sub=L('จุดหมายอยู่'+floor(chosen.up),'Destination on '+floor(chosen.up));
        } else if (chosen.at) sub=A.full(chosen);
        label=L('เริ่มนำทางไปที่นี่','Guide me here');
      } else if (l.kind!=='walk') {
        const up=l.b.floor>n.floor, lift=l.kind==='lift';
        title=L(`${up?'ขึ้น':'ลง'}${lift?'ลิฟต์':'บันได'}ไป${floor(l.b.floor)}`,
          `Take the ${lift?'lift':'stairs'} ${up?'up':'down'} to ${floor(l.b.floor)}`);
        label=L('ไป'+floor(l.b.floor),'Go to '+floor(l.b.floor));
      } else if (l.outdoor) {
        title=L('ช่วงนี้เดินนอกอาคาร','Walk outdoors here');
        sub=L('ไปทาง'+A.sh(l.b),'Toward '+A.sh(l.b));
      } else if (l.cross && l.a.floor!==l.b.floor) {
        title=L('เดินตรงไปตามทางเชื่อม','Go straight across the bridge');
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
      // Use the same names as the map. No unverified visual landmarks.
      if (!reverse && l?.kind==='walk' && !l.outdoor && !l.cross && highlights.has(n.id))
        sub=L('จุดสังเกต · ','Landmark · ')+A.sh(n)+' · '+floor(n.floor);
      if (!reverse && !i && l?.kind==='walk' && !l.outdoor && !l.cross &&
          highlights.has(l.b.id) && points.some(p=>p.id===l.b.id && p.early)) {
        const d=Route.diff(legs[1].h,l.h);
        if (Math.abs(d)<150) title+=(d>0 ? L(' แล้วเลี้ยวขวา',' then turn right') : L(' แล้วเลี้ยวซ้าย',' then turn left'));
      }
      const moving=reverse ? legs[i-1] : l;
      if (reverse && moving.outdoor) sub=L('ช่วงนี้เดินนอกอาคาร','Walk outdoors here');
      if (moving?.steps) sub+=L(` · มีบันได ${moving.steps} ขั้น`,` · ${moving.steps} steps`);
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
      $('tWalk').dataset.action=label;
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
      if (l.kind==='walk') zones=env.travel(l);
      if (dir===1) faceTurn(i+1);
      const cut=reduced.matches || l.kind!=='walk';
      const target=Route.mod((l.h??eye.h)+(dir===1 ? 0 : 180));
      const angle=Route.diff(target,eye.h), end=Route.diff(heading(i+dir),target);
      const turn=Math.abs(angle)/155+Math.abs(eye.p)/90, walk=l.metres/4;
      const duration=cut ? .42 : turn+walk+Math.abs(end)/155;
      motion={dir,l,points,cut,target,angle,end,turn,walk,duration,t:0,h:eye.h,p:eye.p};
      stamp=0; paused=false;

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
          zones=env.stop(i+m.dir);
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
      // Some doors stand closer than 1.5 m. Step the lens back while looking up at
      // the name, without moving eye off the route.
      const facing=stops[motion && (motion.cut ? motion.changed : motion.t>=motion.turn) ? i+motion.dir : i];
      const near=eye.p>0 && zones.flatMap(z=>z.children).find(o=>o.userData.door===facing?.id)?.userData.back || 0;
      const back=near*Math.min(1,eye.p/13);
      lens.position.set(eye.x-Math.sin(eye.h*rad)*back,1.55,eye.y+Math.cos(eye.h*rad)*back);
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
        if (!auto && l.kind==='walk') {
          const label=Math.abs(Route.diff(eye.h,heading(i)))>35 ? L('เดินต่อ','Walk on') : $('tWalk').dataset.action;
          $('tNext').textContent=label;
          $('tWalk').setAttribute('aria-label',label);
        }
      }
      if (!paused && (motion || auto)) schedule();
    }
    // แผนที่ย่อแบบเกม: เกาะตัวเรา หันหน้าขึ้นเสมอ ช่วงเดินต่อกันบนระดับเดียวอยู่แผ่นเดียวกัน
    const runs=[]; let map2=null, run=null, tagAt=0;
    for (const l of legs) if (l.kind==='walk') { if (!runs.at(-1)?.open) runs.push({open:true,legs:[]}); runs.at(-1).legs.push(l); } else if (runs.length) runs.at(-1).open=false;
    const here=()=>{ const near=[motion?.l,legs[i],legs[i-1]].filter(l=>l?.kind==='walk'), l=near.find(l=>l.points.some(n=>n.floor===eye.floor)) || near[0]; return runs.find(r=>r.legs.includes(l)) || run || runs[0]; };
    function mini() {
      const M=$('tMap'), big=M.classList.contains('big'), r=here();
      if (!M.lastElementChild) { M.innerHTML='<div></div><b></b>'; map2=null; }
      if (mapFloor!==eye.floor) { mapFloor=eye.floor; M.lastChild.textContent=floor(mapFloor); }
      if (!map2 || r!==run) {
        run=r; const zs=[], pts=r ? r.legs.flatMap(l=>l.points) : [A.node(legs[0].a.id)];
        for (const n of pts) if (!zs.some(z=>z.b===n.building && z.f===n.floor)) zs.push({b:n.building,f:n.floor});
        map2=Map2D.view(M.firstChild,{zs,cues:pts.filter(n=>highlights.has(n.id)),line:r ? r.legs.map(l=>l.points) : null,dest:legs.at(-1).b?.id || legs.at(-1).points.at(-1).id,follow:true,mute:!big}); tagAt=0;
      }
      if (map2.o.mute===big) { map2.o.mute=!big; tagAt=0; }
      map2.look(eye.x,eye.y,eye.h,big ? 8.5 : 4.4);
      if (performance.now()-tagAt>(big ? 120 : 1e9)) { tagAt=performance.now(); map2.tags(); }
    }
  }
  return {open,plan,environment,loadLooks,close:()=>session?.close(),get debug(){return session?.debug;}};
})();
