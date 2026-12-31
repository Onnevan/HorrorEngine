// Startup refinement: keep material identity (including static batches) and
// admit at most one expensive operation after a succession of healthy frames.
export function stagedMaterials(T,full,key,fallback){
 const pending=[],byKey=new Map();
 return {
  material(d){
   const id=key(d);if(byKey.has(id))return byKey.get(id);
   const preview=new T.MeshStandardMaterial(fallback(d));preview.name=d.materialName||d.material||d.type;
   byKey.set(id,preview);pending.push({preview,d:{...d}});return preview;
  },
  get remaining(){return pending.length},
  refine(){
   const row=pending.shift();if(!row)return false;
   row.preview.copy(full(row.d));row.preview.needsUpdate=true;return true;
  }
 };
}
export function refinementClock({delay=1500,interval=650,maxFrameGap=150,healthyFrames=8}={}){
 let last=null,good=0,next=Infinity;
 return {
  start(now){last=now;good=0;next=now+delay},
  ready(now,blocked=false){
   if(last===null)return false;
   const gap=now-last;last=now;
   good=blocked||gap>maxFrameGap?0:good+1;
   if(blocked||good<healthyFrames||now<next)return false;
   good=0;next=now+interval;return true;
  }
 };
}
