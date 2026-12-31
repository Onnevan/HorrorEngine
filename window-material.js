import {arched,archFrame,archPanel} from './opening-profiles.js?v=6589';
// The frame and glazing are independent materials; glass settings are instance-specific.
export const WINDOW_FRAME_COLOR=0x594e43;
export const WINDOW_GLASS_DEFAULTS=Object.freeze({
 windowGlassTint:0xf2f7f6,windowGlassOpacity:.12,windowGlassRoughness:.06,windowGlassReflectivity:.5
});
const bounded=(value,def,min,max)=>value==null||!Number.isFinite(Number(value))?def:Math.max(min,Math.min(max,Number(value)));
export function windowGlassSettings(d){
 return {windowGlassTint:Math.round(bounded(d.windowGlassTint,WINDOW_GLASS_DEFAULTS.windowGlassTint,0,0xffffff)),
 windowGlassOpacity:bounded(d.windowGlassOpacity,WINDOW_GLASS_DEFAULTS.windowGlassOpacity,0,1),
 windowGlassRoughness:bounded(d.windowGlassRoughness,WINDOW_GLASS_DEFAULTS.windowGlassRoughness,.02,1),
 windowGlassReflectivity:bounded(d.windowGlassReflectivity,WINDOW_GLASS_DEFAULTS.windowGlassReflectivity,0,1)};
}
export function normalizeWindowFrame(d){
 // Migrate only the old built-in blue fallback, not an explicitly assigned material/tint.
 if(d.type==='Ventana'&&!d.material&&d.materialTint==null&&(d.color==null||d.color===0x739da9))d.color=WINDOW_FRAME_COLOR;
 return d;
}
const solidFrames=new WeakMap();
export function opaqueWindowFrame(mat){
 if(!mat.transparent&&mat.opacity===1&&mat.depthWrite)return mat;
 let frame=solidFrames.get(mat);
 if(!frame){frame=mat.clone();frame.transparent=false;frame.opacity=1;frame.depthWrite=true;frame.needsUpdate=true;solidFrames.set(mat,frame)}
 return frame;
}
const cache=new WeakMap();
export function windowPaneMaterial(T,d){
 const s=windowGlassSettings(d),key=JSON.stringify(s);
 let materials=cache.get(T);
 if(!materials){materials=new Map();cache.set(T,materials)}
 let glass=materials.get(key);
 if(!glass){
  // Write the actual pane depth and normal into the engine's MRT so SSR can
  // reflect scene geometry on glass instead of incorrectly using background depth.
  // Alpha blending keeps background visible without a costly transmission pass.
  glass=new T.MeshPhysicalMaterial({
   color:s.windowGlassTint,roughness:s.windowGlassRoughness,metalness:0,
   reflectivity:s.windowGlassReflectivity,transparent:true,opacity:s.windowGlassOpacity,
   depthWrite:true,depthTest:true,side:T.DoubleSide,forceSinglePass:true
  });
  glass.name='Cristal de ventana';
  materials.set(key,glass);
 }
 return glass;
}
export function createWindowFallback(T,root,d,mat){
 const w=d.w,h=d.h,f=Math.min(.055,w*.12,h*.12),depth=Math.max(.035,d.depth+.018),fallback=[];
 const frame=opaqueWindowFrame(mat);
 function part(x,y,a,b,c,material){const m=new T.Mesh(new T.BoxGeometry(a,b,c),material);m.position.set(x,y,0);m.userData.windowFallback=true;root.add(m);fallback.push(m);return m}
 if(arched(d)){
  const rim=new T.Mesh(archFrame(T,d,f,depth),frame);
  rim.userData.windowFallback=true;root.add(rim);fallback.push(rim);
 }else for(const s of [-1,1]){part(s*(w-f)/2,0,f,h,depth,frame);part(0,s*(h-f)/2,w-2*f,f,depth,frame)}
 if(d.windowGlass){
  // One two-sided polygon, not a box: avoid double-blending front/back glass.
  const pane=new T.Mesh(arched(d)?archPanel(T,d,f,f,0):new T.PlaneGeometry(w-2*f,h-2*f),windowPaneMaterial(T,d));
  pane.userData.windowFallback=true;pane.userData.windowGlass=true;pane.castShadow=false;pane.receiveShadow=true;root.add(pane);fallback.push(pane);
 }
 return fallback;
}
export function windowGlassPanel(el,d,change){
 const s=windowGlassSettings(d),panel=document.createElement('section');panel.className='matCard';
 const heading=document.createElement('b');heading.textContent='MATERIAL DEL CRISTAL';panel.append(heading);
 const tint=document.createElement('input');tint.type='color';tint.value='#'+s.windowGlassTint.toString(16).padStart(6,'0');
 tint.onchange=()=>change('windowGlassTint',parseInt(tint.value.slice(1),16));
 const label=document.createElement('label');label.textContent='Tinte del cristal';label.append(tint);panel.append(label);
 for(const [key,name,min,max,step] of [
  ['windowGlassOpacity','Opacidad',0,1,.01],
  ['windowGlassRoughness','Rugosidad (reflejos)',.02,1,.01],
  ['windowGlassReflectivity','Intensidad del reflejo',0,1,.01]
 ]){
  const row=document.createElement('label');row.textContent=name;
  const slider=document.createElement('input'),number=document.createElement('input');
  Object.assign(slider,{type:'range',min,max,step,value:s[key]});slider.setAttribute('aria-label',name);
  Object.assign(number,{type:'number',min,max,step,value:s[key]});
  slider.oninput=()=>{number.value=slider.value};slider.onchange=()=>change(key,Number(slider.value));
  number.onchange=()=>change(key,bounded(number.value,s[key],min,max));
  row.append(slider,number);panel.append(row);
 }
 const note=document.createElement('small');note.textContent='Reflejo planar compartido y SSR cuando está activado. El cristal no recibe GI difusa.';panel.append(note);
 el.append(panel);
}
