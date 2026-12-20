export function createChart(canvas,formatTime){
 const ctx=canvas.getContext("2d");let candles=[],step=60,zoom=1,hover=null,rendered=[],plot=null;
 const numeric=c=>Number.isInteger(c.time)&&[c.open,c.high,c.low,c.close].every(v=>Number.isFinite(v)&&v>0)&&c.high>=Math.max(c.open,c.close)&&c.low<=Math.min(c.open,c.close);
 const priceText=(x,range)=>x.toFixed(Math.max(0,Math.min(8,Math.ceil(-Math.log10(Math.max(range/5,1e-8)))+1)));
 function draw(){
  const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight);if(!w||!h)return;
  const dpr=Math.min(3,window.devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle="#100b18";ctx.fillRect(0,0,w,h);
  ctx.font="11px system-ui";ctx.textAlign="left";ctx.lineWidth=1;
  const left=10,right=w-(w<360?67:80),top=15,bottom=h-27,pw=Math.max(30,right-left),ph=bottom-top;
  const count=Math.max(12,Math.min(65,Math.round(pw/10*zoom)));
  let a=candles.slice(-count);if(a.length){const cutoff=a.at(-1).time-(count-1)*step;a=a.filter(x=>x.time>=cutoff)}
  const lo=a.length?Math.min(...a.map(x=>x.low)):0,hi=a.length?Math.max(...a.map(x=>x.high)):1,base=Math.max(hi-lo,hi*.00002,1e-9),min=lo-base*.09,max=hi+base*.09,span=max-min;
  const y=x=>top+(max-x)/span*ph;
  ctx.strokeStyle="#32263d";ctx.fillStyle="#ad9eb9";ctx.textBaseline="middle";
  for(let i=0;i<=4;i++){let ly=top+i*ph/4;ctx.beginPath();ctx.moveTo(left,ly);ctx.lineTo(right,ly);ctx.stroke();if(a.length)ctx.fillText(priceText(max-i*span/4,span),right+6,ly)}
  const end=a.at(-1)?.time??0,begin=end-(count-1)*step,dx=pw/(count+2),x=t=>left+dx*(1+(t-begin)/step);
  for(let i=0;i<5;i++){const t=begin+Math.round((count-1)*i/4)*step,lx=x(t);ctx.beginPath();ctx.moveTo(lx,top);ctx.lineTo(lx,bottom);ctx.stroke();if(a.length){ctx.fillStyle="#ad9eb9";ctx.textAlign=i===0?"left":i===4?"right":"center";ctx.fillText(formatTime(t).slice(0,5),lx,h-12)}}
  ctx.textAlign="left";
  if(!a.length){ctx.fillStyle="#d0bcd9";ctx.font="13px system-ui";ctx.textAlign="center";ctx.fillText("Awaiting market data",w/2,h/2);rendered=[];plot=null;return}
  rendered=[];for(const c of a){const cx=x(c.time),up=c.close>=c.open,col=up?"#46df9c":"#ff5676";ctx.strokeStyle=ctx.fillStyle=col;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(cx,y(c.high));ctx.lineTo(cx,y(c.low));ctx.stroke();const upper=Math.min(y(c.open),y(c.close)),height=Math.max(1.6,Math.abs(y(c.close)-y(c.open))),bw=Math.max(2,Math.min(16,dx*.68));if(c.complete)ctx.fillRect(cx-bw/2,upper,bw,height);else{ctx.globalAlpha=.28;ctx.fillRect(cx-bw/2,upper,bw,height);ctx.globalAlpha=1;ctx.strokeRect(cx-bw/2,upper,bw,height)}rendered.push({cx,c})}
  const last=a.at(-1),ly=clamp(y(last.close),top+9,bottom-9),col=last.close>=last.open?"#46df9c":"#ff5676";ctx.strokeStyle=col;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(left,ly);ctx.lineTo(right,ly);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=col;ctx.fillRect(right,ly-9,w-right-2,18);ctx.fillStyle="#100b18";ctx.font="bold 10px system-ui";ctx.fillText(priceText(last.close,span),right+3,ly);
  plot={left,right,top,bottom};if(hover&&hover.x>=left&&hover.x<=right&&hover.y>=top&&hover.y<=bottom){const hit=rendered.reduce((m,v)=>Math.abs(v.cx-hover.x)<Math.abs(m.cx-hover.x)?v:m);ctx.strokeStyle="#b6a6c5";ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(hit.cx,top);ctx.lineTo(hit.cx,bottom);ctx.moveTo(left,hover.y);ctx.lineTo(right,hover.y);ctx.stroke();ctx.setLineDash([]);const c=hit.c;ctx.font="10px system-ui";const lines=[formatTime(c.time)+(c.complete?" · Closed":" · Forming"),"O "+priceText(c.open,span)+"   H "+priceText(c.high,span),"L "+priceText(c.low,span)+"   C "+priceText(c.close,span)];const tw=Math.min(w-16,Math.max(...lines.map(t=>ctx.measureText(t).width))+16),tx=clamp(hit.cx-tw/2,8,w-tw-8);ctx.fillStyle="#261a32";ctx.fillRect(tx,top,tw,53);ctx.fillStyle="#f8f1ff";for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],tx+8,top+10+i*16)}
 }
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const observer=new ResizeObserver(draw);observer.observe(canvas);
 canvas.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();hover={x:e.clientX-r.left,y:e.clientY-r.top};draw()});
 canvas.addEventListener("pointerleave",()=>{hover=null;draw()});
 return{setData(a,s){candles=[...new Map(a.filter(numeric).sort((x,y)=>x.time-y.time).map(x=>[x.time,x])).values()];step=s||60;hover=null;draw()},zoom(delta){zoom=clamp(zoom+delta,.54,1.5);draw()},draw};
}
