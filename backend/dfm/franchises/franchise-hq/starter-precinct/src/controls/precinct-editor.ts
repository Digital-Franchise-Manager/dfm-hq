import * as THREE from "three";
export type Editable={id:string;label:string;object:THREE.Group};
type Saved={x:number;z:number;r:number};
const KEY="dfm-precinct-layout-v1";
export function attachPrecinctEditor(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,items:Editable[],status:(s:string)=>void,placementGrid:THREE.GridHelper){
 const el=renderer.domElement,ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
 let enabled=false,dragging=false,selected:Editable|null=null,offset=new THREE.Vector3();
 const cast=(e:PointerEvent)=>{const b=el.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);};
 const owner=(o:THREE.Object3D):Editable|null=>{for(let n:THREE.Object3D|null=o;n;n=n.parent){const f=items.find(x=>x.object===n);if(f)return f;}return null;};
 const choose=(f:Editable|null)=>{selected=f;items.forEach(i=>i.object.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh&&m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(mat=>{if(mat instanceof THREE.MeshStandardMaterial){mat.emissive.set(i===f?0x243b00:0);mat.emissiveIntensity=i===f?.4:0;}});}));status(f?"SELECTED: "+f.label:"TAP A FACILITY TO SELECT");};
 const down=(e:PointerEvent)=>{if(!enabled||(e.pointerType==="mouse"&&e.button!==0))return;cast(e);const hits=ray.intersectObjects(items.map(i=>i.object),true),f=hits.length?owner(hits[0].object):null;choose(f);if(f&&ray.ray.intersectPlane(plane,hit)){offset.set(f.object.position.x-hit.x,0,f.object.position.z-hit.z);dragging=true;el.setPointerCapture(e.pointerId);e.preventDefault();}};
 const move=(e:PointerEvent)=>{if(!enabled||!dragging||!selected)return;cast(e);if(ray.ray.intersectPlane(plane,hit)){const gridSize=0.5;
 selected.object.position.x=THREE.MathUtils.clamp(Math.round((hit.x+offset.x)/gridSize)*gridSize,-130,130);
 selected.object.position.z=THREE.MathUtils.clamp(Math.round((hit.z+offset.z)/gridSize)*gridSize,-110,110);}};
 const up=()=>dragging=false,rotate=(d:number)=>{if(enabled&&selected)selected.object.rotation.y+=THREE.MathUtils.degToRad(d);};
 const save=()=>{const d:Record<string,Saved>={};items.forEach(i=>d[i.id]={x:i.object.position.x,z:i.object.position.z,r:i.object.rotation.y});try{localStorage.setItem(KEY,JSON.stringify(d));status("LAYOUT SAVED ON THIS DEVICE");}catch{status("SAVE FAILED");}};
 const load=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||"{}") as Record<string,Saved>;items.forEach(i=>{const t=d[i.id];if(t&&Number.isFinite(t.x)&&Number.isFinite(t.z)&&Number.isFinite(t.r)){i.object.position.set(t.x,0,t.z);i.object.rotation.y=t.r;}});status("SAVED LAYOUT RESTORED");}catch{status("NO VALID SAVED LAYOUT");}};
 const deleteSelected=()=>{if(!enabled||!selected)return;const item=selected;if(!window.confirm("Delete "+item.label+" from this precinct?"))return;item.object.parent?.remove(item.object);items.splice(items.indexOf(item),1);selected=null;status("DELETED: "+item.label);};
 const reset=()=>{items.forEach(i=>{i.object.position.set(0,0,0);i.object.rotation.set(0,0,0);});choose(null);status("ORIGINAL POSITIONS RESTORED");};
 el.addEventListener("pointerdown",down);el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
 return {setEnabled(v:boolean){enabled=v;dragging=false;placementGrid.visible=v;choose(null);status(v?"EDIT MODE · 0.5M SNAP GRID · DRAG TO PLACE":"VIEW MODE · DRAG TO ORBIT");},rotateLeft:()=>rotate(-15),rotateRight:()=>rotate(15),deleteSelected,save,load,reset,dispose(){el.removeEventListener("pointerdown",down);el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",up);choose(null);}};
}