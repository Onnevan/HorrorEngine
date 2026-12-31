// GLB 2.0 metadata. Rebuild only the JSON chunk, preserving embedded buffers.
async function unpack(file){
 const h=new DataView(await file.slice(0,20).arrayBuffer());
 if(h.byteLength!==20||h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||
    h.getUint32(8,true)!==file.size||h.getUint32(16,true)!==0x4e4f534a)throw Error('GLB 2.0 no válido');
 const end=20+h.getUint32(12,true);
 if(end>file.size||end%4)throw Error('Cabecera GLB dañada');
 const doc=JSON.parse(await file.slice(20,end).text());
 if(!doc.asset)throw Error('Faltan datos glTF');
 return {doc,end,h}
}
export async function labelGLB(file,d,scene,base){
 const {doc,end,h}=await unpack(file);
 const extras=doc.asset.extras;
 doc.asset.extras={...(extras&&typeof extras==='object'?extras:{}),heBridge:{
  id:String(d.id),type:d.type,name:d.name||d.type,scene:String(scene||''),base,version:1
 }};
 const bytes=new TextEncoder().encode(JSON.stringify(doc));
 const pad=new Uint8Array((4-bytes.length%4)%4).fill(32);
 const n=bytes.length+pad.length;
 h.setUint32(8,20+n+file.size-end,true);h.setUint32(12,n,true);
 return new Blob([h,bytes,pad,file.slice(end)],{type:'model/gltf-binary'})
}
export async function readLink(file){
 return (await unpack(file)).doc.asset.extras?.heBridge||null
}
export function linkedTarget(link,scene,objects){
 if(!link||typeof link.id!=='string'||!link.id)throw Error('GLB sin vínculo. Usa Sustituir desde GLB en la pieza elegida');
 if(link.scene&&link.scene!==String(scene||''))throw Error('El GLB pertenece a otra escena. Abre la escena original');
 const matches=objects.filter(o=>String(o.id)===link.id);
 if(matches.length!==1||matches[0].type!==link.type)throw Error('No existe una pieza única del tipo e ID de origen');
 return matches[0]
}
