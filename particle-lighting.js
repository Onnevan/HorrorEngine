// One real point light per selected emitter, pooled to keep the light count
// stable between frames. No per-particle lights or cube shadow maps.
export function particleLightDefaults(preset,color){
 return {lightEnabled:preset==='Fuego'||preset==='Brasas',lightColor:preset==='Fuego'?0xff8a36:preset==='Brasas'?0xff580d:color,
  lightIntensity:preset==='Fuego'?24:preset==='Brasas'?3:10,lightRange:preset==='Fuego'?9:5,lightOffset:preset==='Fuego'?.45:.1,lightFlicker:preset==='Fuego'?.32:preset==='Brasas'?.18:0};
}
export function particleLightFlicker(time,amount,phase=0){
 return 1+amount*(.54*Math.sin(time*8.9+phase)+.29*Math.sin(time*17.3+phase*2)+.17*Math.sin(time*31.7+phase*.7));
}
export function createParticleLights(T,scene,emitters,limit){
 const candidates=emitters.filter(e=>e.v.lightEnabled&&e.v.lightIntensity>0).map((e,i)=>({e,i,position:new T.Vector3(),distance:0}));
 const lights=Array.from({length:Math.min(limit,candidates.length)},(_,i)=>{
  const l=new T.PointLight(0xffffff,0,1,2);l.name='GPU · Luz de partículas '+(i+1);l.userData.particleLight=true;l.castShadow=false;scene.add(l);return l;
 });
 const eye=new T.Vector3(),q=new T.Quaternion(),offset=new T.Vector3(),ranked=[];let active=0;
 function hide(){for(const l of lights)l.intensity=0;active=0}
 return {tick(camera,time,enabled=true){
  if(!enabled){hide();return}
  camera.getWorldPosition(eye);ranked.length=0;
  for(const c of candidates){const {e,position}=c;if(!e.root.parent||!e.root.visible)continue;
   let visible=true;for(let p=e.root.parent;p;p=p.parent)if(!p.visible){visible=false;break}
   if(!visible)continue;
   e.root.getWorldPosition(position);e.root.getWorldQuaternion(q);position.add(offset.set(0,e.v.lightOffset,0).applyQuaternion(q));
   c.distance=position.distanceTo(eye);
   // Light has its own reach, independent of billboard visibility.
   if(c.distance<=Math.max(e.v.distance,e.v.lightRange+15))ranked.push(c);
  }
  ranked.sort((a,b)=>a.distance-b.distance||a.i-b.i);active=Math.min(ranked.length,lights.length);
  for(let i=0;i<lights.length;i++){const l=lights[i],c=ranked[i];if(!c){l.intensity=0;continue}
   const v=c.e.v;l.position.copy(c.position);l.color.setHex(v.lightColor);l.distance=v.lightRange;
   l.intensity=v.lightIntensity*particleLightFlicker(time,v.lightFlicker,c.i*5.31);
  }
 },hide,stats:()=>active,dispose(){hide();for(const l of lights){scene.remove(l);l.dispose?.()}lights.length=candidates.length=ranked.length=0}};
}
