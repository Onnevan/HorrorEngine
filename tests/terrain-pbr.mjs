import assert from 'node:assert/strict';
import {paintWeights,writeAlphas,mergeBounds,dabBounds,paintWet} from '../terrain-mask.js';
const w=9,h=9,i=4*w+4;
const layer=()=>({weights:new Float32Array(w*h),pixels:new Uint8Array(w*h),total:0});
const a=layer(),b=layer(),layers=[a,b],brush={x:0,z:0,r:3,hard:.6,alpha:1};
let dirty=paintWeights(layers,a,brush,w,h,w,h);
assert.equal(a.weights[i],1);assert.equal(b.weights[i],0);
dirty=mergeBounds(dirty,paintWeights(layers,b,{...brush,alpha:.5},w,h,w,h));
assert.equal(a.weights[i],.5);assert.equal(b.weights[i],.5);
writeAlphas(layers,dirty,w);
assert.equal(a.pixels[i],255);assert.equal(b.pixels[i],128);
// Reverse material order at a shared pixel and retain source-over semantics.
paintWeights(layers,a,{...brush,alpha:.25},w,h,w,h);
assert.equal(a.weights[i],.625);assert.equal(b.weights[i],.375);
writeAlphas(layers,dirty,w);
assert.equal(a.pixels[i],255);assert.equal(b.pixels[i],96);
paintWeights(layers,null,{...brush,alpha:.5},w,h,w,h);
assert.equal(a.weights[i],.3125);assert.equal(b.weights[i],.1875);
writeAlphas(layers,dirty,w);
const A=a.pixels[i]/255,B=b.pixels[i]/255;
assert.ok(Math.abs((1-B)*A-.3125)<.004);
assert.ok(Math.abs(B-.1875)<.004);
assert.ok(Math.abs((1-A)*(1-B)-.5)<.004);
paintWeights(layers,null,brush,w,h,w,h);
assert.equal(a.weights[i],0);assert.equal(b.weights[i],0);
assert.ok(a.weights[0]===0&&b.weights[0]===0);
assert.ok(dabBounds({x:-4,z:-4,r:3},w,h,w,h).left===0);
assert.equal(paintWeights(layers,a,{...brush,r:0},w,h,w,h),null);
console.log('Terrain PBR coverage, overlap, erase, edge and clamp: OK');

// Successive nonoverlapping brush dabs must retain every old byte. A complete
// replay after a renderer reset must produce exactly the same masks.
const first={x:-3,z:2,r:.9,hard:1,alpha:1},last={x:3,z:-2,r:.9,hard:1,alpha:1};
const left=layer(),right=layer(),both=[left,right];
let region=paintWeights(both,left,first,w,h,w,h);
assert.deepEqual([...writeAlphas(both,region,w)],[left]);
const old=left.pixels.slice();
region=paintWeights(both,right,last,w,h,w,h);
assert.deepEqual([...writeAlphas(both,region,w)],[right]);
assert.deepEqual(left.pixels,old);
const leftIndex=6*w+1,rightIndex=2*w+7;
assert.equal(left.pixels[leftIndex],255);assert.equal(right.pixels[rightIndex],255);
const rebuilt=[layer(),layer()];
let replay=paintWeights(rebuilt,rebuilt[0],first,w,h,w,h);
replay=mergeBounds(replay,paintWeights(rebuilt,rebuilt[1],last,w,h,w,h));
writeAlphas(rebuilt,replay,w);
assert.deepEqual(rebuilt[0].pixels,left.pixels);assert.deepEqual(rebuilt[1].pixels,right.pixels);
const wet=new Uint8Array(w*h*2);
assert.equal(paintWet(wet,{...first,value:.1},w,h,w,h),true);
assert.equal(wet[leftIndex*2],26);assert.equal(wet[leftIndex*2+1],255);
const previousWet=wet.slice();
paintWet(wet,{...last,value:.8,alpha:.5},w,h,w,h);
assert.equal(wet[leftIndex*2],previousWet[leftIndex*2]);assert.equal(wet[leftIndex*2+1],255);
assert.equal(wet[rightIndex*2],102);assert.equal(wet[rightIndex*2+1],128);
console.log('Full coverage buffers, non-overlapping dabs, replay and wetness: OK');

// Custom asymmetric alpha rotates in brush-local coordinates, never in the
// terrain UVs. The same stamp is applied to material, erase and wetness.
const {BRUSH_SIZE,encodeBrush,imageBrush,brushPixels,stampSampler}=await import('../terrain-brush.js');
const asym=new Uint8Array(BRUSH_SIZE**2);
for(let y=0;y<BRUSH_SIZE;y++)for(let x=BRUSH_SIZE/2;x<BRUSH_SIZE;x++)asym[y*BRUSH_SIZE+x]=255;
const custom=[{id:'alpha-test',alpha:encodeBrush(asym)}];
const sample0=stampSampler({mask:'alpha-test',angle:0},custom),sample90=stampSampler({mask:'alpha-test',angle:90},custom);
assert.equal(sample0(.5,0),1);assert.equal(sample0(-.5,0),0);assert.equal(sample90(0,.5),1);assert.equal(sample90(0,-.5),0);
assert.deepEqual(brushPixels('alpha-test',JSON.parse(JSON.stringify(custom))),asym);
const rgba=new Uint8ClampedArray(BRUSH_SIZE**2*4);rgba.fill(255);rgba[0]=rgba[1]=rgba[2]=0;
assert.equal(imageBrush(rgba)[0],0);rgba[3]=37;assert.equal(imageBrush(rgba)[0],37);
for(const mask of ['cloud','grunge','speckle','streak']){const p=brushPixels(mask);assert.ok(p.some(x=>x>100));assert.ok(p.some(x=>x===0))}
const shape={...brush,mask:'alpha-test',angle:90};
const stamped=layer();paintWeights([stamped],stamped,shape,w,h,w,h,custom);
assert.ok(stamped.weights[5*w+4]>.9);assert.equal(stamped.weights[3*w+4],0);
const water=new Uint8Array(w*h*2);paintWet(water,{...shape,value:.2},w,h,w,h,custom);
assert.ok(water[(5*w+4)*2+1]>230);assert.equal(water[(3*w+4)*2+1],0);
const replayed=layer();paintWeights([replayed],replayed,JSON.parse(JSON.stringify(shape)),w,h,w,h,JSON.parse(JSON.stringify(custom)));
assert.deepEqual(stamped.weights,replayed.weights);
paintWeights([stamped],null,shape,w,h,w,h,custom);assert.equal(stamped.weights[5*w+4],0);
console.log('Imported and procedural masks, rotation, erase, wetness and deterministic replay: OK');

// A completed directional stroke has a constant-width mask and longitudinal
// UVs. Replaying a curve must not erase unrelated material coverage.
const {paintPath,unpackPathUV,pathExtent}=await import('../terrain-path.js');
const pw=48,ph=48,n=pw*ph;
const pathLayer=()=>({weights:new Float32Array(n),pixels:new Uint8Array(n*4),stride:4,total:0,direction:{pixels:new Uint8Array(n*4)}});
const plain=()=>({weights:new Float32Array(n),pixels:new Uint8Array(n),total:0});
const background=plain(),route=pathLayer(),all=[background,route];
const oldDab={x:-15,z:-15,r:3,hard:1,alpha:1};
writeAlphas(all,paintWeights(all,background,oldDab,pw,ph,pw,ph),pw);
const oldPixels=background.pixels.slice();
const routeStroke={path:[{x:0,z:-10},{x:0,z:0},{x:10,z:0}],r:3,alpha:1,hard:1};
const region2=paintPath(all,route,routeStroke,pw,ph,pw,ph);assert.ok(region2);writeAlphas(all,region2,pw);
assert.deepEqual(background.pixels,oldPixels);
const at=(x,z)=>Math.floor(z+ph/2)*pw+Math.floor(x+pw/2);
const p1=at(.5,-8.5),p2=at(.5,-2.5),p3=at(8.5,.5);
assert.ok(route.pixels[p1*4]>240&&route.pixels[p2*4]>240&&route.pixels[p3*4]>240);
assert.equal(route.pixels[at(5,5)*4],0);
const e=pathExtent(pw,ph),uv1=unpackPathUV(route.direction.pixels,p1*4,e),uv2=unpackPathUV(route.direction.pixels,p2*4,e),uv3=unpackPathUV(route.direction.pixels,p3*4,e);
assert.ok(Math.abs(uv2[1]-uv1[1]-6)<.02);assert.ok(uv3[1]>uv2[1]);assert.ok(Math.abs(Math.abs(uv1[0])-.5)<.01);
assert.ok(route.pixels[p1*4+1]<5&&Math.abs(route.pixels[p1*4+2]-128)<2);
assert.ok(Math.abs(route.pixels[p3*4+1]-128)<2&&route.pixels[p3*4+2]<5);
const again=pathLayer();writeAlphas([again],paintPath([again],again,JSON.parse(JSON.stringify(routeStroke)),pw,ph,pw,ph),pw);
assert.deepEqual(again.pixels,route.pixels);assert.deepEqual(again.direction.pixels,route.direction.pixels);
writeAlphas(all,paintWeights(all,null,{x:.5,z:-8.5,r:1,hard:1,alpha:1},pw,ph,pw,ph),pw);
assert.equal(route.pixels[p1*4],0);assert.ok(route.pixels[p3*4]>240);
console.log('Directional path coverage, continuous UVs, curved tangents, preservation, erase and replay: OK');

// Painting preview has a single opaque composite. All material coverages
// contribute independently of GPU bindings, and partial updates cannot
// erase a previously painted region.
const {compositeTerrain}=await import('../terrain-preview.js');
const cw=12,ch=12,cn=cw*ch;
const image=color=>({image:{width:1,height:1,data:Uint8Array.from([...color,255])}});
const red={weights:new Float32Array(cn),pixels:new Uint8Array(cn),total:0,meters:2,albedo:image([255,0,0]),roughness:.7},green={weights:new Float32Array(cn),pixels:new Uint8Array(cn),total:0,meters:2,albedo:image([0,255,0]),roughness:.3};
const config={w:cw,h:ch,mw:cw,mh:ch,layers:[red,green],wet:new Uint8Array(cn*2),baseColor:0x101010,generated:false},full={left:0,top:0,right:cw,bottom:ch};
const composite=new Uint8Array(cn*4),roughMap=new Uint8Array(cn*4);
const rd={x:-3,z:0,r:2,hard:1,alpha:1},gd={x:3,z:0,r:2,hard:1,alpha:1};
paintWeights(config.layers,red,rd,cw,ch,cw,ch);compositeTerrain(config,composite,roughMap,full);
const oldColor=composite.slice(),leftPixel=(6*cw+3)*4,rightPixel=(6*cw+9)*4;
const dirty3=paintWeights(config.layers,green,gd,cw,ch,cw,ch);
compositeTerrain(config,composite,roughMap,dirty3);
assert.deepEqual(composite.slice(leftPixel,leftPixel+4),oldColor.slice(leftPixel,leftPixel+4));
assert.deepEqual([...composite.slice(leftPixel,leftPixel+4)],[255,0,0,255]);
assert.deepEqual([...composite.slice(rightPixel,rightPixel+4)],[0,255,0,255]);
const rebuiltColor=new Uint8Array(cn*4),rebuiltRough=new Uint8Array(cn*4);
compositeTerrain(config,rebuiltColor,rebuiltRough,full);
assert.deepEqual(composite,rebuiltColor);assert.deepEqual(roughMap,rebuiltRough);
assert.ok(composite.every((v,i)=>i%4!==3||v===255));
paintWet(config.wet,{...gd,value:.1},cw,ch,cw,ch);compositeTerrain(config,composite,roughMap,dirty3);
assert.ok(roughMap[rightPixel+1]<30);assert.ok(roughMap[leftPixel+1]>175);
const mixed=(6*cw+6)*4;red.weights[mixed/4]=.5;green.weights[mixed/4]=.5;
compositeTerrain(config,composite,roughMap,full);assert.ok(composite[mixed]>180&&composite[mixed+1]>180&&composite[mixed+3]===255);
console.log('Single-surface composite, opaque paint, unaffected regions, incremental replay and wetness: OK');
