import { useEffect, useRef, useState } from "react";
import "./starter-precinct.css";

type ThreeModule = any;
type FacilityKey = "field" | "clubhouse" | "changerooms" | "shed" | "carpark" | "lights";

const FACILITIES: { id: FacilityKey; name: string; detail: string }[] = [
  { id: "field", name: "NRL playing field", detail: "One full-size rugby league field. Exact competition dimensions remain configurable and are not asserted by this visual prototype." },
  { id: "clubhouse", name: "Clubhouse & canteen", detail: "One modest grassroots clubhouse with a shared canteen." },
  { id: "changerooms", name: "Home & away change rooms", detail: "Two separate team change-room allocations." },
  { id: "shed", name: "Storage shed", detail: "One garage-sized equipment and grounds storage shed." },
  { id: "carpark", name: "30-space car park", detail: "Exactly 30 marked vehicle spaces." },
  { id: "lights", name: "Four floodlights", detail: "Four small-level floodlight towers around the field." },
];

export default function StarterPrecinct() {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneApi = useRef<{ dispose: () => void; setNight: (v: boolean) => void } | null>(null);
  const [selected, setSelected] = useState<FacilityKey>("field");
  const [night, setNight] = useState(false);
  const [error, setError] = useState("");
  const active = FACILITIES.find((f) => f.id === selected)!;

  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;

    async function initialise() {
      try {
        // Three.js is loaded as a browser ES module; no paid service or API key.
        // @ts-expect-error Remote ESM URL is resolved by the browser at runtime.
        const THREE: ThreeModule = await import(/* @vite-ignore */ "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js");
        if (cancelled || !mountRef.current) return;

        const host = mountRef.current;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x9aa79a);
        scene.fog = new THREE.Fog(0x9aa79a, 115, 245);

        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
        const target = new THREE.Vector3(0, 0, 0);
        let radius = 145;
        let azimuth = Math.PI / 4;
        let elevation = 0.78;
        const updateCamera = () => {
          camera.position.set(
            target.x + radius * Math.sin(azimuth) * Math.cos(elevation),
            target.y + radius * Math.sin(elevation),
            target.z + radius * Math.cos(azimuth) * Math.cos(elevation),
          );
          camera.lookAt(target);
        };
        updateCamera();

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setSize(host.clientWidth, host.clientHeight);
        host.appendChild(renderer.domElement);

        const hemi = new THREE.HemisphereLight(0xdce8f0, 0x526044, 2.1);
        scene.add(hemi);
        const sun = new THREE.DirectionalLight(0xfff2d8, 3.1);
        sun.position.set(-75, 105, 55);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.camera.left = -110;
        sun.shadow.camera.right = 110;
        sun.shadow.camera.top = 110;
        sun.shadow.camera.bottom = -110;
        scene.add(sun);

        const mat = (colour: number, roughness = 0.92) => new THREE.MeshStandardMaterial({ color: colour, roughness });
        const grass = mat(0x526b43);
        const concrete = mat(0x777b78);
        const dark = mat(0x252a27);
        const roof = mat(0x333a35);
        const white = mat(0xf0eee2);
        const green = mat(0x9dcc25);
        const wall = mat(0xc4c3b5);
        const glass = new THREE.MeshStandardMaterial({ color: 0x52717a, roughness: 0.28, metalness: 0.12 });
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 220), grass);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.35;
        ground.receiveShadow = true;
        scene.add(ground);

        function block(x: number, y: number, z: number, w: number, h: number, d: number, material: any, cast = true) {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
          mesh.position.set(x, y + h / 2, z);
          mesh.castShadow = cast;
          mesh.receiveShadow = true;
          scene.add(mesh);
          return mesh;
        }
        function line(points: number[][], material = white, thickness = 0.18) {
          const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
          const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(2, points.length * 2), thickness, 6, false), material);
          scene.add(mesh);
          return mesh;
        }

        // Field model uses a consistent visual scale; official field measurements
        // are intentionally not hard-coded until the game specification confirms them.
        block(0, 0, 0, 112, 0.12, 68, mat(0x315a32), false);
        const field = new THREE.Mesh(new THREE.PlaneGeometry(100, 58), mat(0x477b3c));
        field.rotation.x = -Math.PI / 2;
        field.position.y = 0.09;
        field.receiveShadow = true;
        scene.add(field);
        const fieldLine = mat(0xe9eee2);
        block(0, 0.1, -29, 100, 0.06, 0.25, fieldLine, false);
        block(0, 0.1, 29, 100, 0.06, 0.25, fieldLine, false);
        block(-50, 0.1, 0, 0.25, 0.06, 58, fieldLine, false);
        block(50, 0.1, 0, 0.25, 0.06, 58, fieldLine, false);
        block(0, 0.1, 0, 0.22, 0.06, 58, fieldLine, false);
        for (const x of [-40, -20, 20, 40]) block(x, 0.1, 0, 0.16, 0.05, 58, fieldLine, false);
        for (const z of [-19, 19]) block(0, 0.1, z, 100, 0.05, 0.14, fieldLine, false);

        // Goal posts at both ends.
        for (const x of [-51.5, 51.5]) {
          block(x, 0.1, 0, 0.42, 9, 0.42, white);
          block(x, 8.8, -4.1, 0.3, 0.3, 8.2, white);
          block(x, 8.8, 4.1, 0.3, 0.3, 8.2, white);
        }

        // Modest single-storey clubhouse and canteen.
        block(-76, 0, -31, 27, 5.4, 15, wall);
        block(-76, 5.4, -31, 28.5, 1.3, 16.5, roof);
        block(-62.3, 1.1, -23.35, 0.15, 2.6, 7.5, glass, false);
        block(-76, 1.2, -38.58, 12, 2.2, 0.12, dark, false);
        block(-76, 0, -21.5, 29, 0.18, 4, concrete, false);

        // Two separate changing-room wings.
        block(-38, 0, -49, 15, 4.1, 10, wall);
        block(-38, 4.1, -49, 15.8, 0.8, 10.8, roof);
        block(-15, 0, -49, 15, 4.1, 10, wall);
        block(-15, 4.1, -49, 15.8, 0.8, 10.8, roof);
        block(-38, 0.8, -43.9, 3.2, 2.5, 0.16, glass, false);
        block(-15, 0.8, -43.9, 3.2, 2.5, 0.16, glass, false);

        // Garage-sized equipment shed.
        block(34, 0, -49, 12, 4.1, 9, dark);
        block(34, 4.1, -49, 12.8, 0.8, 9.8, roof);
        block(34, 0.4, -44.35, 6.5, 3.2, 0.18, concrete, false);

        // Car park: six rows of five spaces = exactly thirty bays.
        block(-60, 0, 27, 48, 0.16, 31, concrete, false);
        const bay = mat(0xf4f2e8);
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 10; col++) {
            const x = -81 + col * 4.65;
            const z = 15 + row * 8.2;
            block(x, 0.1, z, 0.13, 0.035, 7.3, bay, false);
          }
        }
        // Entry/exit drive aisle and kerb.
        block(-60, 0.1, 27, 48, 0.035, 3.2, dark, false);

        // Four small-scale floodlight masts at the field corners.
        const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xe9e4c7, emissive: 0x000000 });
        const lampHeads: any[] = [];
        for (const [x, z] of [[-57, -34], [57, -34], [-57, 34], [57, 34]]) {
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 15, 8), dark);
          mast.position.set(x, 7.5, z);
          mast.castShadow = true;
          scene.add(mast);
          const head = block(x, 15, z, 2.2, 0.6, 1.1, lampMaterial);
          lampHeads.push(head);
          const fixture = new THREE.PointLight(0xffedc2, 0, 32, 2);
          fixture.position.set(x, 14.4, z);
          scene.add(fixture);
          lampHeads.push(fixture);
        }

        // Basic boundary fence and planted edges.
        for (let x = -100; x <= 100; x += 10) {
          block(x, 0, -75, 0.22, 1.25, 0.22, dark, false);
          block(x, 0, 75, 0.22, 1.25, 0.22, dark, false);
        }
        block(0, 1.1, -75, 200, 0.12, 0.12, dark, false);
        block(0, 1.1, 75, 200, 0.12, 0.12, dark, false);
        for (const [x, z] of [[-94, -62], [-88, -60], [91, -62], [96, -57], [85, 63], [-92, 60]]) {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 3, 7), mat(0x514535));
          trunk.position.set(x, 1.5, z); scene.add(trunk);
          const crown = new THREE.Mesh(new THREE.SphereGeometry(3.2, 8, 7), mat(0x355b37));
          crown.position.set(x, 5, z); crown.castShadow = true; scene.add(crown);
        }

        const resize = () => {
          if (!host.clientWidth || !host.clientHeight) return;
          camera.aspect = host.clientWidth / host.clientHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(host.clientWidth, host.clientHeight);
        };
        const observer = new ResizeObserver(resize);
        observer.observe(host);
        let frame = 0;
        const render = () => { frame = requestAnimationFrame(render); renderer.render(scene, camera); };
        render();

        let dragging = false;
        let lastX = 0;
        let lastY = 0;
        const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; lastY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); };
        const move = (e: PointerEvent) => {
          if (!dragging) return;
          azimuth -= (e.clientX - lastX) * 0.006;
          elevation = Math.max(0.18, Math.min(1.35, elevation + (e.clientY - lastY) * 0.004));
          lastX = e.clientX; lastY = e.clientY; updateCamera();
        };
        const up = () => { dragging = false; };
        const wheel = (e: WheelEvent) => { e.preventDefault(); radius = Math.max(78, Math.min(210, radius + e.deltaY * 0.08)); updateCamera(); };
        renderer.domElement.addEventListener("pointerdown", down);
        renderer.domElement.addEventListener("pointermove", move);
        renderer.domElement.addEventListener("pointerup", up);
        renderer.domElement.addEventListener("pointercancel", up);
        renderer.domElement.addEventListener("wheel", wheel, { passive: false });

        dispose = () => {
          cancelAnimationFrame(frame);
          observer.disconnect();
          renderer.domElement.removeEventListener("pointerdown", down);
          renderer.domElement.removeEventListener("pointermove", move);
          renderer.domElement.removeEventListener("pointerup", up);
          renderer.domElement.removeEventListener("pointercancel", up);
          renderer.domElement.removeEventListener("wheel", wheel);
          scene.traverse((object: any) => {
            if (object.geometry) object.geometry.dispose();
            if (object.material) {
              const materials = Array.isArray(object.material) ? object.material : [object.material];
              materials.forEach((m: any) => m.dispose());
            }
          });
          renderer.dispose();
          if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
        };
        sceneApi.current = {
          dispose: () => dispose?.(),
          setNight: (value: boolean) => {
            scene.background.set(value ? 0x101820 : 0x9aa79a);
            scene.fog.color.set(value ? 0x101820 : 0x9aa79a);
            sun.intensity = value ? 0.45 : 3.1;
            hemi.intensity = value ? 0.3 : 2.1;
            lampHeads.forEach((item: any) => {
              if (item.isLight) item.intensity = value ? 3.5 : 0;
              else item.material.emissive?.set(value ? 0xd5c98d : 0x000000);
            });
          },
        };
      } catch (err) {
        if (!cancelled) setError("The 3D scene could not load. Check your connection and WebGL support, then refresh.");
      }
    }
    initialise();
    return () => { cancelled = true; dispose?.(); sceneApi.current = null; };
  }, []);

  useEffect(() => { sceneApi.current?.setNight(night); }, [night]);

  return (
    <main className="precinct-page">
      <header className="precinct-header">
        <a href="/" className="precinct-back">← DFM HQ</a>
        <div><span>DFM / FRANCHISE DEVELOPMENT</span><strong>GRASSROOTS PRECINCT <i>001</i></strong></div>
        <span className="precinct-status">PROTOTYPE / 01</span>
      </header>
      <section className="precinct-intro">
        <div><p className="precinct-kicker">STARTER FACILITIES / BASE PACKAGE</p><h1>BUILD FROM<br/><em>THE GROUND UP.</em></h1><p>Every franchise begins with the same grassroots facility package. Select a facility to inspect its role in the precinct.</p></div>
        <div className="precinct-spec"><span>STARTER PACKAGE</span><strong>01 FIELD <b>/</b> 01 CLUBHOUSE <b>/</b> 30 PARKING</strong><small>Four small-level floodlights · Home and away change rooms · Storage shed</small></div>
      </section>
      <section className="precinct-workspace">
        <div className="precinct-view-head"><div><span>INTERACTIVE SITE MODEL</span><strong>GRASSROOTS CLUB / CONCEPT MODEL</strong></div><div className="precinct-tools"><button onClick={() => setNight((v) => !v)}>{night ? "DAY VIEW" : "NIGHT VIEW"}</button><span>DRAG TO ORBIT · PINCH / SCROLL TO ZOOM</span></div></div>
        <div className="precinct-canvas-wrap"><div className="precinct-canvas" ref={mountRef}/>{error && <div className="precinct-error">{error}</div>}<div className="precinct-model-tag">SITE MODEL 001 <span>·</span> NOT TO SCALE</div></div>
        <div className="precinct-bottom">
          <nav className="precinct-facility-list" aria-label="Starter facilities">{FACILITIES.map((f, i) => <button key={f.id} className={selected === f.id ? "active" : ""} onClick={() => setSelected(f.id)}><span>0{i + 1}</span>{f.name}<b>↗</b></button>)}</nav>
          <article className="precinct-detail"><span>FACILITY / 0{FACILITIES.findIndex((f) => f.id === selected) + 1}</span><h2>{active.name}</h2><p>{active.detail}</p><small>STARTER PACKAGE / INCLUDED AT FRANCHISE FOUNDATION</small></article>
        </div>
      </section>
      <footer className="precinct-footer"><span>DIGITAL FRANCHISE MANAGER</span><span>FACILITY DEVELOPMENT / CONCEPT 001</span><span>ALL FIGURES SUBJECT TO GAME RULES</span></footer>
    </main>
  );
}
