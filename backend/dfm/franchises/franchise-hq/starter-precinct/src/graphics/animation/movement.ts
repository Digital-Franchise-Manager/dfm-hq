import * as THREE from "three";
import {damp} from "./easing";
export function smoothMove(object:THREE.Object3D,target:THREE.Vector3,deltaSeconds:number,lambda=14):void{
  object.position.set(damp(object.position.x,target.x,lambda,deltaSeconds),damp(object.position.y,target.y,lambda,deltaSeconds),damp(object.position.z,target.z,lambda,deltaSeconds));
}
