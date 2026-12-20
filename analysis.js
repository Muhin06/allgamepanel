export const steps={"1m":60,"5m":300,"15m":900,"30m":1800,"1h":3600,"4h":14400,"1d":86400};
export const strategies={
 normal:{label:"NORMAL STRATEGY",description:"EMA trend, RSI, MACD and short-term momentum."},
 mkt:{label:"MKT STRATEGY",description:"Custom market structure, trend, range and pullback rules."},
 price:{label:"PRICE ACTION",description:"Candle bodies, wicks, patterns and support/resistance."},
 mix:{label:"MIX STRATEGY",description:"Combines the three independent directional scores."}
};
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const sign=(a,b)=>a>b?1:a<b?-1:0;
const sat=n=>Math.max(-1,Math.min(1,n));
const ema=(a,p)=>{let v=a[0],k=2/(p+1);return a.map(x=>v=x*k+v*(1-k))};
function wilder(a,p){let v=avg(a.slice(0,p));return a.slice(p-1).map((x,i)=>i===0?v:(v=(v*(p-1)+x)/p))}
const rule=(name,strength,weight,value)=>({name,strength:sat(strength),v:Math.abs(strength)<.025?0:Math.sign(strength),weight,value});
const scoreOf=rules=>rules.reduce((sum,r)=>sum+r.strength*r.weight,0)/rules.reduce((sum,r)=>sum+r.weight,0);
const labelScore=v=>v>.025?"Upward":v<-.025?"Downward":"Neutral";
function features(b,mode){
 const c=b.map(x=>x.close),p=b.at(-1),prev=b.at(-2);
 const fast=ema(c,9),slow=ema(c,21),d=c.slice(1).map((x,i)=>x-c[i]);
 const u=wilder(d.map(x=>Math.max(x,0)),14).at(-1),z=wilder(d.map(x=>Math.max(-x,0)),14).at(-1),rsi=z===0?(u===0?50:100):100-100/(1+u/z);
 const e12=ema(c,12),e26=ema(c,26),mac=e12.map((x,i)=>x-e26[i]),sig=ema(mac,9),hist=mac.at(-1)-sig.at(-1);
 const tr=[],dmP=[],dmM=[];
 for(let i=1;i<b.length;i++){const x=b[i],y=b[i-1],a=x.high-y.high,j=y.low-x.low;tr.push(Math.max(x.high-x.low,Math.abs(x.high-y.close),Math.abs(x.low-y.close)));dmP.push(a>j&&a>0?a:0);dmM.push(j>a&&j>0?j:0)}
 const atr=wilder(tr,14).at(-1),scale=Math.max(atr,Math.abs(p.close)*1e-9,1e-12);
 const plus=wilder(dmP,14),minus=wilder(dmM,14),dx=plus.map((x,i)=>(x+minus[i])?100*Math.abs(x-minus[i])/(x+minus[i]):0),adx=wilder(dx,14).at(-1);
 const trending=adx>=24,regime=trending?"Trending":"Ranging / mixed";
 const recent=b.slice(-21,-1),sup=Math.min(...recent.map(x=>x.low)),res=Math.max(...recent.map(x=>x.high)),mid=(res+sup)/2,band=Math.max((res-sup)/2,scale);
 const range=Math.max(p.high-p.low,scale*.08),body=p.close-p.open,lowerW=Math.min(p.open,p.close)-p.low,upperW=p.high-Math.max(p.open,p.close);
 const delta3=(p.close-c.at(-4))/(scale*2),trend=(fast.at(-1)-slow.at(-1))/(scale*2),slope=(fast.at(-1)-fast.at(-4))/scale;
 const engulf=p.close>p.open&&prev.close<prev.open&&p.open<=prev.close&&p.close>=prev.open?1:p.close<p.open&&prev.close>prev.open&&p.open>=prev.close&&p.close<=prev.open?-1:0;
 const wick=(lowerW-upperW)/range,loc=(2*p.close-p.high-p.low)/range;
 const closePressure=body/range,breakout=p.close>res?Math.min(1,.55+(p.close-res)/scale):p.close<sup?-Math.min(1,.55+(sup-p.close)/scale):0;
 const nearSup=p.low<=sup+scale*.45,nearRes=p.high>=res-scale*.45;
 const reject=(nearSup&&loc>.3?Math.max(0,wick,closePressure):0)-(nearRes&&loc<-.3?Math.max(0,-wick,-closePressure):0);
 const recent5=b.slice(-5),prior5=b.slice(-10,-5);
 const structure=(avg(recent5.map(x=>x.high))-avg(prior5.map(x=>x.high))+avg(recent5.map(x=>x.low))-avg(prior5.map(x=>x.low)))/(scale*5);
 const pullback=trend>0&&p.low<=fast.at(-1)+scale*.2&&p.close>fast.at(-1)?Math.max(0,closePressure,wick):trend<0&&p.high>=fast.at(-1)-scale*.2&&p.close<fast.at(-1)?Math.min(0,closePressure,wick):0;
 const fmt=v=>labelScore(v);
 const normal=[
  rule("EMA 9/21 trend",trend,1.2,fmt(trend)),
  rule("RSI 14",(rsi-50)/32,1,"RSI "+rsi.toFixed(1)),
  rule("MACD histogram",hist/(scale*.28),1,fmt(hist/(scale*.28))),
  rule("3-candle momentum",delta3,.9,fmt(delta3))
 ];
 const mkt=[
  rule("Market structure",structure,trending?1.5:1,fmt(structure)),
  rule("EMA slope / alignment",(sat(slope)+sat(trend))/2,trending?1.25:.6,fmt(trend)),
  rule("Range / breakout",breakout||((p.close-mid)/band)*(trending?.75:.25),1.1,breakout?"Range break":fmt((p.close-mid)/band)),
  rule("Retest / rejection",pullback||reject,1.3,pullback?"EMA retest":reject?"Level rejection":"No setup"),
  rule("Close momentum",delta3,.65,fmt(delta3))
 ];
 const candleMomentum=avg(b.slice(-3).map(x=>(x.close-x.open)/Math.max(x.high-x.low,scale*.05)));
 const price=[
  rule("Candle body",closePressure,1,fmt(closePressure)),
  rule("Wick rejection",wick,.95,fmt(wick)),
  rule("Three candle pressure",candleMomentum,1.4,fmt(candleMomentum)),
  rule("Engulfing",engulf,1.1,engulf?"Engulfing pattern":"No engulfing"),
  rule("Swing structure",structure,1,fmt(structure)),
  rule("Support / resistance",breakout||reject,1.2,breakout?"Breakout":reject?"Rejection":"No level setup")
 ];
 const groups={normal:scoreOf(normal),mkt:scoreOf(mkt),price:scoreOf(price)};
 const mix=[
  rule("NORMAL STRATEGY",groups.normal,1,fmt(groups.normal)),
  rule("MKT STRATEGY",groups.mkt,trending?1.3:1,fmt(groups.mkt)),
  rule("PRICE ACTION",groups.price,trending?1:1.3,fmt(groups.price))
 ];
 const vote=({normal,mkt,price,mix})[mode]||normal,score=scoreOf(vote);
 const dir=atr>0&&Math.abs(score)>=.0125?Math.sign(score):0;
 const agreement=vote.filter(x=>x.v===dir&&dir!==0).length,opposition=vote.filter(x=>x.v===-dir&&dir!==0).length;
 const aligned=dir!==0&&Math.abs(score)>=.22&&agreement>opposition;
 return{score,vote,atr,adx,regime,agreement,opposition,dir,aligned,groups};
}
export function verify(d,symbol,tf,now=Date.now()){
 const step=steps[tf];if(!step||!Number.isFinite(now))throw Error("Invalid timeframe or clock.");
 const a=Math.floor(now/1000/step)*step;
 if(d.symbol!==symbol||d.tf!==tf||d.broker!=="quotex"||d.market!=="otc")throw Error("Wrong feed or symbol.");
 if(d.login_required||String(d.tier).toLowerCase()==="preview"||Number(d.delayed_minutes)>0)throw Error("Delayed/preview feed. Real-time access is required.");
 if(d.payout?.active!==true)throw Error("Asset is closed or trading status is unverified.");
 const candles=(d.candles||[]).filter(x=>Number.isInteger(x.time)&&x.time%step===0&&[x.open,x.high,x.low,x.close].every(v=>Number.isFinite(v)&&v>0)&&x.high>=Math.max(x.open,x.close)&&x.low<=Math.min(x.open,x.close)).sort((x,y)=>x.time-y.time);
 const completed=[...new Map(candles.filter(x=>x.complete&&x.time<a).map(x=>[x.time,x])).values()];
 if(completed.at(-1)?.time!==a-step)throw Error("Latest closed candle has not arrived. Retry after the provider updates.");
 let start=completed.length-1;while(start>0&&completed[start].time-completed[start-1].time===step)start--;
 const previous=completed.slice(start);
 if(previous.length<35)throw Error("Need 35 consecutive completed candles; recent feed has missing data.");
 const ptime=Number(d.payout.at);if(!Number.isFinite(ptime)||Math.abs(now/1000-ptime)>120)throw Error("Market status is stale. Refresh when the provider updates.");
 return{previous,target:a+step,expiry:a+2*step,step};
}
export function analyze(previous,step,mode="normal"){
 if(!strategies[mode])mode="normal";
 const f=features(previous.slice(-100),mode),dir=f.dir;
 let n=0,w=0,ties=0;
 // Classify only past, closed data, and compare the next full candle after the forming interval.
 // Same mode, regime and agreement band; descriptive historical observation rather than calibrated probability.
 const first=Math.max(34,previous.length-650);
 if(dir)for(let i=first;i<previous.length-2;i++){
  const sample=previous.slice(Math.max(0,i-99),i+1);
  if(sample.some((c,j)=>j>0&&c.time-sample[j-1].time!==step)||previous[i+1].time-previous[i].time!==step||previous[i+2].time-previous[i+1].time!==step)continue;
  const old=features(sample,mode);if(old.dir!==dir||old.regime!==f.regime||old.aligned!==f.aligned)continue;
  const out=sign(previous[i+2].close,previous[i+2].open);n++;if(out===dir)w++;else if(!out)ties++;
 }
 const bias=dir>0?"UP":dir<0?"DOWN":"NEUTRAL";
 return{...f,strategy:strategies[mode].label,bias,direction:f.aligned?bias:"NO TRADE",n,w,ties,rate:n>=30?w/n:null,description:!dir?"Balanced or flat evidence. No clear direction.":f.aligned?"Rules lean in the same direction; future outcome remains uncertain.":"Low agreement. Directional evidence is weak."};
}

// Presentation deliberately separates an observed historical frequency from the indicator score.
export function signalMetric(a){
 if(a.bias==="NEUTRAL")return null;
 if(Number.isFinite(a.rate)&&a.n>=30){
  return{label:"HISTORICAL DIRECTION RATE",value:(100*a.rate).toFixed(1)+"%",note:a.w+" of "+a.n+" matched historical outcomes · not a future probability"};
 }
 const strength=Math.max(0,Math.min(100,100*Math.abs(a.score)));
 return{label:"INDICATOR STRENGTH · NOT CHANCE",value:strength.toFixed(1)+"%",note:"Historical direction rate unavailable: "+a.n+"/30 matched observations"};
}
