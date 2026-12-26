// Runtime-only A/B benchmark. No scene or project persistence.
const round=n=>Number.isFinite(n)?Number(n.toFixed(3)):null;
function stats(values){
 if(!values.length)return null;
 const sorted=[...values].sort((a,b)=>a-b),avg=values.reduce((a,b)=>a+b,0)/values.length;
 const q=p=>sorted[Math.max(0,Math.ceil(sorted.length*p)-1)];
 return {samples:values.length,mean:round(avg),median:round(q(.5)),p95:round(q(.95)),p99:round(q(.99))};
}
export function createBenchmark({renderer,profiler,read,apply,freeze,sceneInfo,failed}){
 const panel=document.createElement('div'),button=document.createElement('button'),download=document.createElement('button'),status=document.createElement('pre'),suite=document.createElement('select');
 panel.style.cssText='pointer-events:auto;background:#111e;padding:5px;margin-top:4px';
 for(const b of [button,download])b.style.cssText='position:static;background:#262a30;color:white;padding:7px;border:1px solid #777;border-radius:4px';
 button.textContent='Benchmark A/B';download.textContent='Exportar JSON';download.disabled=true;
 status.style.cssText='margin:5px 0;white-space:pre-wrap;font:12px monospace';status.textContent='Congela la escena. Cambios sólo de prueba.';
 suite.style.cssText='position:static;background:#262a30;color:white;padding:5px;width:100%;margin-bottom:4px';suite.add(new Option('Auditoría completa (22)','all'));suite.add(new Option('SSR y recursos (8)','ssr'));panel.append(suite,button,download,status);profiler.mount(panel);
 let original=null,report=null,cases=[],index=0,since=0,previous=0,frame=[],cpu=[],gpu=[],calls=[],tris=[],textures=[],lastQuery=0,lastPaint=0,mode='idle',width=0,height=0,submitted=0;
 const warm=3000,duration=5000;
 const makeCases=s=>{
  const all={...s,gi:true,ssr:true,ssrScale:1,ssrQuality:.75,ssrDistance:12,screen:false,giRadius:4,slices:3,steps:12,pixelRatio:1,shadowMode:'full',safe:false,
   post:{...s.post,fog:true,fogMode:'volume',volumeShadows:true,bloom:true,dirt:true,auto:true,dust:true,giDenoise:true,giTemporal:true}};
  const test=(label,p={},post={})=>({label,settings:{...all,...p,post:{...all.post,...post}}});
  return [{label:'Configuración original',settings:s},test('Todos los efectos de prueba'),test('Sin SSGI',{gi:false}),test('GI pantalla',{screen:true,giRadius:2}),test('GI media (2×8)',{slices:2,steps:8}),test('GI baja (1×4)',{slices:1,steps:4}),test('Sin SSR',{ssr:false}),test('SSR 50% (sólo escala)',{ssrScale:.5}),test('SSR 25% (sólo escala)',{ssrScale:.25}),test('Sin niebla',{}, {fog:false}),test('Sin sombras volumétricas',{}, {volumeShadows:false}),test('Sin sombras dinámicas',{shadowMode:'off'}),test('Sin filtro GI',{}, {giDenoise:false,giTemporal:false}),test('GI bilateral únicamente',{}, {giTemporal:false}),test('Sin Bloom',{}, {bloom:false}),test('Sin Bloom ni Lens Dirt',{}, {bloom:false,dirt:false}),test('Sin autoexposición',{}, {auto:false}),test('Sin polvo',{}, {dust:false}),test('Render seguro',{safe:true}),test('Resolución interna 75%',{pixelRatio:.75}),test('Resolución interna 50%',{pixelRatio:.5}),test('Referencia repetida')];
 };
 function resetSample(){since=0;previous=0;frame=[];cpu=[];gpu=[];calls=[];tris=[];textures=[];lastQuery=profiler.gpuSample().sequence;lastPaint=0;submitted=0}
 function next(){apply(cases[index].settings);resetSample();status.textContent=(index+1)+'/'+cases.length+' · '+cases[index].label+' · calentando';}
 function restore(){if(original)apply(original)}
 function stop(reason,complete=false){
  try{restore()}catch(e){reason+=' | Error al restaurar: '+e.message;complete=false}
  report.completed=complete;report.stopReason=reason;suite.disabled=false;mode=complete?'done':'idle';if(!complete)freeze(false);button.textContent=complete?'Reanudar partida':'Benchmark A/B';download.disabled=!report.rows.length;status.textContent=reason+' · '+report.rows.length+'/'+cases.length+' pruebas. '+(complete?'Configuración restaurada; escena congelada.':'');
 }
 button.onclick=()=>{
  if(mode==='running'){stop('Cancelado');return}
  if(mode==='done'){freeze(false);mode='idle';button.textContent='Benchmark A/B';return}
  if(failed()||!renderer){status.textContent='Render no disponible.';return}
  if(!new URLSearchParams(location.search).has('gpuProfile')){status.textContent='Activa primero Medir GPU (reinicia) en el profiler.';return}
  try{
   original=read();cases=makeCases(original);if(suite.value==='ssr')cases=[cases[0],cases[1],cases[2],cases[6],cases[7],cases[8],cases[21],cases[0]];suite.disabled=true;index=0;mode='running';width=innerWidth;height=innerHeight;freeze(true);
   report={version:'0.61.67',timestamp:new Date().toISOString(),scene:sceneInfo(),warmupMs:warm,sampleMs:duration,viewport:{width,height},notes:['Medición con simulación congelada; configuración original conserva su modo de sombras; las variantes comparativas usan sombras completas salvo prueba sin sombras.','GPU: consultas asíncronas del renderer; una consulta puede incluir varios frames. No es tiempo GPU por efecto ni se suma al CPU.','La resolución SSR cambia sólo la escala, no la calidad ni distancia de los rayos.','Render seguro omite compositor; no elimina toda la geometría. Bloom y Lens Dirt comparten nodo.'],rows:[]};
   download.disabled=true;button.textContent='Cancelar benchmark';next();
  }catch(e){if(report)stop('Error: '+e.message);else{freeze(false);mode='idle';status.textContent='Error: '+e.message}}
 };
 download.onclick=()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='HorrorEngine-benchmark-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 return {tick(now,submitMs){
  if(mode!=='running')return;
  try{
   const issue=failed();if(issue){stop('Interrumpido por fallo de render: '+issue);return}
   if(innerWidth!==width||innerHeight!==height||document.hidden){stop('Interrumpido: cambió el viewport o la pestaña');return}
   if(!since)since=now;
   const elapsed=now-since;
   if(elapsed>=warm){
    if(previous&&now>previous)frame.push(now-previous);
    cpu.push(submitMs);submitted++;
    const info=renderer.info||{},r=info.render||{};
    if(Number.isFinite(r.drawCalls??r.calls))calls.push(r.drawCalls??r.calls);
    if(Number.isFinite(r.triangles))tris.push(r.triangles);
    if(Number.isFinite(info.memory?.textures))textures.push(info.memory.textures);
    const g=profiler.gpuSample();if(g.sequence!==lastQuery){lastQuery=g.sequence;if(Number.isFinite(g.value))gpu.push(g.value)}
    previous=now;
   }else{lastQuery=profiler.gpuSample().sequence;previous=0}
   if(now-lastPaint>500){lastPaint=now;status.textContent=(index+1)+'/'+cases.length+' · '+cases[index].label+' · '+(elapsed<warm?'calentando':'midiendo')+' '+Math.round(Math.min(100,elapsed/(warm+duration)*100))+'%'}
   if(elapsed<warm+duration)return;
   const fs=stats(frame),buffer=renderer.domElement;
   report.rows.push({name:cases[index].label,settings:cases[index].settings,buffer:{width:buffer.width,height:buffer.height},fps:fs?round(1000/fs.mean):null,frameMs:fs,cpuSubmitMs:stats(cpu),gpuQueryMs:stats(gpu),drawCalls:stats(calls),triangles:stats(tris),textures:stats(textures),frames:submitted});
   index++;if(index===cases.length)stop('Benchmark completo',true);else next();
  }catch(e){stop('Error: '+e.message)}
 }};
}
