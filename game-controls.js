// Shared editor/runtime HUD settings. Positions are normalized viewport percentages.
export const hudControls={
 back:{id:'gameBack',name:'Volver al editor',x:13,y:6,size:60,device:'all',graphic:'back'},
 settings:{id:'settingsToggle',name:'Ajustes',x:95,y:6,size:50,device:'all',graphic:'settings'},
 inventory:{id:'inventoryToggle',name:'Inventario',x:8,y:92,size:54,device:'all',graphic:'inventory'},
 lamp:{id:'light',name:'Linterna',x:94,y:92,size:54,device:'all',graphic:'lampOn'},
 push:{id:'pushAction',name:'Acción',x:80,y:92,size:54,device:'touch',graphic:'push'},
 run:{id:'runAction',name:'Correr',x:66,y:92,size:54,device:'touch',graphic:'run'},
 crouch:{id:'crouchAction',name:'Agacharse',x:80,y:77,size:54,device:'touch',graphic:'crouch'},
 jump:{id:'jumpAction',name:'Saltar',x:94,y:77,size:54,device:'touch',graphic:'jump'},
 reload:{id:'reloadAction',name:'Recargar',x:66,y:77,size:54,device:'all',graphic:'reload'},
 interaction:{id:'interactionAction',name:'Interacción (desplazamiento)',x:50,y:50,size:44,device:'all',graphic:'interaction'}
};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const num=(v,d,min,max)=>v!==undefined&&v!==null&&Number.isFinite(Number(v))?clamp(Number(v),min,max):d;
export function hudConfig(skin,key){const d=hudControls[key],r=skin?.controls?.[key]||{};return {visible:r.visible!==false,device:['all','touch','desktop'].includes(r.device)?r.device:d.device,x:num(r.x,d.x,0,100),y:num(r.y,d.y,0,100),size:num(r.size,d.size,32,144)}}
export function hudVisible(skin,key,device,available=true){const v=hudConfig(skin,key);return !!available&&v.visible&&(v.device==='all'||v.device===device)}
export function placeHUD(skin,key,el){if(!el)return;const cfg=hudConfig(skin,key),half=cfg.size/2+4;el.classList.add('he-game-control');el.style.setProperty('--control-size',cfg.size+'px');el.style.width=el.style.height=cfg.size+'px';el.style.minWidth=el.style.minHeight=cfg.size+'px';if(key==='interaction')return;el.style.position='absolute';el.style.right='auto';el.style.bottom='auto';el.style.left='clamp('+half+'px, '+cfg.x+'%, calc(100% - '+half+'px))';el.style.top='clamp('+half+'px, '+cfg.y+'%, calc(100% - '+half+'px))';el.style.transform='translate(-50%, -50%)';if(skin?.plain){el.style.background='transparent';el.style.borderColor='transparent';el.style.boxShadow='none'}}
export function interactionPosition(skin,key,x,y,width,height){const c=hudConfig(skin,key);return {x:clamp(x+(c.x-50)*width/100,c.size/2,Math.max(c.size/2,width-c.size/2)),y:clamp(y+(c.y-50)*height/100,c.size/2,Math.max(c.size/2,height-c.size/2))}}
export function hudLayoutEditor(host,draft){const group=document.createElement('section');group.className='matCard';const title=document.createElement('b');title.textContent='Posición, tamaño y visibilidad de botones';group.append(title);const preview=document.createElement('div');preview.style.cssText='position:relative;width:100%;aspect-ratio:16/10;background:#15191e;border:1px solid #666;border-radius:6px;overflow:hidden;touch-action:none;margin:8px 0';group.append(preview);const select=document.createElement('select');for(const [k,d] of Object.entries(hudControls))select.add(new Option(d.name,k));group.append(select);const fields=document.createElement('div');group.append(fields);const edit=(key,patch)=>{draft.controls??={};draft.controls[key]={...hudConfig(draft,key),...patch};draw()};function draw(){const key=select.value||'back',v=hudConfig(draft,key);preview.replaceChildren();for(const [k,d] of Object.entries(hudControls)){const p=hudConfig(draft,k);if(!p.visible)continue;const b=document.createElement('button');b.type='button';b.textContent=({back:'←',settings:'⚙',inventory:'INV',lamp:'L',push:'ACT',run:'RUN',crouch:'↓',jump:'↑',reload:'R',interaction:'·'})[k];b.title=d.name;b.style.cssText='position:absolute;width:'+Math.round(p.size*.43)+'px;height:'+Math.round(p.size*.43)+'px;min-width:0;min-height:0;padding:0;left:'+p.x+'%;top:'+p.y+'%;transform:translate(-50%,-50%);font-size:9px;border:1px solid '+(k===key?'#f4cb76':'#aaa')+';background:'+(k===key?'#725426':'#38434c')+';color:white;touch-action:none';b.onclick=()=>{select.value=k;draw()};b.onpointerdown=e=>{e.preventDefault();select.value=k;const cfg=hudConfig(draft,k);let moved=false;const onMove=ev=>{const r=preview.getBoundingClientRect();cfg.x=clamp(Math.round((ev.clientX-r.left)/r.width*100),0,100);cfg.y=clamp(Math.round((ev.clientY-r.top)/r.height*100),0,100);b.style.left=cfg.x+'%';b.style.top=cfg.y+'%';moved=true};const end=()=>{window.removeEventListener('pointermove',onMove);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);if(moved)edit(k,cfg);else draw()};window.addEventListener('pointermove',onMove);window.addEventListener('pointerup',end,{once:true});window.addEventListener('pointercancel',end,{once:true})};preview.append(b)}fields.replaceChildren();function row(name,input){const label=document.createElement('label');label.textContent=name;label.append(input);fields.append(label)}const visible=document.createElement('input');visible.type='checkbox';visible.checked=v.visible;visible.onchange=()=>edit(key,{visible:visible.checked});row('Mostrar botón',visible);const device=document.createElement('select');for(const [a,b] of [['all','Todos los dispositivos'],['touch','Solo táctil'],['desktop','Solo teclado / ratón']])device.add(new Option(b,a));device.value=v.device;device.onchange=()=>edit(key,{device:device.value});row('Dispositivo',device);for(const [k,n,min,max] of [['x',key==='interaction'?'Desplazamiento X (50 = centro)':'Posición X (%)',0,100],['y',key==='interaction'?'Desplazamiento Y (50 = centro)':'Posición Y (%)',0,100],['size','Tamaño (px)',32,144]]){const input=document.createElement('input');Object.assign(input,{type:'number',min,max,step:1,value:v[k]});input.onchange=()=>edit(key,{[k]:num(input.value,v[k],min,max)});row(n,input)}const reset=document.createElement('button');reset.textContent='Restaurar botón';reset.onclick=()=>{if(draft.controls)delete draft.controls[key];draw()};fields.append(reset)}select.onchange=draw;draw();host.append(group)}
// Integrate vertical movement in small steps so landing and ceiling tests cannot tunnel.
export function stepVertical(state,dt,gravity,findFloor,blockedAbove){if(!state.airborne)return;const steps=Math.max(1,Math.ceil(dt/.0125)),h=dt/steps;for(let i=0;i<steps;i++){const old=state.foot;state.velocity-=gravity*h;const next=old+state.velocity*h;if(state.velocity>0){if(blockedAbove(next,old)){state.velocity=0;continue}state.foot=next}else{const floor=findFloor(old,next);if(floor!==null&&floor<=old+.015&&floor>=next-.015){state.foot=floor;state.velocity=0;state.airborne=false;break}state.foot=next}}}

// Pointer events fire for every touch, unlike the compatibility click on secondary fingers.
export function bindMovementButton(button,{press,release=()=>{}}){
 const pressed=new Set();let lastInput=-Infinity;
 function start(id,event){if(pressed.has(id)||button.hidden||button.disabled)return false;if(press(id,event)===false)return false;pressed.add(id);lastInput=performance.now();return true}
 function end(id){if(!pressed.delete(id))return;lastInput=performance.now();release(id)}
 button.style.touchAction='none';button.style.userSelect='none';button.style.webkitUserSelect='none';
 button.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'&&event.button!==0)return;event.preventDefault();event.stopPropagation();if(start(event.pointerId,event)){try{button.setPointerCapture(event.pointerId)}catch{}}},{passive:false});
 const finish=event=>end(event.pointerId);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,finish);
 for(const name of ['pointerup','pointercancel'])window.addEventListener(name,finish,true);
 button.addEventListener('keydown',event=>{if(event.key!==' '&&event.key!=='Enter')return;event.preventDefault();event.stopPropagation();if(!event.repeat)start('keyboard',event)});
 button.addEventListener('keyup',event=>{if(event.key!==' '&&event.key!=='Enter')return;event.preventDefault();event.stopPropagation();end('keyboard')});
 button.addEventListener('blur',()=>end('keyboard'));
 // Suppress the synthetic click following pointerdown; still accept accessibility activation.
 button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(event.detail===0&&!event.pointerType&&performance.now()-lastInput>700){if(start('accessibility',event))end('accessibility')}});
 return {reset(){for(const id of [...pressed])end(id)}};
}

// Support under the circular footprint of the player's capsule; boxes and radial
// colliders use the same local axes, profile, offset and scale as the collision pass.
export function footprintDistance(u,v,hx,hz){return Math.hypot(Math.max(0,Math.abs(u)-hx),Math.max(0,Math.abs(v)-hz))}
export function colliderSupport(d,x,z,radius,min=-Infinity,max=Infinity){
 if(d.colliderShape==='none')return null;
 const cp=d.colliderProfile,mw=d.colliderModelW??d.w,md=d.colliderModelD??d.depth;
 const valid=(n,f)=>Number.isFinite(n)?n:f;
 const ch=cp?valid(cp.h,1)*d.h:d.colliderHeight>0?d.colliderHeight:d.h;
 const cy=cp?d.y+valid(cp.y,0)*d.h:d.y-d.h/2+ch/2+(d.colliderOffsetY||0),top=cy+ch/2;
 if(!Number.isFinite(top)||top<min||top>max)return null;
 const a=(d.rot||0)*Math.PI/180,dx=x-d.x,dz=z-d.z,u=dx*Math.cos(a)-dz*Math.sin(a)-(cp?valid(cp.x,0)*mw:0),v=dx*Math.sin(a)+dz*Math.cos(a)-(cp?valid(cp.z,0)*md:0);
 const hx=Math.max(.01,cp?valid(cp.w,1)*mw/2:d.w/2*(d.colliderScale??1)),hz=Math.max(.01,cp?valid(cp.d,1)*md/2:d.depth/2*(d.colliderScale??1));
 const shape=d.colliderShape||'box';
 const distance=['cylinder','sphere','cone'].includes(shape)?Math.max(0,Math.hypot(u,v)-(cp?valid(cp.r,Math.max(hx,hz)/Math.max(mw,md))*Math.max(mw,md):d.colliderRadius>0?d.colliderRadius:Math.max(hx,hz))):footprintDistance(u,v,hx,hz);
 return distance<=radius+.001?top:null;
}
