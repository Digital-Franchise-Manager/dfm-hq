# DFM Franchise HQ Development System

This specification is the source-of-truth design baseline for the Franchise HQ development game. Values identified as illustrative are game-balancing assumptions, not real-world price or wage data.

## Executive governance

Seven executive positions:
1. Franchise Owner — final authority.
2. Administration — central coordination, reporting, records, notifications, deadlines, objectives and weekly briefings.
3. Financial Advisor — income, expenditure, wages, CAPEX, OPEX, maintenance, forecasting and asset investment advice.
4. Head of Performance & Standards — coaching, recruitment, medical, player availability, high performance and sporting standards.
5. Head of Club Development — stadiums, facilities, precinct construction, asset upgrades, maintenance and masterplan.
6. Head of Operations & Logistics — transport, vehicles, fuel, equipment, uniforms, accommodation and match-day logistics.
7. Head of Community & Commercial Operations — supporters, memberships, sponsorship, merchandise, ticketing, marketing, hospitality and community.

Administration coordinates specialist reporting but must not become a bottleneck. Advisors may coordinate directly while keeping Administration informed. The Design Advisory Officer is specialist staff inside Club Development, not an additional executive.

## Professional staff levels

| Level | Rank | Employment |
|---|---|---|
| 1 | Local | Volunteer only; no employment salary |
| 2 | District | Paid |
| 3 | Regional | Paid |
| 4 | State | Paid |
| 5 | National | Paid |
| 6 | International | Paid |
| 7 | Elite | Paid |

Profiles track qualifications, experience, specialist attributes, leadership, reliability, reputation, morale, availability, contract, wages, performance and career potential. Professional level and current performance are separate. Volunteers can incur training, uniform, equipment, travel, meal, accommodation and recognition expenses.

## Club development ranks

Grassroots Club, Community Club, District Club, Regional Club, State Club, National Club, International Club, Elite Club.

Promotion considers sporting performance, infrastructure, commercial performance, financial health, staffing and community standing. Numeric thresholds remain configurable. Club rank is independent of geography, staff level and asset rank.

## Asset ranks and club ceiling

Asset ranks: Local, District, Regional, State, National, International, Elite.

Maximum asset rank by club rank:
- Grassroots: District
- Community: Regional
- District: State
- Regional: National
- State: International
- National: Elite
- International: Elite
- Elite: Elite

Assets upgrade independently; club promotion never automatically upgrades an asset. Funds and asset-specific land, utility, staffing, service, safety and planning conditions remain mandatory.

## Precinct planning

The Design Advisory Officer assesses land dimensions, footprint, orientation, site access, road and pedestrian circulation, emergency access, parking/loading, utilities, neighbouring assets, setbacks, sightlines, landscape, environmental conditions and future expansion. Practicality and visual integration are primary. Empty land is not sufficient reason to place a building.

All placement methods must validate overlap, land boundaries, emergency access, roads/walkways, existing infrastructure, orientation, service requirements and owner approval for asset removal. Property workflow: Financial Advisor preliminary case; Design Advisory Officer site/options report; Financial Advisor comparison; Administration consolidation; owner decision; Club Development delivery after approval.

## Regional economic model

Regions: Metro CBD, Inner Urban, Suburban, Coastal, Regional, Rural, Remote. Illustrative multipliers (Suburban baseline = 1.00):

| Region | General wages | Specialist wages | Construction | Maintenance | Freight | On-site duration |
|---|---:|---:|---:|---:|---:|---:|
| Metro CBD | 1.15 | 1.20 | 1.30 | 1.20 | 1.00 | 1.35 |
| Inner Urban | 1.10 | 1.12 | 1.15 | 1.10 | 1.00 | 1.20 |
| Suburban | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| Coastal | 1.02 | 1.05 | 1.10 | 1.18 | 1.02 | 0.95 |
| Regional | 0.97 | 1.02 | 1.05 | 1.05 | 1.08 | 0.90 |
| Rural | 0.95 | 1.05 | 1.15 | 1.12 | 1.18 | 0.85 |
| Remote | 1.05 | 1.25 | 1.40 | 1.35 | 1.45 | 0.80 |

Regional cost is attached to the actual employee, asset or operation location, not merely franchise headquarters. Remote construction may have faster on-site duration but separate freight, workforce mobilisation, accommodation, availability and weather-delay costs. Asset-specific cost factors include coastal corrosion and remote contractor/freight scarcity.

## Carpark development

Methods: surface, above-ground multi-storey, underground. Capacity and asset rank are independent of storey count. Metro CBD may require underground excavation, rock removal, retaining structures, groundwater control, waterproofing, ventilation and constrained access. Remote sites may use larger above-ground three- or four-level structures when land and access permit, avoiding deep rock excavation while retaining freight and mobilisation costs. Site geology, groundwater, access, emergency circulation, capacity and expansion must be assessed before method selection.

Carpark financial categories include acquisition/construction CAPEX, upgrade CAPEX, operations, maintenance, utilities, security, cleaning, lifts, ventilation, fire systems, insurance, depreciation, useful life and resale value.

## Franchise finance and Roster Fund separation

CAPEX, OPEX, maintenance, revenue, depreciation and resale value are separate ledger categories. Revenue potential is not guaranteed. Financial Advisor advises; Owner approves. The Classic player Roster Fund starts at AUD $9,400,000 for the 21-player squad and cannot fund construction or ordinary franchise operations. Only the agreed end-of-season player-market profit transfer moves into franchise funds.

## Construction workforce local stimulus

Visiting construction workers can create potential revenue at franchise-owned hotels/accommodation, restaurants, Leagues Clubs, gaming operations and merchandise outlets. Model visiting workforce, length of stay, occupancy, spend, capture rates, gross revenue, operating costs and net contribution. Only revenue actually captured by franchise-owned businesses counts. Construction expense and commercial revenue are separate ledger entries. Gaming-area revenue is ledger-only; no pokies are visibly depicted in-game.

## Approval and integration boundaries

The frontend currently operates as a local design/prototype state. No JARVIS/Supabase schema, account, authentication, Cloudflare, DNS, or deployment changes are included. Numeric costs and multipliers are configurable game-balancing assumptions and must be calibrated through later simulation and QA.
