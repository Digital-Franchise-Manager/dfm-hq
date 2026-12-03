import { startGame } from "./game";
import { initialiseFacilityPanel } from "./interface/facility-panel";
import { bindToolbar } from "./interface/toolbar";
import { bindEditorToolbar } from "./interface/editor-toolbar";
import { bindCameraToolbar } from "./interface/camera-toolbar";

const host=document.querySelector<HTMLElement>("#scene");
if(!host)throw new Error("Starter Precinct scene mount was not found.");
try{
 const game=startGame(host);
 bindToolbar(game.setNight);
 const clubhouseButtons=[...document.querySelectorAll<HTMLButtonElement>("[data-clubhouse]")];
 clubhouseButtons.forEach(button=>button.addEventListener("click",()=>{
  const variant=button.dataset.clubhouse as "CBD-01"|"CBD-02"|"CBD-03"|undefined;
  if(!variant)return;
  game.selectClubhouse(variant);
  clubhouseButtons.forEach(item=>item.classList.toggle("active",item===button));
 }));
 bindEditorToolbar(game.editor);
 bindCameraToolbar(game.cameraControls);
 initialiseFacilityPanel();
 window.addEventListener("pagehide",game.dispose,{once:true});
}catch(error){
 console.error("Starter Precinct failed to initialise",error);
 host.innerHTML='<div style="display:grid;place-items:center;height:100%;padding:24px;background:#080a08;color:#fff;text-align:center">The 3D scene could not load. Check WebGL support and refresh.</div>';
}