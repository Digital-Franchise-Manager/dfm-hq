import { useMemo, useState } from "react";
import "./FranchiseDevelopment.css";

type ClubRank = "Grassroots Club" | "Community Club" | "District Club" | "Regional Club" | "State Club" | "National Club" | "International Club" | "Elite Club";
type AssetRank = "Local" | "District" | "Regional" | "State" | "National" | "International" | "Elite";
type Region = "Metro CBD" | "Inner Urban" | "Suburban" | "Coastal" | "Regional" | "Rural" | "Remote";
type CarparkMethod = "Surface" | "Above-ground multi-storey" | "Underground";

const clubRanks: ClubRank[] = ["Grassroots Club","Community Club","District Club","Regional Club","State Club","National Club","International Club","Elite Club"];
const assetRanks: AssetRank[] = ["Local","District","Regional","State","National","International","Elite"];
const staffRanks = ["Local","District","Regional","State","National","International","Elite"] as const;
const maxAssetRankByClub = [1,2,3,4,5,6,6,6];
const staffUnlockByClub = [0,1,2,3,4,5,6,6];
const advisors = [
  ["Franchise Owner","Final authority; approves major spending, recruitment, construction, asset purchases and strategic decisions."],
  ["Administration","Coordinates reports, records, notifications, deadlines, objectives and weekly management briefings."],
  ["Financial Advisor","Advises on income, expenditure, wages, CAPEX, OPEX, maintenance, forecasts and asset investment."],
  ["Head of Performance & Standards","Coordinates coaching, recruitment, medical, high-performance, player availability and sporting standards."],
  ["Head of Club Development","Leads stadiums, facilities, precinct construction, asset upgrades, maintenance planning and the masterplan."],
  ["Head of Operations & Logistics","Coordinates transport, buses, vehicles, fuel, equipment, uniforms, accommodation and match-day logistics."],
  ["Head of Community & Commercial Operations","Leads supporters, memberships, sponsorship, merchandise, ticketing, marketing, hospitality and community engagement."]
] as const;
const staffCapabilities = [
  "Basic tasks, practical reporting and volunteer support",
  "Team coordination and routine departmental administration",
  "Department management and operational supervision",
  "Advanced planning, analysis and specialist coordination",
  "Strategic management and complex financial or operational advice",
  "International specialist knowledge and advanced strategy",
  "Elite-level expertise, executive intelligence and high-confidence decision support"
];
const regions: Region[] = ["Metro CBD","Inner Urban","Suburban","Coastal","Regional","Rural","Remote"];
const regionalFactors: Record<Region,{general:number;specialist:number;construction:number;maintenance:number;freight:number;duration:number}> = {
  "Metro CBD":{general:1.15,specialist:1.20,construction:1.30,maintenance:1.20,freight:1.00,duration:1.35},
  "Inner Urban":{general:1.10,specialist:1.12,construction:1.15,maintenance:1.10,freight:1.00,duration:1.20},
  "Suburban":{general:1.00,specialist:1.00,construction:1.00,maintenance:1.00,freight:1.00,duration:1.00},
  "Coastal":{general:1.02,specialist:1.05,construction:1.10,maintenance:1.18,freight:1.02,duration:0.95},
  "Regional":{general:0.97,specialist:1.02,construction:1.05,maintenance:1.05,freight:1.08,duration:0.90},
  "Rural":{general:0.95,specialist:1.05,construction:1.15,maintenance:1.12,freight:1.18,duration:0.85},
  "Remote":{general:1.05,specialist:1.25,construction:1.40,maintenance:1.35,freight:1.45,duration:0.80}
};
const assetNames = ["Playing fields & stadium","Clubhouse & canteen","Training & academy","Gym & high performance","Medical & recovery","Hospitality / Leagues Club","Hotel & accommodation","Merchandise store","Carpark","Transport fleet","Administration / Franchise HQ","Residential apartments"];
const carparkFactors: Record<CarparkMethod,number> = { "Surface":0.72,"Above-ground multi-storey":1.12,"Underground":1.85 };
const money = (n:number) => new Intl.NumberFormat("en-AU",{style:"currency",currency:"AUD",maximumFractionDigits:0}).format(n);
const pct = (n:number) => `${Math.round(n*100)}%`;

export default function FranchiseDevelopment({ onBack }: { onBack: () => void }) {
  const [section,setSection] = useState("Executive");
  const [clubRank,setClubRank] = useState<ClubRank>("Grassroots Club");
  const [region,setRegion] = useState<Region>("Suburban");
  const [assetRank,setAssetRank] = useState<AssetRank>("Local");
  const [assetName,setAssetName] = useState("Carpark");
  const [carparkMethod,setCarparkMethod] = useState<CarparkMethod>("Surface");
  const [capacity,setCapacity] = useState(120);
  const [floors,setFloors] = useState(1);
  const [baseConstruction,setBaseConstruction] = useState(1800000);
  const [baseSalary,setBaseSalary] = useState(85000);
  const [staffType,setStaffType] = useState<"General"|"Specialist">("General");
  const [showBrief,setShowBrief] = useState(false);
  const clubIndex = clubRanks.indexOf(clubRank);
  const maxRank = maxAssetRankByClub[clubIndex];
  const unlockedStaff = staffUnlockByClub[clubIndex];
  const factors = regionalFactors[region];
  const costEstimate = useMemo(()=>{
    const capacityFactor = Math.max(.65,capacity/120);
    const floorFactor = carparkMethod === "Surface" ? 1 : 1 + Math.max(0,floors-1)*.22;
    const undergroundRockRisk = carparkMethod === "Underground" ? (region === "Metro CBD" ? 1.22 : region === "Remote" ? 1.08 : 1.12) : 1;
    const cost = baseConstruction*capacityFactor*carparkFactors[carparkMethod]*factors.construction*factors.freight*floorFactor*undergroundRockRisk;
    return {cost,annualMaintenance:cost*(carparkMethod==="Underground"?.045:.025)*factors.maintenance,capacity};
  },[baseConstruction,capacity,carparkMethod,factors,floors,region]);
  const wage = baseSalary*(staffType==="General"?factors.general:factors.specialist);
  const chosenRankIndex = assetRanks.indexOf(assetRank);
  const canUpgrade = chosenRankIndex <= maxRank;
  const setSafeRank = (next:AssetRank) => { if(assetRanks.indexOf(next)<=maxRank)setAssetRank(next); };
  const nav = ["Executive","Staff & Recruitment","Club Progression","Asset Portfolio","Precinct Planning","Carpark Development","Regional Economics","Financial Management"];
  return <main className="fd-shell">
    <header className="fd-header"><button onClick={onBack}>← DFM HQ</button><div><small>DFM / FRANCHISE HQ</small><strong>CLUB DEVELOPMENT & MANAGEMENT</strong></div><span>DESIGN FOUNDATION</span></header>
    <div className="fd-layout">
      <aside className="fd-nav"><p>FRANCHISE MANAGEMENT</p>{nav.map(item=><button key={item} className={section===item?"active":""} onClick={()=>setSection(item)}>{item}</button>)}<div className="fd-nav-foot">OWNER APPROVAL REQUIRED<br/><b>NO LIVE ACCOUNT DATA</b></div></aside>
      <section className="fd-main">
        <div className="fd-breadcrumb">DFM HQ / FRANCHISE HQ / {section.toUpperCase()}</div>
        {section==="Executive" && <>
          <Heading eyebrow="FRANCHISE GOVERNANCE" title="EXECUTIVE STRUCTURE" text="Seven defined positions govern the franchise. Specialist heads report through Administration; the Franchise Owner retains final approval authority."/>
          <div className="fd-owner"><span>01 / FINAL AUTHORITY</span><strong>FRANCHISE OWNER</strong><p>Owns the franchise and makes final decisions on major expenditure, recruitment, construction, development and strategy.</p></div>
          <div className="fd-report-line">CENTRAL COORDINATION & REPORTING</div>
          <div className="fd-admin"><span>02 / CENTRAL COORDINATION</span><strong>ADMINISTRATION</strong><p>Receives and consolidates advisor reports, maintains records, tracks deadlines and decisions, sends reminders, and prepares weekly management briefings. Urgent matters are escalated immediately.</p></div>
          <div className="fd-advisor-grid">{advisors.slice(2).map(([name,description],i)=><article key={name}><small>0{i+3} / SPECIALIST HEAD</small><h3>{name}</h3><p>{description}</p></article>)}</div>
          <div className="fd-note"><b>DESIGN ADVISORY OFFICER</b><p>A specialist employee within Head of Club Development's operation, not an eighth executive seat. Works with the Financial Advisor to assess land, precinct layouts, building footprints, access, design options and development feasibility.</p></div>
        </>}
        {section==="Staff & Recruitment" && <>
          <Heading eyebrow="WORKFORCE / PROFESSIONAL LEVELS" title="STAFF & RECRUITMENT" text="Professional level determines capability and wage expectations. Level 1 is volunteer-only; District and above are paid employment levels."/>
          <div className="fd-control-row"><label>Current club rank<select value={clubRank} onChange={e=>setClubRank(e.target.value as ClubRank)}>{clubRanks.map(r=><option key={r}>{r}</option>)}</select></label><label>Regional labour market<select value={region} onChange={e=>setRegion(e.target.value as Region)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label></div>
          <div className="fd-level-list">{staffRanks.map((rank,i)=><article key={rank} className={i<=unlockedStaff?"unlocked":"locked"}><span>LEVEL 0{i+1}</span><div><h3>{rank}</h3><p>{staffCapabilities[i]}</p></div><b>{i===0?"VOLUNTEER":i<=unlockedStaff?"RECRUITMENT UNLOCKED":"LOCKED"}</b></article>)}</div>
          <div className="fd-note"><b>STAFF PROFILE REQUIREMENTS</b><p>Track qualifications, experience, specialist attributes, leadership, reliability, reputation, morale, availability, contract, wages, performance and career potential. Professional level and current performance rating remain separate measurements. Promotion does not automatically occur.</p></div>
          <div className="fd-note"><b>DESIGN ADVISORY OFFICER</b><p>Recruitable as a specialist within Club Development, with an independent professional level, qualifications, salary, attributes and performance profile.</p></div>
        </>}
        {section==="Club Progression" && <>
          <Heading eyebrow="ORGANISATIONAL DEVELOPMENT" title="EIGHT CLUB RANKS" text="Club rank measures overall organisational development. It is independent of geography, employee professional level and individual asset rank."/>
          <div className="fd-control-row"><label>Preview club rank<select value={clubRank} onChange={e=>setClubRank(e.target.value as ClubRank)}>{clubRanks.map(r=><option key={r}>{r}</option>)}</select></label></div>
          <div className="fd-rank-list">{clubRanks.map((rank,i)=><article key={rank} className={i===clubIndex?"current":i<clubIndex?"passed":""}><span>0{i+1}</span><div><h3>{rank}</h3><p>{["Community-based volunteer club and grassroots facilities.","First paid employees and improved community facilities.","Expanded sporting infrastructure and growing operations.","Professional facilities, transport and hospitality capability.","Multiple revenue streams, professional staffing, academy and medical services.","Major infrastructure and commercial operations.","Advanced professional capabilities and international opportunities.","Comprehensive elite professional organisation."][i]}</p></div>{i===clubIndex&&<b>CURRENT</b>}</article>)}</div>
          <div className="fd-note"><b>PROMOTION ASSESSMENT</b><p>Sporting performance, infrastructure, commercial performance, financial health, staffing and community standing. Promotion requires a minimum development score plus mandatory conditions. Numeric thresholds remain configurable and are not fabricated in this preview.</p></div>
        </>}
        {section==="Asset Portfolio" && <>
          <Heading eyebrow="PROPERTY / FACILITIES / COMMERCIAL" title="INDEPENDENT ASSET RANKS" text="Every asset has its own upgrade path. A club's rank sets the maximum eligible asset tier; assets never upgrade automatically when the club progresses."/>
          <div className="fd-control-row"><label>Club rank<select value={clubRank} onChange={e=>setClubRank(e.target.value as ClubRank)}>{clubRanks.map(r=><option key={r}>{r}</option>)}</select></label><label>Asset<select value={assetName} onChange={e=>setAssetName(e.target.value)}>{assetNames.map(a=><option key={a}>{a}</option>)}</select></label><label>Asset rank<select value={assetRank} onChange={e=>setSafeRank(e.target.value as AssetRank)}>{assetRanks.map((r,i)=><option key={r} value={r} disabled={i>maxRank}>{r}{i>maxRank?" — locked":""}</option>)}</select></label></div>
          <div className="fd-ceiling"><div><small>CLUB DEVELOPMENT CEILING</small><strong>{assetRanks[maxRank]}</strong></div><div><small>SELECTED ASSET RANK</small><strong>{assetRank}</strong></div><span>{canUpgrade?"ELIGIBLE WITH CONDITIONS":"RANK LOCKED"}</span></div>
          <div className="fd-rank-track">{assetRanks.map((r,i)=><div key={r} className={i<=maxRank?"available":"unavailable"}><span>0{i+1}</span><b>{r}</b></div>)}</div>
          <div className="fd-note"><b>UPGRADE CONDITIONS</b><p>Club rank eligibility, available funds, land suitability, capacity, utilities, staffing, safety, planning and asset-specific supporting infrastructure must all be satisfied. Existing assets remain at their current rank until the owner approves and funds an upgrade.</p></div>
        </>}
        {section==="Precinct Planning" && <>
          <Heading eyebrow="HEAD OF CLUB DEVELOPMENT / SITE DESIGN" title="INTEGRATED PRECINCT PLANNING" text="The Design Advisory Officer assesses actual site conditions and proposes practical, visually integrated building placements. Empty land is not a reason to place an unsuitable building."/>
          <div className="fd-planning-grid">{["Land dimensions & footprint","Vehicle and service access","Pedestrian circulation","Emergency vehicle access","Parking and loading","Utilities and infrastructure","Building spacing & orientation","Landscape and sightlines","Existing asset impacts","Future expansion & masterplan"].map((x,i)=><article key={x}><span>0{i+1}</span><b>{x}</b></article>)}</div>
          <div className="fd-process"><h3>PROPERTY DEVELOPMENT APPROVAL WORKFLOW</h3><ol><li>Financial Advisor identifies the opportunity and prepares a preliminary investment assessment.</li><li>Design Advisory Officer inspects the precinct and identifies genuinely viable locations.</li><li>Design Advisory Officer prepares practical placement and design options, with footprints, access, costs and expansion impacts.</li><li>Financial Advisor compares the financial viability of the options.</li><li>Administration consolidates the proposal and sends it to the Franchise Owner.</li><li>Owner approves one option, requests changes or rejects all options.</li><li>Head of Club Development coordinates delivery only after approval.</li></ol></div>
          <div className="fd-note"><b>MANDATORY BUILDER VALIDATION</b><p>Reject overlapping buildings, boundary violations, blocked emergency access, obstructed roads or walkways, infrastructure conflicts, invalid orientation, missing required services and unapproved asset removal.</p></div>
        </>}
        {section==="Carpark Development" && <>
          <Heading eyebrow="ASSET DEVELOPMENT / SITE ENGINEERING" title="CARPARK CONSTRUCTION" text="Carpark rank describes capability and quality, not storey count. Construction method adapts to land availability, geology, capacity, location and site constraints."/>
          <div className="fd-control-row"><label>Regional location<select value={region} onChange={e=>setRegion(e.target.value as Region)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label><label>Construction method<select value={carparkMethod} onChange={e=>setCarparkMethod(e.target.value as CarparkMethod)}>{Object.keys(carparkFactors).map(m=><option key={m}>{m}</option>)}</select></label><label>Parking capacity<select value={capacity} onChange={e=>setCapacity(Number(e.target.value))}>{[60,120,240,480,720,960].map(n=><option key={n} value={n}>{n} spaces</option>)}</select></label><label>Levels / storeys<select value={floors} onChange={e=>setFloors(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>{n} {n===1?"level":"levels"}</option>)}</select></label></div>
          <div className="fd-carpark-grid"><article><small>ESTIMATED CONSTRUCTION COST</small><strong>{money(costEstimate.cost)}</strong><p>Illustrative model output only; not a supplier quote.</p></article><article><small>ANNUAL MAINTENANCE MODEL</small><strong>{money(costEstimate.annualMaintenance)}</strong><p>Indicative recurring maintenance allowance.</p></article></div>
          <div className="fd-methods">{(["Surface","Above-ground multi-storey","Underground"] as CarparkMethod[]).map(method=><article key={method} className={carparkMethod===method?"selected":""}><h3>{method}</h3><p>{method==="Surface"?"Land preparation, levelling, drainage, pavement, markings, lighting and landscaping.":method==="Above-ground multi-storey"?"Structural concrete or steel decks, ramps, vehicle circulation, lifts, lighting, access control and fire systems.":"Excavation, possible rock removal, retaining structures, waterproofing, groundwater management, ventilation, fire systems and basement access."}</p></article>)}</div>
          <div className="fd-note"><b>LOCATION-SPECIFIC DESIGN LOGIC</b><p>Metro CBD may have no practical surface-land option and may require expensive underground excavation or constrained vertical construction. Remote locations may have room for a large three- or four-level above-ground facility, avoiding rock excavation. Remote freight, contractors, materials and mobilisation still add costs. The Design Advisory Officer must assess geology, groundwater, access, land and safety before recommending a method.</p></div>
        </>}
        {section==="Regional Economics" && <>
          <Heading eyebrow="GEOGRAPHICAL COST MODEL" title="REGIONAL ECONOMIC CONDITIONS" text="Costs are calculated where each employee, asset or operation is located. A regional franchise operating a Sydney CBD hotel still incurs CBD-related costs for that asset."/>
          <div className="fd-control-row"><label>Selected region<select value={region} onChange={e=>setRegion(e.target.value as Region)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label><label>Employee category<select value={staffType} onChange={e=>setStaffType(e.target.value as "General"|"Specialist")}><option>General</option><option>Specialist</option></select></label><label>Base annual salary<select value={baseSalary} onChange={e=>setBaseSalary(Number(e.target.value))}>{[55000,65000,75000,85000,100000,125000,150000,200000].map(n=><option key={n} value={n}>{money(n)}</option>)}</select></label></div>
          <div className="fd-carpark-grid"><article><small>ILLUSTRATIVE ADJUSTED SALARY</small><strong>{money(wage)}</strong><p>Base salary × {staffType.toLowerCase()} wage multiplier ({factors[staffType==="General"?"general":"specialist"].toFixed(2)}).</p></article><article><small>RECRUITMENT CONTEXT</small><strong>{region==="Remote"||region==="Rural"?"HARDER TO SOURCE":"LOCAL MARKET"}</strong><p>Specialist availability, relocation, accommodation and travel allowances may apply.</p></article></div>
          <div className="fd-table-wrap"><table><thead><tr><th>Location</th><th>General wages</th><th>Specialist wages</th><th>Construction</th><th>Maintenance</th><th>Freight</th><th>Duration</th></tr></thead><tbody>{regions.map(r=><tr key={r} className={r===region?"chosen":""}><td>{r}</td><td>{regionalFactors[r].general.toFixed(2)}×</td><td>{regionalFactors[r].specialist.toFixed(2)}×</td><td>{regionalFactors[r].construction.toFixed(2)}×</td><td>{regionalFactors[r].maintenance.toFixed(2)}×</td><td>{regionalFactors[r].freight.toFixed(2)}×</td><td>{regionalFactors[r].duration.toFixed(2)}×</td></tr>)}</tbody></table></div>
          <div className="fd-note"><b>MODEL STATUS</b><p>These are configurable game-balancing assumptions, not verified real-world wage or construction indices. Asset-specific factors such as coastal corrosion, remote freight and specialist workforce scarcity are applied separately.</p></div>
        </>}
        {section==="Financial Management" && <>
          <Heading eyebrow="FINANCIAL ADVISOR / TREASURY" title="FRANCHISE FINANCIAL MODEL" text="Track capital expenditure, operating expenditure, maintenance, revenue, depreciation and asset value without mixing the franchise treasury with the separate player Roster Fund."/>
          <div className="fd-finance-grid">{[["CAPEX","Acquisition, construction and upgrades"],["OPEX","Wages, utilities, insurance, stock and operations"],["MAINTENANCE","Repairs, servicing and asset preservation"],["REVENUE","Ticketing, memberships, hospitality, accommodation, merchandise and other owned businesses"],["DEPRECIATION","Asset value reduction over useful life"],["RESALE VALUE","Estimated recoverable asset value"]].map(([name,desc])=><article key={name}><b>{name}</b><p>{desc}</p></article>)}</div>
          <div className="fd-note"><b>ROSTER FUND SEPARATION</b><p>The $9,400,000 Classic squad Roster Fund is allocated to the 21-player squad and cannot fund construction or ordinary franchise operations. Only the agreed end-of-season player-market profit transfer moves to franchise funds.</p></div>
          <div className="fd-note"><b>CONSTRUCTION WORKFORCE ECONOMIC STIMULUS</b><p>Visiting workers may generate gross revenue for franchise-owned accommodation, restaurants, Leagues Clubs, gaming operations and merchandise. Record actual captured revenue separately from construction costs, deduct the associated operating costs, and calculate net contribution. Never assume all worker spending is captured or that revenue guarantees project recovery. Gaming revenue is ledger-only; no pokies are displayed in the game.</p></div>
        </>}
        <div className="fd-footer-note">DFM DESIGN IMPLEMENTATION · LOCAL PREVIEW STATE ONLY · LIVE JARVIS DATA AND PRODUCTION AUTHORITY NOT CONNECTED</div>
      </section>
    </div>
  </main>;
}
function Heading({eyebrow,title,text}:{eyebrow:string;title:string;text:string}) { return <div className="fd-heading"><small>{eyebrow}</small><h1>{title}</h1><p>{text}</p></div>; }
