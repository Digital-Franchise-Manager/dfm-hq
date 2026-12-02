import type {startGame} from "../game";
type Editor=ReturnType<typeof startGame>["editor"];
export function bindEditorToolbar(editor:Editor){
 const toggle=document.querySelector<HTMLButtonElement>("#edit-mode")!,panel=document.querySelector<HTMLElement>("#editor-tools")!,scene=document.querySelector<HTMLElement>("#scene")!;
 const done=()=>{editor.setEnabled(false);panel.classList.remove("visible");scene.classList.remove("edit-active");toggle.textContent="EDIT LAYOUT";};
 toggle.addEventListener("click",()=>{if(panel.classList.contains("visible"))done();else{editor.setEnabled(true);panel.classList.add("visible");scene.classList.add("edit-active");toggle.textContent="EXIT EDIT MODE";}});
 document.querySelector("#rotate-180")!.addEventListener("click",editor.rotate180);
 document.querySelector("#add-footpath")!.addEventListener("click",()=>editor.setSurfaceMode("footpath"));
 document.querySelector("#add-concrete")!.addEventListener("click",()=>editor.setSurfaceMode("concrete"));
 document.querySelector("#stop-surface")!.addEventListener("click",()=>editor.setSurfaceMode(null));
 document.querySelector("#delete-selected")!.addEventListener("click",editor.deleteSelected);document.querySelector("#exit-edit")!.addEventListener("click",done);document.querySelector("#rotate-left")!.addEventListener("click",editor.rotateLeft);document.querySelector("#rotate-right")!.addEventListener("click",editor.rotateRight);
 document.querySelector("#save-layout")!.addEventListener("click",editor.save);document.querySelector("#load-layout")!.addEventListener("click",editor.load);document.querySelector("#reset-layout")!.addEventListener("click",editor.reset);
}