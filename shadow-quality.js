// SpotLight.angle is a half-angle. Leave headroom below a 180° shadow frustum.
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export const spotAngle=degrees=>clamp(degrees??45,1,80)*Math.PI/180;

export function configureShadow(light,range){
 const shadow=light.shadow,spot=light.isSpotLight;
 const resolution=spot?1024:512; // Point lights allocate six faces.
 const far=Math.max(.2,range||8);
 const footprint=far*(spot?Math.tan(light.angle):1)/resolution;
 shadow.mapSize.set(resolution,resolution);
 shadow.camera.near=.1;
 shadow.camera.far=far;
 shadow.camera.updateProjectionMatrix();
 shadow.radius=spot?1.5:1;
 shadow.normalBias=clamp(footprint*1.6,.015,.065);
 shadow.bias=-clamp(footprint*.012,.00012,.00045);
}
