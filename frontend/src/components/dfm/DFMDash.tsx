import { useEffect, useState, type ReactNode, type TouchEvent } from "react";
import "./DFMDash.css";

type DashView =
  | "DFM HQ" | "[LEAGUE NAME] HQ" | "DRL HQ" | "DRLW HQ"
  | "Coaches Lounge" | "Personal Inbox" | "Group Inbox" | "Notifications"
  | "DRL Classic" | "DRL Draft" | "DRLW Classic" | "DRLW Draft"
  | "System" | "Display" | "Sound" | "Usage" | "Privacy" | "Account";

type Props = {
  accountLabel: string;
  onEnterAccount: () => void;
  onEnterNewsroom: () => void;
  onEnterClassicCup: () => void;
  onEnterDraftPremiership: () => void;
  onEnterFranchiseHQ: () => void;
  onEnterDigitalRugbyLeague: () => void;
  onEnterDigitalRugbyLeagueWomens: () => void;
};

const competitionItems: DashView[] = ["DRL Classic", "DRL Draft", "DRLW Classic", "DRLW Draft"];
const settingsItems: DashView[] = ["System", "Display", "Sound", "Usage", "Privacy", "Account"];

function NotificationMark() {
  return <span className="dfmd-count" aria-label="Notification count unavailable">—</span>;
}

function DrawerGroup({ title, count, children }: { title: string; count?: boolean; children: ReactNode }) {
  return <section className="dfmd-drawer-group">
    <div className="dfmd-drawer-group-title"><span>{title}</span>{count && <NotificationMark/>}</div>
    {children}
  </section>;
}

export default function DFMDash({ accountLabel, onEnterAccount, onEnterNewsroom, onEnterClassicCup, onEnterDraftPremiership, onEnterFranchiseHQ, onEnterDigitalRugbyLeague, onEnterDigitalRugbyLeagueWomens }: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [view, setView] = useState<DashView | "Dash">("Dash");
  const [touchStart, setTouchStart] = useState<{x:number;y:number} | null>(null);

  const closeDrawer = () => setDrawerOpen(false);
  const choose = (next: DashView | "Dash") => {
    setView(next);
    closeDrawer();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const onTouchStart = (event: TouchEvent<HTMLElement>) => {
    const point = event.touches[0];
    if (point) setTouchStart({ x: point.clientX, y: point.clientY });
  };
  const onTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    if (!touchStart) return;
    const point = event.changedTouches[0];
    if (!point) return;
    const dx = point.clientX - touchStart.x;
    const dy = point.clientY - touchStart.y;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (!drawerOpen && touchStart.x <= 28 && dx > 0) setDrawerOpen(true);
      if (drawerOpen && dx < 0) setDrawerOpen(false);
    }
    setTouchStart(null);
  };

  const activate = (item: DashView) => {
    if (item === "Account") { closeDrawer(); onEnterAccount(); return; }
    if (item === "DFM HQ") { choose("Dash"); return; }
    if (item === "DRL HQ") { closeDrawer(); onEnterDigitalRugbyLeague(); return; }
    if (item === "DRLW HQ" || item === "DRLW Classic" || item === "DRLW Draft") { closeDrawer(); onEnterDigitalRugbyLeagueWomens(); return; }
    if (item === "DRL Classic") { closeDrawer(); onEnterClassicCup(); return; }
    if (item === "DRL Draft") { closeDrawer(); onEnterDraftPremiership(); return; }
    choose(item);
  };

  const renderView = () => {
    if (view === "Dash") return null;
    const copy: Record<DashView, { eyebrow: string; title: string; description: string }> = {
      "DFM HQ": { eyebrow: "HEADQUARTERS", title: "DFM HQ", description: "Your central Digital Franchise Manager headquarters." },
      "[LEAGUE NAME] HQ": { eyebrow: "LEAGUE HEADQUARTERS", title: "[LEAGUE NAME] HQ", description: "A dedicated headquarters destination for the selected league." },
      "DRL HQ": { eyebrow: "SPORT HEADQUARTERS", title: "DIGITAL RUGBY LEAGUE", description: "The men's rugby league competition environment." },
      "DRLW HQ": { eyebrow: "SPORT HEADQUARTERS", title: "DIGITAL RUGBY LEAGUE WOMEN'S", description: "The independent women's rugby league competition environment." },
      "Coaches Lounge": { eyebrow: "COMMUNITY", title: "COACHES LOUNGE", description: "The community space for franchise owners and coaches." },
      "Personal Inbox": { eyebrow: "COACHES LOUNGE / DIRECT MESSAGES", title: "COACHES BOX", description: "Your personal inbox for direct manager-to-manager conversations." },
      "Group Inbox": { eyebrow: "COACHES LOUNGE / GROUP CONVERSATIONS", title: "GROUP INBOX", description: "Your group conversations, including permanent Coaches Box league groups." },
      "Notifications": { eyebrow: "NOTIFICATION CENTRE", title: "NOTIFICATIONS", description: "Notifications from your headquarters, community and active competitions." },
      "DRL Classic": { eyebrow: "ACTIVE COMPETITIONS", title: "DRL CLASSIC", description: "Digital Rugby League Classic competition." },
      "DRL Draft": { eyebrow: "ACTIVE COMPETITIONS", title: "DRL DRAFT", description: "Digital Rugby League Draft competition." },
      "DRLW Classic": { eyebrow: "ACTIVE COMPETITIONS", title: "DRLW CLASSIC", description: "Digital Rugby League Women's Classic competition." },
      "DRLW Draft": { eyebrow: "ACTIVE COMPETITIONS", title: "DRLW DRAFT", description: "Digital Rugby League Women's Draft competition." },
      "System": { eyebrow: "SETTINGS", title: "SYSTEM", description: "System preferences will be available when account settings are connected." },
      "Display": { eyebrow: "SETTINGS", title: "DISPLAY", description: "Display preferences will be available when account settings are connected." },
      "Sound": { eyebrow: "SETTINGS", title: "SOUND", description: "Sound preferences will be available when account settings are connected." },
      "Usage": { eyebrow: "SETTINGS", title: "USAGE", description: "Usage information will be available when account services are connected." },
      "Privacy": { eyebrow: "SETTINGS", title: "PRIVACY", description: "Privacy controls will be available when account services are connected." },
      "Account": { eyebrow: "SETTINGS", title: "ACCOUNT", description: "Account management will be available when authentication is connected." }
    };
    const selected = copy[view];
    return <section className="dfmd-subpage">
      <p className="dfmd-eyebrow">{selected.eyebrow}</p>
      <h1>{selected.title}</h1>
      <p className="dfmd-subpage-description">{selected.description}</p>
      <div className="dfmd-unavailable">
        <span className="dfmd-unavailable-mark">DFM</span>
        <div><strong>APPLICATION SERVICE NOT CONNECTED</strong><p>This navigation destination is in place. Live records, messages, notification counts and account actions will appear when their authorised services are connected.</p></div>
      </div>
    </section>;
  };

  return <main className="dfmd-shell" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
    <header className="dfmd-header">
      <button className="dfmd-menu-button" type="button" aria-label="Open navigation menu" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}><span/><span/><span/></button>
      <button className="dfmd-brand" type="button" onClick={() => choose("Dash")} aria-label="DFM Dash home"><strong>DFM</strong><span>DIGITAL FRANCHISE MANAGER</span></button>
      <div className="dfmd-header-right"><button type="button" className="dfmd-account-link" onClick={onEnterAccount}>{accountLabel}</button></div>
    </header>

    {drawerOpen && <button className="dfmd-scrim" aria-label="Close navigation menu" onClick={closeDrawer}/>}
    <aside className={drawerOpen ? "dfmd-drawer is-open" : "dfmd-drawer"} aria-label="DFM navigation" aria-hidden={!drawerOpen} inert={!drawerOpen}>
      <div className="dfmd-drawer-head"><div><strong>DFM</strong><span>HEADQUARTERS MENU</span></div><button type="button" onClick={closeDrawer} aria-label="Close navigation">×</button></div>
      <nav className="dfmd-drawer-scroll">
        <DrawerGroup title="HEADQUARTERS" count>
          <button type="button" className="dfmd-nav-item" onClick={() => { closeDrawer(); onEnterNewsroom(); }}>Newsroom</button>
          <button type="button" className="dfmd-nav-item" onClick={() => { closeDrawer(); onEnterFranchiseHQ(); }}>Franchise HQ</button>
          {(["DFM HQ", "[LEAGUE NAME] HQ", "DRL HQ", "DRLW HQ"] as DashView[]).map(item => <button className="dfmd-nav-item" key={item} onClick={() => activate(item)}><span>{item}</span><NotificationMark/></button>)}
        </DrawerGroup>
        <DrawerGroup title="COACHES LOUNGE">
          <button className="dfmd-nav-item" onClick={() => activate("Personal Inbox")}><span><b>Coaches Box</b><small>Personal Inbox · Direct messages</small></span><NotificationMark/></button>
          <button className="dfmd-nav-item" onClick={() => activate("Group Inbox")}><span>Group Inbox<small>All group conversations</small></span><NotificationMark/></button>
          <button className="dfmd-nav-item" onClick={() => activate("Notifications")}><span>Notifications</span><NotificationMark/></button>
        </DrawerGroup>
        <DrawerGroup title="ACTIVE COMPETITIONS" count>
          {competitionItems.map(item => <button className="dfmd-nav-item" key={item} onClick={() => activate(item)}><span>{item}</span><NotificationMark/></button>)}
        </DrawerGroup>
        <DrawerGroup title="SETTINGS">
          {settingsItems.map(item => <button className="dfmd-nav-item" key={item} onClick={() => activate(item)}><span>{item}</span></button>)}
        </DrawerGroup>
      </nav>
      <button className="dfmd-logout" type="button" onClick={() => { closeDrawer(); onEnterAccount(); }}>ACCOUNT / SIGN OUT</button>
    </aside>

    <div className="dfmd-content">
      {view === "Dash" ? <>
        <section className="dfmd-welcome">
          <div><p className="dfmd-eyebrow">DIGITAL FRANCHISE MANAGER / HEADQUARTERS</p><h1>YOUR<br/><em>DFM DASH.</em></h1><p>One franchise. Multiple sporting environments. Your headquarters starts here.</p></div>
          <div className="dfmd-welcome-mark" aria-hidden="true"><span>DFM</span><i/></div>
        </section>

        <section className="dfmd-rank-card" aria-label="User rank">
          <div className="dfmd-rank-icon">01</div>
          <div className="dfmd-rank-copy"><span>USER RANK</span><strong>RANK DATA NOT CONNECTED</strong><small>Your franchise rank and progression will appear here.</small></div>
          <span className="dfmd-card-arrow">↗</span>
        </section>

        <section className="dfmd-destination-list" aria-label="DFM Dash destinations">
          <button type="button" className="dfmd-destination" onClick={onEnterNewsroom}><span className="dfmd-destination-index">01 / PLATFORM MEDIA</span><strong>NEWSROOM</strong><small>Platform announcements; publication feed not connected.</small><b>OPEN NEWSROOM ↗</b></button>
          <button className="dfmd-destination dfmd-franchise" onClick={onEnterFranchiseHQ}>
            <span className="dfmd-destination-index">02 / YOUR ORGANISATION</span><strong>FRANCHISE HQ</strong><small>Explore the existing local development preview. Live franchise ownership and balances are not connected.</small><b>ENTER HEADQUARTERS ↗</b>
          </button>
          <button className="dfmd-destination dfmd-drl" onClick={onEnterDigitalRugbyLeague}>
            <span className="dfmd-destination-index">03 / MEN'S COMPETITION</span><strong>DIGITAL RUGBY LEAGUE</strong><small>Enter the men's rugby league environment.</small><b>ENTER DRL ↗</b>
          </button>
          <button type="button" className="dfmd-destination dfmd-drl" onClick={onEnterClassicCup}><span className="dfmd-destination-index">MVP / SALARY-CAP FANTASY</span><strong>DRL CLASSIC CUP</strong><small>Existing competition workspace. Live roster, scoring and progression require secured services.</small><b>OPEN CLASSIC CUP ↗</b></button>
          <button type="button" className="dfmd-destination" onClick={onEnterDraftPremiership}><span className="dfmd-destination-index">DEFERRED / ARCHIVE PREVIEW</span><strong>DRL DRAFT PREMIERSHIP</strong><small>Existing Draft archive and foundation retained; live gameplay deferred.</small><b>OPEN DRAFT PREVIEW ↗</b></button>
          <button className="dfmd-destination dfmd-drlw" onClick={onEnterDigitalRugbyLeagueWomens}>
            <span className="dfmd-destination-index">DEFERRED / WOMEN’S COMPETITION</span><strong>DIGITAL RUGBY LEAGUE WOMEN'S</strong><small>Independent women's competition foundation preview; gameplay deferred.</small><b>ENTER DRLW ↗</b>
          </button>
          <button className="dfmd-destination dfmd-community" onClick={() => choose("Coaches Lounge")}>
            <span className="dfmd-destination-index">05 / COMMUNITY</span><strong>COACHES LOUNGE</strong><small>Connect with other franchise owners and coaches.</small><b>OPEN COMMUNITY ↗</b>
          </button>
        </section>
        <p className="dfmd-footnote">DFM PLATFORM · LIVE ACCOUNT AND COMPETITION SERVICES WILL DISPLAY VERIFIED INFORMATION WHEN CONNECTED</p>
      </> : renderView()}
    </div>
  </main>;
}
