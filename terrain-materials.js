import * as T from 'three';
import {textureURL} from './model-storage.js?v=6636';
import {automaticProfile} from './graphics-profiles.js?v=6534';
import {catalog} from './visuals.js?v=6636';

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
function fallback(id,spec,kind,size=128){
 const color=kind==='map',grey=Math.round(255*(spec.roughness??.9)),v=spec.color??0x70624e;
 if(!color)size=1;
 const pixels=new Uint8ClampedArray(size*size*4);
 let seed=3187;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=(y*size+x)*4,n=color?(rand()-.5)*35+9*Math.sin(x*6*Math.PI/size)*Math.cos(y*4*Math.PI/size):0;
  pixels[k]=color?(v>>16&255)+n:kind==='normal'||kind==='height'?128:kind==='ao'?255:grey;
  pixels[k+1]=color?(v>>8&255)+n:pixels[k];pixels[k+2]=color?(v&255)+n:kind==='normal'?255:pixels[k];pixels[k+3]=255;
 }
 return {data:new Uint8Array(pixels.buffer),width:size,height:size};
}
function decodedPixels(im,limit){
 const scale=Math.min(1,limit/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*scale)),h=Math.max(1,Math.round(im.naturalHeight*scale));
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('No se pudo decodificar el mapa');ctx.drawImage(im,0,0,w,h);
 const raw=ctx.getImageData(0,0,w,h).data,pixels=new Uint8Array(raw.length),row=w*4;
 for(let y=0;y<h;y++)pixels.set(raw.subarray(y*row,(y+1)*row),(h-1-y)*row);c.width=c.height=1;
 return {data:pixels,width:w,height:h};
}
async function loadImage(src){
 const im=new Image();im.crossOrigin='anonymous';im.src=await textureURL(src);
 await im.decode();return im;
}
export function terrainTile(id,d){
 const spec=terrainSpec(id,d,'1k'),built=builtins[id];
 const color='#'+(spec.color??0x70624e).toString(16).padStart(6,'0');
 const src=built?Promise.resolve('https://cdn.polyhaven.com/asset_img/thumbs/'+built[0]+'.png?height=128'):spec.map?textureURL(spec.map):Promise.resolve('');
 return {color,src};
}
const textures=new Map();
export function acquireTerrainTexture(src,kind,id,spec){
 const key=JSON.stringify([src||id,kind,terrainMobile()]);
 let entry=textures.get(key);
 if(!entry){
  const isColor=kind==='map',placeholder=fallback(id,spec,kind);
  const tex=new T.DataTexture(placeholder.data,placeholder.width,placeholder.height,T.RGBAFormat,T.UnsignedByteType);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.colorSpace=isColor?T.SRGBColorSpace:T.NoColorSpace;tex.anisotropy=terrainMobile()?2:4;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  entry={tex,refs:0,cancelled:false};textures.set(key,entry);
  const own=entry,limit=terrainMobile()?1024:2048;
  if(src)loadImage(src).then(im=>{
   if(own.cancelled)return;
   const image=decodedPixels(im,limit);
   // Three r183 requires an explicit disposal when texture dimensions change.
   // Preserve the JS texture identity used by all node materials, but replace
   // the GPU allocation before uploading the complete decoded CPU buffer.
   if(tex.image.width!==image.width||tex.image.height!==image.height)tex.dispose();
   tex.image=image;tex.needsUpdate=true;
  }).catch(e=>console.warn('Mapa de terreno no disponible · '+kind,id,e));
 }
 entry.refs++;
 return {tex:entry.tex,release(){if(--entry.refs===0){entry.cancelled=true;entry.tex.dispose();textures.delete(key)}}};
}
