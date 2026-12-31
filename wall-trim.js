// HorrorEngine · wall trim. Profile coordinates are [projection, height] in unit space.
import {arched,contour} from './opening-profiles.js?v=6589';
const styles={
 plain:['Recto',[[0,0],[1,0],[1,1],[0,1]]],
 plinth:['Zócalo clásico',[[0,0],[1,0],[1,.12],[.82,.15],[.82,.72],[.94,.76],[1,.82],[.96,.89],[.72,.94],[.6,1],[0,1]]],
 rail:['Guardasilla',[[0,0],[.45,0],[.45,.12],[.8,.22],[.96,.35],[1,.5],[.96,.65],[.8,.78],[.45,.88],[.45,1],[0,1]]],
 cornice:['Cornisa escalonada',[[0,0],[.22,0],[.22,.13],[.37,.13],[.37,.29],[.43,.44],[.55,.56],[.74,.65],[.88,.65],[.88,.78],[1,.78],[1,1],[0,1]]],
 ogee:['Cornisa de gola',[[0,0],[.12,0],[.12,.1],[.25,.1],[.25,.19],[.32,.21],[.41,.26],[.46,.34],[.5,.49],[.55,.61],[.64,.69],[.76,.73],[.88,.74],[.88,.84],[1,.84],[1,1],[0,1]]]
};
const defaults={base:{style:'plinth',height:.15,depth:.027,offset:0,material:'madera_roble'},mid:{style:'rail',height:.08,depth:.035,offset:1,material:'madera_roble'},top:{style:'cornice',height:.23,depth:.17,offset:0,material:'plaster'}};
const bands={base:'Zócalo',mid:'Moldura intermedia',top:'Cornisa'};
const bottom=(w,k,p)=>k==='top'?w.h-p.offset-p.height:p.offset;
const sides=p=>p.side==='both'?[1,-1]:[p.side==='back'?-1:1];
const axes=w=>{const a=(w.rot||0)*Math.PI/180;return [[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]]};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
export function spans(w,rows,y,h){
 const cuts=[];
 for(const d of rows){
  if(d.wallId!==w.id||!Number.isFinite(d.offset))continue;
  const low=y+w.y-w.h/2-d.y;
  if(low>=d.h/2-.0001||low+h<=-d.h/2+.0001)continue;
  let half=d.w/2;
  if(arched(d)){
   const arc=contour(d);
   if(low>arc[0][1]){
    const i=arc.findIndex(p=>p[1]>=low);
    if(i>0){const [x,a]=arc[i-1],[X,b]=arc[i];half=-(x+(X-x)*(low-a)/(b-a))}
   }
  }
  cuts.push([d.offset-half-.002,d.offset+half+.002]);
 }
 const out=[],right=w.w/2;let start=-right;
 for(const [a,b] of cuts.sort((a,b)=>a[0]-b[0])){
  if(a>start+.001)out.push([start,Math.min(right,a)]);
  start=Math.max(start,b);if(start>=right)break;
 }
 if(start<right-.001)out.push([start,right]);return out;
}
// Intersect offset wall faces at a common endpoint. Diagonal cuts share the
// same vertex positions on matching profiles, including external corners.
export function corner(w,rows,k,p,side,end){
 const [u,n]=axes(w),x=w.x+u[0]*end*w.w/2,z=w.z+u[1]*end*w.w/2;
 const straight=()=>0;
 if(p.miter===false)return straight;
 for(const v of rows){
  if(v.type!=='Pared'||v.id===w.id||(v.level||'base')!==(w.level||'base'))continue;
  const q=v.trim?.[k];if(!q||q.miter===false||p.style!==q.style||p.height!==q.height||p.depth!==q.depth)continue;
  if(p.style==='custom'&&JSON.stringify(p.points)!==JSON.stringify(q.points))continue;
  if(Math.abs(w.y-w.h/2+bottom(w,k,p)-v.y+v.h/2-bottom(v,k,q))>.002)continue;
  const [a,b]=axes(v),rel=[x-v.x,z-v.z],cross=dot(u,b);
  if(Math.abs(cross)<.25||Math.abs(dot(rel,b))>.005||Math.abs(Math.abs(dot(rel,a))-v.w/2)>.005)continue;
  const other=end*side*Math.sign(cross*dot(rel,a)*dot(n,a));
  if(!sides(q).includes(other))continue;
  const shift=t=>(other*(v.depth/2+t)-side*dot(n,b)*(w.depth/2+t))/cross;
  if(Math.max(Math.abs(shift(0)),Math.abs(shift(p.depth)))<w.w/2)return shift;
 }
 return straight;
}
export function trimGeometry(T,w,rows,k,p){
 const y=bottom(w,k,p),ranges=spans(w,rows,y,p.height);
 if(!ranges.length||y<-.00001||y+p.height>w.h+.00001)return null;
 const shape=p.style==='custom'?p.points:styles[p.style]?.[1];
 if(!shape?.length)return null;
 const pts=shape.map(([x,h])=>[x*p.depth,h*p.height]);
 const caps=T.ShapeUtils.triangulateShape(pts.map(([x,y])=>new T.Vector2(x,y)),[]);
 const pos=[],uv=[];
 for(const side of sides(p)){
  const L=corner(w,rows,k,p,side,-1),R=corner(w,rows,k,p,side,1);
  for(const [a,b] of ranges){
   const start=a===-w.w/2?L:()=>0,finish=b===w.w/2?R:()=>0;
   if(pts.some(([t])=>a+start(t)>=b+finish(t)))continue;
   const point=(i,right,dist)=>{
    const [t,h]=pts[i],x=right?b+finish(t):a+start(t);
    return [x,y+h-w.h/2,side*(w.depth/2+t),...(dist==null?[t,h]:[x+w.w/2,dist])];
   };
   function triangle(A,B,C){
    for(const v of side===1?[A,B,C]:[C,B,A]){pos.push(v[0],v[1],v[2]);uv.push(v[3],v[4])}
   }
   let dist=0;
   // The open back is flush against the wall, so no coincident rear face.
   for(let i=1;i<pts.length;i++){
    const length=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    const A=point(i-1,false,dist),B=point(i-1,true,dist);dist+=length;
    const C=point(i,true,dist),D=point(i,false,dist);
    triangle(A,B,C);triangle(A,C,D);
   }
   for(const [i,j,l] of caps){
    if(start(0)===0)triangle(point(i,false),point(j,false),point(l,false));
    if(finish(0)===0)triangle(point(l,true),point(j,true),point(i,true));
   }
  }
 }
 if(!pos.length)return null;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export function addTrim(T,root,w,rows,material){
 if(!w.trim)return;
 for(const k of Object.keys(bands)){
  const p=w.trim[k];if(!p)continue;
  const g=trimGeometry(T,w,rows,k,p);if(!g)continue;
  const m=new T.Mesh(g,material({type:'Pared',material:p.material,textureMeters:p.meters||1,color:0xbbafa0}));
  m.name=bands[k];m.userData.wallTrim=true;m.userData.trimShadow=!!p.shadow;
  m.castShadow=!!p.shadow;m.receiveShadow=true;root.add(m);
 }
}

// Blender Wavefront export, single open edge chain. Y-up or Z-up.
export function readProfile(text){
 const verts=[],adj=new Map();
 function connect(a,b){if(!adj.has(a))adj.set(a,new Set());adj.get(a).add(b)}
 for(const row of text.split(/\r?\n/)){
  const [op,...values]=row.split('#')[0].trim().split(/\s+/);
  if(op==='v')verts.push(values.slice(0,3).map(Number));
  if(op==='f')throw Error('Exporta solo aristas, sin caras.');
  if(op!=='l')continue;
  const ids=values.map(v=>{const i=Number(v.split('/')[0]);return i<0?verts.length+i:i-1});
  for(let i=1;i<ids.length;i++){connect(ids[i-1],ids[i]);connect(ids[i],ids[i-1])}
 }
 const ends=[...adj.keys()].filter(i=>adj.get(i).size===1);
 if(ends.length!==2||adj.size<3||adj.size>128||[...adj.values()].some(s=>s.size>2))throw Error('Usa una línea abierta de 3 a 128 vértices sin bifurcaciones.');
 const ordered=[],seen=new Set();let id=ends[0];
 while(id!==undefined){
  const v=verts[id];if(!v||v.length!==3||!v.every(Number.isFinite))throw Error('OBJ incorrecto.');
  ordered.push(v);seen.add(id);id=[...adj.get(id)].find(i=>!seen.has(i));
 }
 if(seen.size!==adj.size)throw Error('Exporta una sola línea continua.');
 const low=[0,1,2].map(i=>Math.min(...ordered.map(v=>v[i]))),range=low.map((v,i)=>Math.max(...ordered.map(p=>p[i]))-v);
 const vertical=range[1]>1e-6&&range[2]<1e-6?1:range[2]>1e-6&&range[1]<1e-6?2:-1;
 if(vertical<0||range[0]<1e-6)throw Error('Dibuja el perfil en el plano XZ de Blender y aplica sus transformaciones.');
 const points=ordered.map(v=>[(v[0]-low[0])/range[0],(v[vertical]-low[vertical])/range[vertical]]);
 if(points[0][1]>points.at(-1)[1])points.reverse();
 if(points[0][0]>.999&&points.at(-1)[0]>.999)for(const p of points)p[0]=1-p[0];
 if(points[0][0]>.001||points.at(-1)[0]>.001||points[0][1]>.001||points.at(-1)[1]<.999||points.some((p,i)=>i&&p[1]<points[i-1][1]))throw Error('Empieza y termina en el muro. Recorre el perfil de abajo arriba sin retroceder en altura.');
 return points;
}
export function trimInspector(el,items,materials,commit,status){
 const walls=items.filter(d=>d.type==='Pared');if(!walls.length)return;
 const box=document.createElement('details');box.className='matCard';
 function node(tag,name,parent=box){const n=document.createElement(tag);n.textContent=name;parent.append(n);return n}
 node('summary','Molduras · '+walls.length+(walls.length===1?' pared':' paredes'));el.append(box);
 function field(title,options){
  const row=node('label',title),i=node(options?'select':'input','',row);
  if(options)for(const [v,t] of Object.entries(options))i.add(new Option(t,v));
  else {i.type='number';i.min=.001;i.step='any'}
  return i;
 }
 const band=field('Posición',bands);
 const profile=field('Perfil',{...Object.fromEntries(Object.entries(styles).map(([k,v])=>[k,v[0]])),custom:'Personalizado OBJ'});
 const side=field('Cara',{front:'Frontal (+Z)',back:'Posterior (−Z)',both:'Ambas'});
 const height=field('Altura (m)'),depth=field('Saliente (m)'),offset=field('Distancia a la base (m)'),meters=field('Textura (m)');
 offset.min=0;meters.min=.1;
 const mat=field('Material',Object.fromEntries(Object.keys(materials).sort().map(k=>[k,materials[k]?.name||k])));
 const miter=field('Ingletes automáticos'),shadow=field('Proyectar sombras');
 miter.type=shadow.type='checkbox';
 const file=node('input','');file.type='file';file.accept='.obj';file.hidden=true;file.style.display='none';
 const load=node('button','Importar perfil OBJ…');load.type='button';load.onclick=()=>file.click();
 node('small','Blender: una cadena abierta de aristas en XZ, de la base al remate, con ambos extremos sobre el muro.');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.style.cssText='display:block;width:100%;height:90px;background:#10171d;margin:8px 0';svg.setAttribute('viewBox','0 0 160 90');box.append(svg);
 let custom;
 function draw(){
  const points=profile.value==='custom'?custom:styles[profile.value][1];
  svg.replaceChildren();if(!points)return;
  const path=document.createElementNS(svg.namespaceURI,'polygon'),scale=Math.min(138/(+depth.value||1),78/(+height.value||1));
  path.setAttribute('points',points.map(([x,y])=>[10+x*depth.value*scale,84-y*height.value*scale].join(',')).join(' '));
  path.setAttribute('fill','#51bca8');path.setAttribute('stroke','#afffe9');svg.append(path);
 }
 const message=node('small','');message.style.display='block';
 function reset(){
  const k=band.value,p=walls[0].trim?.[k]||defaults[k];custom=p.points;
  profile.value=p.style;side.value=p.side||'both';height.value=p.height;depth.value=p.depth;offset.value=p.offset;meters.value=p.meters||1;mat.value=p.material;if(!mat.value)mat.value='plaster';
  offset.parentElement.firstChild.textContent=k==='top'?'Desde arriba (m)':'Desde la base (m)';
  miter.checked=p.miter!==false;shadow.checked=!!p.shadow;
  message.textContent=walls.filter(d=>d.trim?.[k]).length+' de '+walls.length+' paredes con esta moldura';draw();
 }
 band.onchange=reset;profile.onchange=depth.oninput=height.oninput=draw;reset();
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f)return;
  try{if(f.size>1000000)throw Error('El perfil debe ocupar menos de 1 MB.');
   custom=readProfile(await f.text());profile.value='custom';message.textContent=f.name+' · '+custom.length+' vértices';draw()
  }catch(e){message.textContent=e.message}
 };
 function apply(remove){
  const k=band.value,p={style:profile.value,side:side.value,height:+height.value,depth:+depth.value,offset:+offset.value,meters:+meters.value,material:mat.value,miter:miter.checked,shadow:shadow.checked};
  if(walls.some(d=>d.structure?.locked))return status('Hay paredes bloqueadas en la selección');
  if(!remove){
   if([height,depth,offset,meters].some(i=>!i.value||!i.reportValidity()))return;
   if(p.style==='custom'){if(!custom)return message.textContent='Importa primero el perfil OBJ';p.points=custom}
   if(walls.some(w=>w.h+.00001<p.height+p.offset))return message.textContent='La moldura supera la altura de una pared.';
  }
  commit(walls,k,remove?null:p);
 }
 node('button','Aplicar a la selección').onclick=()=>apply(false);
 node('button','Quitar esta moldura').onclick=()=>apply(true);
}
