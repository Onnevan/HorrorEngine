// Lifecycle host for trusted, built-in runtime components. No scene-supplied code.
export function createComponentHost({fixedStep=1/60,maxSteps=4,onError=console.warn}={}){
 const entries=new Map();let accumulator=0,disposed=false;
 function call(e,method,...args){try{e.component[method]?.(...args)}catch(error){onError('Componente '+e.id+' · '+method,error)}}
 function enable(e){if(e.active)return;e.active=true;call(e,'OnEnable');if(!e.started){e.started=true;call(e,'Start')}}
 function disable(e){if(!e.active)return;e.active=false;call(e,'OnDisable')}
 function remove(id){const e=entries.get(id);if(!e)return;entries.delete(id);disable(e);call(e,'OnDestroy')}
 return {
 add(id,component,enabled=true){if(disposed||entries.has(id))throw Error('Componente duplicado o gestor cerrado: '+id);const e={id,component,active:false,started:false};entries.set(id,e);call(e,'Awake');if(enabled&&entries.has(id))enable(e);return component},
 setEnabled(id,value){const e=entries.get(id);if(e)(value?enable:disable)(e)},
 remove,
 run(id,method,...args){const e=entries.get(id);if(e?.active&&['Update','LateUpdate','FixedUpdate'].includes(method))call(e,method,...args)},
 fixed(dt){if(disposed)return;accumulator+=Math.max(0,Math.min(dt,fixedStep*maxSteps));let steps=0;while(accumulator+1e-9>=fixedStep&&steps<maxSteps){accumulator=Math.max(0,accumulator-fixedStep);steps++;for(const e of [...entries.values()])if(e.active&&entries.has(e.id))call(e,'FixedUpdate',fixedStep)}},
 update(dt,now){for(const e of [...entries.values()])if(e.active&&entries.has(e.id))call(e,'Update',dt,now)},
 lateUpdate(dt,now){for(const e of [...entries.values()])if(e.active&&entries.has(e.id))call(e,'LateUpdate',dt,now)},
 dispose(){if(disposed)return;disposed=true;for(const id of [...entries.keys()].reverse())remove(id)},
 get size(){return entries.size}
 }
}
