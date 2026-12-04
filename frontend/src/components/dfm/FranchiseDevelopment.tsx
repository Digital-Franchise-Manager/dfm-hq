import { useMemo, useState } from "react";
import "./FranchiseDevelopment.css";

import { CLUB_RANKS, ASSET_RANKS, STAFF_LEVELS, REGIONS, REGIONAL_COSTS, CARPARK_METHODS, MAX_ASSET_RANK_INDEX_BY_CLUB, STAFF_UNLOCK_INDEX_BY_CLUB, calculateCarparkCosts, calculateEmploymentCost, calculateWorkforceCommercialImpact, type ClubRank, type AssetRank, type Region, type CarparkMethod } from "../../dfm/franchise-hq/development-model";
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
const assetNames = ["Playing fields & stadium","Clubhouse & canteen","Training & academy","Gym & high performance","Medical & recovery","Hospitality / Leagues Club","Hotel & accommodation","Merchandise store","Carpark","Transport fleet","Administration / Franchise HQ","Residential apartments"];
const money = (n:number) => new Intl.NumberFormat("en-AU",{style:"currency",currency:"AUD",maximumFractionDigits:0}).format(n);

export default function FranchiseDevelopment({ onBack }: { onBack: () => void }) {
  const [section,setSection] = useState("Overview");
  const [clubRank,setClubRank] = useState<ClubRank>("Grassroots Club");
  const [region,setRegion] = useState<Region>("Suburban");
  const [assetRank,setAssetRank] = useState<AssetRank>("Local");
  const [assetName,setAssetName] = useState("Carpark");
  const [carparkMethod,setCarparkMethod] = useState<CarparkMethod>("Surface");
  const [capacity,setCapacity] = useState(120);
  const [floors,setFloors] = useState(1);
  const baseConstruction = 1800000;
  const [baseSalary,setBaseSalary] = useState(85000);
  const [staffType,setStaffType] = useState<"General"|"Specialist">("General");
  const [selectedStaffRole,setSelectedStaffRole] = useState("Design Advisory Officer");
  const [selectedStaffLevel,setSelectedStaffLevel] = useState("Local");
  const [candidateSalary,setCandidateSalary] = useState(85000);
  const [staffRoster,setStaffRoster] = useState<Array<{id:number;role:string;level:string;annualWage:number}>>([]);
  const [constructionWorkers,setConstructionWorkers] = useState(65);
  const [constructionDays,setConstructionDays] = useState(90);
  const [dailyWorkerSpend,setDailyWorkerSpend] = useState(75);
  const [captureRate,setCaptureRate] = useState(0.35);
  const [operatingCostRate,setOperatingCostRate] = useState(0.62);
  const clubIndex = CLUB_RANKS.indexOf(clubRank);
  const maxRank = MAX_ASSET_RANK_INDEX_BY_CLUB[clubIndex] ?? 1;
  const unlockedStaff = STAFF_UNLOCK_INDEX_BY_CLUB[clubIndex] ?? 0;
  const factors = REGIONAL_COSTS[region];
  const costEstimate = useMemo(()=>calculateCarparkCosts({method:carparkMethod,levels:floors as 1|2|3|4,capacity,region,assetRank,baseCost:baseConstruction}),[assetRank,baseConstruction,capacity,carparkMethod,floors,region]);
  const wage = calculateEmploymentCost(baseSalary,region,staffType);
  const candidateEligible = STAFF_LEVELS.indexOf(selectedStaffLevel as typeof STAFF_LEVELS[number])<=unlockedStaff;
  const candidateWage = selectedStaffLevel==="Local"?0:calculateEmploymentCost(candidateSalary,region,"Specialist");
  const workforceImpact = useMemo(()=>calculateWorkforceCommercialImpact({workers:constructionWorkers,days:constructionDays,averageDailySpend:dailyWorkerSpend,captureRate,operatingCostRate}),[constructionWorkers,constructionDays,dailyWorkerSpend,captureRate,operatingCostRate]);
  const chosenRankIndex = ASSET_RANKS.indexOf(assetRank);
  const canUpgrade = chosenRankIndex <= maxRank;
  const setSafeRank = (next:AssetRank) => { if(ASSET_RANKS.indexOf(next)<=maxRank)setAssetRank(next); };
  const nav = [
    { label: "Overview", target: "Overview", children: [] },
    { label: "Staff", target: "Executive", children: [
      { label: "Executive Management", target: "Executive" },
      { label: "Departments & Positions", target: "Departments & Positions" },
      { label: "Staff Directory", target: "Staff Directory" },
      { label: "Recruitment & Hiring", target: "Staff & Recruitment" },
      { label: "Professional Levels", target: "Professional Levels" },
      { label: "Contracts & Wages", target: "Contracts & Wages" },
      { label: "Staff Performance", target: "Staff Performance" }
    ] },
    { label: "Football Operations", target: "Football Department", children: [
      { label: "Football Department", target: "Football Department" },
      { label: "Coaching & Development", target: "Coaching & Development" },
      { label: "Player Roster", target: "Player Roster" },
      { label: "Recruitment & Scouting", target: "Recruitment & Scouting" },
      { label: "Medical & Welfare", target: "Medical & Welfare" },
      { label: "Performance & Analysis", target: "Performance & Analysis" },
      { label: "Selection & Team Management", target: "Selection & Team Management" }
    ] },
    { label: "Club Development", target: "Club Progression", children: [
      { label: "Club Progression", target: "Club Progression" },
      { label: "Precinct Masterplan", target: "Precinct Planning" },
      { label: "Buildings & Facilities", target: "Buildings & Facilities" },
      { label: "Carpark Development", target: "Carpark Development" },
      { label: "Asset Portfolio", target: "Asset Portfolio" },
      { label: "Construction & Maintenance", target: "Construction & Maintenance" },
      { label: "Regional Economics", target: "Regional Economics" }
    ] },
    { label: "Operations", target: "Transport & Fleet", children: [
      { label: "Transport & Fleet", target: "Transport & Fleet" },
      { label: "Travel & Accommodation", target: "Travel & Accommodation" },
      { label: "Equipment & Inventory", target: "Equipment & Inventory" },
      { label: "Match-Day Operations", target: "Match-Day Operations" },
      { label: "Clubhouse Operations", target: "Clubhouse Operations" },
      { label: "Contractors & Services", target: "Contractors & Services" },
      { label: "Operational Maintenance", target: "Operational Maintenance" }
    ] },
    { label: "Finance & Commercial", target: "Financial Management", children: [
      { label: "Financial Management", target: "Financial Management" },
      { label: "Commercial Operations", target: "Commercial Operations" },
      { label: "Business Portfolio", target: "Business Portfolio" },
      { label: "Financial Reports", target: "Financial Reports" }
    ] },
    { label: "Governance & Approvals", target: "Pending Approvals", children: [
      { label: "Pending Approvals", target: "Pending Approvals" },
      { label: "Department Proposals", target: "Department Proposals" },
      { label: "Executive Decisions", target: "Executive Decisions" },
      { label: "Club Policies", target: "Club Policies" },
      { label: "Reports & Submissions", target: "Reports & Submissions" },
      { label: "Approval History", target: "Approval History" },
      { label: "Audit & Activity Records", target: "Audit & Activity Records" }
    ] }
  ];
  const activeNav = nav.find(group => group.target === section || group.children.some(item => item.target === section)) ?? nav[0];
  const placeholderPages: Record<string,{eyebrow:string;title:string;text:string}> = {
    "Departments & Positions": { eyebrow:"STAFF / ORGANISATIONAL STRUCTURE", title:"DEPARTMENTS & POSITIONS", text:"Define departmental structures, position descriptions, reporting relationships and approved vacancies." },
    "Staff Directory": { eyebrow:"STAFF / EMPLOYEE RECORDS", title:"STAFF DIRECTORY", text:"A central directory for appointed employees, their roles, departments, professional levels and employment status." },
    "Professional Levels": { eyebrow:"STAFF / PROFESSIONAL STANDARDS", title:"PROFESSIONAL LEVELS", text:"Manage Local, District, Regional, State, National, International and Elite professional standards." },
    "Contracts & Wages": { eyebrow:"STAFF / EMPLOYMENT", title:"CONTRACTS & WAGES", text:"Manage employment terms, contract periods, wage commitments and employment costs." },
    "Staff Performance": { eyebrow:"STAFF / PERFORMANCE", title:"STAFF PERFORMANCE", text:"Record staff assessments, performance history, development requirements and progression." },
    "Football Department": { eyebrow:"FOOTBALL OPERATIONS", title:"FOOTBALL DEPARTMENT", text:"Manage the sporting department, its reporting structure and football staff." },
    "Coaching & Development": { eyebrow:"FOOTBALL OPERATIONS", title:"COACHING & DEVELOPMENT", text:"Coordinate coaching appointments, training programs and player development." },
    "Player Roster": { eyebrow:"FOOTBALL OPERATIONS", title:"PLAYER ROSTER", text:"Manage contracted players, positions, squad composition and player records." },
    "Recruitment & Scouting": { eyebrow:"FOOTBALL OPERATIONS", title:"RECRUITMENT & SCOUTING", text:"Record recruitment targets, scouting reports and player acquisition recommendations." },
    "Medical & Welfare": { eyebrow:"FOOTBALL OPERATIONS", title:"MEDICAL & WELFARE", text:"Manage player availability, injury records, rehabilitation and welfare information." },
    "Performance & Analysis": { eyebrow:"FOOTBALL OPERATIONS", title:"PERFORMANCE & ANALYSIS", text:"Review player and team performance, analysis and sporting standards." },
    "Selection & Team Management": { eyebrow:"FOOTBALL OPERATIONS", title:"SELECTION & TEAM MANAGEMENT", text:"Manage squad selection, team preparation and match-day football requirements." },
    "Buildings & Facilities": { eyebrow:"CLUB DEVELOPMENT / FACILITY MANAGEMENT", title:"BUILDINGS & FACILITIES", text:"Manage the club's physical facilities, building catalogue, facility specifications and operational requirements." },
    "Construction & Maintenance": { eyebrow:"CLUB DEVELOPMENT", title:"CONSTRUCTION & MAINTENANCE", text:"Track approved construction projects, delivery milestones, facility condition and maintenance requirements." },
    "Transport & Fleet": { eyebrow:"OPERATIONS", title:"TRANSPORT & FLEET", text:"Manage club buses, vehicles, drivers, fuel, servicing and fleet costs." },
    "Travel & Accommodation": { eyebrow:"OPERATIONS", title:"TRAVEL & ACCOMMODATION", text:"Coordinate team travel, accommodation bookings, itineraries and associated expenditure." },
    "Equipment & Inventory": { eyebrow:"OPERATIONS", title:"EQUIPMENT & INVENTORY", text:"Track sporting equipment, uniforms, supplies, stock levels and inventory movements." },
    "Match-Day Operations": { eyebrow:"OPERATIONS", title:"MATCH-DAY OPERATIONS", text:"Coordinate venue preparation, match-day staffing, checklists and operational requirements." },
    "Clubhouse Operations": { eyebrow:"OPERATIONS", title:"CLUBHOUSE OPERATIONS", text:"Manage daily clubhouse activity, facilities and service requirements." },
    "Contractors & Services": { eyebrow:"OPERATIONS", title:"CONTRACTORS & SERVICES", text:"Maintain records of external contractors, service agreements, scheduled work and costs." },
    "Operational Maintenance": { eyebrow:"OPERATIONS", title:"OPERATIONAL MAINTENANCE", text:"Track routine servicing, repairs and outstanding operational issues." },
    "Commercial Operations": { eyebrow:"FINANCE & COMMERCIAL", title:"COMMERCIAL OPERATIONS", text:"Manage memberships, sponsorship, merchandise, ticketing, hospitality and commercial revenue." },
    "Business Portfolio": { eyebrow:"FINANCE & COMMERCIAL", title:"BUSINESS PORTFOLIO", text:"Manage franchise-owned businesses, their performance, staffing, maintenance and operating costs." },
    "Financial Reports": { eyebrow:"FINANCE & COMMERCIAL", title:"FINANCIAL REPORTS", text:"Review financial statements, forecasts, budgets and departmental financial reporting." },
    "Pending Approvals": { eyebrow:"GOVERNANCE & APPROVALS", title:"PENDING APPROVALS", text:"Review proposals awaiting the Franchise Owner's decision, including scope, costs, risks and recommendations." },
    "Department Proposals": { eyebrow:"GOVERNANCE & APPROVALS", title:"DEPARTMENT PROPOSALS", text:"Review formal recommendations submitted by executive and departmental leaders." },
    "Executive Decisions": { eyebrow:"GOVERNANCE & APPROVALS", title:"EXECUTIVE DECISIONS", text:"Record significant owner and executive decisions and their outcomes." },
    "Club Policies": { eyebrow:"GOVERNANCE & APPROVALS", title:"CLUB POLICIES", text:"Maintain approved club policies, operating standards and governance requirements." },
    "Reports & Submissions": { eyebrow:"GOVERNANCE & APPROVALS", title:"REPORTS & SUBMISSIONS", text:"Collect formal departmental reports, financial submissions and management briefings." },
    "Approval History": { eyebrow:"GOVERNANCE & APPROVALS", title:"APPROVAL HISTORY", text:"Review approved, rejected, deferred and withdrawn proposals with their decision records." },
    "Audit & Activity Records": { eyebrow:"GOVERNANCE & APPROVALS", title:"AUDIT & ACTIVITY RECORDS", text:"Maintain a chronological record of significant club activity, changes and authorisations." }
  };
  return <main className="fd-shell">
    <header className="fd-header"><button onClick={onBack}>← DFM HQ</button><div><small>DFM / FRANCHISE HQ</small><strong>CLUB DEVELOPMENT & MANAGEMENT</strong></div><span>DESIGN FOUNDATION</span></header>
    <div className="fd-layout">
      <aside className="fd-nav"><p>FRANCHISE MANAGEMENT</p>{nav.map((group,index)=><div className="fd-nav-group" key={group.label}><button className={activeNav.label===group.label?"fd-nav-main active":"fd-nav-main"} onClick={()=>setSection(group.target)}><span>{String(index+1).padStart(2,"0")}</span>{group.label}</button>{activeNav.label===group.label&&group.children.length>0&&<div className="fd-subnav-list">{group.children.map(item=><button key={item.label} className={section===item.target?"fd-subnav active":"fd-subnav"} onClick={()=>setSection(item.target)}>{item.label}</button>)}</div>}</div>)}<div className="fd-nav-foot">OWNER APPROVAL REQUIRED<br/><b>NO LIVE ACCOUNT DATA</b></div></aside>
      <section className="fd-main">
        <div className="fd-breadcrumb">DFM HQ / FRANCHISE HQ / {section.toUpperCase()}</div>
        {section==="Overview" && <>
          <Heading eyebrow="FRANCHISE HQ / CLUB SNAPSHOT" title="FRANCHISE OVERVIEW" text="Your club's four key indicators."/>
          <div className="fd-overview-grid">
            <article><small>RANK</small><strong>—</strong><p>Current club rank</p></article>
            <article><small>$AUD</small><strong>—</strong><p>Available franchise funds</p></article>
            <article><small>FANBASE</small><strong>—</strong><p>Club supporters</p></article>
            <article><small>MEMBERS</small><strong>—</strong><p>Registered club members</p></article>
          </div>
          <p className="fd-overview-note">Franchise figures will appear when authorised club data is connected. The separate Classic Mode Roster Fund is excluded from franchise funds.</p>
        </>}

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
          <div className="fd-control-row"><label>Current club rank<select value={clubRank} onChange={e=>setClubRank(e.target.value as ClubRank)}>{CLUB_RANKS.map(r=><option key={r}>{r}</option>)}</select></label><label>Regional labour market<select value={region} onChange={e=>setRegion(e.target.value as Region)}>{REGIONS.map(r=><option key={r}>{r}</option>)}</select></label></div>
          <div className="fd-level-list">{STAFF_LEVELS.map((rank,i)=><article key={rank} className={i<=unlockedStaff?"unlocked":"locked"}><span>LEVEL 0{i+1}</span><div><h3>{rank}</h3><p>{staffCapabilities[i]}</p></div><b>{i===0?"VOLUNTEER":i<=unlockedStaff?"RECRUITMENT UNLOCKED":"LOCKED"}</b></article>)}</div>
          <div className="fd-note"><b>STAFF PROFILE REQUIREMENTS</b><p>Track qualifications, experience, specialist attributes, leadership, reliability, reputation, morale, availability, contract, wages, performance and career potential. Professional level and current performance rating remain separate measurements. Promotion does not automatically occur.</p></div>
          <div className="fd-note"><b>DESIGN ADVISORY OFFICER</b><p>Recruitable as a specialist within Club Development, with an independent professional level, qualifications, salary, attributes and performance profile.</p></div>
          <div className="fd-process"><h3>RECRUITMENT PREVIEW</h3><div className="fd-control-row"><label>Position<select value={selectedStaffRole} onChange={e=>setSelectedStaffRole(e.target.value)}>{["Design Advisory Officer","Financial Analyst","Head Coach","Assistant Coach","Recruitment Officer","Physiotherapist","Groundskeeper","Equipment Manager","Transport Coordinator","Volunteer Administrator","Canteen Worker"].map(role=><option key={role}>{role}</option>)}</select></label><label>Professional level<select value={selectedStaffLevel} onChange={e=>setSelectedStaffLevel(e.target.value)}>{STAFF_LEVELS.map((level,i)=><option key={level} value={level} disabled={i>unlockedStaff}>{level}{i>unlockedStaff?" — locked":""}</option>)}</select></label><label>Base annual salary (AUD)<input type="number" min="0" value={candidateSalary} onChange={e=>setCandidateSalary(Math.max(0,Number(e.target.value)||0))}/></label></div><div className="fd-ceiling"><div><small>RECRUITMENT STATUS</small><strong>{candidateEligible?"ELIGIBLE":"LEVEL LOCKED"}</strong></div><div><small>ANNUAL EMPLOYMENT WAGE</small><strong>{selectedStaffLevel==="Local"?"$0 — VOLUNTEER":money(candidateWage)}</strong></div><button type="button" disabled={!candidateEligible} onClick={()=>setStaffRoster(current=>[...current,{id:current.length?Math.max(...current.map(x=>x.id))+1:1,role:selectedStaffRole,level:selectedStaffLevel,annualWage:candidateWage}])}>ADD TO PREVIEW ROSTER</button></div><div className="fd-level-list">{staffRoster.length?staffRoster.map(person=><article key={person.id}><span>#{String(person.id).padStart(2,"0")}</span><div><h3>{person.role}</h3><p>{person.level} · {person.level==="Local"?"Volunteer":money(person.annualWage)+" annual wage"}</p></div><button type="button" onClick={()=>setStaffRoster(current=>current.filter(x=>x.id!==person.id))}>REMOVE</button></article>):<p className="fd-table-footnote">No candidates added to this temporary preview roster.</p>}</div><p className="fd-table-footnote">Temporary local preview only. No employment contracts, payments or live franchise records are created.</p></div>
        </>}
        {section==="Club Progression" && <>
          <Heading eyebrow="ORGANISATIONAL DEVELOPMENT" title="EIGHT CLUB RANKS" text="Club rank measures overall organisational development. It is independent of geography, employee professional level and individual asset rank."/>
          <div className="fd-control-row"><label>Preview club rank<select value={clubRank} onChange={e=>setClubRank(e.target.value as ClubRank)}>{CLUB_RANKS.map(r=><option key={r}>{r}</option>)}</select></label></div>
          <div className="fd-rank-list">{CLUB_RANKS.map((rank,i)=><article key={rank} className={i===clubIndex?"current":i<clubIndex?"passed":""}><span>0{i+1}</span><div><h3>{rank}</h3><p>{["Community-based volunteer club and grassroots facilities.","First paid employees and improved community facilities.","Expanded sporting infrastructure and growing operations.","Professional facilities, transport and hospitality capability.","Multiple revenue streams, professional staffing, academy and medical services.","Major infrastructure and commercial operations.","Advanced professional capabilities and international opportunities.","Comprehensive elite professional organisation."][i]}</p></div>{i===clubIndex&&<b>CURRENT</b>}</article>)}</div>
          <div className="fd-note"><b>PROMOTION ASSESSMENT</b><p>Sporting performance, infrastructure, commercial performance, financial health, staffing and community standing. Promotion requires a minimum development score plus mandatory conditions. Numeric thresholds remain configurable and are not fabricated in this preview.</p></div>
        </>}
        {section==="Asset Portfolio" && <>
          <Heading eyebrow="PROPERTY / FACILITIES / COMMERCIAL" title="INDEPENDENT ASSET RANKS" text="Every asset has its own upgrade path. A club's rank sets the maximum eligible asset tier; assets never upgrade automatically when the club progresses."/>
          <div className="fd-control-row"><label>Club rank<select value={clubRank} onChange={e=>setClubRank(e.target.value as ClubRank)}>{CLUB_RANKS.map(r=><option key={r}>{r}</option>)}</select></label><label>Asset<select value={assetName} onChange={e=>setAssetName(e.target.value)}>{assetNames.map(a=><option key={a}>{a}</option>)}</select></label><label>Asset rank<select value={assetRank} onChange={e=>setSafeRank(e.target.value as AssetRank)}>{ASSET_RANKS.map((r,i)=><option key={r} value={r} disabled={i>maxRank}>{r}{i>maxRank?" — locked":""}</option>)}</select></label></div>
          <div className="fd-ceiling"><div><small>CLUB DEVELOPMENT CEILING</small><strong>{ASSET_RANKS[maxRank]}</strong></div><div><small>SELECTED ASSET RANK</small><strong>{assetRank}</strong></div><span>{canUpgrade?"ELIGIBLE WITH CONDITIONS":"RANK LOCKED"}</span></div>
          <div className="fd-rank-track">{ASSET_RANKS.map((r,i)=><div key={r} className={i<=maxRank?"available":"unavailable"}><span>0{i+1}</span><b>{r}</b></div>)}</div>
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
          <div className="fd-control-row"><label>Regional location<select value={region} onChange={e=>setRegion(e.target.value as Region)}>{REGIONS.map(r=><option key={r}>{r}</option>)}</select></label><label>Construction method<select value={carparkMethod} onChange={e=>{const method=e.target.value as CarparkMethod;setCarparkMethod(method);if(method==="Surface")setFloors(1);}}>{CARPARK_METHODS.map(m=><option key={m}>{m}</option>)}</select></label><label>Asset rank<select value={assetRank} onChange={e=>setSafeRank(e.target.value as AssetRank)}>{ASSET_RANKS.map((r,i)=><option key={r} value={r} disabled={i>maxRank}>{r}{i>maxRank?" — locked":""}</option>)}</select></label><label>Parking capacity<select value={capacity} onChange={e=>setCapacity(Number(e.target.value))}>{[60,120,240,480,720,960].map(n=><option key={n} value={n}>{n} spaces</option>)}</select></label><label>Levels / storeys<select disabled={carparkMethod==="Surface"} value={floors} onChange={e=>setFloors(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>{n} {n===1?"level":"levels"}</option>)}</select></label></div>
          <div className="fd-carpark-grid"><article><small>ESTIMATED CONSTRUCTION COST</small><strong>{money(costEstimate.cost)}</strong><p>Illustrative model output only; not a supplier quote.</p></article><article><small>ANNUAL MAINTENANCE MODEL</small><strong>{money(costEstimate.annualMaintenance)}</strong><p>Indicative recurring maintenance allowance.</p></article></div>
          <div className="fd-methods">{(["Surface","Above-ground multi-storey","Underground"] as CarparkMethod[]).map(method=><article key={method} className={carparkMethod===method?"selected":""}><h3>{method}</h3><p>{method==="Surface"?"Land preparation, levelling, drainage, pavement, markings, lighting and landscaping.":method==="Above-ground multi-storey"?"Structural concrete or steel decks, ramps, vehicle circulation, lifts, lighting, access control and fire systems.":"Excavation, possible rock removal, retaining structures, waterproofing, groundwater management, ventilation, fire systems and basement access."}</p></article>)}</div>
          <div className="fd-note"><b>LOCATION-SPECIFIC DESIGN LOGIC</b><p>Metro CBD may have no practical surface-land option and may require expensive underground excavation or constrained vertical construction. Remote locations may have room for a large three- or four-level above-ground facility, avoiding rock excavation. Remote freight, contractors, materials and mobilisation still add costs. The Design Advisory Officer must assess geology, groundwater, access, land and safety before recommending a method.</p></div>
        </>}
        {section==="Regional Economics" && <>
          <Heading eyebrow="GEOGRAPHICAL COST MODEL" title="REGIONAL ECONOMIC CONDITIONS" text="Costs are calculated where each employee, asset or operation is located. A regional franchise operating a Sydney CBD hotel still incurs CBD-related costs for that asset."/>
          <div className="fd-control-row"><label>Selected region<select value={region} onChange={e=>setRegion(e.target.value as Region)}>{REGIONS.map(r=><option key={r}>{r}</option>)}</select></label><label>Employee category<select value={staffType} onChange={e=>setStaffType(e.target.value as "General"|"Specialist")}><option>General</option><option>Specialist</option></select></label><label>Base annual salary<select value={baseSalary} onChange={e=>setBaseSalary(Number(e.target.value))}>{[55000,65000,75000,85000,100000,125000,150000,200000].map(n=><option key={n} value={n}>{money(n)}</option>)}</select></label></div>
          <div className="fd-carpark-grid"><article><small>ILLUSTRATIVE ADJUSTED SALARY</small><strong>{money(wage)}</strong><p>Base salary × {staffType.toLowerCase()} wage multiplier ({factors[staffType==="General"?"general":"specialist"].toFixed(2)}).</p></article><article><small>RECRUITMENT CONTEXT</small><strong>{region==="Remote"||region==="Rural"?"HARDER TO SOURCE":"LOCAL MARKET"}</strong><p>Specialist availability, relocation, accommodation and travel allowances may apply.</p></article></div>
          <div className="fd-table-wrap"><table><thead><tr><th>Location</th><th>General wages</th><th>Specialist wages</th><th>Construction</th><th>Maintenance</th><th>Freight</th><th>Duration</th></tr></thead><tbody>{REGIONS.map(r=><tr key={r} className={r===region?"chosen":""}><td>{r}</td><td>{REGIONAL_COSTS[r].general.toFixed(2)}×</td><td>{REGIONAL_COSTS[r].specialist.toFixed(2)}×</td><td>{REGIONAL_COSTS[r].construction.toFixed(2)}×</td><td>{REGIONAL_COSTS[r].maintenance.toFixed(2)}×</td><td>{REGIONAL_COSTS[r].freight.toFixed(2)}×</td><td>{REGIONAL_COSTS[r].duration.toFixed(2)}×</td></tr>)}</tbody></table></div>
          <div className="fd-note"><b>MODEL STATUS</b><p>These are configurable game-balancing assumptions, not verified real-world wage or construction indices. Asset-specific factors such as coastal corrosion, remote freight and specialist workforce scarcity are applied separately.</p></div>
        </>}
        {section==="Financial Management" && <>
          <Heading eyebrow="FINANCIAL ADVISOR / TREASURY" title="FRANCHISE FINANCIAL MODEL" text="Track capital expenditure, operating expenditure, maintenance, revenue, depreciation and asset value without mixing the franchise treasury with the separate player Roster Fund."/>
          <div className="fd-finance-grid">{[["CAPEX","Acquisition, construction and upgrades"],["OPEX","Wages, utilities, insurance, stock and operations"],["MAINTENANCE","Repairs, servicing and asset preservation"],["REVENUE","Ticketing, memberships, hospitality, accommodation, merchandise and other owned businesses"],["DEPRECIATION","Asset value reduction over useful life"],["RESALE VALUE","Estimated recoverable asset value"]].map(([name,desc])=><article key={name}><b>{name}</b><p>{desc}</p></article>)}</div>
          <div className="fd-note"><b>ROSTER FUND SEPARATION</b><p>The $9,400,000 Classic squad Roster Fund is allocated to the 21-player squad and cannot fund construction or ordinary franchise operations. Only the agreed end-of-season player-market profit transfer moves to franchise funds.</p></div>
          <div className="fd-note"><b>CONSTRUCTION WORKFORCE ECONOMIC STIMULUS</b><p>Visiting workers may generate gross revenue for franchise-owned accommodation, restaurants, Leagues Clubs, gaming operations and merchandise. Record actual captured revenue separately from construction costs, deduct the associated operating costs, and calculate net contribution. Never assume all worker spending is captured or that revenue guarantees project recovery. Gaming revenue is ledger-only; no pokies are displayed in the game.</p></div>
          <div className="fd-process"><h3>CONSTRUCTION WORKFORCE REVENUE ESTIMATOR</h3><div className="fd-control-row"><label>Visiting workers<input type="number" min="0" max="2000" value={constructionWorkers} onChange={e=>setConstructionWorkers(Math.max(0,Number(e.target.value)||0))}/></label><label>Days on site<input type="number" min="0" max="730" value={constructionDays} onChange={e=>setConstructionDays(Math.max(0,Number(e.target.value)||0))}/></label><label>Average daily spend (AUD)<input type="number" min="0" value={dailyWorkerSpend} onChange={e=>setDailyWorkerSpend(Math.max(0,Number(e.target.value)||0))}/></label></div><div className="fd-control-row"><label>Franchise revenue capture {(captureRate*100).toFixed(0)}%<input type="range" min="0" max="100" value={captureRate*100} onChange={e=>setCaptureRate(Number(e.target.value)/100)}/></label><label>Operating cost share {(operatingCostRate*100).toFixed(0)}%<input type="range" min="0" max="100" value={operatingCostRate*100} onChange={e=>setOperatingCostRate(Number(e.target.value)/100)}/></label></div><div className="fd-carpark-grid"><article><small>GROSS CAPTURED REVENUE</small><strong>{money(workforceImpact.grossCaptured)}</strong></article><article><small>OPERATING COSTS</small><strong>{money(workforceImpact.operatingCosts)}</strong></article><article><small>NET COMMERCIAL CONTRIBUTION</small><strong>{money(workforceImpact.netContribution)}</strong></article></div><p className="fd-table-footnote">Illustrative estimate only. Captured spend applies only to franchise-owned businesses; this is separate from construction CAPEX.</p></div>
        </>}
        {placeholderPages[section] && <><Heading eyebrow={placeholderPages[section].eyebrow} title={placeholderPages[section].title} text={placeholderPages[section].text}/><div className="fd-placeholder"><span>SECTION MAPPED</span><p>This destination is included in the Franchise HQ navigation structure. Its dedicated management controls and live records are not connected in this UI redesign.</p><b>DESIGN FOUNDATION · NO LIVE DATA</b></div></>}
        <div className="fd-footer-note">DFM DESIGN IMPLEMENTATION · LOCAL PREVIEW STATE ONLY · LIVE JARVIS DATA AND PRODUCTION AUTHORITY NOT CONNECTED</div>
      </section>
    </div>
  </main>;
}
function Heading({eyebrow,title,text}:{eyebrow:string;title:string;text:string}) { return <div className="fd-heading"><small>{eyebrow}</small><h1>{title}</h1><p>{text}</p></div>; }
