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
/* The yellow demo bar (Back, Home, Other demos, Reset, Pre-register) comes from /assets/demo-bar.js. */
})();
