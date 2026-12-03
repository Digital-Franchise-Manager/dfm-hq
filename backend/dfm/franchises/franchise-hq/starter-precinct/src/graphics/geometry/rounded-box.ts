import * as THREE from "three";

/** A centered, subtly bevelled architectural box. Small details retain crisp edges. */
export function createRoundedBoxGeometry(width:number,height:number,depth:number):THREE.BufferGeometry {
  const w=Math.max(width,0.001),h=Math.max(height,0.001),d=Math.max(depth,0.001);
  if(Math.min(w,h,d)<0.16)return new THREE.BoxGeometry(w,h,d);
  const radius=Math.min(w,h)*0.085;
  const shape=new THREE.Shape();
  shape.moveTo(-w/2+radius,-h/2);
  shape.lineTo(w/2-radius,-h/2);
  shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+radius);
  shape.lineTo(w/2,h/2-radius);
  shape.quadraticCurveTo(w/2,h/2,w/2-radius,h/2);
  shape.lineTo(-w/2+radius,h/2);
  shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-radius);
  shape.lineTo(-w/2,-h/2+radius);
  shape.quadraticCurveTo(-w/2,-h/2,-w/2+radius,-h/2);
  const canBevel=Math.min(w,h,d)>0.16;
  const bevel=Math.min(radius*0.28,d*0.075);
  const geometry=new THREE.ExtrudeGeometry(shape,{
    depth:d,steps:1,bevelEnabled:canBevel,bevelSegments:2,bevelSize:canBevel?bevel:0,
    bevelThickness:canBevel?bevel:0,curveSegments:4
  });
  geometry.translate(0,0,-d/2);
  geometry.computeVertexNormals();
  return geometry;
}
