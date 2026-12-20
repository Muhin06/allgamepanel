(()=>{"use strict";
const src=document.currentScript?.src;
if(!src)return;
const origin=new URL(src).origin,id="mx-otc-host-v1";
if(document.getElementById(id)){document.getElementById(id).dispatchEvent(new Event("ods-toggle"));return}
const valid=/^(?:[a-z0-9-]+\.)*(?:qxbroker\.com|qxbroker\.io|quotex\.com|quotex\.io)$/i;
if(!valid.test(location.hostname)){alert("Open your Quotex trading page, then tap the MX OTC bookmark.");return}
const host=document.createElement("div");host.id=id;host.style.cssText="position:fixed;inset:0;z-index:2147483645;pointer-events:none";
const sh=host.attachShadow({mode:"open"}),style=document.createElement("style");style.textContent=`
:host{all:initial}button{font:700 12px system-ui;cursor:pointer}
.badge{position:fixed;top:32%;right:14px;display:flex;flex-direction:column;align-items:center;gap:5px;pointer-events:auto;touch-action:none;user-select:none}
.logo{position:relative;width:60px;height:60px;padding:0;overflow:hidden;border:1px solid #ff6485;border-radius:50%;background:#100707;color:#ffbbbb;box-shadow:0 0 15px #f22e65a0,0 0 26px #9b2bdb55;display:grid;place-items:center;font:900 24px system-ui;letter-spacing:-2px}.logo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;pointer-events:none;user-select:none}
.word{background:#190c22;color:#ffe2f0;border-radius:5px;padding:4px 6px;font:800 8px system-ui;letter-spacing:.4px}
.panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 24px));height:min(860px,calc(100dvh - 24px));border:1px solid #864a92;border-radius:20px;background:#0c0812;box-shadow:0 18px 65px #000c,0 0 32px #a2267333;pointer-events:auto;overflow:hidden;display:none}
.panel.open{display:block}.frame{border:0;width:100%;height:100%;display:block}
.kill{position:absolute;right:5px;top:5px;font-size:10px;color:#a9c9c4;border:0;background:#11272b;border-radius:6px;z-index:1;padding:4px 8px}
`;
sh.append(style);const badge=document.createElement("div");badge.className="badge";
const logo=document.createElement("button");logo.className="logo";logo.textContent="OS";logo.title="Open MX OTC";logo.setAttribute("aria-label","Open MX OTC");const logoImg=document.createElement("img");logoImg.src=origin+"/logo.svg?v=131";logoImg.alt="";logoImg.draggable=false;logoImg.referrerPolicy="no-referrer";logoImg.addEventListener("error",()=>logoImg.remove());logo.append(logoImg);
const word=document.createElement("span");word.className="word";word.textContent="MX OTC";badge.append(logo,word);
const panel=document.createElement("div");panel.className="panel";
const fr=document.createElement("iframe");fr.className="frame";fr.title="MX OTC";fr.src=origin+"/?embed=1&v=131";fr.referrerPolicy="no-referrer";
panel.append(fr);sh.append(badge,panel);document.body.append(host);
let open=false,last="",drag=null,moved=false,timer=null;
function asset(){const candidates=[];for(const el of document.querySelectorAll('[aria-selected="true"],[aria-current="true"],[aria-pressed="true"]')){
 if(!el.getClientRects().length)continue;
 const s=(el.innerText||el.textContent||"").trim().replace(/\s+/g," ");
 const m=s.match(/^([A-Z]{3})\s*\/\s*([A-Z]{3})\s*\(?OTC\)?$/i);
 if(m)candidates.push((m[1]+m[2]).toUpperCase()+"_otc");
 }return [...new Set(candidates)].length===1?candidates[0]:""}
function publish(force=false){if(!open||!fr.contentWindow)return;const s=asset();if(force||s!==last){last=s;fr.contentWindow.postMessage({type:"ods-asset",symbol:s},origin)}}
function toggle(v=!open){open=v;panel.classList.toggle("open",v);if(v){publish(true);timer??=setInterval(publish,1300)}else{clearInterval(timer);timer=null;fr.contentWindow?.postMessage({type:"ods-hidden"},origin)}}
function destroy(){clearInterval(timer);window.removeEventListener("message",receive);host.remove()}
function receive(e){if(e.origin!==origin||e.source!==fr.contentWindow)return;if(e.data?.type==="ods-ready")publish(true);if(e.data?.type==="ods-close")toggle(false);if(e.data?.type==="ods-remove")destroy()}
window.addEventListener("message",receive);host.addEventListener("ods-toggle",()=>toggle());
logo.addEventListener("pointerdown",e=>{const r=badge.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};moved=false;logo.setPointerCapture(e.pointerId)});
logo.addEventListener("pointermove",e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)moved=true;if(moved){badge.style.right="auto";badge.style.left=Math.max(4,Math.min(innerWidth-badge.offsetWidth-4,drag.left+e.clientX-drag.x))+"px";badge.style.top=Math.max(4,Math.min(innerHeight-badge.offsetHeight-4,drag.top+e.clientY-drag.y))+"px"}});
logo.addEventListener("pointerup",()=>{if(drag&&!moved)toggle();drag=null});
logo.addEventListener("pointercancel",()=>{drag=null});logo.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle()}});
})();
