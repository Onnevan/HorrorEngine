import * as T from 'three';
import {storeTexture,textureURL,isTextureRef} from './model-storage.js?v=6636';

const textures=new Map();
export function pruneImages(objects){
 const used=new Set(objects.filter(d=>d.type==='Imagen').map(d=>d.imageData));
 for(const [key,map] of textures)if(!used.has(key)){map.dispose();textures.delete(key)}
}

export function imagePlane(d,plan=false){
 if(plan)return new T.Mesh(new T.BoxGeometry(d.w,.02,Math.max(d.depth,.16)),new T.MeshBasicMaterial({color:0x78c6f7}));
 const src=d.imageData;
 if((isTextureRef(src)||/^data:image\/(png|jpeg|webp);base64,/i.test(src)||src?.startsWith('https://'))&&!textures.has(src)){
  const map=new T.Texture();
  map.colorSpace=T.SRGBColorSpace;
  textures.set(src,map);
  textureURL(src).then(url=>new T.ImageLoader().load(url,image=>{
   if(textures.get(src)===map){map.image=image;map.needsUpdate=true}
  },undefined,e=>console.warn('Imagen no disponible',e))).catch(e=>console.warn('Imagen no disponible',e));
 }
 const params={map:textures.get(src)||null,color:d.color??0xffffff,side:T.DoubleSide,
  transparent:true,alphaTest:.01,opacity:d.imageOpacity??1,depthWrite:false};
 const mat=d.imageLit?new T.MeshStandardMaterial(params):new T.MeshBasicMaterial(params);
 mat.forceSinglePass=true;
 return new T.Mesh(new T.PlaneGeometry(d.w,d.h),mat);
}

export function pickImage(done,status){
 const input=document.createElement('input');
 input.type='file';input.accept='image/png,image/jpeg,image/webp';
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  const url=URL.createObjectURL(file);
  try{
   const img=new Image();img.src=url;await img.decode();
   const ratio=img.naturalWidth/img.naturalHeight;
   // Keep the existing image import size/quality policy, but save a binary blob.
   const canvas=document.createElement('canvas');
   let size=Math.min(1536,Math.max(img.naturalWidth,img.naturalHeight)),blob;
   do{
    canvas.width=Math.max(1,Math.round(size*Math.min(1,ratio)));
    canvas.height=Math.max(1,Math.round(size*Math.min(1,1/ratio)));
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    blob=await new Promise(ok=>canvas.toBlob(ok,'image/webp',.9));
    if(!blob)throw Error('No se pudo convertir la imagen');
    size*=.8;
   }while(blob.size>315000&&size>100);
   const imageData=await storeTexture(blob);
   done({imageData,imageRatio:ratio,imageName:file.name});
  }catch(e){status('No se pudo cargar la imagen: '+e.message)}
  finally{URL.revokeObjectURL(url)}
 };
 input.click();
}
