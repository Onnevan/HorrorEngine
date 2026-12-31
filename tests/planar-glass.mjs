import assert from 'node:assert/strict';
import * as T from 'three';
import {reflectedCamera,planarResolution,chooseGlass,createPlanarGlass} from '../planar-glass.js';
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
const cam=new T.PerspectiveCamera(60,1.6,.05,60);
cam.position.set(1,1.5,4);cam.lookAt(0,1.5,0);
const p=new T.Vector3(0,1.5,0),n=new T.Vector3(0,0,1);
for(const coord of [T.WebGPUCoordinateSystem,T.WebGLCoordinateSystem]){
 cam.coordinateSystem=coord;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 const m=reflectedCamera(T,cam,p,n,coord).camera;
 eq(m.position.x,1);eq(m.position.z,-4);eq(m.position.y,1.5);
 const d=m.getWorldDirection(new T.Vector3());assert.ok(d.z>0);
 // A point on the reflecting plane projects to the horizontal mirror of
 // the real camera, regardless of clipping convention.
 const world=new T.Vector3(.5,1.5,0),a=world.clone().project(cam),b=world.clone().project(m);
 eq(a.x,-b.x);eq(a.y,b.y);assert.ok(Number.isFinite(b.z));
}
cam.position.set(1,1.5,-4);cam.lookAt(0,1.5,0);cam.updateMatrixWorld(true);
eq(reflectedCamera(T,cam,p,n,T.WebGLCoordinateSystem).camera.position.z,4);
assert.deepEqual(planarResolution(2560,1600),[320,200]);assert.deepEqual(planarResolution(100,50),[100,50]);
cam.position.set(0,1.5,4);cam.lookAt(0,1.5,0);cam.updateMatrixWorld(true);
const scene=new T.Scene();
function pane(x,z){const obj=new T.Mesh(new T.PlaneGeometry(1.2,1),new T.MeshPhysicalMaterial());obj.position.set(x,1.5,z);obj.userData.windowGlass=true;scene.add(obj);return obj}
const a=pane(0,0),b=pane(1.3,0),c=pane(0,-3);
const selected=chooseGlass(T,scene,cam,T.WebGLCoordinateSystem);assert.equal(selected.object,a);assert.deepEqual(selected.group,[a,b]);
const light=new T.PointLight();light.shadow.autoUpdate=true;light.shadow.needsUpdate=true;scene.add(light);
let calls=0,target=null,mrt={old:true},scissor=true,fail=false;
const renderer={coordinateSystem:T.WebGLCoordinateSystem,autoClear:false,
 getDrawingBufferSize(v){return v.set(1600,1000)},getRenderTarget(){return target},getMRT(){return mrt},getViewport(v){return v.set(0,0,1600,1000)},getScissor(v){return v.set(0,0,1600,1000)},getScissorTest(){return scissor},
 setMRT(v){mrt=v},setRenderTarget(v){target=v},setViewport(){},setScissor(){},setScissorTest(v){scissor=v},
 render(s,camera){calls++;assert.ok(!a.visible&&!b.visible);assert.equal(light.shadow.autoUpdate,false);assert.equal(mrt,null);assert.ok(target);if(fail)throw Error('capture failed')}
};
const plan=createPlanarGlass(T,renderer,scene,cam,{interval:800,delay:0});
const now=performance.now()+10;
assert.equal(plan.update(true,now),true);assert.equal(calls,1);assert.equal(a.userData.hePlanarGlass,true);assert.equal(b.userData.hePlanarGlass,true);assert.equal(c.userData.hePlanarGlass,undefined);
assert.equal(target,null);assert.deepEqual(mrt,{old:true});assert.equal(a.visible,true);assert.equal(light.shadow.autoUpdate,true);assert.equal(light.shadow.needsUpdate,true);assert.equal(scissor,true);
assert.equal(plan.update(true,now+100),true);assert.equal(calls,1);
assert.equal(plan.update(true,now+850),true);assert.equal(calls,1); // cached while stationary
cam.position.x=.2;cam.lookAt(0,1.5,0);cam.updateMatrixWorld(true);
assert.equal(plan.update(true,now+1700),true);assert.equal(calls,2);
assert.equal(plan.update(false,now+1800),false);assert.equal(a.userData.hePlanarGlass,undefined);
fail=true;assert.throws(()=>plan.update(true,now+2600),/capture failed/);assert.equal(target,null);assert.equal(a.visible,true);assert.equal(light.shadow.autoUpdate,true);assert.equal(plan.update(true,now+4000),false);
plan.dispose();console.log('Planar glass: physical virtual camera on both sides, coplanar sharing, bounded render target, throttling, renderer/shadow restoration and failure fallback: OK');
