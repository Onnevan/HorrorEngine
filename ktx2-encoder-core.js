// Shared by the browser worker and automated basis WASM tests.
export function encodeUASTC(module,{pixels,width,height,srgb,normal}){
 const encoder=new module.BasisEncoder();
 try{
  encoder.setCreateKTX2File(true);encoder.setUASTC(true);encoder.setKTX2UASTCSupercompression(true);
  if(normal)encoder.setNormalMap();
  encoder.setKTX2SRGBTransferFunc(srgb);encoder.setPerceptual(srgb);encoder.setMipSRGB(srgb);
  encoder.setMipGen(true);encoder.setMipRenormalize(!!normal);
  encoder.setCheckForAlpha(true);
  encoder.setSliceSourceImage(0,new Uint8Array(pixels),width,height,false);
  const output=new Uint8Array(Math.max(65536,width*height*4+65536)),size=encoder.encode(output);
  if(!size||size>output.length)throw Error('Basis Universal no pudo codificar el mapa');
  return output.slice(0,size);
 }finally{encoder.delete()}
}
