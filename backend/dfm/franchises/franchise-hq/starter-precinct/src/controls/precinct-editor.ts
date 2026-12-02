import * as THREE from "three";
export type Editable={id:string;label:string;object:THREE.Group};
type Saved={x:number;z:number;r:number};
const KEY="dfm-precinct-layout-v1";
export function attachPrecinctEditor(scene:THREE.Scene,renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,items:Editable[],status:(s:string)=>void,placementGrid:THREE.GridHelper){
 const el=renderer.domElement,ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
 let enabled=false,dragging=false,selected:Editable|null=null,offset=new THREE.Vector3(),dragLastValid=new THREE.Vector3(),surfaceMode:"footpath"|"concrete"|null=null,surfaceStart:THREE.Vector3|null=null;
 const cast=(e:PointerEvent)=>{const b=el.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);};
 const owner=(o:THREE.Object3D):Editable|null=>{for(let n:THREE.Object3D|null=o;n;n=n.parent){const f=items.find(x=>x.object===n);if(f)return f;}return null;};
 const choose=(f:Editable|null)=>{selected=f;items.forEach(i=>i.object.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh&&m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(mat=>{if(mat instanceof THREE.MeshStandardMaterial){mat.emissive.set(i===f?0x243b00:0);mat.emissiveIntensity=i===f?.4:0;}});}));status(f?"SELECTED: "+f.label:"TAP A FACILITY TO SELECT");};
 const getBounds=(item:Editable)=>{item.object.updateMatrixWorld(true);return new THREE.Box3().setFromObject(item.object);};
 const overlapsPlayingField=(item:Editable)=>{const b=getBounds(item);return b.min.x<57&&b.max.x>-57&&b.min.z<35&&b.max.z>-35;};
 const overlapsAnotherBuilding=(item:Editable)=>{const candidate=getBounds(item).expandByScalar(.25);return items.some(other=>other!==item&&candidate.intersectsBox(getBounds(other)));};
 const isValidPlacement=(item:Editable)=>!overlapsPlayingField(item)&&!overlapsAnotherBuilding(item);\n const isValidFacilityPlacement=(item:Editable)=>!overlapsPlayingField(item);
 const addSurface=(kind:"footpath"|"concrete",a:THREE.Vector3,b:THREE.Vector3)=>{
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);if(length<1.5){status("SURFACE TOO SHORT · TAP A FURTHER POINT");return;}
  const group=new THREE.Group();group.name=kind+"-"+Date.now();group.position.set((a.x+b.x)/2,0,(a.z+b.z)/2);group.rotation.y=Math.atan2(dx,dz);
  const slab=new THREE.Mesh(new THREE.BoxGeometry(kind==="footpath"?2.2:3.5,.14,length),new THREE.MeshStandardMaterial({color:kind==="footpath"?0xb8b3a5:0x999b98,roughness:1}));
  slab.position.y=.07;slab.receiveShadow=true;slab.castShadow=true;group.add(slab);group.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(group),size=bounds.getSize(new THREE.Vector3());size.x=Math.max(size.x,2.2);size.y=Math.max(size.y,1);size.z=Math.max(size.z,2.2);
  const hitbox=new THREE.Mesh(new THREE.BoxGeometry(size.x,size.y,size.z),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:THREE.DoubleSide}));
  hitbox.position.copy(group.worldToLocal(bounds.getCenter(new THREE.Vector3())));hitbox.userData.editorHitArea=true;group.add(hitbox);const item:Editable={id:group.name,label:kind==="footpath"?"Footpath":"Concrete area",object:group};group.updateMatrixWorld(true);
  if(!isValidPlacement(item)){status("SURFACE BLOCKED · KEEP IT OFF THE FIELD AND BUILDINGS");return;}
  scene.add(group);items.push(item);choose(item);status(kind.toUpperCase()+" PLACED");
 };
 const down=(e:PointerEvent)=>{if(!enabled||(e.pointerType==="mouse"&&e.button!==0))return;cast(e);
  if(surfaceMode){if(!ray.ray.intersectPlane(plane,hit))return;const point=new THREE.Vector3(hit.x,0,hit.z);if(!surfaceStart){surfaceStart=point;status("START POINT SET · TAP END POINT");}else{addSurface(surfaceMode,surfaceStart,point);surfaceStart=null;}e.preventDefault();return;}
  const hits=ray.intersectObjects(items.map(i=>i.object),true),f=hits.length?owner(hits[0].object):null;choose(f);
  if(f&&ray.ray.intersectPlane(plane,hit)){offset.set(f.object.position.x-hit.x,0,f.object.position.z-hit.z);dragLastValid.copy(f.object.position);dragging=true;el.setPointerCapture(e.pointerId);e.preventDefault();}
 };
 const move=(e:PointerEvent)=>{if(!enabled||!dragging||!selected)return;cast(e);if(ray.ray.intersectPlane(plane,hit)){const step=.25,px=selected.object.position.x,pz=selected.object.position.z;
  selected.object.position.x=THREE.MathUtils.clamp(Math.round((hit.x+offset.x)/step)*step,-130,130);selected.object.position.z=THREE.MathUtils.clamp(Math.round((hit.z+offset.z)/step)*step,-110,110);
  if(!isValidFacilityPlacement(selected)){status("MOVING ACROSS FIELD · RELEASE OUTSIDE THE PLAYING AREA");}else{dragLastValid.copy(selected.object.position);status("PLACEMENT VALID · 0.25M SNAP");}
 }};
 const up=()=>{if(dragging&&selected&&!isValidFacilityPlacement(selected)){selected.object.position.copy(dragLastValid);status("BUILDING RETURNED · PLACE IT OUTSIDE THE FIELD");}dragging=false;};
 const rotate=(d:number)=>{if(enabled&&selected){const previousRotation=selected.object.rotation.y,previousPosition=selected.object.position.clone();const centreBefore=new THREE.Box3().setFromObject(selected.object).getCenter(new THREE.Vector3());selected.object.rotation.y+=THREE.MathUtils.degToRad(d);selected.object.updateMatrixWorld(true);const centreAfter=new THREE.Box3().setFromObject(selected.object).getCenter(new THREE.Vector3());selected.object.position.add(centreBefore.sub(centreAfter));selected.object.updateMatrixWorld(true);if(!isValidFacilityPlacement(selected)){selected.object.rotation.y=previousRotation;selected.object.position.copy(previousPosition);selected.object.updateMatrixWorld(true);status("ROTATION BLOCKED · KEEP THE BUILDING OFF THE FIELD");}else status("ROTATED IN PLACE · POSITION PRESERVED");}};
 const rotate180=()=>rotate(180);
 const save=()=>{const d:Record<string,Saved>={};items.forEach(i=>d[i.id]={x:i.object.position.x,z:i.object.position.z,r:i.object.rotation.y});try{localStorage.setItem(KEY,JSON.stringify(d));status("LAYOUT SAVED ON THIS DEVICE");}catch{status("SAVE FAILED");}};
 const load=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||"{}") as Record<string,Saved>,previous=items.map(i=>({item:i,x:i.object.position.x,z:i.object.position.z,r:i.object.rotation.y}));items.forEach(i=>{const t=d[i.id];if(t&&Number.isFinite(t.x)&&Number.isFinite(t.z)&&Number.isFinite(t.r)){i.object.position.set(t.x,0,t.z);i.object.rotation.y=t.r;}});if(items.some(i=>!isValidFacilityPlacement(i))){previous.forEach(p=>{p.item.object.position.set(p.x,0,p.z);p.item.object.rotation.y=p.r;});status("SAVED LAYOUT REJECTED · OVERLAPPING FACILITIES");}else status("SAVED LAYOUT RESTORED");}catch{status("NO VALID SAVED LAYOUT");}};
 const deleteSelected=()=>{if(!enabled||!selected){status("SELECT A FOOTPATH OR BUILDING FIRST");return;}const item=selected;item.object.parent?.remove(item.object);const index=items.indexOf(item);if(index>=0)items.splice(index,1);selected=null;status("DELETED: "+item.label);};
 const reset=()=>{items.forEach(i=>{i.object.position.set(0,0,0);i.object.rotation.set(0,0,0);});choose(null);status("ORIGINAL POSITIONS RESTORED");};
 el.addEventListener("pointerdown",down);el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
 return {setEnabled(v:boolean){enabled=v;dragging=false;surfaceMode=null;surfaceStart=null;placementGrid.visible=v;choose(null);status(v?"EDIT MODE · MOVE FREELY ACROSS FIELD · RELEASE OFF FIELD":"VIEW MODE · DRAG TO ORBIT");},rotateLeft:()=>rotate(-15),rotateRight:()=>rotate(15),rotate180,setSurfaceMode(kind:"footpath"|"concrete"|null){surfaceMode=kind;surfaceStart=null;status(kind?"PLACE "+kind.toUpperCase()+" · TAP TWO POINTS":"SURFACE PLACEMENT OFF");},deleteSelected,save,load,reset,dispose(){el.removeEventListener("pointerdown",down);el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",up);choose(null);}};
}