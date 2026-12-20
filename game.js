import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const scene=new T.Scene();scene.background=new T.Color(0x080808);scene.fog=new T.FogExp2(0x080808,.045);
const camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.05,60);camera.rotation.order='YXZ';camera.position.set(0,1.65,4);scene.add(camera);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(renderer.domElement);
scene.add(new T.AmbientLight(0x8b9bb0,.25));const lamp=new T.SpotLight(0xffe6c0,35,18,.48,.65,2);camera.add(lamp,lamp.target);lamp.target.position.set(0,0,-1);
const solids=[];function box(x,y,z,w,h,d,c,solid=true){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.85}));m.position.set(x,y,z);scene.add(m);if(solid)solids.push(m);return m;}
box(0,-.1,-3,6,.2,16,0x51483e,false);box(0,3,-3,6,.2,16,0x555555,false);box(-3,1.5,-3,.2,3,16,0x77736a);box(3,1.5,-3,.2,3,16,0x77736a);box(0,1.5,5,6,3,.2,0x77736a);box(0,1.5,-11,6,3,.2,0x77736a);box(-1.95,1.5,-2,2.1,3,.2,0x77736a);box(1.95,1.5,-2,2.1,3,.2,0x77736a);box(0,2.65,-2,1.8,.7,.2,0x77736a);
const door=box(0,1.15,-2,1.78,2.3,.16,0x493326);box(-1.7,.8,1,1.5,.15,.8,0x59402b);for(const x of [-2.3,-1.1])for(const z of [.7,1.3])box(x,.36,z,.09,.72,.09,0x59402b);
const key=new T.Group();const mat=new T.MeshStandardMaterial({color:0xc9a044,metalness:.7,roughness:.35,emissive:0x332200});const ring=new T.Mesh(new T.TorusGeometry(.09,.025,8,20),mat);ring.rotation.x=-Math.PI/2;key.add(ring);const shaft=new T.Mesh(new T.BoxGeometry(.23,.035,.045),mat);shaft.position.x=.17;key.add(shaft);const tooth=new T.Mesh(new T.BoxGeometry(.04,.035,.09),mat);tooth.position.set(.26,0,.035);key.add(tooth);key.position.set(-1.7,.93,1);scene.add(key);
const keys=new Set();let held=false,opened=false,yaw=0,pitch=0;const msg=document.querySelector('#msg');function use(){const p=camera.position;if(!held&&p.distanceTo(key.position)<2){held=true;key.visible=false;document.querySelector('#inv').textContent='Inventario: llave';msg.textContent='Has recogido la llave.';}else if(!opened&&p.distanceTo(door.position)<2.5){if(!held){msg.textContent='La puerta está cerrada.';return;}opened=true;door.position.x=2;solids.splice(solids.indexOf(door),1);msg.textContent='Algo se mueve al fondo del pasillo...';lamp.intensity=8;setTimeout(()=>lamp.intensity=35,900);}else msg.textContent='Acércate a un objeto.';}
addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==='e'&&!e.repeat)use();if(e.key.toLowerCase()==='f'&&!e.repeat)lamp.visible=!lamp.visible;});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key);});document.querySelector('#act').onclick=use;document.querySelector('#light').onclick=()=>lamp.visible=!lamp.visible;
// Independent touch zones: right look, left floating movement.
const canvas=renderer.domElement;
let look=null,move=null,mx=0,my=0;
canvas.onpointerdown=e=>{
 const isLook=e.pointerType==='mouse'||e.clientX>=innerWidth/2;
 if(isLook){if(look)return;look={id:e.pointerId,x:e.clientX,y:e.clientY};}
 else {if(move)return;move={id:e.pointerId,x:e.clientX,y:e.clientY};mx=my=0;}
 canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
 if(look?.id===e.pointerId){yaw-=(e.clientX-look.x)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-look.y)*.004,-1.4,1.4);look.x=e.clientX;look.y=e.clientY;}
 if(move?.id===e.pointerId){const x=e.clientX-move.x,y=e.clientY-move.y,d=Math.hypot(x,y);const power=T.MathUtils.clamp((d-6)/54,0,1);mx=d?x/d*power:0;my=d?-y/d*power:0;}
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(look?.id===e.pointerId)look=null;if(move?.id===e.pointerId){move=null;mx=my=0;}};
function resetTouch(){look=move=null;mx=my=0;keys.clear();}
addEventListener('blur',resetTouch);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetTouch();});
function blocked(x,z){return solids.some(m=>{const p=m.geometry.parameters;return m.position.y-p.height/2<1.7&&m.position.y+p.height/2>.2&&Math.abs(x-m.position.x)<p.width/2+.24&&Math.abs(z-m.position.z)<p.depth/2+.24;});}
let last=performance.now(),frames=0,elapsed=0;renderer.setAnimationLoop(now=>{const dt=Math.min((now-last)/1000,.05);last=now;camera.rotation.set(pitch,yaw,0);let f=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),s=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));f+=my;s+=mx;const len=Math.max(1,Math.hypot(f,s));f/=len;s/=len;const dx=(s*Math.cos(yaw)-f*Math.sin(yaw))*dt*2,dz=(-f*Math.cos(yaw)-s*Math.sin(yaw))*dt*2;const p=camera.position;if(!blocked(p.x+dx,p.z))p.x+=dx;if(!blocked(p.x,p.z+dz))p.z+=dz;renderer.render(scene,camera);frames++;elapsed+=dt;if(elapsed>.5){document.querySelector('#fps').textContent=Math.round(frames/elapsed)+' FPS';frames=0;elapsed=0;}});addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});