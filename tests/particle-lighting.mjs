import assert from 'node:assert/strict';
import {particleLightDefaults,particleLightFlicker,createParticleLights} from '../particle-lighting.js';
assert.equal(particleLightDefaults('Fuego',0).lightEnabled,true);
assert.equal(particleLightDefaults('Humo',0).lightEnabled,false);
assert.equal(particleLightDefaults('Fuego',0).lightIntensity,24);
for(let i=0;i<1000;i++){const f=particleLightFlicker(i/60,.32,5);assert.ok(f>=.68&&f<=1.32)}
assert.equal(particleLightFlicker(10,0),1);
class V {
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 copy(v){return this.set(v.x,v.y,v.z)}
 add(v){return this.set(this.x+v.x,this.y+v.y,this.z+v.z)}
 applyQuaternion(){return this}
 distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}
}
class PointLight {
 constructor(color,intensity,distance,decay){Object.assign(this,{intensity,distance,decay,userData:{},position:new V(),color:{setHex(v){this.hex=v}}})}
 dispose(){this.disposed=true}
}
const scene={visible:true,children:[],add(l){this.children.push(l)},remove(l){this.children=this.children.filter(x=>x!==l)}};
const root=(x)=>({visible:true,parent:scene,getWorldPosition:v=>v.set(x,0,0),getWorldQuaternion:()=>{}});
const a=root(3),b=root(1),off=root(0);
const cfg={...particleLightDefaults('Fuego',0),distance:30,lightFlicker:0};
const p=createParticleLights({Vector3:V,Quaternion:class{},PointLight},scene,[{root:a,v:cfg},{root:b,v:cfg},{root:off,v:{...cfg,lightEnabled:false}}],1);
const [light]=scene.children;assert.equal(scene.children.length,1);assert.equal(light.castShadow,false);
const camera={getWorldPosition:v=>v.set(0,0,0)};
p.tick(camera,0);assert.equal(p.stats(),1);assert.equal(light.position.x,1);assert.equal(light.position.y,.45);assert.equal(light.intensity,24);assert.equal(light.distance,9);assert.equal(light.decay,2);
b.visible=false;p.tick(camera,1);assert.equal(light.position.x,3);
a.visible=false;p.tick(camera,1);assert.equal(light.intensity,0);
a.visible=true;p.tick(camera,1);p.hide();assert.equal(light.intensity,0);
p.tick(camera,1,false);assert.equal(light.intensity,0);
p.dispose();assert.equal(scene.children.length,0);assert.equal(light.disposed,true);
console.log('Particle point lights: presets, flicker, nearest allocation, emitter visibility, hide and disposal: OK');
