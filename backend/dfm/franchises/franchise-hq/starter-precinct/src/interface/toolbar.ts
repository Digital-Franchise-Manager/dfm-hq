export function bindToolbar(setNight:(night:boolean)=>void){
 const button=document.querySelector<HTMLButtonElement>("#day-night")!;
 let night=false;
 button.addEventListener("click",()=>{night=!night;setNight(night);button.textContent=night?"DAY VIEW":"NIGHT VIEW";});
}