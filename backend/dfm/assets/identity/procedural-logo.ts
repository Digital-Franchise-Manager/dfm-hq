import {logoRecipeIssues,type LogoDesignInput,type LogoType,type LogoDesignRecipe} from "../../../../packages/contracts/src/identity-engine.js";

export const PROCEDURAL_ENGINE_VERSION="1.0.0";
export const PROCEDURAL_SUBSTYLES = {
 mascot:["animal","human-character","mythical-creature","object-character"],
 wordmark:["stacked","horizontal"],
 lettermark:["interlocking","stacked","side-by-side"],
 numerical:["establishment-year","significant-number","number-emblem"],
 geometrical:["angular","symmetrical","interlocking","radial"],
 geographical:["mountain","river","coast","landmark","landscape"],
 hybrid:["mascot-wordmark","symbol-wordmark","geography-symbol","mixed"],
 "heraldic-crest":["traditional-shield","quartering","banner"],
 "heritage-emblem":["roundel","retro-badge","heritage-banner","vintage-seal"],
 silhouette:["animal-profile","character-profile","landmark-profile","object-profile"],
 symbolic:["nature","sporting-equipment","celestial","industrial","abstract-symbol"],
 minimalist:["single-shape","negative-space","line-mark","flat-icon"]
} as const satisfies Record<LogoType,readonly string[]>;

export interface ProceduralLogo {
 method:"procedural-svg";
 engineVersion:string;
 seed:number;
 width:512;
 height:512;
 mimeType:"image/svg+xml";
 svg:string;
 warnings:readonly string[];
}
const fail=(message:string):never=>{throw new Error(message);};
const record=(value:unknown,keys:readonly string[]):Record<string,unknown>=>{
 if(typeof value!=="object"||value===null||Array.isArray(value))return fail("Expected design object.");
 const obj=value as Record<string,unknown>;
 if(Object.keys(obj).length!==keys.length||keys.some(k=>!Object.prototype.hasOwnProperty.call(obj,k)))return fail("Unexpected or missing design field.");
 return obj;
};
const textValue=(value:unknown,max:number):string=>{
 if(typeof value!=="string"||Array.from(value).length>max||/[\p{C}]/u.test(value))return fail("Invalid design text.");
 return value;
};
const nameValue=(value:unknown):string=>{
 const name=textValue(value,40).trim();
 if(Array.from(name).length<2||!/^\p{L}/u.test(name)||/[<>]/.test(name))return fail("Invalid franchise name.");
 return name;
};
const colour=(value:unknown):string=>{
 if(typeof value!=="string"||!/^#[0-9a-f]{6}$/i.test(value))return fail("Invalid HEX colour.");
 return value.toUpperCase();
};
function optionalColour(value:unknown):string|null{
 return value===null?null:colour(value);
}
export function parseLogoDesign(value:unknown):LogoDesignInput {
 const input=record(value,["primaryName","secondaryName","palette","recipe"]);
 const palette=record(input.palette,["primary_colour","secondary_colour","tertiary_colour","accent_colour"]);
 const r=record(input.recipe,["specVersion","logoType","subStyle","artStyle","typographyStyle","badgeShape","badgePattern","namePlacement","initialsRequested","mascotSelected","subject","number","creativeDirection"]);
 if(r.specVersion!==1||typeof r.initialsRequested!=="boolean"||typeof r.mascotSelected!=="boolean")return fail("Invalid recipe flags.");
 for(const key of ["logoType","subStyle","artStyle","typographyStyle","badgeShape","namePlacement"])textValue(r[key],64);
 for(const key of ["badgePattern","number"])if(r[key]!==null)textValue(r[key],64);
 const recipe={...r,subject:textValue(r.subject,120).trim(),creativeDirection:textValue(r.creativeDirection,500).trim()} as unknown as LogoDesignRecipe;
 const issues=logoRecipeIssues(recipe);
 if(issues.length)return fail(issues.join(" "));
 const p=colour(palette.primary_colour),s=colour(palette.secondary_colour);
 if(p===s)return fail("Primary and secondary colours must differ.");
 return {primaryName:nameValue(input.primaryName),secondaryName:nameValue(input.secondaryName),palette:{primary_colour:p,secondary_colour:s,tertiary_colour:optionalColour(palette.tertiary_colour),accent_colour:optionalColour(palette.accent_colour)},recipe};
}
const esc=(value:string)=>value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const path=(d:string,fill:string)=>'<path d="'+d+'" fill="'+fill+'"/>';
const circle=(x:number,y:number,r:number,fill:string)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const rect=(x:number,y:number,w:number,h:number,fill:string,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
const stroke=(d:string,ink:string,width:number)=>'<path d="'+d+'" fill="none" stroke="'+ink+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
function inkFor(hex:string):string{
 const linear=[1,3,5].map(i=>{const x=parseInt(hex.slice(i,i+2),16)/255;return x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4;});
 return .2126*linear[0]!+.7152*linear[1]!+.0722*linear[2]!>.179?"#000000":"#FFFFFF";
}
const fonts:Record<LogoDesignRecipe["typographyStyle"],{family:string;weight:number;italic:boolean}>={
 athletic:{family:"sans-serif",weight:900,italic:true},block:{family:"sans-serif",weight:900,italic:false},serif:{family:"serif",weight:700,italic:false},
 gothic:{family:"serif",weight:900,italic:false},italic:{family:"sans-serif",weight:700,italic:true},industrial:{family:"monospace",weight:700,italic:false},script:{family:"cursive",weight:700,italic:false}
};
function word(value:string,x:number,y:number,size:number,maxWidth:number,fill:string,style:LogoDesignRecipe["typographyStyle"]):string{
 const font=fonts[style],estimated=Array.from(value).length*size*.72;
 const fit=estimated>maxWidth?' textLength="'+maxWidth+'" lengthAdjust="spacingAndGlyphs"':"";
 return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="'+font.family+'" font-size="'+size+'" font-weight="'+font.weight+'" font-style="'+(font.italic?"italic":"normal")+'" fill="'+fill+'"'+fit+'>'+esc(value)+'</text>';
}
const badges:Record<string,string>={
 shield:"M50 30H462V244Q462 395 256 480Q50 395 50 244Z",
 "european-crest":"M50 52Q150 52 256 24Q362 52 462 52L432 285Q414 405 256 480Q98 405 80 285Z",
 circle:"M256 20A236 236 0 1 1 255.99 20Z",
 oval:"M256 20A220 236 0 1 1 255.99 20Z",
 diamond:"M256 20L486 256 256 492 26 256Z",
 hexagon:"M126 24H386L490 256 386 488H126L22 256Z"
};
type Inks={p:string;s:string;t:string;a:string;ink:string};
function badge(shape:string,pattern:LogoDesignRecipe["badgePattern"],c:Inks,outline:number):string{
 if(shape==="none")return "";
 const d=badges[shape];if(!d)return fail("Unsupported procedural badge shape.");
 let decoration="";
 switch(pattern){
  case "solid":break;
  case "vertical-split":decoration=rect(256,0,256,512,c.s);break;
  case "horizontal-split":decoration=rect(0,256,512,256,c.s);break;
  case "diagonal-split":decoration=path("M0 512L512 0V512Z",c.s);break;
  case "stripes":decoration=[64,192,320,448].map(x=>rect(x,0,44,512,c.s)).join("");break;
  case "chevrons":decoration=path("M0 82L256 212 512 82V132L256 262 0 132ZM0 262L256 392 512 262V312L256 442 0 312Z",c.s);break;
  case "quartered":decoration=rect(0,0,256,256,c.s)+rect(256,256,256,256,c.s);break;
 }
 return '<defs><clipPath id="dfm-badge"><path d="'+d+'"/></clipPath></defs>'+path(d,c.p)+'<g clip-path="url(#dfm-badge)">'+decoration+'</g><path d="'+d+'" fill="none" stroke="'+c.t+'" stroke-width="'+outline+'"/>';
}
// The following bounded primitives are original hand-authored geometric
// constructions in a 240 x 240 coordinate system, not external team artwork.
const animalSubjects=["wolf","eagle","horse"] as const;
function animal(subject:string,c:Inks):string{
 switch(subject){
  case "wolf":return path("M24 18L83 47 120 32 157 47 216 18 202 110 180 165 120 219 60 165 38 110Z",c.p)+path("M49 49L83 69 63 103Z M191 49L157 69 177 103Z M65 127L120 158 175 127 150 190 120 208 90 190Z",c.s)+path("M59 104L106 116 92 130 65 119Z M181 104L134 116 148 130 175 119Z",c.a)+path("M103 156H137L120 175Z",c.ink);
  case "eagle":return path("M25 36L107 18 189 53 212 109 161 107 143 154 70 217 89 153 38 130 67 104Z",c.p)+path("M107 18L189 53 203 84 145 79 114 98 67 104 50 68Z",c.s)+path("M161 107L212 109 175 146 143 154Z",c.a)+path("M127 73L169 78 142 92Z",c.ink);
  case "horse":return path("M58 20L87 55 132 28 153 69 203 103 214 143 177 170 127 156 91 219 30 219 57 140 32 88Z",c.p)+path("M58 20L87 55 65 105 98 146 48 213 30 219 57 140 32 88Z",c.s)+path("M153 69L203 103 214 143 177 170 153 141Z",c.a)+circle(149,100,7,c.ink);
  default:return fail("Unsupported animal subject.");
 }
}
function human(c:Inks):string{
 return path("M44 102L55 52 120 21 185 52 196 102 172 166 120 218 68 166Z",c.p)+path("M55 52L120 21 185 52 192 85H48Z",c.s)+path("M67 99H173L160 131H80Z",c.ink)+rect(87,105,24,10,c.a)+rect(129,105,24,10,c.a)+path("M82 147H158L120 192Z",c.s);
}
function dragon(c:Inks):string{
 return path("M28 26L87 62 136 38 173 12 175 68 215 93 193 141 142 148 176 212 104 190 53 218 77 144 28 108Z",c.p)+path("M28 26L87 62 73 110 28 108Z M136 38L173 12 175 68Z M142 148L193 141 161 168Z",c.s)+path("M103 91L152 104 124 122Z",c.a)+path("M169 115L209 98 193 141Z",c.ink);
}
function objectCharacter(c:Inks):string{
 return path("M120 12L155 68 206 80 182 135 194 207 120 186 46 207 58 135 34 80 85 68Z",c.p)+path("M74 90H166L153 138H87Z",c.s)+rect(89,100,22,14,c.ink)+rect(129,100,22,14,c.ink)+stroke("M94 157Q120 174 146 157",c.a,10);
}
function landscape(kind:string,c:Inks):string{
 switch(kind){
 case "mountain":return path("M10 205L85 63 123 115 162 26 232 205Z",c.p)+path("M64 102L85 63 112 100 95 93 85 108Z M140 74L162 26 187 76 166 63 157 82Z",c.s);
 case "river":return path("M20 30H220L169 91 103 132 154 183 220 210H20L68 168 49 118 102 68Z",c.p)+stroke("M147 20L117 68 76 111 92 155 179 216",c.s,24);
 case "coast":return circle(168,62,33,c.a)+path("M10 129Q65 52 121 110T230 85V221H10Z",c.p)+path("M10 163Q65 112 121 151T230 130V178Q170 211 121 183T10 196Z",c.s);
 case "landmark":return path("M22 220V100L68 62V92L120 25 172 92V62L218 100V220Z",c.p)+path("M91 220V142Q120 102 149 142V220Z",c.s)+rect(56,116,22,43,c.a)+rect(162,116,22,43,c.a);
 case "landscape":return circle(170,67,38,c.a)+path("M10 152Q76 52 137 140Q190 100 230 148V220H10Z",c.p)+path("M10 185Q75 150 132 189T230 160V220H10Z",c.s);
 default:return fail("Unsupported geography.");
 }
}
function geometry(kind:string,c:Inks):string{
 switch(kind){
 case "angular":return path("M120 12L224 118 120 228 16 118Z",c.p)+path("M120 52L184 118 120 188 56 118Z",c.s)+path("M120 81L155 118 120 159 85 118Z",c.a);
 case "symmetrical":return path("M120 15L222 75 222 165 120 225 18 165 18 75Z",c.p)+path("M120 45L194 88 120 132 46 88Z M120 149L194 106V151L120 195 46 151V106Z",c.s);
 case "interlocking":return path("M12 58L95 12 179 58 179 133 124 164 124 116 136 109 136 82 95 58 55 82V140L12 165Z",c.p)+path("M228 182L145 228 61 182V107L116 76V124L104 131V158L145 182 185 158V100L228 75Z",c.s);
 case "radial":return [0,60,120,180,240,300].map(angle=>'<g transform="rotate('+angle+' 120 120)">'+path("M104 100L120 12 136 100 120 116Z",angle%120===0?c.p:c.s)+'</g>').join("")+circle(120,120,26,c.a);
 default:return fail("Unsupported geometry.");
 }
}
function symbolic(kind:string,c:Inks):string{
 switch(kind){
 case "nature":return path("M33 213Q12 65 210 20Q217 205 33 213Z",c.p)+stroke("M30 217L175 58M78 164L73 99M119 118L181 123",c.s,12);
 case "sporting-equipment":return '<g transform="rotate(-35 120 120)">'+ '<ellipse cx="120" cy="120" rx="72" ry="108" fill="'+c.p+'"/>'+rect(48,72,144,13,c.s)+rect(48,155,144,13,c.s)+stroke("M120 85V150M102 98H138M102 114H138M102 130H138",c.s,9)+'</g>';
 case "celestial":return path("M120 10L150 83 230 87 169 140 188 220 120 177 52 220 71 140 10 87 90 83Z",c.p)+circle(120,120,35,c.s);
 case "industrial":return path("M98 12H142L149 39 175 50 199 38 226 65 214 89 225 115 240 122V155L215 164 204 190 216 212 189 239 165 224 139 235H98L90 208 64 197 40 209 13 182 25 158 14 132 0 125V91L25 82 36 56 24 34 51 7 75 22Z",c.p)+circle(120,120,52,c.s)+circle(120,120,23,c.a);
 case "abstract-symbol":return path("M132 10L35 130H104L81 230 211 95H140L165 10Z",c.p)+path("M110 129L81 230 170 128Z",c.s);
 default:return fail("Unsupported symbol.");
 }
}
function minimalist(kind:string,c:Inks):string{
 switch(kind){
 case "single-shape":return path("M120 22L224 205H16Z",c.p);
 case "negative-space":return '<path fill-rule="evenodd" d="M120 12L228 218H12Z M120 86L165 178H75Z" fill="'+c.p+'"/>';
 case "line-mark":return stroke("M24 190L120 40 216 190",c.p,28);
 case "flat-icon":return rect(24,24,192,192,c.p,42)+circle(120,120,52,c.s);
 default:return fail("Unsupported minimalist design.");
 }
}
function subjectFor(recipe:LogoDesignRecipe):string{
 const subject=recipe.subject.toLowerCase();
 if(recipe.logoType==="mascot"&&recipe.subStyle==="animal" || recipe.logoType==="silhouette"&&recipe.subStyle==="animal-profile" || recipe.logoType==="hybrid"&&recipe.subStyle==="mascot-wordmark"){
  if(subject && !(animalSubjects as readonly string[]).includes(subject))return fail("Available animal templates: wolf, eagle, horse.");
  return subject||"wolf";
 }
 // Other categories have a fixed original template defined by the sub-style.
 if(subject)return fail("This procedural sub-style uses a fixed subject; clear free-text subject or choose a supported template.");
 return "";
}
function motif(recipe:LogoDesignRecipe,input:LogoDesignInput,c:Inks,subject:string):string{
 const k=recipe.subStyle;
 switch(recipe.logoType){
 case "mascot":return k==="animal"?animal(subject,c):k==="human-character"?human(c):k==="mythical-creature"?dragon(c):objectCharacter(c);
 case "wordmark":return "";
 case "lettermark":{
  const a=Array.from(Array.from(input.primaryName)[0]!.toUpperCase())[0]!,b=Array.from(Array.from(input.secondaryName)[0]!.toUpperCase())[0]!;
  if(k==="stacked")return word(a,120,104,108,200,c.p,recipe.typographyStyle)+word(b,120,212,108,200,c.s,recipe.typographyStyle);
  return word(a,k==="interlocking"?91:62,177,154,116,c.p,recipe.typographyStyle)+word(b,k==="interlocking"?149:179,190,154,116,c.s,recipe.typographyStyle);
 }
 case "numerical":return rect(8,40,224,160,c.p,24)+word(recipe.number!,120,151,100,198,c.ink,recipe.typographyStyle)+(k==="number-emblem"?stroke("M25 190H215",c.a,8):k==="establishment-year"?stroke("M40 60H200",c.s,8):"");
 case "geometrical":return geometry(k,c);
 case "geographical":return landscape(k,c);
 case "hybrid":return k==="mascot-wordmark"?animal(subject,c):k==="symbol-wordmark"?symbolic("abstract-symbol",c):k==="geography-symbol"?landscape("mountain",c)+circle(191,37,22,c.a):geometry("angular",c)+path("M120 60L155 180H85Z",c.a);
 case "heraldic-crest":return path("M24 17H216V115Q216 184 120 228Q24 184 24 115Z",c.p)+(k==="quartering"?path("M24 17H120V120H216Q211 184 120 228V120H24Z",c.s):path("M120 48L171 109 120 174 69 109Z",c.s))+(k==="banner"?rect(9,147,222,25,c.a,6):"");
 case "heritage-emblem":return circle(120,120,108,c.p)+circle(120,120,85,c.s)+circle(120,120,67,c.p)+(k==="heritage-banner"?rect(19,102,202,36,c.a,6):k==="vintage-seal"?geometry("radial",{...c,p:c.s,s:c.t}):k==="retro-badge"?path("M52 148L188 92V125L52 181Z",c.s):circle(120,120,42,c.a));
 case "silhouette":{
  const one={p:c.p,s:c.p,t:c.p,a:c.p,ink:c.p};
  return k==="animal-profile"?animal(subject,one):k==="character-profile"?human(one):k==="landmark-profile"?landscape("landmark",one):path("M33 214L100 28 140 28 207 214Z",c.p);
 }
 case "symbolic":return symbolic(k,c);
 case "minimalist":return minimalist(k,c);
 }
}
export function generateProceduralLogo(raw:unknown,seed=0):ProceduralLogo {
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)return fail("Seed must be an unsigned 32-bit integer.");
 const input=parseLogoDesign(raw),r=input.recipe;
 if(!(PROCEDURAL_SUBSTYLES[r.logoType] as readonly string[]).includes(r.subStyle))return fail("Sub-style not supported by procedural renderer.");
 if(r.artStyle==="realistic")return fail("Realistic artwork requires an approved future renderer.");
 if(r.badgeShape==="custom-crest")return fail("Custom crest artwork is not supported by this renderer.");
 if(r.namePlacement==="surrounding")return fail("Surrounding text is not supported by this renderer.");
 if(r.logoType==="wordmark"&&r.namePlacement!=="integrated")return fail("Wordmark requires integrated full-name text.");
 if(r.creativeDirection)return fail("Free-text creative direction requires a future creative interpreter.");
 const subject=subjectFor(r);
 const {primary_colour:p,secondary_colour:s,tertiary_colour:t,accent_colour:a}=input.palette;
 const c:Inks={p,s,t:t??s,a:a??s,ink:inkFor(p)};
 // Only seed geometry, not names or artwork semantics. Identical input and seed
 // produce identical bytes. Variation uses a bounded offset and stroke width.
 const jitter=(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0)%13-6;
 const outline=r.artStyle==="minimalist"?5:r.artStyle==="aggressive"?14:r.artStyle==="traditional"?10:8;
 let body=badge(r.badgeShape,r.badgePattern,c,outline);
 const labelInk=inkFor(p);
 const font=r.typographyStyle;
 if(r.logoType==="wordmark"){
  body+=rect(42,147,428,218,p,18);
  if(r.subStyle==="horizontal")body+=word(input.primaryName+" "+input.secondaryName,256,270,48,392,labelInk,font);
  else body+=word(input.primaryName,256,239,58,392,labelInk,font)+word(input.secondaryName,256,307,58,392,labelInk,font);
  body+=rect(80,330,352,8,s,4);
 }else{
  const showNames=r.namePlacement!=="symbol-only";
  const above=r.namePlacement==="above";
  const integrated=r.namePlacement==="integrated";
  const y=showNames?(above?162:integrated?45:25):86;
  const size=showNames?1.22:1.42;
  // A neutral contrast tile keeps motifs legible on patterned badges. Minimalist
  // and silhouette types remain simple; no arbitrary text or uploaded SVG.
  body+=rect(91+jitter,y,330,330,inkFor(p),r.artStyle==="retro"?30:18);
  body+='<g transform="translate('+(256-120*size+jitter)+' '+(y+(330-240*size)/2)+') scale('+size+')">'+motif(r,input,c,subject)+'</g>';
  if(showNames){
   const labelY=above?28:integrated?356:370;
   body+=rect(38,labelY,436,108,p,12);
   body+=rect(38,labelY,436,6,s,3);
   body+=word(input.primaryName,256,labelY+45,37,402,labelInk,font)+word(input.secondaryName,256,labelY+87,37,402,labelInk,font);
  }
 }
 const title=esc(input.primaryName+" "+input.secondaryName);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" role="img" aria-label="'+title+'"><title>'+title+'</title>'+body+'</svg>';
 if(new TextEncoder().encode(svg).length>24000)return fail("SVG exceeds procedural output budget.");
 return {method:"procedural-svg",engineVersion:PROCEDURAL_ENGINE_VERSION,seed,width:512,height:512,mimeType:"image/svg+xml",svg,warnings:["Original template-based preview; not generative AI or trademark clearance.","Text uses generic system fonts; exact typography and rasterisation require later quality review.",...(r.artStyle==="futuristic"?["Futuristic art direction is a basic procedural approximation."]:[])]};
}
