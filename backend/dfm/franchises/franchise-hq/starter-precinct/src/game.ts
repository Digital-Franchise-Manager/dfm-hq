import * as THREE from "three";
import {createPlayingField} from "./world/playing-field";
import {attachCameraControls} from "./controls/camera";

/** Field-only inspection scene: no facilities, terrain props, roads, parking, fences or floodlight structures. */
export function startGame(host:HTMLElement){
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(0x9aa79a);
 const camera=new THREE.PerspectiveCamera(38,1,.1,500);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 host.append(renderer.domElement);
 // Lighting only illuminates the playing surface; no visible light masts or site objects are created.
 scene.add(new THREE.HemisphereLight(0xdce8f0,0x526044,2.0));
 const sun=new THREE.DirectionalLight(0xfff2d8,2.6);
 sun.position.set(-75,105,55);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00015;sun.shadow.normalBias=.025;
 sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;
 scene.add(sun);
 createPlayingField(scene);
 const cameraControls=attachCameraControls(renderer,camera);
 const resize=()=>{
  if(!host.clientWidth||!host.clientHeight)return;
  camera.aspect=host.clientWidth/host.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(host.clientWidth,host.clientHeight);
 };
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 let frame=0;
 const render=()=>{frame=requestAnimationFrame(render);renderer.render(scene,camera);};
 render();
 return {
  cameraControls,
  dispose(){
   cancelAnimationFrame(frame);observer.disconnect();cameraControls.dispose();
   scene.traverse(o=>{
    const m=o as THREE.Mesh;
    if(m.geometry)m.geometry.dispose();
    if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose());
   });
   renderer.dispose();renderer.domElement.remove();
  }
 };
}
