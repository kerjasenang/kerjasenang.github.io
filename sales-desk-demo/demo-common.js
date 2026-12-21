(function(){
var P=window.DEMO_PREFIX, V='3';
var pad=function(n){return String(n).padStart(2,'0')};
var iso=function(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
window.DEMO_DAY=function(n){var d=new Date();d.setDate(d.getDate()+n);return iso(d)};
function seed(){var r=window.DEMO_BUILD();localStorage.setItem(P+':data:local',JSON.stringify({data:r,pending:[]}));localStorage.setItem(P+':mode','local');localStorage.setItem(P+':seeded',JSON.stringify({v:V,day:iso(new Date())}))}
var s=null;try{s=JSON.parse(localStorage.getItem(P+':seeded')||'null')}catch(e){}
var age=s?(new Date(iso(new Date()))-new Date(s.day))/864e5:99;
if(!s||s.v!==V||age>=2||!localStorage.getItem(P+':data:local'))seed();
window.demoReset=function(){seed();location.reload()};
document.addEventListener('DOMContentLoaded',function(){
 var b=document.createElement('div');b.className='demo-ribbon';
 b.innerHTML='<span>👀 <b>Demo</b> with sample data. Try anything, nothing is real.</span><span class="dr-a"><button type="button" id="demo-reset">Reset</button><a href="'+window.DEMO_REAL+'">Use it for real →</a></span>';
 document.body.insertBefore(b,document.body.firstChild);
 document.getElementById('demo-reset').addEventListener('click',function(){window.demoReset()});
 var st=document.createElement('style');st.textContent='.demo-ribbon{background:#F9C74F;color:#14161F;font:600 13px/1.35 Manrope,system-ui,sans-serif;padding:7px 12px;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:center;text-align:center}.demo-ribbon .dr-a{display:flex;gap:10px;align-items:center}.demo-ribbon button{border:1px solid #14161F;background:none;border-radius:8px;padding:2px 9px;font:inherit;cursor:pointer}.demo-ribbon a{color:#0b3a57;font-weight:800}';
 document.head.appendChild(st);
});
})();
