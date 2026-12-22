import * as T from 'three';
export const catalog=await fetch('./assets/catalog.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Catálogo no disponible');return r.json()});
const loader=new T.TextureLoader(),cache=new Map();
function tex(path,color){if(!path)return null;const k=path+color;if(!cache.has(k)){const t=loader.load(path);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;cache.set(k,t)}return cache.get(k)}
export function materialId(d){return d.material??({Pared:'plaster',Suelo:'tiles',Techo:'concrete',Mesa:'wood',Caja:'wood',Puerta:'wood',Escalera:'concrete',Rampa:'concrete'}[d.type]||'')}
export function material(d){const m=catalog.materials[materialId(d)];return new T.MeshStandardMaterial({color:m?0xffffff:d.color,roughness:m?.roughness??.85,map:tex(m?.map,true),normalMap:tex(m?.normal,false),roughnessMap:tex(m?.roughnessMap,false),transparent:d.type==='Ventana',opacity:d.type==='Ventana'?.5:1})}
export function box(w,h,d){const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv;for(let i=0;i<24;i++){const f=Math.floor(i/4),a=f<2?d:w,b=f<2?h:f<4?d:h;uv.setXY(i,uv.getX(i)*a,uv.getY(i)*b)}return g}
export function shadows(root){root.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}})}
export function setupRenderer(r){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1}
export function light(d,root){const l=d.lightType==='spot'?new T.SpotLight(d.color,d.intensity??35,d.range??8,(d.angle??45)*Math.PI/180,.5,2):new T.PointLight(d.color,d.intensity??35,d.range??8,2);l.castShadow=d.shadows!==false;l.shadow.mapSize.set(512,512);l.shadow.bias=-.0002;l.shadow.normalBias=.025;l.shadow.camera.near=.1;l.shadow.camera.far=d.range||8;root.add(l);if(l.isSpotLight){l.target.position.set(0,-Math.cos((d.tilt??0)*Math.PI/180),-Math.sin((d.tilt??0)*Math.PI/180));root.add(l.target)}return l}
