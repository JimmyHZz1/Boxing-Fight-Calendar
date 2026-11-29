/* F1 Timing Feed Lab — visual verification using OpenF1's free historical API.
   This is an archive/session snapshot, not a live F1 SignalR connection. */
(() => {
"use strict";
const root=document.getElementById("f1-grand-prix-content");
if(!root)return;
const API="https://api.openf1.org/v1";
let sessions=[],activeSession=null,busy=false;
const $=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const fmtTime=v=>{if(v==null||v==="")return "—";if(typeof v==="number")return v.toFixed(3)+"s";return String(v);};
const latestBy=(rows,key)=>{const m=new Map();for(const r of rows||[]){const old=m.get(r[key]);if(!old||String(r.date||"")>String(old.date||""))m.set(r[key],r);}return m;};
const request=async(path)=>{const r=await fetch(API+path,{cache:"no-store"});if(!r.ok)throw new Error("OpenF1 returned HTTP "+r.status+" for "+path.split("?")[0]);return r.json();};
const status=(parent,label,value)=>{const item=$("div","f1-feed-stat");item.append($("small","",label),$("strong","",value));parent.append(item);};
function panel(){
 const box=$("section","f1-feed-lab");
 const head=$("div","f1-feed-lab-head");
 const title=$("div","");
 title.append($("span","f1-feed-kicker","F1 TIMING DATA · TEST LAB"),$("h2","","Timing feed preview"),$("p","","A visual check of positions, gaps, lap times and tyre information using the free OpenF1 historical data feed."));
 const controls=$("div","f1-feed-controls");
 const select=$("select","f1-feed-session-select");select.setAttribute("aria-label","Choose a race session");
 const refresh=$("button","f1-feed-refresh","↻ RUN DATA TEST");refresh.type="button";
 controls.append(select,refresh);head.append(title,controls);box.append(head);
 const state=$("div","f1-feed-status");state.setAttribute("role","status");state.setAttribute("aria-live","polite");state.textContent="Checking available race sessions…";box.append(state);
 const stats=$("div","f1-feed-stats");box.append(stats);
 const tableWrap=$("div","f1-feed-table-wrap");const table=$("table","f1-feed-table");
 table.innerHTML="<thead><tr><th>POS</th><th>DRIVER</th><th>GAP</th><th>INTERVAL</th><th>LAP</th><th>LAST LAP</th><th>TYRE</th></tr></thead><tbody><tr><td colspan=\"7\">Waiting for data…</td></tr></tbody>";
 tableWrap.append(table);box.append(tableWrap);
 const foot=$("div","f1-feed-foot");
 foot.append($("span","","SOURCE: OPENF1 · HISTORICAL SESSION DATA"),$("span","","NOT A LIVE SIGNALR CONNECTION"));
 box.append(foot);
 const signal=$("div","f1-feed-signal");
 signal.append($("strong","","Direct F1 live feed"),$("span","","Not connected in this preview. The undocumented F1 SignalR stream still needs a separate live-session connection test."));
 box.append(signal);
 refresh.addEventListener("click",()=>loadSelected());
 select.addEventListener("change",()=>{activeSession=sessions.find(s=>String(s.session_key)===select.value)||null;loadSelected();});
 return {box,state,stats,table,select,refresh};
}
let ui=null;
async function loadSessions(){
 ui.state.textContent="Checking OpenF1 historical session access…";
 const year=new Date().getUTCFullYear();
 let found=[];
 for(const y of [year,year-1]){
  try{const rows=await request("/sessions?year="+y+"&session_name=Race");found.push(...rows);}
  catch(e){if(y===year)throw e;}
 }
 sessions=found.filter(s=>s.session_key!=null).sort((a,b)=>String(b.date_start||"").localeCompare(String(a.date_start||"")));
 if(!sessions.length)throw new Error("No race sessions were returned by OpenF1.");
 ui.select.replaceChildren();
 sessions.forEach(s=>{const o=$("option","",(s.meeting_name||"Grand Prix")+" · "+new Date(s.date_start).toLocaleDateString("en-GB")+" · "+(s.year||""));o.value=String(s.session_key);ui.select.append(o);});
 activeSession=sessions[0];ui.select.value=String(activeSession.session_key);
 await loadSelected();
}
async function loadSelected(){
 if(!activeSession||busy)return;
 busy=true;ui.refresh.disabled=true;ui.refresh.textContent="TESTING…";
 ui.state.textContent="Loading session, drivers, positions, intervals, laps and tyre stints…";
 ui.stats.replaceChildren();
 ui.table.querySelector("tbody").replaceChildren();
 try{
  const key=encodeURIComponent(activeSession.session_key);
  const [drivers,positions,intervals,laps,stints]=await Promise.all([
   request("/drivers?session_key="+key),
   request("/position?session_key="+key),
   request("/intervals?session_key="+key),
   request("/laps?session_key="+key),
   request("/stints?session_key="+key)
  ]);
  const p=latestBy(positions,"driver_number"),g=latestBy(intervals,"driver_number"),l=latestBy(laps,"driver_number"),t=latestBy(stints,"driver_number");
  const rows=drivers.map(d=>({d,p:p.get(d.driver_number),g:g.get(d.driver_number),l:l.get(d.driver_number),t:t.get(d.driver_number)}))
   .filter(x=>x.p||x.g||x.l).sort((a,b)=>(a.p?.position??99)-(b.p?.position??99));
  if(!rows.length)throw new Error("The session was found, but no timing rows were returned.");
  const lapNumbers=rows.map(x=>Number(x.l?.lap_number||0)).filter(Number.isFinite);
  const maxLap=Math.max(0,...lapNumbers);
  const latestDates=[...positions,...intervals,...laps].map(x=>x.date).filter(Boolean).sort();
  const lastUpdate=latestDates.at(-1);
  status(ui.stats,"SESSION",activeSession.session_name||"Race");
  status(ui.stats,"DRIVERS",String(rows.length));
  status(ui.stats,"LAP",maxLap?String(maxLap):"—");
  status(ui.stats,"LAST TIMESTAMP",lastUpdate?new Date(lastUpdate).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",second:"2-digit",timeZone:"UTC"})+" UTC":"—");
  rows.forEach(x=>{
   const tr=$("tr","");
   const team=(x.d.team_colour||"777777").replace("#","");
   const pos=x.p?.position??"—";
   const gap=x.g?.gap_to_leader;
   const interval=x.g?.interval;
   const lap=x.l?.lap_number??"—";
   const compound=x.t?.compound||"—";
   const age=x.t?.tyre_age_at_start;
   const cells=[String(pos),x.d.name_acronym||x.d.broadcast_name||x.d.full_name||("#"+x.d.driver_number),
    gap==null?"LEADER":fmtTime(gap),interval==null?"—":fmtTime(interval),String(lap),
    fmtTime(x.l?.lap_duration),compound+(age==null?"":" · "+age+"L")];
   cells.forEach((v,i)=>{const td=$("td",i===1?"f1-feed-driver":"",v);if(i===1){const dot=$("i","f1-feed-team-dot");dot.style.backgroundColor="#"+team;td.prepend(dot);}tr.append(td);});
   ui.table.querySelector("tbody").append(tr);
  });
  const sessionDate=activeSession.date_start?new Date(activeSession.date_start).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/London"})+" UK":"date unavailable";
  ui.state.textContent="DATA RECEIVED · "+(activeSession.meeting_name||"F1 session")+" · "+sessionDate+" · historical snapshot, not live.";
 }catch(e){
  ui.state.textContent="TEST FAILED · "+(e.message||"Unable to retrieve timing data.");
  ui.table.querySelector("tbody").replaceChildren(Object.assign($("tr",""),{innerHTML:"<td colspan=\"7\">No timing data available. The error above is the actual provider response; no sample values have been substituted.</td>"}));
 }finally{busy=false;ui.refresh.disabled=false;ui.refresh.textContent="↻ RUN DATA TEST";}
}
function attach(){
 if(!root.querySelector(".f1-feed-lab")){ui=panel();root.append(ui.box);if(!sessions.length)loadSessions().catch(e=>{ui.state.textContent="TEST FAILED · "+(e.message||"Could not load OpenF1.");});}
}
const observer=new MutationObserver(attach);
observer.observe(root,{childList:true});
if(root.childElementCount)attach();
})();
