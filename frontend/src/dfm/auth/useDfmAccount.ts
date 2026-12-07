import { useEffect, useRef, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../../utils/supabaseClient";
import { verifiedIdentityMatches } from "./account-policy";

export type AccountState =
  | {status:"unconfigured"|"checking"|"signed-out"|"unavailable"; user:null; recovery:false}
  | {status:"verified"; user:User; recovery:boolean};

const empty = (status:"unconfigured"|"checking"|"signed-out"|"unavailable"): AccountState =>
  ({status,user:null,recovery:false});

// A cached session is not proof of identity. Verify it with Auth's server.
export function useDfmAccount() {
  const [state,setState] = useState<AccountState>(() => empty(supabase ? "checking" : "unconfigured"));
  const [revision,setRevision] = useState(0);
  const recoveryUser = useRef<string | null>(null);
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let disposed = false;
    let sequence = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = (session: Session | null) => {
      const ticket = ++sequence;
      if (timer !== undefined) clearTimeout(timer);
      if (!session) {
        recoveryUser.current = null;
        setState(empty("signed-out"));
        return;
      }
      if (recoveryUser.current !== session.user.id) recoveryUser.current = null;
      setState(current => current.status === "verified" && current.user.id === session.user.id ? current : empty("checking"));
      // Do not call an async Supabase method inside onAuthStateChange's lock.
      timer = setTimeout(() => {
        void (async () => {
          try {
            const {data,error} = await client.auth.getUser(session.access_token);
            if (disposed || ticket !== sequence) return;
            if (error || !verifiedIdentityMatches(session.user.id,data.user)) {
              setState(empty("unavailable"));
              return;
            }
            if (data.user) setState({status:"verified",user:data.user,recovery:recoveryUser.current === data.user.id});
          } catch {
            if (!disposed && ticket === sequence) setState(empty("unavailable"));
          }
        })();
      },0);
    };
    const {data:{subscription}} = client.auth.onAuthStateChange((event,session) => {
      if (disposed) return;
      if (event === "PASSWORD_RECOVERY" && session) recoveryUser.current = session.user.id;
      if (event === "SIGNED_OUT") recoveryUser.current = null;
      check(session);
    });
    // INITIAL_SESSION from the SDK covers startup and retries.
    return () => { disposed = true; ++sequence; if(timer !== undefined) clearTimeout(timer); subscription.unsubscribe(); };
  },[revision]);
  const clearRecovery = () => {
    recoveryUser.current = null;
    setState(current => current.status === "verified" ? {...current,recovery:false} : current);
  };
  return {state,retry:() => setRevision(value=>value+1),clearRecovery};
}
