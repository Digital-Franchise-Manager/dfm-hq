import {useState} from "react";
import {LOGO_TYPES,type LogoType} from "@dfm/contracts";
import {generateProceduralLogo,PROCEDURAL_SUBSTYLES} from "../../../../backend/dfm/assets/identity/procedural-logo";
import type {FranchiseDraft} from "../../dfm/franchise-hq/identity-policy";
export default function FranchiseLogoPreview({draft,onSelect,selected}:{draft:FranchiseDraft;onSelect:(logo:string)=>void;selected:string|null}){
 const [type,setType]=useState<LogoType>("wordmark"),[sub,setSub]=useState<string>("stacked"),[number,setNumber]=useState(""),[initials,setInitials]=useState(false),[subject,setSubject]=useState(""),[error,setError]=useState("");
 const animal=type==="mascot"&&sub==="animal"||type==="silhouette"&&sub==="animal-profile"||type==="hybrid"&&sub==="mascot-wordmark";
 const generate=()=>{try{
 const result=generateProceduralLogo({primaryName:draft.primary_name,secondaryName:draft.secondary_name,palette:{primary_colour:draft.primary_colour,secondary_colour:draft.secondary_colour,tertiary_colour:draft.tertiary_colour||null,accent_colour:draft.accent_colour||null},recipe:{specVersion:1,logoType:type,subStyle:sub,artStyle:"modern",typographyStyle:"athletic",badgeShape:"shield",badgePattern:"solid",namePlacement:type==="wordmark"?"integrated":"below",initialsRequested:type==="lettermark"&&initials,mascotSelected:type==="mascot"||type==="hybrid"&&sub==="mascot-wordmark",subject:animal?subject:"",number:type==="numerical"?number:null,creativeDirection:""}});
 onSelect("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(result.svg));setError("");
 }catch(e){onSelect("");setError(e instanceof Error?e.message:"Logo preview unavailable.");}};
 return <fieldset className="dfm-colour-studio"><legend>3.3 — Logo Studio</legend><p>Local procedural preview; not generative AI or published artwork.</p>
 <label>Logo type<select value={type} onChange={e=>{const next=LOGO_TYPES.find(t=>t.id===e.target.value);if(next){setType(next.id);setSub(PROCEDURAL_SUBSTYLES[next.id][0]!);setInitials(false);setSubject("");onSelect("");}}}>{LOGO_TYPES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
 <label>Supported style<select value={sub} onChange={e=>{setSub(e.target.value);setSubject("");onSelect("");}}>{PROCEDURAL_SUBSTYLES[type].map(s=><option key={s}>{s}</option>)}</select></label>
 {animal&&<label>Animal<select value={subject} onChange={e=>{setSubject(e.target.value);onSelect("");}}><option value="">Wolf (default)</option><option>eagle</option><option>horse</option></select></label>}
 {type==="numerical"&&<label>Meaningful number<input value={number} inputMode="numeric" maxLength={6} onChange={e=>{setNumber(e.target.value);onSelect("");}}/></label>}
 {type==="lettermark"&&<label><input type="checkbox" checked={initials} onChange={e=>{setInitials(e.target.checked);onSelect("");}}/> Explicitly request initials</label>}
 <button type="button" onClick={generate}>Generate and select logo preview</button>{error&&<p role="alert">{error}</p>}{selected&&<img className="dfm-registration-logo" src={selected} alt="Selected procedural franchise logo"/>}</fieldset>;
}
