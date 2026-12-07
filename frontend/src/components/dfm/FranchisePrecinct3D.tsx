import { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Float32BufferAttribute,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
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
  { id: "clubhouse", label: "CLUBHOUSE", x: -128, z: -82, w: 24, d: 16, h: 8, zone: "ATHLETE & COMMUNITY" },
  { id: "training", label: "TRAINING CENTRE", x: 128, z: -82, w: 26, d: 18, h: 9, zone: "HIGH PERFORMANCE" },
  { id: "medical", label: "MEDICAL CENTRE", x: -128, z: 0, w: 20, d: 15, h: 7, zone: "ATHLETE & COMMUNITY" },
  { id: "equipment", label: "EQUIPMENT & OPERATIONS", x: 128, z: 0, w: 19, d: 15, h: 6, zone: "OPERATIONS" },
  { id: "transport", label: "TRANSPORT DEPOT", x: -128, z: 82, w: 23, d: 16, h: 7, zone: "SERVICE & LOGISTICS" },
  { id: "hotel", label: "TEAM HOTEL", x: -50, z: -145, w: 23, d: 17, h: 15, zone: "VISITOR & HOSPITALITY" },
  { id: "merchandise", label: "MERCHANDISE", x: 50, z: -145, w: 19, d: 14, h: 7, zone: "VISITOR & HOSPITALITY" },
  { id: "club", label: "LEAGUES CLUB", x: 128, z: 82, w: 27, d: 19, h: 10, zone: "COMMUNITY & HOSPITALITY" },
  { id: "franchise-hq", label: "FRANCHISE HQ", x: 0, z: 145, w: 27, d: 18, h: 12, zone: "ADMINISTRATION" }
];

const FIELD = {
  playingLength: 100,
  inGoalLength: 10,
  width: 68,
  tryLine: 50,
  deadBallLine: 60,
  halfWidth: 34
} as const;

// The exclusion rectangle protects the complete field and a generous safety run-off.
// No roads, paths, buildings, planting, parking or precinct furniture are placed inside it.
const FIELD_EXCLUSION = { x: 82, z: 56 } as const;

export default function FranchisePrecinct3D({
  selectedBuilding,
  owned,
  underConstruction,
  rankIsRegional,
  onSelect
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const groupsRef = useRef<Record<string, any>>({});
  const onSelectRef = useRef(onSelect);
  const redrawRef = useRef<(() => void) | null>(null);
  const cameraPresetRef = useRef<((mode: "AERIAL" | "GROUND") => void) | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [cameraMode, setCameraMode] = useState<"AERIAL" | "GROUND">("AERIAL");
  onSelectRef.current = onSelect;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: any;
    try {
      renderer = new WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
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
    let radius = 450;
    let azimuth = 0.15;
    let polar = 0.72;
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
      radius = groundView ? 23 : 450;
      azimuth = groundView ? 3.82 : 0.15;
      polar = groundView ? 1.42 : 0.72;
      target.set(groundView ? -128 : 0, 0, groundView ? -82 : 0);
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
    const shadowSize = Math.min(renderer.capabilities.maxTextureSize, 4096);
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
    const accent = mat("#647044");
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
      }
      addBox(scene, 0.24, 0.24, 5.7, postMaterial, x, 5.6, 0);
    };
    addGoalPosts(-FIELD.tryLine);
    addGoalPosts(FIELD.tryLine);

    // -------------------------------------------------------------------------
    // STADIUM SPECTATOR ZONE: grandstands sit beyond the clear field run-off.
    // No concourse, road, planting or furniture is inserted between the stands
    // and the marked exclusion boundary.
    // -------------------------------------------------------------------------
    const addGrandstand = (z: number, facing: "NORTH" | "SOUTH", length: number) => {
      if (!isOutsideFieldExclusion(0, z, length / 2 + 6, 8.5)) {
        throw new Error("Grandstand intersects the protected rugby league field exclusion zone.");
      }
      const direction = facing === "NORTH" ? -1 : 1;
      addBox(scene, length + 8, 0.8, 17, concrete, 0, 0.4, z);
      const seatLight = mat("#ffffff", 0.56);
      const seatDark = new Color("#374b53");
      const seatBlue = new Color("#526c75");
      const count = 6 * Math.ceil(length / 0.85);
      const cushions = new InstancedMesh(new BoxGeometry(0.55, 0.14, 0.46), seatLight, count);
      const backs = new InstancedMesh(new BoxGeometry(0.55, 0.42, 0.095), seatLight, count);
      const seatPose = new Object3D();
      let seatIndex = 0;
      for (let row = 0; row < 6; row++) {
        const rowZ = z + direction * (row * 2.1 - 4.8);
        const rowY = 1.1 + row * 0.72;
        addBox(scene, length, 0.55, 1.25, dark, 0, rowY, rowZ);
        for (const aisleX of [-length / 3, 0, length / 3]) {
          addBox(scene, 1.5, 0.3, 2.1, concrete, aisleX, rowY + 0.25, rowZ);
        }
        for (let seat = -length / 2 + 1; seat < length / 2 - 1; seat += 0.85) {
          if ([-length / 3, 0, length / 3].some(aisle => Math.abs(seat - aisle) < 1.05)) continue;
          const plastic = row % 3 === 0 ? seatDark : seatBlue;
          seatPose.position.set(seat, rowY + 0.33, rowZ);
          seatPose.updateMatrix();
          cushions.setMatrixAt(seatIndex, seatPose.matrix);
          cushions.setColorAt(seatIndex, plastic);
          seatPose.position.set(seat, rowY + 0.54, rowZ + direction * 0.24);
          seatPose.updateMatrix();
          backs.setMatrixAt(seatIndex, seatPose.matrix);
          backs.setColorAt(seatIndex++, plastic);
        }
      }
      for (const seats of [cushions, backs]) {
        seats.count = seatIndex;
        seats.receiveShadow = true;
        scene.add(seats);
      }
      const roofZ = z + direction * 7.8;
      addBox(scene, length + 12, 0.65, 14, roof, 0, 6.4, roofZ);
      for (const x of [-length / 2 - 3, -length / 4, 0, length / 4, length / 2 + 3]) {
        addBox(scene, 0.65, 6.5, 0.65, dark, x, 3.25, roofZ);
      }
      addBox(scene, length + 6, 0.4, 1.4, accent, 0, 7.0, roofZ + direction * 6.2);
    };
    addGrandstand(-70, "NORTH", 78);
    addGrandstand(70, "SOUTH", 58);

    // Scoreboard and stadium light towers are placed outside the protected field zone.
    const scoreboard = new Group();
    if (!isOutsideFieldExclusion(0, -103, 10, 5)) {
      throw new Error("Scoreboard intersects the protected rugby league field exclusion zone.");
    }
    scoreboard.position.set(0, 0, -103);
    addBox(scoreboard, 19, 8, 1.2, dark, 0, 12, 0);
    addBox(scoreboard, 17.6, 6.4, 0.2, mat("#18251e", 0.35), 0, 12, 0.72);
    addBox(scoreboard, 18.4, 0.35, 0.35, accent, 0, 16.2, 0.8);
    scene.add(scoreboard);

    for (const [x, z] of [[-94, -68], [94, -68], [-94, 68], [94, 68]] as Array<[number, number]>) {
      if (!isOutsideFieldExclusion(x, z, 1, 1)) {
        throw new Error("Stadium light tower intersects the protected rugby league field exclusion zone.");
      }
      const pole = new Mesh(new CylinderGeometry(0.28, 0.38, 25, 10), mat("#68736e"));
      pole.position.set(x, 12.5, z);
      scene.add(pole);
      pole.castShadow = true;
      addBox(scene, 4.5, 0.18, 0.42, dark, x, 24.8, z);
      const fixture = mat("#e6e7e0", 0.29);
      for (let offset = -1.8; offset <= 1.9; offset += 0.72) {
        addBox(scene, 0.56, 0.48, 0.38, fixture, x + offset, 25.08, z);
      }
    }

    // -------------------------------------------------------------------------
    // MASTERPLANNED PRECINCT CIRCULATION. Roads and pedestrian routes form an
    // outer access loop, never crossing the field's protected exclusion zone.
    // -------------------------------------------------------------------------
    addRoad(0, -165, 340, 10);
    addRoad(0, 165, 340, 10);
    addRoad(-174, 0, 10, 340);
    addRoad(174, 0, 10, 340);
    addRoad(-94, 0, 10, 250);
    addRoad(94, 0, 10, 250);
    addRoad(0, -116, 198, 10);
    addRoad(0, 116, 198, 10);

    // Main arrival boulevard and public forecourt, separated from the stadium run-off.
    addPath(-128, -101, 8, 20);
    addPath(128, -101, 8, 20);
    addPath(-128, 60, 8, 100);
    addPath(128, 60, 8, 100);
    addPath(-128, 101, 8, 20);
    addPath(128, 101, 8, 20);
    addPath(-50, -157.5, 8, 5);
    addPath(50, -157.5, 8, 5);
    addPath(0, 158, 8, 6);

    // -------------------------------------------------------------------------
    // ARCHITECTURAL BUILDINGS: coherent modern sports-campus language with
    // stepped masses, glazing, covered entries, roof plant and facade rhythm.
    // -------------------------------------------------------------------------
    const groups: Record<string, any> = {};
    const brass = mat("#8c836c", 0.55);
    const clubhouseSign = createClubhouseSign();
    const clubhouseBrick = materials.surface("brick", "#a47960");
    const facade = materials.surface("concrete", "#c6bdb0");
    const selectedOutline = new MeshBasicMaterial({ color: "#d6e2a2" });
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
    for (const info of buildingInfo) makeBuilding(info);

    const stadiumGroup = new Group();
    stadiumGroup.userData.buildingId = "stadium";
    scene.add(stadiumGroup);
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
    const addParkedCar = (x: number, z: number, paint: any) => {
      const vehicle = new Group();
      vehicle.position.set(x, 0.025, z);
      if (parkingRandom() > 0.5) vehicle.rotation.y = Math.PI;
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
    const addParking = (x: number, z: number, columns: number, rows: number) => {
      const width = columns * 3.2 + 4;
      const depth = rows * 5.8 + 5;
      if (!isOutsideFieldExclusion(x, z, width / 2, depth / 2)) {
        throw new Error("Carpark intersects the protected rugby league field exclusion zone.");
      }
      addBox(scene, width, 0.12, depth, road, x, -0.035, z);
      const bayLine = mat("#e5e8df");
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const bayX = x - width / 2 + 3 + column * 3.2;
          const bayZ = z - depth / 2 + 3 + row * 5.8;
          addBox(scene, 0.08, 0.025, 5.1, bayLine, bayX, 0.04, bayZ);
          if (column < columns - 1 && parkingRandom() < 0.13) {
            addParkedCar(bayX + 1.6, bayZ, carColors[Math.floor(parkingRandom() * carColors.length)]);
          }
        }
      }
      addBox(scene, width - 2, 0.12, 1.5, accent, x, 0.05, z + depth / 2 - 1.2);
    };
    addParking(-155, 0, 7, 7);
    addParking(155, 0, 7, 7);
    addParking(-80, -145, 8, 4);
    addParking(80, -145, 8, 4);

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

    addGarden(-128, -105, 34, 5);
    addGarden(128, -105, 34, 5);
    addGarden(-128, 105, 34, 5);
    addGarden(128, 105, 34, 5);
    addGarden(-50, -125, 30, 4);
    addGarden(50, -125, 30, 4);

    const treePositions: Array<[number, number]> = [
      [-155, -92], [-155, -55], [-155, 55], [-155, 92],
      [155, -92], [155, -55], [155, 55], [155, 92],
      [-72, -124], [72, -124], [-72, 124], [72, 124],
      [-126, -145], [126, -145], [-126, 145], [126, 145]
    ];
    for (const [x, z] of treePositions) addTree(x, z, 0.9);
    const landscapeRandom = precinctRandom(4061);
    for (let index = 0; index < 72; index++) {
      const angle = landscapeRandom() * 2 * Math.PI;
      const spread = 262 + landscapeRandom() * 170;
      addTree(Math.cos(angle) * spread, Math.sin(angle) * spread, 1.1 + landscapeRandom() * 0.85);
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
      const hits = raycaster.intersectObjects([field, ...Object.values(groups)], true);
      for (const hit of hits) {
        let node: any = hit.object;
        while (node?.visible && node !== scene && !node.userData?.buildingId) node = node.parent;
        if (!node?.visible) continue;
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
      radius = MathUtils.clamp(radius + amount, groundView ? 15 : 130, groundView ? 26 : 500);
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
    canvas.addEventListener("pointercancel", onPointerUp);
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
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      const geometries = new Set<any>();
      const sceneMaterials = new Set<any>([clubhouseBrick, facade]);
      scene.traverse((object: any) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) sceneMaterials.add(object.material);
        if (object.isInstancedMesh) object.dispose();
      });
      geometries.forEach(geometry => geometry.dispose());
      sceneMaterials.forEach(material => material.dispose());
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
  }, []);

  useEffect(() => {
    for (const [id, group] of Object.entries(groupsRef.current)) {
      const ownedNow = owned.includes(id as PrecinctBuildingId);
      const selectedNow = id === selectedBuilding;
      if (id === "stadium") {
        group.visible = true;
        continue;
      }
      const construction = underConstruction.includes(id as PrecinctBuildingId);
      const { foundation, podium, outline, body, bodyColor } = group.userData;
      for (const object of group.children) {
        object.visible = object === outline
          ? selectedNow
          : ownedNow || construction || object === foundation || object === podium;
      }
      body.material.color.copy(bodyColor);
      if (construction && !ownedNow) body.material.color.lerp(new Color("#afa080"), 0.5);
    }
    redrawRef.current?.();
  }, [selectedBuilding, owned, underConstruction]);

  return (
    <section className="fd-3d-precinct" aria-label="Interactive three-dimensional rugby league sporting precinct">
      <div className="fd-3d-toolbar">
        <div>
          <small>MASTERPLANNED RUGBY LEAGUE CAMPUS</small>
          <strong>FRANCHISE SPORTING PRECINCT</strong>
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
