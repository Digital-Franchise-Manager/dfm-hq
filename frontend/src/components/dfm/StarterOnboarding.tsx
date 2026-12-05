import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { parseStarterFranchise, parseStarterIdentity, starterLogos, starterMascots, starterRegions } from "@dfm/contracts";
import type { StarterFranchise } from "@dfm/contracts";
import { supabase } from "../../utils/supabaseClient";
import "./StarterOnboarding.css";

type SessionState = { userId: string; token: string } | null | undefined;
type View = { kind: "loading" | "empty" | "unavailable" | "conflict" } |
  { kind: "ready"; value: StarterFranchise };

const path = "/api/v1/franchises";

export default function StarterOnboarding() {
  const [session, setSession] = useState<SessionState>(undefined);
  const [view, setView] = useState<View>({ kind: "loading" });
  const [revision, setRevision] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const retry = useRef<{ input: string; key: string } | null>(null);
  const activeSession = useRef<string | null>(null);
  const submitController = useRef<AbortController | null>(null);
  const userId = session?.userId;
  const token = session?.token;

  useEffect(() => {
    if (!supabase) { setSession(null); return; }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, current) => {
      const id = current?.user.id ?? null;
      if (id !== activeSession.current) {
        activeSession.current = id;
        submitController.current?.abort();
        retry.current = null;
        setView({ kind: "loading" });
        setBusy(false);
        setMessage("");
      }
      setSession(current ? { userId: current.user.id, token: current.access_token } : null);
    });
    return () => { subscription.unsubscribe(); submitController.current?.abort(); };
  }, []);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setView({ kind: "loading" });
    void (async () => {
      try {
        const response = await fetch(path, { headers: { Authorization: "Bearer " + token },
          credentials: "same-origin", signal: controller.signal });
        if (!controller.signal.aborted) {
          if (response.status === 404) { setView({ kind: "empty" }); return; }
          if (response.status === 409) { setView({ kind: "conflict" }); return; }
        }
        if (!response.ok) throw new Error();
        const value = parseStarterFranchise((await response.json()).data);
        if (!value) throw new Error();
        if (!controller.signal.aborted) setView({ kind: "ready", value });
      } catch {
        if (!controller.signal.aborted) setView({ kind: "unavailable" });
      }
    })();
    return () => controller.abort();
  }, [token, revision]);

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = supabase;
    if (!client || busy) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setBusy(true); setMessage("");
    try {
      await client.auth.signInWithOtp({ email,
        options: { shouldCreateUser: false, emailRedirectTo: window.location.origin + "/onboarding/franchise" }
      });
      setMessage("If your account can sign in, check your email for a sign-in link.");
    } catch { setMessage("Sign-in is unavailable right now. Try again shortly."); }
    finally { setBusy(false); }
  }

  async function createClub(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !userId || busy) return;
    const form = new FormData(event.currentTarget);
    const val = (name: string) => String(form.get(name) ?? "").trim();
    const identity = parseStarterIdentity({
      primary_name: val("primary_name"), secondary_name: val("secondary_name"),
      abbreviated_name: val("abbreviated_name").toUpperCase(),
      primary_colour: val("primary_colour").toLowerCase(), secondary_colour: val("secondary_colour").toLowerCase(),
      region: val("region"), mascot: val("mascot"), logo: val("logo")
    });
    if (!identity) { setMessage("Check the name, abbreviation, and choose two different colours."); return; }
    const input = JSON.stringify(identity);
    if (retry.current?.input !== input) retry.current = { input, key: crypto.randomUUID() };
    const controller = new AbortController();
    submitController.current?.abort();
    submitController.current = controller;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(path, {
        method: "POST", credentials: "same-origin", signal: controller.signal,
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json",
          "Idempotency-Key": retry.current.key },
        body: input
      });
      if (response.status === 409) {
        if (!controller.signal.aborted) setRevision((old) => old + 1);
        return;
      }
      if (!response.ok) throw new Error();
      const value = parseStarterFranchise((await response.json()).data);
      if (!value) throw new Error();
      if (!controller.signal.aborted) setView({ kind: "ready", value });
    } catch {
      if (!controller.signal.aborted) setMessage("The club could not be confirmed. Retry with the same details.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <main className="dfm-starter">
    <a href="/">Back to DFM HQ</a>
    <h1>Start your NRL franchise</h1>
    {!supabase ? <p>Sign-in is not configured here.</p> :
      session === undefined ? <p role="status">Checking your session…</p> :
      session === null ? <form onSubmit={sendLink}>
        <p>Sign in with your existing DFM account.</p>
        <label>Email <input type="email" name="email" autoComplete="email" required /></label>
        <button disabled={busy}>Send sign-in link</button>
      </form> :
      view.kind === "loading" ? <p role="status">Loading your franchise…</p> :
      view.kind === "unavailable" ? <><p>Franchise service is unavailable.</p>
        <button onClick={() => setRevision((old) => old + 1)}>Try again</button></> :
      view.kind === "conflict" ? <p>Your existing franchise has not been migrated to starter state. No second club was created.</p> :
      view.kind === "ready" ? <section aria-label="Your saved franchise">
        <img src={"/assets/dfm-starter-" + view.value.logo + ".svg"} alt="" width="64" height="64" />
        <h2>{view.value.primary_name} {view.value.secondary_name}</h2>
        <p>{view.value.region} · {view.value.mascot} · Level {view.value.progression.level}</p>
        <p>Community Ground · {view.value.venue.grid_width} × {view.value.venue.grid_height} plot</p>
        <p>{view.value.wallet.balance.toLocaleString()} virtual DFM credits</p>
        <a href="/">Return to HQ</a>
      </section> : <form onSubmit={createClub}>
        <p>Choose a fictional identity. Your community ground and virtual credits are created with your club.</p>
        <fieldset disabled={busy}>
          <legend>Club identity</legend>
          <label>Place or club name <input name="primary_name" minLength={2} maxLength={40} required /></label>
          <label>Team name <input name="secondary_name" minLength={2} maxLength={32} required /></label>
          <label>Abbreviation <input name="abbreviated_name" pattern="[A-Za-z0-9]{2,4}" required /></label>
          <label>Region <select name="region">{starterRegions.map(x => <option key={x}>{x}</option>)}</select></label>
          <label>Mascot <select name="mascot">{starterMascots.map(x => <option key={x}>{x}</option>)}</select></label>
          <label>Badge <select name="logo">{starterLogos.map(x => <option key={x}>{x}</option>)}</select></label>
          <label>Primary colour <input type="color" name="primary_colour" defaultValue="#173753" /></label>
          <label>Secondary colour <input type="color" name="secondary_colour" defaultValue="#ffdb52" /></label>
        </fieldset>
        <button disabled={busy}>{busy ? "Creating club…" : "Create franchise"}</button>
      </form>}
    {message && <p role="status">{message}</p>}
  </main>;
}
