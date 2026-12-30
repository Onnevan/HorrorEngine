import assert from 'node:assert/strict';
import {publishedAudioHash,audioStreamCandidate,preferAudioStream} from '../audio-stream.js';
const hash='a'.repeat(64),github='https://raw.githubusercontent.com/Onnevan/HorrorEngine/main/projects/assets/'+hash+'.mp3',drive='https://www.googleapis.com/drive/v3/files/asset?alt=media#'+hash+'.wav';
assert.equal(publishedAudioHash(github),hash);assert.equal(publishedAudioHash(drive),hash);assert.equal(publishedAudioHash('https://example.test/'+hash+'.mp3'),null);
assert.equal(audioStreamCandidate({type:'Sonido',audioData:github,audioLoop:false}),false);
assert.ok(audioStreamCandidate({type:'Sonido',audioData:github,audioMode:'Extradiegético',audioLoop:false}));
assert.ok(preferAudioStream({type:'Sonido',audioData:github,audioMode:'3D'}));
assert.ok(preferAudioStream({type:'Sonido',audioKey:'local',audioMode:'Ambiental'},new Blob(['small'])));
assert.equal(preferAudioStream({type:'Sonido',audioKey:'local',audioMode:'3D'},new Blob(['small'])),false);
let fetches=0,decodes=0,bufferStarts=0,ctx;
globalThis.fetch=async()=>{fetches++;return {ok:true,blob:async()=>new Blob(['mock audio'])}};
const param=()=>({value:0,setTargetAtTime(v){this.value=v},cancelScheduledValues(){}});
class Node{connect(n){return n}disconnect(){}}
class Context{
 constructor(){ctx=this;this.state='suspended';this.currentTime=1;this.destination=new Node()}
 createGain(){return Object.assign(new Node(),{gain:param()})}
 createPanner(){return Object.assign(new Node(),{positionX:{},positionY:{},positionZ:{}})}
 createMediaElementSource(element){assert.ok(!element.attached);element.attached=true;return new Node()}
 createBufferSource(){return Object.assign(new Node(),{playbackRate:param(),start(){bufferStarts++},stop(){}})}
 decodeAudioData(){decodes++;return Promise.resolve({length:1024,numberOfChannels:1})}
 resume(){this.state='running';return Promise.resolve()}
 close(){this.state='closed';return Promise.resolve()}
}
const elements=[];let blockNext=false;
class MockAudio{
 constructor(){this.plays=0;this.pauses=0;this.currentTime=0;elements.push(this)}
 load(){}
 play(){this.plays++;if(blockNext){blockNext=false;return Promise.reject(Object.assign(Error('gesture'),{name:'NotAllowedError'}))}return Promise.resolve()}
 pause(){this.pauses++}
 removeAttribute(k){delete this[k]}
}
globalThis.Audio=MockAudio;globalThis.AudioContext=Context;globalThis.document={addEventListener(){}};globalThis.window={addEventListener(){}};
const {spatialAudio}=await import('../spatial-audio.js');
const sound=spatialAudio(err=>assert.fail(err));
const music={id:'music',type:'Sonido',name:'Music',audioData:'https://example.test/track.mp3',audioMode:'Extradiegético',audioLoop:true};
const water={id:'water',type:'Sonido',name:'Water',audioData:'https://example.test/water.mp3',audioMode:'3D',audioLoop:true,audioFar:6};
sound.play(music);sound.play(water);
await sound.preload([music,water]);
assert.equal(elements.length,2);assert.equal(fetches,0);assert.equal(decodes,0);
assert.equal(elements[0].crossOrigin,'anonymous');assert.equal(elements[0].preload,'auto');
await sound.unlock();await new Promise(r=>setImmediate(r));
assert.equal(elements[0].plays,1);assert.equal(elements[0].pauses,1,'gesture priming does not consume intro');
const camera={updateMatrixWorld(){},matrixWorldInverse:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}};
const roots=new Map([['music',{position:{x:0,y:0,z:0},visible:true}],['water',{position:{x:2,y:0,z:0},visible:true}]]);
sound.update(camera,roots);await new Promise(r=>setImmediate(r));assert.equal(sound.stats().playing,2);assert.equal(fetches,0);
roots.get('water').position.x=12;ctx.currentTime+=.1;sound.update(camera,roots);ctx.currentTime+=.6;sound.update(camera,roots);
assert.equal(sound.stats().playing,1);roots.get('water').position.x=1;ctx.currentTime+=.1;sound.update(camera,roots);await new Promise(r=>setImmediate(r));assert.equal(sound.stats().playing,2);
const effect={id:'short',type:'Sonido',audioData:'https://example.test/short.wav',audioLoop:false,audioMode:'3D'};
sound.play(effect);await sound.preload([effect]);assert.equal(fetches,1);assert.equal(decodes,1);roots.set('short',{position:{x:0,y:0,z:0},visible:true});ctx.currentTime+=.1;sound.update(camera,roots);await new Promise(r=>setImmediate(r));assert.equal(bufferStarts,1);
sound.stop('music',true);assert.equal(elements[0].src,undefined);
const denied={...music,id:'denied',audioData:'https://example.test/denied.mp3'};sound.play(denied);await sound.preload([denied]);roots.set('denied',{position:{x:0,y:0,z:0},visible:true});blockNext=true;ctx.currentTime+=.1;sound.update(camera,roots);await new Promise(r=>setImmediate(r));assert.equal(sound.needsGesture(),true);
await sound.unlock();await new Promise(r=>setImmediate(r));assert.equal(sound.needsGesture(),false);
// If a server does not allow HTML range/media playback, fall back to decode.
const f=fetches,bs=bufferStarts,broken={...music,id:'broken',audioData:'https://example.test/unsupported.mp3'};
sound.play(broken);await sound.preload([broken]);roots.set('broken',{position:{x:0,y:0,z:0},visible:true});
ctx.currentTime+=.1;sound.update(camera,roots);await new Promise(r=>setImmediate(r));elements.at(-1).onerror();
await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));assert.equal(fetches,f+1);assert.equal(bufferStarts,bs+1);
sound.clear(true);assert.equal(sound.stats().streams,0);assert.equal(sound.stats().cached,0);
console.log('Audio streaming: no complete download/decode for looping media, gesture priming/retry, 3D distance pause/resume, buffered short sound, cleanup: OK');

// A published reference whose hash is already in the editor's clip database
// must stream the local Blob instead of touching the network.
const cached=new Blob(['mock cached bytes']);
globalThis.indexedDB={open(){
 const req={};queueMicrotask(()=>{req.result={transaction(){
  const tx={objectStore:()=>({get(k){const request={result:k===hash?cached:undefined};queueMicrotask(()=>tx.oncomplete());return request}})};return tx
 }};req.onsuccess()});return req
}};
const known={...music,id:'known',audioData:github};
sound.play(known);await sound.preload([known]);const cachedMedia=elements.at(-1);assert.ok(cachedMedia.src.startsWith('blob:'));
sound.clear(true);assert.equal(cachedMedia.src,undefined);
console.log('Audio streaming: exact local content-hash reuse: OK');
