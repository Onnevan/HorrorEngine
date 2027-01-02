export function startupProfiler(){
 const start=performance.now(),phases=[],models=[];let last=start,finished=false;
 const panel=document.createElement('div');
 panel.id='he-arrival';
 panel.innerHTML=`<style>
 #he-arrival{position:fixed;inset:0;z-index:10000;display:flex;align-items:flex-end;background:radial-gradient(ellipse at 68% 28%,#48615f,transparent 55%),linear-gradient(120deg,#090f13,#19282b);color:#f2eee3;font:14px system-ui;isolation:isolate;overflow:hidden}
 #he-arrival:before,#he-arrival:after{content:"";position:absolute;inset:0;z-index:-1;background:var(--art,none) center/cover no-repeat}
 #he-arrival:after{background:linear-gradient(0deg,#05090dfc,rgba(6,10,14,.68) 27%,transparent 78%),radial-gradient(ellipse,transparent 35%,#03060788)}
 #he-arrival section{margin:0 8vw max(8vh,env(safe-area-inset-bottom));width:84vw;text-align:left}
 #he-arrival small{display:flex;align-items:center;gap:14px;letter-spacing:.33em;color:#b8dcd4;font:600 11px system-ui;letter-spacing:.32em}
 #he-arrival small:before{content:"";width:10px;height:10px;border:1px solid;transform:rotate(45deg);box-shadow:0 0 16px #91e2d655}
 #he-arrival h1{font:normal clamp(30px,5vw,76px)/1.12 Georgia,serif;color:inherit;letter-spacing:.025em;margin:16px 0 4vh;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 #he-arrival footer{display:flex;justify-content:space-between;gap:12px;align-items:center;font-variant-numeric:tabular-nums}
 #he-arrival progress{display:block;width:100%;height:3px;appearance:none;border:0;margin:13px 0 0;background:#ffffff30;accent-color:#a6dace}
 #he-arrival progress::-webkit-progress-bar{background:transparent}
 #he-arrival progress::-webkit-progress-value{background:#a6dace;transition:width .18s}
 </style><section><small>CARGANDO</small><h1>HorrorEngine</h1><footer role="status"><span></span><span></span></footer><progress max="1"></progress></section>`;
 document.body.append(panel);
 const [label,detail]=panel.querySelectorAll('span'),bar=panel.querySelector('progress');
 function configure(name,art){
  panel.querySelector('h1').textContent=name||'HorrorEngine';
  if(/^data:image\/(webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(art))panel.style.setProperty('--art','url("'+art+'")');
 }
 function stage(name,done,total){
  label.textContent=name;
  if(total){bar.value=done/total;detail.textContent=done+' / '+total}
  else{bar.removeAttribute('value');detail.textContent=((performance.now()-start)/1000).toFixed(1)+' s'}
 }
 function mark(name){const now=performance.now();phases.push({name,ms:Math.round(now-last)});last=now}
 stage('Inicializando motor');
 return {configure,stage,mark,model(src,ms,ok){models.push({name:src.startsWith('data:')?'Recurso integrado':src.split('/').pop().slice(0,120),ms:Math.round(ms),ok})},progress(done,total){stage('Precarga de modelos',done,total)},finish(scene,ok=true){if(finished)return;finished=true;mark('Primer fotograma · CPU');const report={scene,ok,totalMs:Math.round(performance.now()),moduleWaitMs:Math.round(start),phases,models:models.sort((a,b)=>b.ms-a.ms)};window.heStartupReport=report;try{sessionStorage.setItem('he-startup-report',JSON.stringify(report))}catch{}console.table(phases);console.table(models);panel.remove();const button=document.createElement('button');button.textContent='Informe de carga · '+(report.totalMs/1000).toFixed(1)+' s';button.style.position='static';button.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='HorrorEngine-carga.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};document.getElementById('graphics')?.prepend(button)}}
}