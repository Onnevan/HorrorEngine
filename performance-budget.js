// Soft budgets, not device limits. Memory covers model buffers and material textures.
const limits={mobile:[150,300000,512,2],standard:[350,1000000,1536,4],high:[800,3000000,4096,8]};
export function governor(initial=0){
 let last=0,start=0,n=0,slow=0,good=0,stage=initial,profile='';
 return {get stage(){return stage},sample(now,id,pressure){
  if(profile!==id){if(profile)stage=0;profile=id;last=0}
  const dt=now-last;last=now;
  if(!start||dt>200||dt<=0){start=now;slow=n=good=0;return stage}
  n++;if(dt>25)slow++;
  if(now-start>=1200){
   const avg=(now-start)/n;
   if(avg>22||slow/n>.18||pressure>1){stage=Math.min(3,stage+1);good=0}
   else if(avg<18&&slow/n<.05&&pressure<.7){if(++good>=9){stage=Math.max(0,stage-1);good=0}}
   else good=0;
   start=now;slow=n=0;
  }
  return stage;
 }};
}
export function inspectModels(roots,objects){
 const seen=new Set(),names=new Map(),top=[];
 for(const d of objects)names.set(d.id,d.name||d.type);
 let bytes=0;
 function add(a){const b=a?.array||a?.data?.array;if(b&&!seen.has(b)){seen.add(b);bytes+=b.byteLength}}
 for(const [id,root] of roots){
  let tris=0;
  const stack=[root];
  while(stack.length){
   const o=stack.pop();if(!o||seen.has(o))continue;seen.add(o);
   for(const c of o.children||[])stack.push(c);
   const g=o.geometry;if(!g)continue;
   tris+=Math.floor((g.index?.count??g.attributes.position?.count??0)/3)*(o.isInstancedMesh?o.count:1);
   if(!seen.has(g)){seen.add(g);add(g.index);for(const a of Object.values(g.attributes))add(a)}
   for(const m of [].concat(o.material||[])){
    if(!m||seen.has(m))continue;seen.add(m);
    for(const t of Object.values(m)){
     if(!t?.isTexture||seen.has(t))continue;seen.add(t);
     const img=t.image;
     if(t.isCompressedTexture){for(const mip of t.mipmaps||[])bytes+=mip.data?.byteLength||0}
     else bytes+=(img?.width||0)*(img?.height||0)*4*(t.generateMipmaps?4/3:1);
    }
   }
  }
  if(tris)top.push([names.get(id)||id,tris]);
 }
 return {mb:Math.round(bytes/1048576),top:top.sort((a,b)=>b[1]-a[1]).slice(0,4)};
}
export function monitor(parent,editor=false){
 const panel=document.createElement('details'),head=document.createElement('summary'),out=document.createElement('div');
 panel.style.cssText='max-width:100%;overflow-wrap:anywhere;padding:6px;grid-column:1/-1';out.style.whiteSpace='pre-line';
 head.textContent='Rendimiento';panel.append(head,out);parent.append(panel);
 let stamp=-Infinity,scan=-Infinity,mem={mb:0,top:[]},pressure=0,count=0;
 return (now,renderer,roots,objects,id,stage=0,extra='')=>{
  if(editor&&!panel.open)return 0;
  count++;if(now-stamp<800)return pressure;
  const ms=(now-stamp)/count;stamp=now;count=0;
  if(now-scan>5000){mem=inspectModels(roots,objects);scan=now}
  const r=renderer.info?.render||{},calls=r.drawCalls??r.calls??0,tris=r.triangles||0;
  const [a,b,c]=limits[id]||limits.standard;
  pressure=Math.max(calls/a,tris/b,mem.mb/c);
  head.textContent='Rendimiento · '+Math.round(pressure*100)+' % del presupuesto'+(editor?'':' · ajuste '+stage+'/3');
  head.style.color=pressure>1?'#ff8b82':pressure>.7?'#ffc475':'#55ddcd';
  if(panel.open)out.textContent=['Perfil '+id+' · '+(Number.isFinite(ms)?ms.toFixed(1)+' ms':'…'),
   'Draw calls '+calls+' / '+a,'Triángulos '+tris+' / '+b,'Modelos ≈ '+mem.mb+' / '+c+' MB',
   'Cajas guardadas '+objects.reduce((n,d)=>n+(d.proxyBake?.boxes?.length||0)/6,0),extra,
   'Más triángulos por objeto',...mem.top.map(([name,t])=>name+' · '+t)].filter(Boolean).join('\n');
  return pressure;
 };
}
export function adaptiveUI(parent,renderer,roots,objects,getProfile,auto,apply){
 const read=monitor(parent),control=document.createElement('input'),label=document.createElement('label');
 control.type='checkbox';control.checked=auto;label.append(control,' Calidad adaptativa');parent.append(label);
 let gov=governor(),level=0,base=renderer.getPixelRatio();
 function change(n,live=false){level=n;
  // Avoid reallocating in-flight targets during automatic quality changes.
  if(live){apply(n,true);return}
  const scale=Math.min(base,Math.max(.5,base-[0,0,.125,.25][n]));
  if(renderer.getPixelRatio()!==scale)renderer.setPixelRatio(scale);
  apply(n);
 }
 control.onchange=()=>{gov=governor();change(0)};
 return {prepare(){
   if(!control.checked)return;
   const id=getProfile(),mem=inspectModels(roots,objects),ratio=mem.mb/(limits[id]||limits.standard)[2];
   const pixels=innerWidth*innerHeight*base*base;
   const initial=ratio>1?3:ratio>.8||id==='mobile'&&pixels>1500000?2:id==='mobile'?1:0;
   if(initial){gov=governor(initial);change(initial)}
  },get level(){return level},get lights(){return control.checked?Math.max(2,(limits[getProfile()]||limits.standard)[3]-(level===3?1:0)):Infinity},
 reset(enabled=control.checked){control.checked=enabled;gov=governor();base=renderer.getPixelRatio();change(0)},
 tick(now,extra,paused){
  if(paused)return;
  const id=getProfile(),p=read(now,renderer,roots,objects,id,level,extra);
  if(!control.checked||document.hidden)return;
  // On desktop use measured frame time; triangle counts alone are not GPU timing.
  const next=gov.sample(now,id,navigator.maxTouchPoints>0?p:0);
  if(next!==level)change(next,true);
 }};
}