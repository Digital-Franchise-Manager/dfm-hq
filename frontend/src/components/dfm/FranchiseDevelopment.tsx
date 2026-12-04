import { useMemo, useState } from "react";
import "./FranchiseDevelopment.css";

type BuildingId =
  | "stadium" | "clubhouse" | "training" | "medical" | "equipment"
  | "transport" | "hotel" | "merchandise" | "club" | "franchise-hq";

type Building = {
  id: BuildingId;
  name: string;
  type: string;
  description: string;
  functions: string[];
  staff: string;
  rank: string;
  ownedAtStart?: boolean;
};

const buildings: Building[] = [
  { id: "stadium", name: "Field & Stadium", type: "SPORT", description: "The home playing field and stadium development area.", functions: ["Playing surface and field markings", "Floodlights and scoreboards", "Grandstands and seating", "Change rooms and match-day facilities", "Ticketing and stadium operations"], staff: "Stadium Manager (when appointed)", rank: "Grassroots field is included", ownedAtStart: true },
  { id: "clubhouse", name: "Clubhouse", type: "ADMINISTRATION", description: "The starting administrative base for the franchise.", functions: ["Administrator and Accountant workspaces", "Club records and correspondence", "Recruitment administration", "Franchise finances and approvals", "Clubhouse and canteen operations"], staff: "Administrator · Accountant", rank: "Grassroots", ownedAtStart: true },
  { id: "training", name: "Training Facility", type: "FOOTBALL", description: "The coaching base for training, preparation and player development.", functions: ["Coaching staff workspace", "Training schedules and programs", "Player development", "Match preparation", "Football operations"], staff: "Assistant Coach · Recruitment Officer", rank: "Assistant Coach and Recruitment Officer initially operate from the playing field; dedicated facility can be purchased", ownedAtStart: false },
  { id: "medical", name: "Medical Centre", type: "PLAYER INFORMATION", description: "A facility for coaches to view injury news and availability updates for players owned by their franchise. It is not a franchise medical-records system.", functions: ["Injury news for owned players", "Reported injury updates", "Published recovery estimates", "Player availability notices", "Injury-news history"], staff: "Medical Facilities Manager (when appointed)", rank: "Available when facility is purchased" },
  { id: "equipment", name: "Equipment Shed", type: "OPERATIONS", description: "Storage and management of the franchise's playing, training and grounds equipment.", functions: ["Equipment inventory", "Uniforms and supplies", "Issue and return records", "Storage capacity", "Replacement requirements"], staff: "Groundskeeper supports field equipment", rank: "Grassroots starter facility", ownedAtStart: true },
  { id: "transport", name: "Transport Depot", type: "TRANSPORT", description: "The base for franchise-owned buses and other vehicles.", functions: ["Vehicle records", "Bus allocation and schedules", "Fuel and maintenance", "Driver assignment", "Travel planning"], staff: "Bus Driver (only after a bus is purchased)", rank: "Driver conditional on bus ownership" },
  { id: "hotel", name: "Hotel", type: "COMMERCIAL", description: "A franchise-owned accommodation business.", functions: ["Bookings and room occupancy", "Guest services", "Hotel staffing", "Operating costs", "Revenue and profitability"], staff: "Hotel Manager", rank: "Requires hotel ownership" },
  { id: "merchandise", name: "Merchandise Store", type: "COMMERCIAL", description: "A retail business selling franchise merchandise.", functions: ["Merchandise inventory", "Retail sales", "Suppliers and stock", "Store operating costs", "Revenue and profitability"], staff: "Merchandise Store Manager", rank: "Requires store ownership" },
  { id: "club", name: "Pub / Leagues Club", type: "COMMERCIAL", description: "A franchise-owned hospitality and community business.", functions: ["Hospitality operations", "Food and beverage services", "Memberships and events", "Staffing and operating costs", "Revenue and profitability"], staff: "Pub / Leagues Club Manager", rank: "Requires business ownership" },
  { id: "franchise-hq", name: "Franchise HQ", type: "CENTRAL MANAGEMENT", description: "The central management hub for all franchise buildings, staff, finances and operations.", functions: ["Centralised building management", "Staff and wage overview", "Finance and commercial reporting", "Development and construction oversight", "Franchise-wide operations"], staff: "Club Development Manager becomes recruitable at Regional rank", rank: "Regional rank and completed HQ building" }
];

const startingStaff = [
  { role: "Franchise Owner", base: "Clubhouse", detail: "Owns the franchise and retains final authority over major decisions, approvals and expenditure." },
  { role: "Assistant Coach", base: "Training Facility / Field", detail: "Assists with coaching, training sessions, player development and match preparation." },
  { role: "Recruitment Officer", base: "Clubhouse / Training Facility", detail: "Identifies potential players, monitors recruitment targets and coordinates player acquisition activity." },
  { role: "Administrator", base: "Clubhouse", detail: "Maintains club records, registrations, correspondence and general administration." },
  { role: "Accountant", base: "Clubhouse", detail: "Records income and expenditure, tracks wages and prepares franchise financial reports." },
  { role: "Groundskeeper", base: "Playing Field / Equipment Shed", detail: "Maintains the playing surface, grass, irrigation, field markings and field preparation." }
];

const managerStaff = [
  { role: "Stadium Manager", building: "Field & Stadium", detail: "Manages stadium readiness, facilities, match-day operations, maintenance and venue performance." },
  { role: "Medical Facilities Manager", building: "Medical Centre", detail: "Manages the medical building, facility equipment, upkeep and operating costs. Coaches' injury-news access remains limited to their own players." },
  { role: "Hotel Manager", building: "Hotel", detail: "Manages accommodation, bookings, guests, staffing, operating costs and hotel profitability." },
  { role: "Merchandise Store Manager", building: "Merchandise Store", detail: "Manages retail operations, merchandise stock, sales, suppliers and store profitability." },
  { role: "Pub / Leagues Club Manager", building: "Pub / Leagues Club", detail: "Manages hospitality operations, staff, food and beverage services, memberships and business performance." },
  { role: "Bus Driver", building: "Transport Depot", detail: "Drives the franchise-owned bus and follows authorised travel schedules. Only recruited after a bus is purchased." },
  { role: "Club Development Manager", building: "Franchise HQ", detail: "From Regional rank, oversees precinct development, building projects, upgrades, contractors and construction budgets." }
];

const siteOptions = [
  { id: "A", title: "Option A · Near existing access", summary: "Prioritises connection to existing roads and pedestrian routes.", additional: ["Check existing road capacity", "Check utility connection distances", "Immediate landscaping and footpaths included"] },
  { id: "B", title: "Option B · Central precinct position", summary: "Prioritises proximity to the clubhouse and current sporting facilities.", additional: ["Check pedestrian circulation and emergency access", "Check conflicts with existing assets", "Immediate landscaping and footpaths included"] },
  { id: "C", title: "Option C · Future expansion area", summary: "Preserves room for future precinct growth and supporting infrastructure.", additional: ["Check whether new road access is required", "Check additional carparking demand", "Immediate landscaping and footpaths included"] }
];

const extraCostItems = [
  { key: "roads", label: "Additional road construction" },
  { key: "parking", label: "Additional carparking" },
  { key: "landscaping", label: "Precinct-wide landscaping" },
  { key: "utilities", label: "Utility network extensions / other infrastructure" }
] as const;
type ExtraCostKey = (typeof extraCostItems)[number]["key"];

const costLines = [
  { label: "Building purchase and construction", included: true },
  { label: "Building Planner service", included: true },
  { label: "Immediate gardening and landscaping", included: true },
  { label: "Footpaths and building access", included: true },
  { label: "Ground preparation and levelling", included: true },
  { label: "Immediate site drainage and standard service connections", included: true },
  { label: "Additional road construction, if required", included: false },
  { label: "Additional carparking, if required", included: false },
  { label: "Precinct-wide landscaping, if required", included: false },
  { label: "Utility network extensions or other supporting infrastructure", included: false }
];

export default function FranchiseDevelopment({ onBack }: { onBack: () => void }) {
  const [clubRank, setClubRank] = useState("Grassroots");
  const availableFunds = "—";
  const fanbase = "—";
  const members = "—";
  const [owned, setOwned] = useState<BuildingId[]>(["stadium", "clubhouse", "equipment"]);
  const [underConstruction, setUnderConstruction] = useState<BuildingId[]>([]);
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId>("clubhouse");
  const [purchaseBuilding, setPurchaseBuilding] = useState<BuildingId>("medical");
  const [selectedProposal, setSelectedProposal] = useState("A");
  const [baseQuote, setBaseQuote] = useState("");
  const [extraCosts, setExtraCosts] = useState<Record<ExtraCostKey, string>>({ roads: "", parking: "", landscaping: "", utilities: "" });
  const [extraNotRequired, setExtraNotRequired] = useState<Record<ExtraCostKey, boolean>>({ roads: false, parking: false, landscaping: false, utilities: false });
  const [projectStatus, setProjectStatus] = useState<"idle" | "proposals" | "construction">("idle");
  const [projectHistory, setProjectHistory] = useState<Array<{ building: string; proposal: string }>>([]);
  const [busOwned, setBusOwned] = useState(false);
  const [staffTab, setStaffTab] = useState<"starting" | "facility">("starting");
  const [hiredManagers, setHiredManagers] = useState<string[]>([]);

  const rankIsRegional = ["Regional", "State", "National", "International", "Elite"].includes(clubRank);
  const selected = buildings.find((item) => item.id === selectedBuilding) ?? buildings[0]!;
  const availableBuildings = buildings.filter((item) => !owned.includes(item.id) && !underConstruction.includes(item.id));
  const selectedProposalData = siteOptions.find((item) => item.id === selectedProposal) ?? siteOptions[0]!;
  const quoteComplete = baseQuote.trim() !== "" && Number.isFinite(Number(baseQuote)) && Number(baseQuote) >= 0 && extraCostItems.every(({ key }) => extraNotRequired[key] || (extraCosts[key].trim() !== "" && Number.isFinite(Number(extraCosts[key])) && Number(extraCosts[key]) >= 0));
  const totalProjectQuote = Number(baseQuote || 0) + extraCostItems.reduce((sum, { key }) => sum + (extraNotRequired[key] ? 0 : Number(extraCosts[key] || 0)), 0);
  const formatAUD = (value: number) => new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 }).format(value);
  const canPurchaseHQ = rankIsRegional;

  const centralAreas = useMemo(() => [
    "Staff and wage overview",
    "Football operations and coaching",
    "Stadium and grounds",
    "Medical facility and injury-news access",
    "Transport and fleet",
    "Commercial businesses",
    "Finance and expenditure",
    "Buildings, construction and asset portfolio"
  ], []);

  const managerBuildingId = (role: string): BuildingId | null => {
    const manager = managerStaff.find((item) => item.role === role);
    if (!manager) return null;
    return buildings.find((item) => item.name === manager.building)?.id ?? null;
  };
  const canHireManager = (role: string) => {
    if (role === "Bus Driver") return busOwned && owned.includes("transport");
    if (role === "Club Development Manager") return rankIsRegional && owned.includes("franchise-hq");
    const buildingId = managerBuildingId(role);
    return buildingId !== null && owned.includes(buildingId);
  };

  const beginPurchase = (id: BuildingId) => {
    setPurchaseBuilding(id);
    setSelectedProposal("A");
    setBaseQuote("");
    setExtraCosts({ roads: "", parking: "", landscaping: "", utilities: "" });
    setExtraNotRequired({ roads: false, parking: false, landscaping: false, utilities: false });
    setProjectStatus("proposals");
  };

  const startConstruction = () => {
    if (!quoteComplete) return;
    const building = buildings.find((item) => item.id === purchaseBuilding);
    if (!building) return;
    setUnderConstruction((current) => current.includes(purchaseBuilding) ? current : [...current, purchaseBuilding]);
    setProjectHistory((current) => [...current, { building: building.name, proposal: selectedProposalData.title }]);
    setProjectStatus("construction");
    setSelectedBuilding(purchaseBuilding);
  };

  return <main className="fd-shell fd-complex-shell">
    <header className="fd-header">
      <button onClick={onBack}>← DFM HQ</button>
      <div><small>DFM / FRANCHISE HQ</small><strong>SPORTING COMPLEX</strong></div>
      <span>LOCAL DESIGN PREVIEW</span>
    </header>

    <div className="fd-main fd-complex-main">
      <div className="fd-breadcrumb">DFM HQ / FRANCHISE HQ / SPORTING COMPLEX</div>

      <section className="fd-overview-section">
        <div className="fd-overview-title">
          <div><small>FRANCHISE OVERVIEW</small><h1>YOUR CLUB</h1><p>Franchise performance and available resources.</p></div>
          <label>Preview club rank<select value={clubRank} onChange={(event) => setClubRank(event.target.value)}>{["Grassroots", "Community", "District", "Regional", "State", "National", "International", "Elite"].map((rank) => <option key={rank}>{rank}</option>)}</select></label>
        </div>
        <div className="fd-overview-grid">
          <article><small>RANK</small><strong>{clubRank}</strong><p>Current club rank</p></article>
          <article><small>$AUD</small><strong>{availableFunds}</strong><p>Available franchise funds</p></article>
          <article><small>FANBASE</small><strong>{fanbase}</strong><p>Club supporters</p></article>
          <article><small>MEMBERS</small><strong>{members}</strong><p>Registered club members</p></article>
        </div>
        <p className="fd-overview-note">The Classic Mode Roster Fund is separate from available franchise funds. Live franchise figures are not connected in this preview.</p>
      </section>

      <section className="fd-complex-section">
        <div className="fd-section-heading"><div><small>INTERACTIVE FRANCHISE MENU</small><h2>SPORTING COMPLEX</h2></div><span>SELECT A BUILDING TO ENTER</span></div>
        <div className="fd-precinct-map">
          <div className="fd-map-road fd-road-top"><span>PRECINCT ACCESS ROAD</span></div>
          <button className={selectedBuilding === "stadium" ? "fd-map-building fd-map-stadium selected" : "fd-map-building fd-map-stadium"} onClick={() => setSelectedBuilding("stadium")}>
            <span className="fd-field-lines"><i/><i/><i/><i/></span><b>FIELD & STADIUM</b><small>{owned.includes("stadium") ? "OPERATIONAL" : underConstruction.includes("stadium") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small>
          </button>
          <button className={selectedBuilding === "clubhouse" ? "fd-map-building fd-map-clubhouse selected" : "fd-map-building fd-map-clubhouse"} onClick={() => setSelectedBuilding("clubhouse")}><b>CLUBHOUSE</b><small>{owned.includes("clubhouse") ? "OPERATIONAL" : underConstruction.includes("clubhouse") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small></button>
          <button className={selectedBuilding === "training" ? "fd-map-building fd-map-training selected" : "fd-map-building fd-map-training"} onClick={() => setSelectedBuilding("training")}><b>TRAINING</b><small>{owned.includes("training") ? "OPERATIONAL" : underConstruction.includes("training") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small></button>
          <button className={selectedBuilding === "medical" ? "fd-map-building fd-map-medical selected" : "fd-map-building fd-map-medical"} onClick={() => setSelectedBuilding("medical")}><b>MEDICAL CENTRE</b><small>{owned.includes("medical") ? "OPERATIONAL" : underConstruction.includes("medical") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small></button>
          <button className={selectedBuilding === "equipment" ? "fd-map-building fd-map-equipment selected" : "fd-map-building fd-map-equipment"} onClick={() => setSelectedBuilding("equipment")}><b>EQUIPMENT SHED</b><small>{owned.includes("equipment") ? "OPERATIONAL" : underConstruction.includes("equipment") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small></button>
          <button className={selectedBuilding === "transport" ? "fd-map-building fd-map-transport selected" : "fd-map-building fd-map-transport"} onClick={() => setSelectedBuilding("transport")}><b>TRANSPORT DEPOT</b><small>{owned.includes("transport") ? "OPERATIONAL" : underConstruction.includes("transport") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small></button>
          <button className={selectedBuilding === "hotel" ? "fd-map-building fd-map-hotel selected" : "fd-map-building fd-map-hotel"} onClick={() => setSelectedBuilding("hotel")}><b>HOTEL</b><small>{owned.includes("hotel") ? "OPERATIONAL" : underConstruction.includes("hotel") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small></button>
          <button className={selectedBuilding === "merchandise" ? "fd-map-building fd-map-merchandise selected" : "fd-map-building fd-map-merchandise"} onClick={() => setSelectedBuilding("merchandise")}><b>MERCH STORE</b><small>{owned.includes("merchandise") ? "OPERATIONAL" : underConstruction.includes("merchandise") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small></button>
          <button className={selectedBuilding === "club" ? "fd-map-building fd-map-club selected" : "fd-map-building fd-map-club"} onClick={() => setSelectedBuilding("club")}><b>PUB / LEAGUES CLUB</b><small>{owned.includes("club") ? "OPERATIONAL" : underConstruction.includes("club") ? "UNDER CONSTRUCTION" : "NOT BUILT"}</small></button>
          <button className={selectedBuilding === "franchise-hq" ? "fd-map-building fd-map-hq selected" : "fd-map-building fd-map-hq"} onClick={() => setSelectedBuilding("franchise-hq")}><b>FRANCHISE HQ</b><small>{owned.includes("franchise-hq") ? "OPERATIONAL" : underConstruction.includes("franchise-hq") ? "UNDER CONSTRUCTION" : rankIsRegional ? "AVAILABLE TO BUILD" : "REGIONAL RANK REQUIRED"}</small></button>
          <div className="fd-map-green fd-green-one"/><div className="fd-map-green fd-green-two"/>
          <div className="fd-map-road fd-road-bottom"><span>PEDESTRIAN WALKWAY</span></div>
        </div>
        <div className="fd-map-legend"><span><i className="owned"/> Owned / operational</span><span><i className="planned"/> Available to develop</span><span><i className="locked"/> Rank locked</span></div>
      </section>

      <section className="fd-building-detail">
        <div className="fd-section-heading"><div><small>{selected.type}</small><h2>{selected.name}</h2></div><span>{owned.includes(selected.id) ? "OWNED FACILITY" : underConstruction.includes(selected.id) ? "UNDER CONSTRUCTION" : "DEVELOPMENT OPPORTUNITY"}</span></div>
        <p className="fd-building-description">{selected.description}</p>
        <div className="fd-detail-grid">
          <article><small>FACILITY FUNCTIONS</small><ul>{selected.functions.map((item) => <li key={item}>{item}</li>)}</ul></article>
          <article><small>STAFF ALLOCATION</small><strong>{selected.staff}</strong><p>{selected.rank}</p></article>
        </div>
        {selected.id === "medical" && owned.includes("medical") && <div className="fd-injury-panel"><b>INJURY & PLAYER WELFARE NEWS</b><p>Coaches can view published injury news, reported recovery estimates and availability updates only for players owned by their franchise. Private medical records are not displayed.</p><span>INJURY NEWS FEED NOT CONNECTED IN THIS PREVIEW</span></div>}
        {selected.id === "franchise-hq" && owned.includes("franchise-hq") && <div className="fd-hub-panel"><b>FRANCHISE-WIDE MANAGEMENT HUB</b><p>Central oversight for all operational buildings and franchise functions.</p><div className="fd-hub-grid">{centralAreas.map((area) => <article key={area}>{area}</article>)}</div></div>}
        {selected.id === "clubhouse" && <div className="fd-staff-panel"><div className="fd-tabs"><button className={staffTab === "starting" ? "active" : ""} onClick={() => setStaffTab("starting")}>STARTING STAFF</button><button className={staffTab === "facility" ? "active" : ""} onClick={() => setStaffTab("facility")}>FACILITY MANAGERS</button></div>{staffTab === "starting" ? <div className="fd-staff-list">{startingStaff.map((person) => <article key={person.role}><b>{person.role}</b><small>{person.base}</small><p>{person.detail}</p></article>)}</div> : <div className="fd-staff-list">{managerStaff.map((person) => { const hired = hiredManagers.includes(person.role); const eligible = canHireManager(person.role); return <article key={person.role}><b>{person.role}</b><small>{person.building}</small><p>{person.detail}</p><button type="button" disabled={!eligible || hired} onClick={() => setHiredManagers((current) => current.includes(person.role) ? current : [...current, person.role])}>{hired ? "APPOINTED" : eligible ? "HIRE MANAGER" : person.role === "Club Development Manager" ? "REGIONAL RANK + HQ REQUIRED" : person.role === "Bus Driver" ? "BUS PURCHASE REQUIRED" : "BUILDING OWNERSHIP REQUIRED"}</button></article>; })}</div>}<p className="fd-table-footnote">The Building Planner is bundled into each building purchase quotation and is not a permanent starting employee. A Bus Driver is recruited only after a franchise-owned bus is purchased.</p></div>}
        {selected.id === "transport" && owned.includes("transport") && <div className="fd-transport-panel"><b>TRANSPORT ARRANGEMENT</b><p>{busOwned ? "A franchise-owned bus is recorded. The Bus Driver position becomes available, with wages, fuel and maintenance tracked as franchise expenditure." : "No franchise bus is owned. Transport is hired automatically when required and the hire expense is recorded automatically. No driver recruitment is required."}</p><button type="button" disabled={busOwned} onClick={() => setBusOwned(true)}>{busOwned ? "BUS PURCHASED — DRIVER CAN BE HIRED" : "PREVIEW: PURCHASE FRANCHISE BUS"}</button></div>}
        {selected.id === "franchise-hq" && !owned.includes("franchise-hq") && <div className="fd-lock-panel"><b>FRANCHISE HQ UNLOCK</b><p>{canPurchaseHQ ? "Your club has reached Regional rank. The Franchise HQ can now be selected for development." : "The Franchise HQ becomes available at Regional rank. Until then, management remains based in the individual facilities and the clubhouse."}</p></div>}
        {!owned.includes(selected.id) && !underConstruction.includes(selected.id) && <div className="fd-purchase-cta"><div><b>DEVELOP THIS BUILDING</b><p>Building Planner services, immediate landscaping, gardening, footpaths and essential building-site works are included in the purchase quotation. Any additional roads, carparks or precinct-wide works must be separately disclosed.</p></div><button type="button" disabled={selected.id === "franchise-hq" && !canPurchaseHQ} onClick={() => beginPurchase(selected.id)}>VIEW SITE PROPOSALS</button></div>}
      </section>

      <section className="fd-development-section">
        <div className="fd-section-heading"><div><small>BUILDING CATALOGUE</small><h2>DEVELOP THE PRECINCT</h2></div><span>{availableBuildings.length} FACILITIES NOT YET OWNED</span></div>
        <div className="fd-catalogue-grid">{availableBuildings.map((item) => <button key={item.id} onClick={() => { setSelectedBuilding(item.id); setPurchaseBuilding(item.id); }}><small>{item.type}</small><b>{item.name}</b><span>{item.rank}</span></button>)}</div>
      </section>

      {projectStatus === "proposals" && <section className="fd-proposal-section">
        <div className="fd-section-heading"><div><small>BUILDING PLANNER / SITE ASSESSMENT</small><h2>SELECT A SITE PROPOSAL</h2></div><button type="button" className="fd-text-button" onClick={() => setProjectStatus("idle")}>CLOSE</button></div>
        <p className="fd-building-description">Purchase: {buildings.find((item) => item.id === purchaseBuilding)?.name}. The purchase quotation includes the building, Building Planner service, immediate gardening, landscaping, footpaths and essential site works. The planner must disclose every additional infrastructure cost before approval.</p>
        <div className="fd-proposal-grid">{siteOptions.map((option) => <button key={option.id} className={selectedProposal === option.id ? "fd-proposal-card selected" : "fd-proposal-card"} onClick={() => setSelectedProposal(option.id)}><small>{option.id}</small><b>{option.title}</b><p>{option.summary}</p><ul>{option.additional.map((line) => <li key={line}>{line}</li>)}</ul></button>)}</div>
        <div className="fd-cost-breakdown"><b>MANDATORY COST DISCLOSURE — {selectedProposalData.title}</b><p>Enter the planner's quoted amount for the complete building package. For each additional infrastructure item, enter its quoted cost or explicitly mark it as not required.</p><div className="fd-included-costs">{costLines.filter((line) => line.included).map((line) => <article key={line.label}><span>{line.label}</span><strong>Included in base package</strong></article>)}</div><label className="fd-base-quote">TOTAL BASE BUILDING PACKAGE (AUD)<input type="number" min="0" step="1" value={baseQuote} onChange={(event) => setBaseQuote(event.target.value)} placeholder="Enter planner's quoted amount"/></label><div className="fd-extra-costs">{extraCostItems.map((item) => <article key={item.key}><div><b>{item.label}</b><label><input type="checkbox" checked={extraNotRequired[item.key]} onChange={(event) => setExtraNotRequired((current) => ({ ...current, [item.key]: event.target.checked }))}/> Not required</label></div><input aria-label={item.label + " quoted AUD cost"} type="number" min="0" step="1" disabled={extraNotRequired[item.key]} value={extraCosts[item.key]} onChange={(event) => setExtraCosts((current) => ({ ...current, [item.key]: event.target.value }))} placeholder="Enter quoted AUD cost"/></article>)}</div><footer><span>TOTAL PROJECT QUOTATION</span><strong>{quoteComplete ? formatAUD(totalProjectQuote) : "Complete all cost disclosures"}</strong></footer></div>
        <div className="fd-approval-rule"><b>OWNER APPROVAL REQUIRED</b><p>Construction remains locked until the base package price is entered and every additional infrastructure item has either a quoted amount or is marked not required.</p><button type="button" disabled={!quoteComplete} onClick={startConstruction}>APPROVE PROPOSAL & START CONSTRUCTION</button><small>{quoteComplete ? "Complete quotation ready for the Franchise Owner's approval." : "Complete the planner's cost disclosure before approval."}</small></div>
      </section>}

      {projectStatus === "construction" && <section className="fd-construction-panel"><b>CONSTRUCTION STARTED — LOCAL PREVIEW</b><p>{buildings.find((item) => item.id === purchaseBuilding)?.name} is now shown as under construction using {selectedProposalData.title}. No real funds have been deducted and no live construction record has been created.</p><button type="button" onClick={() => { setOwned((current) => current.includes(purchaseBuilding) ? current : [...current, purchaseBuilding]); setUnderConstruction((current) => current.filter((id) => id !== purchaseBuilding)); setProjectStatus("idle"); }}>COMPLETE CONSTRUCTION (PREVIEW)</button><button type="button" onClick={() => setProjectStatus("idle")}>RETURN TO COMPLEX</button></section>}

      {projectHistory.length > 0 && <section className="fd-history-panel"><b>LOCAL DEVELOPMENT PREVIEW HISTORY</b>{projectHistory.map((project, index) => <p key={index}>{project.building} · {project.proposal} · Preview construction started</p>)}</section>}

      <div className="fd-footer-note">DFM FRANCHISE HQ · SPORTING COMPLEX NAVIGATION · LOCAL PREVIEW STATE ONLY · NO LIVE JARVIS DATA OR PRODUCTION ACTIONS</div>
    </div>
  </main>;
}
