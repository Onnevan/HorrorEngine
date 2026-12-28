// Hardware quality profiles; scene appearance is inherited unless expressly overridden.
export const profileNames={high:'High End',standard:'Standard',mobile:'Mobile'};
export const profileDefaults={
 high:{antialias:'smaa',renderScale:1,giResolution:1,giQuality:'high',ssrQuality:'high',volumeQuality:'scene',volumeShadows:'scene',giMode:'scene',ssrMode:'scene'},
 standard:{antialias:'smaa',renderScale:.75,giResolution:.75,giQuality:'medium',ssrQuality:'optimized',volumeQuality:'medium',volumeShadows:'scene',giMode:'scene',ssrMode:'scene'},
 mobile:{antialias:'fxaa',renderScale:.75,giResolution:.5,giQuality:'medium',ssrQuality:'medium',volumeQuality:'low',volumeShadows:'off',giMode:'scene',ssrMode:'scene'}
};
const modes=['auto','scene',...Object.keys(profileNames)], choices={antialias:['off','fxaa','smaa'],renderScale:[1,.75,.5],giResolution:[1,.75,.5],giQuality:['low','medium','high'],ssrQuality:['low','medium','optimized','high'],volumeQuality:['scene','low','medium','high'],volumeShadows:['scene','on','off'],giMode:['scene','on','off'],ssrMode:['scene','on','off']};
export function normalizeProfiles(raw){
 const profiles={};for(const [id,preset] of Object.entries(profileDefaults)){const p={...preset};for(const [key,allowed] of Object.entries(choices)){const value=raw?.profiles?.[id]?.[key],v=typeof preset[key]==='number'?Number(value):value;if(allowed.includes(v))p[key]=v}profiles[id]=p}
 return {mode:modes.includes(raw?.mode)?raw.mode:'auto',profiles};
}
export function automaticProfile(device=globalThis.navigator,media=globalThis.matchMedia?.bind(globalThis)){
 const ua=device?.userAgent||'',platform=device?.platform||'';
 return /iPad|iPhone|iPod|Android|Mobile/i.test(ua)||(/Mac/i.test(platform)&&(device?.maxTouchPoints||0)>1)||(media?.('(pointer: coarse)').matches&&media?.('(hover: none)').matches)?'mobile':'standard';
}
export function resolveProfile(raw,override='project',detected=automaticProfile()){
 const config=normalizeProfiles(raw),mode=modes.includes(override)?override:config.mode;
 const id=mode==='auto'?(profileNames[detected]?detected:'standard'):mode;
 return {id,settings:config.profiles[id]||null};
}
export function applyProfile(post,selection){
 const base={...post},p=selection?.settings;if(!p)return base;
 for(const key of ['antialias','renderScale','giResolution','giQuality','ssrQuality'])base[key]=p[key];
 if(p.volumeQuality!=='scene')base.volumeQuality=p.volumeQuality;
 for(const [key,mode] of [['gi',p.giMode],['ssr',p.ssrMode],['volumeShadows',p.volumeShadows]])if(mode!=='scene')base[key]=mode==='on';
 return base;
}
export function setEffectQuality(fx,post){if(!fx)return;const q=post.giQuality??'high',r=post.ssrQuality??'optimized';fx.gi.resolutionScale=Number(post.giResolution)||1;fx.gi.sliceCount.value=q==='high'?3:q==='low'?1:2;fx.gi.stepCount.value=q==='high'?12:q==='low'?4:8;fx.gi._historyReady=false;fx.reflection.resolutionScale=r==='low'?.25:r==='high'?1:.5;fx.reflection.quality.value=r==='low'?.25:r==='medium'?.5:.75;fx.reflection.maxDistance.value=r==='low'?4:r==='medium'?8:12}

export const ipadPreset=Object.freeze({profile:'mobile',lamp:'direct',dualSky:true,width:40});
export function isIPad(device=globalThis.navigator){
 return /iPad/i.test(device?.userAgent||'')||(/Mac/i.test(device?.platform||'')&&device?.maxTouchPoints>1&&!/iPhone|iPod/i.test(device?.userAgent||''));
}
