export function clamp01(value:number):number{return Math.max(0,Math.min(1,value));}
export function easeInOutCubic(value:number):number{const t=clamp01(value);return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
/** Frame-rate independent exponential damping. */
export function damp(current:number,target:number,lambda:number,deltaSeconds:number):number{
  const dt=Math.max(0,Math.min(deltaSeconds,0.1));
  return current+(target-current)*(1-Math.exp(-lambda*dt));
}
export function dampAngle(current:number,target:number,lambda:number,deltaSeconds:number):number{
  const difference=Math.atan2(Math.sin(target-current),Math.cos(target-current));
  return current+difference*(1-Math.exp(-lambda*Math.max(0,Math.min(deltaSeconds,0.1))));
}
