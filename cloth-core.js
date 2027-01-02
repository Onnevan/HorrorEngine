// Cloth topology: weld only matching triangle edges (UV seams), not arbitrary nearby vertices.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const clothDefaults={enabled:true,weld:true,radius:.35,strength:1,weight:1,gradientLength:.8,maxAngle:180,material:-1,gravity:1,stiffness:.9,bend:.35,damping:.035,iterations:4,thickness:.025,wind:0,distance:25,capsules:[]};
export function buildClothTopology(positions,index,groups=[],weld=true,scale=[1,1,1]){
 const count=positions.length/3,idx=index||Array.from({length:count},(_,i)=>i),parent=Array.from({length:count},(_,i)=>i);
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
 const join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a};
 const pos=i=>[positions[3*i]*scale[0],positions[3*i+1]*scale[1],positions[3*i+2]*scale[2]];
 const key=i=>pos(i).map(v=>Math.round(v*100000)).join(',');
 const materialAt=i=>groups.find(g=>i>=g.start&&i<g.start+g.count)?.materialIndex??0;
 if(weld){
  const seams=new Map();
  for(let i=0;i+2<idx.length;i+=3)for(let j=0;j<3;j++){
   let a=idx[i+j],b=idx[i+(j+1)%3],ka=key(a),kb=key(b);
   if(ka===kb)continue;if(ka>kb){[a,b]=[b,a];[ka,kb]=[kb,ka]}
   // Match whole edges, within the same material, to avoid welding islands touching at a point.
   const k=materialAt(i)+':'+ka+'|'+kb,prior=seams.get(k);
   if(prior){join(a,prior[0]);join(b,prior[1])}else seams.set(k,[a,b]);
  }
 }
 const nodes=[],map=new Int32Array(count),roots=new Map();
 for(let i=0;i<count;i++){const r=find(i);if(!roots.has(r)){roots.set(r,nodes.length);nodes.push({members:[],p:pos(i),normal:[0,0,0],materials:new Set(),adj:[]})}map[i]=roots.get(r);nodes[map[i]].members.push(i)}
 const edges=new Map(),bends=new Map();
 const length=(a,b)=>Math.hypot(...nodes[a].p.map((v,i)=>v-nodes[b].p[i]));
 function add(a,b,m,op){
  if(a===b)return;const k=a<b?a+':'+b:b+':'+a;let e=edges.get(k);
  if(!e){e={a,b,length:length(a,b),materials:new Set(),op:[]};edges.set(k,e)}
  e.materials.add(m);if(!e.op.includes(op))e.op.push(op);
 }
 for(let i=0;i+2<idx.length;i+=3){
  const a=map[idx[i]],b=map[idx[i+1]],c=map[idx[i+2]],m=materialAt(i);
  if(a===b||b===c||a===c)continue;
  const p=nodes[a].p,u=nodes[b].p.map((v,j)=>v-p[j]),v=nodes[c].p.map((x,j)=>x-p[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  for(const k of [a,b,c]){nodes[k].materials.add(m);for(let j=0;j<3;j++)nodes[k].normal[j]+=n[j]}
  add(a,b,m,c);add(b,c,m,a);add(c,a,m,b);
 }
 for(const n of nodes){const len=Math.hypot(...n.normal);if(len)n.normal=n.normal.map(v=>v/len)}
 for(const e of edges.values()){
  const {a,b}=e,dot=clamp(nodes[a].normal.reduce((sum,v,i)=>sum+v*nodes[b].normal[i],0),-1,1);
  e.angle=Math.acos(dot)*180/Math.PI;nodes[a].adj.push({to:b,e});nodes[b].adj.push({to:a,e});
  if(e.op.length===2&&e.op[0]!==e.op[1]){
   const [x,y]=e.op,k=x<y?x+':'+y:y+':'+x;
   if(!edges.has(k)&&!bends.has(k))bends.set(k,{a:x,b:y,length:length(x,y)});
  }
 }
 return {nodes,map,edges:[...edges.values()],bends:[...bends.values()],count};
}
export function geodesic(topology,seed,{radius=Infinity,material=-1,maxAngle=180}={}){
 const dist=new Float64Array(topology.nodes.length);dist.fill(Infinity);if(!Number.isInteger(seed)||seed<0||seed>=dist.length)return dist;
 if(material>=0&&!topology.nodes[seed].materials.has(material))return dist;
 const heap=[];
 function push(row){let i=heap.length;heap.push(row);while(i&&heap[(i-1)>>1][0]>row[0]){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}heap[i]=row}
 function pop(){const a=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(heap[j+1]?.[0]<heap[j][0])j++;if(heap[j][0]>=last[0])break;heap[i]=heap[j];i=j}heap[i]=last}return a}
 dist[seed]=0;push([0,seed]);
 while(heap.length){const [d,i]=pop();if(d!==dist[i])continue;if(d>radius)break;for(const {to,e} of topology.nodes[i].adj){if(e.angle>maxAngle+.001||material>=0&&!e.materials.has(material))continue;const n=d+e.length;if(n<=radius&&n<dist[to]){dist[to]=n;push([n,to])}}}
 return dist;
}
export function paintCloth(topology,weights,vertex,opts={}){
 const {mode='paint',radius=.35,weight=1,strength=1,material=-1,maxAngle=180,gradientLength=.8}=opts;
 const d=geodesic(topology,topology.map[vertex],{radius:mode==='gradient'?Infinity:Math.max(.001,radius),material,maxAngle});
 const smooth=t=>t*t*(3-2*t);
 const result=Array.from(weights.length===topology.count?weights:new Uint8Array(topology.count));
 for(let i=0;i<d.length;i++){
  if(!Number.isFinite(d[i]))continue;const n=topology.nodes[i],old=n.members.reduce((a,j)=>a+result[j],0)/n.members.length;
  let value;
  if(mode==='gradient')value=255*smooth(clamp(d[i]/Math.max(.001,gradientLength),0,1));
  else if(mode==='smooth'){const avg=n.adj.filter(({e})=>e.angle<=maxAngle+.001&&(material<0||e.materials.has(material))).map(({to})=>topology.nodes[to].members.reduce((a,j)=>a+(weights[j]||0),0)/topology.nodes[to].members.length);value=old+((avg.length?avg.reduce((a,b)=>a+b,0)/avg.length:old)-old)*strength*(1-smooth(clamp(d[i]/radius,0,1)))}
  else value=old+(clamp(weight,0,1)*255-old)*clamp(strength,0,1)*(1-smooth(clamp(d[i]/radius,0,1)));
  for(const j of n.members)result[j]=Math.round(clamp(value,0,255));
 }
 return result;
}
export function nodeWeights(topology,weights){return topology.nodes.map(n=>n.members.reduce((sum,i)=>sum+(weights[i]||0),0)/(255*n.members.length))}
// Project against a capsule in world metres. Return true when a particle was pushed out.
export function projectCapsule(p,a,b,radius){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],len=x*x+y*y+z*z,t=len?clamp(((p[0]-a[0])*x+(p[1]-a[1])*y+(p[2]-a[2])*z)/len,0,1):0;
 const c=[a[0]+x*t,a[1]+y*t,a[2]+z*t],v=p.map((q,i)=>q-c[i]);let d=Math.hypot(...v);
 if(d>=radius)return false;if(d<1e-8){if(!len){v[0]=1;v[1]=0;v[2]=0}else if(Math.abs(x)<Math.abs(y)){v[0]=0;v[1]=z;v[2]=-y}else{v[0]=-z;v[1]=0;v[2]=x}d=Math.hypot(...v)||1}
 for(let i=0;i<3;i++)p[i]=c[i]+v[i]*radius/d;return true;
}
export function createClothSolver(topology,weights,initial,config={}){
 const options={...clothDefaults,...config},mass=nodeWeights(topology,weights),active=mass.map((w,i)=>w>0?i:-1).filter(i=>i>=0);
 const edges=[...topology.edges.map(e=>({...e,k:options.stiffness})),...topology.bends.map(e=>({...e,k:options.bend}))].filter(e=>(mass[e.a]||mass[e.b])&&e.k>0);
 const needed=new Set(active);for(const e of edges){needed.add(e.a);needed.add(e.b)}
 const p=initial.map(v=>v.slice()),prev=initial.map(v=>v.slice());
 for(const e of edges)e.rest=Math.hypot(...p[e.a].map((v,i)=>v-p[e.b][i]));
 function reset(base){for(const i of needed){p[i]=base[i].slice();prev[i]=base[i].slice()}}
 function step(dt,base,capsules=[],time=0){
  const damp=clamp(options.damping,0,.99),wind=Number(options.wind)||0;
  for(const i of needed){
   if(!mass[i]){p[i]=base[i].slice();prev[i]=base[i].slice();continue}
   const old=p[i].slice();for(let j=0;j<3;j++)p[i][j]+=(p[i][j]-prev[i][j])*(1-damp);
   p[i][1]-=9.81*options.gravity*dt*dt;p[i][0]+=wind*Math.sin(time*1.7+i*.41)*dt*dt;prev[i]=old;
  }
  for(let iteration=0;iteration<clamp(Math.round(options.iterations),1,10);iteration++){
   for(const e of edges){
    const a=p[e.a],b=p[e.b],w=mass[e.a]+mass[e.b];if(!w)continue;
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);if(l<1e-8)continue;
    const f=(l-e.rest)/l*clamp(e.k,0,1)/w,v=[dx*f,dy*f,dz*f];
    for(let j=0;j<3;j++){a[j]+=v[j]*mass[e.a];b[j]-=v[j]*mass[e.b]}
   }
   for(const i of active){
    // Partial weights tether particles to the current skinned pose.
    const tether=(1-mass[i])*.8;
    for(let j=0;j<3;j++)p[i][j]+=(base[i][j]-p[i][j])*tether;
    for(const c of capsules)projectCapsule(p[i],c.a,c.b,c.radius+options.thickness);
   }
  }
 }
 return {p,active,needed:[...needed],mass,step,reset};
}
