import {sampleKeys} from './keyframes.js?v=516';
const channels=['x','y','z','rx','ry','rz','sx','sy','sz'];
export function graphEditor(host,api){
const el=(tag,txt,p)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;p.append(n);return n};
const bar=el('div','',host);bar.className='tlBar';const channel=el('select','',bar);for(const n of channels){const o=el('option',({x:'Posición X',y:'Posición Y',z:'Posición Z',rx:'Rotación X',ry:'Rotación Y',rz:'Rotación Z',sx:'Escala X',sy:'Escala Y',sz:'Escala Z'})[n],channel);o.value=n}channel.value=api.channel||'x';
const ease=el('select','',bar);for(const [v,t] of [['linear','Lineal'],['smooth','Suave'],['step','Constante'],['bezier','Bézier']]){const o=el('option',t,ease);o.value=v}
const hint=el('span','Selecciona un punto; la interpolación afecta al tramo que llega a él.',bar);
const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 640 230');svg.style.cssText='width:100%;height:230px;background:#151c24;touch-action:none;border-radius:6px';host.append(svg);
let selected=api.selected(),drag=null,range=null;const val=(k,n)=>k[n]??(n.startsWith('s')?1:0);
function node(tag,attrs,txt){const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt)e.textContent=txt;svg.append(e);return e}
function draw(){svg.replaceChildren();const n=channel.value,keys=[...api.keys].sort((a,b)=>a.t-b.t);if(!keys.length)return;const end=Math.max(1,...keys.map(k=>k.t));const values=keys.flatMap(k=>[val(k,n),...Object.values(k.curves?.[n]||{}).filter(v=>typeof v==='number')]);let lo=Math.min(...values),hi=Math.max(...values);const pad=Math.max(.2,(hi-lo)*.15);lo-=pad;hi+=pad;if(drag&&range){({end:range.end,lo,hi}=range)}else range={end,lo,hi};const X=t=>48+t/range.end*574,Y=v=>202-(v-lo)/(hi-lo)*184;
for(let i=0;i<=5;i++){const t=range.end*i/5,v=lo+(hi-lo)*i/5;node('line',{x1:X(t),x2:X(t),y1:18,y2:202,stroke:'#35414d'});node('line',{x1:48,x2:622,y1:Y(v),y2:Y(v),stroke:'#35414d'});node('text',{x:X(t),y:220,fill:'#aeb9c4','font-size':11,'text-anchor':'middle'},t.toFixed(1)+'s');node('text',{x:42,y:Y(v)+4,fill:'#aeb9c4','font-size':10,'text-anchor':'end'},v.toFixed(2))}
const color=['#f17878','#78ce91','#79aaff'][channels.indexOf(n)%3];let path='';for(let i=0;i<=240;i++){const t=range.end*i/240;path+=(i?'L':'M')+X(t)+' '+Y(sampleKeys(keys,t)[n])+' '}node('path',{d:path,stroke:color,'stroke-width':2,fill:'none'});
node('line',{x1:X(api.time()),x2:X(api.time()),y1:18,y2:202,stroke:'#54d5c5','stroke-width':1});
function handle(x,y,k,kind){const e=node('circle',{cx:x,cy:y,r:kind==='key'?5:4,fill:k===selected?'#ffd27a':color,stroke:'#101820','stroke-width':1});e.style.cursor='grab';e.onpointerdown=ev=>{ev.stopPropagation();api.pause();selected=k;api.select(k);api.checkpoint();drag={k,kind,n,range:{...range}};svg.setPointerCapture(ev.pointerId);draw()}}
for(let i=0;i<keys.length;i++){const k=keys[i];handle(X(k.t),Y(val(k,n)),k,'key');const a=keys[i-1],c=k.curves?.[n];if(a&&k===selected&&c?.ease==='bezier'){const dt=(k.t-a.t)/3;for(const [t,v,kind,anchor] of [[a.t+dt,c.out??val(a,n),'out',a],[k.t-dt,c.in??val(k,n),'in',k]]){node('line',{x1:X(anchor.t),y1:Y(val(anchor,n)),x2:X(t),y2:Y(v),stroke:'#ffd27a','stroke-dasharray':'4 3'});handle(X(t),Y(v),k,kind)}}}
ease.disabled=!selected;ease.value=selected?.curves?.[n]?.ease||selected?.ease||'linear';
}
function point(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
svg.onpointerdown=e=>{if(drag||!range)return;const p=point(e);api.seek(Math.max(0,Math.min(range.end,(p.x-48)/574*range.end)));draw()};
svg.onpointermove=e=>{if(!drag)return;const p=point(e),{k,n,kind,range:r}=drag,v=r.lo+(202-p.y)/184*(r.hi-r.lo);if(kind==='key'){k[n]=Math.round(v*1000)/1000;k.t=Math.max(0,Math.round((p.x-48)/574*r.end*100)/100);api.seek(k.t)}else{k.curves[n][kind]=v;api.preview()}draw()};
svg.onpointerup=svg.onpointercancel=()=>{if(!drag)return;drag=null;api.changed();draw()};
channel.onchange=()=>{api.setChannel(channel.value);draw()};ease.onchange=()=>{if(!selected)return;api.checkpoint();const n=channel.value,keys=[...api.keys].sort((a,b)=>a.t-b.t),a=keys[keys.indexOf(selected)-1]||selected;selected.curves??={};selected.curves[n]={...selected.curves[n],ease:ease.value};if(ease.value==='bezier'){selected.curves[n].out??=val(a,n);selected.curves[n].in??=val(selected,n)}api.changed();draw()};draw();return {draw};
}