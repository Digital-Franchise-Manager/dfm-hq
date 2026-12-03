import * as THREE from "three";
import {createPlayingField} from "./world/playing-field";
import {attachCameraControls} from "./controls/camera";
import {attachBuildingEditor} from "./controls/building-editor";
export function startGame(host:HTMLElement){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9aa79a);
 const camera=new THREE.PerspectiveCamera(38,1,.1,500),renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xdce8f0,0x526044,2));
 const sun=new THREE.DirectionalLight(0xfff2d8,2.6);sun.position.set(-75,105,55);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00015;sun.shadow.normalBias=.025;sun.shadow.camera.left=-130;sun.shadow.camera.right=130;sun.shadow.camera.top=130;sun.shadow.camera.bottom=-130;scene.add(sun);
 createPlayingField(scene);
 const status=(message:string)=>{const el=document.querySelector<HTMLElement>("#build-status");if(el)el.textContent=message;};
 const editor=attachBuildingEditor(scene,renderer,camera,status);
 const cameraControls=attachCameraControls(renderer,camera,()=>editor.isActive());
 const resize=()=>{if(!host.clientWidth||!host.clientHeight)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};
 const observer=new ResizeObserver(resize);observer.observe(host);resize();let frame=0,lastFrame=performance.now();
 const render=(now:number)=>{frame=requestAnimationFrame(render);const deltaSeconds=Math.min(0.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;editor.update(deltaSeconds);cameraControls.update(deltaSeconds);renderer.render(scene,camera);};frame=requestAnimationFrame(render);
 return {cameraControls,dispose(){cancelAnimationFrame(frame);observer.disconnect();editor.dispose();cameraControls.dispose();scene.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)m.geometry.dispose();if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose());});renderer.dispose();renderer.domElement.remove();}};
}