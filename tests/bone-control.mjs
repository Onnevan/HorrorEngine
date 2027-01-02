import assert from 'node:assert/strict';
import * as T from 'three';
import {lookAngles,autoHeadName,normalizeBoneAction,createBoneRuntime,boneNames} from '../bone-control.js';
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);
assert.deepEqual(lookAngles(1,0,0),{yaw:65,pitch:0});
assert.deepEqual(lookAngles(-1,0,0,{yawLeft:110,yawRight:20,pitchUp:12,pitchDown:8}),{yaw:-90,pitch:0});
assert.equal(lookAngles(0,1,1).pitch,35);
assert.equal(lookAngles(0,-1,0).pitch,-45);
assert.equal(lookAngles(0,0,0),null);
assert.equal(autoHeadName(['Head_end','Neck','mixamorigHead']),'mixamorigHead');
assert.equal(normalizeBoneAction('boneLookPlayer',{boneWeight:0,yawLeft:0}).weight,0);
const scene=new T.Scene(),root=new T.Group(),neck=new T.Bone(),head=new T.Bone(),target=new T.Group();
neck.name='Neck';head.name='Head';scene.add(root,target);root.add(neck);neck.add(head);head.position.set(0,1,0);
// Blender-like arbitrary rest axes: head local Y is not assumed to be its forward axis.
head.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
scene.updateMatrixWorld(true);
const rest=head.quaternion.clone(),forward=new T.Vector3(0,0,1).applyQuaternion(head.getWorldQuaternion(new T.Quaternion()).invert());
const player=new T.Vector3(10,1,0),roots=new Map([['actor',root],['target',target]]);
const runtime=createBoneRuntime(T,roots,{initialIds:['actor']});
assert.deepEqual(boneNames(root),['Head','Neck']);
assert.ok(runtime.command('actor','boneLookPlayer',{boneSmooth:0,yawRight:65,boneWeight:100}));
runtime.tick(1/60,player);
let direction=forward.clone().applyQuaternion(head.getWorldQuaternion(new T.Quaternion()));
near(Math.atan2(direction.x,direction.z)*180/Math.PI,65);
for(let i=0;i<120;i++){runtime.restore();assert.ok(head.quaternion.angleTo(rest)<1e-7);runtime.tick(1/60,player)}
direction=forward.clone().applyQuaternion(head.getWorldQuaternion(new T.Quaternion()));
near(Math.atan2(direction.x,direction.z)*180/Math.PI,65);
runtime.restore();root.rotation.y=Math.PI/2;root.updateWorldMatrix(true,true);
runtime.tick(1/60,player);direction=forward.clone().applyQuaternion(head.getWorldQuaternion(new T.Quaternion()));
near(direction.x,1);
runtime.restore();runtime.command('actor','boneReset',{boneSmooth:0});runtime.tick(1/60,player);
assert.ok(head.quaternion.angleTo(rest)<1e-7);
root.rotation.y=0;
runtime.command('actor','boneRotate',{bone:'Head',boneY:30,boneSmooth:0});
for(let i=0;i<120;i++){runtime.restore();runtime.tick(1/60,player)}
near(rest.angleTo(head.quaternion)*180/Math.PI,30);
runtime.restore();runtime.command('actor','boneMove',{bone:'Head',boneX:.25,boneSmooth:0});
for(let i=0;i<120;i++){runtime.restore();runtime.tick(1/60,player)}
near(head.position.x,.25);
const saved=runtime.snapshot();assert.equal(saved.length,2);
runtime.dispose();near(head.position.x,0);assert.ok(head.quaternion.angleTo(rest)<1e-7);
const r2=createBoneRuntime(T,roots,{initialIds:['actor'],saved});
r2.tick(1/60,player);near(head.position.x,.25);near(rest.angleTo(head.quaternion)*180/Math.PI,30);
r2.restore();r2.command('actor','boneReset',{bone:'Head',boneSmooth:0});r2.tick(1/60,player);
near(head.position.x,0);assert.ok(head.quaternion.angleTo(rest)<1e-7);
target.position.set(0,1,10);
r2.command('actor','boneLookObject',{bone:'Head',lookTarget:'target',boneSmooth:0});
r2.tick(1/60,player);direction=forward.clone().applyQuaternion(head.getWorldQuaternion(new T.Quaternion()));near(direction.z,1);
r2.restore();r2.command('actor','boneLookPlayer',{bone:'Head',boneSmooth:0,boneDistance:1});r2.tick(1/60,player);assert.ok(head.quaternion.angleTo(rest)<1e-7);
r2.dispose();
// Mix a real animation clip and verify the procedural layer never contaminates it.
const r3=createBoneRuntime(T,roots,{initialIds:['actor']});
const mixer=new T.AnimationMixer(root),animated=rest.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.3));
const clip=new T.AnimationClip('nod',1,[new T.QuaternionKeyframeTrack('Head.quaternion',[0,1],[...rest.toArray(),...animated.toArray()])]);
mixer.clipAction(clip).play();
r3.command('actor','boneLookPlayer',{bone:'Head',boneWeight:50,boneSmooth:0});
for(let i=0;i<60;i++){
 r3.restore();mixer.update(1/60);
 const animatedBase=head.quaternion.clone();r3.tick(1/60,player);r3.restore();
 assert.deepEqual(head.quaternion.toArray(),animatedBase.toArray());
}
r3.dispose();mixer.stopAllAction();
console.log('Real Three.js bone runtime: limits, arbitrary bind axes, moving root, no accumulated rotation/translation, reset, object target, range and persistence OK');
