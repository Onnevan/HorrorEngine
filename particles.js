// HorrorEngine GPU particles: analytic trajectories, one instanced draw per emitter.
// No CPU particle updates or storage-buffer simulation. Three.js r183 / TSL.
import {uniform,instanceIndex,float,vec3,positionLocal,uv} from 'three/tsl';
const presets={
 'Polvo':{rate:35,life:5,size:.035,speed:.12,gravity:0,spread:.7,opacity:.45,color:0xd9d3bb,add:false},
 'Humo':{rate:65,life:4,size:.65,speed:.55,gravity:.05,spread:.45,opacity:.22,color:0x858585,add:false},
 'Chispas':{rate:90,life:.8,size:.035,speed:3,gravity:-7,spread:.8,opacity:.95,color:0xffa43a,add:true},
 'Brasas':{rate:45,life:3,size:.055,speed:.65,gravity:.08,spread:.6,opacity:.85,color:0xff6822,add:true},
 'Lluvia':{rate:600,life:1.5,size:.035,speed:-5,gravity:-2,spread:0,opacity:.45,color:0xb7c9dc,add:false},
 'Niebla':{rate:25,life:8,size:1.5,speed:.04,gravity:0,spread:.15,opacity:.12,color:0x9ba5a9,add:false}
};
const fields=[['rate','Emisión / s',1,2000,1],['life','Vida (s)',.1,15,.1],['size','Tamaño (m)',.005,5,.005],['speed','Velocidad vertical (m/s)',-20,20,.05],['gravity','Gravedad vertical (m/s²)',-20,20,.1],['spread','Dispersión lateral (m/s)',0,10,.05],['opacity','Opacidad',0,1,.05],['distance','Distancia visible (m)',2,100,1]];
function config(d){const p=presets[d.particlePreset]||presets.Polvo,raw=d.particles||{},v={...p,distance:30,enabled:true,...raw};for(const [k,,min,max] of fields){const n=Number(v[k]);v[k]=Number.isFinite(n)?Math.max(min,Math.min(max,n)):p[k]??30}return v}
export function particleInspector(el,d,change){if(d.type!=='Partículas')return;const panel=document.createElement('section');panel.className='matCard';const title=document.createElement('b');title.textContent='Emisor GPU';panel.append(title);const v=config(d);function row(label,input){const l=document.createElement('label');l.textContent=label;l.append(input);panel.append(l)}const sel=document.createElement('select');for(const name of Object.keys(presets))sel.add(new Option(name,name));sel.value=d.particlePreset||'Polvo';sel.onchange=()=>change({particlePreset:sel.value,particles:{...presets[sel.value],enabled:true,distance:30}},true);row('Preset',sel);
 const count=document.createElement('small');function refresh(){count.textContent='Capacidad: '+Math.min(3000,Math.ceil(v.rate*v.life))+' partículas · volumen según dimensiones del objeto'}function set(k,x){v[k]=x;change({particles:{...v}},false);refresh()}
 for(const [k,label] of [['enabled','Activo al iniciar'],['add','Mezcla aditiva']]){const i=document.createElement('input');i.type='checkbox';i.checked=!!v[k];i.onchange=()=>set(k,i.checked);row(label,i)}
 for(const [k,label,min,max,step] of fields){const i=document.createElement('input');Object.assign(i,{type:'number',min,max,step,value:v[k]});i.onchange=()=>{if(Number.isFinite(i.valueAsNumber))set(k,Math.max(min,Math.min(max,i.valueAsNumber)));i.value=v[k]};row(label,i)}
 const color=document.createElement('input');color.type='color';color.value='#'+Number(v.color).toString(16).padStart(6,'0');color.onchange=()=>set('color',parseInt(color.value.slice(1),16));row('Color',color);refresh();panel.append(count);el.append(panel)}
export function createParticles(T,scene,objects,roots){
 const emitters=[],right=uniform(new T.Vector3(1,0,0)),up=uniform(new T.Vector3(0,1,0)),rotation=new T.Quaternion(),origin=new T.Vector3();let active=0,drawn=0,clock=0,remaining=12000;
 for(const d of objects){if(d.type!=='Partículas'||!roots.has(d.id)||remaining<=0)continue;const v=config(d),count=Math.min(remaining,3000,Math.ceil(v.rate*v.life));if(count<=0)continue;const root=roots.get(d.id);if(!v.enabled)root.visible=false;
 const time=uniform(0),center=uniform(new T.Vector3()),extent=uniform(new T.Vector3(Math.max(.01,d.w||.1),Math.max(.01,d.h||.1),Math.max(.01,d.depth||.1))),axisX=uniform(new T.Vector3(1,0,0)),axisY=uniform(new T.Vector3(0,1,0)),axisZ=uniform(new T.Vector3(0,0,1));
 const id=float(instanceIndex),cycle=time.div(v.life).sub(id.div(count)),phase=cycle.fract(),age=phase.mul(v.life),generation=cycle.floor(),seed=id.add(generation.mul(131.73)).add(1);
 const rand=n=>seed.mul(12.9898+n*7.13).sin().mul(43758.5453).fract();
 const x=rand(1).sub(.5).mul(extent.x).add(rand(4).sub(.5).mul(v.spread*2).mul(age)),y=rand(2).sub(.5).mul(extent.y).add(age.mul(v.speed)).add(age.mul(age).mul(v.gravity*.5)),z=rand(3).sub(.5).mul(extent.z).add(rand(5).sub(.5).mul(v.spread*2).mul(age));
 const size=rand(6).mul(.7).add(.65).mul(v.size).mul(d.particlePreset==='Humo'||d.particlePreset==='Niebla'?phase.mul(1.3).add(.5):float(1));
 const mat=new T.MeshBasicNodeMaterial({color:v.color,transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:v.add?T.AdditiveBlending:T.NormalBlending});
 mat.positionNode=center.add(axisX.mul(x)).add(axisY.mul(y)).add(axisZ.mul(z)).add(right.mul(positionLocal.x.mul(size))).add(up.mul(positionLocal.y.mul(size).mul(d.particlePreset==='Lluvia'?8:1)));
 const radial=uv().sub(.5).length().mul(2).oneMinus().max(0).pow(d.particlePreset==='Humo'?1.5:2);
 mat.opacityNode=radial.mul(phase.mul(8).min(1)).mul(phase.oneMinus().mul(3).min(1)).mul(cycle.greaterThanEqual(0).select(float(1),float(0))).mul(v.opacity);
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,count);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.visible=false;mesh.name='GPU · '+d.name;mesh.raycast=()=>{};scene.add(mesh);emitters.push({root,mesh,time,center,axisX,axisY,axisZ,v,count,start:0,wasVisible:false});remaining-=count;
 }
 return {tick(camera,dt,enabled=true){clock+=Math.max(0,dt);camera.getWorldQuaternion(rotation);right.value.set(1,0,0).applyQuaternion(rotation);up.value.set(0,1,0).applyQuaternion(rotation);active=drawn=0;for(const e of emitters){const on=e.root.visible&&!!e.root.parent;if(on&&!e.wasVisible)e.start=clock;e.wasVisible=on;e.root.getWorldPosition(origin);e.mesh.visible=enabled&&on&&origin.distanceTo(camera.position)<=e.v.distance;if(!e.mesh.visible)continue;e.center.value.copy(origin);e.root.getWorldQuaternion(rotation);e.axisX.value.set(1,0,0).applyQuaternion(rotation);e.axisY.value.set(0,1,0).applyQuaternion(rotation);e.axisZ.value.set(0,0,1).applyQuaternion(rotation);e.time.value=clock-e.start;active++;drawn+=e.count}},hide(){for(const e of emitters)e.mesh.visible=false},stats(){return active+'/'+emitters.length+' emisores · '+drawn+' partículas reservadas'},dispose(){for(const e of emitters){scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose()}emitters.length=0}};
}
