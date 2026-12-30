// A resource is selected immediately, even while its native bounds load.
// A single early viewport tap is replayed only for the current selection.
export function createPlacementSession(){
 let serial=0,state=null;
 return {
  begin(asset){state={token:++serial,asset,point:null,prepared:null};return state.token},
  cancel(){serial++;state=null},
  current(token){return state?.token===token},
  get active(){return !!state},
  get prepared(){return state?.prepared||null},
  tap(point){if(!state)return null;if(state.prepared)return {prepared:state.prepared,point};state.point=point;return null},
  ready(token,prepared){if(state?.token!==token)return null;state.prepared=prepared;const point=state.point;state.point=null;return point?{prepared,point}:null}
 };
}
export function createPlacedGLB(prepared,point,id){
 if(!prepared?.src||![prepared.w,prepared.h,prepared.depth].every(v=>Number.isFinite(v)&&v>0))throw Error('Modelo sin dimensiones válidas');
 return {...prepared,id,type:'GLB',x:point.x,z:point.z,y:(point.surfaceY??point.base)+prepared.h/2,level:point.level,rot:0,rotX:0,rotZ:0,color:0x888888,visualScale:1};
}
