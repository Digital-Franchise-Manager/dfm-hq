import type {startGame} from "../game";
type Camera=startGame extends (...args:never[])=>infer R ? R["cameraControls"] : never;
export function bindCameraToolbar(camera:Camera){
 document.querySelector("#camera-3d")?.addEventListener("click",()=>camera.setView("3d"));
 document.querySelector("#camera-top")?.addEventListener("click",()=>camera.setView("top"));
 document.querySelector("#camera-front")?.addEventListener("click",()=>camera.setView("front"));
 document.querySelector("#camera-side")?.addEventListener("click",()=>camera.setView("side"));
 document.querySelector("#camera-reset")?.addEventListener("click",camera.recenter);
}
