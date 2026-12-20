import {verify,analyze,steps,strategies,signalMetric} from "/analysis.js?v=131";
import {createChart} from "/chart.js?v=131";
const $=x=>document.getElementById(x),embedded=new URL(location.href).searchParams.has("embed")&&parent!==window;
if(embedded)document.body.classList.add("embed");
const bookmark="javascript:void(document.head.appendChild(Object.assign(document.createElement('script'),{src:'"+location.origin+"/l.js'})))";
$("bookmark").textContent=bookmark;$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(bookmark);$("copyStatus").textContent="Copied. Paste into the URL field of a bookmark."}catch{$("copyStatus").textContent="Select and copy the code manually."}};
const allowedOrigin=o=>{try{const u=new URL(o);return u.protocol==="https:"&&/^(?:[a-z0-9-]+\.)*(?:qxbroker\.com|qxbroker\.io|quotex\.com|quotex\.io)$/i.test(u.hostname)}catch{return false}};
let parentOrigin=null,detected="",catalog=[],data=null,verified=null,busy=false,requests=0,saved=0,offset=0,latestResult=null,cacheId="",chartMatchId="",lastKey="",rateHold=0,marketGeneration=0;
const state=()=>({symbol:$("pair").value,tf:$("tf").value,key:$("key").value.trim()});
const idOf=s=>s.symbol+"|"+s.tf;
const mode=()=>document.querySelector('input[name="strategy"]:checked')?.value||"normal";
const setDiagnostic=(message="")=>{$("scanDiagnostic").hidden=!message;$("scanDiagnostic").textContent=message};
const previewAlert=d=>d?.login_required||d?.tier==="preview"||Number(d?.delayed_minutes)>0;
function clearResult(msg="Refresh the chart and confirm the match."){setDiagnostic();latestResult=null;$("result").className="result";$("result").replaceChildren();const t=document.createElement("strong"),p=document.createElement("p");t.textContent="AWAITING SCAN";p.textContent=msg;$("result").append(t,p);$("timing").hidden=true;$("details").hidden=true;$("history").textContent=""}
function output(t,msg,cls="warn",metric=null){$("result").className="result "+cls;$("result").replaceChildren();const a=document.createElement("strong"),b=document.createElement("p");a.textContent=t;b.textContent=msg;$("result").append(a);if(metric){const row=document.createElement("div"),label=document.createElement("span"),value=document.createElement("b"),note=document.createElement("small");row.className="signal-metric";label.textContent=metric.label;value.textContent=metric.value;note.textContent=metric.note;row.append(label,value,note);$("result").append(row)}$("result").append(b)}
function clearMarket(){marketGeneration++;data=null;verified=null;cacheId="";chartMatchId="";$("match").checked=false;clearResult();$("price").textContent="—";$("lastBar").textContent="No market data";$("chartTitle").textContent="OTC candlesticks";$("connection").className="pill";$("connection").textContent="NOT CONNECTED";$("feed").textContent="Chart uses received data only. No simulated candles.";chart.setData([],steps[$("tf").value])}
$("pair").onchange=()=>{if(detected&&$("pair").value!==detected)$("detection").textContent="Selected asset differs from detected Quotex chart.";clearMarket()};
$("tf").onchange=clearMarket;$("key").oninput=()=>{if($("key").value!==lastKey){lastKey=$("key").value;clearMarket()}};for(const item of document.querySelectorAll('input[name="strategy"]'))item.addEventListener("change",()=>{const m=mode();$("selectedStrategy").textContent=({normal:"NORMAL",mkt:"MKT",price:"PRICE ACTION",mix:"MIX"})[m];$("strategyDescription").textContent=strategies[m].description;clearResult("Strategy changed. Get Signal again using the same candle cache.")});
$("match").onchange=()=>{if($("match").checked&&!verified){$("match").checked=false;clearResult("Refresh and compare fresh candles first.");return}chartMatchId=$("match").checked&&data?idOf(state()):"";if(!$("match").checked)clearResult("Chart must be compared first.")};
const parentMessage=type=>{if(embedded&&parentOrigin)parent.postMessage({type},parentOrigin)};
$("close").onclick=()=>parentMessage("ods-close");$("remove").onclick=()=>{clearMarket();$("key").value="";parentMessage("ods-remove")};
window.addEventListener("message",e=>{if(!embedded||e.source!==parent||!allowedOrigin(e.origin))return;parentOrigin=e.origin;if(e.data?.type==="ods-hidden"){$("match").checked=false;chartMatchId="";clearResult("Compare the chart again after reopening.");return}if(e.data?.type==="ods-asset"){const s=typeof e.data.symbol==="string"?e.data.symbol:"";if(s===detected)return;detected=s;const option=catalog.find(x=>x.symbol===s);if(option){$("pair").value=s;clearMarket();$("detection").textContent="Detected selection: "+option.name+" · verify below."}else{$("detection").textContent="Asset auto-detection unavailable. Select and confirm manually.";clearMarket()}}});
if(embedded)parent.postMessage({type:"ods-ready"},"*");
async function request(body){if(Date.now()<rateHold)throw Error("Rate limited. Wait one minute before retrying.");requests++;updateRequests();const before=Date.now(),r=await fetch("/api/data",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});let j;try{j=await r.json()}catch{throw Error("Server did not return market data.")}if(r.status===429)rateHold=Date.now()+60000;if(!r.ok)throw Error(j.error||"Market request failed.");if(j.now)offset=j.now-(before+Date.now())/2;return j}
function updateRequests(){$("requests").textContent=requests+" provider requests · "+saved+" cached repeats saved"}
async function loadCatalog(){try{$("catalog").disabled=true;const r=await request({kind:"catalog"});if(!r.symbols?.length)throw Error("OTC catalogue empty.");catalog=r.symbols;const current=$("pair").value;$("pair").replaceChildren();const ph=document.createElement("option");ph.value="";ph.textContent="Select asset ("+catalog.length+")";$("pair").append(ph);for(const x of catalog){const o=document.createElement("option");o.value=x.symbol;o.textContent=x.name+(x.active===false?" · Closed":"");$("pair").append(o)}if(catalog.some(x=>x.symbol===detected))$("pair").value=detected;else if(catalog.some(x=>x.symbol===current))$("pair").value=current;$("detection").textContent=detected?"Detected: "+detected+" · verify below.":"Select the asset shown on your Quotex chart."}catch(e){$("pair").replaceChildren(new Option("Catalogue unavailable",""));$("detection").textContent=e.message}finally{$("catalog").disabled=false}}
$("catalog").onclick=loadCatalog;
function format(t){const z=Number($("zone").value)*3600;return new Date((t+z)*1000).toISOString().slice(11,19)}
const chart=createChart($("chart"),format);
$("zoomOut").onclick=()=>chart.zoom(.22);$("zoomIn").onclick=()=>chart.zoom(-.22);
function showChart(d){const a=d.candles.filter(c=>[c.open,c.high,c.low,c.close,c.time].every(Number.isFinite)).sort((a,b)=>a.time-b.time);chart.setData(a,steps[d.tf]);const l=a.at(-1);const name=catalog.find(x=>x.symbol===d.symbol)?.name||d.symbol;$("chartTitle").textContent=name+" · "+d.tf;$("price").textContent=l?Number(l.close).toPrecision(8):"—";$("lastBar").textContent=l?"Last bar "+format(l.time)+(l.complete?" · Closed":" · Forming"):"No candles";$("connection").textContent=previewAlert(d)?"DELAYED / PREVIEW":verified?"FRESH DATA":"UNVERIFIED";$("connection").className="pill"+(verified?" ok":"");$("feed").textContent=previewAlert(d)?"Delayed preview; signals disabled.":verified?"Quotex-labelled OTCFeed candles · compare against broker chart.":"Feed freshness or market status could not be confirmed."}
async function fetchChart(force=false,s=state()){
 if(!s.symbol||!s.key)throw Error("Select an asset and enter your OTCFeed API key.");
 if(detected&&detected!==s.symbol)throw Error("Detected asset differs from the selected pair.");
 if(!force&&data&&cacheId===idOf(s)&&verified){try{verified=verify(data,s.symbol,s.tf,Date.now()+offset);saved++;updateRequests();return data}catch{}}
 const g=marketGeneration;let d=await request({kind:"candles",symbol:s.symbol,tf:s.tf,key:s.key});
 if(g!==marketGeneration||idOf(state())!==idOf(s)||state().key!==s.key)throw Error("Settings changed during the request. Refresh again.");
 data=d;cacheId=idOf(s);verified=null;try{verified=verify(d,s.symbol,s.tf,Date.now()+offset)}catch(e){$("match").checked=false;chartMatchId="";showChart(d);throw e}showChart(d);return d;
}
function durationText(step){return step>=3600?(step/3600)+" h":(step/60)+" min"}
function dateAt(t){return new Date((t+Number($("zone").value)*3600)*1000).toISOString().slice(0,10)}
function refreshTiming(){
 if(!latestResult)return;
 const {target,expiry,step}=latestResult,now=(Date.now()+offset)/1000;
 $("entry").textContent=format(target);$("expiry").textContent=format(expiry);
 $("entryDate").textContent=dateAt(target);$("expiryDate").textContent=dateAt(expiry);
 $("duration").textContent=durationText(step);$("tzLabel").textContent=$("zone").selectedOptions[0].textContent;
 const remaining=Math.max(0,Math.ceil((now<target?target:expiry)-now));
 const str=Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0");
 $("windowStatus").textContent=now<target?"NEXT CANDLE WINDOW":now<expiry?"TARGET CANDLE IN PROGRESS":"TARGET WINDOW CLOSED";
 $("countdown").textContent=now<target?"Starts in "+str:now<expiry?"Ends in "+str:"Ended";
 if(now>=expiry&&latestResult.heading){const h=$("result").querySelector("strong");if(h)h.textContent=latestResult.heading+" · ENDED";$("result").className="result warn";}
}
async function run(generate){
 if(busy)return;busy=true;$("generate").disabled=$("refresh").disabled=true;$("generate").firstChild.textContent=generate?"SCANNING… ":"GET SIGNAL ";
 const s=state();
 const oldMatch=$("match").checked&&chartMatchId===idOf(s);
 try{
  if(generate){setDiagnostic();latestResult=null;$("timing").hidden=true;$("details").hidden=true;$("history").textContent="";output("SCANNING…","Checking freshness and indicator agreement.","")}
  await fetchChart(!generate,s);
  if(!generate){clearResult("Compare your chart against Quotex, then confirm the match.");$("match").checked=false;chartMatchId="";return}
  if(!oldMatch||!$("match").checked||chartMatchId!==idOf(s)){clearResult("Fresh chart loaded. Compare with Quotex, tick the checkbox, then tap Get Signal.");return}
  const v=verify(data,s.symbol,s.tf,Date.now()+offset),a=analyze(v.previous,v.step,mode());
  if(v.target*1000-(Date.now()+offset)<1500)throw Error("Target candle is about to open. Try again after it opens.");
  const directional=a.direction==="UP"||a.direction==="DOWN",weak=!directional&&a.bias!=="NEUTRAL";
  const heading=directional?(a.direction==="UP"?"↑ UP":"↓ DOWN"):weak?(a.bias==="UP"?"↑ UP · LOW AGREEMENT":"↓ DOWN · LOW AGREEMENT"):"NEUTRAL · NO DIRECTION";
  output(heading,a.strategy+" · "+a.description+" "+a.regime+" · "+a.agreement+" aligned / "+a.opposition+" opposed",directional?(a.direction==="UP"?"up":"down"):"warn",signalMetric(a));
  setDiagnostic("DATA VERIFIED · "+v.previous.length+" consecutive closed candles · "+a.strategy+" · indicator score "+a.score.toFixed(2)+" (not win probability)");
  latestResult={target:v.target,expiry:v.expiry,step:v.step,heading};$("timing").hidden=a.bias==="NEUTRAL";refreshTiming();
  $("history").textContent=a.bias==="NEUTRAL"?"Historical rate not applicable to a neutral reading.":"";
  $("details").hidden=false;$("votes").replaceChildren();
  for(const x of a.vote){const r=document.createElement("div"),name=document.createElement("span"),val=document.createElement("b");name.textContent=x.name;val.textContent=x.value+" · "+(x.v>0?"↑":x.v<0?"↓":"—");r.append(name,val);$("votes").append(r)}
  if(embedded||innerWidth<800)$("result").scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }catch(e){
  latestResult=null;$("timing").hidden=true;$("details").hidden=true;$("history").textContent="";output("NO SIGNAL",e.message);setDiagnostic("DATA OR SETUP BLOCKED · strategy not evaluated. Check API access, candle freshness, market status and chart match.");
 }finally{busy=false;$("generate").disabled=$("refresh").disabled=false;$("generate").firstChild.textContent="GET SIGNAL "}
}
$("refresh").onclick=()=>run(false);$("generate").onclick=()=>run(true);
setInterval(()=>{const now=Date.now()+offset;$("clock").textContent=format(now/1000);refreshTiming()},250);
$("zone").onchange=()=>{if(data)showChart(data);refreshTiming()};
chart.setData([],60);loadCatalog();
