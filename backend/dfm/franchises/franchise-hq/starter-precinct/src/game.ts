import * as THREE from "three";
import { createTerrain } from "./world/terrain";
import { createPlayingField } from "./world/playing-field";
import { createLighting } from "./world/lighting";
import { createClubhouse } from "./facilities/rank/local-rlfc/clubhouse";
import { createChangeRooms } from "./facilities/rank/local-rlfc/changerooms";
import { createStorageShed } from "./facilities/rank/local-rlfc/storage-shed";
import { createCarpark } from "./facilities/rank/local-rlfc/carpark";
import { attachCameraControls } from "./controls/camera";

export function startGame(host:HTMLElement){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9aa79a);scene.fog=new THREE.Fog(0x9aa79a,115,245);
 const camera=new THREE.PerspectiveCamera(38,1,.1,500);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
 host.append(renderer.domElement);
 createTerrain(scene);createPlayingField(scene);createClubhouse(scene);createChangeRooms(scene);createStorageShed(scene);createCarpark(scene);
 const setNight=createLighting(scene);
 const detachCamera=attachCameraControls(renderer,camera);
 const resize=()=>{if(!host.clientWidth||!host.clientHeight)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 let frame=0;const render=()=>{frame=requestAnimationFrame(render);renderer.render(scene,camera);};render();
 return {setNight,dispose(){cancelAnimationFrame(frame);observer.disconnect();detachCamera();scene.traverse(object=>{const mesh=object as THREE.Mesh;if(mesh.geometry)mesh.geometry.dispose();if(mesh.material){const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];materials.forEach(material=>material.dispose());}});renderer.dispose();renderer.domElement.remove();}};
}