import * as THREE from "three";

// Rugby league field geometry follows the supplied measurement diagrams.
// The marked playing area is 100m x 68m. In-goal depth is configurable
// within the 6m–11m range shown in the supplied reference.
const PLAYING_LENGTH = 100;
const FIELD_WIDTH = 68;
const IN_GOAL_DEPTH = 6;
const TOTAL_LENGTH = PLAYING_LENGTH + IN_GOAL_DEPTH * 2;

export function createPlayingField(scene: THREE.Scene) {
  const grass = new THREE.MeshStandardMaterial({ color: 0x477b3c, roughness: 1 });
  const apronGrass = new THREE.MeshStandardMaterial({ color: 0x315a32, roughness: 1 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe9eee2, roughness: 0.85 });
  const red = new THREE.MeshStandardMaterial({ color: 0xb83b32, roughness: 0.85 });

  // Playing surface including both in-goal areas.
  const turf = new THREE.Mesh(
    new THREE.BoxGeometry(TOTAL_LENGTH + 4, 0.12, FIELD_WIDTH + 4),
    apronGrass
  );
  turf.position.y = 0.06;
  turf.receiveShadow = true;
  scene.add(turf);

  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(TOTAL_LENGTH, FIELD_WIDTH),
    grass
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.13;
  surface.receiveShadow = true;
  scene.add(surface);

  const half = PLAYING_LENGTH / 2;
  const deadBallHalf = TOTAL_LENGTH / 2;
  const touchHalf = FIELD_WIDTH / 2;

  const line = (x: number, z: number, width: number, depth: number, material = white) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, depth), material);
    mesh.position.set(x, 0.17, z);
    scene.add(mesh);
  };

  // Touchlines and dead-ball lines.
  line(0, -touchHalf, TOTAL_LENGTH, 0.16);
  line(0, touchHalf, TOTAL_LENGTH, 0.16);
  line(-deadBallHalf, 0, 0.16, FIELD_WIDTH);
  line(deadBallHalf, 0, 0.16, FIELD_WIDTH);

  // Try lines at each end of the 100m playing area.
  line(-half, 0, 0.18, FIELD_WIDTH);
  line(half, 0, 0.18, FIELD_WIDTH);

  // Ten-metre transverse lines, including 20m, 40m and halfway.
  for (const distance of [-40, -30, -20, -10, 0, 10, 20, 30, 40]) {
    const material = distance === 0 ? red : white;
    line(distance, 0, 0.14, FIELD_WIDTH, material);
  }

  // Short 10m reference dashes adjacent to each 10m line, as in the diagrams.
  for (const distance of [-40, -30, -20, -10, 10, 20, 30, 40]) {
    for (const side of [-1, 1]) {
      line(distance, side * 24, 0.14, 3.2);
    }
  }

  // In-goal area boundary markings and centre dots.
  for (const x of [-half, half]) {
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 16),
      white
    );
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(x, 0.205, 0);
    scene.add(dot);
  }

  // Goal uprights sit on each try line.
  for (const x of [-half, half]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9, 0.22), white);
    post.position.set(x, 4.65, 0);
    post.castShadow = true;
    scene.add(post);

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 5.5), white);
    crossbar.position.set(x, 3.0, 0);
    scene.add(crossbar);
  }
}
