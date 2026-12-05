import {useEffect,useState} from "react";
import {createClient} from "@supabase/supabase-js";
import App from "./App";
const env=import.meta.env as Record<string,string|undefined>;
const url=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_ANON_KEY||env.VITE_SUPABASE_PUBLISHABLE_KEY;
const client=url&&key?createClient(url,key):null;
export default function AuthGate(){
 const [mode,setMode]=useState("loading"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[code,setCode]=useState(""),[factor,setFactor]=useState(""),[qr,setQr]=useState(""),[error,setError]=useState(""),[report,setReport]=useState("");
 async function route(){if(!client){setMode("unconfigured");return;}const {data:s}=await client.auth.getSession();if(!s.session){setMode("login");return;}const {data,error}=await client.rpc("dfm_account_destination");if(error||!["ceo","mfa","player"].includes(data)){setMode("blocked");return;}setMode(data);if(data==="ceo"&&!location.pathname.startsWith("/ceo"))history.replaceState(null,"","/ceo");if(data==="player"&&location.pathname.startsWith("/ceo"))history.replaceState(null,"","/");}
 useEffect(()=>{void route();const sub=client?.auth.onAuthStateChange(()=>{setMode("loading");setTimeout(()=>void route(),0);});return()=>sub?.data.subscription.unsubscribe();},[]);
 async function login(){if(!client)return;setError("");const {error}=await client.auth.signInWithPassword({email,password});setPassword("");if(error)setError("Sign-in failed");else await route();}
 async function setup(){if(!client)return;const {data,error}=await client.auth.mfa.listFactors();if(error){setError("MFA unavailable");return;}const existing=data.totp.find(f=>f.status==="verified");if(existing){setFactor(existing.id);return;}const enrolled=await client.auth.mfa.enroll({factorType:"totp"});if(enrolled.error){setError("Enrollment failed");return;}setFactor(enrolled.data.id);setQr(enrolled.data.totp.qr_code);}
 async function verify(){if(!client||!factor)return;const {error}=await client.auth.mfa.challengeAndVerify({factorId:factor,code});setCode("");if(error)setError("Verification failed");else{setQr("");await route();}}
 async function read(topic:string){if(!client)return;setReport("");const {data,error}=await client.rpc("dfm_aion_report",{p_topic:topic,p_limit:20});if(error)setError("Report unavailable or access denied");else setReport(JSON.stringify(data,null,2));}
 async function logout(){setReport("");await client?.auth.signOut();history.replaceState(null,"","/");setMode("login");}
 if(mode==="player")return <><button onClick={logout}>Sign out</button><App/></>;
 return <main style={{maxWidth:640,margin:"40px auto",padding:24}}><h1>{mode==="ceo"?"CEO_of_DFM":"Digital Franchise Manager"}</h1>{error&&<p role="alert">{error}</p>}
 {mode==="login"&&<form onSubmit={e=>{e.preventDefault();void login();}}><label>Email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button>Sign in</button></form>}
 {mode==="mfa"&&<section><h2>Creator verification</h2><button onClick={setup}>Set up or select authenticator</button>{qr&&<img src={qr} alt="Scan privately with authenticator"/>}<input aria-label="Authenticator code" inputMode="numeric" value={code} onChange={e=>setCode(e.target.value)}/><button onClick={verify}>Verify</button></section>}
 {mode==="ceo"&&<section><h2>AION — Private reports</h2>{["status","civilisations","history","millennium","wildlife","sports"].map(t=><button key={t} onClick={()=>void read(t)}>{t}</button>)}<pre style={{whiteSpace:"pre-wrap"}}>{report}</pre></section>}
 {mode==="loading"&&<p>Checking session…</p>}{mode==="unconfigured"&&<p>Authentication configuration required.</p>}{mode==="blocked"&&<p>Access unavailable.</p>}{["ceo","mfa","blocked"].includes(mode)&&<button onClick={logout}>Sign out</button>}</main>;
}