import assert from 'node:assert/strict';
import {upload,remote,inspect,restore,snapshot,embed} from '../project-storage.js';
import {portable} from '../spatial-audio.js';
import {readFileSync} from 'node:fs';
const local=new Map(),clips=new Map(),files=new Map(),nativeFetch=fetch;
globalThis.localStorage={getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)};
globalThis.indexedDB={open(){
 const req={result:{transaction(){
  const tx={objectStore:()=>({get:k=>({result:clips.get(k)}),put:(v,k)=>clips.set(k,v)})};
  queueMicrotask(()=>tx.oncomplete());return tx;
 }}};
 queueMicrotask(()=>req.onsuccess());return req;
}};
globalThis.FileReader=class{
 async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload()}
};
let head='old',tree,denied=true,count=0;
globalThis.fetch=async (url,options={})=>{
 if(url.startsWith('data:')||url.startsWith('blob:'))return nativeFetch(url);
 if(url.includes('raw.githubusercontent'))return new Response(files.get(url.split('/main/')[1]).bytes);
 const path=new URL(url).pathname.split('HorrorEngine')[1],body=options.body&&JSON.parse(options.body),ok=Response.json.bind(Response);
 if(path==='/git/ref/heads/main')return ok({object:{sha:head}});
 if(path.startsWith('/git/commits/'))return ok({tree:{sha:head}});
 if(path.startsWith('/git/trees/'))return ok({tree:[...files.values()]});
 if(path.startsWith('/contents/'))return ok(files.get(path.slice(10)));
 if(path==='/git/blobs'){
  if(denied)return ok({message:'Resource not accessible by personal access token'},{status:403});
  count++;return ok({sha:body.content});
 }
 if(path==='/git/trees'){tree=body.tree;return ok({sha:'tree'})}
 if(path==='/git/commits'){assert.deepEqual(body.parents,[head]);return ok({sha:head+'1'})}
 if(path==='/git/refs/heads/main'){
  assert.equal(body.force,false);head=body.sha;
  for(const item of tree)files.set(item.path,{path:item.path,sha:item.sha||head,bytes:item.sha&&Buffer.from(item.sha,'base64'),content:item.content&&Buffer.from(item.content).toString('base64')});
  return ok({});
 }
 throw Error(path);
};
const p=JSON.parse(readFileSync(new URL('../projects/current.json',import.meta.url)));
const s=p.storage,w=s['horror-world'];
w.scenes.demo.name='Bosque';
clips.set('sound',new Blob(['clip'],{type:'audio/wav'}));
s['horror-level'].push({type:'Sonido',audioKey:'sound',steps:[{audioKey:'sound'}]});
s['horror-custom-models']=[{path:URL.createObjectURL(new Blob(['model']))}];
w.scenes.ronda.objects.push({image:'data:image/png;base64,YQ=='});
const project=await portable(p),base=(await inspect()).version;
const save=(data,v)=>upload(data,'dummy',()=>{},v);
await assert.rejects(save(project,base),/403.*personal access token/);
assert.equal(head,'old');
denied=false;
const saved=await save(project,base);
assert.equal(count,3);
await assert.rejects(save(project,base),/nube cambió/);
clips.clear();
const cloud=await remote();
assert.deepEqual(cloud.storage['horror-world'],JSON.parse(Buffer.from(files.get('levels/library.json').content,'base64')));
restore(await portable(await embed(cloud,true),true));
const loaded=snapshot(),sound=loaded.storage['horror-level'].at(-1);
assert.equal(sound.audioKey,sound.steps[0].audioKey);
assert.equal(await clips.get(sound.audioKey).text(),'clip');
assert.equal(loaded.storage['horror-world'].scenes.demo.name,'Bosque');
assert.match((await embed(loaded)).storage['horror-custom-models'][0].path,/^data:/);
await save(await portable(loaded),saved.version);
assert.equal(count,3);
console.log('Cloud round trip passed');
