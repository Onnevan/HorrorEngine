// HorrorEngine Studio — workspace layout
(()=>{
 const menus=[...document.querySelectorAll('.studioMenu')];
 for(const m of menus)m.addEventListener('toggle',()=>{if(m.open)for(const other of menus)if(other!==m)other.open=false});
 document.addEventListener('pointerdown',e=>{for(const m of menus)if(!m.contains(e.target))m.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const m of menus)if(m.open){m.open=false;m.querySelector('summary').focus()}});
 for(const b of document.querySelectorAll('header button,.cluster button')){
  if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',b.textContent.trim()||b.title);
  if(!b.title)b.title=b.textContent.trim();
 }
 for(const panel of document.querySelectorAll('main>aside')){
  const left=panel.id==='leftPanel',key=left?'--left':'--right',lo=left?202:270,hi=left?370:460;
  const bar=document.createElement('div');bar.className='grip';bar.tabIndex=0;
  bar.setAttribute('role','separator');bar.setAttribute('aria-orientation','vertical');
  bar.setAttribute('aria-label',left?'Ancho de jerarquía':'Ancho de propiedades');
  bar.setAttribute('aria-valuemin',lo);bar.setAttribute('aria-valuemax',hi);
  const set=w=>{w=Math.min(hi,Math.max(lo,Math.round(w)));document.documentElement.style.setProperty(key,w+'px');bar.setAttribute('aria-valuenow',w)};
  const save=()=>{try{localStorage.setItem('studio-width'+key,bar.getAttribute('aria-valuenow'))}catch{}};
  let saved;try{saved=Number(localStorage.getItem('studio-width'+key))}catch{}
  set(saved||(left?238:312));
  bar.onpointerdown=e=>{bar.setPointerCapture(e.pointerId);e.preventDefault()};
  bar.onpointermove=e=>{if(bar.hasPointerCapture(e.pointerId))set(left?e.clientX:innerWidth-e.clientX)};
  bar.onlostpointercapture=save;
  bar.ondblclick=()=>{set(left?238:312);save()};
  bar.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();set(panel.offsetWidth+(left?1:-1)*(e.key==='ArrowRight'?10:-10));save()}};
  panel.append(bar);
 }
 document.getElementById('togglePanel').addEventListener('click',()=>{
  if(innerWidth<=700&&document.body.classList.contains('show-left'))document.body.classList.remove('show-left','hide-panel');
 });
})();