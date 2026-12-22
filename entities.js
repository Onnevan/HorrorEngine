const slots={GLB:'body',Objeto:'body',Mesa:'body',Caja:'body',Puerta:'leaf',Luz:'fixture',Ventana:'body'};
export function visualSlot(d){return slots[d.type]||null}
export function visualSource(d){return d.visual?.src??d.src??''}
export function setVisual(d,src){if(!visualSlot(d))return false;d.visual={...d.visual,slot:visualSlot(d),src};return true}
export function resetVisual(d){delete d.visual;delete d.src}
export function sameVisual(a,b){return a.type===b.type&&visualSource(a)===visualSource(b)}
