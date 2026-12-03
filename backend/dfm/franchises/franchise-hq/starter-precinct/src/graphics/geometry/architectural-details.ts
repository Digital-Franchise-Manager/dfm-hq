import * as THREE from "three";
import {createRoundedBoxGeometry} from "./rounded-box";

export function createWindowAssembly(width:number,height:number,frame:THREE.Material,glass:THREE.Material,sill:THREE.Material):THREE.Group {
  const group=new THREE.Group(),bar=Math.max(0.07,Math.min(width,height)*0.055),depth=Math.max(0.09,Math.min(width,height)*0.08);
  const add=(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{
    const mesh=new THREE.Mesh(createRoundedBoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  };
  add(width-bar*1.2,height-bar*1.2,depth*0.35,0,0,0,glass);
  const frameZ=depth*0.55;
  add(bar,height,depth*1.08,-width/2+bar/2,0,frameZ,frame);
  add(bar,height,depth*1.08,width/2-bar/2,0,frameZ,frame);
  add(width,bar,depth*1.08,0,height/2-bar/2,frameZ,frame);
  add(width,bar,depth*1.08,0,-height/2+bar/2,frameZ,frame);
  add(bar*0.7,height-bar*2,depth*1.1,0,0,frameZ,frame);
  add(width+bar*1.8,bar*1.15,depth*2.3,0,-height/2-bar*0.4,depth*0.9,sill);
  return group;
}

export function createDoorAssembly(width:number,height:number,frame:THREE.Material,glass:THREE.Material,handle:THREE.Material):THREE.Group {
  const group=new THREE.Group(),bar=Math.max(0.1,width*0.065),depth=0.16;
  const add=(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{
    const mesh=new THREE.Mesh(createRoundedBoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  };
  add(width-bar*1.2,height-bar*1.2,depth*0.28,0,0,0,glass);
  const frameZ=depth*0.9;
  add(bar,height,depth*1.2,-width/2+bar/2,0,frameZ,frame);
  add(bar,height,depth*1.2,width/2-bar/2,0,frameZ,frame);
  add(width,bar,depth*1.2,0,height/2-bar/2,frameZ,frame);
  add(bar*0.42,bar*2.2,depth*1.8,width*0.32,0,depth*1.5,handle);
  return group;
}
