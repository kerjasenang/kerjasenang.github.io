/* Sales Desk by Kerja Senang. Quotes, customers and follow-ups for car sales advisors and salespeople. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const num=v=>{const n=parseFloat(String(v??'').replace(/[^0-9.\-]/g,''));return isFinite(n)?n:0};
const r2=n=>Math.round(((+n||0)+Number.EPSILON)*100)/100;
const fmt=n=>r2(n).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt0=n=>Math.round(+n||0).toLocaleString('en-MY');
const rm=n=>(n<0?'-':'')+'RM '+fmt(Math.abs(n));
const rm0=n=>(n<0?'-':'')+'RM '+fmt0(Math.abs(n));
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const thisYM=()=>today().slice(0,7);
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const nice=d=>{if(!d)return '';const[y,m,dd]=d.split('-');return +dd+' '+MONTHS[+m-1]+' '+y};
const niceYM=k=>{const[y,m]=k.split('-');return MONTHS[+m-1]+' '+y};
const addDays=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return iso(x)};
const addMonthsD=(d,n)=>{const x=new Date(d+'T00:00:00');const day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);const last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(day,last));return iso(x)};
const daysBetween=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
const waNum=p=>{let d=String(p||'').replace(/\D/g,'');if(!d)return '';if(d.startsWith('0'))d='6'+d;else if(d.startsWith('1'))d='60'+d;return d};
const waLink=(phone,text)=>'https://wa.me/'+waNum(phone)+(text?'?text='+encodeURIComponent(text):'');
const telLink=p=>'tel:'+String(p||'').replace(/[^\d+]/g,'');

/* ---------- state ---------- */
const COLLS=['customers','tasks','quotes','cars','templates','profile'];
const S={mode:null,uid:null,email:'',data:{},view:'today',arg:null,pending:[]};
COLLS.forEach(c=>S.data[c]={});
const CFG=window.SALES_SB||{};
const sb=(window.supabase&&CFG.url)?window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'salesdemo-sb'}}):null;
const cacheKey=()=>'salesdemo:data:'+(S.uid||'local');
const all=c=>Object.values(S.data[c]||{});
const get=(c,id)=>(S.data[c]||{})[id];
const prof=()=>get('profile','me')||{id:'me'};

function persistLocal(){try{localStorage.setItem(cacheKey(),JSON.stringify({data:S.data,pending:S.pending}))}catch(e){toast('Phone storage is full. Some changes may not be kept.')}}
function loadLocal(){try{const j=JSON.parse(localStorage.getItem(cacheKey())||'null');if(j){COLLS.forEach(c=>S.data[c]=j.data[c]||{});S.pending=j.pending||[]}else{COLLS.forEach(c=>S.data[c]={});S.pending=[]}}catch(e){}}

const TBL='sales_records';
async function cloudPut(coll,obj){const r=await sb.from(TBL).upsert({coll,id:obj.id,data:obj});if(r.error)throw r.error}
async function cloudDel(coll,id){const r=await sb.from(TBL).delete().eq('coll',coll).eq('id',id);if(r.error)throw r.error}
async function flush(){if(S.mode!=='cloud'||!S.pending.length||!navigator.onLine)return;
 const q=S.pending.slice();for(const p of q){try{if(p.del)await cloudDel(p.coll,p.id);else{const o=get(p.coll,p.id);if(o)await cloudPut(p.coll,o)}S.pending=S.pending.filter(x=>!(x.coll===p.coll&&x.id===p.id))}catch(e){break}}persistLocal()}
function queue(coll,id,del){S.pending=S.pending.filter(x=>!(x.coll===coll&&x.id===id));S.pending.push({coll,id,del:!!del})}
async function save(coll,obj){obj.id=obj.id||rid();obj.updated=Date.now();if(!obj.created)obj.created=Date.now();S.data[coll][obj.id]=obj;
 if(S.mode==='cloud'){queue(coll,obj.id);persistLocal();flush()}else persistLocal();return obj}
async function saveMany(list){for(const[c,o]of list){o.id=o.id||rid();o.updated=Date.now();if(!o.created)o.created=Date.now();S.data[c][o.id]=o;if(S.mode==='cloud')queue(c,o.id)}persistLocal();if(S.mode==='cloud')flush()}
async function del(coll,id){delete S.data[coll][id];if(S.mode==='cloud'){queue(coll,id,true);persistLocal();flush()}else persistLocal()}
async function loadCloud(){const rows=[];for(let from=0;;from+=1000){const r=await sb.from(TBL).select('coll,id,data').range(from,from+999);if(r.error)throw r.error;rows.push(...r.data);if(r.data.length<1000)break}
 const keep={};S.pending.forEach(p=>{keep[p.coll+'/'+p.id]=1});
 const fresh={};COLLS.forEach(c=>fresh[c]={});
 rows.forEach(r=>{if(fresh[r.coll])fresh[r.coll][r.id]=r.data});
 COLLS.forEach(c=>{Object.keys(S.data[c]).forEach(id=>{if(keep[c+'/'+id])fresh[c][id]=S.data[c][id]})});
 S.pending.filter(p=>p.del).forEach(p=>{if(fresh[p.coll])delete fresh[p.coll][p.id]});
 S.data=fresh;persistLocal();return rows.length}
window.addEventListener('online',()=>flush());

/* ---------- ui helpers ---------- */
let toastT;function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',2600)}
function sheet(title,body,opts={}){closeSheet();const bg=document.createElement('div');bg.className='sheet-bg';bg.id='sheet';
 bg.innerHTML=`<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="hd"><h2>${esc(title)}</h2><button class="x" data-a="close" aria-label="Close">✕</button></div>${body}</div>`;
 bg.addEventListener('click',e=>{if(e.target===bg)closeSheet()});document.body.appendChild(bg);const f=bg.querySelector('[autofocus]');if(f&&!opts.nofocus)setTimeout(()=>f.focus(),50);return bg}
function closeSheet(){const s=$('#sheet');if(s)s.remove()}
const opt=(v,l,sel)=>`<option value="${esc(v)}"${String(v)===String(sel)?' selected':''}>${esc(l)}</option>`;
async function copyText(t,msg){try{await navigator.clipboard.writeText(t);toast(msg||'Copied. Paste it in WhatsApp.')}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();toast(msg||'Copied.')}}
function download(name,blob){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
async function shareFile(name,blob,text){const f=new File([blob],name,{type:blob.type});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],text});return true}catch(e){if(e.name==='AbortError')return true}}
 download(name,blob);return false}
function openLink(u){const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}

/* ---------- money maths ---------- */
/* Car loans from 1 June 2026 (Hire Purchase Amendment Act 2026): reducing balance, effective rate. */
function monthly(P,ratePct,months){P=+P||0;months=+months||0;if(P<=0||months<=0)return 0;const r=(+ratePct||0)/100/12;if(r===0)return P/months;return P*r/(1-Math.pow(1+r,-months))}
function loanTable(P,ratePct,months,rows){const M=monthly(P,ratePct,months),r=(+ratePct||0)/100/12;let bal=P;const out=[];for(let i=1;i<=Math.min(rows||months,months);i++){const int=bal*r,pr=M-int;bal=Math.max(0,bal-pr);out.push({i,pay:M,int,pr,bal})}return out}

/* Road tax (JPJ). Private cars. Petrol, diesel and hybrid by engine cc; full electric by motor kW from 1 Jan 2026. */
const RT={
 pen_saloon_ind:[[1000,20,0],[1200,55,0],[1400,70,0],[1600,90,0],[1800,200,.4],[2000,280,.5],[2500,380,1],[3000,880,2.5],[1e9,2130,4.5]],
 pen_saloon_co:[[1000,20,0],[1200,110,0],[1400,140,0],[1600,180,0],[1800,400,.8],[2000,560,1],[2500,760,3],[3000,2260,7.5],[1e9,6010,13.5]],
 pen_non:[[1000,20,0],[1200,85,0],[1400,100,0],[1600,120,0],[1800,300,.3],[2000,360,.4],[2500,440,.8],[3000,840,1.6],[1e9,1640,1.6]],
 sbh_saloon:[[1000,20,0],[1200,44,0],[1400,56,0],[1600,72,0],[1800,160,.32],[2000,224,.25],[2500,274,.5],[3000,524,1],[1e9,1024,1.35]],
 sbh_non:[[1000,20,0],[1200,42.5,0],[1400,50,0],[1600,60,0],[1800,165,.17],[2000,199,.22],[2500,243,.44],[3000,463,.88],[1e9,903,1.2]]};
const EVB=[[100,20,10,50],[210,80,20,100],[310,305,30,210],[410,615,50,310],[510,1140,100,410],[610,2165,150,510],[710,3690,200,610],[810,5715,250,710],[910,8240,300,810],[1010,11265,350,910]];
function roadTax(o){if(o.fuel==='ev'){const kw=+o.kw||0;if(kw<=0)return 0;if(kw>1010)return 20000;
  for(const[top,min,step,lo]of EVB){if(kw<=top){if(top===100){return kw<=50?20:20+10*Math.ceil((kw-50)/10)}return min+step*Math.max(0,Math.ceil((kw-lo)/10)-1)}}return 20000}
 const cc=+o.cc||0;if(cc<=0)return 0;const key=o.region==='sbh'?(o.body==='non'?'sbh_non':'sbh_saloon'):(o.body==='non'?'pen_non':(o.owner==='co'?'pen_saloon_co':'pen_saloon_ind'));
 const t=RT[key];let lo=0;for(const[top,base,per]of t){if(cc<=top){return r2(base+(per?(cc-lo)*per:0))}lo=top}return 0}

/* Insurance estimate: old motor tariff basis (comprehensive, private car), less NCD, plus 8% service tax and RM10 stamp duty.
   Real premiums vary by insurer and driver, so it is always labelled an estimate. */
const INS_BANDS=[[1400,273.8,196.2],[1650,305.5,220],[2200,339.1,243.9],[3050,372.6,266.5],[4100,404.3,290.4],[4250,436,313],[4400,469.6,336.9],[1e9,501.3,359.5]];
const NCD=[0,25,30,38.33,45,55];
function insEstimate(o){const si=+o.sumIns||0;if(si<=0)return{gross:0,ncd:0,net:0,tax:0,stamp:0,total:0};
 const cc=o.fuel==='ev'?2000:(+o.cc||1500);const east=o.region==='sbh';let base=INS_BANDS[INS_BANDS.length-1];for(const b of INS_BANDS){if(cc<=b[0]){base=b;break}}
 const gross=(east?base[2]:base[1])+Math.max(0,Math.ceil((si-1000)/1000))*(east?20.3:26);
 const ncdAmt=gross*(+o.ncd||0)/100;const net=gross-ncdAmt;const tax=net*0.08;const stamp=10;
 return{gross:r2(gross),ncd:r2(ncdAmt),net:r2(net),tax:r2(tax),stamp,total:r2(net+tax+stamp)}}

/* Loan affordability (DSR): monthly debts incl. the new car / net monthly income. Rough guide only. */
function dsr(income,debts,newPay){income=+income||0;if(income<=0)return null;const p=((+debts||0)+(+newPay||0))/income*100;
 return{pct:r2(p),band:p<=60?'g':p<=70?'o':'r',txt:p<=60?'Looks OK for most banks':p<=70?'Borderline. Some banks may approve':'Hard to approve. Try a cheaper variant, longer tenure or bigger down payment'}}

const sumL=l=>(l||[]).reduce((s,x)=>s+num(x.amt),0);
function quoteCalc(q){const price=num(q.price);const disc=sumL(q.discounts),add=sumL(q.addons);const carNet=Math.max(0,price-disc+add);
 const netTrade=num(q.tradeIn)-num(q.settle);const finance=q.finance!==false;
 const ins=q.insMode==='incl'?0:q.insMode==='actual'?num(q.insActual):q.insMode==='none'?0:insEstimate({...q,sumIns:num(q.sumIns)||carNet}).total;
 const rt=q.rtIncl?0:roadTax(q);const fees=sumL(q.fees);const booking=num(q.booking);
 let down=0,loan=0,cashDown=0,margin=0;
 if(finance){down=q.downMode==='amt'?num(q.downAmt):carNet*num(q.downPct)/100;const cover=Math.max(down,Math.max(0,netTrade));loan=Math.max(0,carNet-cover);cashDown=Math.max(0,down-Math.max(0,netTrade));margin=carNet?loan/carNet*100:0}
 else{cashDown=Math.max(0,carNet-Math.max(0,netTrade))}
 const extraSettle=netTrade<0?-netTrade:0;
 const upfront=cashDown+ins+rt+fees+extraSettle-booking;
 const months=(+q.tenureY||9)*12;const pay=finance?monthly(loan,q.rate,months):0;
 const tenures=[5,7,9].map(y=>({y,pay:finance?monthly(loan,q.rate,y*12):0}));
 return{price,disc,add,carNet:r2(carNet),netTrade:r2(netTrade),down:r2(down),cashDown:r2(cashDown),loan:r2(loan),margin:r2(margin),ins:r2(ins),insEst:insEstimate({...q,sumIns:num(q.sumIns)||carNet}),rt:r2(rt),fees:r2(fees),booking:r2(booking),extraSettle:r2(extraSettle),upfront:r2(upfront),months,pay:r2(pay),totalInt:r2(pay*months-loan),tenures,finance}}

/* ---------- quote text for WhatsApp, in English, BM or Chinese ---------- */
const QL={
 en:{hi:'Hi',here:'Here is your quotation',car:'Car price (OTR)',disc:'Less',add:'Add-ons',net:'Car price after discount',trade:'Trade-in (net)',down:'Down payment',loan:'Loan amount',rate:'Interest rate',yrs:'years',mo:'Monthly instalment',ins:'Insurance',est:'estimate',rt:'Road tax',fees:'Other fees',book:'Less booking fee paid',up:'Total to pay upfront',cash:'Cash price',opts:'Other loan periods',valid:'Valid until',note:'Prices and loan approval are subject to the bank and the latest price list.',thanks:'Any questions, just WhatsApp me.'},
 bm:{hi:'Hai',here:'Ini sebut harga anda',car:'Harga kereta (OTR)',disc:'Tolak',add:'Tambahan',net:'Harga selepas diskaun',trade:'Trade-in (bersih)',down:'Bayaran pendahuluan',loan:'Jumlah pinjaman',rate:'Kadar faedah',yrs:'tahun',mo:'Ansuran bulanan',ins:'Insurans',est:'anggaran',rt:'Cukai jalan',fees:'Fi lain',book:'Tolak yuran tempahan',up:'Jumlah bayaran awal',cash:'Harga tunai',opts:'Tempoh pinjaman lain',valid:'Sah sehingga',note:'Harga dan kelulusan pinjaman tertakluk kepada bank dan senarai harga terkini.',thanks:'Ada soalan, WhatsApp saja saya.'},
 zh:{hi:'您好',here:'以下是您的报价',car:'车价 (OTR)',disc:'减',add:'配件/附加',net:'折扣后车价',trade:'旧车折换 (净额)',down:'首付',loan:'贷款额',rate:'利率',yrs:'年',mo:'每月供款',ins:'保险',est:'估计',rt:'路税',fees:'其他费用',book:'减已付订金',up:'需先付总额',cash:'现金价',opts:'其他贷款年限',valid:'有效至',note:'价格及贷款批准以银行和最新价目表为准。',thanks:'有任何问题，欢迎WhatsApp我。'}};
function quoteText(q,lang){const L=QL[lang]||QL.en;const c=quoteCalc(q);const cust=get('customers',q.customerId);const p=prof();const lines=[];
 lines.push((cust?L.hi+' '+cust.name.split(' ')[0]+',':L.hi+',')+' '+L.here+(q.title?': *'+q.title+'*':'')+(q.colour?' ('+q.colour+')':''));lines.push('');
 lines.push(L.car+': '+rm(c.price));(q.discounts||[]).filter(x=>num(x.amt)).forEach(x=>lines.push(L.disc+' '+(x.name||'')+': -'+rm(num(x.amt))));
 (q.addons||[]).filter(x=>num(x.amt)).forEach(x=>lines.push('+ '+(x.name||L.add)+': '+rm(num(x.amt))));
 if(c.disc||c.add)lines.push(L.net+': *'+rm(c.carNet)+'*');
 if(num(q.tradeIn))lines.push(L.trade+': '+rm(c.netTrade));
 if(c.finance){lines.push(L.down+': '+rm(c.down));lines.push(L.loan+': '+rm(c.loan));lines.push(L.rate+': '+num(q.rate)+'% p.a. · '+q.tenureY+' '+L.yrs);lines.push('');lines.push('*'+L.mo+': '+rm(c.pay)+'*');
  const o=c.tenures.filter(t=>t.y!==+q.tenureY);if(o.length)lines.push(L.opts+': '+o.map(t=>t.y+' '+L.yrs+' '+rm(t.pay)).join(' · '))}
 else lines.push('*'+L.cash+': '+rm(c.carNet)+'*');
 lines.push('');
 if(q.insMode==='est'||q.insMode==='actual')lines.push(L.ins+': '+rm(c.ins)+(q.insMode==='est'?' ('+L.est+')':''));
 if(!q.rtIncl&&c.rt)lines.push(L.rt+': '+rm(c.rt));
 (q.fees||[]).filter(x=>num(x.amt)).forEach(x=>lines.push((x.name||L.fees)+': '+rm(num(x.amt))));
 if(c.booking)lines.push(L.book+': -'+rm(c.booking));
 lines.push('*'+L.up+': '+rm(c.upfront)+'*');
 if(q.notes){lines.push('');lines.push(q.notes)}
 lines.push('');if(q.validDays)lines.push(L.valid+' '+nice(addDays(q.date||today(),+q.validDays))+'.');lines.push(L.note);lines.push(L.thanks);
 if(p.name){lines.push('');lines.push(p.name+(p.company?' · '+p.company:'')+(p.phone?' · '+p.phone:''))}
 return lines.join('\n')}

/* ---------- lists ---------- */
const STAGES=[['new','New lead'],['contacted','Contacted'],['testdrive','Test drive done'],['quoted','Quoted'],['booked','Booking paid'],['loan','Loan submitted'],['approved','Loan approved'],['delivered','Delivered'],['lost','Lost']];
const stageName=k=>(STAGES.find(s=>s[0]===k)||STAGES[0])[1];
const stageIdx=k=>STAGES.findIndex(s=>s[0]===k);
const SOURCES=['Walk-in','Call','WhatsApp','Facebook','TikTok','Instagram','Referral','Roadshow','Repeat customer','Other'];
const LOST=['Price too high','Loan rejected','Bought elsewhere','No reply','Changed mind','Other'];
const HEAT={hot:['Hot','r'],warm:['Warm','o'],cold:['Cold','gr']};
const DOCS=['IC (front and back)','Driving licence','Latest 3 months payslips','EA form or BE form','EPF statement','Latest 3 months bank statements','Business SSM (self-employed)','Utility bill (address)'];
const DEF_TEMPLATES=[
 ['Greeting after visit','Hi {name}, this is {me} from {company}. Thank you for visiting us today. Here is my number, WhatsApp me anytime about the {car}.'],
 ['Follow up after quote','Hi {name}, just checking if you had time to look at the quotation for the {car}. Happy to adjust the down payment or loan period if needed.'],
 ['Test drive invite','Hi {name}, the {car} is available for a test drive this week. Which day and time suits you?'],
 ['Loan documents needed','Hi {name}, for the loan submission please send me: IC (front and back), driving licence, latest 3 months payslips, EPF statement and latest 3 months bank statements. Thank you!'],
 ['Loan approved','Good news {name}! Your loan for the {car} is approved. I will update you on the delivery date soon.'],
 ['Delivery day','Hi {name}, your {car} is ready! Delivery is confirmed. Please bring your IC and driving licence. See you!'],
 ['Promo of the month','Hi {name}, this month we have a special offer on the {car}. Want me to send you the latest price and monthly instalment?'],
 ['Service reminder','Hi {name}, your {car} is due for service soon. Would you like me to help book a slot at the service centre?'],
 ['Insurance and road tax renewal','Hi {name}, the insurance and road tax for your {car} is due soon. Want me to get you a renewal quote?'],
 ['Birthday wishes','Happy birthday {name}! Wishing you a great year ahead. From {me}.'],
 ['Thank you and referral','Hi {name}, thank you again for buying the {car} with me. If any friends or family are looking for a car, I would really appreciate a referral!']];

/* ---------- default setup ---------- */
async function seed(){const list=[];
 if(!all('templates').length)DEF_TEMPLATES.forEach(([n,t],i)=>list.push(['templates',{id:rid(),name:n,text:t,ord:i}]));
 if(!get('profile','me'))list.push(['profile',{id:'me',name:'',company:'',phone:'',email:S.email||'',rate:3.0,tenureY:9,downPct:10,validDays:7,lang:'en',target:5,region:'pen',fees:[{name:'Registration, number plate and handling',amt:0}]}]);
 if(list.length)await saveMany(list)}

/* ---------- sign in ---------- */
const LOGO='<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="26" fill="#0077B6"/><path d="M22 44 C32 32 42 32 50 44 S68 56 78 44" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M22 64 C32 52 42 52 50 64 S68 76 78 64" stroke="#F9C74F" stroke-width="8" fill="none" stroke-linecap="round"/></svg>';
const sbErr=e=>{const m=(e&&e.message)||String(e||'');
 if(/Invalid login credentials/i.test(m))return 'Email or password is wrong.';
 if(/already registered/i.test(m))return 'There is already an account with this email. Sign in instead.';
 if(/Password should be/i.test(m))return 'Use a password of at least 8 characters.';
 if(/rate limit|too many/i.test(m))return 'Too many tries. Wait a few minutes.';
 if(/Failed to fetch|NetworkError|Load failed/i.test(m))return 'No internet connection. Try again.';
 if(/sales_records|relation|does not exist|schema cache/i.test(m))return 'Online accounts are being set up. Use "Try it on this phone" for now.';
 return m||'Something went wrong. Try again.'};
function gate(mode,msg){S.view='gate';const m=mode||'in';
 $('#app').innerHTML=`<div class="gate"><div class="brand">${LOGO}<span>Sales Desk</span></div>
 <p class="mut" style="margin:8px 0 18px">Quote a customer in 60 seconds and never miss a follow-up. Made for car sales advisors and other salespeople in Malaysia.</p>
 ${m==='reset'?`<div class="card"><form id="g-reset"><h3>Set a new password</h3><label class="f" for="g-npw">New password (8+ characters)</label><input class="inp" id="g-npw" type="password" minlength="8" autocomplete="new-password" required><button class="btn pri full" style="margin-top:14px">Save new password</button><p class="err" id="g-err">${esc(msg||'')}</p></form></div>`:
 `<div class="card"><div class="seg" style="margin-bottom:6px"><button type="button" data-a="gate" data-m="in" class="${m==='in'?'on':''}">Sign in</button><button type="button" data-a="gate" data-m="up" class="${m==='up'?'on':''}">Create account</button></div>
 <form id="g-form" data-m="${m}">${m==='up'?`<label class="f" for="g-name">Your name</label><input class="inp" id="g-name" autocomplete="name" required>`:''}
 <label class="f" for="g-em">Email</label><input class="inp" id="g-em" type="email" autocomplete="email" required>
 <label class="f" for="g-pw">Password${m==='up'?' (8+ characters)':''}</label><input class="inp" id="g-pw" type="password" minlength="${m==='up'?8:1}" autocomplete="${m==='up'?'new-password':'current-password'}" required>
 <button class="btn pri full" style="margin-top:14px">${m==='up'?'Create my free account':'Sign in'}</button>
 <p class="err" id="g-err" role="alert">${esc(msg||'')}</p>
 ${m==='in'?`<p class="sm"><button type="button" class="btn gh sm" data-a="forgot">Forgot password? Email me a reset link</button></p>`:''}
 <p class="xs mut">One Kerja Senang account works for Sales Desk and Duit Desk.</p></form></div>`}
 <div class="card"><b>Just want to try?</b><p class="sm mut" style="margin:4px 0 10px">Use it now without an account. Your data stays on this phone only. You can move it into an account later.</p><button class="btn y full" data-a="local">Try it on this phone</button></div>
 <p class="xs mut" style="text-align:center">Quotes are estimates. Final prices, loan approval, insurance and road tax come from the dealer, bank, insurer and JPJ. By <a href="../">Kerja Senang</a> · <a href="../privacy.html">Privacy</a></p></div>`}
document.addEventListener('submit',async e=>{const f=e.target;
 if(f.id==='g-form'){e.preventDefault();const err=$('#g-err');err.textContent='';if(!sb){err.textContent='Online accounts are not available right now. Use "Try it on this phone".';return}
  const email=$('#g-em').value.trim().toLowerCase(),pw=$('#g-pw').value;const btn=f.querySelector('button.pri');btn.disabled=true;
  try{let r;if(f.dataset.m==='up'){const name=$('#g-name').value.trim();r=await sb.auth.signUp({email,password:pw,options:{data:{name}}});
    if(r.error&&/already registered/i.test(r.error.message))r=await sb.auth.signInWithPassword({email,password:pw});
    if(r.error)throw r.error;if(!r.data.session){r=await sb.auth.signInWithPassword({email,password:pw});if(r.error)throw new Error('Account made. Check your email to confirm it, then sign in.')}
    localStorage.setItem('salesdemo:newname:'+r.data.user.id,name)}
   else{r=await sb.auth.signInWithPassword({email,password:pw});if(r.error)throw r.error}
   await startCloud(r.data.session.user)}catch(x){err.textContent=sbErr(x);btn.disabled=false}}
 if(f.id==='g-reset'){e.preventDefault();const r=await sb.auth.updateUser({password:$('#g-npw').value});if(r.error){$('#g-err').textContent=sbErr(r.error);return}history.replaceState(null,'',location.pathname);const s=await sb.auth.getSession();if(s.data.session)startCloud(s.data.session.user);else gate('in','Password changed. Sign in with it.')}
});

async function startCloud(user){S.mode='cloud';S.uid=user.id;S.email=user.email;localStorage.setItem('salesdemo:mode','cloud');loadLocal();
 try{const n=await loadCloud();
  const loc=JSON.parse(localStorage.getItem('salesdemo:data:local')||'null');
  if(n===0&&loc&&loc.data&&Object.keys(loc.data.customers||{}).length&&confirm('Copy the customers and quotes you added on this phone (without an account) into your account?')){
   const list=[];COLLS.forEach(c=>Object.values(loc.data[c]||{}).forEach(o=>list.push([c,o])));await saveMany(list);toast('Phone data copied into your account.')}
 }catch(e){if(!all('templates').length){S.mode=null;gate('in',sbErr(e));return}toast('Offline: showing what is saved on this phone.')}
 await seed();const nm=localStorage.getItem('salesdemo:newname:'+S.uid);if(nm){const p={...prof()};if(!p.name){p.name=nm;await save('profile',p)}localStorage.removeItem('salesdemo:newname:'+S.uid)}
 boot()}
async function startLocal(){S.mode='local';S.uid=null;S.email='';localStorage.setItem('salesdemo:mode','local');loadLocal();await seed();boot()}
async function signOut(){if(S.mode==='cloud'){await flush();await sb.auth.signOut()}localStorage.removeItem('salesdemo:mode');S.mode=null;S.uid=null;COLLS.forEach(c=>S.data[c]={});gate('in')}

/* ---------- shell ---------- */
const NAV=[['today','📋','Today'],['customers','👥','Customers'],['quote','🧮','Quote'],['cars','🚗','Price list'],['more','☰','More']];
function boot(){$('#app').innerHTML=`<div class="wrap"><header class="top"><div class="logo">${LOGO}<span>Sales Desk</span></div><div class="sp"></div>${S.mode==='local'?'<span class="tag o" title="Saved on this phone only">Demo</span>':''}<button class="ib" data-a="nav" data-v="settings" aria-label="Settings">⚙️</button></header>
 <main id="main"></main></div><button class="fab" data-a="newCust" aria-label="Add a customer">+</button>
 <nav class="bot"><div class="in2">${NAV.map(([v,e,l])=>`<button data-a="nav" data-v="${v}" id="nav-${v}"><span class="e">${e}</span>${l}</button>`).join('')}</div></nav>`;
 const h=location.hash.slice(1);go(NAV.some(n=>n[0]===h)?h:'today');reminderCheck();setInterval(reminderCheck,36e5)}
function go(v,arg){S.view=v;S.arg=arg;if(NAV.some(n=>n[0]===v))history.replaceState(null,'','#'+v);render();window.scrollTo(0,0)}
const SUBOF={customer:'customers',settings:'more',templates:'more',commission:'more',dsr:'quote'};
function render(){if(S.view==='gate')return;const top=SUBOF[S.view]||S.view;
 $$('nav.bot button').forEach(b=>b.classList.toggle('on',b.dataset.v===top));
 const fab=$('.fab');if(fab)fab.classList.toggle('hidden',S.view==='quote');
 const fn=VIEWS[S.view]||VIEWS.today;$('#main').innerHTML=fn(S.arg);if(AFTER[S.view])AFTER[S.view](S.arg)}
const VIEWS={},AFTER={},ACT={};

/* ---------- customer helpers ---------- */
const custs=()=>all('customers');
const custName=id=>{const c=get('customers',id);return c?c.name:''};
const custCar=c=>c?(c.car||c.model||'car'):'car';
function fillTpl(text,c){const p=prof();return String(text||'').replace(/\{name\}/g,c?(c.name||'').split(' ')[0]:'').replace(/\{car\}/g,custCar(c)).replace(/\{me\}/g,p.name||'').replace(/\{company\}/g,p.company||'our showroom').replace(/\s+([,.!])/g,'$1')}
function logC(c,text,kind){c.log=c.log||[];c.log.unshift({d:new Date().toISOString(),t:text,k:kind||'note'});if(c.log.length>200)c.log.length=200}
const openTasks=cid=>all('tasks').filter(t=>!t.done&&(!cid||t.cid===cid)).sort((a,b)=>(a.due+(a.time||'')).localeCompare(b.due+(b.time||'')));
async function addTask(cid,due,note,time){return save('tasks',{cid,due,note,time:time||'',done:false})}
async function setStage(c,stage,silent){if(c.stage===stage)return;const old=c.stage;c.stage=stage;c.stageDates={...(c.stageDates||{}),[stage]:today()};logC(c,'Stage: '+stageName(old)+' → '+stageName(stage),'stage');
 const t=today();
 if(stage==='testdrive')await addTask(c.id,addDays(t,1),'Follow up after test drive');
 if(stage==='quoted'&&!openTasks(c.id).length)await addTask(c.id,addDays(t,2),'Follow up on the quotation');
 if(stage==='loan')await addTask(c.id,addDays(t,3),'Check loan status with the bank');
 if(stage==='delivered'){if(!c.delivered)c.delivered=t;if(!c.regDate)c.regDate=c.delivered;openTasks(c.id).forEach(x=>{x.done=true;x.doneAt=t;save('tasks',x)});await addTask(c.id,addDays(c.delivered,7),'After-delivery call: how is the car? Ask for a referral')}
 if(stage==='lost')openTasks(c.id).forEach(x=>{x.done=true;x.doneAt=t;save('tasks',x)});
 await save('customers',c);if(!silent)toast('Moved to '+stageName(stage)+'.')}

/* after-sale reminders: first service 1 month after delivery, then every 6 months; insurance and road tax renewal every year */
function afterSale(c,from,to){const out=[];if(c.stage!=='delivered'||!c.delivered)return out;const done=c.asDone||{};
 let d=addMonthsD(c.delivered,1),i=0;while(d<=to&&i<40){if(d>=from&&!done['svc-'+d])out.push({c,k:'svc-'+d,d,txt:i===0?'First service (1,000 km)':'Service due',tpl:'Service reminder'});d=addMonthsD(c.delivered,6*(i+1));i++}
 if(c.regDate){for(let y=1;y<=15;y++){const rd=addMonthsD(c.regDate,12*y);if(rd>to)break;const rem=addDays(rd,-30);if(rd>=from&&!done['ren-'+rd])out.push({c,k:'ren-'+rd,d:rd,txt:'Insurance and road tax renewal',tpl:'Insurance and road tax renewal',early:rem})}}
 return out}
function birthdays(from,to){const out=[];custs().forEach(c=>{if(!c.bday)return;const[mm,dd]=c.bday.split('-').slice(-2);for(const y of[from.slice(0,4),to.slice(0,4)]){const d=y+'-'+mm+'-'+dd;if(d>=from&&d<=to&&!(c.asDone||{})['bd-'+d]){out.push({c,k:'bd-'+d,d,txt:'Birthday',tpl:'Birthday wishes'});break}}});return out}

/* ---------- Today ---------- */
function taskRow(t){const c=get('customers',t.cid);const late=t.due<today();
 return `<div class="li"><button class="ck" data-a="doneTask" data-id="${t.id}" aria-label="Mark done">✓</button><button class="grow lb" data-a="openCust" data-id="${t.cid||''}"><div class="t">${esc(c?c.name:'(no customer)')}${c&&c.heat==='hot'?' <span class="tag r">Hot</span>':''}</div><div class="s">${esc(t.note||'Follow up')} · <span class="${late?'out b':''}">${t.due===today()?'Today':nice(t.due)}${t.time?' '+esc(t.time):''}</span></div></button>
 ${c&&c.phone?`<button class="btn sm" data-a="waPick" data-id="${c.id}" aria-label="WhatsApp ${esc(c.name)}">💬</button><button class="btn sm gh" data-a="call" data-id="${c.id}" aria-label="Call ${esc(c.name)}">📞</button>`:''}</div>`}
function asRow(x){return `<div class="li"><button class="ck" data-a="asDone" data-id="${x.c.id}" data-k="${x.k}" aria-label="Mark done">✓</button><button class="grow lb" data-a="openCust" data-id="${x.c.id}"><div class="t">${esc(x.c.name)}</div><div class="s">${esc(x.txt)} · ${x.d===today()?'Today':nice(x.d)}${x.c.car?' · '+esc(x.c.car):''}</div></button>${x.c.phone?`<button class="btn sm" data-a="waTpl" data-id="${x.c.id}" data-t="${esc(x.tpl)}" aria-label="WhatsApp">💬</button>`:''}</div>`}
VIEWS.today=()=>{const t=today(),wk=addDays(t,7);const tasks=openTasks();
 const late=tasks.filter(x=>x.due<t),now=tasks.filter(x=>x.due===t),soon=tasks.filter(x=>x.due>t&&x.due<=wk);
 const doneToday=all('tasks').filter(x=>x.done&&x.doneAt===t);
 const as=[];custs().forEach(c=>as.push(...afterSale(c,addDays(t,-30),addDays(t,30)).filter(x=>x.k.startsWith('ren-')?(x.early<=t):(x.d<=addDays(t,7)))));as.push(...birthdays(t,addDays(t,3)));as.sort((a,b)=>a.d.localeCompare(b.d));
 const k=thisYM();const inM=(c,s)=>(c.stageDates||{})[s]&&c.stageDates[s].slice(0,7)===k;const cs=custs();
 const leads=cs.filter(c=>c.createdDay&&c.createdDay.slice(0,7)===k).length,quotes=all('quotes').filter(q=>(q.date||'').slice(0,7)===k).length,booked=cs.filter(c=>inM(c,'booked')).length,deliv=cs.filter(c=>inM(c,'delivered')).length;
 const tgt=+prof().target||0;
 const hotNoTask=cs.filter(c=>c.heat==='hot'&&!['delivered','lost'].includes(c.stage)&&!openTasks(c.id).length);
 const p=prof();
 return `${!p.name?`<div class="banner">👋 Welcome! Add your name and showroom in <button class="lnk" data-a="nav" data-v="settings">Settings</button> so quotes and messages carry them. Then add your models in <button class="lnk" data-a="nav" data-v="cars">Price list</button>.</div>`:''}
 <div class="card hero"><div class="lbl">${niceYM(k)}</div><div class="big">${deliv} delivered${tgt?` <span style="font-size:15px;opacity:.85">of ${tgt} target</span>`:''}</div>${tgt?`<div class="bar" style="background:rgba(255,255,255,.25)"><i style="width:${Math.min(100,deliv/tgt*100)}%;background:var(--y)"></i></div>`:''}
 <div class="cols3" style="margin-top:10px"><div class="stat"><b>${leads}</b><span class="xs">New leads</span></div><div class="stat"><b>${quotes}</b><span class="xs">Quotes</span></div><div class="stat"><b>${booked}</b><span class="xs">Bookings</span></div></div></div>
 <div class="btns" style="margin-bottom:12px"><button class="btn pri" data-a="nav" data-v="quote">🧮 New quote</button><button class="btn" data-a="newCust">+ Customer</button><button class="btn gh" data-a="newTask">+ Follow-up</button></div>
 <h2>Follow-ups</h2>
 ${late.length?`<h3 class="out">Late (${late.length})</h3><div class="list">${late.map(taskRow).join('')}</div>`:''}
 <h3>Today (${now.length})</h3>${now.length?`<div class="list">${now.map(taskRow).join('')}</div>`:`<div class="empty sm">${late.length?'Nothing else due today.':'Nothing due today. 🎉'}</div>`}
 ${soon.length?`<h3>Next 7 days (${soon.length})</h3><div class="list">${soon.map(taskRow).join('')}</div>`:''}
 ${doneToday.length?`<p class="xs mut">Done today: ${doneToday.length} ✓</p>`:''}
 ${hotNoTask.length?`<h2>Hot leads with no follow-up</h2><div class="list">${hotNoTask.map(c=>`<button class="li" data-a="openCust" data-id="${c.id}"><span class="ic">🔥</span><span class="grow"><div class="t">${esc(c.name)}</div><div class="s">${esc(stageName(c.stage))}${c.car?' · '+esc(c.car):''}</div></span><span class="tag o">Set one</span></button>`).join('')}</div>`:''}
 <h2>After-sale reminders</h2>${as.length?`<div class="list">${as.map(asRow).join('')}</div>`:`<div class="empty sm">No service, renewal or birthday reminders right now. They appear here for customers marked Delivered.</div>`}`};

ACT.doneTask=async d=>{const t={...get('tasks',d.id)};t.done=true;t.doneAt=today();await save('tasks',t);const c=get('customers',t.cid);if(c){const cc={...c};logC(cc,'Done: '+(t.note||'follow-up'),'task');await save('customers',cc)}
 toast('Done. Set the next follow-up?');render();if(c&&!['delivered','lost'].includes(c.stage))setTimeout(()=>ACT.newTask({cid:c.id}),350)};
ACT.asDone=async d=>{const c={...get('customers',d.id)};c.asDone={...(c.asDone||{}),[d.k]:today()};logC(c,'Reminder done: '+d.k.replace(/^(svc|ren|bd)-/,m=>({'svc-':'service ','ren-':'renewal ','bd-':'birthday '}[m])),'task');await save('customers',c);render()};

/* ---------- Customers ---------- */
let CF={q:'',stage:'active'};
VIEWS.customers=()=>{const cs=custs();const cnt=s=>cs.filter(c=>c.stage===s).length;const act=cs.filter(c=>!['delivered','lost'].includes(c.stage)).length;
 const q=CF.q.toLowerCase();let l=cs.filter(c=>CF.stage==='all'?true:CF.stage==='active'?!['delivered','lost'].includes(c.stage):c.stage===CF.stage);
 if(q)l=l.filter(c=>[c.name,c.phone,c.car,c.area,c.plate,c.notes].join(' ').toLowerCase().includes(q));
 l.sort((a,b)=>(b.updated||0)-(a.updated||0));
 return `<h1>Customers <span class="mut sm">${cs.length}</span></h1>
 <input class="inp" data-in="cq" placeholder="Search name, phone, car or plate" value="${esc(CF.q)}" aria-label="Search customers">
 <div class="chips" style="margin:10px 0"><button class="chip ${CF.stage==='active'?'on':''}" data-a="cf" data-s="active">Active ${act}</button>${STAGES.map(([k,n])=>`<button class="chip ${CF.stage===k?'on':''}" data-a="cf" data-s="${k}">${n} ${cnt(k)}</button>`).join('')}<button class="chip ${CF.stage==='all'?'on':''}" data-a="cf" data-s="all">All</button></div>
 <div class="pipe">${STAGES.slice(0,8).map(([k,n])=>`<button data-a="cf" data-s="${k}" title="${n}"><b>${cnt(k)}</b><span>${n.split(' ')[0]}</span></button>`).join('')}</div>
 ${l.length?`<div class="list">${l.map(c=>{const nt=openTasks(c.id)[0];return `<button class="li" data-a="openCust" data-id="${c.id}"><span class="ic">${c.heat==='hot'?'🔥':c.stage==='delivered'?'🚗':c.stage==='lost'?'✖️':'👤'}</span><span class="grow" style="min-width:0;flex:1"><div class="t">${esc(c.name)}</div><div class="s">${esc(stageName(c.stage))}${c.car?' · '+esc(c.car):''}${nt?' · next '+(nt.due===today()?'today':nice(nt.due)):''}</div></span>${c.heat?`<span class="tag ${HEAT[c.heat][1]}">${HEAT[c.heat][0]}</span>`:''}</button>`}).join('')}</div>`
 :`<div class="empty">${cs.length?'No customers match.':'No customers yet. Tap + to add your first lead, or import a list in More.'}</div>`}`};
ACT.cf=d=>{CF.stage=d.s;render()};

function custForm(c){c=c||{};const p=prof();const cars=all('cars').sort((a,b)=>a.title.localeCompare(b.title));
 return `<form id="f-cust"><input type="hidden" id="c-id" value="${c.id||''}">
 <label class="f" for="c-name">Name</label><input class="inp" id="c-name" value="${esc(c.name||'')}" required autofocus autocomplete="off">
 <div class="cols"><div><label class="f" for="c-phone">Phone</label><input class="inp" id="c-phone" type="tel" value="${esc(c.phone||'')}" placeholder="012-345 6789"></div>
 <div><label class="f" for="c-src">Source</label><select class="inp" id="c-src">${SOURCES.map(s=>opt(s,s,c.source||'Walk-in')).join('')}</select></div></div>
 <label class="f" for="c-car">Interested in</label><input class="inp" id="c-car" list="carlist" value="${esc(c.car||'')}" placeholder="Model and variant"><datalist id="carlist">${cars.map(x=>`<option value="${esc(x.title)}">`).join('')}</datalist>
 <div class="cols"><div><label class="f" for="c-budget">Budget a month (RM)</label><input class="inp" id="c-budget" inputmode="decimal" value="${esc(c.budget||'')}"></div>
 <div><label class="f" for="c-pay">Paying by</label><select class="inp" id="c-pay">${opt('loan','Loan',c.pay)}${opt('cash','Cash',c.pay)}</select></div></div>
 <label class="f">How hot?</label><div class="seg" id="c-heat">${Object.entries(HEAT).map(([k,[n]])=>`<button type="button" data-a="heatPick" data-h="${k}" class="${(c.heat||'warm')===k?'on':''}">${n}</button>`).join('')}</div>
 ${c.id?'':`<label class="f" for="c-fu">First follow-up</label><input class="inp" id="c-fu" type="date" value="${addDays(today(),1)}">`}
 <details style="margin-top:10px"${c.id?' open':''}><summary class="sm b">More details</summary>
 <div class="cols"><div><label class="f" for="c-area">Area</label><input class="inp" id="c-area" value="${esc(c.area||'')}"></div><div><label class="f" for="c-bday">Birthday</label><input class="inp" id="c-bday" type="date" value="${esc(c.bday&&c.bday.length===10?c.bday:'')}"></div></div>
 <div class="cols"><div><label class="f" for="c-tcar">Trade-in car</label><input class="inp" id="c-tcar" value="${esc(c.tradeCar||'')}" placeholder="e.g. Myvi 2015"></div><div><label class="f" for="c-tplate">Trade-in plate</label><input class="inp" id="c-tplate" value="${esc(c.tradePlate||'')}"></div></div>
 <label class="f" for="c-notes">Notes</label><textarea class="inp" id="c-notes">${esc(c.notes||'')}</textarea></details>
 <button class="btn pri full" style="margin-top:14px">${c.id?'Save':'Add customer'}</button></form>`}
ACT.newCust=()=>sheet('New customer',custForm());
ACT.editCust=d=>sheet('Edit customer',custForm(get('customers',d.id)));
ACT.heatPick=(d,el)=>{$$('#c-heat button').forEach(b=>b.classList.toggle('on',b===el))};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-cust')return;ev.preventDefault();const id=$('#c-id').value;const c={...(id?get('customers',id):{stage:'new',createdDay:today(),log:[]})};
 const heat=($('#c-heat button.on')||{}).dataset;
 Object.assign(c,{name:$('#c-name').value.trim(),phone:$('#c-phone').value.trim(),source:$('#c-src').value,car:$('#c-car').value.trim(),budget:$('#c-budget').value.trim(),pay:$('#c-pay').value,heat:heat?heat.h:'warm',
  area:$('#c-area').value.trim(),bday:$('#c-bday').value,tradeCar:$('#c-tcar').value.trim(),tradePlate:$('#c-tplate').value.trim(),notes:$('#c-notes').value.trim()});
 if(!c.name)return;if(!id){c.stageDates={new:today()};logC(c,'Added ('+c.source+')','stage')}
 const s=await save('customers',c);if(!id){const fu=$('#c-fu')&&$('#c-fu').value;if(fu)await addTask(s.id,fu,'First follow-up')}
 closeSheet();toast(id?'Saved.':'Customer added.');if(id)render();else go('customer',s.id)});

/* ---------- One customer ---------- */
let CTAB='info';
VIEWS.customer=id=>{const c=get('customers',id);if(!c)return `<div class="empty">Customer not found. <button class="lnk" data-a="nav" data-v="customers">Back</button></div>`;
 const tasks=openTasks(c.id),quotes=all('quotes').filter(q=>q.customerId===c.id).sort((a,b)=>(b.created||0)-(a.created||0));
 const i=stageIdx(c.stage);
 return `<button class="lnk" data-a="nav" data-v="customers">← Customers</button>
 <div class="card"><div class="row"><div class="grow"><h1 style="margin:0">${esc(c.name)}</h1><div class="sm mut">${esc(c.phone||'No phone')}${c.car?' · '+esc(c.car):''}${c.source?' · '+esc(c.source):''}</div></div>${c.heat?`<span class="tag ${HEAT[c.heat][1]}">${HEAT[c.heat][0]}</span>`:''}</div>
 <div class="btns" style="margin-top:12px">${c.phone?`<button class="btn pri" data-a="call" data-id="${c.id}">📞 Call</button><button class="btn wa" data-a="waPick" data-id="${c.id}">💬 WhatsApp</button>`:''}<button class="btn" data-a="quoteFor" data-id="${c.id}">🧮 Quote</button><button class="btn gh" data-a="editCust" data-id="${c.id}">Edit</button></div></div>
 <div class="card"><div class="row"><b class="grow">Stage</b><span class="tag ${c.stage==='lost'?'r':c.stage==='delivered'?'g':''}">${esc(stageName(c.stage))}</span></div>
 <div class="steps">${STAGES.slice(0,8).map(([k,n],j)=>`<button data-a="stage" data-id="${c.id}" data-s="${k}" class="${j<=i&&c.stage!=='lost'?'on':''}" title="${n}" aria-label="Move to ${n}">${j+1}</button>`).join('')}</div>
 <div class="btns">${i<7&&c.stage!=='lost'?`<button class="btn sm pri" data-a="stage" data-id="${c.id}" data-s="${STAGES[i+1][0]}">Next: ${STAGES[i+1][1]} →</button>`:''}${c.stage!=='lost'&&c.stage!=='delivered'?`<button class="btn sm red" data-a="lost" data-id="${c.id}">Lost</button>`:''}${c.stage==='lost'?`<span class="sm mut">Reason: ${esc(c.lostReason||'-')}</span> <button class="btn sm" data-a="stage" data-id="${c.id}" data-s="contacted">Reopen</button>`:''}</div></div>
 <div class="seg" style="margin-bottom:12px">${[['info','Follow-ups'],['quotes','Quotes '+quotes.length],['loan','Loan'],['after','After sale']].map(([k,n])=>`<button data-a="ctab" data-t="${k}" class="${CTAB===k?'on':''}">${n}</button>`).join('')}</div>
 ${CTAB==='info'?`<div class="row"><h2 class="grow" style="margin:4px 0 8px">Next follow-ups</h2><button class="btn sm" data-a="newTask" data-cid="${c.id}">+ Add</button></div>
  ${tasks.length?`<div class="list">${tasks.map(taskRow).join('')}</div>`:`<div class="empty sm">No follow-up set. <button class="lnk" data-a="newTask" data-cid="${c.id}">Set one</button></div>`}
  <div class="row"><h2 class="grow" style="margin:14px 0 8px">Notes and history</h2></div>
  <form id="f-note" class="row" style="margin-bottom:10px"><input type="hidden" id="n-cid" value="${c.id}"><input class="inp grow" id="n-text" placeholder="Add a note, e.g. wife prefers white" aria-label="Note"><button class="btn">Add</button></form>
  <div class="tl">${(c.log||[]).slice(0,40).map(l=>`<div class="tli"><span class="xs mut">${nice(l.d.slice(0,10))}</span> ${esc(l.t)}</div>`).join('')||'<div class="empty sm">Nothing yet.</div>'}</div>
  ${c.notes?`<p class="sm"><b>Notes:</b> ${esc(c.notes)}</p>`:''}`:''}
 ${CTAB==='quotes'?(quotes.length?`<div class="list">${quotes.map(q=>{const r=quoteCalc(q);return `<button class="li" data-a="openQuote" data-id="${q.id}"><span class="ic">🧾</span><span class="grow"><div class="t">${esc(q.title||'Quote')}</div><div class="s">${nice(q.date)} · ${r.finance?rm(r.pay)+'/mo · '+q.tenureY+' yrs':'Cash '+rm(r.carNet)}</div></span></button>`}).join('')}</div>`:`<div class="empty sm">No quotes yet.</div>`)+`<button class="btn pri full" data-a="quoteFor" data-id="${c.id}">🧮 New quote for ${esc(c.name.split(' ')[0])}</button>`:''}
 ${CTAB==='loan'?loanTab(c):''}
 ${CTAB==='after'?afterTab(c):''}
 <button class="btn red full" style="margin-top:18px" data-a="delCust" data-id="${c.id}">Delete customer</button>`};
ACT.ctab=d=>{CTAB=d.t;render()};
ACT.openCust=d=>{if(!d.id)return;CTAB='info';go('customer',d.id)};
ACT.stage=async d=>{const c={...get('customers',d.id)};await setStage(c,d.s);render()};
ACT.lost=d=>sheet('Why was it lost?',`<div class="list">${LOST.map(r=>`<button class="li" data-a="lostWhy" data-id="${d.id}" data-r="${esc(r)}"><span class="grow t">${esc(r)}</span></button>`).join('')}</div>`);
ACT.lostWhy=async d=>{const c={...get('customers',d.id)};c.lostReason=d.r;await setStage(c,'lost');closeSheet();render()};
ACT.delCust=async d=>{if(!confirm('Delete this customer, their follow-ups and quotes? This cannot be undone.'))return;for(const t of all('tasks').filter(t=>t.cid===d.id))await del('tasks',t.id);for(const q of all('quotes').filter(q=>q.customerId===d.id))await del('quotes',q.id);await del('customers',d.id);toast('Deleted.');go('customers')};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-note')return;ev.preventDefault();const t=$('#n-text').value.trim();if(!t)return;const c={...get('customers',$('#n-cid').value)};logC(c,t,'note');await save('customers',c);render()});

/* call and WhatsApp */
ACT.call=async d=>{const c={...get('customers',d.id)};logC(c,'Called','call');await save('customers',c);if(c.stage==='new')await setStage(c,'contacted',true);location.href=telLink(c.phone);setTimeout(render,300)};
ACT.waPick=d=>{const c=get('customers',d.id);const tp=all('templates').sort((a,b)=>(a.ord||0)-(b.ord||0));
 sheet('WhatsApp '+c.name.split(' ')[0],`<p class="sm mut" style="margin-top:0">Pick a ready message. It opens WhatsApp with the text filled in. You can change it before sending.</p>
 <div class="list">${tp.map(t=>`<button class="li" data-a="waSend" data-id="${c.id}" data-t="${t.id}"><span class="grow" style="min-width:0"><div class="t">${esc(t.name)}</div><div class="s">${esc(fillTpl(t.text,c))}</div></span></button>`).join('')}
 <button class="li" data-a="waSend" data-id="${c.id}"><span class="grow t">Blank message</span></button></div><p class="xs mut">Edit these messages in More → Message templates.</p>`)};
ACT.waSend=async d=>{const c={...get('customers',d.id)};const t=d.t?get('templates',d.t):null;const text=t?fillTpl(t.text,c):'';logC(c,'WhatsApp'+(t?': '+t.name:''),'wa');await save('customers',c);if(c.stage==='new')await setStage(c,'contacted',true);closeSheet();openLink(waLink(c.phone,text));render()};
ACT.waTpl=async d=>{const t=all('templates').find(x=>x.name===d.t);if(t)return ACT.waSend({id:d.id,t:t.id});ACT.waSend({id:d.id})};

/* follow-up tasks */
ACT.newTask=d=>{const cs=custs().filter(c=>!['lost'].includes(c.stage)).sort((a,b)=>a.name.localeCompare(b.name));const t=today();
 const quick=[['Tomorrow',1],['In 2 days',2],['In 3 days',3],['Next week',7],['In 2 weeks',14]];
 sheet('New follow-up',`<form id="f-task"><label class="f" for="t-cid">Customer</label><select class="inp" id="t-cid" required>${d.cid?'':'<option value="">Choose…</option>'}${cs.map(c=>opt(c.id,c.name+(c.car?' · '+c.car:''),d.cid)).join('')}</select>
 <label class="f" for="t-note">What to do</label><input class="inp" id="t-note" value="${esc(d.note||'')}" placeholder="e.g. Call about loan documents" list="tnotes"><datalist id="tnotes">${['Follow up on the quotation','Call back','Send latest promo','Invite for test drive','Collect loan documents','Check loan status','Confirm delivery date'].map(x=>`<option value="${x}">`).join('')}</datalist>
 <label class="f">When</label><div class="chips" style="margin-bottom:8px">${quick.map(([n,k])=>`<button type="button" class="chip" data-a="tq" data-d="${addDays(t,k)}">${n}</button>`).join('')}</div>
 <div class="cols"><input class="inp" id="t-due" type="date" value="${addDays(t,1)}" required aria-label="Date"><input class="inp" id="t-time" type="time" aria-label="Time (optional)"></div>
 <button class="btn pri full" style="margin-top:14px">Save follow-up</button></form>`)};
ACT.tq=(d,el)=>{$('#t-due').value=d.d;$$('#f-task .chip').forEach(b=>b.classList.toggle('on',b===el))};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-task')return;ev.preventDefault();const cid=$('#t-cid').value;if(!cid){toast('Choose a customer.');return}
 await addTask(cid,$('#t-due').value,$('#t-note').value.trim()||'Follow up',$('#t-time').value);closeSheet();toast('Follow-up saved for '+nice($('#t-due').value)+'.');render()});

/* loan tab: affordability, documents, banks */
function loanTab(c){const docs=c.docs||{};const banks=c.banks||[];const lastQ=all('quotes').filter(q=>q.customerId===c.id).sort((a,b)=>(b.created||0)-(a.created||0))[0];
 const pay=lastQ?quoteCalc(lastQ).pay:num(c.budget);const r=dsr(c.income,c.debts,pay);const got=DOCS.filter(x=>docs[x]).length;
 return `<div class="card"><h3 style="margin-top:0">Can they afford it? (DSR)</h3>
 <div class="cols"><div><label class="f" for="l-inc">Net income a month (RM)</label><input class="inp" id="l-inc" inputmode="decimal" value="${esc(c.income||'')}" data-lf="income" data-id="${c.id}"></div><div><label class="f" for="l-debt">Other loans a month (RM)</label><input class="inp" id="l-debt" inputmode="decimal" value="${esc(c.debts||'')}" data-lf="debts" data-id="${c.id}" placeholder="House, car, PTPTN, cards"></div></div>
 <p class="sm mut">New car instalment: <b>${rm(pay)}</b>${lastQ?' (from the latest quote)':' (from budget)'}</p>
 ${r?`<div class="res"><div class="big ${r.band==='g'?'in':r.band==='r'?'out':''}">DSR ${r.pct}%</div><div class="sm">${r.txt}</div></div>`:'<p class="sm mut">Enter income to see the debt service ratio.</p>'}
 <p class="xs mut">Rough guide only. Each bank uses its own rules and checks CCRIS and CTOS.</p></div>
 <div class="card"><div class="row"><h3 class="grow" style="margin:0">Documents</h3><span class="tag ${got===DOCS.length?'g':'o'}">${got}/${DOCS.length}</span></div>
 ${DOCS.map(x=>`<label class="chk"><input type="checkbox" data-doc="${esc(x)}" data-id="${c.id}" ${docs[x]?'checked':''}> ${esc(x)}</label>`).join('')}
 ${c.phone?`<button class="btn sm wa" style="margin-top:8px" data-a="waTpl" data-id="${c.id}" data-t="Loan documents needed">💬 Ask for documents</button>`:''}</div>
 <div class="card"><div class="row"><h3 class="grow" style="margin:0">Banks submitted</h3><button class="btn sm" data-a="bankAdd" data-id="${c.id}">+ Bank</button></div>
 ${banks.length?`<table class="t"><tr><th>Bank</th><th>Status</th><th class="r">Approved</th><th></th></tr>${banks.map((b,j)=>`<tr><td>${esc(b.bank)}<div class="xs mut">${nice(b.date)}</div></td><td><select class="inp sm" data-bk="${j}" data-id="${c.id}" aria-label="Status for ${esc(b.bank)}">${['Submitted','Pending','Approved','Rejected'].map(s=>opt(s,s,b.status)).join('')}</select></td><td class="r">${b.amt?rm0(b.amt):'-'}</td><td><button class="x" data-a="bankDel" data-id="${c.id}" data-j="${j}" aria-label="Remove">✕</button></td></tr>`).join('')}</table>`:'<p class="sm mut">Log each bank you send the application to, so you can chase them.</p>'}</div>`}
document.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset.lf){const c={...get('customers',t.dataset.id)};c[t.dataset.lf]=t.value.trim();await save('customers',c);render()}
 if(t.dataset.doc){const c={...get('customers',t.dataset.id)};c.docs={...(c.docs||{}),[t.dataset.doc]:t.checked};await save('customers',c);render()}
 if(t.dataset.bk!=null&&t.dataset.id){const c={...get('customers',t.dataset.id)};c.banks=(c.banks||[]).map(b=>({...b}));const b=c.banks[+t.dataset.bk];b.status=t.value;
  if(t.value==='Approved'){const a=prompt('Approved loan amount (RM)? Leave empty if not known.',b.amt||'');if(a)b.amt=num(a);logC(c,b.bank+' approved'+(b.amt?' '+rm0(b.amt):''),'loan');c.banks[+t.dataset.bk]=b;await save('customers',c);if(stageIdx(c.stage)<stageIdx('approved'))await setStage(c,'approved');}
  else{logC(c,b.bank+': '+t.value,'loan');await save('customers',c)}render()}
 if(t.dataset.as){const c={...get('customers',t.dataset.id)};c[t.dataset.as]=t.type==='number'?num(t.value):t.value.trim();await save('customers',c);render()}});
ACT.bankAdd=d=>sheet('Bank submitted',`<form id="f-bank"><input type="hidden" id="bk-id" value="${d.id}"><label class="f" for="bk-name">Bank</label><input class="inp" id="bk-name" list="banks" required autofocus><datalist id="banks">${['Maybank','Public Bank','CIMB','RHB','Hong Leong Bank','AmBank','Bank Islam','Bank Rakyat','Affin Bank','Alliance Bank','UOB','OCBC','Bank Muamalat','Toyota Capital','Other'].map(b=>`<option value="${b}">`).join('')}</datalist>
 <label class="f" for="bk-date">Date sent</label><input class="inp" id="bk-date" type="date" value="${today()}"><button class="btn pri full" style="margin-top:14px">Save</button></form>`);
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-bank')return;ev.preventDefault();const c={...get('customers',$('#bk-id').value)};c.banks=[...(c.banks||[]),{bank:$('#bk-name').value.trim(),date:$('#bk-date').value,status:'Submitted'}];logC(c,'Loan sent to '+$('#bk-name').value.trim(),'loan');
 await save('customers',c);if(stageIdx(c.stage)<stageIdx('loan'))await setStage(c,'loan',true);closeSheet();render()});
ACT.bankDel=async d=>{const c={...get('customers',d.id)};c.banks=(c.banks||[]).filter((b,j)=>j!==+d.j);await save('customers',c);render()};

/* after sale tab */
function afterTab(c){const t=today();const up=afterSale({...c,stage:'delivered',delivered:c.delivered||''},addDays(t,-365),addDays(t,400)).filter(x=>x.d>=addDays(t,-30)).slice(0,6);
 return `<div class="card"><h3 style="margin-top:0">Car and delivery</h3>
 <div class="cols"><div><label class="f" for="a-del">Delivered on</label><input class="inp" id="a-del" type="date" value="${esc(c.delivered||'')}" data-as="delivered" data-id="${c.id}"></div><div><label class="f" for="a-plate">Plate number</label><input class="inp" id="a-plate" value="${esc(c.plate||'')}" data-as="plate" data-id="${c.id}"></div></div>
 <div class="cols"><div><label class="f" for="a-reg">Insurance / road tax date</label><input class="inp" id="a-reg" type="date" value="${esc(c.regDate||'')}" data-as="regDate" data-id="${c.id}"></div><div><label class="f" for="a-com">My commission (RM)</label><input class="inp" id="a-com" type="number" inputmode="decimal" value="${esc(c.commission||'')}" data-as="commission" data-id="${c.id}"></div></div>
 ${c.stage!=='delivered'?`<p class="sm mut">Reminders start when the customer is marked Delivered.</p><button class="btn sm pri" data-a="stage" data-id="${c.id}" data-s="delivered">Mark delivered</button>`:''}</div>
 ${c.delivered?`<h3>Coming reminders</h3><div class="list">${up.map(x=>`<div class="li"><span class="ic">${x.k.startsWith('svc')?'🔧':'🛡️'}</span><span class="grow"><div class="t">${esc(x.txt)}</div><div class="s">${nice(x.d)}${(c.asDone||{})[x.k]?' · done':''}</div></span></div>`).join('')||'<div class="empty sm">None in the next year.</div>'}</div>`:''}`}

/* ---------- Quote calculator ---------- */
let Q=null,QLANG=null;
function newQuote(cid){const p=prof();const c=cid?get('customers',cid):null;
 const q={customerId:cid||'',date:today(),title:c&&c.car?c.car:'',price:'',colour:'',discounts:[],addons:[],finance:!(c&&c.pay==='cash'),tradeIn:'',settle:'',downMode:'pct',downPct:p.downPct??10,downAmt:'',rate:p.rate??3,tenureY:p.tenureY||9,
  insMode:'est',sumIns:'',ncd:0,insActual:'',rtIncl:true,fuel:'ice',cc:'',kw:'',body:'saloon',region:p.region||'pen',owner:'ind',fees:(p.fees||[]).map(f=>({...f})),booking:'',validDays:p.validDays||7,notes:''};
 if(c&&c.car){const car=all('cars').find(x=>x.title===c.car);if(car)applyCar(q,car)}
 return q}
function applyCar(q,car){Object.assign(q,{carId:car.id,title:car.title,price:car.price,fuel:car.fuel||'ice',cc:car.cc||'',kw:car.kw||'',body:car.body||'saloon'});if(car.insIncl)q.insMode='incl';return q}
VIEWS.quote=arg=>{if(arg&&String(arg).startsWith('c:')){Q=newQuote(arg.slice(2));S.arg=null}else if(arg&&get('quotes',arg)){Q=JSON.parse(JSON.stringify(get('quotes',arg)));S.arg=null}else if(!Q)Q=newQuote();
 if(!QLANG)QLANG=prof().lang||'en';
 const cs=custs().filter(c=>c.stage!=='lost').sort((a,b)=>a.name.localeCompare(b.name));const cars=all('cars').sort((a,b)=>a.title.localeCompare(b.title));const q=Q;
 const lst=(k,ph)=>`<div id="ql-${k}">${(q[k]||[]).map((x,i)=>`<div class="row ln2"><input class="inp grow" data-ql="${k}" data-i="${i}" data-k="name" value="${esc(x.name||'')}" placeholder="${ph}" aria-label="${ph}"><input class="inp" style="width:110px" inputmode="decimal" data-ql="${k}" data-i="${i}" data-k="amt" value="${esc(x.amt||'')}" placeholder="RM" aria-label="Amount"><button type="button" class="x" data-a="qlDel" data-k="${k}" data-i="${i}" aria-label="Remove">✕</button></div>`).join('')}</div><button type="button" class="btn sm gh" data-a="qlAdd" data-k="${k}">+ Add</button>`;
 return `<div class="row"><h1 class="grow">${q.id?'Edit quote':'New quote'}</h1><button class="btn sm gh" data-a="qReset">Start again</button></div>
 <div class="card"><div class="cols"><div><label class="f" for="q-cust">Customer</label><select class="inp" id="q-cust" data-q="customerId"><option value="">No customer yet</option>${cs.map(c=>opt(c.id,c.name,q.customerId)).join('')}</select></div>
 <div><label class="f" for="q-car">From price list</label><select class="inp" id="q-car" data-a2="pickCar"><option value="">${cars.length?'Choose a model…':'Price list is empty'}</option>${cars.map(c=>opt(c.id,c.title+' · '+rm0(c.price),q.carId)).join('')}</select></div></div>
 <label class="f" for="q-title">Model and variant</label><input class="inp" id="q-title" data-q="title" value="${esc(q.title)}" placeholder="e.g. Sedan 1.5 Premium">
 <div class="cols"><div><label class="f" for="q-price">Price on the road (RM)</label><input class="inp big" id="q-price" inputmode="decimal" data-q="price" value="${esc(q.price)}" placeholder="0"></div><div><label class="f" for="q-col">Colour</label><input class="inp" id="q-col" data-q="colour" value="${esc(q.colour||'')}"></div></div>
 <label class="f">Discounts and rebates</label>${lst('discounts','e.g. Year-end rebate')}
 <label class="f">Accessories and add-ons</label>${lst('addons','e.g. Tint, coating, dashcam')}</div>

 <div class="card"><div class="seg" style="margin-bottom:6px"><button type="button" data-a="qSet" data-k="finance" data-v="1" class="${q.finance?'on':''}">Loan</button><button type="button" data-a="qSet" data-k="finance" data-v="0" class="${!q.finance?'on':''}">Cash</button></div>
 <div class="cols"><div><label class="f" for="q-ti">Trade-in value (RM)</label><input class="inp" id="q-ti" inputmode="decimal" data-q="tradeIn" value="${esc(q.tradeIn)}"></div><div><label class="f" for="q-st">Trade-in loan to settle (RM)</label><input class="inp" id="q-st" inputmode="decimal" data-q="settle" value="${esc(q.settle)}"></div></div>
 ${q.finance?`<label class="f">Down payment</label><div class="row"><div class="seg" style="width:120px"><button type="button" data-a="qSet" data-k="downMode" data-v="pct" class="${q.downMode==='pct'?'on':''}">%</button><button type="button" data-a="qSet" data-k="downMode" data-v="amt" class="${q.downMode==='amt'?'on':''}">RM</button></div>
  <input class="inp grow" inputmode="decimal" data-q="${q.downMode==='pct'?'downPct':'downAmt'}" value="${esc(q.downMode==='pct'?q.downPct:q.downAmt)}" aria-label="Down payment"></div>
 <div class="cols"><div><label class="f" for="q-rate">Interest rate (% a year)</label><input class="inp" id="q-rate" inputmode="decimal" data-q="rate" value="${esc(q.rate)}"></div><div><label class="f" for="q-ten">Loan period</label><select class="inp" id="q-ten" data-q="tenureY">${[1,2,3,4,5,6,7,8,9].map(y=>opt(y,y+' years',q.tenureY)).join('')}</select></div></div>
 <p class="xs mut">Reducing balance, as required for car loans from 1 June 2026. Use the bank's effective rate.</p>`:''}</div>

 <div class="card"><h3 style="margin-top:0">Insurance</h3><div class="seg">${[['incl','In OTR'],['est','Estimate'],['actual','Actual'],['none','Leave out']].map(([k,n])=>`<button type="button" data-a="qSet" data-k="insMode" data-v="${k}" class="${q.insMode===k?'on':''}">${n}</button>`).join('')}</div>
 ${q.insMode==='est'?`<div class="cols"><div><label class="f" for="q-si">Sum insured (RM)</label><input class="inp" id="q-si" inputmode="decimal" data-q="sumIns" value="${esc(q.sumIns)}" placeholder="Car price"></div><div><label class="f" for="q-ncd">NCD</label><select class="inp" id="q-ncd" data-q="ncd">${NCD.map(n=>opt(n,n+'%',q.ncd)).join('')}</select></div></div><p class="xs mut" id="q-insinfo"></p>`:''}
 ${q.insMode==='actual'?`<label class="f" for="q-ia">Premium from the insurer (RM)</label><input class="inp" id="q-ia" inputmode="decimal" data-q="insActual" value="${esc(q.insActual)}">`:''}
 <h3>Road tax</h3><label class="chk"><input type="checkbox" data-qc="rtIncl" ${q.rtIncl?'checked':''}> Already in the OTR price</label>
 <div class="seg" style="margin-top:8px">${[['ice','Petrol / hybrid'],['ev','Electric']].map(([k,n])=>`<button type="button" data-a="qSet" data-k="fuel" data-v="${k}" class="${q.fuel===k?'on':''}">${n}</button>`).join('')}</div>
 <div class="cols">${q.fuel==='ev'?`<div><label class="f" for="q-kw">Motor power (kW)</label><input class="inp" id="q-kw" inputmode="decimal" data-q="kw" value="${esc(q.kw)}"></div>`:`<div><label class="f" for="q-cc">Engine (cc)</label><input class="inp" id="q-cc" inputmode="numeric" data-q="cc" value="${esc(q.cc)}"></div>`}
 <div><label class="f" for="q-reg">Region</label><select class="inp" id="q-reg" data-q="region">${opt('pen','Peninsular',q.region)}${opt('sbh','Sabah / Sarawak',q.region)}</select></div>
 ${q.fuel==='ev'?'':`<div><label class="f" for="q-body">Body</label><select class="inp" id="q-body" data-q="body">${opt('saloon','Saloon (sedan, hatch)',q.body)}${opt('non','Non-saloon (MPV, SUV, 4x4)',q.body)}</select></div>
 <div><label class="f" for="q-own">Owner</label><select class="inp" id="q-own" data-q="owner">${opt('ind','Individual',q.owner)}${opt('co','Company',q.owner)}</select></div>`}</div>
 <p class="xs mut" id="q-rtinfo"></p></div>

 <div class="card"><label class="f" style="margin-top:0">Other fees</label>${lst('fees','e.g. Registration and handling')}
 <div class="cols"><div><label class="f" for="q-bk">Booking fee paid (RM)</label><input class="inp" id="q-bk" inputmode="decimal" data-q="booking" value="${esc(q.booking)}"></div><div><label class="f" for="q-val">Quote valid for (days)</label><input class="inp" id="q-val" inputmode="numeric" data-q="validDays" value="${esc(q.validDays)}"></div></div>
 <label class="f" for="q-notes">Note on the quote</label><textarea class="inp" id="q-notes" data-q="notes" placeholder="e.g. Free 1st service, 5-year warranty">${esc(q.notes||'')}</textarea></div>

 <div class="card res-card" id="q-res"></div>
 <div class="card"><label class="f" style="margin-top:0" for="q-lang">Message language</label><div class="seg" id="q-lang">${[['en','English'],['bm','BM'],['zh','中文']].map(([k,n])=>`<button type="button" data-a="qLang" data-l="${k}" class="${QLANG===k?'on':''}">${n}</button>`).join('')}</div>
 <div class="btns" style="margin-top:12px"><button class="btn pri" data-a="qSave">💾 Save</button><button class="btn wa" data-a="qWa">💬 Send on WhatsApp</button><button class="btn" data-a="qCopy">📋 Copy text</button><button class="btn" data-a="qPdf">📄 PDF</button><button class="btn gh" data-a="qTable">Loan table</button></div></div>
 <p class="xs mut">Estimates only. Final price, loan, insurance and road tax come from the dealer, bank, insurer and JPJ.</p>
 <button class="qbar" id="q-bar" data-a="qJump" aria-label="Show the full result"></button>`};
AFTER.quote=()=>qRefresh();
function qRefresh(){const q=Q,c=quoteCalc(q);const el=$('#q-res');if(!el)return;const qb=$('#q-bar');if(qb)qb.innerHTML=c.price?(c.finance?`<b>${rm(c.pay)}</b>/month · ${q.tenureY} yrs<span>Upfront ${rm0(c.upfront)} ▾</span>`:`<b>${rm(c.carNet)}</b> cash<span>Total ${rm0(c.upfront)} ▾</span>`):'Enter the price to see the monthly instalment';
 el.innerHTML=c.finance?`<div class="lbl sm mut">Monthly instalment · ${q.tenureY} years at ${num(q.rate)}%</div><div class="big" id="q-pay">${rm(c.pay)}</div>
 <div class="tens">${c.tenures.map(t=>`<button data-a="qSet" data-k="tenureY" data-v="${t.y}" class="${+q.tenureY===t.y?'on':''}"><b>${rm0(t.pay)}</b><span>${t.y} yrs</span></button>`).join('')}</div>
 <table class="t"><tr><td>Car price after discounts</td><td class="r">${rm(c.carNet)}</td></tr>${num(q.tradeIn)?`<tr><td>Trade-in (net)</td><td class="r">${rm(c.netTrade)}</td></tr>`:''}<tr><td>Down payment</td><td class="r">${rm(c.down)}</td></tr><tr><td>Loan amount <span class="xs mut">(${fmt0(c.margin)}% of price)</span></td><td class="r">${rm(c.loan)}</td></tr><tr><td>Total interest</td><td class="r">${rm(c.totalInt)}</td></tr>
 ${c.ins?`<tr><td>Insurance${q.insMode==='est'?' (estimate)':''}</td><td class="r">${rm(c.ins)}</td></tr>`:''}${c.rt?`<tr><td>Road tax</td><td class="r">${rm(c.rt)}</td></tr>`:''}${c.fees?`<tr><td>Other fees</td><td class="r">${rm(c.fees)}</td></tr>`:''}${c.booking?`<tr><td>Booking fee paid</td><td class="r">-${rm(c.booking)}</td></tr>`:''}
 <tr><td class="b">Pay upfront</td><td class="r b" id="q-up">${rm(c.upfront)}</td></tr></table>${c.margin>90.01?'<p class="sm out">Loan is over 90% of the price. Most banks finance up to 90%, so raise the down payment.</p>':''}`
 :`<div class="lbl sm mut">Cash price</div><div class="big">${rm(c.carNet)}</div><table class="t">${num(q.tradeIn)?`<tr><td>Trade-in (net)</td><td class="r">${rm(c.netTrade)}</td></tr>`:''}${c.ins?`<tr><td>Insurance</td><td class="r">${rm(c.ins)}</td></tr>`:''}${c.rt?`<tr><td>Road tax</td><td class="r">${rm(c.rt)}</td></tr>`:''}${c.fees?`<tr><td>Other fees</td><td class="r">${rm(c.fees)}</td></tr>`:''}${c.booking?`<tr><td>Booking fee paid</td><td class="r">-${rm(c.booking)}</td></tr>`:''}<tr><td class="b">Total to pay</td><td class="r b" id="q-up">${rm(c.upfront)}</td></tr></table>`;
 const ii=$('#q-insinfo');if(ii){const e=c.insEst;ii.textContent=e.total?`Estimate ${rm(e.total)}: basic ${rm(e.gross)}, less NCD ${rm(e.ncd)}, plus 8% service tax ${rm(e.tax)} and RM10 stamp duty. Real premiums vary by insurer and driver.`:''}
 const ri=$('#q-rtinfo');if(ri){const v=roadTax(q);ri.textContent=v?`JPJ road tax: ${rm(v)} a year${q.rtIncl?' (shown for info, not added)':''}.${q.fuel==='ev'&&q.region==='sbh'?' Check MyJPJ for electric cars in Sabah and Sarawak.':''}`:''}}
document.addEventListener('input',e=>{const t=e.target;if(S.view!=='quote'||!Q)return;
 if(t.dataset.q){Q[t.dataset.q]=t.value;qRefresh()}
 if(t.dataset.ql){const l=Q[t.dataset.ql];l[+t.dataset.i][t.dataset.k]=t.value;qRefresh()}});
document.addEventListener('change',e=>{const t=e.target;if(S.view!=='quote'||!Q)return;
 if(t.dataset.q==='tenureY'||t.dataset.q==='ncd'||t.dataset.q==='region'||t.dataset.q==='body'||t.dataset.q==='owner'){Q[t.dataset.q]=t.value;qRefresh()}
 if(t.dataset.q==='customerId'){Q.customerId=t.value}
 if(t.dataset.qc){Q[t.dataset.qc]=t.checked;qRefresh()}
 if(t.dataset.a2==='pickCar'&&t.value){applyCar(Q,get('cars',t.value));render()}});
ACT.qSet=d=>{let v=d.v;if(d.k==='finance')v=d.v==='1';if(d.k==='tenureY')v=+d.v;Q[d.k]=v;render()};
ACT.qlAdd=d=>{Q[d.k]=[...(Q[d.k]||[]),{name:'',amt:''}];render();const l=$$('#ql-'+d.k+' input[data-k=name]');if(l.length)l[l.length-1].focus()};
ACT.qlDel=d=>{Q[d.k]=Q[d.k].filter((x,i)=>i!==+d.i);render()};
ACT.qJump=()=>{const r=$('#q-res');if(r)r.scrollIntoView({behavior:'smooth',block:'start'})};
ACT.qLang=d=>{QLANG=d.l;render()};
ACT.qReset=()=>{if(!confirm('Clear this quote and start a new one?'))return;Q=newQuote();render()};
ACT.quoteFor=d=>{Q=null;go('quote','c:'+d.id)};
ACT.openQuote=d=>go('quote',d.id);
async function qSave(silent){if(!num(Q.price)){toast('Enter the car price first.');return null}const isNew=!Q.id;const q=await save('quotes',Q);Q={...q};
 if(q.customerId){const c={...get('customers',q.customerId)};if(c.id){const r=quoteCalc(q);if(isNew)logC(c,'Quote: '+(q.title||'car')+' · '+(r.finance?rm(r.pay)+'/mo':rm(r.carNet)),'quote');if(q.title&&!c.car)c.car=q.title;await save('customers',c);if(stageIdx(c.stage)<stageIdx('quoted'))await setStage(c,'quoted',true)}}
 if(!silent)toast(q.customerId?'Quote saved to '+custName(q.customerId)+'.':'Quote saved.');return q}
ACT.qSave=async()=>{if(await qSave())render()};
ACT.qCopy=async()=>{if(!num(Q.price)){toast('Enter the car price first.');return}if(Q.customerId)await qSave(true);copyText(quoteText(Q,QLANG))};
ACT.qWa=async()=>{if(!num(Q.price)){toast('Enter the car price first.');return}const c=Q.customerId&&get('customers',Q.customerId);if(Q.customerId)await qSave(true);
 if(c){const cc={...get('customers',c.id)};logC(cc,'Quote sent on WhatsApp','wa');await save('customers',cc)}openLink(waLink(c?c.phone:'',quoteText(Q,QLANG)))};
ACT.qTable=()=>{const c=quoteCalc(Q);if(!c.loan){toast('No loan in this quote.');return}const rows=loanTable(c.loan,Q.rate,c.months);const yr=[];for(let y=1;y<=Q.tenureY;y++){const s=rows.slice((y-1)*12,y*12);yr.push({y,int:s.reduce((a,r)=>a+r.int,0),pr:s.reduce((a,r)=>a+r.pr,0),bal:s.length?s[s.length-1].bal:0})}
 sheet('Loan table',`<p class="sm mut" style="margin-top:0">${rm(c.loan)} over ${Q.tenureY} years at ${num(Q.rate)}% (reducing balance). ${rm(c.pay)} a month.</p><table class="t"><tr><th>Year</th><th class="r">Interest</th><th class="r">Principal</th><th class="r">Balance</th></tr>${yr.map(r=>`<tr><td>${r.y}</td><td class="r">${fmt0(r.int)}</td><td class="r">${fmt0(r.pr)}</td><td class="r">${fmt0(r.bal)}</td></tr>`).join('')}</table><p class="xs mut">Interest is charged on the balance left each month, so it falls over time. Early settlement pays only the balance.</p>`)};

/* PDF quotation */
ACT.qPdf=async()=>{if(!num(Q.price)){toast('Enter the car price first.');return}if(!window.jspdf){toast('Still loading. Try again in a moment.');return}if(Q.customerId)await qSave(true);
 const q=Q,c=quoteCalc(q),p=prof(),cust=get('customers',q.customerId);const{jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4'});
 pdf.setFillColor(0,119,182);pdf.rect(0,0,210,30,'F');pdf.setTextColor(255);pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.text('Quotation',16,14);pdf.setFontSize(10);pdf.setFont('helvetica','normal');
 pdf.text([p.name||'',p.company||'',p.phone||''].filter(Boolean).join('  ·  '),16,22);pdf.text('Date: '+nice(q.date),194,14,{align:'right'});if(q.validDays)pdf.text('Valid until: '+nice(addDays(q.date,+q.validDays)),194,22,{align:'right'});
 pdf.setTextColor(20);let y=42;pdf.setFontSize(11);if(cust){pdf.text('For: '+cust.name+(cust.phone?'  ('+cust.phone+')':''),16,y);y+=8}
 pdf.setFont('helvetica','bold');pdf.setFontSize(15);pdf.text((q.title||'Car')+(q.colour?' · '+q.colour:''),16,y);y+=10;pdf.setFontSize(11);
 const line=(l,v,b)=>{pdf.setFont('helvetica',b?'bold':'normal');pdf.text(l,16,y);pdf.text(v,194,y,{align:'right'});y+=7;if(y>270){pdf.addPage();y=20}};
 const rule=()=>{pdf.setDrawColor(220);pdf.line(16,y-4,194,y-4);y+=2};
 line('Car price (on the road)',rm(c.price));(q.discounts||[]).filter(x=>num(x.amt)).forEach(x=>line('Less: '+(x.name||'Discount'),'-'+rm(num(x.amt))));(q.addons||[]).filter(x=>num(x.amt)).forEach(x=>line('Add: '+(x.name||'Add-on'),rm(num(x.amt))));
 if(c.disc||c.add)line('Car price after discounts',rm(c.carNet),1);if(num(q.tradeIn)){line('Trade-in value',rm(num(q.tradeIn)));if(num(q.settle))line('Less trade-in loan settlement','-'+rm(num(q.settle)))}
 rule();
 if(c.finance){line('Down payment',rm(c.down));line('Loan amount',rm(c.loan));line('Interest rate (effective, reducing balance)',num(q.rate)+'% a year');line('Loan period',q.tenureY+' years ('+c.months+' months)');
  pdf.setFillColor(230,243,250);pdf.rect(14,y-5,182,12,'F');pdf.setFontSize(14);line('Monthly instalment',rm(c.pay),1);y+=3;pdf.setFontSize(10);
  line('Other periods: '+c.tenures.map(t=>t.y+' yrs '+rm(t.pay)).join('   '),'');pdf.setFontSize(11);rule()}
 else{line('Cash price',rm(c.carNet),1);rule()}
 if(c.ins)line('Insurance'+(q.insMode==='est'?' (estimate)':''),rm(c.ins));if(c.rt)line('Road tax (1 year)',rm(c.rt));(q.fees||[]).filter(x=>num(x.amt)).forEach(x=>line(x.name||'Fee',rm(num(x.amt))));if(c.extraSettle)line('Trade-in shortfall to settle',rm(c.extraSettle));if(c.booking)line('Less booking fee paid','-'+rm(c.booking));
 pdf.setFillColor(249,199,79);pdf.rect(14,y-5,182,12,'F');pdf.setFontSize(13);line(c.finance?'Total to pay upfront':'Total to pay',rm(c.upfront),1);pdf.setFontSize(10);y+=4;
 if(q.notes){pdf.setFont('helvetica','normal');const w=pdf.splitTextToSize('Note: '+q.notes,178);pdf.text(w,16,y);y+=w.length*5+3}
 pdf.setTextColor(120);pdf.setFontSize(8.5);pdf.text(pdf.splitTextToSize('This quotation is an estimate. Final price follows the latest price list. Loan approval, interest rate and amount are subject to the bank. Insurance premium is set by the insurer and road tax by JPJ.',178),16,276);
 pdf.text('Made with Sales Desk by Kerja Senang',16,289);
 const name='quote-'+((cust&&cust.name)||q.title||'car').replace(/[^a-z0-9]+/gi,'-').toLowerCase().replace(/^-|-$/g,'')+'.pdf';
 shareFile(name,pdf.output('blob'),'Quotation'+(q.title?' for '+q.title:''))};

/* ---------- Price list ---------- */
let CARQ='';
VIEWS.cars=()=>{const q=CARQ.toLowerCase();const l=all('cars').filter(c=>!q||c.title.toLowerCase().includes(q)).sort((a,b)=>a.title.localeCompare(b.title));
 return `<div class="row"><h1 class="grow">Price list <span class="mut sm">${all('cars').length}</span></h1><button class="btn sm pri" data-a="editCar">+ Model</button></div>
 <p class="sm mut" style="margin-top:0">Your models with on-the-road prices. Pick one in a quote and the price, engine and body fill in.</p>
 ${all('cars').length>6?`<input class="inp" data-in="carq" placeholder="Search models" value="${esc(CARQ)}" aria-label="Search models" style="margin-bottom:10px">`:''}
 ${l.length?`<div class="list">${l.map(c=>`<div class="li"><button class="grow lb" data-a="editCar" data-id="${c.id}"><div class="t">${esc(c.title)}</div><div class="s">${c.fuel==='ev'?esc(c.kw||'?')+' kW electric':esc(c.cc||'?')+' cc'} · ${c.body==='non'?'Non-saloon':'Saloon'}${c.insIncl?' · with insurance':''}</div></button><span class="amt">${rm0(c.price)}</span><button class="btn sm" data-a="carQuote" data-id="${c.id}" aria-label="Quote ${esc(c.title)}">Quote</button></div>`).join('')}</div>`
 :`<div class="empty">${all('cars').length?'No models match.':'No models yet. Add them one by one, or import your price list from Excel.'}</div>`}
 <div class="btns"><button class="btn" data-a="importCars">📥 Import from Excel or CSV</button>${all('cars').length?'<button class="btn gh" data-a="exportCars">Download as Excel</button>':''}</div>
 <p class="xs mut">Excel columns we look for: Model, Variant, Price, CC or kW, Body. The first row should be headings.</p>`};
ACT.editCar=d=>{const c=d.id?get('cars',d.id):{fuel:'ice',body:'saloon'};
 sheet(c.id?'Edit model':'New model',`<form id="f-car"><input type="hidden" id="k-id" value="${c.id||''}"><label class="f" for="k-title">Model and variant</label><input class="inp" id="k-title" value="${esc(c.title||'')}" required autofocus placeholder="e.g. Sedan 1.5 Premium">
 <label class="f" for="k-price">On-the-road price (RM)</label><input class="inp" id="k-price" inputmode="decimal" value="${esc(c.price||'')}" required>
 <label class="chk"><input type="checkbox" id="k-ins" ${c.insIncl?'checked':''}> Price includes insurance</label>
 <div class="cols"><div><label class="f" for="k-fuel">Type</label><select class="inp" id="k-fuel">${opt('ice','Petrol / diesel / hybrid',c.fuel)}${opt('ev','Electric',c.fuel)}</select></div><div><label class="f" for="k-cc">Engine cc, or kW if electric</label><input class="inp" id="k-cc" inputmode="numeric" value="${esc(c.fuel==='ev'?c.kw||'':c.cc||'')}"></div></div>
 <label class="f" for="k-body">Body</label><select class="inp" id="k-body">${opt('saloon','Saloon (sedan, hatchback)',c.body)}${opt('non','Non-saloon (MPV, SUV, pickup)',c.body)}</select>
 <button class="btn pri full" style="margin-top:14px">Save</button>${c.id?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delCar" data-id="${c.id}">Delete</button>`:''}</form>`)};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-car')return;ev.preventDefault();const id=$('#k-id').value;const fuel=$('#k-fuel').value;const v=$('#k-cc').value.trim();
 await save('cars',{...(id?get('cars',id):{}),id:id||undefined,title:$('#k-title').value.trim(),price:num($('#k-price').value),insIncl:$('#k-ins').checked,fuel,cc:fuel==='ev'?'':v,kw:fuel==='ev'?v:'',body:$('#k-body').value});closeSheet();toast('Saved.');render()});
ACT.delCar=async d=>{if(!confirm('Delete this model from your price list?'))return;await del('cars',d.id);closeSheet();render()};
ACT.carQuote=d=>{Q=newQuote();applyCar(Q,get('cars',d.id));go('quote')};

/* Excel / CSV import, shared by price list and leads */
function pickFile(accept){return new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>ok(i.files[0]||null);i.click()})}
async function readSheet(file){const buf=await file.arrayBuffer();if(!window.XLSX){await new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/xlsx.full.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
 const wb=XLSX.read(buf,{type:'array'});const ws=wb.Sheets[wb.SheetNames[0]];return XLSX.utils.sheet_to_json(ws,{defval:''})}
const colOf=(row,names)=>{const ks=Object.keys(row);return ks.find(k=>names.some(n=>k.toLowerCase().replace(/[^a-z0-9]/g,'').includes(n)))};
function mapCars(rows){if(!rows.length)return[];const r0=rows[0];const cM=colOf(r0,['model','name','car']),cV=colOf(r0,['variant','spec','grade']),cP=colOf(r0,['otr','price','harga','rm']),cC=colOf(r0,['cc','engine','enjin']),cK=colOf(r0,['kw','power']),cB=colOf(r0,['body','type','jenis']);
 return rows.map(r=>{const title=[cM&&r[cM],cV&&r[cV]].filter(Boolean).join(' ').trim();const price=num(cP&&r[cP]);const kw=num(cK&&r[cK]);const cc=num(cC&&r[cC]);const body=/mpv|suv|pick|4x4|van|truck|non/i.test(String(cB&&r[cB]||''))?'non':'saloon';
  return title&&price?{title,price,fuel:kw&&!cc?'ev':'ice',cc:cc||'',kw:kw||'',body}:null}).filter(Boolean)}
ACT.importCars=async()=>{const f=await pickFile('.xlsx,.xls,.csv');if(!f)return;try{const rows=await readSheet(f);const cars=mapCars(rows);if(!cars.length){toast('No models with a name and price were found.');return}
 const have={};all('cars').forEach(c=>have[c.title.toLowerCase()]=c);const list=cars.map(c=>{const o=have[c.title.toLowerCase()];return['cars',o?{...o,...c}:c]});await saveMany(list);toast(list.length+' models imported.');render()}catch(e){toast('Could not read that file.')}};
ACT.exportCars=async()=>{if(!window.XLSX)await new Promise(ok=>{const s=document.createElement('script');s.src='vendor/xlsx.full.min.js';s.onload=ok;document.head.appendChild(s)});
 const ws=XLSX.utils.json_to_sheet(all('cars').map(c=>({Model:c.title,Price:c.price,CC:c.cc,kW:c.kw,Body:c.body==='non'?'Non-saloon':'Saloon','Includes insurance':c.insIncl?'Yes':'No'})));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Price list');
 download('sales-desk-price-list.xlsx',new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})],{type:'application/octet-stream'}))};
ACT.importLeads=async()=>{const f=await pickFile('.xlsx,.xls,.csv');if(!f)return;try{const rows=await readSheet(f);if(!rows.length){toast('That file is empty.');return}const r0=rows[0];
 const cN=colOf(r0,['name','nama']),cP=colOf(r0,['phone','tel','mobile','hp','contact']),cC=colOf(r0,['car','model','interest']),cS=colOf(r0,['source']),cNo=colOf(r0,['note','remark','catatan']);
 if(!cN){toast('Could not find a Name column.');return}const haveP={};custs().forEach(c=>{if(c.phone)haveP[waNum(c.phone)]=1});let skip=0;
 const list=rows.map(r=>{const name=String(r[cN]||'').trim();const phone=String(cP?r[cP]:'').trim();if(!name)return null;if(phone&&haveP[waNum(phone)]){skip++;return null}if(phone)haveP[waNum(phone)]=1;
  return['customers',{name,phone,car:cC?String(r[cC]).trim():'',source:cS&&String(r[cS]).trim()||'Other',notes:cNo?String(r[cNo]).trim():'',stage:'new',heat:'warm',createdDay:today(),stageDates:{new:today()},log:[{d:new Date().toISOString(),t:'Imported from '+f.name,k:'stage'}]}]}).filter(Boolean);
 await saveMany(list);toast(list.length+' customers imported'+(skip?', '+skip+' already in your list':'')+'.');go('customers')}catch(e){toast('Could not read that file.')}};

/* ---------- More ---------- */
VIEWS.more=()=>`<h1>More</h1><div class="tools">
 <button class="tool" data-a="nav" data-v="commission"><span class="e">💰</span><b>Sales and commission</b><span>Units, bookings and commission by month</span></button>
 <button class="tool" data-a="nav" data-v="dsr"><span class="e">🏦</span><b>Loan check (DSR)</b><span>Can the customer afford it?</span></button>
 <button class="tool" data-a="nav" data-v="templates"><span class="e">💬</span><b>Message templates</b><span>Ready WhatsApp messages</span></button>
 <button class="tool" data-a="importLeads"><span class="e">📥</span><b>Import customers</b><span>From Excel or CSV</span></button>
 <button class="tool" data-a="icsTasks"><span class="e">📅</span><b>Add follow-ups to calendar</b><span>Google or iPhone calendar</span></button>
 <button class="tool" data-a="nav" data-v="settings"><span class="e">⚙️</span><b>Settings</b><span>Your name, defaults, account</span></button></div>
 <p class="xs mut" style="text-align:center;margin-top:18px">Sales Desk by <a href="../">Kerja Senang</a> · free while in beta · <a href="../privacy.html">Privacy</a></p>`;

/* sales and commission */
let CM=thisYM();
VIEWS.commission=()=>{const p=prof();const inM=(c,s)=>((c.stageDates||{})[s]||'').slice(0,7)===CM;const del=custs().filter(c=>c.stage==='delivered'&&((c.delivered||'').slice(0,7)===CM||(!c.delivered&&inM(c,'delivered'))));
 const booked=custs().filter(c=>inM(c,'booked')),lost=custs().filter(c=>c.stage==='lost'&&inM(c,'lost')),leads=custs().filter(c=>(c.createdDay||'').slice(0,7)===CM);
 const com=del.reduce((s,c)=>s+num(c.commission),0);const tgt=+p.target||0;const why={};lost.forEach(c=>why[c.lostReason||'Other']=(why[c.lostReason||'Other']||0)+1);
 const months=[];for(let i=0;i<6;i++){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);months.push(iso(d).slice(0,7))}
 return `<button class="lnk" data-a="nav" data-v="more">← More</button><div class="row"><h1 class="grow">Sales and commission</h1><select class="inp" style="width:auto" data-ch="cm" aria-label="Month">${months.map(m=>opt(m,niceYM(m),CM)).join('')}</select></div>
 <div class="card hero"><div class="lbl">Commission in ${niceYM(CM)}</div><div class="big">${rm(com)}</div><div class="cols3"><div class="stat"><b>${del.length}${tgt?'/'+tgt:''}</b><span class="xs">Delivered</span></div><div class="stat"><b>${booked.length}</b><span class="xs">Bookings</span></div><div class="stat"><b>${leads.length}</b><span class="xs">New leads</span></div></div></div>
 <h2>Delivered</h2>${del.length?`<div class="list">${del.map(c=>`<div class="li"><button class="grow lb" data-a="openCust" data-id="${c.id}"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.car||'')} · ${nice(c.delivered||'')}</div></button><input class="inp" style="width:110px" type="number" inputmode="decimal" data-as="commission" data-id="${c.id}" value="${esc(c.commission||'')}" placeholder="RM" aria-label="Commission for ${esc(c.name)}"></div>`).join('')}</div>`:'<div class="empty sm">No deliveries this month yet.</div>'}
 ${lost.length?`<h2>Lost (${lost.length})</h2><div class="card">${Object.entries(why).sort((a,b)=>b[1]-a[1]).map(([w,n])=>`<div class="row sm"><span class="grow">${esc(w)}</span><b>${n}</b></div>`).join('')}</div>`:''}
 <p class="xs mut">Type your commission next to each delivered car. Set your monthly target in Settings.</p>`};
document.addEventListener('change',e=>{if(e.target.dataset.ch==='cm'){CM=e.target.value;render()}});

/* DSR tool */
let DS={inc:'',debt:'',pay:''};
VIEWS.dsr=()=>{const pay=DS.pay||(Q?quoteCalc(Q).pay||'':'');const r=dsr(DS.inc,DS.debt,pay);
 return `<button class="lnk" data-a="nav" data-v="more">← More</button><h1>Loan check (DSR)</h1><div class="card">
 <label class="f" for="d-inc">Customer's net income a month (RM)</label><input class="inp" id="d-inc" inputmode="decimal" data-ds="inc" value="${esc(DS.inc)}">
 <label class="f" for="d-debt">Other loan payments a month (RM)</label><input class="inp" id="d-debt" inputmode="decimal" data-ds="debt" value="${esc(DS.debt)}" placeholder="House, other car, PTPTN, personal loan, cards">
 <label class="f" for="d-pay">New car instalment (RM)</label><input class="inp" id="d-pay" inputmode="decimal" data-ds="pay" value="${esc(pay?r2(pay):'')}">
 <div id="d-res">${dsrHtml(r,DS.inc,DS.debt)}</div></div><p class="xs mut">Rough guide only. Banks use their own rules and check CCRIS and CTOS.</p>`};
function dsrHtml(r,inc,debt){if(!r)return '<p class="sm mut">Enter income to see the result.</p>';const max70=Math.max(0,num(inc)*0.7-num(debt)),max60=Math.max(0,num(inc)*0.6-num(debt));
 return `<div class="res"><div class="big ${r.band==='g'?'in':r.band==='r'?'out':''}">DSR ${r.pct}%</div><div class="sm">${r.txt}</div><div class="sm" style="margin-top:6px">Comfortable instalment: up to <b>${rm0(max60)}</b> a month (60%). Stretch: <b>${rm0(max70)}</b> (70%).</div></div>`}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.ds){DS[t.dataset.ds]=t.value;const pay=DS.pay||(Q?quoteCalc(Q).pay:'');const el=$('#d-res');if(el)el.innerHTML=dsrHtml(dsr(DS.inc,DS.debt,pay),DS.inc,DS.debt)}
 if(t.dataset.in==='cq'){CF.q=t.value;const pos=t.selectionStart;render();const n=$('[data-in="cq"]');if(n){n.focus();n.setSelectionRange(pos,pos)}}
 if(t.dataset.in==='carq'){CARQ=t.value;const pos=t.selectionStart;render();const n=$('[data-in="carq"]');if(n){n.focus();n.setSelectionRange(pos,pos)}}});

/* templates */
VIEWS.templates=()=>{const l=all('templates').sort((a,b)=>(a.ord||0)-(b.ord||0));
 return `<button class="lnk" data-a="nav" data-v="more">← More</button><div class="row"><h1 class="grow">Message templates</h1><button class="btn sm pri" data-a="editTpl">+ New</button></div>
 <p class="sm mut" style="margin-top:0">Use {name} for the customer's first name, {car} for their car, {me} for your name and {company} for your showroom.</p>
 <div class="list">${l.map(t=>`<button class="li" data-a="editTpl" data-id="${t.id}"><span class="grow" style="min-width:0"><div class="t">${esc(t.name)}</div><div class="s">${esc(t.text)}</div></span></button>`).join('')}</div>`};
ACT.editTpl=d=>{const t=d.id?get('templates',d.id):{};sheet(t.id?'Edit message':'New message',`<form id="f-tpl"><input type="hidden" id="tp-id" value="${t.id||''}"><label class="f" for="tp-name">Name</label><input class="inp" id="tp-name" value="${esc(t.name||'')}" required autofocus>
 <label class="f" for="tp-text">Message</label><textarea class="inp" id="tp-text" style="min-height:140px" required>${esc(t.text||'')}</textarea><button class="btn pri full" style="margin-top:14px">Save</button>${t.id?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delTpl" data-id="${t.id}">Delete</button>`:''}</form>`)};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-tpl')return;ev.preventDefault();const id=$('#tp-id').value;await save('templates',{...(id?get('templates',id):{ord:all('templates').length}),id:id||undefined,name:$('#tp-name').value.trim(),text:$('#tp-text').value.trim()});closeSheet();render()});
ACT.delTpl=async d=>{if(!confirm('Delete this message?'))return;await del('templates',d.id);closeSheet();render()};

/* ---------- Settings ---------- */
VIEWS.settings=()=>{const p=prof();const notif=('Notification' in window)?Notification.permission:'unsupported';
 return `<button class="lnk" data-a="nav" data-v="more">← More</button><h1>Settings</h1>
 ${S.mode==='local'?`<div class="card"><b>Make a free account</b><p class="sm mut" style="margin:4px 0 10px">Right now your data is only on this phone. With an account it is saved online and you can use it on any phone or computer. What you added here will be copied in.</p><button class="btn pri full" data-a="toCloud">Create account / sign in</button></div>`:`<div class="card"><div class="xs mut">Signed in as</div><b>${esc(S.email)}</b>${S.pending.length?`<p class="xs" style="color:var(--o)">${S.pending.length} change(s) waiting to sync.</p>`:''}</div>`}
 <form id="f-prof" class="card"><h3 style="margin-top:0">You (shown on quotes and messages)</h3>
 <div class="cols"><div><label class="f" for="s-name">Your name</label><input class="inp" id="s-name" value="${esc(p.name||'')}"></div><div><label class="f" for="s-ph">Phone</label><input class="inp" id="s-ph" type="tel" value="${esc(p.phone||'')}"></div></div>
 <label class="f" for="s-co">Showroom or company</label><input class="inp" id="s-co" value="${esc(p.company||'')}" placeholder="e.g. ABC Motors, Bayan Lepas">
 <h3>Quote defaults</h3><div class="cols"><div><label class="f" for="s-rate">Interest rate (%)</label><input class="inp" id="s-rate" inputmode="decimal" value="${esc(p.rate??3)}"></div><div><label class="f" for="s-ten">Loan period (years)</label><select class="inp" id="s-ten">${[5,6,7,8,9].map(y=>opt(y,y,p.tenureY||9)).join('')}</select></div>
 <div><label class="f" for="s-down">Down payment (%)</label><input class="inp" id="s-down" inputmode="decimal" value="${esc(p.downPct??10)}"></div><div><label class="f" for="s-val">Quote valid (days)</label><input class="inp" id="s-val" inputmode="numeric" value="${esc(p.validDays||7)}"></div>
 <div><label class="f" for="s-reg">Region</label><select class="inp" id="s-reg">${opt('pen','Peninsular',p.region)}${opt('sbh','Sabah / Sarawak',p.region)}</select></div><div><label class="f" for="s-lang">Message language</label><select class="inp" id="s-lang">${opt('en','English',p.lang)}${opt('bm','BM',p.lang)}${opt('zh','中文',p.lang)}</select></div></div>
 <label class="f" for="s-fees">Usual extra fees (one per line: name, amount)</label><textarea class="inp" id="s-fees" placeholder="Registration and handling, 0">${esc((p.fees||[]).map(f=>f.name+', '+(f.amt||0)).join('\n'))}</textarea>
 <label class="f" for="s-tgt">Monthly target (cars delivered)</label><input class="inp" id="s-tgt" inputmode="numeric" value="${esc(p.target||'')}">
 <button class="btn pri full" style="margin-top:14px">Save</button></form>
 <div class="card"><h3 style="margin-top:0">Reminders</h3><p class="sm mut">Phone notifications: <b>${notif==='granted'?'On':notif==='denied'?'Blocked in phone settings':notif==='unsupported'?'Not supported on this browser':'Off'}</b>. They show when Sales Desk is open. For reminders when the app is closed, add your follow-ups to your phone calendar.</p>
 <div class="btns">${notif!=='granted'&&notif!=='unsupported'?'<button class="btn pri" data-a="notifOn">Turn on</button>':''}<button class="btn" data-a="icsTasks">📅 Add follow-ups to calendar</button></div>
 <p class="xs mut">On iPhone, first tap Share → Add to Home Screen, then open Sales Desk from the home screen to allow notifications.</p></div>
 <div class="card"><h3 style="margin-top:0">Your data</h3><div class="btns"><button class="btn" data-a="backup">Download backup</button><button class="btn" data-a="exportCust">Customers to Excel</button>${S.mode==='cloud'?'<button class="btn gh" data-a="signout">Sign out</button>':''}</div>
 <button class="btn red full" style="margin-top:10px" data-a="wipe">${S.mode==='cloud'?'Delete my Sales Desk data and sign out':'Delete all data on this phone'}</button></div>
 <p class="xs mut" style="text-align:center">Sales Desk by <a href="../">Kerja Senang</a> · free while in beta · <a href="../privacy.html">Privacy</a><br>Quotes are estimates, not financial advice.</p>`};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-prof')return;ev.preventDefault();const p={...prof()};
 const fees=$('#s-fees').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^(.*?)[,\t]\s*([\d.]+)\s*$/);return m?{name:m[1].trim(),amt:num(m[2])}:{name:l,amt:0}});
 Object.assign(p,{name:$('#s-name').value.trim(),phone:$('#s-ph').value.trim(),company:$('#s-co').value.trim(),rate:num($('#s-rate').value),tenureY:+$('#s-ten').value,downPct:num($('#s-down').value),validDays:+$('#s-val').value||7,region:$('#s-reg').value,lang:$('#s-lang').value,fees,target:+$('#s-tgt').value||0});
 await save('profile',p);QLANG=p.lang;toast('Saved.');render()});
ACT.toCloud=()=>{if(!sb){toast('Online accounts are not available yet.');return}S.mode=null;gate('up')};
ACT.signout=()=>signOut();
ACT.backup=()=>download('sales-desk-backup-'+today()+'.json',new Blob([JSON.stringify({app:'Sales Desk',made:new Date().toISOString(),data:S.data},null,1)],{type:'application/json'}));
ACT.exportCust=async()=>{if(!window.XLSX)await new Promise(ok=>{const s=document.createElement('script');s.src='vendor/xlsx.full.min.js';s.onload=ok;document.head.appendChild(s)});
 const ws=XLSX.utils.json_to_sheet(custs().map(c=>({Name:c.name,Phone:c.phone,Car:c.car,Stage:stageName(c.stage),Heat:c.heat,Source:c.source,Added:c.createdDay,Delivered:c.delivered||'',Plate:c.plate||'',Commission:c.commission||'',Notes:c.notes||''})));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Customers');
 download('sales-desk-customers.xlsx',new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})],{type:'application/octet-stream'}))};
ACT.wipe=async()=>{if(!confirm(S.mode==='cloud'?'Delete all your Sales Desk customers, quotes and settings? Your login stays (it is shared with other Kerja Senang apps). This cannot be undone.':'Delete all Sales Desk data on this phone? This cannot be undone.'))return;
 if(S.mode==='cloud'){try{const r=await sb.rpc('sales_delete_my_data');if(r.error)throw r.error}catch(e){toast(sbErr(e));return}localStorage.removeItem(cacheKey());await sb.auth.signOut()}
 else localStorage.removeItem(cacheKey());localStorage.removeItem('salesdemo:mode');S.mode=null;COLLS.forEach(c=>S.data[c]={});gate('in','Your data was deleted.')};

/* reminders: notifications while open, and calendar files */
ACT.notifOn=async()=>{if(!('Notification' in window)){toast('This phone does not support app notifications. Use "Add follow-ups to calendar".');return}
 const r=await Notification.requestPermission();if(r==='granted'){toast('Reminders on.');reminderCheck(true)}else toast('Reminders are blocked. Use the calendar instead.');render()};
async function notify(title,body,tag){try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg)await reg.showNotification(title,{body,tag,icon:'icon-192.png',badge:'icon-192.png'});else new Notification(title,{body,tag})}catch(e){}}
function reminderCheck(force){if(!S.mode||!('Notification' in window)||Notification.permission!=='granted')return;const seen=JSON.parse(localStorage.getItem('salesdemo:notified')||'{}');const t=today();
 const due=openTasks().filter(x=>x.due<=t);const key='tasks/'+t+'/'+due.length;if(due.length&&(!seen[key]||force)){seen[key]=1;notify(due.length+' follow-up'+(due.length>1?'s':'')+' due today',due.slice(0,3).map(x=>custName(x.cid)).join(', ')+(due.length>3?' and more':''),'tasks')}
 const as=[];custs().forEach(c=>as.push(...afterSale(c,t,addDays(t,3)).filter(x=>x.k.startsWith('svc'))));as.forEach(x=>{const k='as/'+x.c.id+'/'+x.k;if(seen[k])return;seen[k]=1;notify(x.c.name+': '+x.txt,nice(x.d),k)});
 localStorage.setItem('salesdemo:notified',JSON.stringify(seen))}
const icsEsc=s=>String(s||'').replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
ACT.icsTasks=()=>{const l=openTasks();if(!l.length){toast('No follow-ups to add.');return}const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Kerja Senang//Sales Desk//EN','CALSCALE:GREGORIAN'];
 l.forEach(x=>{const c=get('customers',x.cid);const d=x.due.replace(/-/g,'');const start=x.time?'DTSTART:'+d+'T'+x.time.replace(':','')+'00':'DTSTART;VALUE=DATE:'+d;
  L.push('BEGIN:VEVENT','UID:sales-'+x.id+'@kerjasenang','DTSTAMP:'+stamp,start,'SUMMARY:'+icsEsc((c?c.name+': ':'')+(x.note||'Follow up')),'DESCRIPTION:'+icsEsc((c&&c.phone?'Phone '+c.phone+'. ':'')+'From Sales Desk.'),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Follow up','TRIGGER:'+(x.time?'-PT15M':'PT9H'),'END:VALARM','END:VEVENT')});
 L.push('END:VCALENDAR');shareFile('sales-desk-follow-ups.ics',new Blob([L.join('\r\n')],{type:'text/calendar'}),'My follow-ups');toast('Open the file to add them to your calendar.')};

/* ---------- events ---------- */
ACT.nav=d=>{if(d.v==='quote'&&Q&&Q.id)Q=null;go(d.v,d.id)};ACT.close=()=>closeSheet();
ACT.gate=d=>gate(d.m);ACT.local=()=>startLocal();
ACT.forgot=async()=>{const em=($('#g-em')||{}).value;if(!em){$('#g-err').textContent='Type your email above first.';return}if(!sb)return;const r=await sb.auth.resetPasswordForEmail(em.trim(),{redirectTo:location.origin+location.pathname});$('#g-err').textContent=r.error?sbErr(r.error):'Check your email for a reset link.'};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const f=ACT[el.dataset.a];if(!f)return;if(el.tagName==='A')return;e.preventDefault();f({...el.dataset},el)});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(S.mode&&NAV.some(n=>n[0]===h)&&h!==S.view)go(h)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});

/* ---------- start ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')Promise.resolve().catch(()=>{});
(async()=>{const isReset=/type=recovery/.test(location.hash);
 if(sb){sb.auth.onAuthStateChange((ev)=>{if(ev==='PASSWORD_RECOVERY')gate('reset')});
  if(isReset)return;const{data}=await sb.auth.getSession();if(data.session){
  if(navigator.onLine){const u=await sb.auth.getUser();if(u.error&&u.error.status&&u.error.status<500){await sb.auth.signOut({scope:'local'}).catch(()=>{});localStorage.removeItem('salesdemo-sb');gate('in');return}}
  startCloud(data.session.user);return}}
 if(localStorage.getItem('salesdemo:mode')==='local'){startLocal();return}gate('in')})();
window.__sales={S,monthly,roadTax,insEstimate,quoteCalc,quoteText,dsr,afterSale,mapCars,get Q(){return Q}};
})();
