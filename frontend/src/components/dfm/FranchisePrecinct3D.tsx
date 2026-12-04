import { useEffect, useRef, useState } from "react";
import { ACESFilmicToneMapping, BoxGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer } from "three";
import "./FranchisePrecinct3D.css";

export type PrecinctBuildingId =
  | "stadium" | "clubhouse" | "training" | "medical" | "equipment"
  | "transport" | "hotel" | "merchandise" | "club" | "franchise-hq";

type Props = {
  selectedBuilding: PrecinctBuildingId;
  owned: PrecinctBuildingId[];
  underConstruction: PrecinctBuildingId[];
  rankIsRegional: boolean;
  onSelect: (id: PrecinctBuildingId) => void;
};

const buildingInfo: Array<{id: PrecinctBuildingId; label: string; x: number; z: number; w: number; d: number; h: number}> = [
  {id:"clubhouse",label:"CLUBHOUSE",x:-31,z:-24,w:13,d:9,h:5.2},
  {id:"training",label:"TRAINING",x:31,z:-24,w:14,d:10,h:5.8},
  {id:"medical",label:"MEDICAL CENTRE",x:-31,z:0,w:11,d:8,h:4.8},
  {id:"equipment",label:"EQUIPMENT SHED",x:31,z:0,w:10,d:8,h:4.2},
  {id:"transport",label:"TRANSPORT DEPOT",x:-31,z:24,w:13,d:9,h:4.6},
  {id:"hotel",label:"HOTEL",x:-12,z:-39,w:12,d:9,h:8.5},
  {id:"merchandise",label:"MERCH STORE",x:12,z:-39,w:11,d:8,h:4.8},
  {id:"club",label:"PUB / LEAGUES CLUB",x:31,z:24,w:14,d:10,h:6.2},
  {id:"franchise-hq",label:"FRANCHISE HQ",x:0,z:39,w:15,d:10,h:7.2}
];

export default function FranchisePrecinct3D({selectedBuilding,owned,underConstruction,rankIsRegional,onSelect}:Props){
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const sceneRef=useRef<any>(null);
  const groupsRef=useRef<Record<string,any>>({});
  const onSelectRef=useRef(onSelect);
  const cameraPresetRef=useRef<((mode:"AERIAL"|"GROUND")=>void)|null>(null);
  const [webglError,setWebglError]=useState(false);
  const [cameraMode,setCameraMode]=useState<"AERIAL"|"GROUND">("AERIAL");
  onSelectRef.current=onSelect;

  useEffect(()=>{
    const canvas=canvasRef.current;
    if(!canvas)return;
    let renderer:any;
    try{
      renderer=new WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
    }catch{
      setWebglError(true);
      return;
    }
    const scene=new Scene();
    scene.background=new Color("#a9c2a2");
    scene.fog=new Fog("#a9c2a2",105,190);
    const camera=new PerspectiveCamera(42,1,.1,260);
    const target=new Vector3(0,0,0);
    let radius=116,azimuth=Math.PI/4,polar=1.02;
    const placeCamera=()=>{
      camera.position.set(
        target.x+radius*Math.sin(polar)*Math.sin(azimuth),
        target.y+radius*Math.cos(polar),
        target.z+radius*Math.sin(polar)*Math.cos(azimuth)
      );
      camera.lookAt(target);
    };
    placeCamera();
    cameraPresetRef.current=(mode)=>{radius=mode==="GROUND"?67:116;polar=mode==="GROUND"?1.28:1.02;target.y=mode==="GROUND"?1:0;placeCamera();};
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.shadowMap.enabled=false;
    renderer.outputColorSpace=SRGBColorSpace;
    renderer.toneMapping=ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
    sceneRef.current=scene;

    scene.add(new HemisphereLight(0xeaf4e6,0x52634b,2.1));
    const sun=new DirectionalLight(0xfff3d7,2.2);
    sun.position.set(-45,75,35);
    scene.add(sun);

    const mat=(color:string,roughness=0.86)=>new MeshStandardMaterial({color,roughness});
    const grass=mat("#477d3e"), turf=mat("#397b3c"), road=mat("#343b3b"), line=mat("#edf2df"), concrete=mat("#aeb5a7"), dark=mat("#202a25"), roof=mat("#303a35"), glass=mat("#79a9a2",.3);
    const ground=new Mesh(new PlaneGeometry(170,150),grass);
    ground.rotation.x=-Math.PI/2;ground.position.y=-.18;scene.add(ground);

    const addBox=(parent:any,w:number,h:number,d:number,material:any,x:number,y:number,z:number)=>{
      const mesh=new Mesh(new BoxGeometry(w,h,d),material);
      mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    };
    const addRoad=(x:number,z:number,w:number,d:number)=>{
      const r=addBox(scene,w,.12,d,road,x,-.06,z);
      const dashMat=mat("#d5d6c6");
      if(w>d){
        for(let i=-w/2+3;i<w/2-2;i+=7)addBox(scene,2,.015,.12,dashMat,x+i,.012,z);
      }else{
        for(let i=-d/2+3;i<d/2-2;i+=7)addBox(scene,.12,.015,2,dashMat,x,.012,z+i);
      }
      return r;
    };
    addRoad(0,-56,144,7);addRoad(0,56,144,7);addRoad(-66,0,7,112);addRoad(66,0,7,112);
    addRoad(0,-47,7,18);addRoad(0,47,7,18);
    addBox(scene,130,.08,1.3,concrete,0,.01,-61);
    addBox(scene,130,.08,1.3,concrete,0,.01,61);

    // Main rugby league field: green playing surface, white touchlines, halfway and 10 m lines.
    const field=addBox(scene,56,.16,34,turf,0,.02,0);field.userData.buildingId="stadium";
    const fieldLine=mat("#f4f5e9");
    const fieldLines:Array<[number,number,number,number,number,number]>=[
      [56,.035,.16,0,.13,-17],[56,.035,.16,0,.13,17],
      [.16,.035,34,-28,.13,0],[.16,.035,34,28,.13,0],
      [.16,.035,34,0,.14,0],
      [.12,.035,34,-18.7,.13,0],[.12,.035,34,-9.3,.13,0],
      [.12,.035,34,9.3,.13,0],[.12,.035,34,18.7,.13,0]
    ];
    for(const [w,h,d,x,y,z] of fieldLines)addBox(scene,w,h,d,fieldLine,x,y,z);
    const centreCircle=new Mesh(new TorusGeometry(3.1,.07,6,48),fieldLine);
    centreCircle.rotation.x=Math.PI/2;centreCircle.position.y=.15;scene.add(centreCircle);
    for(const x of [-28,28])for(const z of [-17,17]){
      const post=new Mesh(new CylinderGeometry(.08,.08,6,8),mat("#f4f5e9"));
      post.position.set(x,3,z);scene.add(post);
    }
    // Small starter grandstand and four floodlight poles.
    addBox(scene,39,1.2,4,concrete,0,.72,-21.5);
    addBox(scene,39,.4,1.1,dark,0,1.5,-21.5);
    for(let i=0;i<4;i++){
      const pole=new Mesh(new CylinderGeometry(.13,.2,13,8),mat("#8e9890"));
      pole.position.set(i%2===0?-34:34,6.5,i<2?-22:22);scene.add(pole);
      const lamp=addBox(scene,1.5,.35,.7,mat("#fff0bd"),i%2===0?-34:34,13.1,i<2?-22:22);
    }
    // Walkways and landscaped pockets.
    addRoad(0,-27,62,3);addRoad(0,27,62,3);
    addRoad(-38,0,3,58);addRoad(38,0,3,58);
    const treeMat=mat("#285b32"),trunkMat=mat("#76543a");
    const addTree=(x:number,z:number,scale=1)=>{
      const trunk=new Mesh(new CylinderGeometry(.22*scale,.34*scale,2.2*scale,7),trunkMat);
      trunk.position.set(x,1.1*scale,z);scene.add(trunk);
      const crown=new Mesh(new ConeGeometry(1.5*scale,4.2*scale,7),treeMat);
      crown.position.set(x,3.9*scale,z);scene.add(crown);
    };
    const treePositions:Array<[number,number]>=[[-54,-42],[-54,42],[54,-42],[54,42],[-48,-8],[48,12],[-18,48],[20,48],[-18,-49],[20,-49]];\n    for(const [x,z] of treePositions)addTree(x,z,.9);

    const groups:Record<string,any>={};
    const buildingMaterials:Record<string,any>={};
    const makeBuilding=(info:typeof buildingInfo[number])=>{
      const group=new Group();group.position.set(info.x,0,info.z);group.userData.buildingId=info.id;
      const foundation=addBox(group,info.w+1,.22,info.d+1,mat("#9ba58f"),0,.12,0);
      const body=addBox(group,info.w,info.h,info.d,mat("#879486"),0,info.h/2,0);
      const roofMesh=addBox(group,info.w+1,.65,info.d+1,roof,0,info.h+.3,0);
      addBox(group,info.w*.42,info.h*.44,.12,glass,0,info.h*.47,info.d/2+.07);
      addBox(group,info.w*.18,info.h*.35,.14,dark,-info.w*.25,info.h*.36,info.d/2+.08);
      // Front entry canopy and stairs.
      addBox(group,info.w*.38,.35,2,dark,0,info.h*.72,info.d/2+1);
      addBox(group,info.w*.48,.2,1.3,concrete,0,.1,info.d/2+1.3);
      // Roof trim and visible facility marker.
      addBox(group,info.w*.22,.25,.18,mat("#c7ff00"),0,info.h+.72,info.d/2+.1);
      group.userData.body=body;group.userData.roof=roofMesh;group.userData.foundation=foundation;
      scene.add(group);groups[info.id]=group;
      buildingMaterials[info.id]={body,roofMesh};
    };
    for(const info of buildingInfo)makeBuilding(info);
    // Stadium manager's building is represented by the field and its modest starter grandstand.
    const stadiumGroup=new Group();stadiumGroup.userData.buildingId="stadium";stadiumGroup.position.set(0,0,0);scene.add(stadiumGroup);groups.stadium=stadiumGroup;

    // Site boundary markers make future expansion areas visible.
    const boundaryMat=mat("#e3e8d7");
    const boundaryMarkers:Array<[number,number,number,number]>=[[-48,-34,1,.4],[48,-34,1,.4],[-48,34,1,.4],[48,34,1,.4]];\n    for(const [x,z,w,d] of boundaryMarkers){
      const marker=addBox(scene,w,1.4,d,boundaryMat,x,.7,z);
    }
    groupsRef.current=groups;

    const raycaster=new Raycaster();
    const pointer=new Vector2();
    const pointers=new Map<number,{x:number;y:number}>();
    let dragStart:{x:number;y:number}|null=null;
    let previous:{x:number;y:number}|null=null;
    let pinchDistance=0;
    let moved=false;
    const pick=(clientX:number,clientY:number)=>{
      const rect=canvas.getBoundingClientRect();
      pointer.x=((clientX-rect.left)/rect.width)*2-1;
      pointer.y=-((clientY-rect.top)/rect.height)*2+1;
      raycaster.setFromCamera(pointer,camera);
      const hits=raycaster.intersectObjects(scene.children,true);
      for(const hit of hits){
        let node=hit.object;
        while(node&&node!==scene&&!node.userData?.buildingId)node=node.parent;
        const id=node?.userData?.buildingId as PrecinctBuildingId|undefined;
        if(id){onSelectRef.current(id);return;}
      }
    };
    const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
    const onPointerDown=(event:PointerEvent)=>{
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      if(pointers.size===1){dragStart={x:event.clientX,y:event.clientY};previous={x:event.clientX,y:event.clientY};moved=false;}
      if(pointers.size===2){const pts=[...pointers.values()];pinchDistance=distance(pts[0]!,pts[1]!);}
    };
    const onPointerMove=(event:PointerEvent)=>{
      if(!pointers.has(event.pointerId))return;
      const old=pointers.get(event.pointerId)!;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      if(pointers.size===2){
        const pts=[...pointers.values()],next=distance(pts[0],pts[1]);
        if(pinchDistance>0)radius=MathUtils.clamp(radius+(pinchDistance-next)*.22,48,155);
        pinchDistance=next;moved=true;placeCamera();return;
      }
      if(previous){
        const dx=event.clientX-previous.x,dy=event.clientY-previous.y;
        if(Math.abs(dx)+Math.abs(dy)>2)moved=true;
        azimuth-=dx*.006;polar=MathUtils.clamp(polar+dy*.005,.32,1.38);
        placeCamera();
      }
      previous={x:event.clientX,y:event.clientY};
    };
    const onPointerUp=(event:PointerEvent)=>{
      const point=pointers.get(event.pointerId);
      if(point&&dragStart&&!moved&&pointers.size===1)pick(event.clientX,event.clientY);
      pointers.delete(event.pointerId);
      if(pointers.size===1){const remaining=[...pointers.values()][0]!;previous=remaining;dragStart=remaining;}
      else{previous=null;dragStart=null;}
      pinchDistance=0;
    };
    const onWheel=(event:WheelEvent)=>{event.preventDefault();radius=MathUtils.clamp(radius+event.deltaY*.045,48,155);placeCamera();};
    canvas.addEventListener("pointerdown",onPointerDown);
    canvas.addEventListener("pointermove",onPointerMove);
    canvas.addEventListener("pointerup",onPointerUp);
    canvas.addEventListener("pointercancel",onPointerUp);
    canvas.addEventListener("wheel",onWheel,{passive:false});
    const resize=()=>{
      const width=canvas.clientWidth||640,height=canvas.clientHeight||420;
      renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
    };
    const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
    let frame=0;
    const animate=()=>{frame=requestAnimationFrame(animate);renderer.render(scene,camera);};
    animate();
    return ()=>{
      cancelAnimationFrame(frame);observer.disconnect();
      canvas.removeEventListener("pointerdown",onPointerDown);canvas.removeEventListener("pointermove",onPointerMove);
      canvas.removeEventListener("pointerup",onPointerUp);canvas.removeEventListener("pointercancel",onPointerUp);
      canvas.removeEventListener("wheel",onWheel);
      scene.traverse((object:any)=>{object.geometry?.dispose?.();if(Array.isArray(object.material))object.material.forEach((m:any)=>m.dispose?.());else object.material?.dispose?.();});
      renderer.dispose();sceneRef.current=null;groupsRef.current={};cameraPresetRef.current=null;
    };
  },[]);

  useEffect(()=>{
    for(const [id,group] of Object.entries(groupsRef.current)){
      const ownedNow=owned.includes(id as PrecinctBuildingId);
      const building=buildingInfo.find(item=>item.id===id);
      const selectedNow=id===selectedBuilding;
      if(id==="stadium"){
        group.visible=true;
        continue;
      }
      group.visible=true;
      group.traverse((object:any)=>{
        if(!object.isMesh)return;
        object.visible=ownedNow||underConstruction.includes(id as PrecinctBuildingId)||object===group.userData.foundation;
        if(object.material?.color){
          if(object===group.userData.body)object.material.color.set(ownedNow?"#879486":underConstruction.includes(id as PrecinctBuildingId)?"#9c9a72":"#68736b");
          if(object===group.userData.roof)object.material.color.set(selectedNow?"#c7ff00":ownedNow?"#303a35":underConstruction.includes(id as PrecinctBuildingId)?"#827b55":"#48534c");
          object.material.needsUpdate=true;
        }
      });
      group.scale.setScalar(selectedNow?1.035:1);
    }
  },[selectedBuilding,owned,underConstruction]);

  return <section className="fd-3d-precinct" aria-label="Interactive three-dimensional franchise sporting precinct">
    <div className="fd-3d-toolbar">
      <div><small>INTERACTIVE 3D ENVIRONMENT</small><strong>FRANCHISE PRECINCT</strong></div>
      <div className="fd-3d-actions">
        <button type="button" className={cameraMode==="AERIAL"?"active":""} onClick={()=>{setCameraMode("AERIAL");cameraPresetRef.current?.("AERIAL");}}>AERIAL</button>
        <button type="button" className={cameraMode==="GROUND"?"active":""} onClick={()=>{setCameraMode("GROUND");cameraPresetRef.current?.("GROUND");}}>GROUND VIEW</button>
      </div>
    </div>
    {webglError?<div className="fd-3d-fallback"><b>3D GRAPHICS UNAVAILABLE</b><p>This browser or device could not start WebGL. Try enabling hardware acceleration or using a current browser.</p></div>:<div className="fd-3d-canvas-wrap">
      <canvas ref={canvasRef} aria-label="3D precinct. Drag to rotate, pinch or scroll to zoom, and tap buildings to select."/>
      <div className="fd-3d-hud"><span>DRAG TO ROTATE</span><span>PINCH TO ZOOM</span><span>TAP A BUILDING TO ENTER</span></div>
      <div className="fd-3d-compass">N</div>
    </div>}
    <div className="fd-3d-legend"><span><i className="owned"/> OWNED</span><span><i className="planned"/> AVAILABLE TO DEVELOP</span><span><i className="build"/> UNDER CONSTRUCTION</span><span className="fd-3d-rank-note">Franchise HQ unlocks at Regional rank</span></div>
    <div className="fd-3d-selected">SELECTED FACILITY: <b>{selectedBuilding.replace("-"," ").toUpperCase()}</b>{!owned.includes(selectedBuilding)&&<span>{underConstruction.includes(selectedBuilding)?"UNDER CONSTRUCTION":selectedBuilding==="franchise-hq"&&!rankIsRegional?"REGIONAL RANK REQUIRED":"DEVELOPMENT SITE"}</span>}</div>
  </section>;
}
