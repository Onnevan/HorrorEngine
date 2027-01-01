// Drive files are immutable by content. OAuth is kept only for the browser session.
import {restoreDrive,rememberDrive,forgetDrive} from './cloud-credentials.js?v=6569';
const root='https://www.googleapis.com/drive/v3/files',scope='https://www.googleapis.com/auth/drive.file';
const pref='he-drive-demo-v1',marker='heDemoV1';
let auth,loading,configuredClient;
function clearAuth(){auth=null;forgetDrive()}
function activeAuth(client=configuredClient){
 if(!client)return null;
 if(auth?.client_id===client&&auth.expires>Date.now())return auth;
 auth=restoreDrive(client);
 return auth
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export function driveRef(url){
 if(typeof url!=='string'||!url.startsWith(root+'/'))return null;
 const u=new URL(url),id=/^\/drive\/v3\/files\/([\w-]+)$/.exec(u.pathname)?.[1],hash=/^#([a-f0-9]{64})\.[a-z0-9]+$/.exec(u.hash)?.[1];
 return id&&hash&&u.searchParams.get('alt')==='media'?{id,hash}:null
}
function google(){
 if(window.google?.accounts?.oauth2)return Promise.resolve();
 return loading??=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;
  script.onload=resolve;script.onerror=()=>{loading=null;reject(Error('No se pudo cargar Google Identity Services'))};document.head.append(script)
 })
}
function authorize(client_id,chooseAccount=false){
 return new Promise((resolve,reject)=>{
  const fail=()=>reject(Error('Google Drive no conectado. Comprueba el origen web y permite la ventana emergente.'));
  window.google.accounts.oauth2.initTokenClient({client_id,scope,include_granted_scopes:false,error_callback:fail,callback:r=>{
   if(!r.access_token||r.error)return fail();
   auth={token:r.access_token,expires:Date.now()+1000*(Number(r.expires_in||3600)-45),client_id};rememberDrive(auth);resolve()
  }}).requestAccessToken({prompt:chooseAccount?'select_account':''})
 })
}
async function request(url,opts={}){
 if(!activeAuth())throw Error('Conecta Google Drive de nuevo y repite el guardado.');
 const u=new URL(url);
 if(u.origin!=='https://www.googleapis.com'||!/^\/(upload\/)?drive\/v3\/files(\/|$)/.test(u.pathname))throw Error('Destino de Drive inválido');
 const res=await fetch(url,{...opts,headers:{...opts.headers,Authorization:'Bearer '+auth.token},redirect:'error',cache:'no-store'});
 if(res.status===401)clearAuth();
 if(!res.ok){
  const error=await res.json().catch(()=>({}));
  throw Error('Drive '+res.status+' · '+(error.error?.errors?.[0]?.reason||'Comprueba permisos, cuota y conexión'))
 }
 return res
}
async function json(url,body){
 return (await request(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})).json()
}
async function find(q){
 const p=new URLSearchParams({q:"trashed=false and 'me' in owners and appProperties has { key='he' and value='"+marker+"' } and "+q,fields:'files(id,size,sha256Checksum)',spaces:'drive',pageSize:'10'});
 return (await json(root+'?'+p)).files||[]
}
async function send(folder,name,bytes,type,progress){
 const meta={name,parents:[folder],appProperties:{he:marker}},mime=type.split(';')[0]||'application/octet-stream';
 const start=await request('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size,sha256Checksum',{method:'POST',headers:{'Content-Type':'application/json','X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(bytes.length)},body:JSON.stringify(meta)});
 const session=start.headers.get('Location');
 if(!session||!session.startsWith('https://www.googleapis.com/upload/drive/'))throw Error('Google no devolvió una URL de subida accesible.');
 let from=0,probe=false,retries=0;
 for(;;){
  const end=Math.min(from+8*1024*1024,bytes.length);
  const headers={'Content-Type':mime,'Content-Range':'bytes '+(probe?'*':from+'-'+(end-1))+'/'+bytes.length};
  let res;
  try{res=await fetch(session,{method:'PUT',headers,body:probe?null:bytes.subarray(from,end),referrerPolicy:'no-referrer'})}catch{}
  if(!res||res.status>=500||res.status===429){
   if(++retries>4)throw Error('Subida a Drive interrumpida. Reintenta el guardado.');
   probe=true;await wait(700*2**retries);continue
  }
  if(res.ok)return res.json();
  if(res.status!==308)throw Error('Drive '+res.status+' · Subida incompleta. Reintenta el guardado.');
  const range=res.headers.get('Range')?.match(/^bytes=0-(\d+)$/i);
  const next=range?Number(range[1])+1:probe?0:end;
  if(next>bytes.length||next<=from&&++retries>4)throw Error('Google Drive no confirmó el bloque.');
  if(next>from)retries=0;
  from=next;probe=from>=bytes.length;
  progress('Drive · '+name.slice(0,10)+' · '+Math.floor(100*from/bytes.length)+' %')
 }
}
export async function verifyPublic(url,size,hash){
 if(!driveRef(url))throw Error('Referencia de Drive inválida');
 for(let i=0;i<4;i++){
  const r=await fetch(url,{credentials:'omit',headers:size===undefined?{Range:'bytes=0-0'}:{},cache:'no-store',referrerPolicy:'origin'});
  if(r.ok){
   if(size!==undefined){
    const bytes=await r.arrayBuffer();
    const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(bytes.byteLength!==size||actual!==hash)throw Error('Drive devolvió un archivo distinto del original')
   }else await r.body?.cancel();
   return
  }
  if(i===3)throw Error('Drive no permite la lectura pública ('+r.status+'). Revisa la clave web, su origen y los permisos del archivo. GitHub sin cambios.');
  await wait(600*(i+1))
 }
}
export function driveWriter(key,verify=verifyPublic){
 let folder;
 const seen=new Map();
 return async function put(name,bytes,type,progress){
  if(seen.has(name))return seen.get(name);
  if(!/^[a-f0-9]{64}\.[a-z0-9]+$/.test(name))throw Error('Nombre de recurso incorrecto');
  const hash=name.slice(0,64);
  if(!folder){
   const q="mimeType='application/vnd.google-apps.folder' and name='HorrorEngine Demo'";
   folder=(await find(q))[0]?.id||(await json(root,{name:'HorrorEngine Demo',mimeType:'application/vnd.google-apps.folder',appProperties:{he:marker}})).id;
   if(!folder||!/^[\w-]+$/.test(folder))throw Error('Carpeta de Drive inválida')
  }
  let f=(await find("'"+folder+"' in parents and name='"+name+"'")).find(x=>x.sha256Checksum===hash&&Number(x.size)===bytes.length);
  if(!f)f=await send(folder,name,bytes,type,progress);
  if(!f.id||!/^[\w-]+$/.test(f.id)||Number(f.size)!==bytes.length||f.sha256Checksum&&f.sha256Checksum!==hash)throw Error('Drive no confirmó el recurso '+name);
  const api=root+'/'+encodeURIComponent(f.id),permissions=(await json(api+'/permissions?fields=permissions(type,role)')).permissions||[];
  if(!permissions.some(p=>p.type==='anyone'&&p.role==='reader'))await json(api+'/permissions',{type:'anyone',role:'reader',allowFileDiscovery:false});
  const url=api+'?alt=media&key='+encodeURIComponent(key)+'#'+name;
  progress('Verificando archivo de Drive · '+name.slice(0,10));
  await verify(url,bytes.length,hash);
  seen.set(name,url);return url
 }
}

// The editor can retry a public download using the owner's active session.
// Build the endpoint from a validated file id and never forward arbitrary query parameters.
export function readWithDrive(url,range,signal){
 if(!activeAuth())return null;
 const file=driveRef(url);
 if(!file)return null;
 return fetch(root+'/'+file.id+'?alt=media',{
  headers:{Authorization:'Bearer '+auth.token,...(range?{Range:range}:{})},
  signal,cache:'no-store',credentials:'omit',redirect:'error'
 }).then(res=>{if(res.status===401)clearAuth();return res});
}
export function setupDrive(){
 const defaults={enabled:true,client:'176763305090-jajp5t404uvaqjqell6e12o1f15ek0qu.apps.googleusercontent.com',key:'AIzaSyApd4LltPtqu9TcFDO_VT8-TYK6EZcJTeE'};
 const el=id=>document.getElementById(id);
 let config=defaults;
 try{config=JSON.parse(localStorage.getItem(pref)||'null')||defaults}catch{}
 configuredClient=config.enabled?config.client:null;
 if(config.enabled){activeAuth();google().catch(()=>{})}
 function resume(){
  return new Promise((resolve,reject)=>{
   const dialog=document.createElement('dialog');
   dialog.innerHTML='<form method="dialog">Autoriza Google Drive para continuar el guardado.<br><button type="button">Continuar con Google</button><button>Cancelar</button></form>';
   document.body.append(dialog);
   dialog.onclose=()=>{dialog.remove();reject(Error('Guardado cancelado. Cambios locales conservados.'))};
   dialog.querySelector('button').onclick=()=>{
    dialog.onclose=()=>dialog.remove();
    dialog.close();
    resolve(authorize(config.client))
   };
   dialog.showModal()
  })
 }
 const ready=()=>!!activeAuth(config.client);
 function refresh(){
  el('heStorage').textContent=config.enabled?'GitHub + Drive · '+(ready()?'Conectado':'Se autorizará al verificar o subir recursos'):'Solo GitHub';
  el('heDrive').textContent=config.enabled?'Gestionar Google Drive':'Configurar Google Drive'
 }
 function open(){
  const d=document.createElement('dialog');
  d.style.cssText='width:min(440px,90vw);max-height:88dvh;overflow:auto;background:#20252d;color:#eef3f6;border:1px solid #53616b;border-radius:12px;padding:20px;font:14px/1.5 system-ui';
  d.innerHTML=`<form style="display:grid;gap:12px"><strong>Recursos de la demo pública</strong>
  <div>GitHub guardará las escenas y las referencias. Los archivos nuevos irán a la carpeta HorrorEngine Demo de Drive. Los recursos ya publicados en GitHub se conservan.</div>
  <details><summary>Configuración inicial de Google Cloud</summary>
  <ol><li>Activa <a style="color:#6edbcc" target="_blank" rel="noopener" href="https://console.cloud.google.com/apis/library/drive.googleapis.com">Google Drive API</a>.</li>
  <li>En Google Auth Platform configura el consentimiento y añade tu cuenta como usuario de prueba si la aplicación está en pruebas.</li>
  <li>Crea un <a style="color:#6edbcc" target="_blank" rel="noopener" href="https://console.cloud.google.com/apis/credentials">cliente OAuth web</a> con este origen JavaScript <code></code>.</li>
  <li>Crea una clave de navegador exclusiva. Restringe a Google Drive API y a este sitio web <code></code>.</li></ol></details>
  <label style="display:grid">ID de cliente OAuth web<input required name="client" autocomplete="off" placeholder="…apps.googleusercontent.com"></label>
  <label style="display:grid">Clave pública de navegador restringida<input required name="key" autocomplete="off" placeholder="AIza…"></label>
  <small>Nunca introduzcas el secreto OAuth ni una clave de servidor. La clave de navegador será visible en las URL públicas. El permiso de escritura caduca y se conserva durante esta sesión del navegador, incluso si recargas el editor.</small>
  <label style="display:flex;gap:9px"><input type="checkbox" required name="share">He restringido la clave y acepto que los recursos subidos sean legibles por cualquiera con el enlace.</label>
  <div role="status"></div><button type="submit">Conectar y usar Drive</button><button type="button" data-off>Usar solo GitHub</button><button type="button" data-close>Cancelar</button></form>`;
  const f=d.querySelector('form'),fields=f.elements,note=d.querySelector('[role=status]'),connect=d.querySelector('[type=submit]');
  const [a,b]=d.querySelectorAll('code');a.textContent=location.origin;b.textContent=location.origin+'/*';
  fields.client.value=config.client||'';fields.key.value=config.key||'';
  d.addEventListener('input',e=>e.stopPropagation());
  d.onclose=()=>d.remove();
  d.querySelector('[data-close]').onclick=()=>d.close();
  d.querySelector('[data-off]').onclick=()=>{clearAuth();configuredClient=null;config={...config,enabled:false};localStorage.setItem(pref,JSON.stringify(config));refresh();d.close()};
  f.onsubmit=async e=>{
   e.preventDefault();const client=fields.client.value.trim(),key=fields.key.value.trim();
   if(!/^[0-9]+-[\w-]+\.apps\.googleusercontent\.com$/.test(client)||!/^AIza[\w-]{35}$/.test(key)){note.textContent='Revisa el ID OAuth web y la clave de navegador.';return}
   connect.disabled=true;
   try{
    if(!window.google?.accounts?.oauth2){await google();note.textContent='Google listo. Pulsa Conectar de nuevo.';return}
    const previousClient=configuredClient;configuredClient=client;
    try{await authorize(client,true);if(!d.open){clearAuth();configuredClient=previousClient;return}
    await find("mimeType='application/vnd.google-apps.folder'");
    if(!d.open){clearAuth();configuredClient=previousClient;return}
    config={enabled:true,client,key};localStorage.setItem(pref,JSON.stringify(config));refresh();d.close()}catch(error){clearAuth();configuredClient=previousClient;throw error}
   }catch(error){note.textContent=error.message}finally{connect.disabled=false}
  };
  document.body.append(d);d.showModal();google().catch(e=>note.textContent=e.message)
 }
 el('heDrive').onclick=open;refresh();
 return {async connectReader(){
  if(!config.enabled){open();throw Error('Activa Google Drive y pulsa Reintentar modelos.')}
  if(ready())return;
  if(!window.google?.accounts?.oauth2){await google();throw Error('Google listo. Pulsa Conectar Drive y reintentar otra vez.')}
  try{await authorize(config.client);if(!ready())throw Error('Autorización no disponible.')}
  finally{refresh()}
 },logout(){clearAuth();refresh()},writer(){
  if(!config.enabled)return null;
  if(!ready()){open();return false}
  return driveWriter(config.key)
 },prepareWriter(verify){
  refresh();
  if(!config.enabled)return null;
  let put;
  async function ensure(){
  if(!ready()){
   el('heStorage').textContent='Esperando autorización de Google…';
   try{
    if(!window.google?.accounts?.oauth2)await google();
    if(navigator.userActivation?.isActive!==true)await resume();
    else await authorize(config.client);
    if(!ready())throw Error('Google no ha autorizado el guardado.');
   }finally{refresh()}
  }
  }
  const write=async (...args)=>{
   await ensure();
   try{return await (put??=driveWriter(config.key,verify))(...args)}finally{refresh()}
  };
  write.ensure=ensure;
  return write;
 }}
}
