// Lightweight CPU/frame profiler. CPU render submission is not GPU execution time.
export function createProfiler(renderer,label){
 const panel=document.createElement('div'),button=document.createElement('button'),out=document.createElement('pre');
 panel.style.cssText='position:fixed;left:8px;top:76px;z-index:9998;max-width:min(340px,46vw);color:#eee;font:12px monospace;pointer-events:none';
 button.textContent='Profiler';button.style.cssText='position:static;pointer-events:auto;background:#222;color:white;border:1px solid #777;border-radius:5px;padding:7px;touch-action:manipulation';
 out.style.cssText='background:#111e;padding:10px;margin:4px 0;white-space:pre-wrap;overflow-wrap:anywhere;max-height:65vh;overflow:auto;pointer-events:auto';out.hidden=true;panel.append(button,out);document.body.append(panel);
 let active=false,previous=0,start=0,last=0,frames=[],totals={},marks={},count=0;
 function reset(){frames=[];totals={};marks={};count=0;previous=0;last=performance.now()}
 button.onclick=()=>{active=!active;out.hidden=!active;reset()};
 return {begin(now){if(!active)return;if(previous&&now>previous)frames.push(now-previous);previous=now;start=performance.now();marks={}},mark(name){if(!active)return;const now=performance.now();totals[name]=(totals[name]||0)+now-start;start=now},end(){if(!active)return;count++;const now=performance.now();if(now-last<1000)return;const sorted=frames.slice().sort((a,b)=>a-b),avg=frames.reduce((a,b)=>a+b,0)/Math.max(1,frames.length),p95=sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]||0;const info=renderer.info||{},r=info.render||{},m=info.memory||{};out.textContent=label+' | CPU / frame\n'+(avg? (1000/avg).toFixed(1):'—')+' FPS | '+avg.toFixed(2)+' ms | P95 '+p95.toFixed(2)+' ms\n'+Object.entries(totals).map(([k,v])=>k+': '+(v/Math.max(1,count)).toFixed(2)+' ms').join('\n')+'\nDraw calls: '+(r.drawCalls??r.calls??'—')+' | Tri: '+(r.triangles??'—')+'\nGeometrías: '+(m.geometries??'—')+' | Texturas: '+(m.textures??'—')+'\nGPU: no medida (envío CPU ≠ GPU)';frames=[];totals={};count=0;last=now}}
}
