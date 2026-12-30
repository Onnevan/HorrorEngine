import assert from 'node:assert/strict';
import {collectSceneAudio,createAudioCache} from '../audio-preload.js';
const music={type:'Sonido',audioMode:'Extradiegético',audioKey:'music'},ambient={type:'Sonido',audioKey:'spatial'},event={type:'Sonido',audioKey:'event',audioAuto:false},step={audioKey:'step'};
const plan=collectSceneAudio([ambient,event,music,{sounds:[{...music,event:'start'},{audioKey:'start',event:'start'}]}],{wood:[step]});
assert.deepEqual(plan.first.map(x=>x.audioKey),['music']);
assert.deepEqual(plan.later.map(x=>x.audioKey),['spatial','start','step','event']);
let decodes=0,fail=true;
const cache=createAudioCache(async d=>{decodes++;if(d.audioKey==='retry'&&fail){fail=false;throw Error('Network')}return {length:8,numberOfChannels:1}},{limit:64,protectedKey:k=>k==='music'});
const [a,b]=await Promise.all([cache.get(music),cache.get(music)]);assert.equal(a,b);assert.equal(decodes,1);
await cache.warm([ambient,event]);assert.equal(cache.stats().bytes,64);assert.equal(cache.stats().entries,2);
assert.equal(await cache.get(music),a);assert.equal(decodes,3);
await assert.rejects(cache.get({audioKey:'retry'}));await cache.get({audioKey:'retry'});assert.equal(decodes,5);
cache.clear();assert.deepEqual(cache.stats(),{entries:0,bytes:0});
console.log('Audio preload: priority, deduplication, bounded cache, retry and cleanup: OK');

// Exercise the actual audio runtime with a suspended fake AudioContext.
let decodeCount=0,starts=0;let ctx;
const param=()=>({value:0,setTargetAtTime(){},cancelScheduledValues(){}});
class Node{connect(n){return n}disconnect(){}}
class Context{
 constructor(){ctx=this;this.state='suspended';this.currentTime=1;this.destination=new Node()}
 createGain(){return Object.assign(new Node(),{gain:param()})}
 createBufferSource(){return Object.assign(new Node(),{playbackRate:param(),start(){starts++},stop(){}})}
 decodeAudioData(){decodeCount++;return Promise.resolve({length:1024,numberOfChannels:2})}
 resume(){this.state='running';return Promise.resolve()}
 close(){this.state='closed';return Promise.resolve()}
}
globalThis.AudioContext=Context;globalThis.document={addEventListener(){}};globalThis.window={addEventListener(){}};
const {spatialAudio}=await import('../spatial-audio.js');
const sound=spatialAudio(err=>assert.fail(err));
const clip={id:'music',name:'Music',audioData:'data:audio/wav;base64,AAAA',audioMode:'Ambiental'};
await sound.preload([clip]);
assert.equal(decodeCount,1);assert.equal(sound.ready(),false);assert.equal(starts,0);
sound.play(clip);await sound.unlock();assert.equal(sound.ready(),true);
const camera={updateMatrixWorld(){},matrixWorldInverse:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}};
const roots=new Map([['music',{position:{x:0,y:0,z:0},visible:true}]]);
sound.update(camera,roots);await new Promise(r=>setImmediate(r));assert.equal(starts,1);assert.equal(decodeCount,1);
sound.stop('music',true);sound.play(clip);ctx.currentTime+=.1;sound.update(camera,roots);await new Promise(r=>setImmediate(r));
assert.equal(starts,2);assert.equal(decodeCount,1);
await sound.oneShot(clip,.5);assert.equal(starts,3);assert.equal(decodeCount,1);
sound.clear(true);console.log('Audio runtime: decode while suspended, playback after unlock and decoded reuse: OK');
