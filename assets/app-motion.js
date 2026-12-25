/* Kerja Senang app motion: one light animation set shared by every app.
   Load it right after the app's own script. It needs no changes in the app:
   it watches the screen area (#main or #view), pop-up sheets and toasts.
   Same easing as the website (cubic-bezier(.22,1,.36,1)), shorter times because apps are used all day.
   Everything is off when the phone or PC is set to "reduce motion". */
(function(){
if(window.KSMotion)return;
var EASE='cubic-bezier(.22,1,.36,1)';
var rm=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
var wide=function(){return innerWidth>=700};
var anim=function(el,kf,o){if(rm.matches||!el||!el.animate)return null;
 try{return el.animate(kf,Object.assign({duration:260,easing:EASE,fill:'backwards'},o||{}))}catch(e){return null}};
var one=function(s,r){return (r||document).querySelector(s)};

/* ---- press, hover, toast and backdrop (CSS) ---- */
var st=document.createElement('style');
st.textContent=
'@media (prefers-reduced-motion:no-preference){'+
/* :where keeps this weaker than any transition the app already has */
':where(button,.btn,.chip,.nav,.tabs a){transition:scale .16s '+EASE+',translate .2s '+EASE+',background-color .18s ease,color .18s ease,border-color .18s ease}'+
'.btn:active,.icobtn:active{transform:none}'+
'button:active:not(:disabled),a.btn:active,.tabs a:active{scale:.97}'+
'.li:active,.item:active,.conv:active,.stop:active,.unit:active,.condo:active,.tool:active,.cell:active,.due button:active{scale:.985!important}'+
'@media (hover:hover) and (pointer:fine){.tool:hover,.unit:hover,.condo:hover,.due button:hover{translate:0 -2px}}'+
/* Duit Desk and Sales Desk toast (shown and hidden with display) */
'.toast[style*="display"]{transition:opacity .2s ease,translate .28s '+EASE+',display .28s allow-discrete}'+
'.toast[style*="none"]{opacity:0;translate:0 10px}'+
'@starting-style{.toast[style*="block"]{opacity:0;translate:0 10px}}'+
/* Ejen Desk and Kerja Desk backdrops */
'.veil{opacity:0;pointer-events:none;transition:opacity .22s ease,display .22s allow-discrete}.veil.on{opacity:1;pointer-events:auto}'+
'.sheetbg{overflow:hidden;transition:background-color .22s ease,display .22s allow-discrete}.sheetbg:not(.on){background-color:transparent;pointer-events:none}.sheetbg:not(.on) .sheet{transform:translateX(100%);transition-duration:.2s}'+
'@starting-style{.veil.on{opacity:0}.sheetbg.on{background-color:transparent}.sheetbg.on .sheet{transform:translateX(100%)}}'+
'}';
document.head.appendChild(st);

/* ---- screen changes ---- */
/* The apps redraw the whole screen on every tap, so only a real change of screen may animate. */
var box=function(){return document.getElementById('view')||(one('#due')?null:document.getElementById('main'))};
var txt=function(s){var e=one(s);return e?e.textContent.trim():''};
var keyOf=function(b){
 var nav=one('nav.bot button.on,.nav [aria-current],a.nav[aria-current]'),pk=one('.pockets .on'),cv=one('.conv[aria-current=true]');
 var d=nav?nav.dataset:{};
 return [d.v||d.r||d.tab||'',pk?pk.dataset.p:'',txt('#title')||(one('h1',b)||{}).textContent||'',cv?cv.dataset.sel:'',one('.inbox.sel')?1:0].join('|')};
var last=null,bubs=0;
var enter=function(b){
 var i=0;[].forEach.call(b.children,function(el){
  if(el.matches('script,style,datalist,[hidden],.qbar'))return;
  if(i<24)anim(el,[{opacity:0,translate:'0 10px'},{}],{delay:Math.min(i,5)*35});i++});
 [].forEach.call(b.querySelectorAll('.bar>i,.prog,.plbar i'),function(el,n){if(n<24)anim(el,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:600,delay:120+Math.min(n,6)*40})});
 var ic=one('nav.bot button.on .e,.tabs a[aria-current] svg,.tabbar [aria-current] svg');
 anim(ic,[{scale:.8},{}],{duration:240})};
var screen=function(){var b=box();if(!b||!b.children.length)return;var k=keyOf(b);
 var bb=b.querySelectorAll('.bub'),n=bb.length;
 if(k!==last){last=k;enter(b)}
 else if(n>bubs&&bubs)anim(bb[n-1],[{opacity:0,translate:'0 8px'},{}]);   /* a message was just sent */
 bubs=n};

/* ---- pop-up sheets that the app adds and removes (Duit Desk, Sales Desk) ---- */
var sheetIn=function(bg){var s=one('.sheet',bg);anim(bg,[{backgroundColor:'rgba(10,20,30,0)'},{}],{duration:200,easing:'ease'});
 anim(s,wide()?[{opacity:0,scale:.97,translate:'0 8px'},{}]:[{translate:'0 100%'},{}],{duration:wide()?220:340})};
var sheetOut=function(bg){if(rm.matches||!bg.animate)return;var s=one('.sheet',bg);
 /* a ghost of the closed sheet: no ids and no clicks, so the app never sees it */
 [bg].concat([].slice.call(bg.querySelectorAll('[id]'))).forEach(function(e){e.removeAttribute('id')});
 bg.setAttribute('data-ghost','');bg.setAttribute('aria-hidden','true');bg.inert=true;bg.style.pointerEvents='none';
 document.body.appendChild(bg);
 var o={duration:170,fill:'forwards'},gone=function(){bg.remove()};
 anim(s,wide()?[{},{opacity:0,scale:.98}]:[{},{translate:'0 100%'}],o);
 var a=anim(bg,[{},{backgroundColor:'rgba(10,20,30,0)'}],o);
 if(a)a.onfinish=gone;setTimeout(gone,260)};
var isBg=function(n){return n.nodeType===1&&n.classList.contains('sheet-bg')&&!n.hasAttribute('data-ghost')};

/* ---- Renewal Quote Bot page ---- */
var quote=function(t){
 if(t.id==='sys')anim(t,[{opacity:.25},{}],{duration:240,easing:'ease'});
 if(t.id==='chat'){var b=one('.bubble',t);anim(b||one('.empty',t),b?[{opacity:0,translate:'0 10px',scale:.98},{}]:[{opacity:0},{}],{duration:300});if(b)anim(one('#acts'),[{opacity:0,translate:'0 6px'},{}],{delay:90})}};

if(window.MutationObserver)new MutationObserver(function(rs){
 var draw=false,add=[],rem=[],b=box(),q={};
 rs.forEach(function(r){
  if(r.target===b||(r.target.id==='app'))draw=true;
  else if(r.target===document.body){[].forEach.call(r.addedNodes,function(n){if(isBg(n))add.push(n)});[].forEach.call(r.removedNodes,function(n){if(isBg(n))rem.push(n)})}
  else if((r.target.id==='chat'||r.target.id==='sys')&&!q[r.target.id]){q[r.target.id]=1;quote(r.target)}});
 if(draw)screen();
 add=add.filter(function(n){return n.isConnected});rem=rem.filter(function(n){return !n.isConnected});
 if(add.length&&!rem.length)sheetIn(add[add.length-1]);      /* replaced in one go = same sheet redrawn, keep it still */
 else if(rem.length&&!add.length)sheetOut(rem[rem.length-1]);
}).observe(document.body,{childList:true,subtree:true});

screen();
if(one('#due'))[].forEach.call(document.querySelectorAll('.demo>.panel'),function(p,i){anim(p,[{opacity:0,translate:'0 14px'},{}],{duration:420,delay:i*80})});
window.KSMotion={ease:EASE};
})();
