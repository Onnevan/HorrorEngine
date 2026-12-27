import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8');
const editor=read('editor.js'),html=read('editor.html'),play=read('play-016.html');
const run=(code,ctx)=>vm.runInNewContext(code,ctx);
const between=(src,start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a+1);assert(a>=0&&b>a,start);return src.slice(a,b)};
let now=0,timers=[],starts=[];
const ctx={setTimeout(fn,ms){const t={fn,at:now+ms};timers.push(t);return t},clearTimeout(t){t.skip=true},modelURL:async x=>x,
GLTFLoader:class{loadAsync(x){starts.push(x);return new Promise(ok=>ctx.setTimeout(()=>ok({scene:{traverse(){}}}),x==='slow'?35000:11000))}}};
run(between(read('model-assets.js'),'const loader=','export async function assetStats').replace('export function','function'),ctx);
const tasks=Array.from({length:8},(_,i)=>ctx.loadAsset(i));
assert.equal(ctx.loadAsset(0),tasks[0]);
const pending=Promise.allSettled([...tasks,ctx.loadAsset('slow')]);
for(let i=0;i<50;i++){await new Promise(r=>setImmediate(r));timers.sort((a,b)=>a.at-b.at);const t=timers.shift();if(!t)break;now=t.at;if(!t.skip)t.fn()}
const results=await pending;
assert.equal(results.filter(x=>x.status==='fulfilled').length,8);
assert.match(results.at(-1).reason.message,/30 s/);
assert.equal(starts.length,9);
const mesh={isMesh:true,visible:true,userData:{},material:{visible:true}};
const camera={x:0,getWorldPosition(p){p.x=this.x;p.z=0}};
const root={...camera,x:65,visible:true,parent:true,userData:{importedTree:true},traverse(fn){fn(mesh)}};
const perf=run(read('outdoor-performance.js').replace(/^import .*$/m,'').replace('export function','function')+';outdoorPerformance({Vector3:class{}})',{updateLOD(){}});
for(const [time,x,hidden] of [[0,0,1],[190,0,1],[520,0,1],[750,19,1],[980,22,0]]){
 camera.x=x;assert.equal(perf.tick(camera,[root],time,true,false,50).hidden,hidden);assert.equal(mesh.visible,!hidden)
}
const batch={active:true,mesh:{instanceMatrix:{},setMatrixAt(i,v){this[i]=v}},entries:[0,1,2].map(id=>({id,m:{visible:true},matrix:id}))};
const tick=run('({'+between(read('static-batch.js'),'tick(){','release(id)').trim()+'})',{batches:[batch],outdoor:true,roots:new Map([0,1,2].map(id=>[id,root]))});
for(const ids of [[0,1,2],[2],[1],[],[0,2],[0,1,2]]){
 batch.entries.forEach(e=>e.m.visible=ids.includes(e.id));tick.tick();
 assert.equal(batch.mesh.count,ids.length);assert.deepEqual(ids.map((_,i)=>batch.mesh[i]),ids)
}
const change={revision:0,dirty:false,info(){}};
run(between(html,'function changed(','for(const event'),change);
for(const id of ['searchObjects','assetSearch'])change.changed({type:'input',target:{id}});
assert.equal(change.revision,0);change.changed({type:'he-change'});assert.equal(change.revision,1);
const lookup=run(between(read('entities.js'),'export function visualSource','export function setVisual').replace('export ','')+';visualSource',{resolveAsset:(id,f)=>id==='ok'?'new':f});
assert.equal(lookup({visual:{assetId:'ok',src:'old'}}),'new');assert.equal(lookup({src:'legacy'}),'legacy');
const world=JSON.parse(read('levels/library.json'));
for(const scene of Object.values(world.scenes)){
 const h={data:structuredClone(scene.objects),levels:scene.levels,activeLevel:0,post:scene.post||{},history:[],window:{dispatchEvent(){}},Event:class{}};
 run(editor.match(/function checkpoint\(\)\{[\s\S]*?\n\}/)[0],h);
 h.checkpoint();h.data[0].x=12345;h.checkpoint();assert.deepEqual(Array.from(h.history[0].rows,x=>JSON.parse(x)),scene.objects);
 console.log(scene.name,scene.objects.length);
}
assert(!play.includes('treeCull('));
console.log('OK');
