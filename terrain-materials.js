import * as T from 'three';
import {textureURL} from './model-storage.js?v=6551';
import {automaticProfile} from './graphics-profiles.js?v=6534';
import {catalog} from './visuals.js?v=437';

// Existing paint IDs remain unchanged. Poly Haven assets are CC0; use the
// OpenGL (+Y) normal maps. No full-size textures are loaded for unused layers.
const builtins={
 ':road':['stony_dirt_path',0x896c4e,.9], ':bog':['muddy_tracks',0x3b3d28,.65],
 ':grass':['leafy_grass',0x536837,.94], ':gravel':['gravel',0x7a7870,.9],
 ':asphalt':['asphalt_01',0x45484c,.88], ':pavers':['cobblestone_pavement',0x8d877c,.83],
 ':rock':['rocks_ground_05',0x716a62,.91], ':sand':['sand_03',0xceB180,.92],
 ':mud':['red_dirt_mud_01',0x553c2b,.75]
};
let quality=automaticProfile();
export function setTerrainQuality(profile){quality=profile==='mobile'?'mobile':profile==='high'||profile==='standard'?'standard':automaticProfile()}
export function terrainMobile(){return quality==='mobile'}
function url(asset,map,res){return 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/'+res+'/'+asset+'/'+asset+'_'+map+'_'+res+'.jpg'}
export function terrainSpec(id,d,res=terrainMobile()?'1k':'2k'){
 const built=builtins[id];
 if(built){
  const [asset,color,roughness]=built;
  return {map:url(asset,'diff',res),normal:url(asset,'nor_gl',res),roughnessMap:url(asset,'rough',res),
   ao:url(asset,'ao',res),height:url(asset,'disp',res),color,roughness,normalStrength:.8,source:'https://polyhaven.com/a/'+asset};
 }
 return d?.terrainTiles?.find(q=>q.id===id)||catalog.materials[id]||{color:0x70624e,roughness:.9};
}
function canvas(w,h,fill){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');if(fill){ctx.fillStyle=fill;ctx.fillRect(0,0,w,h)}return c;
}
function fallback(id,spec,size=128){
 const c=canvas(size,size),ctx=c.getContext('2d'),image=ctx.createImageData(size,size),v=spec.color??0x70624e;
 let seed=3187;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=(y*size+x)*4,n=(rand()-.5)*35+9*Math.sin(x*6*Math.PI/size)*Math.cos(y*4*Math.PI/size);
  image.data[k]=(v>>16&255)+n;image.data[k+1]=(v>>8&255)+n;image.data[k+2]=(v&255)+n;image.data[k+3]=255;
 }
 ctx.putImageData(image,0,0);return c;
}
async function loadImage(src){
 const im=new Image();im.crossOrigin='anonymous';im.src=await textureURL(src);
 await im.decode();return im;
}
const previews=new Map();
export function terrainTile(id,refresh=()=>{},d){
 const spec=terrainSpec(id,d,'1k'),key=spec.map||id;
 if(previews.has(key)){const p=previews.get(key);if(p.pending)p.wait.add(refresh);return p.canvas}
 const c=fallback(id,spec),item={canvas:c,pending:!!spec.map,wait:new Set([refresh])};previews.set(key,item);
 if(spec.map)loadImage(spec.map).then(im=>{c.getContext('2d').drawImage(im,0,0,c.width,c.height);}).catch(e=>console.warn('Vista previa de terreno',id,e)).finally(()=>{
  item.pending=false;for(const f of item.wait)f();item.wait.clear();
 });
 return c;
}
const textures=new Map();
export function acquireTerrainTexture(src,kind,id,spec){
 const key=JSON.stringify([src||id,kind,terrainMobile()]);
 let entry=textures.get(key);
 if(!entry){
  const isColor=kind==='map',grey=Math.round(255*(spec.roughness??.9));
  const placeholder=isColor?fallback(id,spec):canvas(1,1,kind==='normal'?'#8080ff':kind==='ao'?'#fff':kind==='height'?'#808080':'rgb('+grey+','+grey+','+grey+')');
  const tex=new T.CanvasTexture(placeholder);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.colorSpace=isColor?T.SRGBColorSpace:T.NoColorSpace;tex.anisotropy=terrainMobile()?2:4;
  entry={tex,refs:0,cancelled:false};textures.set(key,entry);
  const own=entry,limit=terrainMobile()?1024:2048;
  if(src)loadImage(src).then(im=>{
   if(own.cancelled)return;
   const scale=Math.min(1,limit/Math.max(im.naturalWidth,im.naturalHeight));
   if(scale<1){const c=canvas(Math.max(1,Math.round(im.naturalWidth*scale)),Math.max(1,Math.round(im.naturalHeight*scale)));c.getContext('2d').drawImage(im,0,0,c.width,c.height);tex.image=c;}
   else tex.image=im;
   tex.needsUpdate=true;
  }).catch(e=>console.warn('Mapa de terreno no disponible · '+kind,id,e));
 }
 entry.refs++;
 return {tex:entry.tex,release(){if(--entry.refs===0){entry.cancelled=true;entry.tex.dispose();textures.delete(key)}}};
}
