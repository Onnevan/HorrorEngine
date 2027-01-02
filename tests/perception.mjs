import assert from 'node:assert/strict';
import * as T from 'three';
import {navigation} from '../navigation.js';
import {logicRuntime} from '../logic.js';

const base={type:'Personaje',id:'npc',name:'NPC',x:0,y:.9,z:0,w:.5,h:1.8,depth:.5,rot:0,navMode:'idle',hostile:'no'};
function fixture(props={}){
 const d={...base,...props},root=new T.Group();root.position.set(0,d.y,0);
 const events=[],actions=[];let occluded=false;let lastEye;
 const nav=navigation({objects:[d],roots:new Map([[d.id,root]]),walk:[],solids:[],opened:new Set(),notify(){},animate(){return true},visible(a,p,eye){lastEye=eye;return !occluded},event(name,id){events.push(name);void logic.emit(name,id)}});
 const logic=logicRuntime([{...d,logic:[{event:'seePlayer',condition:'playerVisible',yes:[{type:'characterAction',value:'stand'},{type:'soundPlay',value:'hello'}]},{event:'losePlayer',yes:[{type:'boneReset'}]}]}],{condition:nav.condition,action(type){actions.push(type)}});
 return {nav,a:nav.agents[0],root,events,actions,setOcclusion(v){occluded=v},getLastEye:()=>lastEye};
}
const player={x:0,y:1.65,z:3},tooFar={...player,z:30},behind={...player,z:-3},noise={x:0,y:0,z:2};
let f=fixture();
f.a.animation={key:'sit',priority:2};f.a.wait=2;f.a.repath=2;f.a.speed=0;
f.nav.pose(.4,player,null);
assert.equal(f.nav.condition('playerVisible','npc'),true);
assert.deepEqual(f.events,['seePlayer']);assert.deepEqual(f.actions,['characterAction','soundPlay']);
assert.equal(f.a.hostileState,undefined);
f.nav.pose(.4,player,null);assert.deepEqual(f.events,['seePlayer']);
f.setOcclusion(true);f.nav.pose(.4,player,null);
assert.deepEqual(f.events,['seePlayer','losePlayer']);assert.equal(f.actions.at(-1),'boneReset');
f.setOcclusion(false);f.nav.pose(.4,player,null);assert.equal(f.events.at(-1),'seePlayer');
f.nav.pose(.4,behind,noise);assert.equal(f.a.sees,false);assert.equal(f.a.hears,true);assert.equal(f.events.at(-1),'hearPlayer');
f.nav.pose(.4,tooFar,null);assert.equal(f.a.hears,false);assert.equal(f.events.at(-1),'loseSound');
f.root.visible=false;f.nav.pose(.4,player,null);assert.equal(f.a.sees,false);
f.root.visible=true;f.nav.pose(.4,player,null);assert.equal(f.events.at(-1),'seePlayer');
f=fixture({navMode:'wander'});f.a.wait=2;f.a.repath=2;f.a.speed=0;
f.nav.pose(.4,player,noise);assert.equal(f.a.sees,true);assert.equal(f.a.hears,true);
f=fixture({visionRange:0,hearing:0});f.nav.pose(.4,player,noise);assert.equal(f.a.sees,false);assert.equal(f.a.hears,false);assert.deepEqual(f.events,[]);
f=fixture({visionHeight:1.1,visionFov:360});f.nav.pose(.4,behind,null);assert.equal(f.a.sees,true);assert.ok(Math.abs(f.getLastEye().y-1.1)<1e-8);
f=fixture({hostile:'yes'});f.a.ready=true;f.nav.pose(.4,player,null);assert.equal(f.a.hostileState,'chase');assert.ok(f.events.includes('chaseStart'));
console.log('Perception: idle, seated animation, wander pause, passive logic, occlusion, FOV, eye height, hearing, explicit disable and hostile chase OK');
