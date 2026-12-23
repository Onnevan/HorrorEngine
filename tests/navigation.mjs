import assert from 'node:assert/strict';
import {navMesh,navigation} from '../navigation.js';
const floor={x:0,z:0,y:-.05,w:10,depth:10,h:.1};
const wall={id:'wall',x:0,z:0,y:1,w:.1,depth:4,h:2};
const opened=new Set();
const mesh=(walk,solids=[])=>navMesh(walk,solids,()=>null,opened,()=>false,.24,1.75);
function route(nav,a,b){
 const job=nav.route(a,b);let r;
 do{r=job.next()}while(!r.done);
 return r.value;
}
const a={x:-2,y:0,z:0},b={x:2,y:0,z:0};
const detour=route(mesh([floor],[wall]),a,b);
assert(detour.some(n=>Math.abs(n.z)>2.2));
const door=mesh([floor],[{...wall,depth:12}]);
assert.equal(route(door,a,b).length,0);
opened.add('wall');door.clear();assert(route(door,a,b).length>2);
opened.clear();
assert.equal(route(mesh([floor,{...floor,y:2.95}]),a,{...b,y:3}).length,0);
for(const type of ['Escalera','Rampa']){
 const ramp={x:0,z:0,depth:1.2,w:3,base:0,rise:3,type};
 const nav=mesh([{...floor,x:-3,w:3},{...floor,x:3,w:3,y:2.95},ramp]);
 const path=route(nav,a,{...b,y:3});assert(path.length>0);assert(path.every((n,i)=>!i||Math.abs(n.y-path[i-1].y)<.38));
}
const d={type:'Personaje',id:'actor',walkClip:'Walk',idleClip:'Idle',navMode:'patrol',...a,y:1,h:2};
const position={set(x,y,z){Object.assign(this,{x,y,z})}};
const states=[];
const ai=navigation({objects:[d,{...b,type:'NavPoint',navWait:1}],roots:new Map([[d.id,{visible:true,position,rotation:{y:0}}]]),walk:[floor],solids:[wall],terrain:()=>null,opened,animate:(_,name)=>states.push(name),notify:assert.fail});
for(let i=0;i<500;i++){ai.tick(.03);assert(Math.abs(position.x)>.28||Math.abs(position.z)>2.2)}
assert(position.x>1.8);
assert(states.includes('Walk')&&states.includes('Idle'));
assert.equal(route(mesh([floor]),a,{x:20,z:0,y:0}).length,0);
const hill=navMesh([],[],(x,z)=>x*.15,opened,()=>false,.24,1.75);
const hillPath=route(hill,a,b);assert(hillPath.length>0&&hillPath.every(n=>n.y===n.x*.15));
const wander={...d,navMode:'wander',navRange:1.6,navWait:0};
const roaming=navigation({objects:[wander],roots:new Map([[d.id,{visible:true,position,rotation:{y:0}}]]),walk:[floor],solids:[],terrain:()=>null,opened,animate:()=>{},notify:assert.fail});
for(let i=0;i<500;i++){roaming.tick(.03);assert(Math.hypot(position.x+1.92,position.z)<=1.6001)}
console.log('Navigation tests passed');
