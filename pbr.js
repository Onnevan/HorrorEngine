import * as T from 'three';
// Tileable, deterministic PBR surfaces. External maps in catalog override these.
const cache=new Map(),N=512,TAU=Math.PI*2;
const profiles={sanatorium:[190,178,150,.82],plaster:[154,145,128,.87],concrete:[111,113,109,.91],tiles:[145,151,143,.55],wood:[100,66,40,.72],wallpaper:[104,86,61,.86],parquet:[113,75,43,.62],carpet:[81,40,43,.96],paint:[112,132,120,.72]};
// Grain frequency, contrast, pore density and finish differ by species.
export const woodProfiles={
 pino:[198,163,118,.58,19,.17,12],
 cedro:[166,88,54,.56,28,.14,18],
 haya:[196,148,113,.49,47,.065,35],
 roble:[148,111,76,.57,23,.16,63],
 ebano:[49,34,28,.35,37,.21,26]
};
for(const [name,p] of Object.entries(woodProfiles)){
 profiles['madera_'+name]=p;profiles['listones_'+name]=p
}
function hash(x,y){let v=Math.imul(x+137,374761393)+Math.imul(y+71,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295}
function noise(x,y,k){x*=k;y*=k;const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v),h=(i,j)=>hash((i%k+k)%k,(j%k+k)%k);return (h(a,b)*(1-s)+h(a+1,b)*s)*(1-t)+(h(a,b+1)*(1-s)+h(a+1,b+1)*s)*t}
const clamp=v=>Math.max(0,Math.min(1,v)),fract=v=>v-Math.floor(v);
// Rectangular periodic noise grids. Different longitudinal scales break up the fibres.
function grainLayer(cols,rows,seed){
 const a=new Float32Array(cols*rows);
 for(let i=0;i<a.length;i++)a[i]=hash(i,seed)-.5;
 return (x,y)=>{
  x=fract(x)*cols;y=fract(y)*rows;
  const i=x|0,j=y|0,k=(i+1)%cols,b=j*cols,c=((j+1)%rows)*cols;
  let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
  return (a[b+i]*(1-u)+a[b+k]*u)*(1-v)+(a[c+i]*(1-u)+a[c+k]*u)*v
 }
}
function timber(p,boards,H,R,C){
 const seed=p[4],pine=seed===19,oak=seed===23,beech=seed===47;
 const cloud=grainLayer(4,9,seed),cut=grainLayer(3,5,seed+1),
  patch=grainLayer(9,24,seed+2),bands=grainLayer(4,seed*2,seed+3),
  fibre=grainLayer(11,175,seed+4),fine=grainLayer(36,368,seed+5),
  pores=grainLayer(beech?155:76,310,seed+6),ray=grainLayer(150,55,seed+7);
 for(let j=0;j<N;j++){
  const y=j/N,row=boards?Math.floor(y*8):0,shift=hash(row,seed);
  const gap=boards?clamp(1-Math.min(j%64,63-j%64)*.88):0;
  for(let i=0;i<N;i++){
   const k=j*N+i,x=i/N+shift,grain=hash(i+seed,j)-.5;
   const a=cloud(x,y),b=patch(x,y);
   const dx=fract(x+.5)-.5,dy=y-.416;
   const knot=pine||seed===28?Math.max(0,1-dx*dx*100-dy*dy*540):0;
   const v=y+.007*cut(x,y)+.002*b+dy*knot*knot*.85;
   const broad=bands(x,v),line=fibre(x,v),dust=fine(x,v);
   const pore=clamp((pores(x,v)-.24)*4)*(oak?.55-b:.45);
   const fleck=beech||oak?Math.max(0,ray(x,v)-.24):0;
   const core=Math.max(0,knot-.81)*5;
   const contrast=p[5]*(.75+b*.65);
   const tone=1+.115*a+.052*b+contrast*broad+.127*line+.092*dust+.065*grain
    -pore*p[6]*.005+fleck*(oak?.48:-.32)-core*.47-gap*.42+(boards?(shift-.5)*.14:0);
   H[k]=clamp(.5+.019*line+.025*dust+.016*grain-pore*p[6]*.002-core*.08-gap*.23);
   R[k]=clamp(p[3]+.125*a+.08*line+.065*dust+.14*pore+.28*gap);
   for(let c=0;c<3;c++)C[k*4+c]=p[c]*(tone+(c-1)*.045*b);
   C[k*4+3]=255
  }
 }
}
export function procedural(id){if(cache.has(id))return cache.get(id);const p=profiles[id];if(!p)return {};const H=new Float32Array(N*N),R=new Float32Array(N*N),C=new Uint8ClampedArray(N*N*4);
if(p.length===7)timber(p,id.startsWith("listones_"),H,R,C);else for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i/N,y=j/N,k=j*N+i,n=noise(x,y,8),fine=noise(x,y,128),cloud=noise(x,y,3),grain=hash(i,j),wear=clamp((cloud*.65+n*.35-.55)*3),crack=Math.abs(noise(x,y,12)-.5)<.012&&n>.55;let h=.5+(fine-.5)*.12+(grain-.5)*.035,c=1+(n-.5)*.24+(fine-.5)*.12-wear*.35,rough=p[3]+(fine-.5)*.18+wear*.12;
if(id==='tiles'){const u=fract(x*3),v=fract(y*3),edge=Math.min(u,1-u,v,1-v),grout=clamp(edge/.025);h=.18+.58*grout+(fine-.5)*.025;c*=.48+.52*grout;rough=.92-.69*grout+wear*.32+(fine-.5)*.12}
if(id==='wood'||id==='parquet'){const row=Math.floor(y*6),u=fract(x*2+row*.5),v=fract(y*6),edge=Math.min(u,1-u,v,1-v),joint=clamp(edge/.018),g=Math.sin(TAU*(y*65+noise(x,y,5)*2+Math.sin(x*TAU*3)*.35));h=.25+.4*joint+g*.055;c*= (.62+.38*joint)*(1+g*.15+(hash(Math.floor(x*2+row*.5),row)-.5)*.25);rough=(id==='parquet'?.32:.55)+g*.09+wear*.28+(1-joint)*.45}
if(id==='wallpaper'){const u=x*TAU*4,v=y*TAU*4,orn=Math.pow(Math.abs(Math.cos(u+Math.sin(v)*1.5)*Math.cos(v)),7);c*=.85+orn*.55;h+=orn*.045}
if(id==='carpet'){const u=x*TAU*8,v=y*TAU*8,orn=Math.pow(Math.abs(Math.cos(u)*Math.cos(v)),6);c*=.85+orn*.45;h=.5+(grain-.5)*.35+orn*.07}
if(['plaster','concrete','paint','sanatorium'].includes(id)){h+=(n-.5)*.16;if(crack){h-=.18;c*=.55}if(id==='concrete'&&grain>.985){h-=.18;c*=.65}}
let damage=0,damp=0;if(id==='sanatorium'){const patches=noise(x,y,5)*.55+noise(x,y,17)*.3+noise(x,y,53)*.15;damage=clamp((patches-.56)*18);const streak=noise(x,y*.22,29)*.65+cloud*.35;damp=clamp((streak-.47)*2.8);h-=damage*.22;rough=Math.max(rough,.65+damage*.3);c*=1-damp*.48; if(crack){h-=.12;c*=.55}}H[k]=clamp(h);R[k]=clamp(rough);for(let a=0;a<3;a++)C[k*4+a]=(id==='sanatorium'?((y>1-1.25/3?[83,112,89]:[190,178,150])[a]*(1-damage)+[119,106,88][a]*damage):p[a])*c;C[k*4+3]=255}
function make(kind){const canvas=document.createElement('canvas');canvas.width=canvas.height=N;const ctx=canvas.getContext('2d'),img=ctx.createImageData(N,N),d=img.data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,q=k*4;if(kind==='map'){d.set(C.subarray(q,q+4),q);continue}if(kind==='normal'){const dx=(H[j*N+(i+1)%N]-H[j*N+(i+N-1)%N])*2,dy=(H[((j+1)%N)*N+i]-H[((j+N-1)%N)*N+i])*2,len=Math.hypot(dx,dy,1);d[q]=127.5*(1-dx/len);d[q+1]=127.5*(1+dy/len);d[q+2]=127.5*(1+1/len)}else{const v=kind==='roughnessMap'?R[k]:kind==='aoMap'? .65+.35*H[k]:H[k];d[q]=d[q+1]=d[q+2]=v*255}d[q+3]=255}ctx.putImageData(img,0,0);const t=new T.CanvasTexture(canvas);t.wrapS=t.wrapT=T.RepeatWrapping;if(id==='sanatorium'&&kind==='map'){t.wrapT=T.ClampToEdgeWrapping;t.repeat.y=1/3;}t.colorSpace=kind==='map'?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;return t}
const result={map:make('map'),normalMap:make('normal'),roughnessMap:make('roughnessMap'),bumpMap:make('height'),aoMap:make('aoMap')};cache.set(id,result);return result}
