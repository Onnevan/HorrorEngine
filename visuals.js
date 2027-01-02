import {textureURL,isTextureRef} from './model-storage.js?v=6636';
import {stochasticAtlas} from './stochastic-texture.js?v=1';
import {configureShadow,spotAngle} from './shadow-quality.js?v=1';
import * as T from 'three';
import {procedural,woodProfiles,finishes} from './pbr.js?v=6635';
export const catalog=await fetch('./assets/catalog.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Catálogo no disponible');return r.json()});
try{const r=await fetch('./assets/texture-pack-v2.json',{cache:'no-cache'});if(r.ok){const pack=await r.json();for(const [id,m] of Object.entries(pack.materials||{}))catalog.materials[id]={...catalog.materials[id],...m}}}catch(e){console.warn('Texture pack unavailable',e)}
for(const name of Object.keys(woodProfiles))for(const finish of ['madera','listones']){
 catalog.materials[finish+'_'+name]={procedural:true,normalStrength:.65,meters:1.6,metalness:0};
}
for(const [id,p] of Object.entries(finishes)){
 catalog.materials[id]={procedural:true,meters:p[4],normalStrength:.65,metalness:0};
}
catalog.materials.sanatorium={procedural:true,roughness:.82,normalStrength:.65,metalness:0};
for(const [id,asset,meters] of [['suelo_bosque','forest_floor',2.1],['hierba_natural','leafy_grass',2],['tierra_vegetacion','sparse_grass',2]]){const url=kind=>'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+asset+'/'+asset+'_'+kind+'_1k.jpg';catalog.materials[id]={map:url('diff'),normal:url('nor_gl'),roughnessMap:url('rough'),meters,normalStrength:.65,metalness:0,roughness:1,source:'https://polyhaven.com/a/'+asset,license:'CC0'}}
// Apply after legacy packs so saved material IDs also use the photographic set.
const photoFallbacks=new Map();
const photoSize=globalThis.matchMedia?.('(pointer: coarse)').matches?'1k':'2k';
for(const [id,asset,meters,normalStrength] of [
 ['wood','worn_planks',1.4,.75],
 ['concrete','concrete_wall_001',1.5,.85],
 ['parquet','herringbone_parquet',3.4,.55],
 ['carpet','dirty_carpet',.6,.7]
]){
 const url=(kind,slot,size=photoSize)=>{
  const path='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/'+size+'/'+asset+'/'+asset+'_'+kind+'_'+size+'.jpg';
  photoFallbacks.set(path,()=>procedural(id)[slot]?.image);
  return path;
 };
 catalog.materials[id]={map:url('diff','map'),normal:url('nor_gl','normalMap'),
  roughnessMap:url('rough','roughnessMap','1k'),meters,normalStrength,metalness:0,
  roughness:1,source:'https://polyhaven.com/a/'+asset,license:'CC0'};
}
const loader=new T.TextureLoader(),cache=new Map();
// Resolve the albedo UV transform once, before asynchronous image decoding.
function applyUV(t,uv){
 t.wrapS=uv.wrapS;t.wrapT=uv.wrapT;
 t.repeat.set(uv.u,uv.v);t.offset.set(uv.x,uv.y);
 t.center.set(uv.cx,uv.cy);t.rotation=uv.rotation;t.channel=uv.channel;
 t.updateMatrix();return t
}
const atlasCache=new WeakMap();
function proceduralCopy(t,uv,normal){
 if(!uv.stochastic)return applyUV(t.clone(),uv);
 let atlas=atlasCache.get(t);
 if(!atlas){
  atlas=new T.CanvasTexture(stochasticAtlas(t.image,normal));
  atlas.colorSpace=t.colorSpace;atlas.anisotropy=t.anisotropy;atlasCache.set(t,atlas)
 }
 return applyUV(atlas.clone(),uv)
}
function tex(path,color,uv,normal=false){if(!path)return null;const {stochastic}=uv;const k=JSON.stringify([path,color,normal,uv]);if(!cache.has(k)){const ready=loaded=>{if(stochastic){try{loaded.image=stochasticAtlas(loaded.image,normal);loaded.needsUpdate=true}catch(e){console.warn('Atlas estocástico',e)}}};const failed=e=>{
 console.warn('Textura no disponible',path,e);
 let image=photoFallbacks.get(path)?.();
 if(!image&&isTextureRef(path)){
  image=document.createElement('canvas');image.width=image.height=1;
  const ctx=image.getContext('2d');ctx.fillStyle=normal?'#8080ff':'#ffffff';ctx.fillRect(0,0,1,1);
  window.dispatchEvent(new CustomEvent('he-map-error',{detail:path}))
 }
 if(image){t.image=image;ready(t);t.needsUpdate=true}
};
 let t;
 if(isTextureRef(path)){
  // Match TextureLoader: upload only after decoding at the final dimensions.
  t=new T.Texture();
  textureURL(path).then(url=>new T.ImageLoader().load(url,image=>{
   t.image=image;ready(t);t.needsUpdate=true
  },undefined,failed)).catch(failed)
 }else t=loader.load(path,ready,undefined,failed);
 applyUV(t,uv);t.anisotropy=4;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;cache.set(k,t)}return cache.get(k)}
export function materialId(d){if(d.type==='Pared'&&d.material==='sanatorium')return 'paint';if(d.type==='Puerta'&&(!d.material||['wallpaper','paint','plaster','wood'].includes(d.material)))return d.building==='Hospital'?'door_hospital':'door_wood';return d.material??({Pared:'plaster',Suelo:'tiles',Techo:'ceiling',Silla:'madera_haya',Armario:'madera_roble',Cama:'madera_pino',Mesa:'wood',Caja:'wood',Puerta:'wood',Escalera:'concrete',Rampa:'concrete'}[d.type]||'')}
const sharedMaterials=new Map();
export const mapKeys=['textureNormal','textureRoughness','textureAlpha','textureNormalDX','textureAlphaCutoff'];
export const materialKeys=[...mapKeys,'materialTint','boardStagger','textureMeters','textureTileU','textureTileV','textureOffsetX','textureOffsetY','materialRoughness','materialNormal','materialMetalness','textureStochastic'];
export function materialName(d){return d.materialName||materialId(d)}
export function surfaceSpec(d){
 const id=materialId(d);
 if(id?.startsWith('custom_')&&typeof d.textureImage==='string'&&(isTextureRef(d.textureImage)||/^(data:image\/(png|jpeg|webp);base64,|https:\/\/)/i.test(d.textureImage)))
  return {map:d.textureImage,roughness:.72,meters:1};
 return catalog.materials[id]
}
export function material(d){const id=materialId(d),m=surfaceSpec(d),source=m?.procedural?procedural(id,d.boardStagger):{};const meters=Math.max(.1,d.textureMeters??m?.meters??1);const base=source.map;const stochastic=d.textureStochastic===true&&(!base||(base.wrapS===T.RepeatWrapping&&base.wrapT===T.RepeatWrapping));const key=JSON.stringify([materialName(d),id,d.type==='Ventana',m?null:d.color,...materialKeys.map(k=>d[k]??null)]);if(sharedMaterials.has(key))return sharedMaterials.get(key);const factor=x=>Number.isFinite(x)?Math.max(.05,Math.min(16,x)):1;
 const u=factor(d.textureTileU),v=factor(d.textureTileV);
 const span=meters*(stochastic?4:1);
 const uv={u:(base?.repeat.x??1)*u/span,v:(base?.repeat.y??1)*v/span,
  wrapS:base?.wrapS??T.RepeatWrapping,wrapT:base?.wrapT??T.RepeatWrapping,
  x:(base?.offset.x??0)+(Number(d.textureOffsetX)||0),y:(base?.offset.y??0)+(Number(d.textureOffsetY)||0),cx:base?.center.x??0,cy:base?.center.y??0,
  rotation:base?.rotation??0,channel:base?.channel??0,stochastic};
 const photo=(path,color=false,normal=false)=>tex(path,color,uv,normal);
 const p={},copies=new Map();
 for(const [slot,t] of Object.entries(source)){
  if(slot==='bumpMap'&&source.normalMap)continue;
  if((slot==='normalMap'&&d.textureNormal)||(slot==='roughnessMap'&&d.textureRoughness))continue;
  // A second clone would allocate another shader binding even with identical pixels.
  if(!copies.has(t))copies.set(t,proceduralCopy(t,uv,slot==='normalMap'));
  p[slot]=copies.get(t)
 }
 const normal=photo(d.textureNormal||m?.normal,false,true)||p.normalMap;
 const strength=d.materialNormal??(d.textureNormal?1:m?.normalStrength??.65);
 const alphaMap=photo(d.textureAlpha),cutoff=alphaMap?Math.max(0,Math.min(1,d.textureAlphaCutoff??.5)):0;
 const blend=!!alphaMap&&cutoff===0;
 const result=new T.MeshStandardMaterial({color:id==='sanatorium'?0xffffff:(d.materialTint??(m?0xffffff:d.color)),roughness:d.materialRoughness??(d.textureRoughness||m?.roughnessMap||p.roughnessMap?1:m?.roughness??.85),map:photo(m?.map,true)||p.map,normalMap:normal||null,normalScale:new T.Vector2(strength,d.textureNormal&&d.textureNormalDX?-strength:strength),roughnessMap:photo(d.textureRoughness||m?.roughnessMap,false)||p.roughnessMap||null,bumpMap:normal?null:photo(m?.height,false)||p.bumpMap||null,bumpScale:m?.bumpScale??.025,aoMap:photo(m?.ao,false)||p.aoMap||null,aoMapIntensity:.65,metalness:d.materialMetalness??m?.metalness??0,metalnessMap:photo(m?.metalnessMap,false),alphaMap,alphaTest:cutoff,transparent:blend,opacity:1,depthWrite:!blend});result.name=materialName(d);sharedMaterials.set(key,result);return result}
export function box(w,h,d){const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv;for(let i=0;i<24;i++){const f=Math.floor(i/4),a=f<2?d:w,b=f<2?h:f<4?d:h;uv.setXY(i,uv.getX(i)*a,uv.getY(i)*b)}return g}
export function wallBox(d,p){
 const g=box(p.w,p.h,d.depth),pos=g.attributes.position,norm=g.attributes.normal,uv=g.attributes.uv;
 // UVs in wall-local metric space, not fragment-local space. Every block
 // around a door/window therefore samples the same continuous wall texture.
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)+p.x+d.w/2;
  const y=pos.getY(i)+p.y+d.h/2;
  const z=pos.getZ(i)+d.depth/2;
  const nx=Math.abs(norm.getX(i)),ny=Math.abs(norm.getY(i)),nz=Math.abs(norm.getZ(i));
  if(nz>=nx&&nz>=ny)uv.setXY(i,x,y);       // front/back: wall width × height
  else if(nx>=ny)uv.setXY(i,z,y);          // jambs and end faces: depth × height
  else uv.setXY(i,x,z);                    // lintels/sills: width × depth
 }
 uv.needsUpdate=true;
 return g
}
export function shadows(root){root.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}})}
export function setupRenderer(r){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1}
export function light(d,root){const l=d.lightType==='sun'?new T.DirectionalLight(d.color,d.intensity??1):d.lightType==='spot'?new T.SpotLight(d.color,d.intensity??35,d.range??8,spotAngle(d.angle),.5,2):new T.PointLight(d.color,d.intensity??35,d.range??8,2);l.castShadow=d.shadows!==false;if(!l.isDirectionalLight)configureShadow(l,d.range);else{l.shadow.bias=-.0002;l.shadow.normalBias=.025;const size=Math.max(5,d.sunExtent??40);Object.assign(l.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:.1,far:Math.max(100,size*4)});l.shadow.camera.updateProjectionMatrix();l.shadow.mapSize.set(1024,1024)}root.add(l);if(l.isSpotLight||l.isDirectionalLight){l.target.position.set(0,-Math.cos((d.tilt??0)*Math.PI/180),-Math.sin((d.tilt??0)*Math.PI/180));root.add(l.target)}return l}
