import {useState} from "react";
import {COLOUR_ROLES,FRANCHISE_COLOURS,COLOUR_FAMILIES,SPORTING_PALETTES,isHexColour,normaliseHexColour,colourContrast,readableInk,type ColourRole,type FranchisePalette} from "../../dfm/franchise-hq/colour-studio";
type Props={palette:FranchisePalette;onChange:(palette:FranchisePalette)=>void;disabled:boolean};
export default function FranchiseColourStudio({palette,onChange,disabled}:Props){
 const [role,setRole]=useState<ColourRole>("primary_colour");
 const [family,setFamily]=useState<string>("DFM catalogue");
 const [custom,setCustom]=useState("");
 const [search,setSearch]=useState("");
 const [notice,setNotice]=useState("");
 const selected=COLOUR_ROLES.find(item=>item.key===role)!;
 const colours=family==="DFM catalogue"?FRANCHISE_COLOURS:COLOUR_FAMILIES.find(item=>item.label===family)?.colours??FRANCHISE_COLOURS;
 const visibleColours=colours.filter(colour=>(colour.name+" "+colour.hex).toLowerCase().includes(search.trim().toLowerCase()));
 const active=palette[role];
 const choose=(hex:string)=>{if(disabled)return;onChange({...palette,[role]:hex});setCustom("");setNotice("");};
 const applyCustom=()=>{const hex=normaliseHexColour(custom);if(hex)choose(hex);else setNotice("Enter six hexadecimal digits, with or without #.");};
 const valid=isHexColour(palette.primary_colour)&&isHexColour(palette.secondary_colour);
 const contrast=valid?colourContrast(palette.primary_colour,palette.secondary_colour):null;
 return <fieldset className="dfm-colour-studio" disabled={disabled}>
   <legend>Franchise colour studio</legend>
   <p>Choose from the DFM catalogue, expanded colour families, sporting presets or custom HEX colours. All four roles are independently configurable.</p>
   <details><summary>Ready-made sporting palettes ({SPORTING_PALETTES.length})</summary>
     <div className="dfm-preset-grid">{SPORTING_PALETTES.map(preset=><button type="button" className="dfm-preset" key={preset.name} onClick={()=>{onChange({...preset.colours});setCustom("");setNotice("");}}>
       <span className="dfm-preset-strip">{Object.values(preset.colours).filter(Boolean).map((hex,i)=><span key={i} style={{backgroundColor:hex}}/>)}</span><span>{preset.name}</span>
     </button>)}</div>
   </details>
   <div className="dfm-role-grid" aria-label="Colour to customise">{COLOUR_ROLES.map(item=><button type="button" key={item.key} aria-pressed={role===item.key} onClick={()=>{setRole(item.key);setCustom("");setNotice("");}}>
     <span className="dfm-role-chip" style={isHexColour(palette[item.key])?{backgroundColor:palette[item.key]}:{}}/>
     <strong>{item.label}</strong><small>{FRANCHISE_COLOURS.find(colour=>colour.hex===palette[item.key].toUpperCase())?.name||palette[item.key]||"Not selected"}{item.optional?" · optional":""}</small>
   </button>)}</div>
   <label>Colour catalogue<select value={family} onChange={e=>{setFamily(e.target.value);setSearch("");}}><option value="DFM catalogue">DFM catalogue ({FRANCHISE_COLOURS.length} colours)</option><optgroup label="Expanded colour families">{COLOUR_FAMILIES.map(item=><option key={item.label}>{item.label}</option>)}</optgroup></select></label>
   <label>Find a colour<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name or HEX"/></label>
   {visibleColours.length===0&&<p role="status">No matching colours in this catalogue.</p>}
   <div className="dfm-swatch-grid" aria-label={selected.label+" colour choices"}>{visibleColours.map(colour=><button type="button" className="dfm-swatch" key={colour.hex} aria-label={colour.name+" "+colour.hex} aria-pressed={active.toUpperCase()===colour.hex} onClick={()=>choose(colour.hex)}>
     <span style={{backgroundColor:colour.hex,color:readableInk(colour.hex)}}>{active.toUpperCase()===colour.hex?"✓":""}</span><small>{colour.name}</small>
   </button>)}</div>
   <div className="dfm-custom-colour"><label>Custom colour<input type="color" value={isHexColour(active)?active:"#FFFFFF"} onChange={e=>choose(e.target.value.toUpperCase())}/></label><label>Custom HEX<input value={custom} placeholder={active||"#RRGGBB"} maxLength={7} autoComplete="off" onChange={e=>setCustom(e.target.value)} /></label><button type="button" onClick={applyCustom}>Apply HEX</button></div>
   {selected.optional&&<button type="button" onClick={()=>choose("")}>Remove {selected.label.toLowerCase()} colour</button>}
   {notice&&<p role="status">{notice}</p>}
   {valid&&<div className="dfm-kit-preview" aria-label="Illustrative jersey colour preview">
     <svg viewBox="0 0 220 152" role="img" aria-label="Primary jersey with secondary trim and optional details">
       <path d="M78 16L46 23 12 49 37 81 57 68 57 140H163V68L183 81 208 49 174 23 142 16 130 32H90Z" fill={palette.primary_colour} stroke={readableInk(palette.primary_colour)} strokeWidth="1.5"/>
       <path d="M78 16L90 32H130L142 16 132 42H88Z M12 49L37 81 43 74 19 43Z M208 49L183 81 177 74 201 43Z" fill={palette.secondary_colour}/>
       <path d="M57 70H163V87H57Z" fill={palette.secondary_colour}/>
       {isHexColour(palette.tertiary_colour)&&<path d="M57 88H163V101H57Z" fill={palette.tertiary_colour}/>}
       {isHexColour(palette.accent_colour)&&<path d="M57 102H163V107H57Z" fill={palette.accent_colour}/>}
     </svg><small>Illustrative home jersey · Not a saved uniform</small>
   </div>}
   {contrast!==null&&<p className="dfm-contrast-note" role="status">Primary / secondary contrast: {contrast.toFixed(2)}:1. {contrast<3?"Low contrast — consider a lighter or darker supporting colour.":"Use accessible foreground colours for text and controls."} This is a branding advisory, not an accessibility certification.</p>}
 </fieldset>;
}
