import {material,catalog} from './visuals.js?v=437';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
export function outdoorSettings(objects){return objects.find(d=>d.type==='Entorno')}
const skies=new Map();
// Disco de tamaño angular constante. El centro sigue al observador, no a su giro.
const skyBodies=new WeakMap();
export function updateSkyBody(scene,camera){
 const state=skyBodies.get(scene);
 if(!state)return;
 const {disk,dir,light,target,tanRadius}=state;
 disk.visible=!!camera.isPerspectiveCamera;
 if(!disk.visible)return;
 if(light){
  light.getWorldPosition(dir);
  light.target.getWorldPosition(target);
  dir.sub(target).normalize();
 }
 const distance=camera.far*.98/Math.hypot(1,tanRadius);
 camera.getWorldPosition(disk.position);
 disk.position.addScaledVector(dir,distance);
 disk.scale.setScalar(distance*tanRadius);
 disk.quaternion.setFromUnitVectors(state.face,dir);
}
export function outdoorLighting(scene,objects,enabled=true){skyBodies.delete(scene);const old=scene.getObjectByName('__outdoor');if(old){scene.remove(old);old.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}const d=outdoorSettings(objects);scene.background=new T.Color(d?d.skyColor??0x18263b:0x080808);if(!d)return;const g=new T.Group();g.name='__outdoor';if(d.skyTexture){let tex=skies.get(d.skyTexture);if(!tex){tex=new T.TextureLoader().load(d.skyTexture);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;skies.set(d.skyTexture,tex)}scene.background=tex}const elevation=(d.skyElevation??35)*Math.PI/180,azimuth=(d.skyAzimuth??135)*Math.PI/180,dir=new T.Vector3(Math.cos(elevation)*Math.sin(azimuth),Math.sin(elevation),Math.cos(elevation)*Math.cos(azimuth));if(d.skyBody&&d.skyBody!=='none'){
 const disk=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({
  color:d.skyBody==='moon'?0xdce5f4:0xffe1a0,toneMapped:false,depthWrite:false,fog:false
 }));
 disk.name='__skyBody';disk.renderOrder=-1000;disk.raycast=()=>{};
 const tanRadius=Math.tan((d.skyBodySize??2)*Math.PI/360);
 disk.position.copy(dir).multiplyScalar(80);disk.scale.setScalar(80*tanRadius);
 const face=new T.Vector3(0,0,-1);
 disk.quaternion.setFromUnitVectors(face,dir);
 skyBodies.set(scene,{disk,dir:dir.clone(),face,tanRadius,target:new T.Vector3(),light:null});
 g.add(disk)
}
if(enabled){g.add(new T.HemisphereLight(d.skyColor??0x18263b,0x34362c,d.skyIntensity??.35));const sun=new T.DirectionalLight(d.sunColor??0xc4d8ff,d.sunIntensity??.6);const extent=Math.max(d.w,d.depth)*.65;sun.position.copy(dir).multiplyScalar(Math.max(50,extent*2));sun.userData.skyLight=true;sun.castShadow=d.sunShadows!==false;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.5,far:Math.max(200,extent*5)});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.08;sun.shadow.bias=-.0002;g.add(sun);const body=skyBodies.get(scene);if(body)body.light=sun}scene.add(g)}
function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export function terrainHeight(d,x,z){const u=x/d.w,v=z/d.depth,p=(d.terrainSeed||1)*.017,A=d.relief||0;let h=A*(.42*Math.sin(u*7+p)*Math.cos(v*6-p)+.22*Math.sin(u*15+v*9+p)+.08*Math.sin(u*32-v*23));for(const pad of d.pads||[]){const distance=Math.hypot(x-pad.x,z-pad.z),t=T.MathUtils.smoothstep(distance,pad.radius,pad.radius+4);h=T.MathUtils.lerp(pad.y,h,t)}for(const stroke of d.strokes||[]){const t=1-T.MathUtils.smoothstep(Math.hypot(x-stroke.x,z-stroke.z),0,stroke.radius);h+=stroke.delta*t}return h+displacement(d,x,z)}
function batch(root){const parts=root.children.filter(m=>m.isMesh),geos=[];for(const m of parts){m.updateMatrix();const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrix);const c=new Float32Array(g.attributes.position.count*3);for(let i=0;i<c.length;i+=3){c[i]=m.material.color.r;c[i+1]=m.material.color.g;c[i+2]=m.material.color.b}g.setAttribute('color',new T.BufferAttribute(c,3));g.deleteAttribute('uv');geos.push(g)}const g=mergeGeometries(geos);for(const q of geos)q.dispose();if(!g)return;for(const m of parts){root.remove(m);m.geometry.dispose();m.material.dispose()}const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.9}));m.castShadow=m.receiveShadow=true;root.add(m);return m}
export function outdoorPlaceholder(d,root){if(d.terrain&&d.relief!==undefined){const nx=Math.min(160,Math.ceil(d.w)),nz=Math.min(160,Math.ceil(d.depth)),g=new T.PlaneGeometry(d.w,d.depth,nx,nz);g.rotateX(-Math.PI/2);const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=terrainHeight(d,x,z);p.setY(i,h);const shade=.85+.12*Math.sin(x*1.7+z*.8)+.06*Math.cos(z*3);const color=new T.Color(0x596347).multiplyScalar(shade);c.push(color.r,color.g,color.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*d.w,uv.getY(i)*d.depth);const m=new T.Mesh(g,d.material?material(d):new T.MeshStandardMaterial({vertexColors:true,roughness:1}));m.receiveShadow=true;m.userData.terrainBase=true;root.add(m);if(d.paintLayers?.length||d.roughStrokes?.length)updateGround(d,root,true);return true}if(!d.outdoorKind||d.outdoorKind==='scatter')return false;const mesh=(geo,color,x,y,z)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.9}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;root.add(m);return m};const rnd=random(d.seed||1),base=-d.h/2;if(d.outdoorKind==='tree'){const trunk=d.w*.055;mesh(new T.CylinderGeometry(trunk*.45,trunk,d.h*.88,8),0x554331,0,base+d.h*.44,0);if(d.treeType==='pine'){for(let i=0;i<5;i++){const q=i/5;mesh(new T.ConeGeometry(d.w*(.49-q*.35),d.h*.35,9),i%2?0x344c32:0x41593a,0,base+d.h*(.38+q*.58),0)}}else{for(let i=0;i<7;i++){const a=i*2.4,r=d.w*(.18+rnd()*.12),x=Math.cos(a)*r,z=Math.sin(a)*r,y=base+d.h*(.55+rnd()*.24);const start=new T.Vector3(0,base+d.h*.35,0),end=new T.Vector3(x,y,z),delta=end.clone().sub(start);const branch=mesh(new T.CylinderGeometry(trunk*.25,trunk*.55,delta.length(),6),0x594532,...start.clone().add(end).multiplyScalar(.5).toArray());branch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());const crown=mesh(new T.IcosahedronGeometry(d.w*.27,1),[0x405737,0x526742,0x354b30][i%3],x,y,z);crown.scale.set(1,1.15,1)}}}else if(d.outdoorKind==='cabin'){const wall=2.65,roofH=d.h-wall,front=d.depth/2,doorW=.95,doorH=2.1;mesh(new T.BoxGeometry(d.w,.22,d.depth),0x66635a,0,base+.11,0);mesh(new T.BoxGeometry(d.w,wall-.22,d.depth),0x78604a,0,base+(wall+.22)/2,0);for(let y=.35;y<wall;y+=.22){mesh(new T.BoxGeometry(d.w+.02,.025,.025),0x45382c,0,base+y,front+.012);mesh(new T.BoxGeometry(.025,.025,d.depth),0x45382c,d.w/2+.012,base+y,0)}mesh(new T.BoxGeometry(doorW,doorH,.07),0x433329,0,base+.22+doorH/2,front+.05);for(const x of [-d.w*.29,d.w*.29]){mesh(new T.BoxGeometry(1.05,1.05,.08),0x352c24,x,base+1.55,front+.05);mesh(new T.BoxGeometry(.88,.88,.09),0x28363a,x,base+1.55,front+.09);mesh(new T.BoxGeometry(.055,.9,.03),0x89715a,x,base+1.55,front+.15)}const half=d.w/2+.28,slope=Math.atan2(roofH,half),length=Math.hypot(half,roofH);for(const side of [-1,1]){const m=mesh(new T.BoxGeometry(length,.13,d.depth+.55),0x393330,side*half/2,base+wall+roofH/2,0);m.rotation.z=-side*slope}const shape=new T.Shape();shape.moveTo(-d.w/2,0);shape.lineTo(d.w/2,0);shape.lineTo(0,roofH);shape.closePath();mesh(new T.ExtrudeGeometry(shape,{depth:d.depth,bevelEnabled:false}),0x68513c,0,base+wall,-d.depth/2);mesh(new T.BoxGeometry(.5,1.4,.5),0x514b43,d.w*.28,base+d.h-.35,-d.depth*.22);mesh(new T.BoxGeometry(1.5,.18,.65),0x77736a,0,base+.09,front+.32)}else if(d.outdoorKind==='animal'){mesh(new T.BoxGeometry(d.w*.7,d.h*.45,d.depth*.6),0x796c59,0,0,0);mesh(new T.BoxGeometry(d.w*.3,d.h*.35,d.depth*.35),0x796c59,0,d.h*.22,-d.depth*.4);for(const x of [-1,1])for(const z of [-1,1])mesh(new T.BoxGeometry(d.w*.12,d.h*.45,d.depth*.12),0x51483e,x*d.w*.25,-d.h*.275,z*d.depth*.22)}else return false;const full=batch(root);if(d.outdoorKind==='tree'&&full){const simple=new T.Group();const trunk=new T.Mesh(new T.CylinderGeometry(d.w*.035,d.w*.055,d.h*.65,5),new T.MeshStandardMaterial({color:0x554331}));trunk.position.y=-d.h*.175;simple.add(trunk);const crown=new T.Mesh(d.treeType==='pine'?new T.ConeGeometry(d.w*.48,d.h*.75,6):new T.IcosahedronGeometry(d.w*.48,0),new T.MeshStandardMaterial({color:0x405737}));crown.position.y=d.h*.12;simple.add(crown);const low=batch(simple);simple.remove(low);low.visible=false;root.add(low);root.userData.treeLOD={full,low}}return true}
export function generateOutdoor(o,uid){const data=[],levels=[{id:'base',name:'Exterior',height:0}],rnd=random(o.seed||1);const add=(type,name,x,y,z,w,h,depth,extra={})=>{const d={id:uid(),type,name,x,y,z,w,h,depth,rot:0,color:0x777777,level:'base',...extra};data.push(d);return d};add('Entorno','Entorno exterior',0,0,0,o.width,1,o.depth,{skyColor:0x18263b,skyIntensity:.35,sunColor:0xc4d8ff,sunIntensity:.6});const terrain=add('Suelo','Terreno ondulado',0,0,0,o.width,Math.max(.2,o.relief||0),o.depth,{material:'',color:0x596347,terrain:true,relief:o.relief??6,terrainSeed:o.seed||1,pads:[]});const placed=[];for(const [kind,count,name] of [['cabin',o.cabins,'Cabaña'],['tree',o.trees,'Árbol'],['animal',o.animals,'Animal']])for(let i=0;i<count;i++){const w=kind==='cabin'?6+rnd()*2:kind==='tree'?2.8+rnd()*2.2:.7,h=kind==='cabin'?4.4:kind==='tree'?6+rnd()*7:1,depth=kind==='cabin'?5+rnd()*2:kind==='tree'?w:1.4;for(let j=0;j<100;j++){const x=(rnd()-.5)*(o.width-w-3),z=(rnd()-.5)*(o.depth-depth-3),radius=Math.hypot(w,depth)/2;if(Math.hypot(x,z)<6||placed.some(p=>Math.hypot(x-p.x,z-p.z)<radius+p.radius+1))continue;const y=terrainHeight(terrain,x,z);if(kind==='cabin')terrain.pads.push({x,z,y,radius:radius+1});placed.push({x,z,radius});add('GLB',name+' '+(i+1),x,y+h/2,z,w,h,depth,{terrainId:terrain.id,outdoorKind:kind,themeRole:'outdoor.'+kind,rot:rnd()*360,seed:Math.floor(rnd()*1e8),treeType:rnd()<.6?'pine':'broadleaf'});break}}add('Inicio','Inicio',0,terrainHeight(terrain,0,0)+.2,0,.4,.4,.4,{terrainId:terrain.id});return {data,levels}}

// Correcciones de altura sobre la misma retícula que dibuja el terreno.
function grid(d){return [Math.min(160,Math.ceil(d.w)),Math.min(160,Math.ceil(d.depth))]}
function displacement(d,x,z){
 const a=d.sculpt;if(!a)return 0;
 const [n,m]=grid(d),u=Math.max(0,Math.min(n,(x/d.w+.5)*n)),v=Math.max(0,Math.min(m,(z/d.depth+.5)*m));
 const i=Math.min(n-1,Math.floor(u)),j=Math.min(m-1,Math.floor(v)),k=j*(n+1)+i;
 const h=a[k]||0,b=a[k+1]||0,c=a[k+n+1]||0,e=a[k+n+2]||0;
 return u-i+v-j<=1?h+(b-h)*(u-i)+(c-h)*(v-j):e+(c-e)*(i+1-u)+(b-e)*(j+1-v)
}
export function sculpt(d,kind,x,z,r,strength,hard,target){
 const [n,m]=grid(d),dx=d.w/n,dz=d.depth/m,changes=[];
 const height=(i,j)=>terrainHeight(d,Math.max(0,Math.min(n,i))*dx-d.w/2,Math.max(0,Math.min(m,j))*dz-d.depth/2);
 r=Math.max(r,Math.hypot(dx,dz)*.8);
 for(let j=Math.max(0,Math.floor((z+d.depth/2-r)/dz));j<=Math.min(m,(z+d.depth/2+r)/dz);j++)
 for(let i=Math.max(0,Math.floor((x+d.w/2-r)/dx));i<=Math.min(n,(x+d.w/2+r)/dx);i++){
  const t=Math.hypot(i*dx-d.w/2-x,j*dz-d.depth/2-z)/r;
  if(t>=1)continue;
  const f=1-T.MathUtils.smoothstep(t,0.95*hard,1),h=height(i,j);
  let delta;
  if(kind==='smooth')delta=((height(i-1,j)+height(i+1,j)+height(i,j-1)+height(i,j+1))/4-h)*Math.min(.85,strength*.5);
  else if(kind==='flatten')delta=(target-h)*Math.min(1,strength);
  else if(kind==='crease')delta=strength*(.25*Math.exp(-((t-.58)**2)/.035)-Math.exp(-t*t/.1));
  else delta=kind==='lower'?-strength:strength;
  changes.push([j*(n+1)+i,delta*f])
 }
 const a=d.sculpt??={};
 for(const [k,v] of changes)a[k]=Math.round(((a[k]||0)+v)*10000)/10000
}
export function settle(d,q){
 const x=q.x-d.x,z=q.z-d.z,H=(u,v)=>terrainHeight(d,u,v);
 q.y=d.y+H(x,z)+q.h/2+(q.scatterOffset||0);
 const nx=H(x-.5,z)-H(x+.5,z),nz=H(x,z-.5)-H(x,z+.5);
 if(q.alignGround)q.groundNormal=[nx,1,nz];else delete q.groundNormal;
 return Math.atan(Math.hypot(nx,nz))*180/Math.PI
}
export function orientGround(d,root){
 if(d.groundNormal){
  const n=new T.Vector3(...d.groundNormal).normalize();
  root.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n));
  root.position.addScaledVector(n,d.h/2);root.position.y-=d.h/2
 }
}
const painted=new WeakMap(),tiles=new Map();
export function terrainTile(id,refresh=()=>{},d){
 const spec=d?.terrainTiles?.find(q=>q.id===id)||catalog.materials[id];
 if(tiles.has(id)){
  const item=tiles.get(id);if(item.wait)item.wait.add(refresh);return item.canvas
 }
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const side=id.startsWith('user-')?512:256;
 canvas.width=canvas.height=side;
 const item={canvas};tiles.set(id,item);
 const rgb=({':road':[137,108,78],':bog':[59,61,40],':grass':[83,104,55],':gravel':[122,120,112],':asphalt':[69,72,76],':pavers':[141,135,124],':rock':[113,106,98],':sand':[206,177,128],':mud':[85,60,43]})[id]||[112,98,78];
 let seed=3187;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const img=ctx.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const a=x*Math.PI/128,b=y*Math.PI/128,k=(y*256+x)*4;
  const grain=(rand()-.5)*(id===':gravel'?93:38)+9*Math.sin(a*3+Math.sin(b*5))*Math.cos(b*2)+7*Math.cos(9*b+4*Math.sin(a*2));
  for(let i=0;i<3;i++)img.data[k+i]=rgb[i]+grain;
  img.data[k+3]=255
 }
 ctx.putImageData(img,0,0);
 if(side>256)ctx.drawImage(canvas,0,0,256,256,0,0,side,side);
 for(let i=0;i<900;i++){
  ctx.fillStyle=rand()<.5?'#231c1650':'#e1d7af45';ctx.beginPath();
  ctx.ellipse(rand()*256,rand()*256,id===':gravel'?3:1,id===':grass'?5:1.6,rand()*Math.PI,0,7);ctx.fill()
 }
 if(id===':asphalt'){
  ctx.fillStyle='#14171b42';
  for(let i=0;i<2;i++)ctx.fillRect(44+i*130,0,35,256);
  ctx.fillStyle='#d5ccad';ctx.fillRect(125,40,6,128);
  for(let i=0;i<190;i++){ctx.fillStyle='#30333870';ctx.fillRect(124+rand()*7,40+rand()*128,2,2)}
 }
 if(id===':pavers'){
  for(let row=0;row<8;row++)for(let col=-1;col<4;col++){
   const x=col*64+row%2*32,y=row*32;
   ctx.fillStyle='rgba(38,32,28,'+rand()*.32+')';ctx.fillRect(x,y,64,32);
   ctx.strokeStyle='#39362f';ctx.lineWidth=2;ctx.strokeRect(x,y,64,32);
   ctx.strokeStyle='#d8d1bc88';ctx.lineWidth=1;ctx.strokeRect(x+2,y+2,60,28)
  }
  for(let y=32;y<256;y+=64)ctx.drawImage(canvas,224,y,32,32,0,y,32,32)
 }
 if(id===':rock'||id===':mud'){
  const points=Array.from({length:id===':rock'?21:43},()=>[rand()*256,rand()*256,rand()]);
  const layer=ctx.getImageData(0,0,256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   let near=Infinity,next=Infinity,tone=0;
   for(let j=0;j<points.length;j++){
    const pt=points[j],dx=Math.abs(x-pt[0]),dy=Math.abs(y-pt[1]),dist=Math.min(dx,256-dx)**2+Math.min(dy,256-dy)**2;
    if(dist<near){next=near;near=dist;tone=pt[2]}else if(dist<next)next=dist
   }
   const edge=Math.sqrt(next)-Math.sqrt(near);
   const v=id===':rock'?tone*48-20-Math.max(0,8-edge)*7:Math.sin(edge*.18)*5-Math.max(0,1.3-edge)*18;
   for(let j=0;j<3;j++)layer.data[(y*256+x)*4+j]+=v
  }
  ctx.putImageData(layer,0,0)
 }
 if(spec?.map){
  const im=new Image();im.crossOrigin='anonymous';item.wait=new Set([refresh]);
  im.onload=()=>{ctx.drawImage(im,0,0,side,side);const wait=item.wait;delete item.wait;for(const f of wait)f()};
  im.onerror=()=>{delete item.wait;console.warn('Textura de terreno no disponible',id)};
  im.src=spec.map
 }
 return canvas
}
function paintSurface(d){
 let state=painted.get(d);
 if(!state){
  const canvas=document.createElement('canvas'),scale=Math.min(16,2048/Math.max(d.w,d.depth));
  canvas.width=Math.ceil(d.w*scale);canvas.height=Math.ceil(d.depth*scale);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.repeat.set(1/d.w,1/d.depth);
  const mat=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,roughness:.94});
  state={ctx:canvas.getContext('2d'),mat,count:0,refresh:()=>{state.count=0;paintSurface(d)}};
  painted.set(d,state)
 }
 const {ctx,mat}=state;
 if(state.count===d.paintLayers.length)return mat;
 if(!state.count)ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
 ctx.setTransform(ctx.canvas.width/d.w,0,0,ctx.canvas.height/d.depth,ctx.canvas.width/2,ctx.canvas.height/2);
 while(state.count<d.paintLayers.length){
  const {x,z,r,hard,alpha,id,meters}=d.paintLayers[state.count++];
  const tile=terrainTile(id,state.refresh,d),pat=ctx.createPattern(tile,'repeat');
  pat.setTransform(new DOMMatrix().scale(meters/tile.width));
  const mask=ctx.createRadialGradient(x,z,0,x,z,r);
  mask.addColorStop(0,'black');mask.addColorStop(hard*.95,'black');mask.addColorStop(1,'transparent');
  ctx.save();ctx.globalAlpha=alpha;
  if(id===':clear'){ctx.globalCompositeOperation='destination-out';ctx.fillStyle=mask;ctx.fillRect(x-r,z-r,2*r,2*r)}
  else{
   const unit=ctx.canvas.width/d.w,size=Math.ceil(r*2*unit)+2;
   const tmp=state.tmp??=document.createElement('canvas');
   if(tmp.width!==size||tmp.height!==size)tmp.width=tmp.height=size;else{const old=tmp.getContext('2d');old.setTransform(1,0,0,1,0,0);old.clearRect(0,0,size,size);old.globalCompositeOperation='source-over'}
   const c=tmp.getContext('2d');c.setTransform(unit,0,0,unit,(r-x)*unit,(r-z)*unit);
   c.fillStyle=pat;c.fillRect(x-r,z-r,2*r,2*r);
   c.globalCompositeOperation='destination-in';c.fillStyle=mask;c.fillRect(x-r,z-r,2*r,2*r);
   ctx.drawImage(tmp,x-r,z-r,size/unit,size/unit)
  }
  ctx.restore()
 }
 mat.map.needsUpdate=true;return mat
}

const roughSurfaces=new WeakMap();
function applyRoughness(d,root,base){
 let state=roughSurfaces.get(d);
 if(!state){
  const canvas=document.createElement('canvas'),s=Math.min(10,1024/Math.max(d.w,d.depth));
  canvas.width=Math.ceil(d.w*s);canvas.height=Math.ceil(d.depth*s);
  const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
  texture.repeat.set(1/d.w,1/d.depth);
  const original=base.material;
  state={ctx,texture,original,count:0,material:original.clone()};
  roughSurfaces.set(d,state)
 }
 if(base.material!==state.material&&base.material!==state.original){
  state.original=base.material;state.material=base.material.clone();state.count=0
 }
 const {ctx,texture,original,material}=state;
 const canvas=ctx.canvas;
 if(!state.count){
  const grey=Math.round(255*original.roughness);
  ctx.fillStyle='rgb('+grey+','+grey+','+grey+')';ctx.fillRect(0,0,canvas.width,canvas.height);
  const src=original.roughnessMap;
  if(src?.image?.width){
   const pat=ctx.createPattern(src.image,'repeat');
   pat.setTransform(new DOMMatrix().scale(canvas.width/(src.image.width*d.w*src.repeat.x),canvas.height/(src.image.height*d.depth*src.repeat.y)));
   ctx.fillStyle=pat;ctx.fillRect(0,0,canvas.width,canvas.height)
  }
 }
 if(state.count<d.roughStrokes.length){
  ctx.save();ctx.setTransform(canvas.width/d.w,0,0,canvas.height/d.depth,canvas.width/2,canvas.height/2);
  while(state.count<d.roughStrokes.length){
   const {x,z,r,hard,alpha,value}=d.roughStrokes[state.count++];
   const c=Math.round(value*255),rgb=c+','+c+','+c;
   const grad=ctx.createRadialGradient(x,z,0,x,z,r);
   grad.addColorStop(0,'rgb('+rgb+')');grad.addColorStop(.95*hard,'rgb('+rgb+')');grad.addColorStop(1,'rgba('+rgb+',0)');
   ctx.globalAlpha=alpha;ctx.fillStyle=grad;ctx.fillRect(x-r,z-r,2*r,2*r)
  }
  ctx.restore();texture.needsUpdate=true
 }
 base.material=material;
 for(const mesh of root.children)if(mesh===base||mesh.userData.terrainPaint){
  const m=mesh.material;
  if(m.roughnessMap!==texture){m.roughnessMap=texture;m.roughness=1;m.needsUpdate=true}
 }
}

export function updateGround(d,root,paint){
 const base=root?.children.find(o=>o.userData.terrainBase);if(!base)return;
 const g=base.geometry;
 if(!paint){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,terrainHeight(d,p.getX(i),p.getZ(i)));
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return
 }
 if(d.paintLayers?.length){
  const mat=paintSurface(d);
  if(!root.children.some(o=>o.userData.terrainPaint)){
   const layer=new T.Mesh(g,mat);layer.userData.terrainPaint=true;layer.userData.sharedGeometry=true;
   layer.receiveShadow=true;layer.raycast=()=>{};root.add(layer)
  }
 }
 if(d.roughStrokes?.length)applyRoughness(d,root,base)
}
