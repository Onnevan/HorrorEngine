import * as T from 'three';
import {texture,uv,vec2,vec4,float,mix,normalMap} from 'three/tsl';
import {terrainSpec,acquireTerrainTexture,terrainMobile} from './terrain-materials.js?v=6551';
import {paintWeights,writeAlphas,mergeBounds} from './terrain-mask.js?v=6551';

const states=new WeakMap();
function canvasMap(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.colorSpace=T.NoColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;
 return {ctx,map};
}
function newState(d){
 const scale=Math.min(terrainMobile()?12:24,(terrainMobile()?768:1536)/Math.max(d.w,d.depth)),
  w=Math.max(1,Math.ceil(d.w*scale)),h=Math.max(1,Math.ceil(d.depth*scale));
 const wet=canvasMap(w,h),maskUV=uv().div(vec2(d.w,d.depth));
 return {d,w,h,metersW:d.w,metersH:d.depth,wet,maskUV,wetNode:texture(wet.map,maskUV),layers:[],byKey:new Map(),count:0,roughCount:0,paintList:d.paintLayers,roughList:d.roughStrokes,tileList:d.terrainTiles,mobile:terrainMobile()};
}
function wetRoughness(state,rough){return mix(rough,state.wetNode.r,state.wetNode.a)}
function makeLayer(state,id,meters){
 const spec=terrainSpec(id,state.d),mask=canvasMap(state.w,state.h),image=mask.ctx.createImageData(state.w,state.h);
 const refs=[],get=(src,kind)=>{const a=acquireTerrainTexture(src,kind,id,spec);refs.push(a);return a.tex};
 const mat=new T.MeshStandardNodeMaterial({transparent:true,depthWrite:false,alphaTest:.003,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,roughness:1,metalness:0});
 mat.name='Terreno · '+id;
 const tileUV=uv().mul(vec2(1/meters,(spec.aspect||1)/meters));
 const albedo=get(spec.map,'map');mat.map=albedo;
 mat.colorNode=vec4(texture(albedo,tileUV).rgb,1);
 if(spec.normal){
  const normal=get(spec.normal,'normal'),strength=spec.normalStrength??.8;
  mat.normalNode=normalMap(texture(normal,tileUV).rgb,vec2(strength,spec.normalDX?-strength:strength));
 }
 const rough=spec.roughnessMap?texture(get(spec.roughnessMap,'roughness'),tileUV).g:float(spec.roughness??.9);
 mat.roughnessNode=wetRoughness(state,rough);
 if(spec.ao&&!state.mobile)mat.aoNode=texture(get(spec.ao,'ao'),tileUV).r;
 const alpha=texture(mask.map,state.maskUV).g;
 // Height only affects soft edges, never an entirely painted or erased pixel.
 if(spec.height&&!state.mobile){
  const height=texture(get(spec.height,'height'),tileUV).r;
  mat.opacityNode=alpha.add(height.sub(.5).mul(alpha).mul(float(1).sub(alpha)).mul(.85)).clamp(0,1);
 }else mat.opacityNode=alpha;
 const layer={id,meters,mat,mask,image,pixels:image.data,weights:new Float32Array(state.w*state.h),total:0,refs};
 state.layers.push(layer);return layer;
}
function releaseState(state){
 for(const l of state.layers){l.mat.dispose();l.mask.map.dispose();for(const ref of l.refs)ref.release()}
 state.wet.map.dispose();state.baseWet?.dispose();
}
export function releaseTerrainPaint(root){
 const d=root.userData.terrainPaintData,state=states.get(d);
 if(state){releaseState(state);states.delete(d)}
}
function attach(state,root,base){
 root.userData.terrainPaintData=state.d;
 for(const [i,l] of state.layers.entries()){
  let mesh=root.children.find(o=>o.userData.terrainLayer===i);
  if(!mesh){
   mesh=new T.Mesh(base.geometry,l.mat);mesh.userData.terrainPaint=true;mesh.userData.sharedGeometry=true;mesh.userData.terrainLayer=i;
   mesh.receiveShadow=true;mesh.castShadow=false;mesh.raycast=()=>{};mesh.renderOrder=-1000+i;root.add(mesh);
  }
  mesh.visible=l.total>1e-6;
 }
}
function applyWet(state,base){
 const d=state.d,strokes=d.roughStrokes||[],{ctx,map}=state.wet;
 if(state.roughCount<strokes.length){
  ctx.save();ctx.setTransform(state.w/d.w,0,0,state.h/d.depth,state.w/2,state.h/2);
  while(state.roughCount<strokes.length){
   const {x,z,r,hard,alpha,value}=strokes[state.roughCount++];if(!(r>0))continue;
   const c=Math.round(Math.max(0,Math.min(1,value))*255),rgb=c+','+c+','+c;
   const grad=ctx.createRadialGradient(x,z,0,x,z,r);
   grad.addColorStop(0,'rgb('+rgb+')');grad.addColorStop(Math.max(0,Math.min(.95,.95*hard)),'rgb('+rgb+')');grad.addColorStop(1,'rgba('+rgb+',0)');
   ctx.globalAlpha=Math.max(0,Math.min(1,alpha));ctx.fillStyle=grad;ctx.fillRect(x-r,z-r,r*2,r*2);
  }
  ctx.restore();map.needsUpdate=true;
 }
 if(!strokes.length)return;
 if(base.material!==state.baseWet){
  const src=base.material;
  state.baseWet?.dispose();
  const mat=new T.MeshStandardNodeMaterial({
   color:src.color,vertexColors:src.vertexColors,map:src.map,normalMap:src.normalMap,normalScale:src.normalScale,
   aoMap:src.aoMap,aoMapIntensity:src.aoMapIntensity,bumpMap:src.bumpMap,bumpScale:src.bumpScale,
   metalness:src.metalness,metalnessMap:src.metalnessMap,roughness:src.roughness
  });
  const rough=src.roughnessMap?texture(src.roughnessMap).g.mul(src.roughness):float(src.roughness);
  mat.roughnessNode=wetRoughness(state,rough);state.baseWet=mat;base.material=mat;
 }
}
export function updateTerrainPaint(d,root,base){
 let state=states.get(d);
 if(state&&(state.metersW!==d.w||state.metersH!==d.depth||state.mobile!==terrainMobile()||
  state.paintList!==d.paintLayers||state.roughList!==d.roughStrokes||state.tileList!==d.terrainTiles||
  state.count>(d.paintLayers?.length||0)||state.roughCount>(d.roughStrokes?.length||0))){
  // A first stroke creates the array lazily; retain previous masks in that case.
  const onlyNewLists=state.tileList===d.terrainTiles&&state.count<=(d.paintLayers?.length||0)&&state.roughCount<=(d.roughStrokes?.length||0)&&state.metersW===d.w&&state.metersH===d.depth&&state.mobile===terrainMobile()&&
   (state.paintList===d.paintLayers||!state.paintList&&state.count===0)&&
   (state.roughList===d.roughStrokes||!state.roughList&&state.roughCount===0);
  if(!onlyNewLists){
   for(const child of [...root.children])if(child.userData.terrainPaint)root.remove(child);
   if(base.material===state.baseWet)base.material=state.baseOriginal;
   releaseState(state);states.delete(d);state=null;
  }
 }
 if(!state){state=newState(d);states.set(d,state)}
 state.paintList=d.paintLayers;state.roughList=d.roughStrokes;state.tileList=d.terrainTiles;
 const strokes=d.paintLayers||[];let dirty=null;
 while(state.count<strokes.length){
  const stroke=strokes[state.count++];let layer=null;
  if(stroke.id!==':clear'){
   const meters=Math.max(.25,Math.min(40,Number(stroke.meters)||3)),key=JSON.stringify([stroke.id,meters]);
   layer=state.byKey.get(key);
   if(!layer){layer=makeLayer(state,stroke.id,meters);state.byKey.set(key,layer)}
  }
  const b=paintWeights(state.layers,layer,stroke,state.w,state.h,d.w,d.depth);if(b)dirty=mergeBounds(dirty,b);
 }
 if(dirty&&state.layers.length){
  writeAlphas(state.layers,dirty,state.w);
  for(const l of state.layers){
   l.mask.ctx.putImageData(l.image,0,0,dirty.left,dirty.top,dirty.right-dirty.left,dirty.bottom-dirty.top);
   l.mask.map.needsUpdate=true;
  }
 }
 attach(state,root,base);
 if(base.material!==state.baseWet)state.baseOriginal=base.material;
 applyWet(state,base);
}
