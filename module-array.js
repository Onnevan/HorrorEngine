// Dimensions on the entity always describe one tile. Spans are local metres.
export function layout(d){
 const a=d.moduleArray, scale=Math.max(.01,Math.min(10,+d.visualScale||1));
 function axis(size,length,gap,enabled){
  const unit=Math.max(.001,size*scale),g=Math.max(0,+gap||0);
  const target=enabled?Math.max(unit*.51,+length||unit):unit;
  const count=Math.max(1,Math.min(128,Math.round((target+g)/(unit+g))));
  const span=a.fit&&enabled?Math.min(target,128*unit+127*g):count*unit+(count-1)*g;
  const tile=(span-(count-1)*g)/count;
  return {count,span,step:tile+g,scale:tile/unit};
 }
 const x=axis(d.w,a.width,a.gapX,true),z=axis(d.depth,a.depth,a.gapZ,a.grid);
 return {x,z,total:x.count*z.count};
}
export function summary(d){
 const {x,z}=layout(d);
 return x.count+' × '+z.count+' módulos · '+x.span.toFixed(2)+' × '+z.span.toFixed(2)+' m';
}
export function resizeArray(d,key,amount){
 const k=key[0]==='u'?'x':'z',side=key.endsWith('+')?1:-1;
 const span=layout(d)[k].span;
 const moduleArray={...d.moduleArray,[k==='x'?'width':'depth']:Math.max(.001,span+side*amount)};
 const end=layout({...d,moduleArray})[k].span;
 moduleArray[k==='x'?'width':'depth']=end;
 return {moduleArray,shift:side*(end-span)/2};
}

// Flatten static source transforms once. Only instance matrices change on drag.
export function repeatModel(T,wrapper,d){
 wrapper.updateMatrixWorld(true);
 const parts=[];
 let unsupported=false;
 wrapper.traverseVisible(o=>{
  if(o.isSkinnedMesh||o.isInstancedMesh||o.morphTargetInfluences?.length||o.isLine||o.isPoints)unsupported=true;
  if(o.isMesh)parts.push({source:o,base:o.matrixWorld.clone()});
 });
 if(unsupported||!parts.length)return false;
 wrapper.clear();
 wrapper.position.set(0,0,0);
 wrapper.scale.setScalar(1);
 const matrix=new T.Matrix4();
 wrapper.updateArray=row=>{
  const {x,z,total}=layout(row);
  for(const part of parts){
   const {source,base}=part;
   let batch=part.batch;
   if(!batch||batch.instanceMatrix.count<total){
    if(batch){wrapper.remove(batch);batch.dispose()}
    batch=part.batch=new T.InstancedMesh(source.geometry,source.material,2**Math.ceil(Math.log2(total)));
    batch.name=source.name;
    batch.castShadow=source.castShadow;
    batch.receiveShadow=source.receiveShadow;
    batch.userData.moduleBatch=true;
    wrapper.add(batch);
   }
   batch.count=total;
   for(let j=0;j<z.count;j++)for(let i=0;i<x.count;i++){
    matrix.makeScale(x.scale,1,z.scale);
    matrix.setPosition((i-(x.count-1)/2)*x.step,0,(j-(z.count-1)/2)*z.step);
    batch.setMatrixAt(j*x.count+i,matrix.multiply(base));
   }
   batch.instanceMatrix.needsUpdate=true;
   batch.computeBoundingBox();
   batch.computeBoundingSphere();
  }
 };
 wrapper.updateArray(d);
 return true;
}

export function arrayInspector(el,d,change,edit){
 const box=document.createElement('fieldset');
 box.innerHTML='<legend>Repetición modular</legend>';
 el.append(box);
 function button(title,fn){
  const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;box.append(b);
 }
 const a=d.moduleArray;
 if(!a){
  button('Crear array modular',()=>{change({width:d.w*(d.visualScale||1),grid:false,fit:false});edit()});
  return;
 }
 const {x,z}=layout(d);
 const label=document.createElement('p');label.textContent=summary(d);box.append(label);
 function field(title,key,value,check=false){
  const l=document.createElement('label'),input=document.createElement('input');
  l.textContent=title;
  if(check){input.type='checkbox';input.checked=!!value}
  else {input.type='number';input.min=0;input.step=.01;input.value=+value.toFixed(4)}
  input.onchange=()=>{
   if(!check&&(!Number.isFinite(input.valueAsNumber)||input.valueAsNumber<0)){input.value=value;return}
   change({...a,width:x.span,depth:z.span,[key]:check?input.checked:input.valueAsNumber});
  };
  l.append(input);box.append(l);
 }
 field('Cuadrícula X/Z','grid',a.grid,true);
 field('Ajustar piezas al tramo','fit',a.fit,true);
 field('Longitud X (m)','width',x.span);
 field('Separación X (m)','gapX',a.gapX||0);
 if(a.grid){field('Fondo Z (m)','depth',z.span);field('Separación Z (m)','gapZ',a.gapZ||0)}
 button('Editar bordes',edit);
 button('Volver a una pieza',()=>change(null));
}
