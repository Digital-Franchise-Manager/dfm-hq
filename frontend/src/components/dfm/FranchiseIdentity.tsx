import {useEffect,useState} from "react";
import {REGIONS} from "../../dfm/franchise-hq/development-model";
import {initialFranchiseDraft,validateFranchiseDraft,franchiseInitials,type FranchiseDraft} from "../../dfm/franchise-hq/identity-policy";
import {readOwnedFranchise,type OwnedFranchise} from "../../dfm/franchise-hq/identity-service";
import {selectedPrecinct} from "../../dfm/franchise-hq/precinct-catalogue";
import "./AccountWorkspace.css";
import "./FranchiseIdentity.css";
import FranchiseColourStudio from "./FranchiseColourStudio";
import FranchiseLogoPreview from "./FranchiseLogoPreview";
import PrecinctSelection,{PrecinctConceptPreview} from "./PrecinctSelection";
type Props={userId:string;onExit:()=>void;onEnterHQ:()=>void};
type Lookup={status:"loading"|"error"|"empty"}|{status:"owned";record:OwnedFranchise};
type Step=2|3|4|5|6;
export default function FranchiseIdentity({userId,onExit,onEnterHQ}:Props){
 const [draft,setDraft]=useState<FranchiseDraft>(initialFranchiseDraft),[lookup,setLookup]=useState<Lookup>({status:"loading"}),[revision,setRevision]=useState(0),[step,setStep]=useState<Step>(2),[regionChosen,setRegionChosen]=useState(false),[logo,setLogo]=useState<string|null>(null),[precinct,setPrecinct]=useState<string|null>(null),[message,setMessage]=useState(""),[showInitials,setShowInitials]=useState(false);
 useEffect(()=>{const controller=new AbortController();setLookup({status:"loading"});readOwnedFranchise(userId,controller.signal).then(record=>{if(!controller.signal.aborted)setLookup(record?{status:"owned",record}:{status:"empty"});}).catch(()=>{if(!controller.signal.aborted)setLookup({status:"error"});});return ()=>controller.abort();},[userId,revision]);
 const changeIdentity=(next:Partial<FranchiseDraft>)=>{setDraft(old=>({...old,...next}));setLogo(null);setPrecinct(null);setMessage("");};
 const chosen=selectedPrecinct(draft.region,precinct);
 const advance=()=>{setMessage("");if(step===2&&regionChosen)setStep(3);else if(step===3){const errors=validateFranchiseDraft(draft);if(errors.length||!logo){setMessage([...errors,...(!logo?["Generate and select a logo preview first."]:[])].join(" "));return;}setStep(4);}else if(step===4&&chosen&&logo)setStep(5);else if(step===5&&chosen&&logo&&validateFranchiseDraft(draft).length===0)setStep(6);};
 return <main className="dfm-account dfm-franchise-identity"><header><button type="button" onClick={onExit}>← DFM Dashboard</button><span>FRANCHISE / REGISTRATION</span></header><section className="dfm-account-card"><h1>Franchise identity</h1>
 {lookup.status==="loading"&&<p role="status">Checking your existing franchise…</p>}
 {lookup.status==="error"&&<><p role="alert">Ownership could not be verified. Creation is blocked.</p><button type="button" onClick={()=>setRevision(n=>n+1)}>Retry ownership check</button></>}
 {lookup.status==="owned"&&<><h2>{lookup.record.primary_name} {lookup.record.secondary_name}</h2><p>Existing franchise verified</p><button type="button" aria-expanded={showInitials} onClick={()=>setShowInitials(v=>!v)}>{showInitials?"Hide initials":"Show initials"}</button>{showInitials&&<p>Initials: {franchiseInitials(lookup.record.primary_name,lookup.record.secondary_name)||"Unavailable"}</p>}<p>Existing identity is preserved. No layout is assigned or changed here.</p><button type="button" onClick={onEnterHQ}>Open Franchise HQ preview</button></>}
 {lookup.status==="empty"&&<><p>Verified account · Step {step} of 6</p><ol className="dfm-registration-steps" aria-label="Registration progress">{["Account","Region","Identity","Precinct","Review","Establish"].map((label,i)=><li key={label} aria-current={step===i+1?"step":undefined}>{i+1}. {label}</li>)}</ol>
 {step===2&&<><h2>Step 2 — Geographical region</h2><label>Region<select value={regionChosen?draft.region:""} onChange={e=>{const region=REGIONS.find(v=>v===e.target.value);if(region){setDraft(old=>({...old,region}));setRegionChosen(true);}else setRegionChosen(false);setPrecinct(null);}}><option value="">Select a region</option>{REGIONS.map(region=><option key={region}>{region}</option>)}</select></label></>}
 {step===3&&<><h2>Step 3 — Franchise identity</h2><h3>3.1 — Franchise name</h3><label>Primary name / location<input required minLength={2} maxLength={40} value={draft.primary_name} onChange={e=>changeIdentity({primary_name:e.target.value})}/></label><label>Secondary name / mascot<input required minLength={2} maxLength={40} value={draft.secondary_name} onChange={e=>changeIdentity({secondary_name:e.target.value})}/></label><h3>3.2 — Colours</h3><FranchiseColourStudio palette={draft} onChange={changeIdentity} disabled={false}/><FranchiseLogoPreview draft={draft} selected={logo} onSelect={value=>{setLogo(value||null);setPrecinct(null);}}/></>}
 {step===4&&logo&&<PrecinctSelection draft={draft} logo={logo} value={precinct} onChange={setPrecinct}/>}
 {step===5&&logo&&chosen&&<><h2>Step 5 — Review your franchise</h2><p>{draft.region} · {chosen.id} — {chosen.name}</p><PrecinctConceptPreview concept={chosen} draft={draft} logo={logo}/><p>Grassroots Club preview. No funds, facilities, staff or assets allocated.</p></>}
 {step===6&&<><h2>Step 6 — Establish franchise</h2><p role="status">Creation is blocked pending approved 3D masterplans, secure layout persistence, logo publication and starter allocation. No franchise record has been created.</p><button type="button" disabled>Establish franchise — release pending</button></>}
 {message&&<p role="alert">{message}</p>}<nav aria-label="Registration navigation">{step>2&&<button type="button" onClick={()=>{setStep((step-1) as Step);setMessage("");}}>Back</button>}{step<6&&<button type="button" disabled={step===2&&!regionChosen||step===4&&!chosen} onClick={advance}>{step===5?"Continue to establishment review":"Continue"}</button>}</nav></>}
 </section></main>;
}
