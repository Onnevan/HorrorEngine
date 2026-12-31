// HorrorEngine · architectural shells and wall drafting. Dimensions in metres.
export const curved=d=>d.type==='Cúpula'||d.type==='Bóveda';
export function wallVector(a,b,walls,setting){
 let x=b.x-a.x,z=b.z-a.z,anchor=null;
 for(const wall of walls){
  const r=(wall.rot||0)*Math.PI/180;
  for(const sign of [-1,1]){
   const X=wall.x+sign*Math.cos(r)*wall.w/2,Z=wall.z-sign*Math.sin(r)*wall.w/2;
   if(Math.hypot(X-a.x,Z-a.z)<.001)anchor={angle:-r+(sign<0?Math.PI:0),wall};
   if(Math.hypot(X-b.x,Z-b.z)<.001&&Math.hypot(x,z)>.001)return {x,z};
  }
 }
 const len=Math.hypot(x,z),axis=anchor?.angle||0;
 if(len<.001){
  const angle=setting==='auto'&&anchor?axis+Math.PI/2:0;
  return {x:3*Math.cos(angle),z:3*Math.sin(angle)};
 }
 let angle=Math.atan2(z,x);
 if(setting==='auto'){
  const target=axis+Math.round((angle-axis)/(Math.PI/2))*Math.PI/2;
  if(Math.abs(target-angle)<Math.PI/18)angle=target;
 }else if(+setting){
  const step=+setting*Math.PI/180;
  angle=Math.round(angle/step)*step;
 }
 const length=Math.max(.5,x*Math.cos(angle)+z*Math.sin(angle));
 return {x:length*Math.cos(angle),z:length*Math.sin(angle)};
}
export function resizeWalls(rows,walls,height){
 if(!Number.isFinite(height)||height<.1)throw Error('Altura mínima de pared: 0,10 m');
 return walls.map(w=>{
  if(w.structure?.locked)throw Error('Pared bloqueada: '+w.name);
  const base=w.y-w.h/2;
  for(const o of rows)if(o.wallId===w.id&&o.y+o.h/2>base+height+.0001)
   throw Error('La altura dejaría fuera el vano '+o.name);
  return [w,base+height/2];
 });
}
export function shell(T,d){
 const dome=d.type==='Cúpula',a=d.w/2,b=d.depth/2,h=d.h,
 t=Math.min(d.shellThickness||.15,.9*Math.min(a,b,h));
 const pos=[],uv=[],idx=[],pi=Math.PI;
 function patch(n,m,point,width,height,reverse){
  const base=pos.length/3;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   pos.push(...point(i/n,j/m));uv.push(width*i/n,height*j/m);
   if(i<n&&j<m){
    const p=base+j*(n+1)+i,q=p+n+1;
    if(dome&&m>1&&j===m-1){if(reverse)idx.push(p,q,p+1);else idx.push(p,p+1,q)}
    else if(reverse)idx.push(p,q,p+1,p+1,q,q+1);
    else idx.push(p,p+1,q,p+1,q+1,q);
   }
  }
 }
 const point=(u,v,k)=>{
  const angle=u*pi*(dome?2:1),lat=v*pi/2;
  return dome?[(a-k)*Math.cos(angle)*Math.cos(lat),(h-k)*Math.sin(lat)-h/2,(b-k)*Math.sin(angle)*Math.cos(lat)]
   :[(a-k)*Math.cos(angle),(h-k)*Math.sin(angle)-h/2,b*(2*v-1)];
 };
 for(const k of [0,t])patch(48,dome?16:1,(u,v)=>point(u,v,k),dome?pi*(a+b):pi*(a+h)/2,dome?pi*(a+h)/4:2*b,dome?!k:!!k);
 if(dome)patch(48,1,(u,v)=>point(u,0,v*t),pi*(a+b),t,false);
 else for(const end of [0,1]){
  patch(48,1,(u,v)=>point(u,end,t*v),pi*(a+h)/2,t,!end);
  patch(1,1,(u,v)=>point(end,u,t*v),2*b,t,!!end);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();
 if(dome){const normals=g.getAttribute("normal");for(let layer=0;layer<2;layer++)for(let i=0;i<=48;i++)normals.setXYZ((layer*17+16)*49+i,0,layer?-1:1,0)}
 return g;
}
