import assert from 'node:assert/strict';
import * as T from 'three';
import {shadowBudget,shadowSlots} from '../shadow-budget.js';
const limits={maxSampledTexturesPerShaderStage:16,maxSamplersPerShaderStage:16};
assert.equal(shadowSlots(limits),12);
assert.equal(shadowSlots(limits,true),11);
assert.equal(shadowSlots(null),Infinity);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),lamp=new T.SpotLight();
lamp.castShadow=true;lamp.userData.lampActive=false;lamp.intensity=0;
const lights=Array.from({length:15},(_,i)=>{
 const l=new T.PointLight();l.position.x=15-i;l.castShadow=true;return l;
});
scene.add(...lights,camera);camera.add(lamp);scene.updateMatrixWorld(true);
const budget=shadowBudget(T,scene,camera,lamp,null,shadowSlots(limits));
const count=()=>lights.filter(l=>l.castShadow).length;
for(const mode of ['balanced','full']){
 budget.setMode(mode);budget.tick(100);
 assert(lamp.castShadow);assert.equal(count(),11);
 assert(lights.at(-1).castShadow&&!lights[0].castShadow);
 lamp.userData.lampActive=true;lamp.intensity=1;budget.tick(200);
 assert.equal(count(),11);assert(lamp.castShadow);
}
budget.setMode('balanced');budget.tick(300,4);assert.equal(count(),3);
budget.setMode('off');budget.tick(400);assert.equal(count(),0);assert(!lamp.castShadow);
console.log('Shadow texture limits and adaptive caps passed');
