// Stable surface IDs. Multiple visual materials can share the same recordings.
export const surfaces=['General','Madera','Baldosa','Hormigón / piedra','Moqueta','Metal','Tierra','Hierba','Grava','Agua','Nieve'];
const defaults={wood:1,parquet:1,door_wood:1,tiles:2,concrete:3,plaster:3,carpet:4,door_hospital:5};
export function surfaceIndex(d,id){
 if(Number.isInteger(d?.footIndex)&&surfaces[d.footIndex])return d.footIndex;
 return d?.terrain?6:defaults[id]??0;
}
export function surfaceMenu(){
 const select=document.createElement('select');
 surfaces.forEach((name,i)=>select.add(new Option(i+' · '+name,i)));
 return select;
}
export function footstepPlayer(player,play){
 let phase=0, threshold=1;
 const previous=new Map();
 return (meters,index,dt=0,moveSpeed=player.speed,running=false)=>{
  if(!(meters>1e-6)||!player.stepVolume||!(dt>0)){phase=0;threshold=1;return;}
  const interval=running?player.stepRunInterval:player.stepWalkInterval;
  phase+=Math.min(dt,meters/Math.max(.001,moveSpeed))/Math.max(.15,interval||.55);
  if(phase<threshold)return;
  phase-=threshold;
  threshold=1+(Math.random()*2-1)*(player.stepIntervalVariation||0)/100;
  const bank=player.steps[index]?.length?index:0;
  const clips=player.steps[bank];
  if(!clips?.length)return;
  const last=previous.get(bank);
  const skip=last!==undefined&&clips.length>1;
  let next=Math.floor(Math.random()*(clips.length-Number(skip)));
  if(skip&&next>=last)next++;
  previous.set(bank,next);
  play(clips[next],player.stepVolume,1+(Math.random()*2-1)*(player.stepPitchVariation||0)/100);
 };
}
export function stepEditor(group,values,save,chooseClip,sound,status){
 const menu=surfaceMenu(),list=document.createElement('div');
 menu.style.width='100%';menu.setAttribute('aria-label','Índice de pisada');
 function button(parent,text,fn){
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);
 }
 function draw(){
  list.replaceChildren();
  const index=Number(menu.value),clips=values.steps[index]||[];
  function replace(next){
   values.steps={...values.steps,[index]:next};
   save({...values});draw();
  }
  for(const [i,clip] of clips.entries()){
   const row=document.createElement('div'),name=document.createElement('p');
   name.textContent=clip.audioName;name.style.overflowWrap='anywhere';row.append(name);
   button(row,'Escuchar',()=>{sound.unlock();sound.oneShot(clip,values.stepVolume)});
   button(row,'Quitar',()=>replace(clips.filter((_,k)=>k!==i)));
   list.append(row);
  }
  if(!clips.length){
   const note=document.createElement('p');
   note.textContent=index?'Sin clips propios. Usa General.':'Sonido de reserva para superficies sin clips.';
   list.append(note);
  }
  button(list,'+ Añadir paso',()=>chooseClip(info=>{
   if(!group.isConnected||Number(menu.value)!==index)return;
   if(clips.some(c=>c.audioKey===info.audioKey)){status('Ese sonido ya está en esta superficie');return}
   replace([...clips,{...info,type:'Sonido',name:info.audioName}]);
  },status));
  for(const [i,opt] of Array.from(menu.options).entries())opt.textContent=i+' · '+surfaces[i]+' ('+(values.steps[i]?.length||0)+')';
 }
 menu.onchange=draw;group.append(menu,list);draw();
}
