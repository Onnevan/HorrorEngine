import assert from 'node:assert/strict';
import {collisionOnly,collisionOnlyPlan,localCollisionParts,modelWalkCandidates,markModelWalk} from '../collision-only.js';
import {worldBoxes} from '../compound-collider.js';
import {navMesh} from '../navigation.js';
const floor={id:'floor',type:'Suelo',collisionOnly:true,x:0,y:-.05,z:0,w:8,h:.1,depth:8,rot:0};
const wall={id:'wall',type:'Pared',collisionOnly:true,x:0,y:1.35,z:0,w:8,h:2.7,depth:.2,rot:0};
const doorway={id:'door',type:'Puerta',wallId:'wall',offset:0,x:0,y:1.1,z:0,w:1.4,h:2.2,depth:.2};
const manual={id:'manual',type:'Caja',collisionOnly:true,x:2,y:.5,z:2,w:1,h:1,depth:1,rot:0,colliderShape:'box'};
assert.ok(collisionOnly(floor));assert.ok(!collisionOnly({...floor,collisionOnly:false}));
assert.equal(collisionOnlyPlan(floor,[floor]).walk.length,1);
assert.equal(collisionOnlyPlan(floor,[floor]).solids.length,0);
assert.deepEqual(collisionOnlyPlan({...floor,collisionOnly:false},[floor]),{walk:[],solids:[]});
const pieces=collisionOnlyPlan(wall,[wall,doorway]).solids;
assert.ok(pieces.length>0);
assert.ok(pieces.every(b=>!(Math.abs(b.x)<b.w/2&&1<b.y+b.h/2&&1>b.y-b.h/2)),'the doorway remains physically open');
assert.equal(collisionOnlyPlan(manual,[manual]).solids[0].id,'manual');
const ramp={id:'ramp',type:'Rampa',collisionOnly:true,x:0,y:.5,z:0,w:4,depth:1,h:1,base:0,rise:1,rot:0};
assert.equal(collisionOnlyPlan(ramp,[ramp]).walk[0],ramp);
const arch={...doorway,openingProfile:'round'};
assert.ok(localCollisionParts(wall,[wall,arch]).length>localCollisionParts(wall,[wall,doorway]).length,'arched obstruction preserved');
const d={id:'room',type:'GLB',navFromModel:true,x:0,y:0,z:0,w:8,h:5,depth:8,rot:0};
const raw=[
 {x:0,y:-.1,z:0,w:8,h:.2,depth:8}, // first storey
 {x:0,y:2.9,z:0,w:8,h:.2,depth:8}, // second storey
 {x:3.9,y:1.5,z:0,w:.2,h:3,depth:8}, // thin wall
 {x:-2,y:.9,z:0,w:1,h:.2,depth:1}, // low obstacle
];
assert.equal(modelWalkCandidates(d,raw).length,3);
assert.equal(modelWalkCandidates({...d,navFromModel:false},raw).length,0);
assert.equal(modelWalkCandidates({...d,rotX:20},raw).length,0);
const boxes=worldBoxes(d,markModelWalk(d,raw));
assert.equal(boxes.filter(b=>b.navSurface).length,3);
assert.ok(!boxes[2].navSurface);
const nav=navMesh([],boxes,()=>NaN,new Set(),()=>false,.22,1.7);
assert.ok(nav.heights(0,0).some(y=>Math.abs(y)<1e-6));
assert.ok(nav.heights(0,0).some(y=>Math.abs(y-3)<1e-6));
assert.ok(nav.nearest({x:0,y:0,z:0}),'lower floor is navigable');
assert.ok(nav.nearest({x:0,y:3,z:0}),'upper floor is navigable');
assert.ok(!nav.nearest({x:-2,y:0,z:0},.2),'low obstruction blocks the actor');
const route=nav.route({x:0,y:0,z:0},{x:2,y:0,z:2});let result;
do{result=route.next()}while(!result.done);
assert.ok(result.value.length>1,'route exists on imported model without manual floor');
const noLink=nav.route({x:0,y:0,z:0},{x:0,y:3,z:0});do{result=noLink.next()}while(!result.done);
assert.equal(result.value.length,0,'separate levels not connected magically');
const manualNav=navMesh(collisionOnlyPlan(floor,[floor]).walk,[...pieces,...collisionOnlyPlan(manual,[manual]).solids],()=>NaN,new Set(),()=>false,.22,1.7);
assert.ok(manualNav.nearest({x:0,y:0,z:-2}));
assert.ok(!manualNav.nearest({x:2,y:0,z:2},.2));
console.log('Collision-only primitives, doorway/arch, ramps, static model multi-level support, blocked clearance and navigation routes: OK');
