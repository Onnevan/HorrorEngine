import assert from 'node:assert/strict';
import {stagedMaterials,refinementClock} from '../progressive-boot.js';
import {scenery} from '../scenery-stream.js';
class Material{
 constructor(settings){Object.assign(this,settings)}
 copy(other){Object.assign(this,other);return this}
}
let expensive=0;
const staged=stagedMaterials({MeshStandardMaterial:Material},d=>{expensive++;return {map:d.id,normalMap:'normal'}},d=>d.id,d=>({color:0xaaaaaa}));
const a=staged.material({id:'stone'}),b=staged.material({id:'wood'});
assert.equal(staged.material({id:'stone'}),a);
assert.equal(expensive,0);assert.equal(staged.remaining,2);assert.equal(a.map,undefined);
assert.equal(staged.refine(),true);assert.equal(a.map,'stone');assert.equal(a.needsUpdate,true);assert.equal(b.map,undefined);
assert.equal(expensive,1);staged.refine();assert.equal(b.normalMap,'normal');assert.equal(staged.refine(),false);
const gate=refinementClock({delay:100,interval:100,maxFrameGap:50,healthyFrames:3});gate.start(0);
for(let n=10;n<100;n+=10)assert.equal(gate.ready(n),false);
assert.equal(gate.ready(100),true);assert.equal(gate.ready(110),false);
assert.equal(gate.ready(210),false);assert.equal(gate.ready(220,true),false);
assert.equal(gate.ready(230),false);assert.equal(gate.ready(240),false);assert.equal(gate.ready(250),true);
const obj=(id,x,extra={})=>({id,src:id,type:'GLB',x,z:0,w:8,h:4,depth:8,...extra});
const near=obj('near',2),unbaked=obj('unbaked',5),dynamic=obj('moving',4,{physicsDynamic:true});
let loaded=null,disposed=false;
const stream=scenery([near,unbaked,dynamic],{x:0,z:0},d=>d.src,async d=>({id:d.id}),()=>{},()=>{},()=>false,{extended:true,progressive:true,canDefer:d=>d!==unbaked,clock:()=>0});
assert.equal(stream.has(near),true);assert.equal(stream.has(unbaked),false);assert.equal(stream.managed(dynamic),false);
const proxy={geometry:{dispose(){disposed=true}}};
const root={parent:{},userData:{},add(g){loaded=g},remove(g){assert.equal(g,proxy)}};
stream.bind(near,root,null,proxy);stream.initialReady(near);
assert.equal(stream.pendingNear({x:0,z:0},100),true);
stream.tick(0,{x:0,z:0},100,()=>{});
await new Promise(r=>setTimeout(r,0));
assert.equal(loaded.id,'near');assert.equal(disposed,true);assert.equal(stream.pendingNear({x:0,z:0},100),false);
console.log('Progressive boot: shared material identity, staged upgrades, healthy-frame gate, near-model deferral and collider preservation OK');
