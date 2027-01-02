import assert from 'node:assert/strict';
import * as T from 'three';
import {clothDefaults,createClothSolver,projectClothPressure,writeClothWeights} from '../cloth-core.js';
import {clothPressureDirection,createClothInstance,clothSignature} from '../cloth-runtime.js';

const near=(a,b,t=1e-5)=>assert.ok(Math.abs(a-b)<t,a+' != '+b);
const root=new T.Group(),bone=new T.Bone();bone.name='Chest';root.add(bone);root.rotation.y=Math.PI/2;bone.rotation.z=Math.PI/2;
root.updateMatrixWorld(true);
const objectD=clothPressureDirection(T,root,{pressureSpace:'object',pressureVector:[0,0,-1]});near(objectD[0],-1);near(objectD[2],0);
const boneD=clothPressureDirection(T,root,{pressureSpace:'bone',pressureBone:'Chest',pressureVector:[1,0,0]});near(boneD[1],1);
const worldD=clothPressureDirection(T,root,{pressureSpace:'world',pressureVector:[0,0,-2]});near(worldD[2],-1);
assert.equal(clothPressureDirection(T,root,{pressureVector:[0,0,0]}),null);

const top={nodes:[{members:[0]},{members:[1]},{members:[2]}],edges:[],bends:[]},initial=[[0,0,0],[1,0,0],[2,0,0]];
const opts={...clothDefaults,gravity:0,wind:0,pressureEnabled:true,pressureStrength:6,pressureProjection:0,damping:.05};
const solver=createClothSolver(top,[255,255,0],initial,opts);
for(let i=0;i<5;i++)solver.step(1/30,initial,[],i/30,null,[0,0,-1]);
assert.ok(solver.p[0][2]<0);near(solver.p[0][2],solver.p[1][2]);assert.deepEqual(solver.p[2],initial[2]);
const p=[0,0,.2];projectClothPressure(p,[0,0,0],.5,{pressureEnabled:true,pressureProjection:.2,pressureHold:1},[0,0,-1]);near(p[2],-.1);

const meshRoot=new T.Group(),geo=new T.PlaneGeometry(.6,1,39,39),mesh=new T.Mesh(geo,new T.MeshBasicMaterial());meshRoot.add(mesh);meshRoot.updateMatrixWorld(true);
const count=geo.attributes.position.count,mask=new Uint8Array(count).fill(255);mask.fill(0,0,40);
const cfg={...clothDefaults,...opts,gravity:1,particles:128,pressureStrength:8,pressureProjection:.12,pressureHold:.8,pressureSpace:'object',pressureVector:[0,0,-1],maxDistanceEnabled:true,maxDistance:.3,signature:clothSignature(mesh)};
writeClothWeights(cfg,mask);
const cloth=createClothInstance(T,meshRoot,mesh,cfg);assert.ok(cloth.active<=128&&cloth.sourceActive>1000);
for(let i=0;i<60;i++)cloth.update(1/30);
const source=geo.attributes.position,result=mesh.geometry.attributes.position;
let sum=0,moved=0;for(let i=0;i<count;i++){const dx=result.getX(i)-source.getX(i),dy=result.getY(i)-source.getY(i),dz=result.getZ(i)-source.getZ(i);assert.ok(Math.hypot(dx,dy,dz)<=.3+1e-5);if(mask[i]){assert.ok(dz<-.05);sum+=dz;moved++}else near(dz,0)}
assert.ok(sum/moved<-.10);cloth.dispose();assert.equal(mesh.geometry,geo);
console.log('Cloth pressure: homogeneous acceleration, pinned weights, bone/object/world orientation, sustained projection and dense reconstruction with max distance OK');
