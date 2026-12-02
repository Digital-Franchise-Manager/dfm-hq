export interface Facility {id:string;name:string;detail:string}
export const FACILITIES:Facility[]=[
 {id:"field",name:"NRL playing field",detail:"One playing field. Exact competition dimensions remain configurable and are not asserted by this visual prototype."},
 {id:"clubhouse",name:"Clubhouse & canteen",detail:"One modest grassroots clubhouse with a shared canteen."},
 {id:"changerooms",name:"Home & away change rooms",detail:"Two separate team change-room allocations."},
 {id:"shed",name:"Storage shed",detail:"One garage-sized equipment and grounds storage shed."},
 {id:"carpark",name:"30-space car park",detail:"Exactly 30 marked vehicle spaces."},
 {id:"lights",name:"Four floodlights",detail:"Four small-level floodlight towers around the field."}
];
export function bindFacilitySelection(){
 const nav=document.querySelector<HTMLElement>("#facility-list")!;
 const title=document.querySelector<HTMLElement>("#facility-title")!;
 const detail=document.querySelector<HTMLElement>("#facility-detail")!;
 const number=document.querySelector<HTMLElement>("#facility-number")!;
 FACILITIES.forEach((facility,index)=>{
  const button=document.createElement("button");button.type="button";button.innerHTML=`<span>0${index+1}</span>${facility.name}<b>↗</b>`;
  button.addEventListener("click",()=>{nav.querySelectorAll("button").forEach(item=>item.classList.remove("active"));button.classList.add("active");title.textContent=facility.name;detail.textContent=facility.detail;number.textContent=`FACILITY / 0${index+1}`;});
  if(index===0)button.classList.add("active");nav.append(button);
 });
}