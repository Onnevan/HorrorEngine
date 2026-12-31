// Local metres. One non-indexed mesh per fixture, flat normals and metric UVs.
const tau=2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function count(d){return clamp(Math.round(d.stepCount??Math.ceil(d.rise/.18)),d.flight==='Caracol'?8:2,96)}
export function furniture(d){return ['Mesa','Silla','Armario','Cama'].includes(d.type)&&d.furnishing!=='Bloque'}
export function stairY(d,u,v,radius){
 if(d.flight!=='Caracol')return d.base+d.rise*clamp(u/d.w+.5,0,1);
 const x=2*u/d.w,z=2*v/d.depth,r=Math.hypot(x,z);
 const landing=x>0&&Math.abs(z)<=Math.sin(tau/count(d))&&x<=1+2*radius/d.w;
 if(r<.13||!landing&&r>1+2*radius/Math.max(d.w,d.depth))return NaN;
 return d.base+d.rise*((Math.atan2(z,x)+tau)%tau)/tau;
}
export function fixture(T,d){
 const W=d.w,D=d.depth,H=d.type==='Escalera'?d.rise:d.h;
 const pos=[],uv=[],wear=({Usado:.45,Envejecido:1})[d.patina]||0;
 let seed=73;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5);
 function face(a,b,c,e){
  const u=b.map((x,i)=>x-a[i]),v=e.map((x,i)=>x-a[i]);
  const len=Math.hypot(...u)||1,axis=u.map(x=>x/len);
  const dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0);
  const t=dot(axis,v),up=v.map((x,i)=>x-axis[i]*t),h=Math.hypot(...up)||1;
  for(const p of [a,b,c,a,c,e]){pos.push(p[0],p[1]-H/2,p[2]);uv.push(dot(p,axis),dot(p,up)/h)}
 }
 // Footprint winds from -X,-Z towards +X,-Z. Slightly nick exposed edges.
 function prism(points,y,height,age=true){
  const a=points.map(([x,z,dy=0])=>[x,y+dy,z]);
  const b=a.map(([x,l,z])=>{const k=age?wear*Math.min(.024,height*.2):0;return [x+k*rand(),l+height-Math.abs(rand())*k,z+k*rand()]});
  face(a[0],a[1],a[2],a[3]);face(b[3],b[2],b[1],b[0]);
  for(let i=0;i<4;i++){const j=(i+1)%4;face(a[j],a[i],b[i],b[j])}
 }
 function box(x,y,z,w,h,l,dy=0){
  const a=x-w/2,b=x+w/2,c=z-l/2,e=z+l/2;
  prism([[a,c],[b,c,dy],[b,e,dy],[a,e]],y,h)
 }
 const sides=[-1,1],p=Math.min(.065,W*.1,D*.12,H*.1);
 function legs(y){for(const i of sides)for(const j of sides)box(i*(W-p)/2,0,j*(D-p)/2,p,y,p)}
 function boards(y,l,n){
  for(let i=0;i<n;i++)box(0,y,D*((i+.5)/n-.5),W,l,D/n*(n===1?1:.985))
 }
 if(d.type==='Escalera'){
  const n=count(d),rise=H/n,run=W/n,spiral=d.flight==='Caracol',solid=!spiral&&(!d.flight||d.flight==='Sólida');
  const thickness=Math.min(rise*.95,clamp(d.treadSize??.06,.015,.25));
  const rail=clamp(d.railHeight??.9,.4,1.5),post=Math.min(.045,D*.05,run*.45);
  const polar=(i,r)=>[W/2*r*Math.cos(tau*i/n),D/2*r*Math.sin(tau*i/n)];
  if(spiral)box(0,0,0,W*.12,H,D*.12);
  if(d.flight==='Con soporte')for(const s of sides)box(0,0,s*D*.34,W,Math.min(rise,.12),D*.09,H-thickness);
  for(let i=0;i<n;i++){
   const top=(i+1)*rise,x=-W/2+i*run,t=solid?top:thickness;
   const lip=d.tread==='Con vuelo'&&i>0?.12:0;
   if(spiral){
    const outer=j=>{
     const [x,z]=polar(j,1);
     return i===0||i===n-1?[W/2,z]:[x,z]
    };
    prism([polar(i-lip,.1),outer(i-lip),outer(i+1),polar(i+1,.1)],top-t,t);
   }else{
    box(x+run/2,top-t,0,run,t,D);
    if(lip)box(x-run*lip/2,top-thickness,0,run*lip,thickness,D);
   }
   if(d.tread==='Antideslizante')for(const a of [.12,.22]){
    if(spiral)prism([polar(i+a,.22),polar(i+a,.93),polar(i+a+.035,.93),polar(i+a+.035,.22)],top,.005,false);
    else box(x+run*a,top,0,run*.035,.005,D)
   }
   if(d.railing&&(!spiral||i>0&&i<n-1))for(const s of spiral?[1]:sides){
    const [a,b]=spiral?polar(i,.96):[x,s*(D-post)/2];
    box(a,top-rise,b,post,rail+rise,post);
    if(spiral)prism([polar(i,.93),polar(i,.99),[...polar(i+1,.99),rise],[...polar(i+1,.93),rise]],top-rise+rail,post);
    else box(x+run/2,top-rise+rail,b,run,post,post,rise);
    if(i===n-1&&!spiral)box(W/2-post/2,H,b,post,rail,post)
   }
  }
 }else if(d.type==='Mesa'){
  const t=Math.min(H*.3,clamp(d.topSize??.06,.015,.2));
  boards(H-t,t,clamp(d.boardCount??1,1,16));
  if(d.furnishing==='Pedestal'){box(0,0,0,W*.65,p,D*.7);box(0,p,0,W*.18,H-t-p,D*.24)}
  else legs(H-t)
 }else if(d.type==='Silla'){
  const y=H*(d.seatRatio??.5);legs(y-p);box(0,y-p,0,W,p,D);
  for(const s of sides){
   box(s*(W-p)/2,y,-(D-p)/2,p,H-y,p);
   if(d.armrests){box(s*(W-p)/2,y,D*.32,p,(H-y)*.42,p);box(s*(W-p)/2,y+(H-y)*.42,0,p,p,D*.9)}
  }
  const n=clamp(d.backBars??3,1,8);
  for(let i=0;i<n;i++)box(0,H-(i+1)*(H-y)*.65/n,-(D-p)/2,W-2*p,(H-y)*.53/n,p)
 }else if(d.type==='Armario'){
  for(const s of sides)box(s*(W-p)/2,0,0,p,H,D);
  box(0,0,-(D-p)/2,W-2*p,H,p);
  const n=clamp(d.shelves??3,0,12),m=clamp(d.panels??2,0,6);
  for(let i=0;i<=n+1;i++)box(0,i*(H-p)/(n+1),0,W-2*p,p,D-2*p);
  for(let i=0;i<m;i++){
   const w=(W-2*p)/m,x=(i+.5-m/2)*w;
   box(x,0,(D-p)/2,w*.98,H,p);
   box(x+(i%2?-1:1)*w*.36,H*.47,D/2+p*.25,Math.min(w*.1,p*.6),H*.06,p*.5)
  }
 }else if(d.type==='Cama'){
  legs(H*.3);boards(H*.3,H*.1,clamp(d.slats??12,4,32));
  box(0,H*.4,p*.5,W*.97,H*.18,D-p);
  box(0,0,-(D-p)/2,W,H,p);
  if(d.footboard)box(0,0,(D-p)/2,W,H*.68,p);
  for(let i=0;i<clamp(d.pillows??1,0,2);i++){const m=d.pillows??1;box(W*((i+.5)/m-.5),H*.58,-D*.32,W*.82/m,H*.09,D*.2)}
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
export function fixturePanel(el,d,change){
 const stair=d.type==='Escalera';
 if(!stair&&!['Mesa','Silla','Armario','Cama'].includes(d.type))return;
 const panel=document.createElement('details');panel.open=true;
 const title=document.createElement('summary');title.textContent='Diseño · '+d.type;panel.append(title);el.append(panel);
 function field(k,name,value,list,min,max,step=1){
  const l=document.createElement('label'),i=document.createElement(list?'select':'input');l.textContent=name;
  if(list)for(const v of list)i.add(new Option(v,v));
  else if(typeof value==='boolean')i.type='checkbox';
  else Object.assign(i,{type:'number',min,max,step});
  if(i.type==='checkbox')i.checked=d[k]??value;else i.value=d[k]??value;
  i.onchange=()=>{
   if(i.type==='number'&&!Number.isFinite(i.valueAsNumber)){i.value=d[k]??value;return}
   const v=list?i.value:i.type==='checkbox'?i.checked:clamp(step===1?Math.round(+i.value):+i.value,min,max);
   const patch={[k]:v};
   if(k==='flight'&&v==='Caracol'){
    patch.depth=d.w;patch.stepCount=count({...d,flight:v})
   }
   change(patch)
  };l.append(i);panel.append(l)
 }
 if(stair){
  field('flight','Estructura','Sólida',['Sólida','Volada','Con soporte','Caracol']);
  field('stepCount','Peldaños',count(d),null,d.flight==='Caracol'?8:2,96);
  field('tread','Huella','Lisa',['Lisa','Con vuelo','Antideslizante']);
  if(d.flight&&d.flight!=='Sólida'||d.tread==='Con vuelo')field('treadSize','Grosor (m)',.06,null,.015,.25,.005);
  field('railing','Barandilla',false);
  if(d.railing)field('railHeight','Pasamanos (m)',.9,null,.4,1.5,.05);
 }else if(d.type==='Mesa'){
  field('furnishing','Base','Patas',['Patas','Pedestal','Bloque']);
  if(!furniture(d))return;
  field('boardCount','Tablas',1,null,1,16);field('topSize','Grosor (m)',.06,null,.015,.2,.005)
 }else if(d.type==='Silla'){
  field('seatRatio','Altura relativa del asiento',.5,null,.3,.7,.01);
  field('backBars','Travesaños',3,null,1,8);field('armrests','Reposabrazos',false)
 }else if(d.type==='Armario'){
  field('panels','Puertas (0 abierto)',2,null,0,6);field('shelves','Baldas',3,null,0,12)
 }else{
  field('slats','Lamas',12,null,4,32);field('footboard','Piecero',false);field('pillows','Almohadas',1,null,0,2)
 }
 field('patina','Estado','Nuevo',['Nuevo','Usado','Envejecido'])
}
