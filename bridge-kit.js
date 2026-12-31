// Geometry-only exchange. World placement, gameplay and collision stay in HorrorEngine.
import * as T from 'three';
import {fixture,furniture} from './fixtures.js?v=6581';
import {wallParts,floorParts,addConnection} from './architecture.js?v=5';
import {blockGeometry} from './blockout.js?v=1';
import {box,wallBox,materialId} from './visuals.js?v=6580';

export function reference(d,objects){
 const root=new T.Group();
 root.name=d.name||d.type;
 root.userData={heId:String(d.id),heType:d.type,heMaterial:materialId(d)||'',heUnits:'metres'};
 const mat=new T.MeshStandardMaterial({color:0xbcb8b2,roughness:.7});
 mat.name=materialId(d)||d.type;
 function part(g,x=0,y=0,z=0){
  const m=new T.Mesh(g,mat);m.position.set(x,y,z);root.add(m)
 }
 if(d.type==='Escalera'||furniture(d))part(fixture(T,d));
 else if(d.type==='Rampa')addConnection(T,root,d,mat);
 else if(d.type==='Pared'){
  for(const p of wallParts(d,objects))part(wallBox(d,p),p.x,p.y,0)
 }else if(d.type==='Suelo'||d.type==='Techo'){
  for(const p of floorParts(d,objects))part(box(p.w,d.h,p.depth),p.x,0,p.z)
 }else part(d.blockShape?blockGeometry(T,d):box(d.w,d.h,d.depth));
 root.children.forEach((m,i)=>m.name=root.name+'_'+(i+1));
 return root
}
export async function exportReference(d,objects){
 const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
 const root=reference(d,objects);
 try{
  if(!root.children.length)throw Error('La pieza no tiene superficie visible');
  const bytes=await new GLTFExporter().parseAsync(root,{binary:true,trs:true});
  return new Blob([bytes],{type:'model/gltf-binary'})
 }finally{
  for(const m of root.children)m.geometry.dispose();
  root.children[0]?.material.dispose()
 }
}
