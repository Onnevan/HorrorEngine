import {isGPUFault,disposeGPUResources,releaseRenderer} from './gpu-recovery.js?v=657';
import {createPlanarGlass} from './planar-glass.js?v=6576';
import {createVolume} from './volumetric.js?v=6526';
import {fxaa} from 'three/addons/tsl/display/FXAANode.js';
import {smaa} from 'three/addons/tsl/display/SMAANode.js';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import * as T from 'three';
import {renderOutput,screenCoordinate,mix,pass,mrt,output,normalView,diffuseColor,roughness,metalness,vec2,vec3,vec4,float,uv,texture,uniform,directionToColor,colorToDirection,sample,Fn,If,abs,perspectiveDepthToViewZ,getViewPosition,getScreenPosition} from 'three/tsl';
import {ssgi} from './ssgi-hdr.js?v=6603';
import {ssr} from 'three/addons/tsl/display/SSRNode.js';
// Three r183 retries a failed placeholder through createDefaultTexture itself.
function guardTextureFallback(renderer){
 const utils=renderer.backend?.textureUtils;
 if(typeof utils?.createDefaultTexture!=='function')return;
 const original=utils.createDefaultTexture;
 let active=false;
 // Keep the outer request when Three retries with an anonymous 1x1 texture.
 const create=utils.createTexture;
 if(typeof create==='function')utils.createTexture=function(texture,options,...rest){
  try{return create.call(this,texture,options,...rest)}
  catch(e){
   if(!active&&e?.message?.includes('falló la textura de reserva')){
    const name=String(texture?.name||texture?.id||'sin nombre').slice(0,64);
    const size=(options?.width??texture?.image?.width??'?')+'×'+(options?.height??texture?.image?.height??'?');
    throw new Error(e.message+' · Solicitud '+name+' '+size+' · '+(options?.format||texture?.format)+'/'+texture?.type,{cause:e});
   }
   throw e;
  }
 };
 utils.createDefaultTexture=function(texture){
  if(active)throw new Error('GPUDevice.createTexture: falló la textura de reserva (formato '+texture?.format+', tipo '+texture?.type+')');
  active=true;
  try{return original.call(this,texture)}finally{active=false}
 };
}
// Three r183 prepares the final typed array before mapping the GPU buffer.
// On Safari keep the failed allocation local so it can be released before retrying.
function guardAttributeUpload(renderer){
 const backend=renderer.backend,utils=backend?.attributeUtils,device=backend?.device;
 if(!utils?.createAttribute||!device?.queue?.writeBuffer||!(/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)))return;
 const original=utils.createAttribute;
 utils.createAttribute=function(attribute,usage){
  let mapped,descriptor;
  const context=Object.create(this);
  context.backend={get:key=>backend.get(key),device:{createBuffer(desc){
   descriptor=desc;
   mapped=device.createBuffer(desc);
   return mapped;
  }}};
  try{return original.call(context,attribute,usage)}
  catch(error){
   if(!mapped)throw error;
   try{mapped.destroy()}catch{}
   if(error?.name!=='RangeError'||!descriptor.mappedAtCreation)throw error;
   const source=this._getBufferAttribute(attribute),array=source.array;
   const bytes=array.byteLength,size=descriptor.size;
   if(!bytes||size!==Math.ceil(bytes/4)*4)throw error;
   let buffer;
   try{
    if(size>device.limits.maxBufferSize)throw Error('Supera maxBufferSize');
    buffer=device.createBuffer({...descriptor,mappedAtCreation:false,usage:usage|GPUBufferUsage.COPY_DST});
    const aligned=bytes-bytes%4;
    for(let offset=0;offset<aligned;offset+=1048576){
     const n=Math.min(1048576,aligned-offset);
     device.queue.writeBuffer(buffer,offset,new Uint8Array(array.buffer,array.byteOffset+offset,n));
    }
    if(bytes>aligned){
     const tail=new Uint8Array(4);
     tail.set(new Uint8Array(array.buffer,array.byteOffset+aligned,bytes-aligned));
     device.queue.writeBuffer(buffer,aligned,tail);
    }
    backend.get(source).buffer=buffer;
   }catch(e){
    buffer?.destroy();
    throw new Error('GPUDevice.createBuffer · '+(source.name||array.constructor.name)+' · '+bytes+' bytes · '+e.message,{cause:e});
   }
  }
 };
}
export async function createRenderer(pixelRatio=.75,{safe=false,forceWebGL=false,retry=true,onRetry=()=>{}}={}){
 async function attempt(ratio,reduced){const renderer=new T.WebGPURenderer({powerPreference:'high-performance',forceWebGL,antialias:false,trackTimestamp:!reduced&&new URLSearchParams(location.search).get('gpuProfile')==='1'});try{renderer.setPixelRatio(ratio);await renderer.init();guardTextureFallback(renderer);guardAttributeUpload(renderer);renderer.heStartupReduced=reduced;return renderer}catch(e){
 // A failed init has no animation loop. Starting one to stop it retries init.
 disposeGPUResources([renderer]);throw e}}
 try{return await attempt(safe?Math.min(.5,pixelRatio):pixelRatio,safe)}catch(e){if(safe||!retry||!isGPUFault(e))throw e;onRetry(e);await new Promise(resolve=>setTimeout(resolve,250));return await attempt(Math.min(.5,pixelRatio),true)}
}
export function createGI(renderer,scene,camera,{allowPlanar=()=>true}={}){const pipeline=new T.RenderPipeline(renderer),p=pass(scene,camera);
const glassMask=uniform(0).onReference(({object})=>object).onObjectUpdate(({object})=>object?.userData?.windowGlass?1:0);
const planarMask=uniform(0).onReference(({object})=>object).onObjectUpdate(({object})=>object?.userData?.hePlanarGlass?1:0);
const glassReflection=uniform(0).onReference(({material})=>material).onObjectUpdate(({material})=>Number(material?.reflectivity)||0);
p.setMRT(mrt({output,diffuseColor,normal:directionToColor(normalView),metalrough:vec4(mix(metalness,glassReflection,glassMask),roughness,glassMask,planarMask)}));
const mobileGlass=/iPad|iPhone|iPod|Android/i.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
const planar=createPlanarGlass(T,renderer,scene,camera,mobileGlass
 ?{maxSize:448,interval:72,idle:220}
 :{maxSize:896,interval:28,idle:120});
const planarValid=uniform(0),planarMatrix=uniform(planar.matrix),mainViewInverse=uniform(camera.matrixWorld),mainProjectionInverse=uniform(camera.projectionMatrixInverse),planarTexture=texture(planar.target.texture);
let planarFault=false;p.getTexture('output').type=T.HalfFloatType;const color=p.getTextureNode('output'),diffuse=p.getTextureNode('diffuseColor'),depth=p.getTextureNode('depth'),normal=p.getTextureNode('normal');p.getTexture('diffuseColor').type=T.UnsignedByteType;p.getTexture('normal').type=T.UnsignedByteType;p.getTexture('metalrough').type=T.UnsignedByteType;const mr=p.getTextureNode('metalrough'),volume=createVolume(scene,camera,depth);const gi=ssgi(color,depth,sample(uv=>colorToDirection(normal.sample(uv))),camera);gi.sliceCount.value=3;gi.stepCount.value=12;gi.useScreenSpaceSampling.value=false;gi.radius.value=4;gi.giIntensity.value=20;gi.useTemporalFiltering=false;const giMultiplier=uniform(1);const giSize=uniform(new T.Vector2(1,1)),giNear=uniform(camera.near),giFar=uniform(camera.far);let reducedGI=false;
const giTexture=gi.getTextureNode();
const upsampleGI=Fn(()=>{
 const p=uv(),z=depth.sample(p).r.toVar(),n=colorToDirection(normal.sample(p)).normalize().toVar();
 const result=vec4(0,0,0,1).toVar();
 If(z.lessThan(1),()=>{
 const viewZ=perspectiveDepthToViewZ(z,giNear,giFar).toVar(),grid=p.mul(giSize).sub(.5).toVar(),base=grid.floor().toVar(),f=grid.fract().toVar();
 const sum=vec4(0).toVar(),total=float(0).toVar(),aoSum=float(0).toVar(),aoTotal=float(0).toVar();
 for(const [x,y] of [[0,0],[1,0],[0,1],[1,1]]){
 const q=base.add(vec2(x+.5,y+.5)).div(giSize).clamp(vec2(.5).div(giSize),vec2(1).sub(vec2(.5).div(giSize))).toVar(),d=depth.sample(q).r.toVar();
 If(d.lessThan(1),()=>{
 const dz=abs(perspectiveDepthToViewZ(d,giNear,giFar).sub(viewZ)),nw=n.dot(colorToDirection(normal.sample(q)).normalize()).clamp(0,1);
 const dw=float(1).sub(dz.div(abs(viewZ).mul(.025).max(.035))).clamp(0,1);
 const bilinear=(x?f.x:f.x.oneMinus()).mul(y?f.y:f.y.oneMinus());
 const w=bilinear.mul(dw.mul(dw)).mul(nw.pow(8)).toVar(),a=giTexture.sample(q).toVar();
 const aw=w.mul(dw).mul(nw.pow(4)).toVar();
 sum.addAssign(a.mul(w));total.addAssign(w);aoSum.addAssign(a.a.mul(aw));aoTotal.addAssign(aw);
 });
 }
 If(total.greaterThan(.0001),()=>{result.assign(vec4(sum.rgb.div(total),aoTotal.greaterThan(.0001).select(aoSum.div(aoTotal.max(.0001)),float(1))));});
 });return result;
})();const reflection=ssr(color,depth,sample(uv=>colorToDirection(normal.sample(uv))),mix(mr.r.max(mr.g.oneMinus().mul(.35)),mr.r,mr.b).mul(mr.g.oneMinus().max(.05)),mr.g,camera);reflection.resolutionScale=.5;reflection.quality.value=.75;reflection.blurQuality.value=1;reflection.maxDistance.value=12;reflection.opacity.value=1;reflection.thickness.value=.08;const ssrMultiplier=uniform(1);const ssrSize=uniform(new T.Vector2(1,1));const ssrNear=uniform(camera.near),ssrFar=uniform(camera.far);let reconstructed=reflection.resolutionScale<1;
// Four-tap joint bilateral upsampling, fused into the existing composition.
const reflectedTexture=reflection.getTextureNode();
const reconstructedSSR=Fn(()=>{
 const p=uv(),z=depth.sample(p).r.toVar(),n=colorToDirection(normal.sample(p)).normalize().toVar(),m=mr.sample(p).rgb.toVar();
 const result=vec3(0).toVar();
 If(z.lessThan(1),()=>{
  const viewZ=perspectiveDepthToViewZ(z,ssrNear,ssrFar).toVar();
  const grid=p.mul(ssrSize).sub(.5).toVar(),base=grid.floor().toVar(),f=grid.fract().toVar();
  const sum=vec3(0).toVar(),total=float(0).toVar();
  for(const [x,y] of [[0,0],[1,0],[0,1],[1,1]]){
   const q=base.add(vec2(x+.5,y+.5)).div(ssrSize).clamp(vec2(.5).div(ssrSize),vec2(1).sub(vec2(.5).div(ssrSize))).toVar();
   const d=depth.sample(q).r.toVar();
   If(d.lessThan(1),()=>{
    const dz=abs(perspectiveDepthToViewZ(d,ssrNear,ssrFar).sub(viewZ));
    const dw=float(1).sub(dz.div(abs(viewZ).mul(.025).max(.035))).clamp(0,1);
    const nw=n.dot(colorToDirection(normal.sample(q)).normalize()).clamp(0,1);
    const mw=float(1).sub(m.sub(mr.sample(q).rgb).length().mul(2)).clamp(0,1);
    const w=(x?f.x:f.x.oneMinus()).mul(y?f.y:f.y.oneMinus()).mul(dw.mul(dw)).mul(nw.pow(8)).mul(mw).toVar();
    sum.addAssign(reflectedTexture.sample(q).rgb.mul(w));total.addAssign(w);
   });
  }
  result.assign(sum.div(total.max(.0001)));
 });return result;
})();let giView='normal',enabled=true,reflect=true,post={bloom:false,dirt:false,auto:false,strength:.35,threshold:1,bloomKnee:.3,bloomRadius:.45,exposure:1,toneMapping:'aces',dirtStrength:.3};const aspect=uniform(1),clock=uniform(0),resolution=uniform(new T.Vector2(1,1)),exposure=uniform(1),dirtStrength=uniform(.3);const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,256,256);let seed=12345;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}for(let i=0;i<180;i++){const x=rand()*256,y=rand()*256,r=2+rand()*19,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,'+(.08+rand()*.35)+')');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}const dirt=new T.CanvasTexture(canvas);let glow,aa;function update(){const oldGlow=glow,oldAA=aa;glow=null;aa=null;const signal=reducedGI?upsampleGI:gi;// The transparent pane has already been alpha-composited with the room.
 // Never inject white diffuse GI from the pane's material into that image.
 const composite=vec4(mix(color.rgb.mul(signal.a).add(diffuse.rgb.mul(signal.rgb).mul(giMultiplier)),color.rgb,mr.b),color.a);
 const base=enabled?composite:color;const reflectedRGB=reconstructed?reconstructedSSR:reflection.rgb;
 const reflectedColor=Fn(()=>{
  const result=base.rgb.add(reflectedRGB.mul(ssrMultiplier)).toVar();
  If(mr.b.greaterThan(.5).and(mr.a.greaterThan(.5)).and(planarValid.greaterThan(.5)),()=>{
   const view=getViewPosition(uv(),depth.sample(uv()).r,mainProjectionInverse),world=mainViewInverse.mul(vec4(view,1)).xyz;
   const projected=getScreenPosition(world,planarMatrix);
   If(projected.x.greaterThanEqual(0).and(projected.x.lessThanEqual(1)).and(projected.y.greaterThanEqual(0)).and(projected.y.lessThanEqual(1)),()=>{
    const cosine=abs(colorToDirection(normal.sample(uv())).normalize().dot(view.normalize())).clamp(0,1);
    const fresnel=mr.r.mul(float(.18).add(float(.82).mul(cosine.oneMinus().pow(5)))).mul(mr.g.mul(.65).oneMinus()).clamp(0,.95);
    // Mix reflected *radiance* rather than adding light to a dark pane.
    result.assign(mix(base.rgb,planarTexture.sample(projected).rgb,fresnel))
   })
  });return result
 })();
 const combined=reflect?vec4(reflectedColor,base.a):base;const volumetric=post.fog&&post.fogMode==='volume'?volume.composite(combined,({low:16,medium:32,high:64})[post.volumeQuality]||16,post.volumeView||'normal'):combined;const exposed=vec4(volumetric.rgb.mul(exposure),volumetric.a);renderer.toneMapping=({aces:T.ACESFilmicToneMapping,agx:T.AgXToneMapping,neutral:T.NeutralToneMapping})[post.toneMapping]??T.ACESFilmicToneMapping;if(post.bloom||post.dirt){glow=bloom(exposed,post.strength,post.bloomRadius,post.threshold);if(glow.smoothWidth)glow.smoothWidth.value=Math.max(.001,post.bloomKnee);}pipeline.outputNode=post.bloom||post.dirt?vec4(exposed.rgb.add(post.bloom?glow.rgb:vec4(0).rgb).add(post.dirt?glow.rgb.mul(texture(dirt,uv()).r).mul(dirtStrength):vec4(0).rgb),exposed.a):exposed;let image=pipeline.outputNode;if(post.grading){
 const rgb=image.rgb,lum=rgb.dot(vec3(.2126,.7152,.0722));
 const saturated=mix(vec3(lum),rgb,post.gradeSaturation??1);
 const tint=new T.Color(post.gradeTint||'#ffffff');
 const graded=saturated.sub(.18).mul(post.gradeContrast??1).add(.18).max(0).mul(vec3(tint.r,tint.g,tint.b));
 image=vec4(mix(rgb,graded,post.gradeStrength??1),image.a);
}
if(post.vignette){const radius=uv().sub(.5).mul(vec2(aspect,1)).length(),v=radius.sub(post.vignetteRadius??.35).div(Math.max(.001,post.vignetteSoftness??.35)).clamp(0,1);image=vec4(image.rgb.mul(float(1).sub(v.mul(v).mul(post.vignetteStrength??.45))),image.a)}if(post.grain){const pixel=uv().mul(resolution).div(Math.max(.5,post.grainSize??1.5)).floor(),noise=pixel.dot(vec2(12.9898,78.233)).add(clock).sin().mul(43758.5453).fract().sub(.5);image=vec4(image.rgb.add(noise.mul(post.grainStrength??.035)).max(0),image.a)}// Apply a static, one-code-value dither after tone mapping and sRGB conversion.
pipeline.outputColorTransform=false;
if(giView==='normal'&&post.antialias==='smaa'){aa=smaa(image);image=aa;}
let display=renderOutput(image,renderer.toneMapping,renderer.outputColorSpace);
if(giView==='normal'&&post.antialias==='fxaa'){aa=fxaa(display);display=aa;}
const grain=screenCoordinate.xy.dot(vec2(.06711056,.00583715)).fract().mul(52.982).fract().sub(.5).div(255);
pipeline.outputNode=giView==='ssr'?renderOutput(vec4(reflectedRGB.mul(ssrMultiplier),1),renderer.toneMapping,renderer.outputColorSpace):giView==='gi'?renderOutput(vec4(signal.rgb.mul(giMultiplier),1),renderer.toneMapping,renderer.outputColorSpace):giView==='ao'?vec4(vec3(signal.a),1):giView==='normals'?vec4(normal.rgb,1):vec4(display.rgb.add(grain).clamp(0,1),display.a);pipeline.needsUpdate=true;oldGlow?.dispose();oldAA?.dispose?.()}update();let disposed=false;let exposureTime=performance.now(),meterTime=-Infinity,meterTarget=1;const meterPos=new T.Vector3();return {gi,reflection,giMultiplier,ssrMultiplier,setGIView(v){giView=v;update()},setEnabled(v){enabled=v;update()},setReflections(v){reflect=v;update()},setPost(v){post={...post,...v};gi.denoiseEnabled=!!post.giDenoise;gi.temporalEnabled=!!post.giDenoise&&!!post.giTemporal;if(!gi.temporalEnabled)gi._historyReady=false;gi.denoiseRadius.value=T.MathUtils.clamp(Number(post.giDenoiseRadius??2)||2,1,5);gi.denoiseStrength.value=T.MathUtils.clamp(Number(post.giDenoiseStrength??1),0,1);dirtStrength.value=post.dirtStrength;update()},render(){renderer.getDrawingBufferSize(resolution.value);giSize.value.set(Math.max(1,Math.round(resolution.value.x*gi.resolutionScale)),Math.max(1,Math.round(resolution.value.y*gi.resolutionScale)));giNear.value=camera.near;giFar.value=camera.far;if(reducedGI!==(gi.resolutionScale<1)){reducedGI=gi.resolutionScale<1;gi._historyReady=false;update()}ssrSize.value.set(Math.max(1,Math.round(resolution.value.x*reflection.resolutionScale)),Math.max(1,Math.round(resolution.value.y*reflection.resolutionScale)));ssrNear.value=camera.near;ssrFar.value=camera.far;if(reconstructed!==(reflection.resolutionScale<1)){reconstructed=reflection.resolutionScale<1;update()}aspect.value=resolution.value.x/Math.max(1,resolution.value.y);clock.value=performance.now()*.013;if(post.fog&&post.fogMode==='volume')volume.update(post,renderer);const now=performance.now(),dt=Math.min(.25,Math.max(0,(now-exposureTime)/1000));exposureTime=now;if(post.auto&&now-meterTime>150){meterTime=now;let energy=.35;scene.traverseVisible(l=>{if(!l.isLight)return;const power=Math.max(0,l.intensity||0);if(l.isDirectionalLight||l.isAmbientLight||l.isHemisphereLight)energy+=Math.min(3,power)*.5;else{l.getWorldPosition(meterPos);energy+=Math.min(2,power/(1+meterPos.distanceToSquared(camera.position)))}});meterTarget=T.MathUtils.clamp(1/Math.sqrt(energy),.65,1.8)}const target=(post.auto?meterTarget:1)*(post.exposure??1);exposure.value=post.auto?exposure.value+(target-exposure.value)*(1-Math.exp(-dt/(target<exposure.value?.65:2.2))):target;if(!planarFault){try{planarValid.value=planar.update(reflect&&giView==='normal'&&allowPlanar())?1:0}catch(e){planarFault=true;planarValid.value=0;if(isGPUFault(e))throw e;console.warn('Reflejo planar desactivado',e)}}pipeline.render()},dispose(){if(disposed)return;disposed=true;disposeGPUResources([pipeline,glow,aa,gi,reflection,p,volume,dirt,planar]);glow=null},get enabled(){return enabled}}}
