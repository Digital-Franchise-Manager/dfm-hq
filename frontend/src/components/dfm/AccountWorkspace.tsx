import { useRef, useState, type FormEvent } from "react";
import { supabase } from "../../utils/supabaseClient";
import { authRedirect, passwordMeetsMinimum, verifyGatewaySession } from "../../dfm/auth/account-policy";
import type { AccountState } from "../../dfm/auth/useDfmAccount";
import type { DfmRoute } from "../../dfm/navigation/routes";
import "./AccountWorkspace.css";

export type AccountPage = "account"|"login"|"register"|"recovery"|"resetPassword"|"authCallback";
type Props = {page:AccountPage; state:AccountState; onNavigate:(route:DfmRoute)=>void; onRetry:()=>void; onRecoveryComplete:()=>void};

export default function AccountWorkspace({page,state,onNavigate,onRetry,onRecoveryComplete}:Props) {
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [confirm,setConfirm] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const action = useRef(false);
  const client = supabase;
  const verified = state.status === "verified";
  const canReset = verified && state.recovery;
  const run = async (work:()=>Promise<void>) => {
    if(action.current || !client) return;
    action.current=true; setBusy(true); setMessage("");
    try { await work(); } catch { setMessage("The account service could not complete this request. Try again later."); }
    finally { action.current=false; setBusy(false); setPassword(""); setConfirm(""); }
  };
  const signOut = () => void run(async()=>{
    if(!client) return;
    const {error}=await client.auth.signOut({scope:"local"});
    if(error) {setMessage("Sign-out could not be confirmed. Retry before leaving this device.");return;}
    onRecoveryComplete();
    onNavigate("login");
  });
  const submit = (event:FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if(!client) return;
    if((page==="register" || page==="resetPassword") && (!passwordMeetsMinimum(password) || password!==confirm)) {
      setMessage("Use matching passwords of at least 12 characters and at most 72 UTF-8 bytes.");
      return;
    }
    void run(async()=>{
      if(page==="login") {
        const {error}=await client.auth.signInWithPassword({email:email.trim(),password});
        if(error) {setMessage("Sign-in failed. Check your details, email confirmation or recovery options.");return;}
        onNavigate("account");
      } else if(page==="register") {
        const {error}=await client.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:authRedirect(window.location.origin,"confirmation")}});
        setMessage(error ? "Registration could not be completed. Try again later or use account recovery." : "If confirmation is required, follow the link sent to your email. If you already have an account, sign in or recover it.");
      } else if(page==="recovery") {
        // Do not disclose whether an address is registered.
        await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:authRedirect(window.location.origin,"recovery")});
        setMessage("If the account is eligible, a recovery email will be sent. Open the link in this same browser. Check your spam folder or retry later.");
      } else if(page==="resetPassword" && canReset) {
        const {data,error}=await client.auth.getUser();
        if(error || data.user?.id!==state.user?.id || data.user?.is_anonymous===true) {setMessage("Recovery session could not be verified. Request another link.");return;}
        const updated=await client.auth.updateUser({password});
        if(updated.error) {setMessage("Password update failed. Request a new recovery link or try again.");return;}
        onRecoveryComplete();
        setMessage("Password updated. Sign out and sign in again with your new password.");
      }
    });
  };
  const checkGateway=()=>void run(async()=>{
    if(!client || state.status!=="verified") return;
    const {data,error}=await client.auth.getSession();
    if(error || !data.session || data.session.user.id!==state.user.id) {setMessage("Session changed. Sign in again.");return;}
    const ok=await verifyGatewaySession(data.session.access_token,state.user.id);
    setMessage(ok ? "DFM API verified this session." : "DFM API verification failed or is unavailable. No ownership access is granted.");
  });
  const titles:Record<AccountPage,string>={account:"Your account",login:"Sign in",register:"Create account",recovery:"Account recovery",resetPassword:"Choose a new password",authCallback:"Email confirmation"};
  const formPage=page==="login"||page==="register"||page==="recovery"||(page==="resetPassword"&&canReset);
  return <main className="dfm-account">
    <header><button type="button" onClick={()=>onNavigate("dashboard")} disabled={busy||canReset}>← DFM Dashboard</button><span>DFM / ACCOUNT</span></header>
    <section className="dfm-account-card">
      <h1>{titles[page]}</h1>
      {state.status==="unconfigured" ? <p role="status">Authentication is not configured in this environment. Account actions are unavailable.</p> :
       state.status==="checking" ? <p role="status">Verifying your session…</p> :
       state.status==="unavailable" ? <><p role="alert">Your session could not be verified. No account access is granted.</p><button type="button" onClick={onRetry} disabled={busy}>Retry verification</button><button type="button" disabled={busy} onClick={signOut}>Sign out</button></> :
       verified && !canReset && page!=="resetPassword" ? <>
         <p role="status">Signed in — identity verified by Supabase Auth.</p>
         <dl><dt>Email</dt><dd>{state.user.email ?? "Not supplied"}</dd><dt>Account creation</dt><dd>{state.user.created_at ? new Date(state.user.created_at).toLocaleDateString("en-AU") : "Not supplied"}</dd></dl>
         <p>Continue to franchise identity after verification. Establishment and gameplay persistence remain subject to release approval.</p>
         <button type="button" disabled={busy} onClick={()=>onNavigate("franchiseCreate")}>{page==="register"||page==="authCallback"?"Continue registration — franchise identity":"My franchise identity"}</button>
         <button type="button" disabled={busy} onClick={checkGateway}>Verify DFM API session</button>
         <button type="button" disabled={busy} onClick={signOut}>Sign out of this device</button>
       </> : formPage ? <form onSubmit={submit}>
         {page!=="resetPassword" && <label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required maxLength={254}/></label>}
         {page!=="recovery" && <label>{page==="login"?"Password":"New password"}<input type="password" autoComplete={page==="login"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} required maxLength={128}/></label>}
         {(page==="register"||page==="resetPassword") && <label>Confirm password<input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required maxLength={128}/><small>At least 12 characters; maximum 72 UTF-8 bytes.</small></label>}
         {page==="recovery" && <p>Use the same browser and domain when opening your recovery link.</p>}
         <button type="submit" disabled={busy}>{busy?"Working…":page==="login"?"Sign in":page==="register"?"Register":page==="recovery"?"Send recovery email":"Update password"}</button>
         {canReset && <button type="button" disabled={busy} onClick={signOut}>Cancel and sign out</button>}
       </form> : page==="resetPassword" ? <><p>There is no verified password-recovery session. If you just updated your password, sign out and sign in again; otherwise request a new link.</p>{verified && <button type="button" disabled={busy} onClick={signOut}>Sign out</button>}</> :
       <p>{page==="authCallback"?"Confirmation is not verified yet. Sign in or request a new recovery link.":"Sign in or register to access your account."}</p>}
      {message && <p className="dfm-account-message" role="status">{message}</p>}
      {!canReset && !verified && state.status!=="checking" && <nav aria-label="Account navigation">
        <button type="button" disabled={busy} onClick={()=>onNavigate("login")}>Sign in</button>
        <button type="button" disabled={busy} onClick={()=>onNavigate("register")}>Register</button>
        <button type="button" disabled={busy} onClick={()=>onNavigate("recovery")}>Forgot password?</button>
      </nav>}
    </section>
  </main>;
}
