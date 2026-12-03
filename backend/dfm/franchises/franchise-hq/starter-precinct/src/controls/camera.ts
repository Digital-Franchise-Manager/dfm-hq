import * as THREE from "three";

export type CameraView = "3d" | "top" | "front" | "side";
export type CameraControls = { setView:(view:CameraView)=>void; recenter:()=>void; dispose:()=>void };

export function attachCameraControls(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,isEditing:()=>boolean=()=>false):CameraControls {
  const defaultTarget=new THREE.Vector3(-30,0,35);
  const target=defaultTarget.clone();
  let radius=158,azimuth=0,elevation=0.92;
  const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
  const update=()=>{
    camera.position.set(target.x+radius*Math.sin(azimuth)*Math.cos(elevation),target.y+radius*Math.sin(elevation),target.z+radius*Math.cos(azimuth)*Math.cos(elevation));
    camera.lookAt(target);
  };
  const setView=(view:CameraView)=>{
    if(view==="top"){azimuth=0;elevation=1.48;}
    else if(view==="front"){azimuth=0;elevation=0.28;}
    else if(view==="side"){azimuth=Math.PI/2;elevation=0.32;}
    else{azimuth=0;elevation=0.88;}
    update();
  };
  const recenter=()=>{target.copy(defaultTarget);radius=158;setView("3d");};
  update();
  const element=renderer.domElement;element.style.touchAction="none";
  const pointers=new Map<number,{x:number;y:number}>();
  let lastX=0,lastY=0,pinchDistance=0,pinchRadius=radius,lastMidX=0,lastMidY=0;
  const pair=()=>[...pointers.values()].slice(0,2);
  const distance=()=>{const p=pair();return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
  const midpoint=()=>{const p=pair();return{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};};
  const down=(e:PointerEvent)=>{
    if(isEditing())return;
    e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    try{element.setPointerCapture(e.pointerId);}catch{}
    if(pointers.size===1){lastX=e.clientX;lastY=e.clientY;}
    else if(pointers.size===2){pinchDistance=distance();pinchRadius=radius;const m=midpoint();lastMidX=m.x;lastMidY=m.y;}
  };
  const move=(e:PointerEvent)=>{
    if(isEditing()||!pointers.has(e.pointerId))return;
    e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size>=2){
      const d=distance(),m=midpoint();
      if(pinchDistance>0&&d>0)radius=clamp(pinchRadius*pinchDistance/d,48,265);
      const dx=m.x-lastMidX,dy=m.y-lastMidY;
      const panScale=radius*0.0018;
      const right=new THREE.Vector3(Math.cos(azimuth),0,-Math.sin(azimuth));
      const forward=new THREE.Vector3(Math.sin(azimuth),0,Math.cos(azimuth));
      target.addScaledVector(right,-dx*panScale);
      target.addScaledVector(forward,dy*panScale);
      lastMidX=m.x;lastMidY=m.y;update();return;
    }
    azimuth-=(e.clientX-lastX)*0.0042;
    elevation=clamp(elevation+(e.clientY-lastY)*0.003,0.12,1.5);
    lastX=e.clientX;lastY=e.clientY;update();
  };
  const up=(e:PointerEvent)=>{
    pointers.delete(e.pointerId);
    if(pointers.size===1){const p=[...pointers.values()][0];lastX=p.x;lastY=p.y;}
    if(pointers.size===2){pinchDistance=distance();pinchRadius=radius;const m=midpoint();lastMidX=m.x;lastMidY=m.y;}
    else pinchDistance=0;
  };
  const wheel=(e:WheelEvent)=>{if(isEditing())return;e.preventDefault();radius=clamp(radius+e.deltaY*0.1,48,265);update();};
  element.addEventListener("pointerdown",down);element.addEventListener("pointermove",move);element.addEventListener("pointerup",up);element.addEventListener("pointercancel",up);element.addEventListener("wheel",wheel,{passive:false});
  return {setView,recenter,dispose(){element.removeEventListener("pointerdown",down);element.removeEventListener("pointermove",move);element.removeEventListener("pointerup",up);element.removeEventListener("pointercancel",up);element.removeEventListener("wheel",wheel);element.style.touchAction="";}};
}
