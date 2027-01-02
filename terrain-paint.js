import * as T from 'three';
import {texture,uv,vec2,vec3,vec4,float,normalMap} from 'three/tsl';
import {terrainSpec,acquireTerrainTexture,terrainMobile} from './terrain-materials.js?v=6636';
import {paintWeights,writeAlphas,mergeBounds,paintWet} from './terrain-mask.js?v=6557';

import {terrainSampler,terrainRotation} from './terrain-variation.js?v=6557';

import {paintPath,pathExtent,PATH_U_RANGE} from './terrain-path.js?v=6557';
import {alignedMaskSize,copyMaskChannel} from './terrain-mask-bank.js?v=6557';
const states=new WeakMap();
// Keep coverage in CPU-owned bytes. Safari may discard a Canvas2D backing
// store after GPU pressure; a dirty rect would then restore only the last dab.
function dataMap(w,h,channels,name){
 const pixels=new Uint8Array(w*h*channels),map=new T.DataTexture(pixels,w,h,channels===1?T.RedFormat:channels===2?T.RGFormat:T.RGBAFormat,T.UnsignedByteType);
 map.name=name;map.colorSpace=T.NoColorSpace;map.generateMipmaps=false;map.flipY=false;map.unpackAlignment=1;
 map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
 return {pixels,map};
}
function newState(d){
 const {w,h}=alignedMaskSize(d.w,d.depth,terrainMobile());
 // DataTexture row zero is the first CPU row (negative terrain Z). The
 // geometry UV at negative Z is 1, so invert V explicitly on both backends.
 const wet=dataMap(w,h,2,'Terreno · humedad'),tile=uv().div(vec2(d.w,d.depth)),maskUV=vec2(tile.x,float(1).sub(tile.y));
 return {d,w,h,metersW:d.w,metersH:d.depth,wet,maskUV,wetNode:texture(wet.map,maskUV),layers:[],banks:[],uploaded:new WeakMap(),byKey:new Map(),count:0,roughCount:0,paintList:d.paintLayers,roughList:d.roughStrokes,tileList:d.terrainTiles,mobile:terrainMobile()};
}
function wetRoughness(state,rough){return rough.mul(float(1).sub(state.wetNode.g)).add(state.wetNode.r)}
function makeLayer(state,id,meters,rotation,directional,synced){
 const spec=terrainSpec(id,state.d);
 let bank=null,channel=0,mask;
 if(directional)mask=dataMap(state.w,state.h,4,'Terreno · máscara direccional '+id);
 else{
  bank=state.banks.find(b=>b.used<4);
  if(!bank){bank={...dataMap(state.w,state.h,4,'Terreno · máscaras RGBA '+state.banks.length),used:0};state.banks.push(bank)}
  channel=bank.used++;mask=bank;
 }
 const direction=directional?dataMap(state.w,state.h,4,'Terreno · UV de trazo '+id):null;
 const refs=[],get=(src,kind)=>{const a=acquireTerrainTexture(src,kind,id,spec);refs.push(a);return a.tex};
 const mat=new T.MeshStandardNodeMaterial({transparent:true,depthWrite:false,alphaTest:.003,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,roughness:1,metalness:0});
 mat.name='Terreno · '+id;
 const maskNode=texture(mask.map,state.maskUV);
 let sample;
 if(direction){
  const packed=texture(direction.map,state.maskUV),decode=(a,b)=>a.mul(65280).add(b.mul(255)).div(65535);
  const coord=vec2(decode(packed.r,packed.g).mul(2*PATH_U_RANGE).sub(PATH_U_RANGE).div(meters),decode(packed.b,packed.a).mul(pathExtent(state.metersW,state.metersH)*(spec.aspect||1)/meters));
  const axis=maskNode.gb.mul(2).sub(1),unit=axis.div(axis.length().max(.0001));
  sample={sample:tex=>texture(tex,coord),normal:(tex,dx)=>{
   const n=texture(tex,coord).rgb,x=n.x.mul(2).sub(1),y=n.y.mul(2).sub(1).mul(dx?-1:1);
   return vec3(x.mul(unit.x).sub(y.mul(unit.y)),x.mul(unit.y).add(y.mul(unit.x)),n.z.mul(2).sub(1)).mul(.5).add(.5);
  }};
 }else sample=terrainSampler(uv(),meters,spec.aspect||1,rotation,synced);
 const albedo=get(spec.map,'map');mat.map=albedo;
 mat.colorNode=vec4(sample.sample(albedo).rgb,1);
 if(spec.normal){
  const normal=get(spec.normal,'normal'),strength=spec.normalStrength??.8;
  mat.normalNode=normalMap(sample.normal(normal,spec.normalDX),vec2(strength));
 }
 const roughMap=spec.roughnessMap?get(spec.roughnessMap,'roughness'):null,rough=roughMap?sample.sample(roughMap).g:float(spec.roughness??.9);
 mat.roughnessNode=wetRoughness(state,rough);
 if(spec.ao&&!state.mobile)mat.aoNode=sample.sample(get(spec.ao,'ao')).r;
 const alpha=directional?maskNode.r:maskNode[['r','g','b','a'][channel]];
 // Height only affects soft edges, never an entirely painted or erased pixel.
 if(spec.height&&!state.mobile){
  const height=sample.sample(get(spec.height,'height')).r;
  mat.opacityNode=alpha.add(height.sub(.5).mul(alpha).mul(float(1).sub(alpha)).mul(.85)).clamp(0,1);
 }else mat.opacityNode=alpha;
 const layer={id,meters,mat,mask,bank,channel,direction,stride:directional?4:1,albedo,roughMap,rotation,aspect:spec.aspect||1,color:spec.color,roughness:spec.roughness,pixels:directional?mask.pixels:new Uint8Array(state.w*state.h),weights:new Float32Array(state.w*state.h),total:0,refs};
 state.layers.push(layer);return layer;
}
function releaseState(state){
 for(const l of state.layers){l.mat.dispose();if(!l.bank)l.mask.map.dispose();l.direction?.map.dispose();for(const ref of l.refs)ref.release()}
 for(const b of state.banks)b.map.dispose();state.wet.map.dispose();state.baseWet?.dispose();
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
   mesh.receiveShadow=true;mesh.castShadow=false;mesh.raycast=()=>{};mesh.renderOrder=-1000+i;mesh.position.y=.003+i*.0005;root.add(mesh);
  }
  mesh.visible=l.total>1e-6;mesh.castShadow=false;mesh.userData.originalShadow=false;
 }
}
function applyWet(state,base){
 const d=state.d,strokes=d.roughStrokes||[];let changed=false;
 while(state.roughCount<strokes.length){
  const dab=strokes[state.roughCount++];if(paintWet(state.wet.pixels,dab,state.w,state.h,d.w,d.depth,d.brushMasks))changed=true;
 }
 if(changed)state.wet.map.needsUpdate=true;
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
   const meters=Math.max(.25,Math.min(40,Number(stroke.meters)||3)),directional=Array.isArray(stroke.path)&&stroke.path.length>=2,rotation=directional?0:terrainRotation(stroke.rotation),synced=!!stroke.rotationSync&&rotation!==0,key=JSON.stringify([stroke.id,meters,rotation,directional,synced]);
   layer=state.byKey.get(key);
   if(!layer){layer=makeLayer(state,stroke.id,meters,rotation,directional,synced);state.byKey.set(key,layer)}
  }
  const b=layer?.direction?paintPath(state.layers,layer,stroke,state.w,state.h,d.w,d.depth):paintWeights(state.layers,layer,stroke,state.w,state.h,d.w,d.depth,d.brushMasks);
  if(b){dirty=mergeBounds(dirty,b);if(layer?.direction){layer.direction.map.needsUpdate=true;layer.mask.map.needsUpdate=true}}
 }
 if(dirty&&state.layers.length){
  // Full immutable-size buffers stay valid across a device reset. Only masks
  // whose quantized coverage actually changed need another GPU upload.
  const uploads=new Set();
  for(const l of writeAlphas(state.layers,dirty,state.w)){copyMaskChannel(l,dirty,state.w);uploads.add(l.mask.map)}
  for(const map of uploads)map.needsUpdate=true;
 }
 attach(state,root,base);
 if(base.material!==state.baseWet)state.baseOriginal=base.material;
 applyWet(state,base);
}

// The next renderer must upload complete masks, even for untouched materials.
export function refreshTerrainPaint(root){
 const d=root?.userData.terrainPaintData,state=states.get(d);
 if(!state)return;
 state.wet.map.needsUpdate=true;
 for(const map of new Set(state.layers.map(l=>l.mask.map)))map.needsUpdate=true;
 for(const layer of state.layers){
  if(layer.direction)layer.direction.map.needsUpdate=true;layer.mat.needsUpdate=true;
  for(const ref of layer.refs)ref.tex.needsUpdate=true;
 }
 if(state.baseWet)state.baseWet.needsUpdate=true;
 state.uploaded=new WeakMap();
}

// Upload full, fixed-size mask banks before drawing. Never swap a terrain
// material for a temporary white/basic material in the painting viewport.
export function prepareTerrainPaint(root,renderer){
 const state=states.get(root?.userData.terrainPaintData);if(!state||!renderer?.initTexture)return;
 const upload=tex=>{if(state.uploaded.get(tex)===tex.version)return;renderer.initTexture(tex);state.uploaded.set(tex,tex.version)};
 for(const bank of state.banks)upload(bank.map);
 upload(state.wet.map);
 for(const l of state.layers){if(l.direction){upload(l.mask.map);upload(l.direction.map)}for(const ref of l.refs)upload(ref.tex)}
}
export function refreshTerrainPaintMasks(root,all=false){
 const state=states.get(root?.userData.terrainPaintData);if(!state||!all&&!state.mobile)return;
 const maps=new Set(state.layers.map(l=>l.mask.map));
 for(const map of maps)map.needsUpdate=true;
 if(all)for(const l of state.layers)if(l.direction)l.direction.map.needsUpdate=true
}

// Technical report: coverage stays in the CPU, and we can see whether each
// fixed-size GPU bank has actually been submitted to the active renderer.
export function terrainPaintDiagnostics(root){
 const state=states.get(root?.userData.terrainPaintData);if(!state)return null;
 return {size:[state.w,state.h],mobile:state.mobile,dabs:state.count,wetDabs:state.roughCount,
 banks:state.banks.map(b=>({channels:b.used,requested:b.map.version,uploaded:state.uploaded.get(b.map)??null})),
 layers:state.layers.map(l=>({material:l.id,coverage:Math.round(l.total),directional:!!l.direction,albedoSize:[l.albedo.image.width,l.albedo.image.height],albedoVersion:l.albedo.version,maskVersion:l.mask.map.version,uploaded:state.uploaded.get(l.mask.map)??null}))};
}
