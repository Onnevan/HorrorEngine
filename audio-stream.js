// Immutable published audio names use the SHA-256 of the uploaded bytes.
export function publishedAudioHash(url){
 if(typeof url!=='string')return null;
 try{
  const u=new URL(url);
  if(u.origin==='https://raw.githubusercontent.com'&&u.pathname.startsWith('/Onnevan/HorrorEngine/main/projects/assets/'))return /^([a-f0-9]{64})\.[a-z0-9]+$/i.exec(u.pathname.split('/').at(-1))?.[1]||null;
  if(u.origin==='https://www.googleapis.com'&&u.pathname.startsWith('/drive/v3/files/')&&u.searchParams.get('alt')==='media')return /^#([a-f0-9]{64})\.[a-z0-9]+$/i.exec(u.hash)?.[1]||null;
 }catch{}
 return null;
}
export function audioStreamCandidate(d){
 const music=d?.type==='Sonido'&&d.audioMode&&d.audioMode!=='3D';
 return !!(music||d?.audioLoop!==false&&(d?.type==='Sonido'||d?.audioOwner||d?.audioMode))&&!!(d?.audioKey||d?.audioData);
}
export function audioStreamURL(d){return /^https?:\/\//i.test(d?.audioData||'')?d.audioData:null}
export function preferAudioStream(d,blob){
 if(!audioStreamCandidate(d))return false;
 if(audioStreamURL(d)&&!blob)return true;
 return !!blob&&(d.audioMode&&d.audioMode!=='3D'||blob.size>=1024*1024);
}
export function createMediaStream(d,{blob=null,AudioClass=globalThis.Audio}={}){
 if(!AudioClass)return null;
 const element=new AudioClass(),url=blob?URL.createObjectURL(blob):audioStreamURL(d);
 if(!url)return null;
 if(!blob)element.crossOrigin='anonymous';
 element.preload='auto';element.loop=d.audioLoop!==false;
 element.playbackRate=Math.max(.5,Math.min(2,Number(d.audioPitch)||1));
 element.src=url;
 const stream={element,url:blob?url:null,playing:false,pending:null,blocked:false,epoch:0};
 element.load();
 return stream;
}
export function disposeMediaStream(stream){
 if(!stream)return;
 stream.epoch++;stream.element.onerror=null;stream.element.onended=null;
 stream.element.pause();stream.element.removeAttribute('src');stream.element.load();
 if(stream.url)URL.revokeObjectURL(stream.url);
}
