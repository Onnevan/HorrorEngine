import assert from 'node:assert/strict';
import {navigation} from '../navigation.js';

function setup(extra={},solids=[]){
 const d={id:'npc',type:'Personaje',navMode:'wander',w:.4,h:2,depth:.4,y:1,
  idleClip:'Idle',walkClip:'Walk',routineMin:1,routineMax:1,
  customAnimations:['Rezo','Canto','Espera'].map((clip,i)=>({clip,id:'slot'+i,routine:i<2})),...extra};
 const position={x:0,y:1,z:0,set(x,y,z){Object.assign(this,{x,y,z})}};
 const root={position,rotation:{y:0},visible:true,children:[]};
 const calls=[];
 const nav=navigation({objects:[d],roots:new Map([[d.id,root]]),
  walk:[{x:0,y:-.05,z:0,w:12,h:.1,depth:12}],solids,opened:new Set(),terrain:()=>null,
  animate:(_,clip,speed,loop,motion,opts)=>{if(opts)calls.push({clip,loop,...opts});return true},notify:assert.fail});
 const a=nav.agents[0];
 a.wait=10;
 function advance(n){for(let i=0;i<n;i++)nav.tick(.05)}
 return {nav,a,root,calls,advance};
}
const wall={id:'wall',x:0,y:1,z:.45,w:8,h:2,depth:.1};
for(const routineOrder of ['random','cycle']){
 const {a,calls,advance,root}=setup({routineOrder},[wall]);
 advance(19);assert.equal(calls.length,0);
 advance(26);assert.equal(calls.length,1);assert.equal(calls[0].loop,false);
 assert(Math.cos(root.rotation.y)<.2);
 if(routineOrder==='cycle')assert.equal(calls[0].clip,'Rezo');
 calls[0].onFinish();await Promise.resolve();assert(!a.animation);
 a.wait=8;advance(45);assert.equal(calls.length,2);
 assert.notEqual(calls[1].clip,calls[0].clip);assert(!calls.some(x=>x.clip==='Espera'));
}
for(const sound of [true,false]){
 const {a,calls,advance,nav}=setup({hostile:'yes'});
 advance(22);assert(a.animation.routine);
 nav.pose(.05,{x:0,y:1.65,z:sound?30:4},sound?{x:1,y:0,z:0}:null);
 assert.equal(a.hostileState,sound?'search':'chase');assert(!a.animation);
 nav.motion.play(a,'slot2');calls[0].onFinish();await Promise.resolve();
 assert.equal(a.animation.key,'slot2');
}
for(const extra of [{navMode:'idle'},{customAnimations:[]},{navMode:'patrol'}]){
 const {advance,calls,a}=setup(extra);a.points=[{x:2,y:0,z:0}];advance(50);assert(!calls.length);
}
console.log('NPC routines passed');
