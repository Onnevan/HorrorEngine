import {weaponList,weaponsInspector} from './weapons.js?v=5';
import {stepEditor} from './footsteps.js?v=6532';
// Scene settings initialize a run. Subsequent maps only supply the spawn transform.
export const playerRow={id:'__player__',type:'Player',name:'Player · Jugador'};
const sections=[
 ['Cámara',[
  ['eye','Altura de ojos (m)',1.65,.4,3,.05],
  ['fov','Campo visual (°)',70,35,115,1],
  ['sensitivity','Sensibilidad',1,.1,4,.1]
 ]],
 ['Movimiento e interacción',[
  ['speed','Velocidad al caminar (m/s)',2,.1,12,.1],
  ['runEnabled','Permitir correr',true],
  ['runHold','Correr solo mientras mantienes pulsado el botón táctil',false],
  ['runSpeed','Velocidad al correr (m/s)',4,.1,20,.1],
  ['crouchEnabled','Permitir agacharse',true],
  ['crouchEye','Altura agachado (m)',.95,.3,2.8,.05],
  ['crouchSpeed','Velocidad agachado (m/s)',1,.1,12,.1],
  ['jumpEnabled','Permitir saltar',true],
  ['jumpHeight','Altura de salto (m)',.65,.05,3,.05],
  ['gravity','Gravedad (m/s²)',9.81,1,30,.1],
  ['radius','Radio de colisión (m)',.24,.05,1,.01],
  ['stepHeight','Altura máxima de escalón (m)',.30,0,.7,.01],
  ['reach','Interacción (m)',2.6,.3,12,.1],
  ['pickup','Recogida (m)',.48,.1,4,.01]
 ]],
 ['Acción de empujar',[
  ['pushEnabled','Activar acción',true],
  ['pushReach','Alcance (m)',1.8,.4,4,.1],
  ['pushImpulse','Impulso (N·s)',35,1,120,1],
  ['pushCooldown','Intervalo (s)',.65,.2,3,.05]
 ]],
 ['Combate',[
  ['healthMax','Salud máxima',100,1,10000,1],
  ['attackEnabled','Activar daño cuerpo a cuerpo',false],
  ['attackDamage','Daño por golpe',25,1,10000,1]
 ]],
 ['Balanceo al caminar',[
  ['bobEnabled','Activar balanceo',true],
  ['bobFrequency','Frecuencia (rad/s)',10,0,30,.1],
  ['bobSmooth','Suavizado',9,.1,30,.1],
  ['cameraBob','Balanceo vertical cámara (m)',0,0,.2,.005],
  ['lampBobX','Balanceo horizontal linterna (m)',.025,0,.5,.005],
  ['lampBobY','Balanceo vertical linterna (m)',.018,0,.5,.005],
  ['aimBobX','Oscilación horizontal objetivo (m)',.12,0,2,.01],
  ['aimBobY','Oscilación vertical objetivo (m)',.085,0,2,.005]
 ]],
 ['Posición de la linterna',[
  ['lampX','X lateral (m)',.32,-2,2,.01],
  ['lampY','Y vertical (m)',-.32,-2,2,.01],
  ['lampZ','Z profundidad (m)',-.22,-2,2,.01],
  ['aimX','Objetivo X (m)',.12,-4,4,.01],
  ['aimY','Objetivo Y (m)',-.08,-4,4,.01],
  ['aimZ','Objetivo Z (m)',-8,-30,-.1,.1]
 ]],
 ['Pasos',[
  ['stepWalkInterval','Intervalo al caminar (s)',.55,.2,1.5,.01],
  ['stepRunInterval','Intervalo al correr (s)',.32,.15,1,.01],
  ['stepPitchVariation','Variación de tono (%)',5,0,20,1],
  ['stepIntervalVariation','Variación de intervalo (%)',5,0,20,1],
  ['stepVolume','Volumen (0–1)',.7,0,1,.05]
 ]],
 ['Linterna',[
  ['lampStartOwned','Empezar con linterna (equipada)',false],
  ['on','Encendida al equiparla por primera vez',true],
  ['battery','Batería inicial (%)',100,0,100,1],
  ['drain','Consumo (%/s)',.12,0,10,.01],
  ['power','Intensidad',35,0,500,1],
  ['range','Alcance (m)',18,1,100,1],
  ['cone','Apertura total (°)',55,5,150,1],
  ['flicker','Parpadeos (global)',true],
  ['flickerMin','Intervalo mínimo fallo (s)',2,.5,60,.5],
  ['flickerMax','Intervalo máximo fallo (s)',7,.5,120,.5],
  ['flickerDuration','Duración máxima fallo (s)',1.2,.1,5,.1]
 ]]
];
export function playerSettings(raw={}){
 const values={weapons:weaponList(raw?.weapons??raw?.weapon),steps:raw?.steps||{},start:raw?.start||'',lampItem:String(raw?.lampItem||'Linterna').trim()||'Linterna'};
 for(const [,fields] of sections)for(const [key,,def,min,max] of fields){
  const value=raw?.[key]??def;
  values[key]=typeof def==='boolean'?!!value:Number.isFinite(+value)?Math.max(min,Math.min(max,+value)):def;
 }
 values.crouchEye=Math.max(.3,Math.min(values.eye-.08,values.crouchEye));return values;
}
export function playerStart(objects,settings,arrival){
 const starts=objects.filter(d=>d.type==='Inicio');
 return (arrival&&starts.find(d=>d.arrival===arrival))||starts.find(d=>d.id===settings?.start)||starts[0];
}
export function inspectPlayer(el,data,raw,save,locate,chooseClip,sound,status,models=[]){
 const values=playerSettings(raw),starts=data.filter(d=>d.type==='Inicio');const note=document.createElement('small');note.textContent='Las propiedades del jugador se toman de la escena donde comienza la partida y se mantienen al atravesar portales. Cada escena conserva su punto de inicio.';el.append(note);
 function card(title){
  const group=document.createElement('section'),heading=document.createElement('b');
  group.className='matCard';heading.textContent=title;group.append(heading);el.append(group);return group;
 }
 function row(group,title,input){
  const label=document.createElement('label');label.textContent=title;label.append(input);group.append(label);
 }
 weaponsInspector(el,values.weapons,v=>{values.weapons=v;save({...values})},models);
 const spawn=card('Posición inicial'),select=document.createElement('select');
 select.add(new Option('Automático',''));
 for(const d of starts)select.add(new Option(d.name,d.id));
 select.value=starts.some(d=>d.id===values.start)?values.start:'';
 row(spawn,'Inicio',select);
 const button=document.createElement('button');
 function refresh(){
  const target=playerStart(starts,values);
  button.textContent=target?'Localizar · '+target.name:'Colocar punto de inicio';
  button.onclick=()=>locate(target);
 }
 select.onchange=()=>{values.start=select.value;save({...values});refresh()};
 spawn.append(button);refresh();
 for(const [title,fields] of sections){
  const group=card(title);
  if(title==='Linterna'){const input=document.createElement('input');input.value=values.lampItem;input.onchange=()=>{values.lampItem=input.value.trim()||'Linterna';input.value=values.lampItem;save({...values})};row(group,'ID / nombre de inventario de linterna',input);const help=document.createElement('small');help.textContent='La linterna siempre requiere posesión y equipamiento. Recoge un Objeto con este ID o añádelo mediante lógica; selecciónalo en el inventario para equiparlo. Solo se entrega al comenzar una partida si activas «Empezar con linterna».';group.append(help)}
  for(const [key,name,def,min,max,step] of fields){
   const input=document.createElement('input');input.dataset.player=key;
   if(typeof def==='boolean'){input.type='checkbox';input.checked=values[key]}
   else Object.assign(input,{type:'number',min,max,step,value:values[key]});
   input.onchange=()=>{
    if(input.type==='checkbox')values[key]=input.checked;
    else{
     if(Number.isFinite(input.valueAsNumber))values[key]=Math.max(min,Math.min(max,input.valueAsNumber));
     input.value=values[key];
    }
    save({...values});
   };
   row(group,name,input);
  }
  if(title==='Pasos')stepEditor(group,values,save,chooseClip,sound,status);
 }
}
