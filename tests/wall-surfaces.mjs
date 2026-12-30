import assert from 'node:assert/strict';
import * as T from 'three';
import {slabGeometries,staticArchitectureIds} from '../slab-surfaces.js';
import {floorParts,wallParts} from '../architecture.js';
const wall=(id,x,z,rot=0,w=4,depth=.4,y=1.5,h=3)=>({id,type:'Pared',x,y,z,rot,w,h,depth,level:'base'});
const box=(w,h,depth)=>new T.BoxGeometry(w,h,depth);
const wallBox=(d,p)=>{const g=box(p.w,p.h,d.depth),uv=g.attributes.uv;for(let i=0;i<24;i++)uv.setY(i,uv.getY(i)+p.y+4);return g};
const geos=(rows,opts={})=>slabGeometries(T,rows,floorParts,box,{wallParts,wallBox,...opts});
function area(g,axis,sign=1,plane){
 let sum=0;const p=g.attributes.position,n=g.attributes.normal;
 for(let i=0;i<p.count;i+=3){
  const a=new T.Vector3().fromBufferAttribute(p,i),b=new T.Vector3().fromBufferAttribute(p,i+1),c=new T.Vector3().fromBufferAttribute(p,i+2),normal=new T.Vector3().fromBufferAttribute(n,i),cross=b.sub(a).cross(c.sub(a));
  assert.ok(cross.dot(normal)>0,'outward winding');
  if(normal.getComponent(axis)===sign&&(plane===undefined||Math.abs(a.getComponent(axis)-plane)<1e-5))sum+=cross.length()/2;
 }
 return sum;
}
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
let a=wall('a',0,0),b=wall('b',0,0,90);
let m=geos([a,b]);
eq(area(m.get('a'),1)+area(m.get('b'),1),3.2-.16);
eq(area(m.get('a'),1,-1)+area(m.get('b'),1,-1),3.2-.16);
m=geos([b,a]);eq(area(m.get('a'),1)+area(m.get('b'),1),3.04);
b=wall('b',0,0,45);m=geos([a,b]);eq(area(m.get('a'),1)+area(m.get('b'),1),3.2-.16/Math.sin(Math.PI/4));
// Offset walls of different thickness share a vertical face along z=.2.
b=wall('b',1,-.1,0,4,.6);m=geos([a,b]);eq(area(m.get('a'),2)+area(m.get('b'),2),15);
// Adjacent exact contact: remove both internal faces, retain the outside surfaces.
b=wall('b',0,.4);m=geos([a,b]);eq(area(m.get('a'),2),0);eq(area(m.get('b'),2,-1),0);eq(area(m.get('a'),2,-1),12);eq(area(m.get('b'),2),12);
// A genuine gap must not be closed by the tolerance.
b=wall('b',0,.401);m=geos([a,b]);eq(area(m.get('a'),2),12);eq(area(m.get('b'),2,-1),12);
// Door and window stay open and the vertical UVs remain those from wallBox.
const door={id:'door',type:'Puerta',wallId:'a',offset:-1,y:1,w:1,h:2};
const window={id:'window',type:'Ventana',wallId:'a',offset:1,y:1.75,w:1,h:.5};
m=geos([a,door,window]);eq(area(m.get('a'),2),9.5);
assert.ok(Math.min(...m.get('a').attributes.uv.array.filter((_,i)=>i%2===1))>=2);
b=wall('b',0,0,90);m=geos([a,b,door,window]);eq(area(m.get('a'),2),9.5);
// When isolated, the selected wall keeps its whole surface.
m=geos([a,b],{include:d=>d.id==='a'});eq(area(m.get('a'),1),1.6);assert.ok(!m.has('b'));
// Moving/hidden gameplay walls must not lose geometry due to static neighbors.
const moving={...b,logic:[{target:'b'}]},ids=staticArchitectureIds([a,moving]);
assert.ok(ids.has('a'));assert.ok(!ids.has('b'));
m=geos([a,moving],{eligible:d=>ids.has(d.id)});eq(area(m.get('a'),1)+area(m.get('b'),1),3.2);
console.log('Wall surfaces: perpendicular and angled intersections, coplanar sides, exact contacts, gaps, doors/windows, UVs, isolation and moving walls: OK');
const distant=Array.from({length:80},(_,i)=>wall('remote'+i,i*12+20,-20));
m=geos([a,b,...distant]);eq(area(m.get('a'),1)+area(m.get('b'),1),3.04);
for(const remote of distant)eq(area(m.get(remote.id),1),1.6);
console.log('Spatial broad phase: distant walls retain all geometry');
