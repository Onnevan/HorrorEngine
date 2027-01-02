// Cloth topology: weld only matching triangle edges (UV seams), not arbitrary nearby vertices.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const clothDefaults={enabled:true,weld:true,radius:.35,strength:1,weight:1,gradientLength:.8,maxAngle:180,material:-1,gradientMask:true,particles:500,gravity:1,stiffness:.9,bend:.35,damping:.035,iterations:4,thickness:.025,wind:0,distance:25,maxDistanceEnabled:false,maxDistance:.25,backstopEnabled:false,backstopDistance:0,backstopSpace:'normal',backstopAxis:'-Z',backstopBone:'',backstopInvert:false,pressureEnabled:false,pressureStrength:8,pressureProjection:.10,pressureHold:.8,pressureSpace:'object',pressureBone:'',pressureVector:[0,0,-1],capsules:[]};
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
export function geodesic(topology,seed,{radius=Infinity,material=-1,maxAngle=180,allowed=null}={}){
 const dist=new Float64Array(topology.nodes.length);dist.fill(Infinity);if(!Number.isInteger(seed)||seed<0||seed>=dist.length)return dist;
 if(material>=0&&!topology.nodes[seed].materials.has(material))return dist;
 const heap=[];
 function push(row){let i=heap.length;heap.push(row);while(i&&heap[(i-1)>>1][0]>row[0]){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}heap[i]=row}
 function pop(){const a=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(heap[j+1]?.[0]<heap[j][0])j++;if(heap[j][0]>=last[0])break;heap[i]=heap[j];i=j}heap[i]=last}return a}
 dist[seed]=0;push([0,seed]);
 while(heap.length){const [d,i]=pop();if(d!==dist[i])continue;if(d>radius)break;for(const {to,e} of topology.nodes[i].adj){if(allowed&&!allowed[to]||e.angle>maxAngle+.001||material>=0&&!e.materials.has(material))continue;const n=d+e.length;if(n<=radius&&n<dist[to]){dist[to]=n;push([n,to])}}}
 return dist;
}
export function paintCloth(topology,weights,vertex,opts={}){
 const {mode='paint',radius=.35,weight=1,strength=1,material=-1,maxAngle=180,gradientLength=.8}=opts;
 const allowed=mode==='gradient'&&opts.gradientMask?topology.nodes.map(n=>n.members.some(i=>weights[i]>0)):null;
 const d=geodesic(topology,topology.map[vertex],{radius:mode==='gradient'?Infinity:Math.max(.001,radius),material,maxAngle,allowed});
 const smooth=t=>t*t*(3-2*t);
 const result=Array.from(weights.length===topology.count?weights:new Uint8Array(topology.count));
 for(let i=0;i<d.length;i++){
  if(!Number.isFinite(d[i])||allowed&&!allowed[i])continue;const n=topology.nodes[i],old=n.members.reduce((a,j)=>a+result[j],0)/n.members.length;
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
// Intersection of a weight-scaled distance sphere and a one-sided plane at the animated pose.
// Positive backstop distance permits inward travel; a negative value pushes out.
export function projectClothLimits(p,base,weight,options={},direction=null){
 const limited=options.maxDistanceEnabled===true,backstop=options.backstopEnabled===true;
 if(!limited&&!backstop)return p;
 const w=clamp(Number(weight)||0,0,1);
 let x=p[0]-base[0],y=p[1]-base[1],z=p[2]-base[2];
 if(!w){p[0]=base[0];p[1]=base[1];p[2]=base[2];return p}
 const max=Number(options.maxDistance),radius=limited?Math.max(0,Number.isFinite(max)?max:.25)*w:Infinity;
 let len=Math.hypot(x,y,z);
 if(len>radius){const k=radius/len;x*=k;y*=k;z*=k}
 if(backstop&&direction){
  const n=Math.hypot(...direction);
  if(n>1e-8){
   const nx=direction[0]/n,ny=direction[1]/n,nz=direction[2]/n;
   const d=Number(options.backstopDistance),plane=clamp(-(Number.isFinite(d)?d:0)*w,-radius,radius);
   const dot=x*nx+y*ny+z*nz;
   if(dot<plane){
    let tx=x-nx*dot,ty=y-ny*dot,tz=z-nz*dot;
    if(limited){const tangent=Math.hypot(tx,ty,tz),allowed=Math.sqrt(Math.max(0,radius*radius-plane*plane));if(tangent>allowed){const k=allowed/tangent;tx*=k;ty*=k;tz*=k}}
    x=tx+nx*plane;y=ty+ny*plane;z=tz+nz*plane;
   }
  }
 }
 p[0]=base[0]+x;p[1]=base[1]+y;p[2]=base[2]+z;return p;
}
// A steady one-sided positional lift, in addition to homogeneous acceleration.
export function projectClothPressure(p,base,weight,config,direction){
 if(!config.pressureEnabled||!direction||!weight)return p;
 const projection=Math.max(0,Number(config.pressureProjection)||0);
 const hold=clamp(Number(config.pressureHold??.8)||0,0,1);
 if(!projection||!hold)return p;
 const max=Number(config.maxDistance);
 const target=(config.maxDistanceEnabled?Math.min(projection,Math.max(0,Number.isFinite(max)?max:.25)):projection)*weight;
 const dot=(p[0]-base[0])*direction[0]+(p[1]-base[1])*direction[1]+(p[2]-base[2])*direction[2];
 if(dot<target){const correction=(target-dot)*hold;for(let i=0;i<3;i++)p[i]+=direction[i]*correction}
 return p;
}
export function createClothSolver(topology,weights,initial,config={}){
 const options={...clothDefaults,...config},mass=nodeWeights(topology,weights),active=mass.map((w,i)=>w>0?i:-1).filter(i=>i>=0);
 const edges=[...topology.edges.map(e=>({...e,k:options.stiffness})),...topology.bends.map(e=>({...e,k:options.bend}))].filter(e=>(mass[e.a]||mass[e.b])&&e.k>0);
 const needed=new Set(active);for(const e of edges){needed.add(e.a);needed.add(e.b)}
 const p=initial.map(v=>v.slice()),prev=initial.map(v=>v.slice());
 for(const e of edges)e.rest=Math.hypot(...p[e.a].map((v,i)=>v-p[e.b][i]));
 function reset(base){for(const i of needed){p[i]=base[i].slice();prev[i]=base[i].slice()}}
 function step(dt,base,capsules=[],time=0,directions=null,pressureDirection=null){
  const damp=clamp(options.damping,0,.99),wind=Number(options.wind)||0,pressure=options.pressureEnabled&&pressureDirection?clamp(Number(options.pressureStrength)||0,0,100):0;
  for(const i of needed){
   if(!mass[i]){p[i]=base[i].slice();prev[i]=base[i].slice();continue}
   const old=p[i].slice();for(let j=0;j<3;j++)p[i][j]+=(p[i][j]-prev[i][j])*(1-damp);
   p[i][1]-=9.81*options.gravity*dt*dt;p[i][0]+=wind*Math.sin(time*1.7+i*.41)*dt*dt;if(pressure)for(let j=0;j<3;j++)p[i][j]+=pressureDirection[j]*pressure*mass[i]*dt*dt;prev[i]=old;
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
    if(options.pressureEnabled&&pressureDirection)projectClothPressure(p[i],base[i],mass[i],options,pressureDirection);
    for(const c of capsules)projectCapsule(p[i],c.a,c.b,c.radius+options.thickness);
    if(options.maxDistanceEnabled||options.backstopEnabled)projectClothLimits(p[i],base[i],mass[i],options,directions?.[i]);
   }
  }
 }
 return {p,active,needed:[...needed],mass,step,reset};
}

// Sparse persistent masks; legacy dense arrays remain readable.
export function clothWeights(c,count){
 if(Array.isArray(c?.weights))return c.weights.length===count?Uint8Array.from(c.weights):null;
 if(c?.weightCount!==count||!Array.isArray(c.weightRuns))return null;
 const out=new Uint8Array(count);
 for(const [start,values] of c.weightRuns){if(!Number.isInteger(start)||start<0||!Array.isArray(values)||start+values.length>count)return null;out.set(values,start)}
 return out;
}
export function writeClothWeights(c,weights){
 const runs=[];let i=0;
 while(i<weights.length){while(i<weights.length&&!weights[i])i++;if(i===weights.length)break;const start=i,values=[];while(i<weights.length&&weights[i])values.push(weights[i++]);runs.push([start,values])}
 c.weightCount=weights.length;c.weightRuns=runs;delete c.weights;
}
export const hasClothWeights=c=>Array.isArray(c?.weights)?c.weights.some(w=>w>0):Array.isArray(c?.weightRuns)&&c.weightRuns.some(r=>r[1]?.some(w=>w>0));

// Compress only active surface islands; pinned boundary nodes remain exact.
export function regionalCloth(topology,weights,budget=500){
 const mass=nodeWeights(topology,weights),active=mass.map((w,i)=>w>0?i:-1).filter(i=>i>=0);
 if(!active.length)throw Error('Pinta al menos un vértice libre');
 const parent=new Int32Array(mass.length).fill(-1),sizes=new Int32Array(mass.length);for(const i of active){parent[i]=i;sizes[i]=1}
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
 const edges=topology.edges.filter(e=>mass[e.a]&&mass[e.b]).sort((a,b)=>(a.length*(1+5*Math.abs(mass[a.a]-mass[a.b])))-(b.length*(1+5*Math.abs(mass[b.a]-mass[b.b]))));
 let groups=active.length,cap=Math.max(2,Math.ceil(active.length/budget));
 if(groups>budget)while(groups>budget){
  let merged=0;
  for(const e of edges){const a=find(e.a),b=find(e.b);if(a===b||sizes[a]+sizes[b]>cap)continue;const [big,small]=sizes[a]>=sizes[b]?[a,b]:[b,a];parent[small]=big;sizes[big]+=sizes[small];groups--;merged++;if(groups<=budget)break}
  if(groups<=budget)break;if(cap>=active.length&&!merged)throw Error('Demasiadas islas de tela desconectadas para el presupuesto físico');cap=Math.min(active.length,cap*2);
 }
 const members=[],byRoot=new Map(),mapping=new Int32Array(mass.length).fill(-1);
 for(const i of active){const r=find(i);if(!byRoot.has(r)){byRoot.set(r,members.length);members.push([])}const k=byRoot.get(r);members[k].push(i);mapping[i]=k}
 const activeGroups=members.length;
 const relevant=[...topology.edges,...topology.bends].filter(e=>mass[e.a]||mass[e.b]);
 for(const e of relevant)for(const i of [e.a,e.b])if(mapping[i]<0){mapping[i]=members.length;members.push([i])}
 const proxyNodes=[],proxyWeights=[],samples=[];
 for(const ids of members){
  const center=[0,0,0];for(const i of ids)for(let j=0;j<3;j++)center[j]+=topology.nodes[i].p[j]/ids.length;
  const weight=ids.reduce((sum,i)=>sum+mass[i],0)/ids.length;
  const k=proxyNodes.length;proxyNodes.push({members:[k],p:center,adj:[]});proxyWeights.push(Math.min(255,Math.max(weight>0?1:0,Math.round(weight*255))));
  // Sample up to four source nodes per cluster to preserve animated motion cheaply.
  if(ids.length<=4)samples.push(ids.slice());else{const ordered=ids.slice().sort((a,b)=>{const pa=topology.nodes[a].p,pb=topology.nodes[b].p;return pa[0]-pb[0]||pa[1]-pb[1]||pa[2]-pb[2]});samples.push([0,1,2,3].map(i=>ordered[Math.round(i*(ordered.length-1)/3)]))}
 }
 const proxyEdges=new Map(),proxyBends=new Map();
 function add(e,target){const a=mapping[e.a],b=mapping[e.b];if(a<0||b<0||a===b)return;const k=a<b?a+':'+b:b+':'+a;if(target===proxyBends&&proxyEdges.has(k))return;if(!target.has(k))target.set(k,{a,b,length:Math.hypot(...proxyNodes[a].p.map((v,i)=>v-proxyNodes[b].p[i]))})}
 for(const e of topology.edges)if(mass[e.a]||mass[e.b])add(e,proxyEdges);
 for(const e of topology.bends)if(mass[e.a]||mass[e.b])add(e,proxyBends);
 const reduced=activeGroups<active.length;
 const render=active.map(i=>{
  const own=mapping[i];if(!reduced||members[own].length===1)return {source:i,blend:[[own,1]],weight:mass[i],direct:!reduced};
  const candidates=new Set([own]);for(const {to} of topology.nodes[i].adj){const k=mapping[to];if(k>=0&&k!==own)candidates.add(k)}
  const p=topology.nodes[i].p,dist=k=>Math.hypot(...p.map((v,j)=>v-proxyNodes[k].p[j]));
  const nearest=[...candidates].sort((a,b)=>dist(a)-dist(b)).slice(0,4);
  const values=nearest.map(k=>[k,1/Math.max(.00001,dist(k))]);const sum=values.reduce((s,v)=>s+v[1],0);
  return {source:i,blend:values.map(([k,w])=>[k,w/sum]),weight:mass[i],direct:false}
 });
 return {topology:{nodes:proxyNodes,edges:[...proxyEdges.values()],bends:[...proxyBends.values()],count:proxyNodes.length},weights:proxyWeights,samples,render,active:activeGroups,sourceActive:active.length,reduced};
}
