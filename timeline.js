// Timeline editor: lossless mapping of action lists to timed events.
export function createTimeline(host,api){
let playing=false,raf=0,time=0,ruleIndex=0,branch='yes',owner=null;
const el=(tag,txt,parent)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(parent)parent.append(n);return n};
const stop=()=>{playing=false;cancelAnimationFrame(raf)};
function render(){
stop();host.replaceChildren();const d=api.selected();if(!d||!d.logic?.length){el('p','Selecciona un objeto con reglas de lógica.',host);return}
if(owner!==d.id){owner=d.id;ruleIndex=0;branch='yes';time=0}ruleIndex=Math.min(ruleIndex,d.logic.length-1);
const rule=d.logic[ruleIndex],list=rule[branch]??=[];let cursor=0;const clips=[];for(const a of list){if(a.type==='wait')cursor+=Math.max(0,Math.min(60,Number(a.value)||0));else clips.push({at:cursor,a})}
let duration=Math.max(10,Math.ceil(cursor+2));const bar=el('div',null,host);bar.className='tlBar';
function select(options,value,fn){const n=el('select',null,bar);for(const [v,t] of options){const o=el('option',t,n);o.value=v}n.value=value;n.onchange=()=>{fn(n.value);render()};return n}
select(d.logic.map((r,i)=>[i,(i+1)+' · '+r.event]),ruleIndex,v=>{ruleIndex=Number(v);time=0});select([['yes','Si se cumple'],['no','Si no se cumple']],branch,v=>{branch=v;time=0});
function button(t,fn){const b=el('button',t,bar);b.onclick=fn;return b}
const play=button('▶ Simular',()=>{if(playing){stop();play.textContent='▶ Simular';return}if(time>=duration)time=0;playing=true;play.textContent='Ⅱ Pausa';const start=performance.now()-time*1000;function frame(n){if(!playing)return;time=Math.min(duration,(n-start)/1000);update();if(time>=duration){stop();play.textContent='▶ Simular'}else raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame)});
button('■ Reiniciar',()=>{stop();time=0;play.textContent='▶ Simular';update()});
const stamp=el('span','',bar);const scrub=el('input',null,bar);scrub.type='range';scrub.min=0;scrub.max=duration;scrub.step=.05;scrub.oninput=()=>{stop();play.textContent='▶ Simular';time=Number(scrub.value);update()};
const add=select(Object.entries(api.actions).filter(([k])=>k!=='wait'), 'message',()=>{});button('+ Evento',()=>{api.checkpoint();clips.push({at:time,a:{type:add.value,target:'',value:''}});commit()});
function commit(){clips.sort((a,b)=>a.at-b.at);const next=[];let t=0;for(const c of clips){let gap=Math.max(0,c.at-t);while(gap>.0001){const n=Math.min(60,gap);next.push({type:'wait',value:String(Math.round(n*1000)/1000)});gap-=n}next.push(c.a);t=c.at}let tail=Math.max(0,cursor-t);while(tail>.0001){const n=Math.min(60,tail);next.push({type:'wait',value:String(Math.round(n*1000)/1000)});tail-=n}rule[branch]=next;api.changed();render()}
const ruler=el('div',null,host);ruler.className='tlRuler';for(let i=0;i<=10;i++){const tick=el('span',(duration*i/10).toFixed(1)+'s',ruler);tick.style.left=(i*10)+'%'}
const rows=el('div',null,host);rows.className='tlRows';const marks=[];
for(const c of clips){const row=el('div',null,rows);row.className='tlRow';const label=el('span',api.actions[c.a.type]||c.a.type,row);label.title=c.a.value||'';const track=el('div',null,row);track.className='tlTrack';const marker=el('button','◆',track);marker.className='tlClip';marker.style.left=(c.at/duration*100)+'%';marker.title='Arrastrar evento';marks.push([marker,c]);let drag=null;marker.onpointerdown=e=>{stop();drag={x:e.clientX,at:c.at};marker.setPointerCapture(e.pointerId);e.preventDefault()};marker.onpointermove=e=>{if(!drag)return;const at=Math.max(0,Math.min(duration,drag.at+(e.clientX-drag.x)/Math.max(1,track.clientWidth)*duration));marker.style.left=(at/duration*100)+'%';marker.dataset.at=String(at)};marker.onpointerup=()=>{if(!drag)return;drag=null;if(marker.dataset.at!==undefined){api.checkpoint();c.at=Math.round(Number(marker.dataset.at)*20)/20;commit()}};marker.onpointercancel=()=>{drag=null;marker.style.left=(c.at/duration*100)+'%'};const n=el('input',null,row);n.type='number';n.min=0;n.step=.1;n.value=c.at;n.onchange=()=>{api.checkpoint();c.at=Math.max(0,Math.min(3600,Number(n.value)||0));commit()};const del=el('button','×',row);del.onclick=()=>{api.checkpoint();clips.splice(clips.indexOf(c),1);commit()}}
const log=el('div','',host);log.className='tlLog';function update(){stamp.textContent=time.toFixed(2)+' s';scrub.value=time;for(const [m,c] of marks)m.classList.toggle('active',c.at<=time);log.textContent='Simulación: '+(clips.filter(c=>c.at<=time).map(c=>api.actions[c.a.type]||c.a.type).join(' → ')||'Sin eventos')}time=Math.min(time,duration);update();
}
return {render,stop};
}
