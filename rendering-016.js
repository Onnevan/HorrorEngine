import {createVolume} from './volumetric.js?v=594';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import * as T from 'three';
import {renderOutput,screenCoordinate,mix,pass,mrt,output,normalView,diffuseColor,roughness,metalness,vec2,vec3,vec4,float,uv,texture,uniform,directionToColor,colorToDirection,sample,Fn,If,convertToTexture,getViewPosition} from 'three/tsl';
import {ssgi} from './ssgi-hdr.js?v=3';
import {ssr} from 'three/addons/tsl/display/SSRNode.js';
export async function createRenderer(){const renderer=new T.WebGPURenderer({antialias:false,trackTimestamp:new URLSearchParams(location.search).get('gpuProfile')==='1'});renderer.setPixelRatio(0.75);await renderer.init();return renderer}
// Bilateral reconstruction of raw RGB irradiance and AO. Sample the full-res
// G-buffer at the exact low-res GI texel centres, not interpolated across edges.
function reconstructGI(gi,depth,normal,camera){
 const tex=convertToTexture(gi),res=gi.getResolutionNode(),inv=uniform(camera.projectionMatrixInverse);
 return Fn(()=>{
  const coord=uv(),z=depth.sample(coord).r.toVar();
  const result=vec4(0).toVar(),total=float(0).toVar();
  If(z.lessThan(1),()=>{
   const centerPos=getViewPosition(coord,z,inv).toVar();
   const centerNormal=colorToDirection(normal.sample(coord)).normalize().toVar();
   const origin=coord.mul(res).floor().add(.5).div(res).toVar();
   const texel=vec2(1).div(res).toVar();
   for(const [x,y,spatial] of [[0,0,1],[-1,0,.7],[1,0,.7],[0,-1,.7],[0,1,.7],[-1,-1,.45],[1,-1,.45],[-1,1,.45],[1,1,.45]]){
    const at=origin.add(texel.mul(vec2(x,y))).clamp(texel.mul(.5),vec2(1).sub(texel.mul(.5))).toVar();
    const d=depth.sample(at).r.toVar();
    If(d.lessThan(1),()=>{
     const n=colorToDirection(normal.sample(at)).normalize();
     const plane=getViewPosition(at,d,inv).sub(centerPos).dot(centerNormal).abs();
     const normalWeight=centerNormal.dot(n).clamp(0,1).pow(4);
     const depthWeight=float(1).sub(plane.div(.15)).clamp(0,1).pow(2);
     const w=normalWeight.mul(depthWeight).mul(spatial).toVar();
     result.addAssign(tex.sample(at).mul(w));total.addAssign(w);
    });
   }
  });
  return total.greaterThan(.0001).select(result.div(total.max(.0001)),vec4(0,0,0,1));
 })();
}
export function createGI(renderer,scene,camera){const pipeline=new T.RenderPipeline(renderer),p=pass(scene,camera);p.setMRT(mrt({output,diffuseColor,normal:directionToColor(normalView),metalrough:vec2(metalness,roughness)}));p.getTexture('output').type=T.HalfFloatType;const color=p.getTextureNode('output'),diffuse=p.getTextureNode('diffuseColor'),depth=p.getTextureNode('depth'),normal=p.getTextureNode('normal');p.getTexture('diffuseColor').type=T.UnsignedByteType;p.getTexture('normal').type=T.UnsignedByteType;p.getTexture('metalrough').type=T.UnsignedByteType;const mr=p.getTextureNode('metalrough'),volume=createVolume(scene,camera,depth);const gi=ssgi(color,depth,sample(uv=>colorToDirection(normal.sample(uv))),camera);gi.sliceCount.value=3;gi.stepCount.value=12;gi.useScreenSpaceSampling.value=false;gi.radius.value=4;gi.giIntensity.value=20;gi.useTemporalFiltering=false;gi.resolutionScale=.5;const giMultiplier=uniform(1),filteredGI=reconstructGI(gi,depth,normal,camera);let smoothGI=true;const reflection=ssr(color,depth,sample(uv=>colorToDirection(normal.sample(uv))),mr.r.max(mr.g.oneMinus().mul(.35)).mul(mr.g.oneMinus().max(.05)),mr.g,camera);reflection.resolutionScale=1;reflection.quality.value=.75;reflection.blurQuality.value=1;reflection.maxDistance.value=12;reflection.opacity.value=1;reflection.thickness.value=.08;const ssrMultiplier=uniform(1);let giView='normal',enabled=true,reflect=true,post={bloom:false,dirt:false,auto:false,strength:.35,threshold:1,bloomKnee:.3,bloomRadius:.45,exposure:1,toneMapping:'aces',dirtStrength:.3};const aspect=uniform(1),clock=uniform(0),resolution=uniform(new T.Vector2(1,1)),exposure=uniform(1),dirtStrength=uniform(.3);const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,256,256);let seed=12345;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}for(let i=0;i<180;i++){const x=rand()*256,y=rand()*256,r=2+rand()*19,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,'+(.08+rand()*.35)+')');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}const dirt=new T.CanvasTexture(canvas);let glow;function update(){const giData=smoothGI?filteredGI:gi;const composite=vec4(color.rgb.mul(giData.a).add(diffuse.rgb.mul(giData.rgb).mul(giMultiplier)),color.a);const base=enabled?composite:color;const combined=reflect?vec4(base.rgb.add(reflection.rgb.mul(ssrMultiplier)),base.a):base;const volumetric=post.fog&&post.fogMode==='volume'?volume.composite(combined,({low:16,medium:32,high:64})[post.volumeQuality]||16,post.volumeView||'normal'):combined;const exposed=vec4(volumetric.rgb.mul(exposure),volumetric.a);renderer.toneMapping=({aces:T.ACESFilmicToneMapping,agx:T.AgXToneMapping,neutral:T.NeutralToneMapping})[post.toneMapping]??T.ACESFilmicToneMapping;glow=bloom(exposed,post.strength,post.bloomRadius,post.threshold);if(glow.smoothWidth)glow.smoothWidth.value=Math.max(.001,post.bloomKnee);pipeline.outputNode=post.bloom||post.dirt?vec4(exposed.rgb.add(post.bloom?glow.rgb:vec4(0).rgb).add(post.dirt?glow.rgb.mul(texture(dirt,uv()).r).mul(dirtStrength):vec4(0).rgb),exposed.a):exposed;let image=pipeline.outputNode;if(post.grading){
 const rgb=image.rgb,lum=rgb.dot(vec3(.2126,.7152,.0722));
 const saturated=mix(vec3(lum),rgb,post.gradeSaturation??1);
 const tint=new T.Color(post.gradeTint||'#ffffff');
 const graded=saturated.sub(.18).mul(post.gradeContrast??1).add(.18).max(0).mul(vec3(tint.r,tint.g,tint.b));
 image=vec4(mix(rgb,graded,post.gradeStrength??1),image.a);
}
if(post.vignette){const radius=uv().sub(.5).mul(vec2(aspect,1)).length(),v=radius.sub(post.vignetteRadius??.35).div(Math.max(.001,post.vignetteSoftness??.35)).clamp(0,1);image=vec4(image.rgb.mul(float(1).sub(v.mul(v).mul(post.vignetteStrength??.45))),image.a)}if(post.grain){const pixel=uv().mul(resolution).div(Math.max(.5,post.grainSize??1.5)).floor(),noise=pixel.dot(vec2(12.9898,78.233)).add(clock).sin().mul(43758.5453).fract().sub(.5);image=vec4(image.rgb.add(noise.mul(post.grainStrength??.035)).max(0),image.a)}// Apply a static, one-code-value dither after tone mapping and sRGB conversion.
pipeline.outputColorTransform=false;
const display=renderOutput(image,renderer.toneMapping,renderer.outputColorSpace);
const grain=screenCoordinate.xy.dot(vec2(.06711056,.00583715)).fract().mul(52.982).fract().sub(.5).div(255);
pipeline.outputNode=giView==='ssr'?renderOutput(vec4(reflection.rgb.mul(ssrMultiplier),1),renderer.toneMapping,renderer.outputColorSpace):giView==='gi'?renderOutput(vec4(giData.rgb.mul(giMultiplier),1),renderer.toneMapping,renderer.outputColorSpace):giView==='ao'?vec4(vec3(giData.a),1):giView==='normals'?vec4(normal.rgb,1):vec4(display.rgb.add(grain).clamp(0,1),display.a);pipeline.needsUpdate=true}update();return {gi,reflection,giMultiplier,ssrMultiplier,setGIDenoise(v){smoothGI=!!v;update()},setGIView(v){giView=v;update()},setEnabled(v){enabled=v;update()},setReflections(v){reflect=v;update()},setPost(v){post={...post,...v};dirtStrength.value=post.dirtStrength;update()},render(){renderer.getDrawingBufferSize(resolution.value);aspect.value=resolution.value.x/Math.max(1,resolution.value.y);clock.value=performance.now()*.013;if(post.fog&&post.fogMode==='volume')volume.update(post,renderer);let target=1;if(post.auto){let energy=0;scene.traverseVisible(l=>{if(l.isLight&&!l.isAmbientLight){const p=new T.Vector3();l.getWorldPosition(p);energy+=l.intensity/(1+p.distanceToSquared(camera.position))}});target=T.MathUtils.clamp(2/Math.sqrt(Math.max(.1,energy)),.35,3)}target*=post.exposure;exposure.value+=(target-exposure.value)*.025;pipeline.render()},get enabled(){return enabled}}}
