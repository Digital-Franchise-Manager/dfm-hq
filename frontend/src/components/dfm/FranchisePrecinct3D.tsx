import { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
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
    scene.background = new Color("#b8c8bd");
    scene.fog = new Fog("#b8c8bd", 260, 520);
    const camera = new PerspectiveCamera(58, 1, 0.1, 900);
    const target = new Vector3(0, 0, 0);
    let radius = 450;
    let azimuth = 0.15;
    let polar = 0.72;

    const placeCamera = () => {
      camera.position.set(
        target.x + radius * Math.sin(polar) * Math.sin(azimuth),
        target.y + radius * Math.cos(polar),
        target.z + radius * Math.sin(polar) * Math.cos(azimuth)
      );
      camera.lookAt(target);
    };
    placeCamera();
    cameraPresetRef.current = (mode) => {
      radius = mode === "GROUND" ? 185 : 450;
      polar = mode === "GROUND" ? 1.24 : 0.72;
      target.y = mode === "GROUND" ? 2 : 0;
      placeCamera();
    };

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.shadowMap.enabled = false;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene.add(new HemisphereLight(0xeaf2e9, 0x465345, 2.0));
    const sun = new DirectionalLight(0xfff2d8, 2.25);
    sun.position.set(-100, 180, 100);
    scene.add(sun);

    const mat = (color: string, roughness = 0.86) =>
      new MeshStandardMaterial({ color, roughness });
    const turf = mat("#397b3d");
    const outerGrass = mat("#557d4d");
    const road = mat("#303838");
    const pathMaterial = mat("#c5c9bd");
    const concrete = mat("#aeb8ad");
    const dark = mat("#202a28");
    const roof = mat("#303a37");
    const glass = mat("#77a9ad", 0.28);
    const lime = mat("#c7ff00");
    const white = mat("#f4f5eb");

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
      const mesh = new Mesh(new BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };

    const ground = new Mesh(new PlaneGeometry(400, 400), outerGrass);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.22;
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
    const inGoalTurf = mat("#326d38");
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
      const seatLight = mat("#d5ddd2");
      for (let row = 0; row < 6; row++) {
        const rowZ = z + direction * (row * 2.1 - 4.8);
        const rowY = 1.1 + row * 0.72;
        addBox(scene, length, 0.55, 1.25, dark, 0, rowY, rowZ);
        for (let seat = -length / 2 + 2; seat < length / 2 - 1; seat += 2.2) {
          addBox(scene, 1.45, 0.48, 0.8, row % 2 === 0 ? lime : seatLight, seat, rowY + 0.38, rowZ);
        }
      }
      const roofZ = z + direction * 7.8;
      addBox(scene, length + 12, 0.65, 14, roof, 0, 6.4, roofZ);
      for (const x of [-length / 2 - 3, length / 2 + 3]) {
        addBox(scene, 0.65, 6.5, 0.65, dark, x, 3.25, roofZ);
      }
      addBox(scene, length + 6, 0.4, 1.4, lime, 0, 7.0, roofZ + direction * 6.2);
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
    addBox(scoreboard, 18.4, 0.35, 0.35, lime, 0, 16.2, 0.8);
    scene.add(scoreboard);

    for (const [x, z] of [[-94, -68], [94, -68], [-94, 68], [94, 68]] as Array<[number, number]>) {
      if (!isOutsideFieldExclusion(x, z, 1, 1)) {
        throw new Error("Stadium light tower intersects the protected rugby league field exclusion zone.");
      }
      const pole = new Mesh(new CylinderGeometry(0.28, 0.38, 25, 10), mat("#68736e"));
      pole.position.set(x, 12.5, z);
      scene.add(pole);
      addBox(scene, 4.5, 1.0, 1.4, mat("#fff0c4"), x, 25.2, z);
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
      const body = addBox(group, info.w, info.h, info.d, mat("#aeb9b1"), 0, 0.8 + info.h / 2, 0);
      const upperWing = addBox(
        group,
        info.w * 0.62,
        Math.max(2.2, info.h * 0.34),
        info.d * 0.72,
        mat("#7f9189"),
        -info.w * 0.12,
        info.h + 1.6,
        -info.d * 0.04
      );
      const roofMesh = addBox(group, info.w + 1.8, 0.85, info.d + 1.8, roof, 0, info.h + 1.35, 0);
      addBox(group, info.w * 0.9, 0.32, 0.45, lime, 0, info.h + 1.86, info.d / 2 + 0.15);

      // Repeated curtain-wall bays establish a deliberate facade module.
      const bayCount = Math.max(3, Math.floor(info.w / 3.2));
      const bayWidth = (info.w * 0.82) / bayCount;
      for (let bay = 0; bay < bayCount; bay++) {
        const bayX = -info.w * 0.41 + bayWidth * (bay + 0.5);
        addBox(group, bayWidth * 0.72, info.h * 0.54, 0.16, glass, bayX, info.h * 0.55 + 0.8, info.d / 2 + 0.1);
        addBox(group, 0.12, info.h * 0.62, 0.2, dark, bayX + bayWidth / 2, info.h * 0.54 + 0.8, info.d / 2 + 0.12);
      }

      // Recessed entry, projecting canopy, accessible forecourt and steps.
      addBox(group, info.w * 0.24, info.h * 0.58, 0.22, dark, 0, info.h * 0.4 + 0.8, info.d / 2 + 0.16);
      addBox(group, info.w * 0.46, 0.55, 3.8, roof, 0, info.h * 0.86 + 0.8, info.d / 2 + 1.8);
      addBox(group, info.w * 0.56, 0.2, 5.2, pathMaterial, 0, 0.31, info.d / 2 + 3.4);
      addBox(group, info.w * 0.32, 0.24, 0.22, lime, 0, info.h + 2.0, info.d / 2 + 0.22);

      // Roof plant is kept low and grouped behind the primary roofline.
      addBox(group, info.w * 0.22, 1.0, info.d * 0.18, dark, info.w * 0.28, info.h + 2.1, -info.d * 0.22);

      group.userData.body = body;
      group.userData.roof = roofMesh;
      group.userData.foundation = foundation;
      group.userData.podium = podium;
      group.userData.upperWing = upperWing;
      scene.add(group);
      groups[info.id] = group;
    };
    for (const info of buildingInfo) makeBuilding(info);

    const stadiumGroup = new Group();
    stadiumGroup.userData.buildingId = "stadium";
    scene.add(stadiumGroup);
    groups.stadium = stadiumGroup;

    // -------------------------------------------------------------------------
    // PARKING AND LANDSCAPE ZONES. Planting beds and trees are in outer campus
    // areas only; no landscape object can be placed inside the field exclusion.
    // -------------------------------------------------------------------------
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
        }
      }
      addBox(scene, width - 2, 0.12, 1.5, lime, x, 0.05, z + depth / 2 - 1.2);
    };
    addParking(-155, 0, 7, 7);
    addParking(155, 0, 7, 7);
    addParking(-80, -145, 8, 4);
    addParking(80, -145, 8, 4);

    const treeMat = mat("#285a35");
    const trunkMat = mat("#76543a");
    const addTree = (x: number, z: number, scale = 1) => {
      if (!isOutsideFieldExclusion(x, z, 2.2 * scale, 2.2 * scale)) {
        throw new Error("Landscape tree intersects the protected rugby league field exclusion zone.");
      }
      const trunk = new Mesh(
        new CylinderGeometry(0.22 * scale, 0.34 * scale, 2.2 * scale, 7),
        trunkMat
      );
      trunk.position.set(x, 1.1 * scale, z);
      scene.add(trunk);
      const crown = new Mesh(new ConeGeometry(1.8 * scale, 4.8 * scale, 7), treeMat);
      crown.position.set(x, 4.0 * scale, z);
      scene.add(crown);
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
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        let node: any = hit.object;
        while (node && node !== scene && !node.userData?.buildingId) node = node.parent;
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

    const onPointerMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const points = [...pointers.values()];
        const nextDistance = distance(points[0]!, points[1]!);
        if (pinchDistance > 0) {
          radius = MathUtils.clamp(radius + (pinchDistance - nextDistance) * 0.34, 130, 500);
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
        polar = MathUtils.clamp(polar + dy * 0.005, 0.3, 1.38);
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
      radius = MathUtils.clamp(radius + event.deltaY * 0.065, 130, 500);
      placeCamera();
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
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      scene.traverse((object: any) => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) {
          object.material.forEach((material: any) => material.dispose?.());
        } else {
          object.material?.dispose?.();
        }
      });
      renderer.dispose();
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
      group.visible = true;
      group.traverse((object: any) => {
        if (!object.isMesh) return;
        object.visible =
          ownedNow ||
          underConstruction.includes(id as PrecinctBuildingId) ||
          object === group.userData.foundation ||
          object === group.userData.podium;
        if (object.material?.color) {
          if (object === group.userData.body) {
            object.material.color.set(
              ownedNow
                ? "#aeb9b1"
                : underConstruction.includes(id as PrecinctBuildingId)
                  ? "#9c9a72"
                  : "#68736b"
            );
          }
          if (object === group.userData.roof) {
            object.material.color.set(
              selectedNow ? "#c7ff00" : ownedNow ? "#303a37" : "#48534c"
            );
          }
          object.material.needsUpdate = true;
        }
      });
      group.scale.setScalar(selectedNow ? 1.025 : 1);
    }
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
