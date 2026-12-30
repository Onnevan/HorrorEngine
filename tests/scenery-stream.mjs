import assert from 'node:assert/strict';
import {scenery} from '../scenery-stream.js';
import {proxyBakeKey,readProxyBake,worldBoxes} from '../compound-collider.js';
const obj=(id,x,extra={})=>({id,src:id,type:'GLB',x,z:0,y:1,w:8,h:4,depth:8,rot:0,...extra});
const a=obj('far',240),b=obj('near',20),c=obj('unbaked',260),j=obj('target',250),logic=obj('logic',250,{logic:[{condition:{target:'target'}}]});
a.proxyBake={key:proxyBakeKey(a,a.src),boxes:[0,0,0,10000,20000,10000]};
assert.deepEqual(readProxyBake(a,a.src),[{x:0,y:0,z:0,w:1,h:2,depth:1}]);
assert.equal(readProxyBake({...a,w:10},a.src),null);
assert.equal(readProxyBake({...a,proxyBake:{...a.proxyBake,boxes:[0,0,0,-1,1,1]}},a.src),null);
assert.equal(worldBoxes(a,readProxyBake(a,a.src))[0].x,240);
const rows=[a,b,c,j,logic,obj('duplicate1',200,{src:'shared'}),obj('duplicate2',205,{src:'shared'}),obj('physics',250,{physicsDynamic:true}),obj('child',250,{parentId:'near'}),obj('healthy',250,{healthEnabled:true}),obj('agent',250,{navMode:'wander'}),obj('tree',220,{outdoorKind:'tree'})];
const root=()=>({parent:{},userData:{},children:[],add(g){this.children.push(g)},remove(g){this.children=this.children.filter(x=>x!==g)}});
const attached=new Map(),released=[],loads=[];let resolve=null,invalidations=0;
const stream=scenery(rows,{x:0,z:0},d=>d.src,(d,current)=>{loads.push(d.id);return new Promise(r=>resolve=()=>r({id:d.id,userData:{}}))},()=>{},(src,g)=>released.push(g.id),()=>false,{extended:true,buildingDistance:100,canDefer:d=>d.id!=='unbaked'});
assert.equal(stream.has(a),true);assert.equal(stream.has(c),false);assert.equal(stream.managed(j),false);assert.equal(stream.managed(b),false); // parent of a protected child
for(const id of ['duplicate1','duplicate2','physics','child','healthy','agent'])assert.equal(stream.managed(rows.find(d=>d.id===id)),false);
for(const d of rows.filter(d=>stream.managed(d))){const r=root();attached.set(d.id,r);const model=stream.has(d)?null:{id:d.id,userData:{}};if(model)r.add(model);stream.bind(d,r,model);stream.initialReady(d,true)}
assert.deepEqual(released,['unbaked']);assert.equal(stream.counters.loaded,0);
const invalidate=()=>invalidations++;
stream.tick(0,{x:160,z:0},100,invalidate);assert.equal(loads.length,1);resolve();await new Promise(r=>setTimeout(r,0));assert.equal(stream.counters.loaded,1);
stream.tick(300,{x:0,z:0},100,invalidate);assert.equal(stream.counters.loaded,0);assert.equal(released.length,2);
stream.tick(600,{x:160,z:0},100,invalidate);assert.equal(stream.counters.busy,true);
stream.tick(900,{x:0,z:0},100,invalidate);resolve();await new Promise(r=>setTimeout(r,0));assert.equal(stream.counters.loaded,0);assert.equal(released.length,3);
stream.tick(1200,{x:160,z:0},100,invalidate);stream.close();resolve();await new Promise(r=>setTimeout(r,0));assert.equal(stream.counters.loaded,0);assert.equal(released.length,4);
assert.ok(invalidations>=2);
const noExtended=scenery([a],{x:0,z:0},d=>d.src,()=>{},()=>{},()=>{},()=>false);assert.equal(noExtended.managed(a),false);
console.log('Scenery: validated baked collisions, deferred static assets, protected logic/instances/physics, hysteresis, stale loads and teardown OK');
