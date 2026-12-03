import * as THREE from "three";
import {createPlayingField} from "./world/playing-field";
import {createTerrain} from "./world/terrain";
import {createLighting} from "./world/lighting";
import {attachCameraControls} from "./controls/camera";
import {attachBuildingEditor} from "./controls/building-editor";

export function startGame(host:HTMLElement){
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(0x101820);
 scene.fog=new THREE.Fog(0x101820,155,285);

 const camera=new THREE.PerspectiveCamera(38,1,.1,500);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.12;
 host.append(renderer.domElement);

 // Build the complete site before the pitch so the ground, access road,
 // paths, planting and perimeter context are part of the live scene.
 createTerrain(scene);
 createPlayingField(scene);
 const setNightLighting=createLighting(scene);
 setNightLighting(true);

 const status=(message:string)=>{const el=document.querySelector<HTMLElement>("#build-status");if(el)el.textContent=message;};
 const editor=attachBuildingEditor(scene,renderer,camera,status);
 const cameraControls=attachCameraControls(renderer,camera,()=>editor.isActive());

 const resize=()=>{
  if(!host.clientWidth||!host.clientHeight)return;
  camera.aspect=host.clientWidth/host.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(host.clientWidth,host.clientHeight);
 };
 const observer=new ResizeObserver(resize);
 observer.observe(host);
 resize();

 let frame=0,lastFrame=performance.now();
 const render=(now:number)=>{
  frame=requestAnimationFrame(render);
  const deltaSeconds=Math.min(0.05,Math.max(0,(now-lastFrame)/1000));
  lastFrame=now;
  editor.update(deltaSeconds);
  cameraControls.update(deltaSeconds);
  renderer.render(scene,camera);
 };
 frame=requestAnimationFrame(render);

 return {
  cameraControls,
  dispose(){
   cancelAnimationFrame(frame);
   observer.disconnect();
   editor.dispose();
   cameraControls.dispose();
   scene.traverse(o=>{
    const m=o as THREE.Mesh;
    if(m.geometry)m.geometry.dispose();
    if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose());
   });
   renderer.dispose();
   renderer.domElement.remove();
  }
 };
}
