import {applyEntityRotation} from './entity-transform.js?v=6567';
// HorrorEngine Studio — on-demand CPU previews and project shelf
import {renderThumbnailCPU} from './thumbnail-raster.js?v=6562';
export function createShelf({T,models,custom,modules,describeVersion,source,fit,geometry,place,placeModule,canRemove=()=>false,remove=()=>{},afterPreview=()=>{},releasePreview=()=>{},previewOnly=false,previewsEnabled=()=>true}){
 const by=id=>document.getElementById(id);
 const shelf=by('assetShelf'),grid=by('shelfGrid'),search=by('shelfSearch'),filter=by('shelfFilter');
 const cache=new Map(),jobs=new Map();
 let busy=false,suspended=false;
 async function render(item,aborted=()=>false){
  const cancelled=()=>suspended||!previewsEnabled()||aborted();
  if(cancelled())throw Error('Miniaturas suspendidas');
  const group=new T.Group(),owned=[];
  try{
   const entries=item.entities||[{src:item.path,w:1,h:1,depth:1,visual:{src:item.path,fit:'original'}}];
   for(const d of entries){
    const holder=new T.Group();holder.position.set(d.x||0,d.y||0,d.z||0);applyEntityRotation(holder,d);
    if(cancelled())throw Error('Miniatura cancelada');
    if(source(d)){const model=await fit(d,()=>!cancelled());if(!model)throw Error('Miniatura cancelada');if(cancelled()){releasePreview(model);throw Error('Miniatura cancelada')}holder.add(model)}
    else{
     const g=geometry(T,d),m=new T.MeshStandardMaterial({color:d.color??0x81949e,roughness:.72});
     owned.push(g,m);holder.add(new T.Mesh(g,m));
    }
    group.add(holder);
   }
   group.updateMatrixWorld(true);
   const bounds=new T.Box3(),box=new T.Box3();
   group.traverseVisible(o=>{
    if(o.isLight)o.visible=false;
    if(!o.isMesh)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    bounds.union(box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
   });
   const center=bounds.getCenter(new T.Vector3()),radius=bounds.getSize(new T.Vector3()).length()/2;
   if(!Number.isFinite(radius)||radius<=0)throw Error('Sin geometría');
   group.position.sub(center);
   const cam=new T.OrthographicCamera(-1,1,1,-1,.001*radius,radius*10);
   cam.position.set(.82,.56,1.25).normalize().multiplyScalar(4*radius);cam.lookAt(0,0,0);cam.updateMatrixWorld();
   bounds.translate(center.negate()).applyMatrix4(cam.matrixWorldInverse);
   const size=bounds.getSize(new T.Vector3()),aspect=256/176,h=Math.max(size.y,size.x/aspect)*.56;
   Object.assign(cam,{left:-h*aspect,right:h*aspect,top:h,bottom:-h});cam.updateProjectionMatrix();
   return await renderThumbnailCPU(T,group,cam,{cancelled});
  }finally{for(const r of owned)r.dispose();releasePreview(group);group.traverse(o=>o.userData.animationController?.stop?.());group.clear();try{afterPreview(item)}catch(e){console.warn('Miniatura',e)}}
 }
 // Share transparent thumbnails between the shelf and the play page in this tab.
 function thumbKey(path){return 'he.thumb.cpu.6559:'+path}
 function itemKey(item){return item.path||JSON.stringify([item.id,item.entities.map(d=>[source(d),d.color,d.blockShape,d.w,d.h,d.depth,d.rot,d.rotX,d.rotZ,d.x,d.y,d.z,d.visualScale])])}
 // Discard cached GPU thumbnails (including any black captures) from older builds.
 try{for(let i=sessionStorage.length-1;i>=0;i--){const k=sessionStorage.key(i);if(k?.startsWith('he.thumb.6528:'))sessionStorage.removeItem(k)}}catch{}
 function read(path){
  if(cache.has(path))return cache.get(path);
  if(path&&path.length<512)try{return sessionStorage.getItem(thumbKey(path))}catch{}
 }
 function remember(path,url){
  if(cache.size>=128)cache.delete(cache.keys().next().value);
  cache.set(path,url);
  if(path&&path.length<512&&url.startsWith('data:image/'))try{sessionStorage.setItem(thumbKey(path),url)}catch{}
 }
 if(previewOnly){
  let queue=Promise.resolve();
  return path=>queue=queue.catch(()=>{}).then(async()=>{
   const saved=read(path);if(saved)return saved;
   const url=await render({path});remember(path,url);return url
  });
 }
 async function drain(){
  if(busy||suspended||!previewsEnabled())return;busy=true;
  try{
   while(jobs.size&&!suspended&&previewsEnabled()){
    const [image,item]=jobs.entries().next().value;jobs.delete(image);
    if(!image.isConnected||!image.getClientRects().length)continue;
    const key=itemKey(item);
    try{
     let url=read(key);
     if(!url){url=await render(item,()=>!image.isConnected);remember(key,url)}
     if(image.isConnected)image.src=url;
    }catch{if(image.isConnected){image.alt='Sin vista previa';image.classList.add('unavailable')}}
    await new Promise(resolve=>requestAnimationFrame(resolve));
   }
  }finally{busy=false;if(!previewsEnabled())jobs.clear()}
 }
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(previewsEnabled()&&e.isIntersecting&&!e.target.hasAttribute('src'))jobs.set(e.target,e.target.previewItem);
   else jobs.delete(e.target);
  }
  drain();
 });
 function clear(el){
  for(const img of el.querySelectorAll('.assetThumb')){observer.unobserve(img);jobs.delete(img)}
  el.replaceChildren();
 }
 function thumbnail(button,item){
  const img=document.createElement('img');img.className='assetThumb';img.alt='';img.draggable=false;
  img.previewItem=item;button.prepend(img);const saved=read(itemKey(item));if(saved)img.src=saved;else observer.observe(img);
 }
 function refresh(){
  if(grid.hidden)return;
  clear(grid);
  const q=search.value.trim().toLocaleLowerCase(),mode=filter.value;
  const items=mode==='models'?[]:modules().map(p=>({...p,entities:p.entities?.length?p.entities:[p.entity]}));
  if(mode!=='prefabs')items.push(...(mode==='custom'?custom:models));
  const versions=describeVersion?.(items);
  for(const item of items){
   const info=versions?.get(item);
   if(!item.name?.toLocaleLowerCase().includes(q)&&!info?.tag.includes(q))continue;
   const b=document.createElement('button'),name=document.createElement('span');
   b.type='button';name.textContent=item.name;b.append(name);b.title='Colocar '+item.name;
   if(item.path){
    b.draggable=true;b.ondragstart=e=>{e.dataTransfer.setData('application/x-he-asset',item.id);e.dataTransfer.effectAllowed='copy'};
    b.onclick=()=>place(item);
   }else b.onclick=()=>placeModule(item);
   const card=document.createElement('div');card.className='shelfItem';card.append(b);
   if(info){
    const tag=document.createElement('button');tag.type='button';tag.textContent=info.tag;
    tag.style.cssText='position:absolute;top:5px;left:4px;z-index:2;padding:5px 6px;width:auto;height:auto;min-width:0;min-height:0;border:1px solid #59978c;border-radius:5px;background:#0e2024ed;color:#abf2e4;font:11px monospace';
    tag.title='Ver usos de '+item.name+' · '+info.tag;tag.setAttribute('aria-label',tag.title);
    tag.onclick=e=>{e.stopPropagation();window.alert(info.details())};card.append(tag);
   }
   if(item.path&&canRemove(item)){
    const del=document.createElement('button');del.type='button';del.className='shelfDelete';del.textContent='×';del.title='Quitar de la biblioteca: '+item.name;del.setAttribute('aria-label',del.title);
    del.onclick=e=>{e.stopPropagation();remove(item)};card.append(del);
   }
   grid.append(card);thumbnail(b,item);
  }
  if(!grid.children.length)grid.textContent=q?'Sin coincidencias':'Añade modelos o guarda una selección en Custom.';
 }
 search.oninput=filter.onchange=()=>{grid.scrollTop=0;refresh()};
 function fold(closed){
  shelf.classList.toggle('folded',closed);grid.hidden=closed;
  by('shelfToggle').setAttribute('aria-expanded',String(!closed));
  by('shelfToggle').textContent=closed?'▸ Recursos':'▾ Recursos';
  if(closed)clear(grid);else refresh();
 }
 by('shelfToggle').onclick=()=>{fold(!grid.hidden);try{localStorage.setItem('studio-shelf-folded',String(grid.hidden))}catch{}};
 let closed=innerHeight<600;try{const saved=localStorage.getItem('studio-shelf-folded');if(saved!==null)closed=saved==='true'}catch{}
 fold(closed);
 return {refresh,thumbnail,clear,suspend(){suspended=true;observer.disconnect();jobs.clear()}};
}

