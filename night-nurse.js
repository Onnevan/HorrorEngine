import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Sister Inés. Each rigid part shares its geometry between all instances.
const cloth=0x304346,shadow=0x18272a,linen=0xb9b59c,trim=0x6e2831;
const skin=0xab9987,hair=0x201c20,ink=0x130f16,brass=0xb58a52;
const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide});
const shapes=new Map();
function piece(parent,key,x,y,z,draw){
 if(!shapes.has(key)){
  const chunks=[];
  function shape(geo,color,x,y,z,rx=0,ry=0,rz=0){
   const g=geo.index?geo.toNonIndexed():geo;
   g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
   g.deleteAttribute('uv');
   const p=g.attributes.position,c=new T.Color(color),colors=[];
   for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),h=p.getZ(i);
    const v=.93+.07*Math.sin(a*83+b*42)*Math.cos(h*71-b*43);
    colors.push(c.r*v,c.g*v,c.b*v);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));chunks.push(g);
  }
  const ball=(col,x,y,z,w,h,d,rx=0,rz=0)=>shape(new T.SphereGeometry(1,14,10).scale(w,h,d),col,x,y,z,rx,0,rz);
  const box=(col,x,y,z,w,h,d,rx=0,rz=0)=>shape(new T.BoxGeometry(w,h,d),col,x,y,z,rx,0,rz);
  // Loft elliptical sections with shallow vertical pleats and uneven hems.
  function sew(color,rows,arc=Math.PI,folds=0){
   const pos=[],indices=[],n=32;
   for(const [j,[y,w,d,z=0]] of rows.entries())for(let i=0;i<=n;i++){
    const a=(i/n*2-1)*arc,k=1+folds*Math.sin(13*a+.4)*(1-j/rows.length);
    pos.push(w*k*Math.sin(a),y+(j===0?folds*.13*Math.cos(8*a):0),z+d*k*Math.cos(a));
    const b=j*(n+1)+i;
    if(i&&j)indices.push(b-n-2,b-n-1,b,b-n-2,b,b-1);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setIndex(indices);g.computeVertexNormals();shape(g,color,0,0,0);
  }
  draw(ball,box,sew,shape);
  shapes.set(key,mergeGeometries(chunks));
 }
 const m=new T.Mesh(shapes.get(key),fabric);m.position.set(x,y,z);parent.add(m);return m;
}

export function nightNurse(d){
 const rig=new T.Group();rig.scale.set(d.w/.56,d.h/1.82,d.depth/.44);
 const hips=new T.Group();rig.add(hips);
 const dress=piece(hips,'skirt',0,0,0,(ball,box,sew)=>{
  sew(cloth,[[.28,.238,.218],[.32,.237,.215],[.72,.181,.159],[.91,.158,.131],[1.04,.123,.105]],Math.PI,.05);
  sew(shadow,[[.285,.241,.221],[.308,.24,.221]],Math.PI,.05);
  sew(linen,[[.36,.237,.222],[.4,.231,.218],[.73,.186,.166],[.91,.162,.137],[1.04,.127,.11]],1.03,.04);
  sew(0x877b68,[[.37,.238,.224],[.385,.237,.224]],1.03,.04);
  box(0x8e836f,.052,.795,.155,.104,.114,.008,.15,-.06);
  box(linen,.052,.796,.16,.098,.104,.008,.15,-.06);
  box(trim,.074,.86,.157,.01,.063,.01,.14,-.12);
 });
 const chest=piece(hips,'torso',0,1.01,0,(ball,box,sew,shape)=>{
  sew(cloth,[[-.04,.14,.12],[.06,.124,.105],[.26,.179,.129],[.37,.19,.102],[.435,.074,.069],[.44,0,0]]);
  sew(linen,[[0,.127,.117],[.08,.136,.111],[.26,.186,.135],[.355,.19,.112]],.66);
  sew(0xe4d9b8,[[-.012,.143,.126],[.047,.138,.119]]);
  ball(skin,0,.465,0,.057,.105,.054);
  for(const s of [-1,1]){
   box(linen,s*.107,.373,.071,.044,.126,.024,-.48,-s*.2);
   box(0xdad1b7,s*.049,.39,.1,.104,.047,.015,-.4,s*.51);
  }
  ball(trim,0,.36,.117,.021,.022,.01);
  shape(new T.TorusGeometry(.019,.003,6,16),brass,0,.36,.126);
  box(shadow,0,.016,.124,.056,.036,.009);
  box(brass,0,.016,.13,.042,.022,.004);
 });
 const head=piece(chest,'head',0,.493,.014,(ball,box,sew)=>{
  ball(hair,0,.106,-.035,.112,.14,.115);
  ball(hair,0,.046,-.139,.079,.077,.079);
  ball(skin,0,.083,.012,.097,.129,.099);
  ball(skin,0,.021,.048,.067,.067,.06);
  ball(0x76635a,0,.062,.105,.014,.032,.016,-.25);
  ball(ink,0,.017,.106,.039,.006,.006,0,-.045);
  ball(0x5c3234,0,.01,.105,.024,.004,.004);
  for(const s of [-1,1]){
   ball(skin,s*.095,.065,.006,.017,.029,.016);
   ball(0x625453,s*.038,.084,.098,.038,.025,.009,0,s*.14);
   ball(ink,s*.038,.087,.104,.029,.013,.007,0,s*.1);
   ball(0xffecc8,s*.036,.087,.111,.004,.004,.002);
   ball(hair,s*.06,.177,.067,.078,.043,.039,0,-s*.57);
   ball(hair,s*.09,.114,.06,.021,.087,.027,-.27,s*.06);
   ball(hair,s*.087,.034,.057,.009,.093,.009,-.17,s*.08);
  }
  // Folded cap with a burgundy stripe and brass diamond.
  sew(linen,[[.179,.116,.107],[.25,.148,.119,-.02],[.271,.105,.085,-.04],[.278,0,0,-.04]]);
  box(linen,0,.224,.102,.259,.085,.014,-.26);
  box(trim,0,.243,.105,.262,.015,.015,-.26);
  box(brass,0,.223,.118,.026,.026,.008,-.26,.785);
 });
 const limbs=[];
 for(const sign of [-1,1]){
  const arm=piece(chest,'sleeve',sign*.192,.344,0,(ball,box,sew)=>{
   ball(cloth,0,-.026,0,.081,.088,.087);
   sew(cloth,[[-.294,.047,.05],[-.18,.053,.058],[-.016,.071,.078]]);
   sew(shadow,[[-.122,.064,.067],[-.108,.066,.071]]);
  });
  const hand=piece(arm,'forearm',0,-.275,0,(ball,box,sew)=>{
   ball(cloth,0,-.04,0,.052,.071,.053);
   sew(cloth,[[-.245,.034,.034],[-.12,.047,.049],[0,.049,.049]]);
   sew(linen,[[-.253,.038,.038],[-.192,.042,.043]]);
   ball(skin,0,-.288,0,.034,.058,.021);
   for(let i=0;i<4;i++)ball(skin,(i-1.5)*.014,-.342,.003,.006,.043-Math.abs(i-1.5)*.007,.008,-.13);
  });
  const leg=piece(hips,'stocking',sign*.083,.824,0,(ball)=>{
   ball(shadow,0,-.181,0,.073,.239,.074);
  });
  const shin=piece(leg,'shoe',0,-.39,0,(ball,box)=>{
   ball(0x625e56,0,-.165,0,.048,.229,.05);
   ball(ink,0,-.345,0,.05,.083,.055);
   ball(ink,0,-.393,.045,.056,.041,.117);
   box(ink,0,-.409,.049,.103,.025,.19);
  });
  limbs.push({sign,arm,hand,leg,shin});
 }
 const down=new T.Vector3(0,-1,0),aim=new T.Vector3(),elbow=new T.Vector3();
 const upper=new T.Quaternion(),lower=new T.Quaternion();
 let phase=0,clock=0,walk=0,listen=0;
 rig.userData.pose=(dt,moving,listening,bearing,speed)=>{
  clock+=dt;walk+=((moving?1:0)-walk)*(1-Math.exp(-11*dt));
  listen+=((listening?1:0)-listen)*(1-Math.exp(-5*dt));
  phase+=dt*walk*Math.min(11,Math.max(3,speed*6.4));
  const sway=Math.sin(phase),breath=Math.sin(clock*1.65);
  hips.position.set(.018*sway*walk,-.91+.023*walk*sway*sway,0);
  chest.rotation.set(.105+.12*listen+.012*breath,.09*sway*walk+.26*bearing*listen,.034);
  dress.rotation.set(.028*walk*Math.sin(phase*2),-.09*walk*sway,.028*walk*sway);
  head.rotation.set(.09-.3*listen+.02*breath,listen*(bearing*.75+.11*Math.sin(clock*2))-.08,-.09-.32*listen);
  for(const {sign,arm,hand,leg,shin} of limbs){
   const swing=sign*sway*walk,knee=Math.max(0,sign*Math.cos(phase))*walk;
   leg.rotation.x=-.31*swing-.19*knee;
   shin.rotation.x=.45*knee;
   const lift=sign===1?listen:0;
   arm.rotation.set(.2*swing-.09,0,sign*.105);
   hand.rotation.set(-.19,0,0);
   if(lift>.001){
    // Solve the elbow in shoulder space, keeping the fingertips beside the moving ear.
    aim.set(.158,.064,.043).applyQuaternion(head.quaternion).add(head.position).sub(arm.position);
    const len=aim.length(),reach=(.275**2-.315**2+len*len)/(2*len);
    aim.normalize();
    elbow.set(.56,-.4,1);
    elbow.addScaledVector(aim,-elbow.dot(aim)).normalize()
     .multiplyScalar(Math.sqrt(Math.max(0,.275**2-reach**2))).addScaledVector(aim,reach);
    upper.setFromUnitVectors(down,elbow.clone().normalize());
    lower.setFromUnitVectors(down,aim.multiplyScalar(len).sub(elbow).normalize());
    arm.quaternion.slerp(upper,lift);
    hand.quaternion.slerp(lower.premultiply(upper.invert()),lift);
   }
  }
 };
 rig.userData.pose(0,false,false,0,0);
 return rig;
}
