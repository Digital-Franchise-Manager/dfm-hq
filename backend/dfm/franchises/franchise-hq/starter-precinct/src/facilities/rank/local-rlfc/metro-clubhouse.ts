import * as THREE from "three";

export type MetroClubhouseVariant = "CBD-01" | "CBD-02" | "CBD-03";

/** Three Level 1 Metro CBD clubhouse options. Team-room doors are on the two side elevations, never the canteen frontage. */
export function createMetroClubhouse(group: THREE.Group, variant: MetroClubhouseVariant = "CBD-02") {
  const concrete = new THREE.MeshStandardMaterial({ color: variant === "CBD-02" ? 0x777d76 : 0x9b9b91, roughness: .88 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x171d1a, metalness: .28, roughness: .62 });
  const cladding = new THREE.MeshStandardMaterial({ color: variant === "CBD-03" ? 0x28312d : 0x343b36, metalness: .32, roughness: .65 });
  const lime = new THREE.MeshStandardMaterial({ color: 0x91d52d, emissive: 0x263d08, emissiveIntensity: .35 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x52757a, metalness: .15, roughness: .2, transparent: true, opacity: .78 });
  const timber = new THREE.MeshStandardMaterial({ color: 0x79553a, roughness: .78 });
  const floor = new THREE.MeshStandardMaterial({ color: 0xaaa99f, roughness: .95 });
  const door = new THREE.MeshStandardMaterial({ color: 0x202722, roughness: .68 });
  const W = 32, D = 42, H = 4.3, xF = W / 2, zF = D / 2;
  const add = (w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material, cast=true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; group.add(m); return m;
  };
  add(W,.28,D,0,.14,0,floor,false);
  // Rear wall and side walls. Each side wall is split around a 3.4m team-room doorway.
  add(W,H,.55,0,H/2,-zF,concrete);
  for (const z of [-zF,zF]) {
    add(14.1,H,.55,-8.95,H/2,z,concrete);
    add(14.1,H,.55,8.95,H/2,z,concrete);
    // Side-access doors face outward on the left and right elevations.
    add(3.25,3.05,.16,0,1.525,z + Math.sign(z)*.32,dark,false);
    add(2.85,2.72,.10,0,1.43,z + Math.sign(z)*.42,door,false);
    add(.09,2.9,.18,-1.7,1.45,z + Math.sign(z)*.34,lime,false);
    add(.08,.16,.18,1.18,1.35,z + Math.sign(z)*.4,lime,false);
    add(3.7,.18,.55,0,3.2,z,cladding,false);
  }
  // Front wall: a single central canteen serving aperture; no team-room doors.
  for (const [a,b] of [[-21,-4.3],[4.3,21]]) add(.55,H,b-a,xF,H/2,(a+b)/2,concrete);
  add(.55,1.05,8.6,xF,.525,0,concrete);
  add(.55,.75,8.6,xF,3.92,0,concrete);
  add(.14,2.1,.2,xF+.12,2.15,-4.2,dark,false);
  add(.14,2.1,.2,xF+.12,2.15,4.2,dark,false);
  add(.8,.16,9.0,xF+.45,1.62,0,dark,false);
  add(.78,.11,9.2,xF+.48,1.51,0,lime,false);
  // Counter, kitchen and warm interior glazing visible through the servery.
  add(4.5,.95,7.2,12.2,1.55,0,timber,false);
  add(1.0,1.1,7.4,11.3,2.25,0,glass,false);
  add(.3,2.5,8.4,10.5,2.1,0,dark,false);
  // Internal divisions suggest the Level 1 admin, canteen, storage and two team rooms.
  add(25,.18,.28,0,4.0,-8.5,dark,false);
  add(25,.18,.28,0,4.0,8.5,dark,false);
  add(.22,3.7,10,-8,1.85,-14,concrete,false);
  add(.22,3.7,10,8,1.85,14,concrete,false);
  // Façade identity: temporary dynamic franchise-logo plaque.
  const logoCanvas=document.createElement("canvas"); logoCanvas.width=512; logoCanvas.height=512;
  const ctx=logoCanvas.getContext("2d");
  if(ctx){
    ctx.clearRect(0,0,512,512); ctx.fillStyle="#111713"; ctx.strokeStyle="#91d52d"; ctx.lineWidth=18;
    ctx.beginPath();ctx.moveTo(256,24);ctx.lineTo(455,95);ctx.lineTo(420,340);ctx.lineTo(256,480);ctx.lineTo(92,340);ctx.lineTo(57,95);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.textAlign="center";ctx.fillStyle="#ffffff";ctx.font="bold 54px Arial";ctx.fillText("YOUR",256,190);
    ctx.fillStyle="#91d52d";ctx.font="bold 62px Arial";ctx.fillText("FRANCHISE",256,260);
    ctx.fillStyle="#ffffff";ctx.font="bold 54px Arial";ctx.fillText("LOGO",256,330);
  }
  const logoTexture=new THREE.CanvasTexture(logoCanvas);logoTexture.colorSpace=THREE.SRGBColorSpace;
  const logo=new THREE.Mesh(new THREE.PlaneGeometry(6.2,5.7),new THREE.MeshBasicMaterial({map:logoTexture,transparent:true,side:THREE.DoubleSide}));
  logo.position.set(xF+.34,2.55,-12.5);logo.rotation.y=Math.PI/2;group.add(logo);
  // Canteen fascia sign.
  add(9.4,.65,.22,xF+.35,4.05,0,dark,false);
  const signCanvas=document.createElement("canvas");signCanvas.width=900;signCanvas.height=180;
  const sc=signCanvas.getContext("2d"); if(sc){sc.fillStyle="#171d1a";sc.fillRect(0,0,900,180);sc.fillStyle="#91d52d";sc.fillRect(45,80,150,14);sc.fillRect(705,80,150,14);sc.fillStyle="#fff";sc.font="bold 92px Arial";sc.textAlign="center";sc.fillText("CANTEEN",450,118);}
  const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(9.4,1.9),new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));
  sign.position.set(xF+.48,4.0,0);sign.rotation.y=Math.PI/2;group.add(sign);
  // Variant-specific architectural language.
  if(variant==="CBD-01"){
    // Civic concrete portal and deep vertical fins.
    add(3.2,4.7,.7,-13.8,2.35,-12.5,concrete);
    for(let i=0;i<9;i++) add(.18,4.2,.22,-10.8+i*.42,2.1,-21.35,cladding);
    add(34,.38,45,0,4.65,0,cladding);
    add(34,.2,45,0,4.9,0,dark);
  } else if(variant==="CBD-02"){
    // Open pavilion roof with warm soffit and a broad glazed clerestory.
    add(36,.34,46,0,5.05,0,dark);
    add(35,.12,44,0,5.27,0,timber);
    add(31,1.45,.16,0,4.35,-20.65,glass);
    add(31,1.45,.16,0,4.35,20.65,glass);
    for(let x=-14;x<=14;x+=4) add(.16,1.5,.18,x,4.3,-20.55,dark);
  } else {
    // Modular industrial shell and an accessible-looking rooftop community deck.
    add(34,.34,44,0,4.7,0,dark);
    add(28,.22,34,0,6.1,0,timber);
    for(let x=-14;x<=14;x+=4){add(.16,1.25,.16,x,6.75,-17,dark);add(.16,1.25,.16,x,6.75,17,dark);}
    for(let z=-17;z<=17;z+=4){add(.16,1.25,.16,-14,6.75,z,dark);add(.16,1.25,.16,14,6.75,z,dark);}
    // External stair run at the left rear corner.
    for(let i=0;i<10;i++) add(5,.22,1.1,-19+i*.85,0.35+i*.22,17+i*.2,timber);
  }
  // Side-entry canopies and room labels, visible when orbiting to either elevation.
  for(const z of [-zF,zF]){
    add(5,.22,3.8,0,3.55,z+Math.sign(z)*1.7,lime,false);
    const c=document.createElement("canvas");c.width=512;c.height=160;const t=c.getContext("2d");
    if(t){t.fillStyle="#171d1a";t.fillRect(0,0,512,160);t.fillStyle="#fff";t.font="bold 48px Arial";t.textAlign="center";t.fillText(z<0?"HOME CHANGE ROOM":"AWAY CHANGE ROOM",256,100);}
    const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(4.6,1.35),new THREE.MeshBasicMaterial({map:tx,side:THREE.DoubleSide}));
    panel.position.set(0,4.25,z+Math.sign(z)*1.9);panel.rotation.x=z<0?Math.PI/2:-Math.PI/2;group.add(panel);
  }
  group.userData.metroVariant=variant;
  group.userData.floorPlan={width:W,depth:D,rooms:["Administration Office","Home Change Room — left-side access","Canteen — front servery","Storage Shed","Away Change Room — right-side access"]};
}
