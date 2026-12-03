import * as THREE from "three";
import {damp,dampAngle} from "../graphics/animation/easing";

export type CameraView = "3d" | "top" | "front" | "side";
export type CameraControls = { setView:(view:CameraView)=>void; recenter:()=>void; update:(deltaSeconds:number)=>void; dispose:()=>void };

export function attachCameraControls(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,isEditing:()=>boolean=()=>false):CameraControls {
  // Start with the main field, clubhouse-side approach and entry landscape
  // in view rather than cropping tightly around the centre of the pitch.
  const target=new THREE.Vector3(-8,1,22),desiredTarget=target.clone();
  let radius=158,azimuth=-0.14,elevation=0.82;
  let desiredRadius=radius,desiredAzimuth=azimuth,desiredElevation=elevation;
  const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
  const apply=()=>{
    camera.position.set(target.x+radius*Math.sin(azimuth)*Math.cos(elevation),target.y+radius*Math.sin(elevation),target.z+radius*Math.cos(azimuth)*Math.cos(elevation));
    camera.lookAt(target);
  };
  const update=(deltaSeconds:number)=>{
    radius=damp(radius,desiredRadius,13,deltaSeconds);
    azimuth=dampAngle(azimuth,desiredAzimuth,13,deltaSeconds);
    elevation=damp(elevation,desiredElevation,13,deltaSeconds);
    target.lerp(desiredTarget,1-Math.exp(-13*Math.max(0,Math.min(deltaSeconds,0.1))));
    apply();
  };
  const setView=(view:CameraView)=>{
    if(view==="top"){desiredAzimuth=0;desiredElevation=1.48;}
    else if(view==="front"){desiredAzimuth=0;desiredElevation=0.28;}
    else if(view==="side"){desiredAzimuth=Math.PI/2;desiredElevation=0.32;}
    else{desiredAzimuth=-0.14;desiredElevation=0.82;}
  };
  const recenter=()=>{desiredTarget.set(-8,1,22);desiredRadius=158;setView("3d");};
  apply();
  const element=renderer.domElement;element.style.touchAction="none";
  const pointers=new Map<number,{x:number;y:number}>();
  let lastX=0,lastY=0,pinchDistance=0,pinchRadius=desiredRadius,lastMidX=0,lastMidY=0;
  const pair=()=>[...pointers.values()].slice(0,2);
  const distance=()=>{const p=pair();return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
  const midpoint=()=>{const p=pair();return{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};};
  const down=(e:PointerEvent)=>{
    if(isEditing())return;
    e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    try{element.setPointerCapture(e.pointerId);}catch{}
    if(pointers.size===1){lastX=e.clientX;lastY=e.clientY;}
    else if(pointers.size===2){pinchDistance=distance();pinchRadius=desiredRadius;const m=midpoint();lastMidX=m.x;lastMidY=m.y;}
  };
  const move=(e:PointerEvent)=>{
    if(isEditing()||!pointers.has(e.pointerId))return;
    e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size>=2){
      const d=distance(),m=midpoint();
      if(pinchDistance>0&&d>0)desiredRadius=clamp(pinchRadius*pinchDistance/d,42,260);
      const dx=m.x-lastMidX,dy=m.y-lastMidY,panScale=desiredRadius*0.0018;
      const right=new THREE.Vector3(Math.cos(desiredAzimuth),0,-Math.sin(desiredAzimuth));
      const forward=new THREE.Vector3(Math.sin(desiredAzimuth),0,Math.cos(desiredAzimuth));
      desiredTarget.addScaledVector(right,-dx*panScale);desiredTarget.addScaledVector(forward,dy*panScale);
      lastMidX=m.x;lastMidY=m.y;return;
    }
    desiredAzimuth-=(e.clientX-lastX)*0.0042;
    desiredElevation=clamp(desiredElevation+(e.clientY-lastY)*0.003,0.12,1.5);
    lastX=e.clientX;lastY=e.clientY;
  };
  const up=(e:PointerEvent)=>{
    pointers.delete(e.pointerId);
    if(pointers.size===1){const p=[...pointers.values()][0];lastX=p.x;lastY=p.y;}
    if(pointers.size===2){pinchDistance=distance();pinchRadius=desiredRadius;const m=midpoint();lastMidX=m.x;lastMidY=m.y;}
    else pinchDistance=0;
  };
  const wheel=(e:WheelEvent)=>{if(isEditing())return;e.preventDefault();desiredRadius=clamp(desiredRadius+e.deltaY*0.1,42,260);};
  element.addEventListener("pointerdown",down);element.addEventListener("pointermove",move);element.addEventListener("pointerup",up);element.addEventListener("pointercancel",up);element.addEventListener("wheel",wheel,{passive:false});
  return {setView,recenter,update,dispose(){element.removeEventListener("pointerdown",down);element.removeEventListener("pointermove",move);element.removeEventListener("pointerup",up);element.removeEventListener("pointercancel",up);element.removeEventListener("wheel",wheel);element.style.touchAction="";}};
}
