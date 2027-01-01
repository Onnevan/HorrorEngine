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
 const path=route(nav,a,{...b,y:3});assert(path.length>0);assert(path.every((n,i)=>!i||nav.segment(path[i-1],n)));
}
const d={type:'Personaje',id:'actor',w:.5,depth:.5,walkClip:'Walk',idleClip:'Idle',navMode:'patrol',...a,y:1,h:2};
const position={...a,y:1,set(x,y,z){Object.assign(this,{x,y,z})}};
const states=[];
const ai=navigation({objects:[d,{...b,type:'NavPoint',navWait:1}],roots:new Map([[d.id,{visible:true,children:[],position,rotation:{y:0}}]]),walk:[floor],solids:[wall],terrain:()=>null,opened,animate:(_,name)=>states.push(name),notify:assert.fail});
for(let i=0;i<500;i++){ai.tick(.03);assert(Math.abs(position.x)>.28||Math.abs(position.z)>2.2)}
assert(position.x>1.8);
assert(states.includes('Walk')&&states.includes('Idle'));
assert.equal(route(mesh([floor]),a,{x:20,z:0,y:0}).length,0);
const hill=navMesh([],[],(x,z)=>x*.15,opened,()=>false,.24,1.75);
const hillPath=route(hill,a,b);assert(hillPath.length>0&&hillPath.every(n=>n.y===n.x*.15));
const wander={...d,navMode:'wander',navRange:1.6,navWait:0};
position.set(-1.92,1,0);
const roaming=navigation({objects:[wander],roots:new Map([[d.id,{visible:true,children:[],position,rotation:{y:0}}]]),walk:[floor],solids:[],terrain:()=>null,opened,animate:()=>{},notify:assert.fail});
for(let i=0;i<500;i++){roaming.tick(.03);assert(Math.hypot(position.x+1.92,position.z)<=1.6001)}
console.log('Navigation tests passed');

const nurse={...d,type:'Enfermera',listenInterval:0,listenSeconds:1,hearing:4};
const events=[];
position.set(-2,1,0);
let pose;
const actor={visible:true,position,rotation:{y:0},children:[{position:{x:0,z:0},userData:{pose:(...args)=>{pose=args}}}]};
const round=navigation({objects:[nurse,{...b,type:'NavPoint'}],roots:new Map([[d.id,actor]]),
 walk:[floor],solids:[],terrain:()=>null,opened,animate:()=>{},notify:assert.fail,
 event:(type,id)=>events.push([type,id])});
round.tick(.05);
const before=position.x;
round.listen(nurse.id);
for(let i=0;i<10;i++)round.tick(.05);
assert.equal(position.x,before);
round.pose(.05,{x:before+1,y:1,z:0},{x:before+1,y:0,z:0});
assert(pose[2]&&pose[3]>0);
for(let i=0;i<45;i++)round.tick(.05);
assert(position.x>before);
assert.deepEqual(events,[['listenStart',d.id],['hearPlayer',d.id],['listenEnd',d.id]]);
round.listen(d.id,4);round.listen(d.id,0);
assert.equal(round.agents[0].listen,0);
console.log('Nurse stop, hearing and resume passed');
