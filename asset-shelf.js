// HorrorEngine Studio — on-demand previews and project shelf
export function createShelf({T,models,custom,modules,source,fit,geometry,place,placeModule,canRemove=()=>false,remove=()=>{},previewOnly=false,previewsEnabled=()=>true}){
 const by=id=>document.getElementById(id);
 const shelf=by('assetShelf'),grid=by('shelfGrid'),search=by('shelfSearch'),filter=by('shelfFilter');
 const cache=new Map(),jobs=new Map();
 let renderer,busy=false,disposeTimer,suspended=false,unavailable=false;
 function dropPreview(){
  const previous=renderer;renderer=null;
  try{previous?.dispose()}catch(e){console.warn('Miniaturas',e)}
 }const appleTouch=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);const readyAt=performance.now()+(appleTouch?2500:0);
 async function render(item){
  if(suspended)throw Error('Miniaturas suspendidas');
  if(!renderer){
   if(unavailable)throw Error('Sin contexto para miniaturas');
   const canvas=document.createElement('canvas');
   canvas.width=256;canvas.height=176;
   const opts={alpha:true,antialias:!appleTouch};
   const context=canvas.getContext('webgl2',opts);
   if(!context||context.isContextLost()){unavailable=true;throw Error('Sin contexto para miniaturas')}
   canvas.addEventListener('webglcontextlost',()=>{if(renderer?.domElement===canvas){unavailable=true;dropPreview()}});
   const r=new T.WebGPURenderer({canvas,context,forceWebGL:true,...opts});
   try{
    await r.init();
    if(suspended||context.isContextLost())throw Error('Miniaturas suspendidas');
    r.setClearColor(0,0);r.setSize(256,176,false);renderer=r;
   }catch(e){unavailable=true;try{r.dispose()}catch{}throw e}
  }
  const scene=new T.Scene(),group=new T.Group(),owned=[];
  scene.add(group,new T.HemisphereLight(0xfff8ec,0x939fae,1.8));
  for(const [x,y,z,power,color] of [[4,7,5,2.4,0xfff3df],[-4,3,-4,2,0xa0e7ff]]){
   const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);
  }
  try{
   const entries=item.entities||[{src:item.path,w:1,h:1,depth:1,visual:{src:item.path,fit:'original'}}];
   for(const d of entries){
    const holder=new T.Group();holder.position.set(d.x||0,d.y||0,d.z||0);holder.rotation.y=(d.rot||0)*Math.PI/180;
    if(source(d))holder.add(await fit(d));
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
   if(suspended||!renderer)throw Error('Miniaturas suspendidas');renderer.render(scene,cam);
   return renderer.domElement.toDataURL('image/webp',.84);
  }finally{for(const r of owned)r.dispose();group.traverse(o=>o.userData.animationController?.stop?.())}
 }
 // Share transparent thumbnails between the shelf and the play page in this tab.
 function thumbKey(path){return 'he.thumb.6528:'+path}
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
   clearTimeout(disposeTimer);
   try{const url=await render({path});remember(path,url);return url}
   finally{disposeTimer=setTimeout(dropPreview,1500)}
  });
 }
 async function drain(){
  if(busy||suspended||!previewsEnabled())return;busy=true;clearTimeout(disposeTimer);if(performance.now()<readyAt)await new Promise(r=>setTimeout(r,readyAt-performance.now()));
  try{
   while(jobs.size&&!suspended&&previewsEnabled()){
    const [image,item]=jobs.entries().next().value;jobs.delete(image);
    if(!image.isConnected||!image.getClientRects().length)continue;
    const key=item.path||JSON.stringify([item.id,item.entities.map(d=>[source(d),d.color,d.blockShape,d.w,d.h,d.depth,d.rot,d.x,d.y,d.z,d.visualScale])]);
    try{
     if(!cache.has(key)){
      const url=await render(item);
      remember(key,url);
     }
     if(image.isConnected)image.src=cache.get(key);
    }catch{image.alt='Sin vista previa';image.classList.add('unavailable')}
    await new Promise(resolve=>requestAnimationFrame(resolve));
   }
  }finally{busy=false;if(appleTouch&&renderer)disposeTimer=setTimeout(()=>{if(!busy)dropPreview()},30000);if(!previewsEnabled())jobs.clear()}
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
  img.previewItem=item;button.prepend(img);observer.observe(img);
 }
 function refresh(){
  if(grid.hidden)return;
  clear(grid);
  const q=search.value.trim().toLocaleLowerCase(),mode=filter.value;
  const items=mode==='models'?[]:modules().map(p=>({...p,entities:p.entities?.length?p.entities:[p.entity]}));
  if(mode!=='prefabs')items.push(...(mode==='custom'?custom:models));
  for(const item of items){
   if(!item.name?.toLocaleLowerCase().includes(q))continue;
   const b=document.createElement('button'),name=document.createElement('span');
   b.type='button';name.textContent=item.name;b.append(name);b.title='Colocar '+item.name;
   if(item.path){
    b.draggable=true;b.ondragstart=e=>{e.dataTransfer.setData('application/x-he-asset',item.id);e.dataTransfer.effectAllowed='copy'};
    b.onclick=()=>place(item);
   }else b.onclick=()=>placeModule(item);
   const card=document.createElement('div');card.className='shelfItem';card.append(b);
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
 return {refresh,thumbnail,clear,suspend(){suspended=true;observer.disconnect();jobs.clear();clearTimeout(disposeTimer);if(renderer){try{renderer.dispose()}catch(e){console.warn('Miniaturas',e)}renderer=null}}};
}

