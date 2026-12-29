// Stable editor-only CPU composite: one opaque color texture and optionally
// one roughness texture. The independent, high-resolution PBR layers remain
// unchanged for the game and regular viewport.
import {unpackPathUV,pathExtent} from './terrain-path.js?v=6555';
const fract=x=>x-Math.floor(x);
const rand=(x,y,seed)=>fract(Math.sin(x*(127.1+seed)+y*(311.7-seed))*43758.5453);
const srgbToLinear=Float32Array.from({length:256},(_,i)=>{const a=i/255;return a<=.04045?a/12.92:((a+.055)/1.055)**2.4});
const linearToByte=v=>Math.round(255*Math.max(0,Math.min(1,v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)));
const colorRGB=(v)=>[(v>>16)&255,(v>>8)&255,v&255];
function sampleIndex(img,u,v){
 if(!img?.data||!img.width||!img.height)return -1;
 return (Math.min(img.height-1,Math.floor(fract(v)*img.height))*img.width+Math.min(img.width-1,Math.floor(fract(u)*img.width)))*4;
}
function coordsFor(layer,i,u,v,extent,visit){
 const m=layer.meters,aspect=layer.aspect||1;
 if(layer.direction){
  const [a,b]=unpackPathUV(layer.direction.pixels,i*4,extent);visit(a/m,b*aspect/m,1);return;
 }
 if(!layer.rotation){visit(u/m,v*aspect/m,1);return}
 const px=u/(m*2),py=v/(m*2),cx=Math.floor(px),cy=Math.floor(py),fx=fract(px),fy=fract(py),high=fx+fy>=1?1:0;
 const a=Math.abs(fx+fy-1),b=high?1-fy:fx,c=high?1-fx:fy,smooth=x=>x*x*(3-2*x);
 const wa=smooth(a),wb=smooth(b),wc=smooth(c),sum=wa+wb+wc||1;
 for(const [x,y,weight] of [[cx+high,cy+high,wa],[cx+1,cy,wb],[cx,cy+1,wc]]){
  if(weight<1e-5)continue;
  const angle=(rand(x,y,0)*2-1)*layer.rotation*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle),lx=(px-x)*2,ly=(py-y)*2;
  visit(lx*cs-ly*sn+rand(x,y,51),(lx*sn+ly*cs)*aspect+rand(x,y,97),weight/sum);
 }
}
export function compositeTerrain({w,h,mw,mh,layers,wet,baseColor=0x596347,baseRoughness=1,baseImage=null,baseTransform=null,generated=true},out,rough,bounds){
 const extent=pathExtent(mw,mh),base=colorRGB(baseColor);
 const prepared=layers.map(l=>({...l,base:colorRGB(l.color??0x70624e),image:l.albedo?.image,roughImage:l.roughMap?.image})).filter(l=>l.total>1e-6);
 for(let y=bounds.top;y<bounds.bottom;y++)for(let x=bounds.left;x<bounds.right;x++){
  const i=y*w+x,k=i*4,u=(x+.5)/w*mw,v=(1-(y+.5)/h)*mh;
  const shade=generated ? .85+.12*Math.sin((u-mw/2)*1.7+(mh/2-v)*.8)+.06*Math.cos((mh/2-v)*3) : 1;
  let br=srgbToLinear[base[0]]*shade,bg=srgbToLinear[base[1]]*shade,bb=srgbToLinear[base[2]]*shade;
  if(baseImage){const a=baseTransform?baseTransform(u,v):[u/mw,v/mh],j=sampleIndex(baseImage,a[0],a[1]);if(j>=0){br*=srgbToLinear[baseImage.data[j]];bg*=srgbToLinear[baseImage.data[j+1]];bb*=srgbToLinear[baseImage.data[j+2]]}}
  let r=0,g=0,b=0,rr=0,total=0;
  for(const l of prepared){
   const weight=l.weights[i];if(weight<=1e-6)continue;
   let lr=0,lg=0,lb=0,lrough=0;
   coordsFor(l,i,u,v,extent,(tx,ty,blend)=>{
    const j=sampleIndex(l.image,tx,ty),d=l.image?.data;
    lr+=srgbToLinear[j<0?l.base[0]:d[j]]*blend;lg+=srgbToLinear[j<0?l.base[1]:d[j+1]]*blend;lb+=srgbToLinear[j<0?l.base[2]:d[j+2]]*blend;
    const k=sampleIndex(l.roughImage,tx,ty);lrough+=(k<0?(l.roughness??.9):l.roughImage.data[k+1]/255)*blend;
   });
   total+=weight;r+=lr*weight;g+=lg*weight;b+=lb*weight;rr+=lrough*weight;
  }
  const remain=Math.max(0,1-total);
  out[k]=linearToByte(r+br*remain);out[k+1]=linearToByte(g+bg*remain);out[k+2]=linearToByte(b+bb*remain);out[k+3]=255;
  if(rough){const a=wet?.[i*2+1]||0,rv=(rr+baseRoughness*remain)*(1-a/255)+(wet?.[i*2]||0)/255,value=Math.round(255*Math.max(0,Math.min(1,rv)));rough[k]=rough[k+1]=rough[k+2]=value;rough[k+3]=255}
 }
}
