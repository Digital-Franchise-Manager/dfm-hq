import React, { useState } from "react";
type Market = "rfa" | "fa";
export function DraftWaiverPanel({ initialMarket = "rfa" }: { initialMarket?: Market }) {
  const [market,setMarket]=useState<Market>(initialMarket);
  return <section className="drldp-module"><header><span>PLAYER ACQUISITION</span><h3>WAIVER & FREE AGENT MARKET</h3></header><div className="drldp-market-tabs"><button className={market==="rfa"?"active":""} onClick={()=>setMarket("rfa")}>RFA <small>Restricted Free Agents</small></button><button className={market==="fa"?"active":""} onClick={()=>setMarket("fa")}>FA <small>Free Agents</small></button></div><div className="drldp-module-state"><b>{market==="rfa"?"RESTRICTED FREE AGENT":"FREE AGENT"} SERVICE NOT CONNECTED</b><p>Eligible players, waiver priority, claim windows, roster moves and free-agent availability will be provided by the Waiver Engine.</p></div></section>;
}