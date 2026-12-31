// Architectural openings. All contours use the same local spring line and samples.
export const profiles={rect:'Rectangular',round:'Arco de medio punto',pointed:'Arco ojival',segment:'Arco rebajado',ellipse:'Arco elíptico'};
export const arched=d=>d.openingProfile!=='rect'&&Object.hasOwn(profiles,d.openingProfile);
export function rise(d){
 const a=d.w/2;
 const ratio={round:1,pointed:1.55,segment:.38,ellipse:.68}[d.openingProfile]||0;
 return Math.min(d.h*.9,a*(d.openingProfile==='round'?1:d.archRatio??ratio));
}
const N=48;
export function contour(d,inset=0){
 const a=d.w/2-inset,H=rise(d),r=Math.max(.001,H-inset),top=d.h/2-inset;
 const points=[];
 for(let i=0;i<=N;i++){
  const u=(i-N/2)*Math.PI/N,x=a*Math.sin(u),abs=Math.abs(x);
  let y=top-r+r*Math.cos(u);
  if(d.openingProfile==='pointed'){
   // Two centred arcs meet at the apex. Preserve the cusp on low openings.
   const k=Math.max(1.05,H/(d.w/2)),R=a*(1+k*k)/2;
   y=top-r+r*Math.sqrt(Math.max(0,R*R-(abs+R-a)**2))/(a*k);
  }else if(d.openingProfile==='segment'){
   const R=(a*a+r*r)/(2*r);
   y=top-R+Math.sqrt(Math.max(0,R*R-x*x));
  }
  points.push([x,y]);
 }
 return points;
}
// A strip with independent normals for the two faces and the reveals.
function strip(T,outer,inner,depth,closed=false){
 const positions=[],uv=[],z=depth/2;
 function triangle(a,b,c,flip,edge=false){
  const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
  if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-12)return;
  for(const p of flip?[c,b,a]:[a,b,c]){
   positions.push(...p);
   if(edge)uv.push(p[0]+p[1],p[2]);else uv.push(p[0],p[1]);
  }
 }
 function quad(a,b,c,d,flip,edge){triangle(a,b,c,flip,edge);triangle(a,c,d,flip,edge)}
 const at=(p,h)=>[p[0],p[1],h];
 function side(a,b){quad(at(a,z),at(b,z),at(b,-z),at(a,-z),false,true)}
 const last=outer.length-1;
 for(let i=0;i<(closed?last+1:last);i++){
  const j=(i+1)%outer.length;
  const a=outer[i],b=outer[j],c=inner[j],d=inner[i];
  for(const h of depth?[z,-z]:[0])quad(at(a,h),at(b,h),at(c,h),at(d,h),h>=0,false);
  if(depth){side(a,b);side(c,d)}
 }
 if(depth&&!closed){side(inner[0],outer[0]);side(outer[last],inner[last])}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.computeVertexNormals();return g;
}
export function archFrame(T,d,f,depth){
 const window=d.type==='Ventana';
 const path=k=>[[-d.w/2+k,-d.h/2+(window?k:0)],...contour(d,k),[d.w/2-k,-d.h/2+(window?k:0)]];
 return strip(T,path(0),path(f),depth,window);
}
export function archPanel(T,d,inset,bottom,depth){
 const arc=contour(d,inset);
 return strip(T,arc,arc.map(([x])=>[x,-d.h/2+bottom]),depth);
}
export function archMasonry(T,root,wall,rows,mat,collide){
 for(const d of rows){
  if(d.wallId!==wall.id||!arched(d))continue;
  const arc=contour(d),top=d.h/2;
  const m=new T.Mesh(strip(T,arc.map(([x])=>[x,top]),arc,wall.depth),mat);
  m.position.set(d.offset,d.y-wall.y,0);m.castShadow=true;m.receiveShadow=true;root.add(m);
  if(collide)for(let i=0;i<N;i+=3){
   const [x,y]=arc[i],[X,Y]=arc[i+3],h=top-(y+Y)/2;
   if(h>.001)collide(d.offset+(x+X)/2,d.y-wall.y+top-h/2,X-x,h);
  }
 }
}
export function profileInspector(el,d,change,custom){
 const card=document.createElement('section');card.className='matCard';
 const field=(title,input)=>{const label=document.createElement('label');label.append(title,input);card.append(label)};
 const select=document.createElement('select');
 for(const [key,name] of Object.entries(profiles))select.add(new Option(name,key));
 select.value=arched(d)?d.openingProfile:'rect';
 select.onchange=()=>change(select.value);
 field('Forma del vano',select);
 if(arched(d)){
  if(d.openingProfile!=='round'){
   const input=document.createElement('input');input.type='number';input.step='any';
   const range={pointed:[1.05,2.4],segment:[.2,.95],ellipse:[.25,2]}[d.openingProfile];
   input.min=range[0];input.max=range[1];input.value=d.archRatio??({pointed:1.55,segment:.38,ellipse:.68}[d.openingProfile]);
   input.onchange=()=>{if(input.value&&input.reportValidity())change(d.openingProfile,Number(input.value))};
   field('Flecha / semiancho',input);
  }
  const info=document.createElement('small');
  info.textContent='Altura del arco '+rise(d).toFixed(2)+' m · Tramo recto '+(d.h-rise(d)).toFixed(2)+' m'+(custom?' · El GLB conserva su geometría original.':'');
  card.append(info);
 }
 el.append(card);
}
