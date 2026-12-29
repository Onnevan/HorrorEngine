import * as T from 'three';
import {texture,uv,vec2,vec3,vec4,float,normalMap} from 'three/tsl';
import {terrainSpec,acquireTerrainTexture,terrainMobile} from './terrain-materials.js?v=6555';
import {paintWeights,writeAlphas,mergeBounds,paintWet,dabBounds} from './terrain-mask.js?v=6555';

import {terrainSampler,terrainRotation} from './terrain-variation.js?v=6555';

import {paintPath,pathExtent,PATH_U_RANGE} from './terrain-path.js?v=6555';
import {compositeTerrain} from './terrain-preview.js?v=6555';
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
 const scale=Math.min(terrainMobile()?12:24,(terrainMobile()?768:1536)/Math.max(d.w,d.depth)),
  w=Math.max(1,Math.ceil(d.w*scale)),h=Math.max(1,Math.ceil(d.depth*scale));
 // DataTexture row zero is the first CPU row (negative terrain Z). The
 // geometry UV at negative Z is 1, so invert V explicitly on both backends.
 const wet=dataMap(w,h,2,'Terreno · humedad'),tile=uv().div(vec2(d.w,d.depth)),maskUV=vec2(tile.x,float(1).sub(tile.y));
 return {d,w,h,metersW:d.w,metersH:d.depth,wet,maskUV,wetNode:texture(wet.map,maskUV),layers:[],byKey:new Map(),count:0,roughCount:0,paintList:d.paintLayers,roughList:d.roughStrokes,tileList:d.terrainTiles,mobile:terrainMobile()};
}
function wetRoughness(state,rough){return rough.mul(float(1).sub(state.wetNode.g)).add(state.wetNode.r)}
function makeLayer(state,id,meters,rotation,directional){
 const spec=terrainSpec(id,state.d),mask=dataMap(state.w,state.h,directional?4:1,'Terreno · máscara '+id),direction=directional?dataMap(state.w,state.h,4,'Terreno · UV de trazo '+id):null;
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
 }else sample=terrainSampler(uv(),meters,spec.aspect||1,rotation);
 const albedo=get(spec.map,'map');mat.map=albedo;
 mat.colorNode=vec4(sample.sample(albedo).rgb,1);
 if(spec.normal){
  const normal=get(spec.normal,'normal'),strength=spec.normalStrength??.8;
  mat.normalNode=normalMap(sample.normal(normal,spec.normalDX),vec2(strength));
 }
 const roughMap=spec.roughnessMap?get(spec.roughnessMap,'roughness'):null,rough=roughMap?sample.sample(roughMap).g:float(spec.roughness??.9);
 mat.roughnessNode=wetRoughness(state,rough);
 if(spec.ao&&!state.mobile)mat.aoNode=sample.sample(get(spec.ao,'ao')).r;
 const alpha=maskNode.r;
 // Height only affects soft edges, never an entirely painted or erased pixel.
 if(spec.height&&!state.mobile){
  const height=sample.sample(get(spec.height,'height')).r;
  mat.opacityNode=alpha.add(height.sub(.5).mul(alpha).mul(float(1).sub(alpha)).mul(.85)).clamp(0,1);
 }else mat.opacityNode=alpha;
 const layer={id,meters,mat,mask,direction,stride:directional?4:1,albedo,roughMap,rotation,aspect:spec.aspect||1,color:spec.color,roughness:spec.roughness,pixels:mask.pixels,weights:new Float32Array(state.w*state.h),total:0,refs};
 state.layers.push(layer);return layer;
}
function releaseState(state){
 for(const l of state.layers){l.mat.dispose();l.mask.map.dispose();l.direction?.map.dispose();for(const ref of l.refs)ref.release()}
 state.wet.map.dispose();state.baseWet?.dispose();state.preview?.color.map.dispose();state.preview?.rough.map.dispose();state.preview?.flat.dispose();state.preview?.lit.dispose();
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
  mesh.visible=l.total>1e-6;mesh.castShadow=false;mesh.userData.originalShadow=false;
 }
}
function applyWet(state,base){
 const d=state.d,strokes=d.roughStrokes||[];let changed=false;
 while(state.roughCount<strokes.length){
  const dab=strokes[state.roughCount++];if(paintWet(state.wet.pixels,dab,state.w,state.h,d.w,d.depth,d.brushMasks)){changed=true;state.previewDirty=mergeBounds(state.previewDirty,dabBounds(dab,state.w,state.h,d.w,d.depth))}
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
   const meters=Math.max(.25,Math.min(40,Number(stroke.meters)||3)),directional=Array.isArray(stroke.path)&&stroke.path.length>=2,rotation=directional?0:terrainRotation(stroke.rotation),key=JSON.stringify([stroke.id,meters,rotation,directional]);
   layer=state.byKey.get(key);
   if(!layer){layer=makeLayer(state,stroke.id,meters,rotation,directional);state.byKey.set(key,layer)}
  }
  const b=layer?.direction?paintPath(state.layers,layer,stroke,state.w,state.h,d.w,d.depth):paintWeights(state.layers,layer,stroke,state.w,state.h,d.w,d.depth,d.brushMasks);
  if(b){dirty=mergeBounds(dirty,b);if(layer?.direction){layer.direction.map.needsUpdate=true;layer.mask.map.needsUpdate=true}}
 }
 if(dirty&&state.layers.length){
  // Full immutable-size buffers stay valid across a device reset. Only masks
  // whose quantized coverage actually changed need another GPU upload.
  for(const l of writeAlphas(state.layers,dirty,state.w))l.mask.map.needsUpdate=true;
  state.previewDirty=mergeBounds(state.previewDirty,dirty);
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
 for(const layer of state.layers){
  layer.mask.map.needsUpdate=true;if(layer.direction)layer.direction.map.needsUpdate=true;layer.mat.needsUpdate=true;
  for(const ref of layer.refs)ref.tex.needsUpdate=true;
 }
 if(state.baseWet)state.baseWet.needsUpdate=true;
 if(state.preview){state.preview.color.map.needsUpdate=true;state.preview.rough.map.needsUpdate=true}
}

// Paint in one opaque surface using a complete CPU-owned composite. Do not
// submit any of the coplanar transparent PBR meshes during the paint pass.
function compositeMap(state,name,srgb=false){
 const result=dataMap(state.w,state.h,4,name);
 result.map.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
 result.map.repeat.set(1/state.metersW,-1/state.metersH);result.map.offset.set(0,1);
 return result;
}
function ensureComposite(state,base){
 const full={left:0,top:0,right:state.w,bottom:state.h};
 if(!state.preview){
  const color=compositeMap(state,'Vista pintura · color',true),rough=compositeMap(state,'Vista pintura · rugosidad');
  const flat=new T.MeshBasicMaterial({map:color.map,fog:false,toneMapped:false,depthWrite:true});
  const lit=new T.MeshStandardMaterial({map:color.map,roughnessMap:rough.map,roughness:1,metalness:0,fog:false,depthWrite:true});
  state.preview={color,rough,flat,lit,versions:new Map(),base:null};state.previewDirty=full;
 }
 const p=state.preview,m=base.material;
 if(p.base!==m){p.base=m;state.previewDirty=full}
 for(const l of state.layers)for(const tex of [l.albedo,l.roughMap]){
  if(tex&&p.versions.get(tex)!==tex.version){p.versions.set(tex,tex.version);state.previewDirty=full}
 }
 if(!state.previewDirty)return p;
 const generated=!!m.vertexColors&&!state.d.material,baseColor=generated?0x596347:m.color?.getHex()??state.d.color??0x596347;
 const baseImage=m.map?.image?.data?m.map.image:null;
 const transform=baseImage?(u,v)=>{const matrix=m.map.matrix.elements;return [matrix[0]*u+matrix[3]*v+matrix[6],matrix[1]*u+matrix[4]*v+matrix[7]]}:null;
 m.map?.updateMatrix?.();
 compositeTerrain({w:state.w,h:state.h,mw:state.metersW,mh:state.metersH,layers:state.layers,wet:state.wet.pixels,baseColor,baseRoughness:m.roughness??1,baseImage,baseTransform:transform,generated},p.color.pixels,p.rough.pixels,state.previewDirty);
 p.color.map.needsUpdate=true;p.rough.map.needsUpdate=true;state.previewDirty=null;return p;
}
export function terrainPaintPreview(root,stack,hidden,lit=false){
 const state=states.get(root?.userData.terrainPaintData),base=root?.children.find(o=>o.userData.terrainBase);if(!state||!base)return;
 const p=ensureComposite(state,base);
 stack.push(base,base.material);base.material=lit?p.lit:p.flat;
 for(const mesh of root.children)if(mesh.userData.terrainPaint&&mesh.visible){hidden.push(mesh);mesh.visible=false}
}
export function refreshTerrainPaintMasks(root,all=false){
 const state=states.get(root?.userData.terrainPaintData);if(!state||!all&&!state.mobile)return;
 for(const l of state.layers){l.mask.map.needsUpdate=true;if(all&&l.direction)l.direction.map.needsUpdate=true}
}

// Small non-sensitive report for diagnosing a device-specific paint failure.
export function terrainPaintDiagnostics(root){
 const state=states.get(root?.userData.terrainPaintData);if(!state)return null;
 const p=state.preview,buf=p?.color.pixels;let hash=2166136261,black=0,opaque=0;
 if(buf)for(let k=0;k<buf.length;k+=4){hash=Math.imul(hash^(buf[k]|buf[k+1]<<8|buf[k+2]<<16|buf[k+3]<<24),16777619)>>>0;if(buf[k]+buf[k+1]+buf[k+2]===0)black++;if(buf[k+3]===255)opaque++}
 return {size:[state.w,state.h],mobile:state.mobile,dabs:state.count,wetDabs:state.roughCount,preview:p?{version:p.color.map.version,checksum:hash.toString(16),black,opaque,pixels:buf.length/4}:null,
 layers:state.layers.map(l=>({material:l.id,coverage:Math.round(l.total),directional:!!l.direction,albedoSize:[l.albedo.image.width,l.albedo.image.height],albedoVersion:l.albedo.version,maskVersion:l.mask.map.version}))};
}
