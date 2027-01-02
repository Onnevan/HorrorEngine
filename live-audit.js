// Live comparisons keep simulation and animation running. GPU queue callbacks
// measure host-observed completion latency, not raw GPU execution time.
export function liveAudit(host,create,dirty,ipad,context){
 const key='he.game.cloth.v1';
 let enabled=true;
 try{enabled=localStorage.getItem(key)!=='off'}catch{}
 let runtime=null,run=null,report=null;
 const box=document.createElement('section'),label=document.createElement('label'),toggle=document.createElement('input'),test=document.createElement('button'),download=document.createElement('button'),info=document.createElement('small');
 toggle.type='checkbox';toggle.checked=enabled;
 label.append(toggle,' Simulación de telas');
 test.textContent='Auditoría en vivo';download.textContent='Descargar auditoría';download.hidden=true;
 info.style.cssText='display:block;white-space:pre-line;line-height:1.45';
 box.append(label,test,info,download);host.prepend(box);
 function apply(on){
  if(on===!!runtime)return;
  if(on)runtime=create();
  else{runtime?.dispose();runtime=null}
  dirty();
 }
 function summary(){info.textContent=runtime?'Telas activas: '+runtime.count:'Telas desactivadas'}
 apply(enabled);summary();
 toggle.onchange=()=>{
  enabled=toggle.checked;apply(enabled);summary();
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
 };
 function stop(done=false){
  if(!run)return;
  if(done){report={...run.context,rows:run.rows};download.hidden=false}
  run=null;apply(enabled);toggle.checked=enabled;toggle.disabled=false;test.textContent='Auditoría en vivo';
  if(done)info.textContent=report.rows.map(r=>r.name+' · '+r.fps+' FPS').join('\n');else summary()
 }
 function next(){
  const item=run.cases[run.rows.length];
  if(!item){stop(true);return}
  run.item=item;apply(item.cloth);toggle.checked=item.cloth;run.start=null;run.prev=null;run.samples=[];
  info.textContent=(run.rows.length+1)+'/'+run.cases.length+' · '+item.name+'\nMantén la cámara quieta.'
 }
 test.onclick=()=>{
  if(run){stop();return}
  if(!window.heGameStarted)return;
  const base={name:'Referencia',cloth:enabled,limit:ipad?1:2,stagger:true};
  const cases=[base,{...base,name:enabled?'Sin telas':'Con telas',cloth:!enabled}];
  if(!ipad)cases.push({...base,name:'Cola de 1',limit:1});
  cases.push({...base,name:'Sin reparto de sombras',stagger:false},{...base,name:'Referencia final'});
  run={cases,rows:[],context:context()};toggle.disabled=true;test.textContent='Cancelar auditoría';download.hidden=true;next()
 };
 download.onclick=()=>{
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.href=url;a.download='HorrorEngine-auditoria.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 };
 const cancel=()=>stop();
 document.addEventListener('visibilitychange',cancel);
 return {
  get count(){return runtime?.count??0},get enabled(){return !!runtime},get testing(){return !!run},
  get limit(){return run?.item.limit},get stagger(){return run?.item.stagger},
  tick(dt,p){runtime?.tick(dt,p)},cancel,
  dispose(){document.removeEventListener('visibilitychange',cancel);run=null;runtime?.dispose();runtime=null},
  sample(now,marks,skipped,queueMs){
   if(!run)return;
   run.start??=now;
   if(now-run.start<1000)return;
   if(run.prev)run.samples.push({frame:now-run.prev,skipped,queueMs,...marks});
   run.prev=now;
   if(now-run.start<4500||!run.samples.length)return;
   const samples=run.samples,stats={};
   for(const k of new Set(samples.flatMap(row=>Object.keys(row)))){
    const values=samples.map(s=>s[k]).filter(Number.isFinite).sort((a,b)=>a-b);
    if(!values.length)continue;
    const sum=values.reduce((a,b)=>a+b,0);
    stats[k]={mean:+(sum/values.length).toFixed(3),p95:values[Math.ceil(.95*values.length)-1],max:values.at(-1)}
   }
   run.rows.push({...run.item,meshes:runtime?.count??0,frames:samples.length,fps:+(1000/stats.frame.mean).toFixed(1),skipped:samples.reduce((n,s)=>n+s.skipped,0),stats,settings:context()});next()
  }
 }
}
