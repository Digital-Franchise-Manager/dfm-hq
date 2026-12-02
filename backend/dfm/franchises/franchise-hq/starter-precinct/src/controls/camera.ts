import * as THREE from "three";

export function attachCameraControls(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, isEditing:()=>boolean=()=>false) {
  const target = new THREE.Vector3(-5, 0, 20);
  let radius = 128;
  let azimuth = 0;
  let elevation = 0.88;

  const update = () => {
    camera.position.set(
      radius * Math.sin(azimuth) * Math.cos(elevation),
      radius * Math.sin(elevation),
      radius * Math.cos(azimuth) * Math.cos(elevation)
    );
    camera.lookAt(target);
  };
  update();

  const element = renderer.domElement;
  // Keep browser page gestures from stealing two-finger gestures on the 3D canvas.
  element.style.touchAction = "none";
  const pointers = new Map<number, { x: number; y: number }>();
  let lastX = 0;
  let lastY = 0;
  let pinchStartDistance = 0;
  let pinchStartRadius = radius;

  const distanceBetweenPointers = () => {
    const points = [...pointers.values()];
    if (points.length < 2) return 0;
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  };

  const down = (event: PointerEvent) => {
    if(isEditing())return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    element.setPointerCapture(event.pointerId);

    if (pointers.size === 1) {
      lastX = event.clientX;
      lastY = event.clientY;
    } else if (pointers.size === 2) {
      pinchStartDistance = distanceBetweenPointers();
      pinchStartRadius = radius;
    }
  };

  const move = (event: PointerEvent) => {
    if (isEditing() || !pointers.has(event.pointerId)) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.size >= 2) {
      const currentDistance = distanceBetweenPointers();
      if (pinchStartDistance > 0 && currentDistance > 0) {
        radius = Math.max(78, Math.min(210, pinchStartRadius * pinchStartDistance / currentDistance));
        update();
      }
      return;
    }

    azimuth -= (event.clientX - lastX) * 0.006;
    elevation = Math.max(0.18, Math.min(1.35, elevation + (event.clientY - lastY) * 0.004));
    lastX = event.clientX;
    lastY = event.clientY;
    update();
  };

  const up = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 1) {
      const remaining = [...pointers.values()][0];
      lastX = remaining.x;
      lastY = remaining.y;
    }
    pinchStartDistance = 0;
  };

  const wheel = (event: WheelEvent) => {
    event.preventDefault();
    radius = Math.max(78, Math.min(210, radius + event.deltaY * 0.08));
    update();
  };

  element.addEventListener("pointerdown", down);
  element.addEventListener("pointermove", move);
  element.addEventListener("pointerup", up);
  element.addEventListener("pointercancel", up);
  element.addEventListener("wheel", wheel, { passive: false });

  return () => {
    element.removeEventListener("pointerdown", down);
    element.removeEventListener("pointermove", move);
    element.removeEventListener("pointerup", up);
    element.removeEventListener("pointercancel", up);
    element.removeEventListener("wheel", wheel);
    element.style.touchAction = "";
  };
}
