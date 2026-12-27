// Bounded frame-interval recorder. CPU submission and vsync/GPU waiting are not GPU timing.
export function createSpikeTracker({threshold=33.3,limit=100}={}){
 let previous=null,events=[],count=0,worst=0,frames=0;
 const round=v=>Math.round(v*100)/100;
 function turn(a,b){if(!a||!b||![a.yaw,a.pitch,b.yaw,b.pitch].every(Number.isFinite))return null;const dy=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));return round(Math.hypot(dy,b.pitch-a.pitch)*180/Math.PI)}
 return {
  begin(now,context,readRender){const old=previous;previous={now,context,cpu:0,marks:null};if(!old)return null;const interval=now-old.now;if(interval<=0||interval>1000)return null;frames++;if(interval<threshold)return null;count++;worst=Math.max(worst,interval);const stages=Object.entries(old.marks||{}).map(([name,value])=>({name,ms:round(value)})).sort((a,b)=>b.ms-a.ms);const event={atMs:round(now),frameMs:round(interval),cpuMeasuredMs:round(old.cpu),outsideMeasuredCpuMs:round(Math.max(0,interval-old.cpu)),turnDegrees:turn(old.context,context),previous:old.context??null,current:context??null,stages,render:readRender?.()??null};events.push(event);if(events.length>limit)events.shift();return event},
  end(cpu,marks){if(previous){previous.cpu=cpu;previous.marks=marks}},
  pause(){previous=null},reset(){previous=null;events=[];count=0;worst=0;frames=0},
  summary(){return {thresholdMs:threshold,frames,spikes:count,worstMs:round(worst),retained:events.length}},
  report(){return {summary:this.summary(),events:events.slice()}}
 };
}
