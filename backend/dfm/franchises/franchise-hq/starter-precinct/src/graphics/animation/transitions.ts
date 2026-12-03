import {easeInOutCubic} from "./easing";
export type ScalarTransition={from:number;to:number;elapsed:number;duration:number};
export function createScalarTransition(from:number,to:number,duration=0.32):ScalarTransition{return{from,to,elapsed:0,duration:Math.max(0.001,duration)};}
export function advanceScalarTransition(t:ScalarTransition,deltaSeconds:number):{value:number;complete:boolean}{
  t.elapsed=Math.min(t.duration,t.elapsed+Math.max(0,deltaSeconds));
  const progress=easeInOutCubic(t.elapsed/t.duration);
  return{value:t.from+(t.to-t.from)*progress,complete:t.elapsed>=t.duration};
}
