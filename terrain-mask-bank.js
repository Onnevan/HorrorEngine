// Four independent coverage layers in one RGBA8 GPU texture. CPU coverage
// remains separate. Updating any channel uploads the same complete buffer,
// including all previously painted channels.
export function alignedMaskSize(w,h,mobile){
 const max=mobile?1024:1536,scale=Math.min(mobile?16:24,max/Math.max(w,h));
 const align=n=>Math.max(64,Math.min(max,Math.ceil(n*scale/64)*64));
 return {w:align(w),h:align(h)};
}
export function copyMaskChannel(layer,bounds,w){
 const bank=layer.bank;if(!bank)return;
 for(let y=bounds.top;y<bounds.bottom;y++)for(let x=bounds.left;x<bounds.right;x++){
  const i=y*w+x;bank.pixels[i*4+layer.channel]=layer.pixels[i];
 }
}
