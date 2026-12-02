import * as THREE from "three";
import {createTerrain} from "./world/terrain";import {createPlayingField} from "./world/playing-field";import {createLighting} from "./world/lighting";
import {createClubhouse} from "./facilities/rank/local-rlfc/clubhouse";import {createChangeRooms} from "./facilities/rank/local-rlfc/changerooms";import {createStorageShed} from "./facilities/rank/local-rlfc/storage-shed";import {createCarpark} from "./facilities/rank/local-rlfc/carpark";
import {attachCameraControls} from "./controls/camera";import {attachPrecinctEditor,type Editable} from "./controls/precinct-editor";
export function startGame(host:HTMLElement){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9aa79a);const camera=new THREE.PerspectiveCamera(38,1,.1,500);const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(renderer.domElement);
 createTerrain(scene);createPlayingField(scene);const facilities:Editable[]=[];
 const add=(id:string,label:string,build:(g:THREE.Group)=>void,offsetX=0,offsetZ=0)=>{
  const group=new THREE.Group();group.name=id;build(group);group.position.set(offsetX,0,offsetZ);scene.add(group);
  // Invisible, generous hit volume makes small/mobile touch targets reliable.
  group.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(group);
  if(!bounds.isEmpty()){
   const size=bounds.getSize(new THREE.Vector3());
   size.x=Math.max(size.x,8);size.y=Math.max(size.y,5);size.z=Math.max(size.z,8);
   const centre=bounds.getCenter(new THREE.Vector3());
   const hit=new THREE.Mesh(new THREE.BoxGeometry(size.x,size.y,size.z),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:THREE.DoubleSide}));
   hit.name="editor-hit-area";hit.position.copy(centre);hit.userData.editorHitArea=true;group.add(hit);
  }
  facilities.push({id,label,object:group});
 };
 add("clubhouse","Clubhouse & canteen",createClubhouse,30,-15);add("changerooms","Home & away change rooms",createChangeRooms,0,-32);add("shed","Storage shed",createStorageShed,-100,95);add("carpark","30-space gravel car park",createCarpark);
 const setNight=createLighting(scene);let editing=false;const cameraControls=attachCameraControls(renderer,camera,()=>editing);
 const placementGrid=new THREE.GridHelper(240,480,0x9bd52a,0x9bd52a);placementGrid.position.y=0.025;placementGrid.visible=false;const gridMaterials=Array.isArray(placementGrid.material)?placementGrid.material:[placementGrid.material];gridMaterials.forEach(m=>{m.transparent=true;m.opacity=0.22;});scene.add(placementGrid);
 const editor=attachPrecinctEditor(scene,renderer,camera,facilities,s=>{const e=document.querySelector<HTMLElement>("#editor-status");if(e)e.textContent=s;},placementGrid);
 const resize=()=>{if(!host.clientWidth||!host.clientHeight)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};const observer=new ResizeObserver(resize);observer.observe(host);resize();
 let frame=0;const render=()=>{frame=requestAnimationFrame(render);renderer.render(scene,camera);};render();
 return {setNight,cameraControls,editor:{setEnabled(v:boolean){editing=v;editor.setEnabled(v);},rotateLeft:editor.rotateLeft,rotateRight:editor.rotateRight,rotate180:editor.rotate180,setSurfaceMode:editor.setSurfaceMode,deleteSelected:editor.deleteSelected,save:editor.save,load:editor.load,reset:editor.reset},dispose(){cancelAnimationFrame(frame);observer.disconnect();editor.dispose();cameraControls.dispose();scene.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)m.geometry.dispose();if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose());});renderer.dispose();renderer.domElement.remove();}};
}