import test from 'node:test';
import assert from 'node:assert/strict';
import {layout,repeatModel} from './module-array.js';
import {editArchitecture,worldPoint} from './architecture-handles.js';
const d={type:'GLB',id:'trim',x:3,y:1,z:7,w:2,h:1,depth:1,rot:90,moduleArray:{width:2}};
function drag(row,key,delta){
 const r=editArchitecture([row],row.id,key,delta);
 assert.deepEqual(r.changed,[row.id]);
 return r.objects[0];
}
test('rotated end grips leave the other end fixed',()=>{
 for(const side of [1,-1]){
  const n=drag(d,side>0?'u+':'u-',{x:5,z:-side*4.1});
  assert.equal(layout(n).x.count,3);
  assert.equal(n.w,2);
  assert.equal(worldPoint(n,-side*3).z,worldPoint(d,-side).z);
  assert.equal(d.moduleArray.width,2);
 }
});
test('grid spacing, exact fit, independent axes and JSON',()=>{
 const row={...d,moduleArray:{grid:true,width:7,gapX:.5,gapZ:.2,fit:true}};
 const n=drag(row,'v-',{x:-2.5,z:1});
 const {x,z}=layout(JSON.parse(JSON.stringify(n)));
 assert.equal(x.count,3);assert.equal(x.scale,1);
 assert.equal(z.count,3);assert.equal(z.span,3.5);
 assert.equal(worldPoint(n,0,z.span/2).x,3.5);
 assert.equal(layout(drag(d,'u+',{x:0,z:100})).total,1);
});
test('one shared mesh per part and reusable instance storage',()=>{
 class Matrix4{
  makeScale(){return this}
  setPosition(x,y,z){this.p=[x,y,z]}
  multiply(){return this.p}
 }
 class InstancedMesh{
  constructor(geometry,material,count){Object.assign(this,{geometry,material,instanceMatrix:{count},userData:{},poses:[]})}
  setMatrixAt(i,p){this.poses[i]=p}
  computeBoundingBox(){} computeBoundingSphere(){} dispose(){this.disposed=true}
 }
 const source={isMesh:true,geometry:{},material:{},matrixWorld:{clone:()=>({})}};
 const root={updateMatrixWorld(){},traverseVisible(f){f(source)},clear(){},position:{set(){}},scale:{setScalar(){}},add(b){this.batch=b},remove(){}};
 assert.ok(repeatModel({Matrix4,InstancedMesh},root,d));
 const first=root.batch;
 root.updateArray({...d,moduleArray:{width:6}});
 assert.ok(first.disposed);
 const b=root.batch;
 assert.equal(b.geometry,source.geometry);
 assert.equal(b.material,source.material);
 assert.deepEqual(b.poses,[[-2,0,0],[0,0,0],[2,0,0]]);
 root.updateArray(d);
 assert.equal(root.batch,b);assert.equal(b.count,1);
});
