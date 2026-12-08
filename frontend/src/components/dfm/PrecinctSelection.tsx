import {precinctsForRegion,type PrecinctConcept} from "../../dfm/franchise-hq/precinct-catalogue";
import type {FranchiseDraft} from "../../dfm/franchise-hq/identity-policy";
export function PrecinctConceptPreview({concept,draft,logo}:{concept:PrecinctConcept;draft:FranchiseDraft;logo:string}){
 const side=concept.scheme===1, north=concept.scheme===0;
 const fx=side?88:30,fy=north?65:20,fw=side?156:210,fh=92;
 const buildings=side?[[12,15,60,35],[12,62,60,35],[12,109,60,30]]:north?[[12,12,70,28],[94,12,68,28],[174,12,48,28]]:[[12,135,70,28],[94,135,68,28],[174,135,48,28]];
 return <div className="dfm-precinct-art">
 <svg viewBox="0 0 280 180" role="img" aria-label={concept.name+" conceptual site diagram"}>
 <rect width="280" height="180" rx="6" fill={concept.region==="Remote"?"#bc916c":concept.region==="Metro CBD"?"#a4a6a0":"#8ca76e"}/>
 <path d={side?"M80 5V175H275":north?"M5 49H275V175":"M5 123H275V5"} stroke="#505b59" strokeWidth="6" fill="none"/>
 {Array.from({length:10},(_,i)=><rect key={i} x={fx+i*fw/10} y={fy} width={fw/10} height={fh} fill={i%2?"#377f43":"#469451"}/>)}
 <rect x={fx} y={fy} width={fw} height={fh} stroke="white" fill="none"/>
 {Array.from({length:9},(_,i)=><path key={i} d={"M"+(fx+(i+1)*fw/10)+" "+fy+" v"+fh} stroke="white" strokeWidth=".7"/>)}
 {[fx+fw/10,fx+fw*.9].map(x=><path key={x} d={"M"+x+" "+(fy+fh/2-9)+" v18 m-5 -9 h10"} stroke="white" strokeWidth="2"/>)}
 {[[fx-4,fy-4],[fx+fw+4,fy-4],[fx-4,fy+fh+4],[fx+fw+4,fy+fh+4]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.8" fill="#fff5ca" stroke="#555"/>)}
 {buildings.map(([x,y,w,h],i)=><g key={i}><rect x={x} y={y} width={w} height={h} fill={i===0?draft.primary_colour:"#d4c8b2"} stroke={i===0?draft.secondary_colour:"#5a615b"} strokeWidth="2"/><text x={x!+w!/2} y={y!+h!/2+2} fontSize="7" textAnchor="middle" fill={i===0?"white":"#202820"}>{["CLUBHOUSE","CHANGE","SHED"][i]}</text></g>)}
 <rect x={side?96:232} y={side?139:north?12:135} width={side?105:38} height="28" fill="#505b59"/><text x={side?148:251} y={side?156:north?29:152} fontSize="7" textAnchor="middle" fill="white">30 bays</text>
 </svg>
 <div className="dfm-precinct-brand" style={{borderColor:draft.secondary_colour}}><img src={logo} alt="Selected logo preview"/><strong>{draft.primary_name} {draft.secondary_name}</strong></div></div>;
}
export default function PrecinctSelection({draft,logo,value,onChange}:{draft:FranchiseDraft;logo:string;value:string|null;onChange:(id:string)=>void}){
 return <section><h2>Step 4 — Sporting precinct</h2><p>{draft.region} · Choose one of three fixed layout concepts. No manual movement or rotation of buildings or fields.</p><p role="status">Concept diagrams only — individual 3D masterplans require approval. No allocation or saving.</p><div role="group" aria-label="Regional precinct concepts" className="dfm-precinct-options">{precinctsForRegion(draft.region).map(c=><button key={c.id} type="button" aria-pressed={value===c.id} onClick={()=>onChange(c.id)}><PrecinctConceptPreview concept={c} draft={draft} logo={logo}/><strong>{c.id} — {c.name}</strong><span>{c.description}</span><small>{value===c.id?"Selected":"Select concept"}</small></button>)}</div></section>;
}
