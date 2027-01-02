// Check the interior shortcut against a full Turf check, including near edges.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const W = require('../../js/walk.js');
const inside = require('../../vendor/turf-boolean-point-in-polygon.js');
const walk = JSON.parse(fs.readFileSync(require.resolve('../walk.geojson')));
const live = require('../../js/moves.js').apply(require('../map.json'),'2027-01-02',false);

let checks=0, fast=0, rejected=0;
function check(s,x,y) {
  // Isolate one segment from its neighbours, so the expected polygon is known.
  const p={s,x,y,along:0,h:s.heading};
  const t=Math.max(0,Math.min(s.length,(x-s.x)*s.ux+(y-s.y)*s.uy));
  const d=(s.x+t*s.ux-x)**2+(s.y+t*s.uy-y)**2;
  const expected=d<=s.r*s.r && inside([x,y],s.polygon);
  assert.equal(W.match(p),expected,JSON.stringify([s.id,x,y]));
  checks++;
  if (d<s.clear2) fast++;
  if (!expected && d<=s.r*s.r) rejected++;
}
for (const floor of new Set(walk.features.map(f=>f.properties.floor))) {
  for (const s of W.index(walk,live.edges,floor)) {
    s.near=[s];
    for (const f of [0,.25,.5,.75,1]) {
      const x=s.x+s.ux*s.length*f, y=s.y+s.uy*s.length*f;
      for (let j=0;j<16;j++) for (const d of [0,.6,s.r-1e-5,s.r,s.r+1e-5])
        check(s,x+d*Math.cos(j*Math.PI/8),y+d*Math.sin(j*Math.PI/8));
    }
  }
}
assert.ok(fast>0);
const outer=[[-3,-3],[13,-3],[13,3],[-3,3],[-3,-3]];
const hole=[[3,1],[7,1],[7,2],[3,2],[3,1]];
const notch=[[-3,-3],[13,-3],[13,3],[6,3],[6,-1],[5,-1],[5,3],[-3,3],[-3,-3]];
const edge={id:'e',from:'a',to:'b',kind:'walk'};
for (const rings of [[outer,hole],[notch]]) {
  const polygon={properties:{edges:['e'],floor:1},geometry:{type:'Polygon',coordinates:rings}};
  const [s]=W.index({units:'m',segments:{e:[0,0,10,0,2]},features:[polygon]},[edge],1);
  assert.equal(s.clear2,0);
  for (const x of [3,4,5,5.5,6,7,8]) for (const y of [-1,0,1,1.5,2]) check(s,x,y);
}
assert.ok(rejected>0);
console.log('ok geometry against Turf',{checks,fast,rejected});
