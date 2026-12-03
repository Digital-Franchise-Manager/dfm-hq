import * as THREE from "three";
import {dampAngle} from "./easing";
export function smoothRotateY(object:THREE.Object3D,target:number,deltaSeconds:number,lambda=16):void{
  object.rotation.y=dampAngle(object.rotation.y,target,lambda,deltaSeconds);
}
