import { useEffect,useRef,useState,type FormEvent } from "react";
import { REGIONS } from "../../dfm/franchise-hq/development-model";
import { initialFranchiseDraft,validateFranchiseDraft,franchiseInitials,type FranchiseDraft } from "../../dfm/franchise-hq/identity-policy";
import { createFranchise,franchiseCreationEnabled,readOwnedFranchise,type OwnedFranchise } from "../../dfm/franchise-hq/identity-service";
import "./AccountWorkspace.css";
import "./FranchiseIdentity.css";

type Props={userId:string;onExit:()=>void;onEnterHQ:()=>void};
type Lookup={status:"loading"|"error"|"empty"}|{status:"owned";record:OwnedFranchise};
export default function FranchiseIdentity({userId,onExit,onEnterHQ}:Props){
 const [draft,setDraft]=useState<FranchiseDraft>(initialFranchiseDraft);
 const [lookup,setLookup]=useState<Lookup>({status:"loading"});
 const [revision,setRevision]=useState(0);
 const [busy,setBusy]=useState(false);
 const [showInitials,setShowInitials]=useState(false);
 const [message,setMessage]=useState("");
 const active=useRef<AbortController|null>(null);
 const inFlight=useRef(false);
 useEffect(()=>{
   const controller=new AbortController();
   setLookup({status:"loading"});
   readOwnedFranchise(userId,controller.signal).then(record=>{
     if(!controller.signal.aborted)setLookup(record?{status:"owned",record}:{status:"empty"});
   }).catch(()=>{if(!controller.signal.aborted)setLookup({status:"error"});});
   return ()=>controller.abort();
 },[userId,revision]);
 useEffect(()=>()=>active.current?.abort(),[]);
 const update=<K extends keyof FranchiseDraft>(key:K,value:FranchiseDraft[K])=>setDraft(old=>({...old,[key]:value}));
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
   event.preventDefault();
   if(inFlight.current || lookup.status!=="empty" || !franchiseCreationEnabled)return;
   const errors=validateFranchiseDraft(draft);
   if(errors.length){setMessage(errors.join(" "));return;}
   const controller=new AbortController();active.current=controller;inFlight.current=true;setBusy(true);setMessage("");
   try{
     const result=await createFranchise(userId,draft,controller.signal);
     if(controller.signal.aborted)return;
     setMessage(result.created?"Creation accepted. Verifying saved record…":"An existing franchise was found. Its identity has not been overwritten.");
     setRevision(n=>n+1);
   }catch{
     if(!controller.signal.aborted){setMessage("Creation could not be confirmed. Checking ownership before another attempt.");setRevision(n=>n+1);}
   }finally{inFlight.current=false;if(!controller.signal.aborted)setBusy(false);}
 };
 const letters=franchiseInitials(draft.primary_name,draft.secondary_name);
 return <main className="dfm-account dfm-franchise-identity">
   <header><button type="button" onClick={onExit} disabled={busy}>← DFM Dashboard</button><span>FRANCHISE / IDENTITY</span></header>
   <section className="dfm-account-card">
     <h1>Franchise identity</h1>
     {lookup.status==="loading"&&<p role="status">Checking your existing franchise…</p>}
     {lookup.status==="error"&&<><p role="alert">Ownership could not be verified. Creation is blocked.</p><button type="button" onClick={()=>setRevision(n=>n+1)}>Retry ownership check</button></>}
     {lookup.status==="owned"?<>
       <h2>{lookup.record.primary_name} {lookup.record.secondary_name}</h2><p>Existing franchise verified</p>
       <button type="button" aria-expanded={showInitials} onClick={()=>setShowInitials(value=>!value)}>{showInitials?"Hide initials":"Show initials"}</button>
       {showInitials&&<p>Initials: {franchiseInitials(lookup.record.primary_name,lookup.record.secondary_name)||"Unavailable"}</p>}
       <p>Identity is preserved. Editing, regeneration, stadium allocation and finance services are not connected.</p>
       <button type="button" onClick={onEnterHQ}>Open Franchise HQ preview</button>
     </>:<form onSubmit={submit}>
       <p>Create a fictional sporting club. One franchise per account; no existing identity can be overwritten.</p>
       <div className="dfm-identity-badge" style={{background:draft.primary_colour,borderColor:draft.secondary_colour,color:draft.secondary_colour}} aria-label={showInitials?"Local initials preview":"Local colour preview"}>{showInitials?letters||"—":""}</div>
       <p className="dfm-identity-name">{draft.primary_name||"Club location"} {draft.secondary_name||"Club name"}</p>
       <label>Primary name / location<input required minLength={2} maxLength={40} value={draft.primary_name} onChange={e=>update("primary_name",e.target.value)} /></label>
       <label>Secondary name / mascot<input required minLength={2} maxLength={40} value={draft.secondary_name} onChange={e=>update("secondary_name",e.target.value)} /></label>
       <button type="button" aria-expanded={showInitials} onClick={()=>setShowInitials(value=>!value)}>{showInitials?"Hide initials":"Show initials"}</button>
       {showInitials&&<p>Initials: {letters||"Enter both franchise names"}.</p>}
       <label>Region<select value={draft.region} onChange={e=>{const region=REGIONS.find(value=>value===e.target.value);if(region)update("region",region);}}>{REGIONS.map(region=><option key={region}>{region}</option>)}</select></label>
       <div className="dfm-identity-colours">{(["primary_colour","secondary_colour"] as const).map(key=><label key={key}>{key==="primary_colour"?"Primary colour":"Secondary colour"}<input type="color" value={draft[key]} onChange={e=>update(key,e.target.value)}/></label>)}</div>
       {(["tertiary_colour","accent_colour"] as const).map(key=><label key={key}>{key==="tertiary_colour"?"Optional tertiary colour":"Optional accent colour"}<input placeholder="#RRGGBB" maxLength={7} value={draft[key]} onChange={e=>update(key,e.target.value)}/></label>)}
       <p>Colour preview; initials are optional to display. The initial saved logo references use a neutral DFM placeholder until verified identity artwork is available. No wallet or stadium assets are allocated.</p>
       {!franchiseCreationEnabled&&<p role="status">Creation is disabled in this build pending database and release approval. Preview your identity without saving.</p>}
       <button type="submit" disabled={busy||lookup.status!=="empty"||!franchiseCreationEnabled}>{busy?"Verifying…":"Create franchise"}</button>
     </form>}
     {message&&<p role="status">{message}</p>}
   </section>
 </main>;
}
