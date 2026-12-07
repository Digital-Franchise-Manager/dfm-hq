import { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer
} from "three";
import { createClubhouseSign, createPrecinctMaterials, createPrecinctSky, precinctRandom } from "./precinctMaterials";
import { addPrecinctTrees, type PrecinctTree } from "./precinctVegetation";
import { SUB01 } from "../../dfm/franchise-hq/sub01-layout";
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
  branding?: {name:string;primary:string;secondary:string};
};

type BuildingDefinition = {
  id: PrecinctBuildingId;
  label: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  zone: string;
};

const buildingInfo: BuildingDefinition[] = [
 {id:"clubhouse",label:"CLUBHOUSE",...SUB01.clubhouse,zone:"COMMUNITY"},
 {id:"equipment",label:"EQUIPMENT SHED",...SUB01.equipment,zone:"OPERATIONS"},
 ...SUB01.future.map(site=>({...site,id:site.id as PrecinctBuildingId,label:site.id.replace("-"," ").toUpperCase(),zone:"FUTURE DEVELOPMENT"}))
];

const FIELD = {
  playingLength: SUB01.field.playingLength,
  inGoalLength: SUB01.field.inGoalLength,
  width: SUB01.field.width,
  tryLine: SUB01.field.playingLength/2,
  deadBallLine: SUB01.field.playingLength/2+SUB01.field.inGoalLength,
  halfWidth: SUB01.field.width/2
} as const;

// The exclusion rectangle protects the complete field and a generous safety run-off.
// No roads, paths, buildings, planting, parking or precinct furniture are placed inside it.
const FIELD_EXCLUSION = { x: SUB01.field.exclusionX, z: SUB01.field.exclusionZ } as const;

export default function FranchisePrecinct3D({
  selectedBuilding,
  owned,
  underConstruction,
  rankIsRegional,
  onSelect,
  branding
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const groupsRef = useRef<Record<string, any>>({});
  const onSelectRef = useRef(onSelect);
  const redrawRef = useRef<(() => void) | null>(null);
  const cameraPresetRef = useRef<((mode: "AERIAL" | "GROUND") => void) | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [cameraMode, setCameraMode] = useState<"AERIAL" | "GROUND">("AERIAL");
  onSelectRef.current = onSelect;
  const brandName=branding?.name || "COMMUNITY PARK";
  const primary=/^#[0-9a-f]{6}$/i.test(branding?.primary||"")?branding!.primary:"#254b39";
  const secondary=/^#[0-9a-f]{6}$/i.test(branding?.secondary||"")?branding!.secondary:"#e9d5a0";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: any;
    try {
      renderer = new WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "default"
      });
    } catch {
      setWebglError(true);
      return;
    }

    const scene = new Scene();
    const sky = createPrecinctSky();
    scene.background = sky;
    scene.environment = sky;
    scene.environmentIntensity = 0.55;
    scene.fog = new Fog("#c6d8e3", 490, 920);
    const camera = new PerspectiveCamera(52, 1, 0.15, 900);
    const target = new Vector3();
    let radius = 235;
    let azimuth = 2.65;
    let polar = 0.66;
    let groundView = false;
    let frame: number | null = null;
    const requestRender = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        renderer.render(scene, camera);
      });
    };
    redrawRef.current = () => {
      renderer.shadowMap.needsUpdate = true;
      requestRender();
    };

    const placeCamera = () => {
      const horizontal = groundView ? radius : radius * Math.sin(polar);
      camera.position.set(
        target.x + horizontal * Math.sin(azimuth),
        groundView ? 1.7 : target.y + radius * Math.cos(polar),
        target.z + horizontal * Math.cos(azimuth)
      );
      if (groundView) {
        camera.lookAt(target.x, camera.position.y + Math.tan(Math.PI / 2 - polar) * radius, target.z);
      } else {
        camera.lookAt(target);
      }
      camera.fov = groundView ? 57 : Math.min(76, 52 / Math.sqrt(Math.min(1, camera.aspect)));
      camera.updateProjectionMatrix();
      requestRender();
    };
    cameraPresetRef.current = (mode) => {
      groundView = mode === "GROUND";
      radius = groundView ? 22 : 235;
      azimuth = groundView ? Math.PI : 2.65;
      polar = groundView ? 1.53 : 0.66;
      target.set(groundView ? SUB01.clubhouse.x : 0, 0, groundView ? SUB01.clubhouse.z : 12);
      placeCamera();
    };

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    scene.add(new HemisphereLight(0xe0edff, 0x73624c, 0.9));
    const sun = new DirectionalLight(0xffebcd, 2.5);
    sun.position.set(-135, 140, -115);
    sun.castShadow = true;
    const shadowSize = Math.min(renderer.capabilities.maxTextureSize, window.innerWidth < 760 ? 1024 : 2048);
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(sun.shadow.camera, { left: -212, right: 212, top: 210, bottom: -210, near: 1, far: 505 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.13;
    sun.shadow.bias = -0.00018;
    sun.shadow.radius = 2;
    scene.add(sun);
    placeCamera();

    const materials = createPrecinctMaterials(renderer.capabilities.getMaxAnisotropy());
    const mat = (color: string, roughness = 0.86) =>
      new MeshStandardMaterial({ color, roughness });
    const turf = materials.surface("grass", "#527748");
    const outerGrass = materials.surface("grass", "#6e7d4d");
    const road = materials.surface("asphalt", "#505253");
    const pathMaterial = materials.surface("concrete", "#b9b4a7");
    const concrete = materials.surface("concrete", "#9f9d93");
    const dark = mat("#333733");
    const roof = materials.surface("roofing", "#4e5859");
    const glass = new MeshStandardMaterial({ color: "#506570", roughness: 0.2, metalness: 0.46 });
    const accent = mat(primary);
    const brandTrim = mat(secondary);
    const white = mat("#e8e5d8");

    const addBox = (
      parent: any,
      w: number,
      h: number,
      d: number,
      material: any,
      x: number,
      y: number,
      z: number
    ) => {
      const geometry = new BoxGeometry(w, h, d);
      if (material.map) {
        const uv = geometry.attributes.uv;
        const normal = geometry.attributes.normal;
        for (let index = 0; index < uv.count; index++) {
          uv.setXY(
            index,
            uv.getX(index) * (normal.getX(index) ? d : w),
            uv.getY(index) * (normal.getY(index) ? d : h)
          );
        }
      }
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = h >= 0.25;
      mesh.receiveShadow = true;
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };

    const groundGeometry = new PlaneGeometry(1350, 1350, 84, 84);
    const groundUv = groundGeometry.attributes.uv;
    for (let index = 0; index < groundUv.count; index++) {
      groundUv.setXY(index, groundUv.getX(index) * 1350, groundUv.getY(index) * 1350);
    }
    const groundColors = [];
    groundGeometry.rotateX(-Math.PI / 2);
    const groundVertices = groundGeometry.attributes.position;
    for (let index = 0; index < groundVertices.count; index++) {
      const x = groundVertices.getX(index);
      const z = groundVertices.getZ(index);
      const outskirts = MathUtils.smoothstep(Math.hypot(x, z), 435, 670);
      const hills = 21 + 10 * Math.sin(x * 0.016) + 12 * Math.cos(z * 0.015 + x * 0.008);
      groundVertices.setY(index, outskirts * hills);
      const variation = Math.sin(x * 0.04 + z * 0.017) * Math.sin(z * 0.046 - x * 0.012);
      groundColors.push(0.88 + variation * 0.09, 0.9 + variation * 0.08, 0.8 + variation * 0.14);
    }
    groundGeometry.computeVertexNormals();
    groundGeometry.setAttribute("color", new Float32BufferAttribute(groundColors, 3));
    outerGrass.vertexColors = true;
    const ground = new Mesh(groundGeometry, outerGrass);
    ground.receiveShadow = true;
    ground.position.y = -0.1;
    scene.add(ground);

    const isOutsideFieldExclusion = (x: number, z: number, halfW = 0, halfD = 0) =>
      Math.abs(x) - halfW >= FIELD_EXCLUSION.x ||
      Math.abs(z) - halfD >= FIELD_EXCLUSION.z;

    const addRoad = (x: number, z: number, w: number, d: number) => {
      if (!isOutsideFieldExclusion(x, z, w / 2, d / 2)) {
        throw new Error("Precinct road intersects the protected rugby league field exclusion zone.");
      }
      const surface = addBox(scene, w, 0.16, d, road, x, -0.08, z);
      const dash = mat("#d5d9ce");
      if (w > d) {
        for (let offset = -w / 2 + 5; offset < w / 2 - 3; offset += 12) {
          addBox(scene, 4, 0.02, 0.16, dash, x + offset, 0.012, z);
        }
      } else {
        for (let offset = -d / 2 + 5; offset < d / 2 - 3; offset += 12) {
          addBox(scene, 0.16, 0.02, 4, dash, x, 0.012, z + offset);
        }
      }
      return surface;
    };

    const addPath = (x: number, z: number, w: number, d: number) => {
      if (!isOutsideFieldExclusion(x, z, w / 2, d / 2)) {
        throw new Error("Precinct pedestrian path intersects the protected rugby league field exclusion zone.");
      }
      return addBox(scene, w, 0.1, d, pathMaterial, x, -0.025, z);
    };

    // -------------------------------------------------------------------------
    // CENTRAL STADIUM: 120 m overall length (100 m field + 2 x 10 m in-goals),
    // 68 m wide. The field and safety run-off remain completely free of objects.
    // -------------------------------------------------------------------------
    const field = addBox(
      scene,
      FIELD.deadBallLine * 2,
      0.18,
      FIELD.width,
      turf,
      0,
      0.02,
      0
    );
    field.userData.buildingId = "stadium";
    const inGoalTurf = materials.surface("grass", "#4a6e42");
    const mownTurf = materials.surface("grass", "#5c7d4a");
    for (let x = -45; x < 50; x += 20) {
      addBox(scene, 10, 0.012, FIELD.width - 0.2, mownTurf, x, 0.112, 0);
    }
    addBox(scene, FIELD.inGoalLength, 0.02, FIELD.width - 0.4, inGoalTurf, -FIELD.tryLine - FIELD.inGoalLength / 2, 0.125, 0);
    addBox(scene, FIELD.inGoalLength, 0.02, FIELD.width - 0.4, inGoalTurf, FIELD.tryLine + FIELD.inGoalLength / 2, 0.125, 0);

    // Touchlines, dead-ball lines, try lines, halfway and the 10 m interval markings.
    addBox(scene, FIELD.deadBallLine * 2, 0.045, 0.22, white, 0, 0.14, -FIELD.halfWidth);
    addBox(scene, FIELD.deadBallLine * 2, 0.045, 0.22, white, 0, 0.14, FIELD.halfWidth);
    addBox(scene, 0.22, 0.045, FIELD.width, white, -FIELD.deadBallLine, 0.14, 0);
    addBox(scene, 0.22, 0.045, FIELD.width, white, FIELD.deadBallLine, 0.14, 0);
    addBox(scene, 0.22, 0.045, FIELD.width, white, -FIELD.tryLine, 0.145, 0);
    addBox(scene, 0.22, 0.045, FIELD.width, white, FIELD.tryLine, 0.145, 0);
    addBox(scene, 0.2, 0.045, FIELD.width, white, 0, 0.15, 0);

    for (const distanceFromTryLine of [10, 20, 30, 40]) {
      const x = FIELD.tryLine - distanceFromTryLine;
      addBox(scene, 0.14, 0.04, FIELD.width, white, -x, 0.145, 0);
      addBox(scene, 0.14, 0.04, FIELD.width, white, x, 0.145, 0);
    }

    // Small centre mark; deliberately no soccer-style centre spot or penalty markings.
    addBox(scene, 1.8, 0.045, 0.18, white, 0, 0.16, 0);

    // Two NRL-style H-shaped goalposts, centred on each try line.
    const addGoalPosts = (x: number) => {
      const postMaterial = mat("#f7f7ee", 0.48);
      for (const z of [-2.85, 2.85]) {
        const upright = new Mesh(new CylinderGeometry(0.16, 0.19, 10, 10), postMaterial);
        upright.position.set(x, 5, z);
        scene.add(upright);
        addBox(scene,0.48,1.6,0.48,accent,x,0.8,z);
      }
      addBox(scene, 0.24, 0.24, 5.7, postMaterial, x, 3, 0);
    };
    addGoalPosts(-FIELD.tryLine);
    addGoalPosts(FIELD.tryLine);

    // Grassroots has no owned grandstands or scoreboard. Rank alone must never create them.
    for (const light of SUB01.lights) {
      const {x,z,height}=light;
      const pole=new Mesh(new CylinderGeometry(0.11,0.19,height,12),mat("#8c9997",0.46));
      pole.position.set(x,height/2,z);pole.castShadow=true;pole.userData.buildingId="stadium";scene.add(pole);
      addBox(scene,1.0,0.14,0.45,dark,x,height-0.2,z);
      for(const offset of [-0.32,0.32]){
       const fitting=addBox(scene,0.48,0.34,0.24,mat("#dce3df",0.32),x+offset,height,z);
       fitting.rotation.x=-0.35;fitting.userData.buildingId="stadium";
      }
      addBox(scene,0.85,0.16,0.85,concrete,x,0.08,z);
    }
    // Fixed arrival and pedestrian paths outside the entire protected field zone.
    addRoad(0,102,206,7);
    addRoad(-100,0,7,197);
    addRoad(100,0,7,197);
    addPath(-32,62,57,2.4);
    addPath(-43,88,2.5,16);
    addPath(0,86,2.5,13);
    addPath(25,94,41,2.4);
    // Low perimeter rail: protected run-off is clear, with breaks at access routes.
    const rail=mat("#8a9891",0.48);
    for(const z of [-57.5,57.5]){
      for(let x=-80;x<=80;x+=4){
        if(z>0&&x>=-6&&x<=6)continue;
        addBox(scene,0.085,0.95,0.085,rail,x,0.48,z);
        if(x<80&&!(z>0&&x>=-10&&x<=6))addBox(scene,4,0.07,0.07,rail,x+2,0.91,z);
      }
    }
    for(const x of [-83.5,83.5]){
      for(let z=-56;z<=56;z+=4){
        addBox(scene,0.085,0.95,0.085,rail,x,0.48,z);
        if(z<56)addBox(scene,0.07,0.07,4,rail,x,0.91,z+2);
      }
    }

    // -------------------------------------------------------------------------
    // ARCHITECTURAL BUILDINGS: coherent modern sports-campus language with
    // stepped masses, glazing, covered entries, roof plant and facade rhythm.
    // -------------------------------------------------------------------------
    const groups: Record<string, any> = {};
    const brass = mat("#8c836c", 0.55);
    const clubhouseSign = createClubhouseSign(brandName,primary,secondary);
    const clubhouseBrick = materials.surface("brick", "#a47960");
    const facade = materials.surface("concrete", "#c6bdb0");
    const selectedOutline = new MeshBasicMaterial({ color: "#d6e2a2" });
    const timber=mat("#e3d7be");
    const door=mat("#3b4b49",0.55);
    const aluminium=mat("#c8cbc2",0.48);
    // Original single-storey architectural models: pitched corrugated roof, gable ends,
    // window reveals, canteen servery, verandah, gutters and rainwater downpipes.
    const pitchedRoof=(parent:any,w:number,d:number,h:number,material:any)=>{
      const pitch=0.24,half=d/2+0.52,rise=half*Math.tan(pitch);
      for(const side of [-1,1]){
        const panel=addBox(parent,w+1,0.14,half/Math.cos(pitch),material,0,h+rise/2,side*half/2);
        panel.rotation.x=side*pitch;
        addBox(parent,w+1.1,0.15,0.13,aluminium,0,h+0.015,side*half);
        const gable=new BufferGeometry();
        const vertices=[0,0,-d/2,0,rise,0,0,0,d/2];
        if(side<0)vertices.splice(0,9,0,0,d/2,0,rise,0,0,0,-d/2);
        gable.setAttribute("position",new Float32BufferAttribute(vertices,3));gable.computeVertexNormals();
        const end=new Mesh(gable,timber);end.position.set(side*w/2,h,0);end.castShadow=true;parent.add(end);
      }
      addBox(parent,w+1.05,0.13,0.22,material,0,h+rise+0.03,0);
    };
    const windowBay=(parent:any,x:number,z:number,w:number)=>{
      addBox(parent,w+0.14,1.26,0.11,aluminium,x,1.95,z);
      addBox(parent,w,1.12,0.13,glass,x,1.95,z-0.07);
      addBox(parent,0.065,1.16,0.17,aluminium,x,1.95,z-0.13);
      addBox(parent,w+0.2,0.09,0.3,concrete,x,1.31,z-0.12);
    };
    const makeStarter=(info:BuildingDefinition,kind:"clubhouse"|"equipment"|"change",label?:string)=>{
      if(!isOutsideFieldExclusion(info.x,info.z,info.w/2+1,info.d/2+1))throw Error("Starter footprint overlaps protected field");
      const group=new Group();group.position.set(info.x,0,info.z);group.rotation.y=Math.PI;group.userData.buildingId=info.id;
      const foundation=addBox(group,info.w+1.2,0.18,info.d+1.2,concrete,0,0.09,0);
      const podium=addBox(group,info.w,0.18,info.d,concrete,0,0.2,0);
      const body=addBox(group,info.w,info.h,info.d,kind==="equipment"?materials.surface("roofing","#b1b5a9"):clubhouseBrick,0,info.h/2+0.27,0);
      body.material=body.material.clone();
      pitchedRoof(group,info.w,info.d,info.h+0.27,roof);
      const front=info.d/2;
      addBox(group,info.w+0.1,0.14,0.18,brandTrim,0,info.h+0.12,front+0.08);
      if(kind==="equipment"){
        addBox(group,3.65,2.65,0.13,aluminium,0,1.59,front+0.08);
        for(let y=0.43;y<2.9;y+=0.19)addBox(group,3.6,0.04,0.045,dark,0,y,front+0.16);
        addBox(group,0.9,2.1,0.13,door,-2.75,1.32,front+0.08);
      }else{
        for(const x of kind==="clubhouse"?[-10,-6,6,10]:[-3,3])windowBay(group,x,front+0.15,kind==="clubhouse"?2.25:1.25);
        addBox(group,1.3,2.25,0.16,door,0,1.39,front+0.1);
        addBox(group,0.08,0.24,0.12,aluminium,0.42,1.37,front+0.23);
        if(kind==="clubhouse"){
          // Field-facing covered verandah and separate canteen service hatch.
          addBox(group,info.w+0.65,0.15,3.1,roof,0,3.05,front+1.35).rotation.x=0.08;
          addBox(group,info.w+0.5,0.15,3.2,concrete,0,0.19,front+1.4);
          for(const x of [-12,-6,0,6,12])addBox(group,0.12,2.85,0.12,accent,x,1.57,front+2.75);
          addBox(group,3.2,1.22,0.16,dark,6,1.62,front+0.26);
          addBox(group,3.55,0.13,0.56,aluminium,6,1.02,front+0.4);
          const sign=new Mesh(new PlaneGeometry(8.8,0.95),new MeshStandardMaterial({map:clubhouseSign,roughness:0.8}));
          sign.position.set(0,3.48,front+0.18);group.add(sign);
        }else if(label){
          const signTexture=createClubhouseSign(label,primary,secondary);
          const sign=new Mesh(new PlaneGeometry(3.2,0.48),new MeshStandardMaterial({map:signTexture,roughness:0.8}));
          sign.position.set(0,2.78,front+0.19);group.add(sign);
        }
      }
      for(const side of [-1,1])addBox(group,0.095,info.h,0.095,aluminium,side*(info.w/2-0.25),info.h/2+0.25,front+0.09);
      const outline=new Group();
      for(const side of [-1,1]){
        addBox(outline,info.w+2.4,0.025,0.11,selectedOutline,0,0.08,side*(info.d+2.4)/2);
        addBox(outline,0.11,0.025,info.d+2.4,selectedOutline,side*(info.w+2.4)/2,0.08,0);
      }
      outline.visible=false;group.add(outline);
      group.userData={buildingId:info.id,body,bodyColor:body.material.color.clone(),outline,foundation,podium};
      scene.add(group);return group;
    };
    const makeBuilding = (info: BuildingDefinition) => {
      if (!isOutsideFieldExclusion(info.x, info.z, info.w / 2 + 3, info.d / 2 + 3)) {
        throw new Error(`Building ${info.id} intersects the protected rugby league field exclusion zone.`);
      }

      const group = new Group();
      group.position.set(info.x, 0, info.z);
      // Northern facilities face outward toward their northern access roads.
      if (info.z < 0) group.rotation.y = Math.PI;
      group.userData.buildingId = info.id;

      const foundation = addBox(group, info.w + 2, 0.3, info.d + 2, concrete, 0, 0.15, 0);
      const podium = addBox(group, info.w + 0.8, 0.8, info.d + 0.8, dark, 0, 0.7, 0);
      const body = addBox(
        group, info.w, info.h, info.d, info.id === "clubhouse" ? clubhouseBrick : facade,
        0, 0.8 + info.h / 2, 0
      );
      const outline = new Group();
      const edgeWidth = info.w + 2.65;
      const edgeDepth = info.d + 2.65;
      for (const side of [-1, 1]) {
        addBox(outline, edgeWidth, 0.025, 0.13, selectedOutline, 0, 0.08, side * edgeDepth / 2);
        addBox(outline, 0.13, 0.025, edgeDepth, selectedOutline, side * edgeWidth / 2, 0.08, 0);
      }
      outline.visible = false;
      group.add(outline);
      addBox(
        group,
        info.w * 0.62,
        Math.max(2.2, info.h * 0.34),
        info.d * 0.72,
        mat("#7f9189"),
        -info.w * 0.12,
        info.h + 1.6,
        -info.d * 0.04
      );
      addBox(group, info.w + 1.8, 0.85, info.d + 1.8, roof, 0, info.h + 1.35, 0);
      addBox(group, info.w * 0.9, 0.32, 0.45, accent, 0, info.h + 1.86, info.d / 2 + 0.15);

      // Repeated curtain-wall bays establish a deliberate facade module.
      const bayCount = Math.max(3, Math.floor(info.w / 3.2));
      const bayWidth = (info.w * 0.82) / bayCount;
      for (let bay = 0; bay < bayCount; bay++) {
        const bayX = -info.w * 0.41 + bayWidth * (bay + 0.5);
        addBox(group, bayWidth * 0.72, info.h * 0.54, 0.16, glass, bayX, info.h * 0.55 + 0.8, info.d / 2 + 0.1);
        addBox(group, 0.12, info.h * 0.62, 0.2, dark, bayX + bayWidth / 2, info.h * 0.54 + 0.8, info.d / 2 + 0.12);
        addBox(group, bayWidth * 0.78, 0.09, 0.32, brass, bayX, info.h * 0.48 + 0.8, info.d / 2 + 0.21);
      }

      // Recessed entry, projecting canopy, accessible forecourt and steps.
      addBox(group, info.w * 0.24, info.h * 0.58, 0.22, dark, 0, info.h * 0.4 + 0.8, info.d / 2 + 0.16);
      const canopyHeight = 3.8;
      addBox(group, info.w * 0.46, 0.24, 3.8, roof, 0, canopyHeight, info.d / 2 + 1.8);
      for (const side of [-1, 1]) {
        addBox(group, 0.16, canopyHeight - 0.3, 0.16, dark, side * info.w * 0.2, (canopyHeight + 0.3) / 2, info.d / 2 + 3.36);
        addBox(group, 0.92, 2.28, 0.08, glass, side * 0.48, 1.94, info.d / 2 + 0.32);
        addBox(group, 0.06, 0.26, 0.075, brass, side * 0.13, 1.93, info.d / 2 + 0.4);
        addBox(group, 0.09, info.h, 0.11, roof, side * (info.w / 2 - 0.34), info.h / 2 + 0.75, info.d / 2 + 0.12);
      }
      for (let step = 0; step < 3; step++) {
        addBox(group, info.w * 0.33, 0.16, 0.42, concrete, 0, 0.36 + step * 0.15, info.d / 2 + 1.78 - step * 0.41);
      }
      addBox(group, info.w * 0.56, 0.2, 5.2, pathMaterial, 0, 0.31, info.d / 2 + 3.4);
      addBox(group, info.w * 0.32, 0.24, 0.22, accent, 0, info.h + 2.0, info.d / 2 + 0.22);

      if (info.id === "clubhouse") {
        const sign = new Mesh(
          new PlaneGeometry(5.2, 1.3),
          new MeshStandardMaterial({ map: clubhouseSign, roughness: 0.76 })
        );
        sign.position.set(0, 4.78, info.d / 2 + 0.28);
        sign.receiveShadow = true;
        group.add(sign);
      }

      // Roof plant is kept low and grouped behind the primary roofline.
      addBox(group, info.w * 0.22, 1.0, info.d * 0.18, dark, info.w * 0.28, info.h + 2.1, -info.d * 0.22);

      group.userData.body = body;
      body.material = body.material.clone();
      group.userData.bodyColor = body.material.color.clone();
      group.userData.outline = outline;
      group.userData.foundation = foundation;
      group.userData.podium = podium;
      scene.add(group);
      groups[info.id] = group;
    };
    for (const info of buildingInfo) {
      if(info.id==="clubhouse"||info.id==="equipment")groups[info.id]=makeStarter(info,info.id);
      else makeBuilding(info);
    }

    const stadiumGroup = new Group();
    stadiumGroup.userData.buildingId = "stadium";
    scene.add(stadiumGroup);
    // Both independent change rooms open the existing home-ground operations panel.
    const homeRoom=makeStarter({id:"stadium",label:"HOME",...SUB01.homeChange,zone:"GROUNDS"},"change","HOME CHANGE");
    const awayRoom=makeStarter({id:"stadium",label:"AWAY",...SUB01.awayChange,zone:"GROUNDS"},"change","AWAY CHANGE");
    stadiumGroup.attach(homeRoom);stadiumGroup.attach(awayRoom);
    groups.stadium = stadiumGroup;
    groupsRef.current = groups;

    // -------------------------------------------------------------------------
    // PARKING AND LANDSCAPE ZONES. Planting beds and trees are in outer campus
    // areas only; no landscape object can be placed inside the field exclusion.
    // -------------------------------------------------------------------------
    const carColors = ["#9eaaaf", "#754643", "#deded6", "#384957"].map(color =>
      new MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.35 })
    );
    const tyre = mat("#242423");
    const headlamp = mat("#e1dfd5", 0.26);
    const tailLamp = mat("#9d433c", 0.3);
    const parkingRandom = precinctRandom(52);
    const addParkedCar = (x: number, z: number, paint: any, side: number) => {
      const vehicle = new Group();
      vehicle.position.set(x, 0.025, z);
      if (side<0) vehicle.rotation.y = Math.PI;
      addBox(vehicle, 1.76, 0.55, 4.26, paint, 0, 0.56, 0);
      addBox(vehicle, 1.46, 0.46, 2.26, glass, 0, 1.04, -0.25);
      addBox(vehicle, 1.36, 0.08, 1.86, paint, 0, 1.28, -0.35);
      for (const side of [-1, 1]) {
        addBox(vehicle, 0.42, 0.13, 0.08, headlamp, side * 0.58, 0.64, 2.15);
        addBox(vehicle, 0.36, 0.11, 0.08, tailLamp, side * 0.63, 0.67, -2.15);
        for (const axle of [-1.3, 1.33]) {
          const wheel = new Mesh(new CylinderGeometry(0.31, 0.31, 0.22, 12), tyre);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(side * 0.78, 0.31, axle);
          wheel.castShadow = true;
          vehicle.add(wheel);
        }
      }
      scene.add(vehicle);
    };
    // Exactly 30 marked public bays; decorative parked cars are not owned vehicles.
    const parking=SUB01.parking;
    const lot=new Group();lot.userData.buildingId="stadium";stadiumGroup.add(lot);
    addBox(lot,parking.width,0.12,parking.depth,road,parking.x,-0.035,parking.z);
    const line=mat("#e8e6dc");
    for(const side of [-1,1]){
      const rowZ=parking.z+side*(parking.aisle/2+parking.bayDepth/2);
      for(let column=0;column<=parking.columns;column++){
        const x=parking.x+(column-parking.columns/2)*parking.bayWidth;
        addBox(lot,0.085,0.025,parking.bayDepth,line,x,0.04,rowZ);
      }
      addBox(lot,parking.columns*parking.bayWidth,0.025,0.085,line,parking.x,0.04,parking.z+side*parking.depth/2);
      for(let column=0;column<parking.columns;column++){
        const x=parking.x+(column-(parking.columns-1)/2)*parking.bayWidth;
        if(parkingRandom()<0.17)addParkedCar(x,rowZ,carColors[Math.floor(parkingRandom()*carColors.length)],side);
        addBox(lot,1.65,0.12,0.16,concrete,x,0.09,rowZ+side*2.2);
      }
    }
    addPath(60,95,3,7);
    addRoad(90.5,83,18.5,6);
    // Surrounding streetscape is decorative, not franchise inventory.
    const houseWall=materials.surface("brick","#b5a18a");
    const houseRoof=materials.surface("roofing","#745d50");
    for(const x of [-95,-67,-39,-11,17,45,73,101]){
      const house=new Group();house.position.set(x,0,133);
      addBox(house,12,3.1,8,houseWall,0,1.55,0);pitchedRoof(house,12,8,3.1,houseRoof);
      addBox(house,2.0,1.15,0.1,glass,-3,1.8,-4.06);
      addBox(house,1.0,2.1,0.1,door,0,1.05,-4.08);
      addBox(house,2.0,1.15,0.1,glass,3,1.8,-4.06);scene.add(house);
    }
    const trees: PrecinctTree[] = [];
    const addTree = (x: number, z: number, scale = 1) => {
      if (!isOutsideFieldExclusion(x, z, 4 * scale, 4 * scale)) {
        throw new Error("Landscape tree intersects the protected rugby league field exclusion zone.");
      }
      trees.push({ x, z, scale });
    };

    const addGarden = (x: number, z: number, w: number, d: number) => {
      if (!isOutsideFieldExclusion(x, z, w / 2, d / 2)) {
        throw new Error("Landscape garden intersects the protected rugby league field exclusion zone.");
      }
      addBox(scene, w, 0.28, d, mat("#687e55"), x, 0.1, z);
      const count = Math.max(2, Math.floor(w / 5));
      for (let i = 0; i < count; i++) {
        const treeX = x - w / 2 + (i + 0.5) * (w / count);
        addTree(treeX, z, 0.58);
      }
    };

    addGarden(-32,85,8,2.2);
    addGarden(13,86,8,2.2);
    for(const [x,z] of [[-89,-82],[-88,83],[91,-80],[92,70],[-32,-83],[32,-83],[-90,115],[-60,115],[0,115],[60,115],[94,115]] as [number,number][]) addTree(x,z,0.85);
    const landscapeRandom=precinctRandom(4061);
    for(let index=0;index<34;index++){
      const angle=landscapeRandom()*2*Math.PI,spread=160+landscapeRandom()*95;
      addTree(Math.cos(angle)*spread,Math.sin(angle)*spread,0.9+landscapeRandom()*0.65);
    }
    const leaves = addPrecinctTrees(scene, trees);

    // -------------------------------------------------------------------------
    // INTERACTION: facility raycasting, touch orbit, pinch zoom and wheel zoom.
    // -------------------------------------------------------------------------
    const raycaster = new Raycaster();
    const pointer = new Vector2();
    const pointers = new Map<number, { x: number; y: number }>();
    let dragStart: { x: number; y: number } | null = null;
    let previous: { x: number; y: number } | null = null;
    let pinchDistance = 0;
    let moved = false;

    const pick = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([field, ...Object.values(groups),...scene.children.filter((object:any)=>object.userData.buildingId==="stadium"&&object!==stadiumGroup&&object!==field)], true);
      for (const hit of hits) {
        let node: any = hit.object;
        while (node?.visible && node !== scene && !node.userData?.buildingId) node = node.parent;
        if (!node?.visible) continue;
        let ancestor=node;let hidden=false;while(ancestor&&ancestor!==scene){if(!ancestor.visible){hidden=true;break;}ancestor=ancestor.parent;}if(hidden)continue;
        const id = node?.userData?.buildingId as PrecinctBuildingId | undefined;
        if (id) {
          onSelectRef.current(id);
          return;
        }
      }
    };

    const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      Math.hypot(a.x - b.x, a.y - b.y);

    const onPointerDown = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        dragStart = { x: event.clientX, y: event.clientY };
        previous = { x: event.clientX, y: event.clientY };
        moved = false;
      }
      if (pointers.size === 2) {
        const points = [...pointers.values()];
        pinchDistance = distance(points[0]!, points[1]!);
      }
    };

    const zoom = (amount: number) => {
      radius = MathUtils.clamp(radius + amount, groundView ? 15 : 80, groundView ? 26 : 360);
      placeCamera();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const points = [...pointers.values()];
        const nextDistance = distance(points[0]!, points[1]!);
        if (pinchDistance > 0) {
          zoom((pinchDistance - nextDistance) * (groundView ? 0.04 : 0.34));
        }
        pinchDistance = nextDistance;
        moved = true;
        placeCamera();
        return;
      }
      if (previous) {
        const dx = event.clientX - previous.x;
        const dy = event.clientY - previous.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
        azimuth -= dx * 0.006;
        polar = MathUtils.clamp(polar + dy * 0.005, groundView ? 1.22 : 0.3, groundView ? 1.7 : 1.38);
        placeCamera();
      }
      previous = { x: event.clientX, y: event.clientY };
    };

    const onPointerUp = (event: PointerEvent) => {
      const point = pointers.get(event.pointerId);
      if (point && dragStart && !moved && pointers.size === 1) {
        pick(event.clientX, event.clientY);
      }
      pointers.delete(event.pointerId);
      if (pointers.size === 1) {
        const remaining = [...pointers.values()][0]!;
        previous = remaining;
        dragStart = remaining;
      } else {
        previous = null;
        dragStart = null;
      }
      pinchDistance = 0;
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoom(event.deltaY * (groundView ? 0.012 : 0.065));
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    const cancelPointer=()=>{pointers.clear();previous=null;dragStart=null;pinchDistance=0;moved=true;};
    canvas.addEventListener("pointercancel", cancelPointer);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    const resize = () => {
      const width = canvas.clientWidth || 640;
      const height = canvas.clientHeight || 420;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      placeCamera();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", cancelPointer);
      canvas.removeEventListener("wheel", onWheel);
      const geometries = new Set<any>();
      const sceneMaterials = new Set<any>([clubhouseBrick, facade]);
      const signMaps=new Set<any>();
      scene.traverse((object: any) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material){sceneMaterials.add(object.material);if(object.material.map&&object.material.map!==clubhouseSign&&!object.material.bumpMap&&object.material.map!==leaves)signMaps.add(object.material.map);}
        if (object.isInstancedMesh) object.dispose();
      });
      geometries.forEach(geometry => geometry.dispose());
      sceneMaterials.forEach(material => material.dispose());
      signMaps.forEach(map=>map.dispose());
      materials.dispose();
      leaves.dispose();
      clubhouseSign.dispose();
      sky.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      redrawRef.current = null;
      groupsRef.current = {};
      cameraPresetRef.current = null;
    };
  }, [brandName,primary,secondary]);

  useEffect(() => {
    for (const [id, group] of Object.entries(groupsRef.current)) {
      const ownedNow = owned.includes(id as PrecinctBuildingId);
      const selectedNow = id === selectedBuilding;
      if (id === "stadium") {
        group.visible = true;
        continue;
      }
      const construction = underConstruction.includes(id as PrecinctBuildingId);
      group.visible=ownedNow||construction||selectedNow;
      // An unowned project is a selected site marker, never a completed building.
      const { foundation, podium, outline, body, bodyColor } = group.userData;
      for (const object of group.children) {
        object.visible = object === outline
          ? selectedNow
          : ownedNow || ((construction||selectedNow) && (object === foundation || object === podium));
      }
      body.material.color.copy(bodyColor);
      if (construction && !ownedNow) body.material.color.lerp(new Color("#afa080"), 0.5);
    }
    redrawRef.current?.();
  }, [selectedBuilding, owned, underConstruction,brandName,primary,secondary]);

  return (
    <section className="fd-3d-precinct" aria-label="Interactive three-dimensional rugby league sporting precinct">
      <div className="fd-3d-toolbar">
        <div>
          <small>SUB-01 · SUBURBAN · FIXED MASTERPLAN V1</small>
          <strong>COMMUNITY PARK — GRASSROOTS PREVIEW</strong>
        </div>
        <div className="fd-3d-actions">
          <button
            type="button"
            className={cameraMode === "AERIAL" ? "active" : ""}
            onClick={() => {
              setCameraMode("AERIAL");
              cameraPresetRef.current?.("AERIAL");
            }}
          >
            AERIAL
          </button>
          <button
            type="button"
            className={cameraMode === "GROUND" ? "active" : ""}
            onClick={() => {
              setCameraMode("GROUND");
              cameraPresetRef.current?.("GROUND");
            }}
          >
            GROUND VIEW
          </button>
        </div>
      </div>
      {webglError ? (
        <div className="fd-3d-fallback">
          <b>3D GRAPHICS UNAVAILABLE</b>
          <p>This browser or device could not start WebGL. Try enabling hardware acceleration or using a current browser.</p>
        </div>
      ) : (
        <div className="fd-3d-canvas-wrap">
          <canvas
            ref={canvasRef}
            aria-label="Three-dimensional rugby league precinct. Drag to rotate, pinch or scroll to zoom, and tap a facility to select."
          />
          <div className="fd-3d-hud">
            <span>DRAG TO ROTATE</span>
            <span>PINCH TO ZOOM</span>
            <span>TAP A FACILITY TO SELECT</span>
          </div>
          <div className="fd-3d-compass">N</div>
          <div className="fd-3d-field-label">NRL FIELD · 100 m PLAYING AREA · 10 m IN-GOALS</div>
        </div>
      )}
      <div className="fd-3d-location-list" aria-label="Select facility without 3D graphics">
        {(["stadium","clubhouse","equipment",...SUB01.future.map(site=>site.id)] as PrecinctBuildingId[]).map(id=><button type="button" key={id} aria-pressed={id===selectedBuilding} onClick={()=>onSelect(id)}>{id==="stadium"?"Home ground / change rooms / parking":id==="equipment"?"Equipment shed":id.replace("-"," ")}{!owned.includes(id)?" · proposed":""}</button>)}
      </div>
      <p className="fd-3d-note">Fixed architectural preview. No grandstands, scoreboard or owned team bus at the Suburban starter stage. Future sites display only when selected or under construction. No layout or ownership is saved.</p>
      <div className="fd-3d-zone-key">
        <span><i className="stadium" /> STADIUM & CLEAR SAFETY RUN-OFF</span>
        <span><i className="athlete" /> ATHLETE & PERFORMANCE</span>
        <span><i className="visitor" /> VISITOR & HOSPITALITY</span>
        <span><i className="operations" /> OPERATIONS & ADMINISTRATION</span>
      </div>
      <div className="fd-3d-legend">
        <span><i className="owned" /> OWNED</span>
        <span><i className="planned" /> AVAILABLE TO DEVELOP</span>
        <span><i className="build" /> UNDER CONSTRUCTION</span>
        <span className="fd-3d-rank-note">Franchise HQ unlocks at Regional rank</span>
      </div>
      <div className="fd-3d-selected">
        SELECTED FACILITY: <b>{selectedBuilding.replace("-", " ").toUpperCase()}</b>
        {!owned.includes(selectedBuilding) && (
          <span>
            {underConstruction.includes(selectedBuilding)
              ? "UNDER CONSTRUCTION"
              : selectedBuilding === "franchise-hq" && !rankIsRegional
                ? "REGIONAL RANK REQUIRED"
                : "DEVELOPMENT SITE"}
          </span>
        )}
      </div>
    </section>
  );
}
