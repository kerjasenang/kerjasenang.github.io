/* Duit Desk by Kerja Senang. Personal + business money tracker. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const num=v=>{const n=parseFloat(String(v??'').replace(/[^0-9.\-]/g,''));return isFinite(n)?n:0};
const r2=n=>Math.round((+n||0)*100+Number.EPSILON*100)/100;
const fmt=n=>r2(n).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const rm=n=>(n<0?'-':'')+'RM '+fmt(Math.abs(n));
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const thisYM=()=>today().slice(0,7);
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const nice=d=>{if(!d)return '';const[y,m,dd]=d.split('-');return +dd+' '+MONTHS[+m-1]+' '+y};
const niceYM=k=>{const[y,m]=k.split('-');return MONTHS[+m-1]+' '+y};
const addMonths=(k,n)=>{let[y,m]=k.split('-').map(Number);m+=n;while(m>12){m-=12;y++}while(m<1){m+=12;y--}return y+'-'+pad(m)};
const daysBetween=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
const lastDay=(y,m)=>new Date(y,m,0).getDate();
const waNum=p=>{let d=String(p||'').replace(/\D/g,'');if(!d)return '';if(d.startsWith('0'))d='6'+d;else if(d.startsWith('1'))d='60'+d;return d};
const wa=(phone,text)=>'https://wa.me/'+waNum(phone)+'?text='+encodeURIComponent(text);

/* ---------- state ---------- */
const COLLS=['accounts','categories','entries','bills','budgets','customers','items','recipes','docs','receipts','profile','trips','suppliers'];
const S={mode:null,uid:null,email:'',data:{},pocket:localStorage.getItem('duit:pocket')||'personal',view:'home',arg:null,pending:[]};
COLLS.forEach(c=>S.data[c]={});
const CFG=window.DUIT_SB||{};
const sb=(window.supabase&&CFG.url)?window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'duit-sb'}}):null;
const cacheKey=()=>'duit:data:'+(S.uid||'local');
const all=c=>Object.values(S.data[c]||{});
const get=(c,id)=>(S.data[c]||{})[id];
const prof=()=>get('profile','me')||{id:'me'};

function persistLocal(){try{localStorage.setItem(cacheKey(),JSON.stringify({data:S.data,pending:S.pending}))}catch(e){toast('Phone storage is full. Some changes may not be kept.')}}
function loadLocal(){try{const j=JSON.parse(localStorage.getItem(cacheKey())||'null');if(j){COLLS.forEach(c=>S.data[c]=j.data[c]||{});S.pending=j.pending||[]}else{COLLS.forEach(c=>S.data[c]={});S.pending=[]}}catch(e){}}

async function cloudPut(coll,obj){const r=await sb.from('duit_records').upsert({coll,id:obj.id,data:obj});if(r.error)throw r.error}
async function cloudDel(coll,id){const r=await sb.from('duit_records').delete().eq('coll',coll).eq('id',id);if(r.error)throw r.error}
async function flush(){if(S.mode!=='cloud'||!S.pending.length||!navigator.onLine)return;
 const q=S.pending.slice();for(const p of q){try{if(p.del)await cloudDel(p.coll,p.id);else{const o=get(p.coll,p.id);if(o)await cloudPut(p.coll,o)}S.pending=S.pending.filter(x=>!(x.coll===p.coll&&x.id===p.id))}catch(e){break}}persistLocal()}
function queue(coll,id,del){S.pending=S.pending.filter(x=>!(x.coll===coll&&x.id===id));S.pending.push({coll,id,del:!!del})}
async function save(coll,obj){obj.id=obj.id||rid();obj.updated=Date.now();S.data[coll][obj.id]=obj;
 if(S.mode==='cloud'){queue(coll,obj.id);persistLocal();flush()}else persistLocal();return obj}
async function saveMany(list){for(const[c,o]of list){o.id=o.id||rid();o.updated=Date.now();S.data[c][o.id]=o;if(S.mode==='cloud')queue(c,o.id)}persistLocal();if(S.mode==='cloud')flush()}
async function del(coll,id){delete S.data[coll][id];if(S.mode==='cloud'){queue(coll,id,true);persistLocal();flush()}else persistLocal()}
async function loadCloud(){const rows=[];for(let from=0;;from+=1000){const r=await sb.from('duit_records').select('coll,id,data').range(from,from+999);if(r.error)throw r.error;rows.push(...r.data);if(r.data.length<1000)break}
 const keep={};S.pending.forEach(p=>{keep[p.coll+'/'+p.id]=1});
 const fresh={};COLLS.forEach(c=>fresh[c]={});
 rows.forEach(r=>{if(fresh[r.coll])fresh[r.coll][r.id]=r.data});
 COLLS.forEach(c=>{Object.keys(S.data[c]).forEach(id=>{if(keep[c+'/'+id])fresh[c][id]=S.data[c][id]})});
 S.pending.filter(p=>p.del).forEach(p=>{if(fresh[p.coll])delete fresh[p.coll][p.id]});
 S.data=fresh;persistLocal();return rows.length}
window.addEventListener('online',()=>flush());

/* ---------- default setup ---------- */
const PCATS={out:[['Makan & drinks','🍜'],['Groceries','🛒'],['Petrol & tolls','⛽'],['Touch \'n Go','💳'],['Bills & utilities','💡'],['Phone & internet','📶'],['Loan & credit card','🏦'],['Insurance','🛡️'],['Family & kids','👨‍👩‍👧'],['Health','💊'],['Shopping','🛍️'],['Fun & holiday','🎉'],['Gifts & duit raya','🧧'],['Other','📦']],
 in:[['Salary','💼'],['Bonus & commission','⭐'],['Side income','🪙'],['Gift received','🎁'],['Other income','💰']]};
const BCATS={out:[['Stock & ingredients','🥚'],['Packaging','📦'],['Delivery & transport','🚚'],['Platform & payment fees','🧾'],['Rental','🏠'],['Utilities','💡'],['Ads & marketing','📣'],['Equipment & tools','🛠️'],['Staff & helpers','🧑‍🍳'],['Software & phone','📱'],['Other cost','➖']],
 in:[['Sales','💰'],['Service fees','🧰'],['Deposits received','📥'],['Other business income','➕']]};
async function seed(){if(all('categories').length)return;const list=[];
 [['personal',PCATS],['business',BCATS]].forEach(([p,set])=>['out','in'].forEach(t=>set[t].forEach(([n,ic],i)=>list.push(['categories',{id:rid(),pocket:p,type:t,name:n,icon:ic,ord:i}]))));
 [['Cash','💵'],['Bank account','🏦'],['Touch \'n Go eWallet','📱']].forEach(([n,ic],i)=>list.push(['accounts',{id:rid(),name:n,icon:ic,ord:i}]));
 if(!get('profile','me'))list.push(['profile',{id:'me',bizName:'',ownerName:'',phone:'',email:S.email||'',address:'',bank:'',next:{quote:1,invoice:1,receipt:1},remindDays:3}]);
 await saveMany(list)}
const cats=(pocket,type)=>all('categories').filter(c=>c.pocket===pocket&&c.type===type).sort((a,b)=>(a.ord||0)-(b.ord||0));
const catName=id=>{const c=get('categories',id);return c?c.name:'Other'};
const catIcon=id=>{const c=get('categories',id);return c?c.icon:'📦'};
const accts=()=>all('accounts').sort((a,b)=>(a.ord||0)-(b.ord||0));
const acctName=id=>{const a=get('accounts',id);return a?a.name:''};
const custName=id=>{const c=get('customers',id);return c?c.name:''};

/* ---------- ui helpers ---------- */
let toastT;function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t)}t.textContent=m;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',2600)}
function sheet(title,body,opts={}){closeSheet();const bg=document.createElement('div');bg.className='sheet-bg';bg.id='sheet';
 bg.innerHTML=`<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="hd"><h2>${esc(title)}</h2><button class="x" data-a="close" aria-label="Close">✕</button></div>${body}</div>`;
 bg.addEventListener('click',e=>{if(e.target===bg)closeSheet()});document.body.appendChild(bg);const f=bg.querySelector('[autofocus]');if(f&&!opts.nofocus)setTimeout(()=>f.focus(),50);return bg}
function closeSheet(){const s=$('#sheet');if(s)s.remove()}
const opt=(v,l,sel)=>`<option value="${esc(v)}"${String(v)===String(sel)?' selected':''}>${esc(l)}</option>`;
async function copyText(t){try{await navigator.clipboard.writeText(t);toast('Copied. Paste it in WhatsApp.')}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();toast('Copied.')}}
function download(name,blob){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
async function shareFile(name,blob,text){const f=new File([blob],name,{type:blob.type});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],text});return true}catch(e){if(e.name==='AbortError')return true}}
 download(name,blob);return false}

/* ---------- receipt files: Supabase Storage online, IndexedDB on this phone ---------- */
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('duit-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function idbPut(k,v){const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})}
async function idbGet(k){const d=await idb();return new Promise(ok=>{const q=d.transaction('f').objectStore('f').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)})}
async function idbDel(k){const d=await idb();return new Promise(ok=>{const t=d.transaction('f','readwrite');t.objectStore('f').delete(k);t.oncomplete=ok;t.onerror=ok})}
async function shrink(file){if(!/^image\//.test(file.type)||/heic|heif/i.test(file.type))return file;
 try{const bmp=await createImageBitmap(file);const sc=Math.min(1,1600/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.72));return b&&b.size<file.size?b:file}catch(e){return file}}
async function putFile(id,file){const blob=await shrink(file);if(blob.size>10485760)throw new Error('That file is too big (10 MB limit).');
 const ext=blob.type==='application/pdf'?'pdf':(blob.type.split('/')[1]||'jpg').replace('jpeg','jpg');
 if(S.mode==='cloud'){const path=S.uid+'/'+id+'.'+ext;const r=await sb.storage.from('duit-files').upload(path,blob,{contentType:blob.type,upsert:true});if(r.error)throw new Error(/mime/i.test(r.error.message)?'Only photos and PDFs can be saved.':r.error.message);return{path,type:blob.type,size:blob.size}}
 await idbPut(id,blob);return{local:id,type:blob.type,size:blob.size}}
const urlCache={};
async function fileUrl(f){if(!f)return null;const k=f.path||f.local;if(urlCache[k])return urlCache[k];
 if(f.path){const r=await sb.storage.from('duit-files').createSignedUrl(f.path,3600);if(r.error)return null;return urlCache[k]=r.data.signedUrl}
 const b=await idbGet(f.local);return b?(urlCache[k]=URL.createObjectURL(b)):null}
async function fileBlob(f){if(f.path){const r=await sb.storage.from('duit-files').download(f.path);return r.error?null:r.data}return idbGet(f.local)}
async function dropFile(f){if(!f)return;try{if(f.path)await sb.storage.from('duit-files').remove([f.path]);else await idbDel(f.local)}catch(e){}}

/* ---------- sign in ---------- */
const LOGO='<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="26" fill="#0077B6"/><path d="M22 44 C32 32 42 32 50 44 S68 56 78 44" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M22 64 C32 52 42 52 50 64 S68 76 78 64" stroke="#F9C74F" stroke-width="8" fill="none" stroke-linecap="round"/></svg>';
const sbErr=e=>{const m=(e&&e.message)||String(e||'');
 if(/Invalid login credentials/i.test(m))return 'Email or password is wrong.';
 if(/already registered/i.test(m))return 'There is already an account with this email. Sign in instead.';
 if(/Password should be/i.test(m))return 'Use a password of at least 8 characters.';
 if(/rate limit|too many/i.test(m))return 'Too many tries. Wait a few minutes.';
 if(/Failed to fetch|NetworkError|Load failed/i.test(m))return 'No internet connection. Try again.';
 if(/duit_records|relation|does not exist|schema cache/i.test(m))return 'Online accounts are being set up. Use "Try it on this phone" for now.';
 return m||'Something went wrong. Try again.'};
function gate(mode,msg){S.view='gate';const m=mode||'in';
 $('#app').innerHTML=`<div class="gate"><div class="brand">${LOGO}<span>Duit Desk</span></div>
 <p class="mut" style="margin:8px 0 18px">Your money and your business money, in one app. Spending, bills, split bills, quotes, invoices, receipts and reports.</p>
 ${m==='reset'?`<div class="card"><form id="g-reset"><h3>Set a new password</h3><label class="f" for="g-npw">New password (8+ characters)</label><input class="inp" id="g-npw" type="password" minlength="8" autocomplete="new-password" required><button class="btn pri full" style="margin-top:14px">Save new password</button><p class="err" id="g-err">${esc(msg||'')}</p></form></div>`:
 `<div class="card"><div class="seg" style="margin-bottom:6px"><button type="button" data-a="gate" data-m="in" class="${m==='in'?'on':''}">Sign in</button><button type="button" data-a="gate" data-m="up" class="${m==='up'?'on':''}">Create account</button></div>
 <form id="g-form" data-m="${m}">${m==='up'?`<label class="f" for="g-name">Your name</label><input class="inp" id="g-name" autocomplete="name" required>`:''}
 <label class="f" for="g-em">Email</label><input class="inp" id="g-em" type="email" autocomplete="email" required>
 <label class="f" for="g-pw">Password${m==='up'?' (8+ characters)':''}</label><input class="inp" id="g-pw" type="password" minlength="${m==='up'?8:1}" autocomplete="${m==='up'?'new-password':'current-password'}" required>
 <button class="btn pri full" style="margin-top:14px">${m==='up'?'Create my free account':'Sign in'}</button>
 <p class="err" id="g-err" role="alert">${esc(msg||'')}</p>
 ${m==='in'?`<p class="sm"><button type="button" class="btn gh sm" data-a="forgot">Forgot password? Email me a reset link</button></p>`:''}</form></div>`}
 <div class="card"><b>Just want to try?</b><p class="sm mut" style="margin:4px 0 10px">Use it now without an account. Your data stays on this phone only. You can move it into an account later.</p><button class="btn y full" data-a="local">Try it on this phone</button></div>
 <p class="xs mut" style="text-align:center">Duit Desk is a record-keeping tool, not financial or tax advice. By <a href="../">Kerja Senang</a> · <a href="../privacy.html">Privacy</a></p></div>`}
document.addEventListener('submit',async e=>{const f=e.target;
 if(f.id==='g-form'){e.preventDefault();const err=$('#g-err');err.textContent='';if(!sb){err.textContent='Online accounts are not available right now. Use "Try it on this phone".';return}
  const email=$('#g-em').value.trim().toLowerCase(),pw=$('#g-pw').value;const btn=f.querySelector('button.pri');btn.disabled=true;
  try{let r;if(f.dataset.m==='up'){const name=$('#g-name').value.trim();r=await sb.auth.signUp({email,password:pw,options:{data:{name}}});
    if(r.error&&/already registered/i.test(r.error.message))r=await sb.auth.signInWithPassword({email,password:pw});
    if(r.error)throw r.error;if(!r.data.session){r=await sb.auth.signInWithPassword({email,password:pw});if(r.error)throw new Error('Account made. Check your email to confirm it, then sign in.')}
    localStorage.setItem('duit:newname:'+r.data.user.id,name)}
   else{r=await sb.auth.signInWithPassword({email,password:pw});if(r.error)throw r.error}
   await startCloud(r.data.session.user)}catch(x){err.textContent=sbErr(x);btn.disabled=false}}
 if(f.id==='g-reset'){e.preventDefault();const r=await sb.auth.updateUser({password:$('#g-npw').value});if(r.error){$('#g-err').textContent=sbErr(r.error);return}history.replaceState(null,'',location.pathname);const s=await sb.auth.getSession();if(s.data.session)startCloud(s.data.session.user);else gate('in','Password changed. Sign in with it.')}
});

async function startCloud(user){S.mode='cloud';S.uid=user.id;S.email=user.email;localStorage.setItem('duit:mode','cloud');loadLocal();
 try{const n=await loadCloud();
  const loc=JSON.parse(localStorage.getItem('duit:data:local')||'null');
  if(n===0&&loc&&loc.data&&Object.keys(loc.data.entries||{}).length&&confirm('Copy the data you added on this phone (without an account) into your account?')){
   const list=[];COLLS.forEach(c=>Object.values(loc.data[c]||{}).forEach(o=>list.push([c,o])));await saveMany(list);toast('Phone data copied into your account.')}
 }catch(e){if(!all('categories').length){S.mode=null;gate('in',sbErr(e));return}toast('Offline: showing what is saved on this phone.')}
 await seed();const nm=localStorage.getItem('duit:newname:'+S.uid);if(nm){const p=prof();if(!p.ownerName){p.ownerName=nm;await save('profile',p)}localStorage.removeItem('duit:newname:'+S.uid)}
 boot()}
async function startLocal(){S.mode='local';S.uid=null;S.email='';localStorage.setItem('duit:mode','local');loadLocal();await seed();boot()}
async function signOut(){if(S.mode==='cloud'){await flush();await sb.auth.signOut()}localStorage.removeItem('duit:mode');S.mode=null;S.uid=null;COLLS.forEach(c=>S.data[c]={});gate('in')}

/* ---------- shell ---------- */
const NAV=[['home','🏠','Home'],['entries','📒','Money'],['bills','🔔','Bills'],['tools','🧰','Tools'],['reports','📊','Reports']];
function boot(){$('#app').innerHTML=`<div class="wrap"><header class="top"><div class="logo">${LOGO}<span>Duit Desk</span></div><div class="sp"></div>${S.mode==='local'?'<span class="tag o" title="Saved on this phone only">Phone only</span>':''}<button class="ib" data-a="settings" aria-label="Settings">⚙️</button></header>
 <div id="pk"></div><main id="main"></main></div><button class="fab" data-a="add" aria-label="Add money in or out">+</button>
 <nav class="bot"><div class="in2">${NAV.map(([v,e,l])=>`<button data-a="nav" data-v="${v}" id="nav-${v}"><span class="e">${e}</span>${l}</button>`).join('')}</div></nav>`;
 const h=location.hash.slice(1);go(NAV.some(n=>n[0]===h)?h:'home');reminderCheck();setInterval(reminderCheck,36e5)}
const POCKETVIEWS=['home','entries','bills','reports','budgets','receipts'];
function go(v,arg){S.view=v;S.arg=arg;if(NAV.some(n=>n[0]===v))history.replaceState(null,'','#'+v);render();window.scrollTo(0,0)}
function render(){if(S.view==='gate')return;
 $$('nav.bot button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.view||(b.dataset.v==='tools'&&TOOLVIEWS.includes(S.view))));
 $('#pk').innerHTML=POCKETVIEWS.includes(S.view)?`<div class="pockets" role="tablist"><button role="tab" data-a="pocket" data-p="personal" class="${S.pocket==='personal'?'on':''}">👤 Personal</button><button role="tab" data-a="pocket" data-p="business" class="${S.pocket==='business'?'on':''}">💼 Business</button></div>`:'';
 const fn=VIEWS[S.view]||VIEWS.home;$('#main').innerHTML=fn(S.arg);if(AFTER[S.view])AFTER[S.view](S.arg)}
const VIEWS={},AFTER={},ACT={},TOOLVIEWS=['trips','trip','statement','suppliers','tools','split','calc','docs','doc','customers','items','receipts','budgets','move'];

/* ---------- money maths ---------- */
const inMonth=(e,k)=>e.date&&e.date.slice(0,7)===k;
const pocketEntries=p=>all('entries').filter(e=>e.pocket===p);
function sums(list){let i=0,o=0,xi=0,xo=0;list.forEach(e=>{const a=num(e.amount);if(e.type==='in')i+=a;else if(e.type==='out')o+=a;else if(e.type==='xin')xi+=a;else if(e.type==='xout')xo+=a});return{in:r2(i),out:r2(o),net:r2(i-o),xin:r2(xi),xout:r2(xo),cash:r2(i+xi-o-xo)}}

/* ---------- bills ---------- */
function billDue(b,k){const[y,m]=k.split('-').map(Number);if(b.freq==='yearly'){if(+b.month!==m)return null}const d=Math.min(+b.day||1,lastDay(y,m));return y+'-'+pad(m)+'-'+pad(d)}
function billNext(b){const t=today();for(let i=-1;i<14;i++){const k=addMonths(thisYM(),i);if(b.start&&k<b.start)continue;const d=billDue(b,k);if(!d)continue;if(b.paid&&b.paid[k])continue;if(i<0&&d>=t)continue;
  if(d<t&&i<=0)return{k,d,late:daysBetween(d,t),left:-daysBetween(d,t)};if(d>=t)return{k,d,late:0,left:daysBetween(t,d)}}return null}
function billState(b){const n=billNext(b);if(!n)return{n,cls:'gr',txt:'Paid'};const rem=+b.remind||+(prof().remindDays)||3;
 if(n.late>0)return{n,cls:'r',txt:'Late '+n.late+' day'+(n.late>1?'s':'')};if(n.left===0)return{n,cls:'r',txt:'Due today'};if(n.left<=rem)return{n,cls:'o',txt:'Due in '+n.left+' day'+(n.left>1?'s':'')};return{n,cls:'gr',txt:'Due '+nice(n.d)}}

/* ---------- Home ---------- */
const entryRow=e=>{const sign=e.type==='in'||e.type==='xin'?'+':'-';const cls=sign==='+'?'in':'out';
 const t=e.type==='xin'?'From business':e.type==='xout'?(e.pocket==='business'?'Owner pay to personal':'Put into business'):(e.note||catName(e.cat));
 const s=[e.fx?e.fx.cur+' '+fmtFx(e.fx.amt):'',e.type==='xin'||e.type==='xout'?'Move between pockets':catName(e.cat),acctName(e.acct),e.customer?custName(e.customer):'',nice(e.date)].filter(Boolean).join(' · ');
 return `<button class="li" data-a="editEntry" data-id="${e.id}"><span class="ic">${e.type==='xin'||e.type==='xout'?'🔁':catIcon(e.cat)}</span><span class="grow" style="flex:1;min-width:0"><div class="t">${esc(t)}${e.receipt?' 🧾':''}</div><div class="s">${esc(s)}</div></span><span class="amt ${cls}">${sign}${esc(rm(e.amount))}</span></button>`};
VIEWS.home=()=>{const p=S.pocket,k=thisYM(),list=pocketEntries(p),m=sums(list.filter(e=>inMonth(e,k)));const biz=p==='business';const pr=prof();
 const banners=[];
 if(S.mode==='local')banners.push(`<div class="banner">📱 Your data is saved on this phone only. <button class="btn sm pri" data-a="settings">Make a free account</button> to keep it safe online.</div>`);
 const lastK=addMonths(k,-1);if(new Date().getDate()<=7&&localStorage.getItem('duit:monthnote')!==k&&all('entries').some(e=>inMonth(e,lastK)))banners.push(`<div class="banner">📊 Your ${niceYM(lastK)} report is ready. <button class="btn sm pri" data-a="monthReport" data-k="${lastK}">See it</button></div>`);
 const bills=all('bills').filter(b=>b.pocket===p).map(b=>({b,st:billState(b)})).filter(x=>x.st.n&&(x.st.cls==='r'||x.st.cls==='o')).sort((a,b)=>a.st.n.d.localeCompare(b.st.n.d));
 const budgets=all('budgets').filter(b=>b.pocket===p).map(b=>{const sp=sums(list.filter(e=>inMonth(e,k)&&e.cat===b.cat)).out;return{b,sp,pc:b.amount?sp/b.amount:0}}).filter(x=>x.pc>=.8);
 const unpaid=biz?all('docs').filter(d=>d.kind==='invoice'&&(d.status==='unpaid'||d.status==='partial')):[];
 const recent=list.slice().sort((a,b)=>(b.date+b.updated).localeCompare(a.date+a.updated)).slice(0,6);
 const at=activeTrip();const tripCard=at?(()=>{const st=tripStats(at);return `<div class="card" style="border-color:var(--y);background:var(--yl)"><div class="row"><span style="font-size:24px">${curFlag(at.cur)}</span><div class="grow"><b>${esc(at.name)}</b><div class="xs mut">Spent ${rm(st.spentRM)} · ${esc(at.cur)} cash left ${fmtFx(st.cashLeft)}${st.rate?' · 1 RM = '+fmtRate(st.rate):''}</div></div><button class="btn sm" data-a="nav" data-v="trip" data-id="${at.id}">Open</button></div><div class="btns" style="margin-top:8px"><button class="btn sm pri" style="flex:1" data-a="add" data-t="out">− Spend in ${esc(at.cur)}</button><button class="btn sm y" style="flex:1" data-a="newExch" data-id="${at.id}">💱 Changed money</button></div></div>`})():'';
 return `${banners.join('')}${p==='personal'?tripCard:''}<div class="card hero"><div class="lbl">${biz?'Business':'Personal'} · ${niceYM(k)}</div><div class="big">${rm(m.net)}</div><div class="lbl" style="margin:-6px 0 10px">${biz?'Profit this month':'Left this month (in minus out)'}</div>
 <div class="cols"><div class="stat"><span class="xs">${biz?'Sales & income':'Money in'}</span><b>${rm(m.in)}</b></div><div class="stat"><span class="xs">${biz?'Costs':'Spent'}</span><b>${rm(m.out)}</b></div></div></div>
 <div class="btns" style="margin-bottom:12px"><button class="btn pri" style="flex:1" data-a="add" data-t="out">− ${biz?'Cost':'Spend'}</button><button class="btn" style="flex:1;background:var(--gl);color:var(--g)" data-a="add" data-t="in">+ ${biz?'Sale':'Income'}</button><button class="btn gh" data-a="nav" data-v="split" title="Split a bill">➗ Split</button></div>
 ${bills.length?`<h2>Bills to pay soon</h2><div class="list">${bills.map(({b,st})=>`<div class="li"><span class="ic">🔔</span><span style="flex:1;min-width:0"><div class="t">${esc(b.name)}</div><div class="s"><span class="tag ${st.cls}">${esc(st.txt)}</span> ${b.varies?'Amount varies':esc(rm(b.amount))}</div></span><button class="btn sm pri" data-a="payBill" data-id="${b.id}">Paid</button></div>`).join('')}</div>`:''}
 ${unpaid.length?`<h2>Customers who owe you</h2><div class="list">${unpaid.slice(0,4).map(docRow).join('')}</div>`:''}
 ${budgets.length?`<h2>Budget warnings</h2><div class="card">${budgets.map(x=>`<div style="margin:6px 0"><div class="row sm"><span class="grow">${esc(catName(x.b.cat))}</span><b>${rm(x.sp)} / ${rm(x.b.amount)}</b></div><div class="bar"><i class="${x.pc>=1?'r':'o'}" style="width:${Math.min(100,x.pc*100)}%"></i></div></div>`).join('')}</div>`:''}
 <h2>Latest</h2>${recent.length?`<div class="list">${recent.map(entryRow).join('')}</div><button class="btn gh full" data-a="nav" data-v="entries">See all</button>`:`<div class="card empty">Nothing yet. Tap <b>+</b> to add your first ${biz?'sale or cost':'spending or income'}.${biz&&!pr.bizName?'<br><br><button class="btn sm" data-a="settings">Add your business name and logo</button>':''}</div>`}`};

/* ---------- Money (entries list) ---------- */
VIEWS.entries=()=>{const k=S.arg||thisYM();const list=pocketEntries(S.pocket).filter(e=>inMonth(e,k)).sort((a,b)=>(b.date+b.updated).localeCompare(a.date+a.updated));const m=sums(list);
 const byDay={};list.forEach(e=>(byDay[e.date]=byDay[e.date]||[]).push(e));
 return `<div class="row" style="margin-bottom:10px"><button class="btn gh sm" data-a="month" data-k="${addMonths(k,-1)}" aria-label="Previous month">‹</button><h1 class="grow" style="text-align:center;margin:0">${niceYM(k)}</h1><button class="btn gh sm" data-a="month" data-k="${addMonths(k,1)}" aria-label="Next month">›</button></div>
 <div class="cols3" style="margin-bottom:12px"><div class="card" style="margin:0;padding:10px"><div class="xs mut">In</div><b class="in">${rm(m.in)}</b></div><div class="card" style="margin:0;padding:10px"><div class="xs mut">Out</div><b class="out">${rm(m.out)}</b></div><div class="card" style="margin:0;padding:10px"><div class="xs mut">${S.pocket==='business'?'Profit':'Left'}</div><b>${rm(m.net)}</b></div></div>
 <input class="inp" id="q" placeholder="Search notes, categories, amounts" style="margin-bottom:10px" data-in="filterEntries">
 <div id="elist">${Object.keys(byDay).length?Object.keys(byDay).sort().reverse().map(d=>`<div class="xs mut b" style="margin:10px 2px 4px">${nice(d)}</div><div class="list">${byDay[d].map(entryRow).join('')}</div>`).join(''):'<div class="card empty">No money in or out this month.</div>'}</div>
 <button class="btn gh full" data-a="move">🔁 Move money between personal and business</button>`};
ACT.month=d=>go('entries',d.k);

/* ---------- add / edit entry ---------- */
function entrySheet(e){const isNew=!e.id;const p=e.pocket||S.pocket;const t=e.type||'out';const biz=p==='business';
 const cs=cats(p,t);const cur=e.cat||(cs[0]&&cs[0].id);
 sheet(isNew?(t==='in'?(biz?'Add sale or income':'Add income'):(biz?'Add business cost':'Add spending')):'Edit',`<form id="f-entry">
 <div class="seg"><button type="button" data-a="etype" data-t="out" class="${t==='out'?'on o':''}">Money out</button><button type="button" data-a="etype" data-t="in" class="${t==='in'?'on i':''}">Money in</button></div>
 ${fxTop(e)}<label class="f" for="e-amt" id="e-amtl">Amount (${esc(fxCurOf(e))})</label><input class="inp big" id="e-amt" inputmode="decimal" value="${e.fx?esc(e.fx.amt):e.amount?esc(e.amount):''}" placeholder="0.00" autofocus required>${fxBottom(e)}
 <label class="f">Category</label><div class="chips" id="e-cats">${cs.map(c=>`<button type="button" class="chip${c.id===cur?' on':''}" data-a="ecat" data-id="${c.id}">${c.icon} ${esc(c.name)}</button>`).join('')}</div>
 <div class="cols"><div><label class="f" for="e-date">Date</label><input class="inp" id="e-date" type="date" value="${esc(e.date||today())}" required></div>
 <div><label class="f" for="e-acct">Paid ${t==='in'?'into':'from'}</label><select class="inp" id="e-acct">${accts().map(a=>opt(a.id,a.name,e.acct||(accts()[0]||{}).id)).join('')}</select></div></div>
 <label class="f" for="e-note">Note</label><input class="inp" id="e-note" value="${esc(e.note||'')}" placeholder="${biz?'e.g. 2 cheesecakes for Aina':'e.g. lunch with team'}">
 ${biz?`<label class="f" for="e-cust">Customer (optional)</label><select class="inp" id="e-cust"><option value="">None</option>${all('customers').sort((a,b)=>a.name.localeCompare(b.name)).map(c=>opt(c.id,c.name,e.customer)).join('')}</select>`:''}
 <label class="f" for="e-file">Receipt photo (optional)</label>${e.receipt?`<p class="sm">🧾 Receipt attached. <button type="button" class="btn sm gh" data-a="viewReceipt" data-id="${e.receipt}">View</button></p>`:''}<input class="inp" id="e-file" type="file" accept="image/*,application/pdf">
 <input type="hidden" id="e-pocket" value="${p}"><input type="hidden" id="e-type" value="${t}"><input type="hidden" id="e-cat" value="${cur||''}"><input type="hidden" id="e-id" value="${e.id||''}">
 <button class="btn pri full" style="margin-top:16px">Save</button>
 ${isNew?'':`<button type="button" class="btn red full" style="margin-top:8px" data-a="delEntry" data-id="${e.id}">Delete</button>`}</form>`)}
ACT.add=d=>entrySheet({type:d.t||'out'});
ACT.etype=d=>{const e=readEntryForm();e.type=d.t;e.cat=null;entrySheet(e)};
ACT.ecat=(d,el)=>{$$('#e-cats .chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');$('#e-cat').value=d.id};
function readEntryForm(){const id=$('#e-id').value;const base=id?{...get('entries',id)}:{};return Object.assign(base,{id:id||undefined,pocket:$('#e-pocket').value,type:$('#e-type').value,amount:r2(num($('#e-amt').value))||'',cat:$('#e-cat').value,date:$('#e-date').value,acct:$('#e-acct').value,note:$('#e-note').value.trim(),customer:$('#e-cust')?$('#e-cust').value:base.customer},fxRead(base))}
ACT.editEntry=d=>{const e=get('entries',d.id);if(!e)return;if(e.type==='xin'||e.type==='xout'){moveSheet(e);return}entrySheet({...e})};
ACT.delEntry=async d=>{if(!confirm('Delete this entry?'))return;const e=get('entries',d.id);if(e&&e.pair)await del('entries',e.pair);await del('entries',d.id);closeSheet();toast('Deleted.');render()};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-entry')return;ev.preventDefault();const e=readEntryForm();if(!(e.amount>0)){toast('Enter an amount.');return}
 const file=$('#e-file').files[0];const btn=ev.target.querySelector('button.pri');btn.disabled=true;
 try{if(file){const rid2=rid();const f=await putFile(rid2,file);await save('receipts',{id:rid2,date:e.date,pocket:e.pocket,shop:e.note,amount:e.amount,cat:e.cat,tags:[],file:f,entry:null});e.receipt=rid2}
  const saved=await save('entries',e);if(e.receipt){const r=get('receipts',e.receipt);if(r&&r.entry!==saved.id){r.entry=saved.id;await save('receipts',r)}}
  closeSheet();toast('Saved.');render()}catch(x){btn.disabled=false;toast(x.message||'Could not save.')}});

/* ---------- move money between pockets ---------- */
function moveSheet(e){const ex=e&&e.id;const pair=ex?get('entries',e.pair):null;const dir=ex?((e.pocket==='business')===(e.type==='xout')?'b2p':'p2b'):'b2p';
 sheet('Move money between pockets',`<form id="f-move"><p class="sm mut" style="margin-top:0">Use this when you pay yourself from the business, or put your own money into the business. It changes how much money each side has, but it is not a sale or a cost, so business profit stays correct.</p>
 <div class="seg"><button type="button" data-a="mdir" data-d="b2p" class="${dir==='b2p'?'on':''}">Business → Personal</button><button type="button" data-a="mdir" data-d="p2b" class="${dir==='p2b'?'on':''}">Personal → Business</button></div>
 <input type="hidden" id="m-dir" value="${dir}"><input type="hidden" id="m-id" value="${ex?e.id:''}">
 <label class="f" for="m-amt">Amount (RM)</label><input class="inp big" id="m-amt" inputmode="decimal" value="${ex?esc(e.amount):''}" required autofocus>
 <label class="f" for="m-date">Date</label><input class="inp" id="m-date" type="date" value="${ex?e.date:today()}">
 <label class="f" for="m-note">Note</label><input class="inp" id="m-note" value="${ex?esc(e.note||''):''}" placeholder="e.g. my salary for December">
 <button class="btn pri full" style="margin-top:16px">Save</button>${ex?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delEntry" data-id="${e.id}">Delete</button>`:''}</form>`)}
ACT.move=()=>moveSheet();
ACT.mdir=(d,el)=>{$$('#f-move .seg button').forEach(b=>b.classList.remove('on'));el.classList.add('on');$('#m-dir').value=d.d};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-move')return;ev.preventDefault();const a=r2(num($('#m-amt').value));if(!(a>0)){toast('Enter an amount.');return}
 const dir=$('#m-dir').value,date=$('#m-date').value,note=$('#m-note').value.trim();const id=$('#m-id').value;const old=id?get('entries',id):null;
 const from=dir==='b2p'?'business':'personal',to=dir==='b2p'?'personal':'business';
 let outE,inE;if(old){const other=get('entries',old.pair)||{};outE=old.type==='xout'?old:other;inE=old.type==='xin'?old:other}else{outE={id:rid()};inE={id:rid()}}
 Object.assign(outE,{pocket:from,type:'xout',amount:a,date,note,pair:inE.id});Object.assign(inE,{pocket:to,type:'xin',amount:a,date,note,pair:outE.id});
 await saveMany([['entries',outE],['entries',inE]]);closeSheet();toast('Moved '+rm(a)+'.');render()});

/* ---------- Bills ---------- */
const BILLPRESETS=[['TNB electricity','💡',1],['Water (Air Selangor / SAJ / etc.)','🚰',1],['Home internet (Unifi / Time / Maxis)','📶',0],['Phone postpaid','📱',0],['Car loan','🚗',0],['House loan','🏠',0],['Credit card','💳',1],['PTPTN','🎓',0],['Astro / streaming','📺',0],['Insurance / takaful','🛡️',0],['Road tax','🧾',0],['Rent','🔑',0]];
VIEWS.bills=()=>{const p=S.pocket;const bills=all('bills').filter(b=>b.pocket===p).map(b=>({b,st:billState(b)})).sort((a,b)=>(a.st.n?a.st.n.d:'9').localeCompare(b.st.n?b.st.n.d:'9'));const k=thisYM();
 const dueM=bills.filter(x=>billDue(x.b,k)&&!(x.b.start&&k<x.b.start));const paid=dueM.filter(x=>x.b.paid&&x.b.paid[k]);const toPay=dueM.filter(x=>!(x.b.paid&&x.b.paid[k]));
 const sumPaid=paid.reduce((s,x)=>s+num((get('entries',x.b.paid[k])||{}).amount||x.b.amount),0),sumLeft=toPay.reduce((s,x)=>s+num(x.b.amount),0);
 const notif=('Notification' in window)?Notification.permission:'none';
 return `<h1>Routine bills</h1>
 ${notif!=='granted'&&bills.length?`<div class="banner">🔔 Want a phone reminder before each bill is due? <button class="btn sm pri" data-a="notifOn">Turn on reminders</button> <button class="btn sm" data-a="icsAll">Add all to phone calendar</button></div>`:''}
 <div class="cols" style="margin-bottom:12px"><div class="card" style="margin:0"><div class="xs mut">Paid this month</div><b class="in">${rm(sumPaid)}</b><div class="xs mut">${paid.length} bill${paid.length===1?'':'s'}</div></div><div class="card" style="margin:0"><div class="xs mut">Still to pay in ${MONTHS[+k.slice(5)-1]}</div><b class="out">${rm(sumLeft)}</b><div class="xs mut">${toPay.length} bill${toPay.length===1?'':'s'}${toPay.some(x=>x.b.varies)?' (some vary)':''}</div></div></div>
 ${bills.length?`<div class="list">${bills.map(({b,st})=>`<div class="li"><span class="ic">${esc(b.icon||'🔔')}</span><button style="flex:1;min-width:0;border:0;background:none;text-align:left;padding:0" data-a="editBill" data-id="${b.id}"><div class="t">${esc(b.name)}</div><div class="s"><span class="tag ${st.cls}">${esc(st.txt)}</span> ${b.varies?'Varies':esc(rm(b.amount))} · ${b.freq==='yearly'?'every '+MONTHS[(+b.month||1)-1]+' '+b.day:'every month on '+b.day}</div></button>${st.n?`<button class="btn sm pri" data-a="payBill" data-id="${b.id}">Paid</button>`:'<span class="tag g">✓</span>'}</div>`).join('')}</div>`:'<div class="card empty">No bills yet. Add TNB, water, internet, loans and credit cards so Duit Desk can remind you before they are due.</div>'}
 <button class="btn pri full" data-a="newBill">+ Add a routine bill</button>
 ${bills.length?`<p class="xs mut" style="margin-top:12px">Reminders: Duit Desk shows a phone notification when you open it and a bill is near. For reminders even when the app is closed, use <button class="btn sm gh" data-a="icsAll">Add all to phone calendar</button> (works with Google Calendar and iPhone Calendar).</p>`:''}`};
function billSheet(b){const isNew=!b.id;sheet(isNew?'Add a routine bill':'Edit bill',`<form id="f-bill">
 ${isNew?`<label class="f">Quick pick</label><div class="chips">${BILLPRESETS.map(([n,ic,v],i)=>`<button type="button" class="chip" data-a="billPreset" data-i="${i}">${ic} ${esc(n.split(' (')[0])}</button>`).join('')}</div>`:''}
 <label class="f" for="b-name">Name</label><input class="inp" id="b-name" value="${esc(b.name||'')}" placeholder="e.g. Maybank car loan" required>
 <input type="hidden" id="b-icon" value="${esc(b.icon||'🔔')}"><input type="hidden" id="b-id" value="${b.id||''}">
 <div class="cols"><div><label class="f" for="b-amt">Usual amount (RM)</label><input class="inp" id="b-amt" inputmode="decimal" value="${b.amount?esc(b.amount):''}" placeholder="0.00"></div>
 <div><label class="f" for="b-var">Amount changes?</label><select class="inp" id="b-var">${opt('0','Same every time',b.varies?1:0)}${opt('1','Varies (e.g. TNB)',b.varies?1:0)}</select></div></div>
 <div class="cols"><div><label class="f" for="b-freq">How often</label><select class="inp" id="b-freq">${opt('monthly','Every month',b.freq)}${opt('yearly','Once a year',b.freq)}</select></div>
 <div><label class="f" for="b-day">Due day of month</label><input class="inp" id="b-day" type="number" min="1" max="31" value="${esc(b.day||'')}" required></div></div>
 <div id="b-mwrap" class="${b.freq==='yearly'?'':'hidden'}"><label class="f" for="b-month">Month (yearly bills)</label><select class="inp" id="b-month">${MONTHS.map((m,i)=>opt(i+1,m,b.month||(new Date().getMonth()+1))).join('')}</select></div>
 <div class="cols"><div><label class="f" for="b-rem">Remind me</label><select class="inp" id="b-rem">${[1,3,5,7].map(n=>opt(n,n+' day'+(n>1?'s':'')+' before',b.remind||3)).join('')}</select></div>
 <div><label class="f" for="b-pocket">Pocket</label><select class="inp" id="b-pocket">${opt('personal','Personal',b.pocket||S.pocket)}${opt('business','Business',b.pocket||S.pocket)}</select></div></div>
 <div class="cols"><div><label class="f" for="b-acct">Usually paid from</label><select class="inp" id="b-acct">${accts().map(a=>opt(a.id,a.name,b.acct)).join('')}</select></div>
 <div><label class="f" for="b-cat">Category</label><select class="inp" id="b-cat"></select></div></div>
 <div id="b-ccwrap" class="${/credit/i.test(b.name||'')?'':'hidden'}"><label class="f" for="b-stmt">Credit card statement day (optional)</label><input class="inp" id="b-stmt" type="number" min="1" max="31" value="${esc(b.stmt||'')}"><p class="xs mut">Tip: pay the full statement amount by the due date to avoid interest.</p></div>
 <button class="btn pri full" style="margin-top:16px">Save bill</button>
 ${isNew?'':`<div class="btns" style="margin-top:8px"><button type="button" class="btn gh" style="flex:1" data-a="icsOne" data-id="${b.id}">📅 Add to phone calendar</button><button type="button" class="btn red" data-a="delBill" data-id="${b.id}">Delete</button></div>`}</form>`);
 fillBillCats(b.cat)}
function fillBillCats(sel){const p=$('#b-pocket').value;const cs=cats(p,'out');const def=sel||(cs.find(c=>/bill|utilit|loan/i.test(c.name))||cs[0]||{}).id;$('#b-cat').innerHTML=cs.map(c=>opt(c.id,c.icon+' '+c.name,def)).join('')}
document.addEventListener('change',e=>{if(e.target.id==='b-freq')$('#b-mwrap').classList.toggle('hidden',e.target.value!=='yearly');if(e.target.id==='b-pocket')fillBillCats()});
document.addEventListener('input',e=>{if(e.target.id==='b-name')$('#b-ccwrap').classList.toggle('hidden',!/credit/i.test(e.target.value))});
ACT.newBill=()=>billSheet({});ACT.editBill=d=>billSheet({...get('bills',d.id)});
ACT.billPreset=d=>{const[n,ic,v]=BILLPRESETS[+d.i];$('#b-name').value=n.split(' (')[0];$('#b-icon').value=ic;$('#b-var').value=String(v);$('#b-ccwrap').classList.toggle('hidden',!/credit/i.test(n));if(/road tax|insurance/i.test(n)){$('#b-freq').value='yearly';$('#b-mwrap').classList.remove('hidden')}const cs=cats($('#b-pocket').value,'out');const m=/loan|credit|PTPTN/i.test(n)?/loan/i:/insurance/i.test(n)?/insur/i:/internet|phone/i.test(n)?/phone|internet/i:/bill|utilit/i;const c=cs.find(c=>m.test(c.name));if(c)$('#b-cat').value=c.id;$('#b-day').focus()};
ACT.delBill=async d=>{if(!confirm('Delete this bill? Past payments stay in your records.'))return;await del('bills',d.id);closeSheet();render()};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-bill')return;ev.preventDefault();const id=$('#b-id').value;const b=id?{...get('bills',id)}:{paid:{}};
 Object.assign(b,{name:$('#b-name').value.trim(),icon:$('#b-icon').value,amount:r2(num($('#b-amt').value)),varies:$('#b-var').value==='1',freq:$('#b-freq').value,day:Math.max(1,Math.min(31,parseInt($('#b-day').value)||1)),month:+$('#b-month').value,remind:+$('#b-rem').value,pocket:$('#b-pocket').value,acct:$('#b-acct').value,cat:$('#b-cat').value,stmt:$('#b-stmt').value?+$('#b-stmt').value:null});
 if(!b.start){let k=thisYM();for(let i=0;i<13;i++){const d=billDue(b,addMonths(k,i));if(d&&d>=today()){k=addMonths(k,i);break}}b.start=k}
 await save('bills',b);closeSheet();toast('Bill saved. We will remind you '+b.remind+' day'+(b.remind>1?'s':'')+' before.');render();
 if(('Notification' in window)&&Notification.permission==='default')setTimeout(()=>ACT.notifOn(),400)});
ACT.payBill=d=>{const b=get('bills',d.id);const st=billState(b);if(!st.n)return;
 sheet('Mark as paid: '+b.name,`<form id="f-pay"><input type="hidden" id="p-id" value="${b.id}"><input type="hidden" id="p-k" value="${st.n.k}">
 <p class="sm mut" style="margin-top:0">For the bill due ${nice(st.n.d)}. This also adds it to your spending.</p>
 <label class="f" for="p-amt">Amount paid (RM)</label><input class="inp big" id="p-amt" inputmode="decimal" value="${b.varies?'':esc(b.amount||'')}" placeholder="${b.varies?'This month\'s amount':''}" autofocus required>
 <div class="cols"><div><label class="f" for="p-date">Paid on</label><input class="inp" id="p-date" type="date" value="${today()}"></div><div><label class="f" for="p-acct">Paid from</label><select class="inp" id="p-acct">${accts().map(a=>opt(a.id,a.name,b.acct)).join('')}</select></div></div>
 <button class="btn pri full" style="margin-top:16px">Mark paid</button></form>`)};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-pay')return;ev.preventDefault();const b={...get('bills',$('#p-id').value)};const k=$('#p-k').value;const a=r2(num($('#p-amt').value));if(!(a>0)){toast('Enter the amount paid.');return}
 const e={id:rid(),pocket:b.pocket,type:'out',amount:a,cat:b.cat,date:$('#p-date').value,acct:$('#p-acct').value,note:b.name+' ('+niceYM(k)+')',bill:b.id};b.paid={...(b.paid||{}),[k]:e.id};
 await saveMany([['entries',e],['bills',b]]);closeSheet();toast(b.name+' marked paid.');render()});

/* reminders: notification while the app is open, and calendar files for the phone calendar */
ACT.notifOn=async()=>{if(!('Notification' in window)){toast('This phone does not support app notifications. Use "Add to phone calendar".');return}
 const r=await Notification.requestPermission();if(r==='granted'){toast('Reminders on.');reminderCheck(true)}else toast('Reminders are blocked. Use "Add to phone calendar" instead.');render()};
async function notify(title,body,tag){try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg)await reg.showNotification(title,{body,tag,icon:'icon-192.png',badge:'icon-192.png'});else new Notification(title,{body,tag})}catch(e){}}
function reminderCheck(force){if(!S.mode||!('Notification' in window)||Notification.permission!=='granted')return;const seen=JSON.parse(localStorage.getItem('duit:notified')||'{}');
 all('bills').forEach(b=>{const st=billState(b);if(!st.n||(st.cls!=='r'&&st.cls!=='o'))return;const key=b.id+'/'+st.n.k+'/'+(st.n.late>0?'late':st.n.left===0?'today':'soon');if(seen[key]&&!force)return;seen[key]=1;
  notify(b.name+(st.n.late>0?' is late':st.n.left===0?' is due today':' is due soon'),(b.varies?'':rm(b.amount)+' · ')+'due '+nice(st.n.d),key)});
 const k=thisYM(),last=addMonths(k,-1);if(new Date().getDate()<=7&&!seen['month/'+k]&&all('entries').some(e=>inMonth(e,last))){seen['month/'+k]=1;const p=sums(pocketEntries('personal').filter(e=>inMonth(e,last))),bz=sums(pocketEntries('business').filter(e=>inMonth(e,last)));notify('Your '+niceYM(last)+' summary','Personal: spent '+rm(p.out)+'. Business profit: '+rm(bz.net)+'.','month/'+k)}
 localStorage.setItem('duit:notified',JSON.stringify(seen))}
function icsFor(list){const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Kerja Senang//Duit Desk//EN','CALSCALE:GREGORIAN'];const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 list.forEach(b=>{const n=billNext(b);const first=(n?n.d:billDue(b,b.start||thisYM())||today()).replace(/-/g,'');const day=Math.min(+b.day,28)===+b.day?+b.day:-1;
  const rule=b.freq==='yearly'?'FREQ=YEARLY':(day===-1?'FREQ=MONTHLY;BYMONTHDAY=-1':'FREQ=MONTHLY;BYMONTHDAY='+b.day);
  L.push('BEGIN:VEVENT','UID:duit-'+b.id+'@kerjasenang','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+first,'SUMMARY:Pay '+b.name.replace(/[,;\\]/g,' ')+(b.varies?'':' ('+rm(b.amount)+')'),'RRULE:'+rule,'DESCRIPTION:Reminder from Duit Desk. Mark it paid in the app.',
   'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Bill due soon','TRIGGER:-P'+(+b.remind||3)+'DT0H','END:VALARM','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Bill due today','TRIGGER:PT9H','END:VALARM','END:VEVENT')});
 L.push('END:VCALENDAR');return new Blob([L.join('\r\n')],{type:'text/calendar'})}
ACT.icsAll=()=>{const l=all('bills');if(!l.length){toast('Add a bill first.');return}shareFile('duit-desk-bills.ics',icsFor(l),'My bill reminders');toast('Open the file to add the reminders to your calendar.')};
ACT.icsOne=d=>{const b=get('bills',d.id);shareFile('bill-'+b.name.replace(/\W+/g,'-').toLowerCase()+'.ics',icsFor([b]),'Bill reminder')};

/* ---------- Tools hub ---------- */
VIEWS.tools=()=>`<h1>Tools</h1><div class="tools">
 <button class="tool" data-a="nav" data-v="split"><span class="e">➗</span><b>Split bill</b><span>Share a bill with tax and service charge</span></button>
 <button class="tool" data-a="nav" data-v="receipts"><span class="e">🧾</span><b>Receipts</b><span>Keep every receipt in one place</span></button>
 <button class="tool" data-a="nav" data-v="docs"><span class="e">📄</span><b>Quotes & invoices</b><span>Quote → invoice → receipt, as PDF</span></button>
 <button class="tool" data-a="nav" data-v="calc"><span class="e">🧮</span><b>Cost & price calculator</b><span>Know your cost and the right price</span></button>
 <button class="tool" data-a="nav" data-v="customers"><span class="e">👥</span><b>Customers</b><span>Phone, jobs, total spent</span></button>
 <button class="tool" data-a="nav" data-v="items"><span class="e">🏷️</span><b>Products & services</b><span>Prices and costs for quotes</span></button>
 <button class="tool" data-a="nav" data-v="budgets"><span class="e">🎯</span><b>Budgets</b><span>Monthly limit per category</span></button>
 <button class="tool" data-a="nav" data-v="trips"><span class="e">✈️</span><b>Travel & currency</b><span>Overseas trips, money changes and rates</span></button>
 <button class="tool" data-a="nav" data-v="suppliers"><span class="e">🚚</span><b>Suppliers</b><span>For purchase orders</span></button>
 <button class="tool" data-a="move"><span class="e">🔁</span><b>Move money</b><span>Owner pay between pockets</span></button></div>`;

/* ---------- Split bill ---------- */
const SP={mode:'equal',total:'',people:['Me',''],items:[],svc:'10',sst:'6',delivery:'',discount:'',round:'none',title:''};
function splitCalc(){const ppl=SP.people.map((n,i)=>n.trim()||('Person '+(i+1)));const N=ppl.length;const base=new Array(N).fill(0);
 if(SP.mode==='equal'){const t=num(SP.total);for(let i=0;i<N;i++)base[i]=t/N}
 else SP.items.forEach(it=>{const pr=num(it.price)*(num(it.qty)||1);const who=(it.who&&it.who.length?it.who:ppl.map((_,i)=>i)).filter(i=>i<N);if(!who.length)return;who.forEach(i=>base[i]+=pr/who.length)});
 const sub=base.reduce((a,b)=>a+b,0);const svcP=num(SP.svc)/100,sstP=num(SP.sst)/100,del=num(SP.delivery),disc=num(SP.discount);
 const rows=ppl.map((n,i)=>{const ratio=sub?base[i]/sub:1/N;const svc=base[i]*svcP;const sst=(base[i]+svc)*sstP;const dl=del*ratio,ds=disc*ratio;return{n,base:base[i],svc,sst,del:dl,disc:ds,total:base[i]+svc+sst+dl-ds}});
 const grand=r2(rows.reduce((a,r)=>a+r.total,0));
 rows.forEach(r=>{let t=r.total;if(SP.round==='10')t=Math.round(t*10)/10;else if(SP.round==='up1')t=Math.ceil(t-1e-9);r.pay=r2(t)});
 if(SP.round==='none'){const diff=r2(grand-rows.reduce((a,r)=>a+r.pay,0));if(diff&&rows.length){const big=rows.reduce((m,r)=>r.pay>m.pay?r:m,rows[0]);big.pay=r2(big.pay+diff)}}
 return{rows,sub:r2(sub),svc:r2(sub*svcP),sst:r2((sub+sub*svcP)*sstP),del:r2(del),disc:r2(disc),grand,collected:r2(rows.reduce((a,r)=>a+r.pay,0))}}
function splitText(c){const L=[(SP.title||'Bill split')+' · total '+rm(c.grand)];c.rows.forEach(r=>{const parts=['food '+rm(r.base)];if(r.svc>0.004)parts.push((num(SP.svc))+'% service '+rm(r.svc));if(r.sst>0.004)parts.push(num(SP.sst)+'% SST '+rm(r.sst));if(r.del>0.004)parts.push('delivery '+rm(r.del));if(r.disc>0.004)parts.push('discount -'+rm(r.disc));L.push('• '+r.n+': '+rm(r.pay)+' ('+parts.join(' + ')+')')});if(c.collected!==c.grand)L.push('(rounded, collects '+rm(c.collected)+')');L.push('','Split with Duit Desk');return L.join('\n')}
VIEWS.split=()=>{const ppl=SP.people;return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Split bill</h1></div>
 <div class="card" style="margin-top:10px"><label class="f" for="sp-title" style="margin-top:0">What is it? (optional)</label><input class="inp" id="sp-title" data-sp="title" value="${esc(SP.title)}" placeholder="e.g. Dinner at Nando's">
 <label class="f">How to split</label><div class="seg"><button data-a="spMode" data-m="equal" class="${SP.mode==='equal'?'on':''}">Equally</button><button data-a="spMode" data-m="items" class="${SP.mode==='items'?'on':''}">By who ate what</button></div>
 ${SP.mode==='equal'?`<label class="f" for="sp-total">Bill amount before service charge and tax (RM)</label><input class="inp big" id="sp-total" data-sp="total" inputmode="decimal" value="${esc(SP.total)}" placeholder="0.00"><p class="xs mut">Already includes tax? Set service charge and SST to 0 below.</p>`:''}</div>
 <div class="card"><div class="row"><h3 class="grow" style="margin:0">People (${ppl.length})</h3><button class="btn sm" data-a="spAddP">+ Person</button></div>
 ${ppl.map((n,i)=>`<div class="row" style="margin-top:8px"><input class="inp" data-spp="${i}" value="${esc(n)}" placeholder="Person ${i+1}">${ppl.length>2?`<button class="x" data-a="spDelP" data-i="${i}" aria-label="Remove">✕</button>`:''}</div>`).join('')}</div>
 ${SP.mode==='items'?`<div class="card"><div class="row"><h3 class="grow" style="margin:0">Items</h3><button class="btn sm" data-a="spAddI">+ Item</button></div>
 ${SP.items.length?SP.items.map((it,j)=>`<div class="ln" style="margin-top:8px"><div class="row"><input class="inp grow" data-spi="${j}" data-k="name" value="${esc(it.name)}" placeholder="Item"><input class="inp" style="width:64px" data-spi="${j}" data-k="qty" inputmode="numeric" value="${esc(it.qty)}" placeholder="Qty"><input class="inp" style="width:96px" data-spi="${j}" data-k="price" inputmode="decimal" value="${esc(it.price)}" placeholder="RM each"><button class="x" data-a="spDelI" data-i="${j}" aria-label="Remove">✕</button></div>
  <div class="chips" style="margin-top:6px"><span class="xs mut" style="align-self:center">Who:</span>${ppl.map((n,i)=>`<button class="chip${(it.who||[]).includes(i)?' on':''}" data-a="spWho" data-j="${j}" data-i="${i}">${esc(n.trim()||'Person '+(i+1))}</button>`).join('')}<span class="xs mut" style="align-self:center">${(it.who||[]).length?'':'(nobody picked = shared by all)'}</span></div></div>`).join(''):'<p class="sm mut">Add each dish or drink, then tap who had it. Shared items are split between the people who shared them.</p>'}</div>`:''}
 <div class="card"><h3 style="margin-top:0">Charges</h3><div class="cols"><div><label class="f" for="sp-svc">Service charge %</label><input class="inp" id="sp-svc" data-sp="svc" inputmode="decimal" value="${esc(SP.svc)}"></div><div><label class="f" for="sp-sst">SST %</label><select class="inp" id="sp-sst" data-sp="sst">${['0','6','8'].map(v=>opt(v,v+'%',SP.sst)).join('')}</select></div>
 <div><label class="f" for="sp-del">Delivery fee (RM)</label><input class="inp" id="sp-del" data-sp="delivery" inputmode="decimal" value="${esc(SP.delivery)}" placeholder="0.00"></div><div><label class="f" for="sp-disc">Discount / voucher (RM)</label><input class="inp" id="sp-disc" data-sp="discount" inputmode="decimal" value="${esc(SP.discount)}" placeholder="0.00"></div></div>
 <label class="f" for="sp-round">Rounding</label><select class="inp" id="sp-round" data-sp="round">${opt('none','Exact to the sen',SP.round)}${opt('10','Nearest 10 sen',SP.round)}${opt('up1','Round up to RM1',SP.round)}</select>
 <p class="xs mut">Service charge and SST are shared based on what each person ordered. SST is counted on food plus service charge, like most restaurant bills.</p></div>
 <div id="sp-out"></div>`};
function splitOut(){const o=$('#sp-out');if(!o)return;const c=splitCalc();
 o.innerHTML=`<div class="card"><div class="row"><h3 class="grow" style="margin:0">Each person pays</h3><b>Total ${rm(c.grand)}</b></div>
 <table class="t" style="margin-top:6px"><tbody>${c.rows.map(r=>`<tr><td>${esc(r.n)}</td><td class="r xs mut">${rm(r.base)}${r.svc>0.004?' + '+rm(r.svc):''}${r.sst>0.004?' + '+rm(r.sst):''}${r.del>0.004?' + '+rm(r.del):''}${r.disc>0.004?' − '+rm(r.disc):''}</td><td class="r b">${rm(r.pay)}</td></tr>`).join('')}</tbody></table>
 <p class="xs mut">Food ${rm(c.sub)} · service ${rm(c.svc)} · SST ${rm(c.sst)}${c.del?' · delivery '+rm(c.del):''}${c.disc?' · discount −'+rm(c.disc):''}${c.collected!==c.grand?' · rounding collects '+rm(c.collected):''}</p>
 <div class="btns"><button class="btn pri" style="flex:1" data-a="spCopy">📋 Copy breakdown</button><a class="btn" style="flex:1;text-align:center;text-decoration:none;background:#25D366;color:#fff" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(splitText(c))}">WhatsApp</a></div>
 <button class="btn gh full" style="margin-top:8px" data-a="spLog">Add my share to my spending</button></div>`}
AFTER.split=splitOut;
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.sp!==undefined){SP[t.dataset.sp]=t.value;splitOut()}else if(t.dataset.spp!==undefined){SP.people[+t.dataset.spp]=t.value;splitOut();$$('[data-a="spWho"][data-i="'+t.dataset.spp+'"]').forEach(b=>b.textContent=t.value.trim()||'Person '+(+t.dataset.spp+1))}else if(t.dataset.spi!==undefined){SP.items[+t.dataset.spi][t.dataset.k]=t.value;splitOut()}});
document.addEventListener('change',e=>{if(e.target.dataset.sp!==undefined){SP[e.target.dataset.sp]=e.target.value;splitOut()}});
ACT.spMode=d=>{SP.mode=d.m;if(d.m==='items'&&!SP.items.length)SP.items.push({name:'',qty:'1',price:'',who:[]});render()};
ACT.spAddP=()=>{SP.people.push('');render();const l=$$('[data-spp]');l[l.length-1].focus()};
ACT.spDelP=d=>{const i=+d.i;SP.people.splice(i,1);SP.items.forEach(it=>{it.who=(it.who||[]).filter(x=>x!==i).map(x=>x>i?x-1:x)});render()};
ACT.spAddI=()=>{SP.items.push({name:'',qty:'1',price:'',who:[]});render();const l=$$('[data-spi][data-k="name"]');l[l.length-1].focus()};
ACT.spDelI=d=>{SP.items.splice(+d.i,1);render()};
ACT.spWho=(d,el)=>{const it=SP.items[+d.j];const i=+d.i;it.who=it.who||[];it.who=it.who.includes(i)?it.who.filter(x=>x!==i):[...it.who,i];el.classList.toggle('on');splitOut()};
ACT.spCopy=()=>copyText(splitText(splitCalc()));
ACT.spLog=()=>{const c=splitCalc();const me=c.rows[0];const cs=cats('personal','out');entrySheet({pocket:'personal',type:'out',amount:me.pay,note:SP.title||'Split bill',cat:(cs.find(c=>/makan/i.test(c.name))||cs[0]||{}).id})};

/* ---------- Cost & price calculator ---------- */
const CK={id:null,name:'',yield:'10',lines:[{name:'',price:'',size:'',used:''}],hours:'',rate:'15',other:'',pack:'',delivery:'',fee:'0',margin:'40',myprice:''};
const lineCost=l=>{const p=num(l.price),s=num(l.size),u=num(l.used);return s>0&&u>0?p*u/s:p};
function calcRes(){const mat=CK.lines.reduce((a,l)=>a+lineCost(l),0);const lab=num(CK.hours)*num(CK.rate);const oth=num(CK.other);const y=Math.max(1,num(CK.yield)||1);
 const unit=(mat+lab+oth)/y+num(CK.pack)+num(CK.delivery);const f=num(CK.fee)/100,m=num(CK.margin)/100;const ok=m+f<0.99;const price=ok?unit/(1-m-f):0;
 const my=num(CK.myprice);const myProfit=my?my*(1-f)-unit:0;return{mat,lab,oth,y,unit,price,ok,my,myProfit,myMargin:my?myProfit/my:0,batch:mat+lab+oth+(num(CK.pack)+num(CK.delivery))*y}}
VIEWS.calc=()=>{const saved=all('recipes').sort((a,b)=>a.name.localeCompare(b.name));return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Cost & price calculator</h1></div>
 ${saved.length?`<div class="chips" style="margin:10px 0"><span class="xs mut" style="align-self:center">Saved:</span>${saved.map(r=>`<button class="chip${CK.id===r.id?' on':''}" data-a="ckLoad" data-id="${r.id}">${esc(r.name)}</button>`).join('')}<button class="chip" data-a="ckNew">+ New</button></div>`:''}
 <div class="card" style="margin-top:10px"><div class="cols"><div><label class="f" for="ck-name" style="margin-top:0">Product or job</label><input class="inp" id="ck-name" data-ck="name" value="${esc(CK.name)}" placeholder="e.g. Burnt cheesecake 6 inch"></div><div><label class="f" for="ck-yield" style="margin-top:0">One batch makes (units)</label><input class="inp" id="ck-yield" data-ck="yield" inputmode="numeric" value="${esc(CK.yield)}"></div></div></div>
 <div class="card"><div class="row"><h3 class="grow" style="margin:0">Ingredients / materials for one batch</h3><button class="btn sm" data-a="ckAdd">+ Add</button></div>
 <p class="xs mut">Enter what you pay for the pack. If you only use part of it, fill in pack size and amount used (same unit, e.g. grams).</p>
 ${CK.lines.map((l,i)=>`<div class="ln"><div class="row"><input class="inp grow" data-ckl="${i}" data-k="name" value="${esc(l.name)}" placeholder="e.g. Cream cheese"><button class="x" data-a="ckDel" data-i="${i}" aria-label="Remove">✕</button></div>
  <div class="cols3" style="margin-top:6px"><input class="inp" data-ckl="${i}" data-k="price" inputmode="decimal" value="${esc(l.price)}" placeholder="Pack RM"><input class="inp" data-ckl="${i}" data-k="size" inputmode="decimal" value="${esc(l.size)}" placeholder="Pack size"><input class="inp" data-ckl="${i}" data-k="used" inputmode="decimal" value="${esc(l.used)}" placeholder="Used"></div><div class="xs mut r" data-ckc="${i}">${rm(lineCost(l))}</div></div>`).join('')}</div>
 <div class="card"><h3 style="margin-top:0">Other costs</h3><div class="cols">
 <div><label class="f" for="ck-h">Your time per batch (hours)</label><input class="inp" id="ck-h" data-ck="hours" inputmode="decimal" value="${esc(CK.hours)}" placeholder="0"></div><div><label class="f" for="ck-r">Your pay per hour (RM)</label><input class="inp" id="ck-r" data-ck="rate" inputmode="decimal" value="${esc(CK.rate)}"></div>
 <div><label class="f" for="ck-o">Gas, electric, other per batch (RM)</label><input class="inp" id="ck-o" data-ck="other" inputmode="decimal" value="${esc(CK.other)}" placeholder="0.00"></div><div><label class="f" for="ck-p">Packaging per unit (RM)</label><input class="inp" id="ck-p" data-ck="pack" inputmode="decimal" value="${esc(CK.pack)}" placeholder="0.00"></div>
 <div><label class="f" for="ck-d">Delivery per unit (RM)</label><input class="inp" id="ck-d" data-ck="delivery" inputmode="decimal" value="${esc(CK.delivery)}" placeholder="0.00"></div><div><label class="f" for="ck-f">Platform / payment fee %</label><input class="inp" id="ck-f" data-ck="fee" inputmode="decimal" value="${esc(CK.fee)}"></div></div>
 <label class="f" for="ck-m">Profit you want (% of selling price)</label><input class="inp" id="ck-m" data-ck="margin" inputmode="decimal" value="${esc(CK.margin)}"></div>
 <div id="ck-out"></div>`};
function calcOut(){const o=$('#ck-out');if(!o)return;const c=calcRes();CK.lines.forEach((l,i)=>{const x=$('[data-ckc="'+i+'"]');if(x)x.textContent=rm(lineCost(l))});
 o.innerHTML=`<div class="card res"><div class="cols"><div><div class="xs mut">Cost per unit</div><div class="big">${rm(c.unit)}</div></div><div><div class="xs mut">Suggested price (${esc(CK.margin)}% profit)</div><div class="big">${c.ok?rm(c.price):'—'}</div></div></div>
 <p class="sm" style="margin:8px 0">Materials ${rm(c.mat)} + your time ${rm(c.lab)} + other ${rm(c.oth)} per batch of ${c.y}. Whole batch costs ${rm(c.batch)}.${c.ok?' At the suggested price you keep '+rm(c.price*(1-num(CK.fee)/100)-c.unit)+' per unit after fees.':' Profit % plus fee % must be under 100%.'}</p>
 <label class="f" for="ck-my">Try your own price (RM)</label><input class="inp" id="ck-my" data-ck="myprice" inputmode="decimal" value="${esc(CK.myprice)}" placeholder="e.g. 65">
 ${c.my?`<p class="sm b ${c.myProfit>=0?'in':'out'}">${c.myProfit>=0?'Profit':'Loss'} ${rm(Math.abs(c.myProfit))} per unit (${Math.round(c.myMargin*100)}% of price). ${c.myProfit>=0?'Batch profit '+rm(c.myProfit*c.y)+'.':''}</p>`:''}
 <div class="btns" style="margin-top:8px"><button class="btn pri" style="flex:1" data-a="ckSave">Save</button><button class="btn" style="flex:1" data-a="ckItem">Add to products</button>${CK.id?'<button class="btn red" data-a="ckRemove">Delete</button>':''}</div></div>`}
AFTER.calc=calcOut;
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.ck!==undefined){CK[t.dataset.ck]=t.value;calcOut()}else if(t.dataset.ckl!==undefined){CK.lines[+t.dataset.ckl][t.dataset.k]=t.value;calcOut()}});
ACT.ckAdd=()=>{CK.lines.push({name:'',price:'',size:'',used:''});render();const l=$$('[data-ckl][data-k="name"]');l[l.length-1].focus()};
ACT.ckDel=d=>{CK.lines.splice(+d.i,1);if(!CK.lines.length)CK.lines.push({name:'',price:'',size:'',used:''});render()};
ACT.ckNew=()=>{Object.assign(CK,{id:null,name:'',yield:'10',lines:[{name:'',price:'',size:'',used:''}],hours:'',other:'',pack:'',delivery:'',myprice:''});render()};
ACT.ckLoad=d=>{const r=get('recipes',d.id);if(!r)return;Object.assign(CK,JSON.parse(JSON.stringify(r)));render()};
ACT.ckSave=async()=>{if(!CK.name.trim()){toast('Give it a name first.');$('#ck-name').focus();return}const c=calcRes();const r=await save('recipes',{...JSON.parse(JSON.stringify(CK)),id:CK.id||undefined,unitCost:r2(c.unit),suggested:r2(c.price)});CK.id=r.id;toast('Saved.');render()};
ACT.ckItem=async()=>{if(!CK.name.trim()){toast('Give it a name first.');return}const c=calcRes();const price=r2(num(CK.myprice)||c.price);const ex=all('items').find(i=>i.name.toLowerCase()===CK.name.trim().toLowerCase());
 await save('items',{...(ex||{}),name:CK.name.trim(),price,cost:r2(c.unit),unit:'unit'});toast((ex?'Updated':'Added')+' in Products: '+CK.name+' at '+rm(price)+'.')};
ACT.ckRemove=async()=>{if(!confirm('Delete this saved calculation?'))return;await del('recipes',CK.id);ACT.ckNew()};

/* ---------- Customers ---------- */
VIEWS.customers=()=>{const list=all('customers').sort((a,b)=>a.name.localeCompare(b.name));const spent=id=>all('entries').filter(e=>e.customer===id&&e.type==='in').reduce((s,e)=>s+num(e.amount),0);
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Customers</h1><button class="btn sm pri" data-a="editCust">+ Add</button></div>
 <div class="list" style="margin-top:10px">${list.length?list.map(c=>`<button class="li" data-a="editCust" data-id="${c.id}"><span class="ic">👤</span><span style="flex:1;min-width:0"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.phone||'No phone')}</div></span><span class="amt in">${rm(spent(c.id))}</span></button>`).join(''):'<div class="empty">No customers yet. They are also added when you make a quote.</div>'}</div>`};
function custSheet(c,after){sheet(c.id?'Edit customer':'New customer',`<form id="f-cust"><input type="hidden" id="c-id" value="${c.id||''}">
 <label class="f" for="c-name">Name</label><input class="inp" id="c-name" value="${esc(c.name||'')}" required autofocus>
 <label class="f" for="c-phone">Phone (WhatsApp)</label><input class="inp" id="c-phone" type="tel" value="${esc(c.phone||'')}" placeholder="012-345 6789">
 <label class="f" for="c-email">Email</label><input class="inp" id="c-email" type="email" value="${esc(c.email||'')}">
 <label class="f" for="c-addr">Address</label><textarea class="inp" id="c-addr">${esc(c.address||'')}</textarea>
 <label class="f" for="c-note">Notes</label><input class="inp" id="c-note" value="${esc(c.note||'')}">
 <button class="btn pri full" style="margin-top:16px">Save</button>${c.id?`<div class="btns" style="margin-top:8px">${c.phone?`<a class="btn" style="flex:1;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="${wa(c.phone,'Hi '+c.name+', ')}">WhatsApp</a><a class="btn" style="flex:1;text-align:center;text-decoration:none" href="tel:${esc(c.phone)}">Call</a>`:''}<button type="button" class="btn" data-a="stmtGo" data-id="${c.id}">Statement</button><button type="button" class="btn red" data-a="delCust" data-id="${c.id}">Delete</button></div>`:''}</form>`);custAfter=after||null}
let custAfter=null;
ACT.editCust=d=>custSheet(d.id?{...get('customers',d.id)}:{});
ACT.delCust=async d=>{if(!confirm('Delete this customer? Their past sales stay in your records.'))return;await del('customers',d.id);closeSheet();render()};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-cust')return;ev.preventDefault();const id=$('#c-id').value;const c=await save('customers',{...(id?get('customers',id):{}),id:id||undefined,name:$('#c-name').value.trim(),phone:$('#c-phone').value.trim(),email:$('#c-email').value.trim(),address:$('#c-addr').value.trim(),note:$('#c-note').value.trim()});
 closeSheet();const cb=custAfter;custAfter=null;if(cb)cb(c);else render()});

/* ---------- Products & services ---------- */
VIEWS.items=()=>{const list=all('items').sort((a,b)=>a.name.localeCompare(b.name));return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Products & services</h1><button class="btn sm pri" data-a="editItem">+ Add</button></div>
 <div class="list" style="margin-top:10px">${list.length?list.map(i=>{const pf=num(i.price)-num(i.cost);return `<button class="li" data-a="editItem" data-id="${i.id}"><span class="ic">🏷️</span><span style="flex:1;min-width:0"><div class="t">${esc(i.name)}</div><div class="s">${i.cost?'Cost '+rm(i.cost)+' · profit '+rm(pf)+(num(i.price)?' ('+Math.round(pf/num(i.price)*100)+'%)':''):'No cost set'}</div></span><span class="amt">${rm(i.price)}</span></button>`}).join(''):'<div class="empty">Add what you sell, with price and cost, so quotes are quick. The calculator can add items for you.</div>'}</div>`};
ACT.editItem=d=>{const i=d.id?get('items',d.id):{};sheet(i.id?'Edit product or service':'New product or service',`<form id="f-item"><input type="hidden" id="i-id" value="${i.id||''}">
 <label class="f" for="i-name">Name</label><input class="inp" id="i-name" value="${esc(i.name||'')}" required autofocus>
 <div class="cols"><div><label class="f" for="i-price">Selling price (RM)</label><input class="inp" id="i-price" inputmode="decimal" value="${esc(i.price||'')}"></div><div><label class="f" for="i-cost">Your cost (RM)</label><input class="inp" id="i-cost" inputmode="decimal" value="${esc(i.cost||'')}"></div></div>
 <label class="f" for="i-unit">Unit</label><input class="inp" id="i-unit" value="${esc(i.unit||'unit')}" placeholder="unit, hour, kg, job">
 <button class="btn pri full" style="margin-top:16px">Save</button>${i.id?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delItem" data-id="${i.id}">Delete</button>`:''}</form>`)};
ACT.delItem=async d=>{if(!confirm('Delete this item?'))return;await del('items',d.id);closeSheet();render()};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-item')return;ev.preventDefault();const id=$('#i-id').value;await save('items',{...(id?get('items',id):{}),id:id||undefined,name:$('#i-name').value.trim(),price:r2(num($('#i-price').value)),cost:r2(num($('#i-cost').value)),unit:$('#i-unit').value.trim()||'unit'});closeSheet();toast('Saved.');render()});

/* ---------- Budgets ---------- */
VIEWS.budgets=()=>{const p=S.pocket,k=thisYM();const list=all('budgets').filter(b=>b.pocket===p);const ent=pocketEntries(p).filter(e=>inMonth(e,k));
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Budgets · ${niceYM(k)}</h1><button class="btn sm pri" data-a="editBudget">+ Add</button></div>
 <div class="card" style="margin-top:10px">${list.length?list.map(b=>{const sp=sums(ent.filter(e=>e.cat===b.cat)).out;const pc=b.amount?sp/b.amount:0;return `<button style="display:block;width:100%;border:0;background:none;text-align:left;padding:6px 0" data-a="editBudget" data-id="${b.id}"><div class="row sm"><span class="grow">${catIcon(b.cat)} ${esc(catName(b.cat))}</span><b>${rm(sp)} / ${rm(b.amount)}</b></div><div class="bar" style="margin-top:4px"><i class="${pc>=1?'r':pc>=.8?'o':'g'}" style="width:${Math.min(100,pc*100)}%"></i></div><div class="xs mut">${pc>=1?'Over by '+rm(sp-b.amount):rm(b.amount-sp)+' left'}</div></button>`}).join(''):'<div class="empty">Set a monthly limit for categories like makan or shopping. You get a warning on Home at 80%.</div>'}</div>`};
ACT.editBudget=d=>{const b=d.id?get('budgets',d.id):{pocket:S.pocket};sheet(b.id?'Edit budget':'New budget',`<form id="f-bud"><input type="hidden" id="u-id" value="${b.id||''}">
 <label class="f" for="u-cat">Category</label><select class="inp" id="u-cat">${cats(b.pocket,'out').map(c=>opt(c.id,c.icon+' '+c.name,b.cat)).join('')}</select>
 <label class="f" for="u-amt">Monthly limit (RM)</label><input class="inp big" id="u-amt" inputmode="decimal" value="${esc(b.amount||'')}" required autofocus>
 <input type="hidden" id="u-pocket" value="${b.pocket}"><button class="btn pri full" style="margin-top:16px">Save</button>${b.id?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delBudget" data-id="${b.id}">Delete</button>`:''}</form>`)};
ACT.delBudget=async d=>{await del('budgets',d.id);closeSheet();render()};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-bud')return;ev.preventDefault();const id=$('#u-id').value;await save('budgets',{id:id||undefined,pocket:$('#u-pocket').value,cat:$('#u-cat').value,amount:r2(num($('#u-amt').value))});closeSheet();render()});

/* ---------- Overseas trips & currency exchange ---------- */
const CURS=[['THB','Thai baht','🇹🇭'],['SGD','Singapore dollar','🇸🇬'],['IDR','Indonesian rupiah','🇮🇩'],['JPY','Japanese yen','🇯🇵'],['KRW','Korean won','🇰🇷'],['CNY','Chinese yuan','🇨🇳'],['TWD','Taiwan dollar','🇹🇼'],['HKD','Hong Kong dollar','🇭🇰'],['VND','Vietnamese dong','🇻🇳'],['PHP','Philippine peso','🇵🇭'],['AUD','Australian dollar','🇦🇺'],['NZD','New Zealand dollar','🇳🇿'],['GBP','British pound','🇬🇧'],['EUR','Euro','🇪🇺'],['USD','US dollar','🇺🇸'],['SAR','Saudi riyal','🇸🇦'],['AED','UAE dirham','🇦🇪'],['INR','Indian rupee','🇮🇳'],['TRY','Turkish lira','🇹🇷'],['BND','Brunei dollar','🇧🇳']];
const curFlag=c=>(CURS.find(x=>x[0]===c)||[,,'🌍'])[2];
const fmtFx=n=>{n=+n||0;const a=Math.abs(n);return n.toLocaleString('en-MY',{minimumFractionDigits:a>=1000?0:2,maximumFractionDigits:a>=1000?0:2})};
const fmtRate=r=>{r=+r||0;return r>=100?r.toLocaleString('en-MY',{maximumFractionDigits:1}):r>=1?r.toFixed(4).replace(/0+$/,'').replace(/\.$/,''):r.toPrecision(4)};
const activeTrip=()=>{const id=prof().activeTrip;const t=id&&get('trips',id);return t&&!t.done?t:null};
function tripRate(t){const ex=(t.exchanges||[]);const myr=ex.reduce((s,x)=>s+num(x.myr),0),got=ex.reduce((s,x)=>s+num(x.got),0);return myr>0&&got>0?got/myr:num(t.planRate)||0}
const fxCurOf=e=>e.fx?e.fx.cur:((e.type||'out')==='out'&&!e.id&&activeTrip()&&!e.forceRM)?activeTrip().cur:'RM';
function fxTop(e){const t=e.fx?get('trips',e.fx.trip)||activeTrip():activeTrip();if(!t)return '';const cur=fxCurOf(e);
 return `<input type="hidden" id="e-cur" value="${cur==='RM'?'MYR':esc(t.cur)}"><input type="hidden" id="e-tripid" value="${t.id}"><label class="f">Currency</label><div class="seg" id="e-curseg"><button type="button" data-a="ecur" data-c="MYR" class="${cur==='RM'?'on':''}">RM</button><button type="button" data-a="ecur" data-c="${esc(t.cur)}" class="${cur!=='RM'?'on':''}">${curFlag(t.cur)} ${esc(t.cur)}</button></div>`}
function fxBottom(e){const t=e.fx?get('trips',e.fx.trip)||activeTrip():activeTrip();if(!t)return '';const r=tripRate(t);
 return `<div id="e-fx" class="${fxCurOf(e)==='RM'?'hidden':''}"><p class="sm mut" id="e-fxconv" style="margin:6px 0"></p>
 <label class="f" for="e-card">Paid by card? RM charged (optional)</label><input class="inp" id="e-card" inputmode="decimal" value="${e.fx&&e.fx.card?esc(e.fx.card):''}" placeholder="Leave empty to use your exchange rate${r?' (1 RM = '+fmtRate(r)+' '+esc(t.cur)+')':''}"></div>
 <label class="row sm" style="margin-top:10px;gap:8px"><input type="checkbox" id="e-trip" ${(e.id?e.trip===t.id:true)?'checked':''}> Part of ${esc(t.name)}</label>`}
function fxConvUi(){const el=$('#e-fxconv');if(!el)return;const t=get('trips',$('#e-tripid').value);const r=tripRate(t);const a=num($('#e-amt').value),card=num(($('#e-card')||{}).value);
 el.innerHTML=card?`≈ <b>${rm(card)}</b> charged to card (1 RM = ${fmtRate(a/card)} ${esc(t.cur)})`:r?`≈ <b>${rm(a/r)}</b> at your rate 1 RM = ${fmtRate(r)} ${esc(t.cur)}`:`Add a money change in the trip first so Duit Desk knows your rate.`}
document.addEventListener('input',e=>{if(e.target.id==='e-amt'||e.target.id==='e-card')fxConvUi()});
ACT.ecur=(d,el)=>{$$('#e-curseg button').forEach(b=>b.classList.remove('on'));el.classList.add('on');$('#e-cur').value=d.c;const fx=d.c!=='MYR';$('#e-fx').classList.toggle('hidden',!fx);$('#e-amtl').textContent='Amount ('+(fx?d.c:'RM')+')';fxConvUi()};
function fxRead(base){const c=$('#e-cur');const out={};const tb=$('#e-trip');if(tb)out.trip=tb.checked?$('#e-tripid').value:null;if(!c)return out;
 if(c.value==='MYR'){out.fx=null;if(!base.id)out.forceRM=true;return out}const t=get('trips',$('#e-tripid').value);const amt=num($('#e-amt').value),card=r2(num($('#e-card').value));const r=card?amt/card:tripRate(t);
 out.fx={cur:t.cur,amt,rate:r,trip:t.id,card:card||null};out.amount=r>0?r2(card||amt/r):'';out.trip=t.id;return out}
setTimeout(()=>{const o=new MutationObserver(()=>{if($('#e-fxconv')&&!$('#e-fxconv').dataset.done){$('#e-fxconv').dataset.done=1;fxConvUi()}});o.observe(document.body,{childList:true,subtree:true})},0);

/* market rate for comparison (free public rates; optional, fails quietly) */
let MKT=null;async function marketRates(){if(MKT)return MKT;try{const c=JSON.parse(localStorage.getItem('duit:mkt')||'null');if(c&&Date.now()-c.t<6*36e5)return MKT=c.r;
 const r=await fetch('https://open.er-api.com/v6/latest/MYR');const j=await r.json();if(j&&j.rates){localStorage.setItem('duit:mkt',JSON.stringify({t:Date.now(),r:j.rates}));return MKT=j.rates}}catch(e){}return null}

function tripStats(t){const ents=all('entries').filter(e=>e.trip===t.id&&e.type==='out');const fxE=ents.filter(e=>e.fx&&e.fx.cur===t.cur);
 const cashFx=fxE.filter(e=>!e.fx.card).reduce((s,e)=>s+num(e.fx.amt),0);const got=(t.exchanges||[]).reduce((s,x)=>s+num(x.got),0),myr=(t.exchanges||[]).reduce((s,x)=>s+num(x.myr),0);
 const spentRM=ents.reduce((s,e)=>s+num(e.amount),0);const byCat={};ents.forEach(e=>byCat[e.cat]=(byCat[e.cat]||0)+num(e.amount));
 return{ents,spentRM:r2(spentRM),spentFx:fxE.reduce((s,e)=>s+num(e.fx.amt),0),cashLeft:got-cashFx,got,myr,rate:tripRate(t),byCat:Object.entries(byCat).sort((a,b)=>b[1]-a[1])}}

VIEWS.trips=()=>{const list=all('trips').sort((a,b)=>(b.start||'').localeCompare(a.start||''));const act=activeTrip();
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Travel & currency</h1><button class="btn sm pri" data-a="newTrip">+ New trip</button></div>
 <p class="sm mut">Going overseas? Log each money change with the rate you got, then add spending in the local currency. Duit Desk turns it into RM using your real rate.</p>
 <div class="list">${list.length?list.map(t=>{const st=tripStats(t);return `<button class="li" data-a="nav" data-v="trip" data-id="${t.id}"><span class="ic">${curFlag(t.cur)}</span><span style="flex:1;min-width:0"><div class="t">${esc(t.name)} ${act&&act.id===t.id?'<span class="tag g">On now</span>':t.done?'<span class="tag gr">Done</span>':''}</div><div class="s">${esc(t.cur)} · ${t.start?nice(t.start):''}${t.end?' – '+nice(t.end):''}</div></span><span class="amt">${rm(st.spentRM)}</span></button>`}).join(''):'<div class="empty">No trips yet.</div>'}</div>
 <h2>Quick converter</h2><div class="card" id="qconv"></div>`};
AFTER.trips=()=>qconv();
async function qconv(){const el=$('#qconv');if(!el)return;const t=activeTrip();const cur=el.dataset.cur||(t?t.cur:'THB');const mk=await marketRates();const tr=t&&t.cur===cur?tripRate(t):0;const rate=tr||(mk&&mk[cur])||0;
 el.innerHTML=`<div class="row"><select class="inp" id="qc-cur" style="width:120px">${CURS.map(c=>opt(c[0],c[2]+' '+c[0],cur)).join('')}</select><span class="sm mut grow">${rate?'1 RM = '+fmtRate(rate)+' '+cur+(tr?' (your rate)':' (market today)'):'Rate not available offline'}</span></div>
 <div class="cols" style="margin-top:8px"><div><label class="f" for="qc-f">${cur}</label><input class="inp" id="qc-f" inputmode="decimal" placeholder="0"></div><div><label class="f" for="qc-r">RM</label><input class="inp" id="qc-r" inputmode="decimal" placeholder="0.00"></div></div>`;el.dataset.rate=rate}
document.addEventListener('input',e=>{const el=$('#qconv');if(!el)return;const r=+el.dataset.rate;if(!r)return;if(e.target.id==='qc-f')$('#qc-r').value=r2(num(e.target.value)/r)||'';if(e.target.id==='qc-r')$('#qc-f').value=fmtRate(num(e.target.value)*r).replace(/,/g,'')});
document.addEventListener('change',e=>{if(e.target.id==='qc-cur'){$('#qconv').dataset.cur=e.target.value;qconv()}});

ACT.newTrip=()=>tripSheet({cur:'THB',start:today()});
ACT.editTrip=d=>tripSheet({...get('trips',d.id)});
function tripSheet(t){sheet(t.id?'Edit trip':'New trip',`<form id="f-trip"><input type="hidden" id="t-id" value="${t.id||''}">
 <label class="f" for="t-name">Trip name</label><input class="inp" id="t-name" value="${esc(t.name||'')}" placeholder="e.g. Bangkok with family" required autofocus>
 <label class="f" for="t-cur">Currency there</label><select class="inp" id="t-cur">${CURS.map(c=>opt(c[0],c[2]+' '+c[0]+' · '+c[1],t.cur)).join('')}</select>
 <div class="cols"><div><label class="f" for="t-start">From</label><input class="inp" id="t-start" type="date" value="${esc(t.start||'')}"></div><div><label class="f" for="t-end">To</label><input class="inp" id="t-end" type="date" value="${esc(t.end||'')}"></div></div>
 <label class="f" for="t-bud">Trip budget in RM (optional)</label><input class="inp" id="t-bud" inputmode="decimal" value="${esc(t.budget||'')}">
 <label class="f" for="t-plan">Rate to use before you change money (optional)</label><input class="inp" id="t-plan" inputmode="decimal" value="${esc(t.planRate||'')}" placeholder="1 RM = ? (we fill in today's market rate)">
 <button class="btn pri full" style="margin-top:14px">${t.id?'Save':'Start trip'}</button>${t.id?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delTrip" data-id="${t.id}">Delete trip</button>`:''}</form>`);
 if(!t.planRate)marketRates().then(m=>{const i=$('#t-plan');if(m&&i&&!i.value)i.placeholder='1 RM = '+fmtRate(m[$('#t-cur').value])+' (market today)'})}
document.addEventListener('change',e=>{if(e.target.id==='t-cur'&&MKT){const i=$('#t-plan');if(i)i.placeholder='1 RM = '+fmtRate(MKT[e.target.value])+' (market today)'}});
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-trip')return;ev.preventDefault();const id=$('#t-id').value;const t=id?{...get('trips',id)}:{exchanges:[]};const cur=$('#t-cur').value;const mk=await marketRates();
 Object.assign(t,{name:$('#t-name').value.trim(),cur,start:$('#t-start').value,end:$('#t-end').value,budget:r2(num($('#t-bud').value)),planRate:num($('#t-plan').value)||(id?t.planRate:(mk&&mk[cur])||0)});
 const s=await save('trips',t);if(!id){const p={...prof(),activeTrip:s.id};await save('profile',p)}closeSheet();toast(id?'Saved.':'Trip started. Spending you add now can be in '+cur+'.');go('trip',s.id)});
ACT.delTrip=async d=>{if(!confirm('Delete this trip? Its spending stays in your records.'))return;await del('trips',d.id);if(prof().activeTrip===d.id)await save('profile',{...prof(),activeTrip:null});closeSheet();go('trips')};
ACT.endTrip=async d=>{const t={...get('trips',d.id),done:true};await save('trips',t);await save('profile',{...prof(),activeTrip:null});toast('Trip ended. Spending is back in RM.');render()};
ACT.resumeTrip=async d=>{const t={...get('trips',d.id),done:false};await save('trips',t);await save('profile',{...prof(),activeTrip:t.id});toast('Trip is on again.');render()};

VIEWS.trip=id=>{const t=get('trips',id);if(!t)return VIEWS.trips();const st=tripStats(t);const act=activeTrip();const on=act&&act.id===t.id;const ex=(t.exchanges||[]).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));const best=ex.reduce((m,x)=>num(x.got)/num(x.myr)>(m?num(m.got)/num(m.myr):0)?x:m,null);
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="trips">‹ Trips</button><h1 class="grow" style="margin:0 0 0 6px">${curFlag(t.cur)} ${esc(t.name)}</h1><button class="btn gh sm" data-a="editTrip" data-id="${t.id}">Edit</button></div>
 <div class="card hero" style="margin-top:10px"><div class="lbl">Spent on this trip</div><div class="big">${rm(st.spentRM)}</div>${t.budget?`<div class="bar" style="background:rgba(255,255,255,.25);margin:-4px 0 8px"><i style="background:${st.spentRM>t.budget?'#ffb4ad':'#F9C74F'};width:${Math.min(100,st.spentRM/t.budget*100)}%"></i></div><div class="lbl" style="margin:-4px 0 8px">Budget ${rm(t.budget)} · ${st.spentRM>t.budget?'over by '+rm(st.spentRM-t.budget):rm(t.budget-st.spentRM)+' left'}</div>`:''}
 <div class="cols"><div class="stat"><span class="xs">${esc(t.cur)} cash left</span><b>${fmtFx(st.cashLeft)}</b></div><div class="stat"><span class="xs">Your average rate</span><b>${st.rate?'1 RM = '+fmtRate(st.rate):'—'}</b></div></div></div>
 <div class="btns" style="margin-bottom:12px"><button class="btn y" style="flex:1" data-a="newExch" data-id="${t.id}">💱 I changed money</button>${on?`<button class="btn pri" style="flex:1" data-a="add" data-t="out">− Spend in ${esc(t.cur)}</button>`:''}</div>
 <h2>Money changes</h2>${ex.length?`<div class="list">${ex.map(x=>{const r=num(x.got)/num(x.myr);return `<button class="li" data-a="editExch" data-t="${t.id}" data-x="${x.id}"><span class="ic">💱</span><span style="flex:1;min-width:0"><div class="t">${rm(x.myr)} → ${esc(t.cur)} ${fmtFx(x.got)} ${best&&best.id===x.id&&ex.length>1?'<span class="tag g">Best rate</span>':''}</div><div class="s">${nice(x.date)}${x.where?' · '+esc(x.where):''}${x.mkt?' · market '+fmtRate(x.mkt)+(r<x.mkt?' ('+((1-r/x.mkt)*100).toFixed(1)+'% worse)':' (better)'):''}</div></span><span class="amt">${fmtRate(r)}</span></button>`}).join('')}</div>`:'<div class="card empty">Each time you change money (at a money changer, bank or ATM), log it here: RM paid and how much you got. Duit Desk works out your rate.</div>'}
 ${st.ents.length?`<h2>Spending by category</h2><div class="card">${st.byCat.map(([c,v])=>`<div class="row sm" style="margin:5px 0"><span class="grow">${catIcon(c)} ${esc(catName(c))}</span><b>${rm(v)}</b></div>`).join('')}</div>
 <h2>Trip spending</h2><div class="list">${st.ents.sort((a,b)=>(b.date+b.updated).localeCompare(a.date+a.updated)).map(entryRow).join('')}</div>`:''}
 <div class="btns" style="margin-top:8px">${on?`<button class="btn gh" style="flex:1" data-a="endTrip" data-id="${t.id}">End trip (back to RM)</button>`:`<button class="btn gh" style="flex:1" data-a="resumeTrip" data-id="${t.id}">Make this the current trip</button>`}<button class="btn gh" data-a="tripShare" data-id="${t.id}">📋 Copy summary</button></div>`};
ACT.newExch=d=>exchSheet(get('trips',d.id),{date:today()});
ACT.editExch=d=>{const t=get('trips',d.t);exchSheet(t,{...(t.exchanges||[]).find(x=>x.id===d.x)})};
function exchSheet(t,x){sheet(x.id?'Edit money change':'I changed money',`<form id="f-exch"><input type="hidden" id="x-t" value="${t.id}"><input type="hidden" id="x-id" value="${x.id||''}">
 <div class="cols"><div><label class="f" for="x-myr">RM paid</label><input class="inp big" id="x-myr" inputmode="decimal" value="${esc(x.myr||'')}" placeholder="0.00" autofocus required></div><div><label class="f" for="x-got">${esc(t.cur)} received</label><input class="inp big" id="x-got" inputmode="decimal" value="${esc(x.got||'')}" placeholder="0" required></div></div>
 <div class="res" id="x-rate">Enter both amounts to see your rate.</div>
 <div class="cols"><div><label class="f" for="x-date">Date</label><input class="inp" id="x-date" type="date" value="${esc(x.date||today())}"></div><div><label class="f" for="x-where">Where</label><input class="inp" id="x-where" value="${esc(x.where||'')}" placeholder="e.g. money changer KLCC"></div></div>
 <p class="xs mut">Changing money is not spending, so it doesn't count as money out. What you spend there does.</p>
 <button class="btn pri full" style="margin-top:12px">Save</button>${x.id?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delExch" data-t="${t.id}" data-x="${x.id}">Delete</button>`:''}</form>`);marketRates().then(()=>exchUi())}
function exchUi(){const el=$('#x-rate');if(!el)return;const t=get('trips',$('#x-t').value);const m=num($('#x-myr').value),g=num($('#x-got').value);if(!(m>0&&g>0)){el.textContent='Enter both amounts to see your rate.';return}const r=g/m;const mk=MKT&&MKT[t.cur];
 el.innerHTML=`<b>1 RM = ${fmtRate(r)} ${esc(t.cur)}</b> · 1 ${esc(t.cur)} = RM ${(1/r).toFixed(r>=100?6:4)}${mk?`<div class="sm" style="margin-top:4px">Market today: 1 RM = ${fmtRate(mk)}. ${r<mk?'You got '+((1-r/mk)*100).toFixed(1)+'% less, about '+rm(m-g/mk)+' in fees.':'Great rate, better than market!'}</div>`:''}`}
document.addEventListener('input',e=>{if(e.target.id==='x-myr'||e.target.id==='x-got')exchUi()});
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-exch')return;ev.preventDefault();const t=JSON.parse(JSON.stringify(get('trips',$('#x-t').value)));const id=$('#x-id').value;const m=r2(num($('#x-myr').value)),g=num($('#x-got').value);if(!(m>0&&g>0)){toast('Enter both amounts.');return}
 const x={id:id||rid(),myr:m,got:g,date:$('#x-date').value,where:$('#x-where').value.trim(),mkt:(MKT&&MKT[t.cur])||(id&&(t.exchanges.find(y=>y.id===id)||{}).mkt)||null};t.exchanges=(t.exchanges||[]).filter(y=>y.id!==id);t.exchanges.push(x);
 await save('trips',t);closeSheet();toast('Saved. Your rate: 1 RM = '+fmtRate(g/m)+' '+t.cur+'.');render()});
ACT.delExch=async d=>{const t=JSON.parse(JSON.stringify(get('trips',d.t)));t.exchanges=t.exchanges.filter(x=>x.id!==d.x);await save('trips',t);closeSheet();render()};
ACT.tripShare=d=>{const t=get('trips',d.id);const st=tripStats(t);const L=[t.name+' ('+t.cur+')','Spent: '+rm(st.spentRM)+(t.budget?' of '+rm(t.budget)+' budget':''),'Changed: '+rm(st.myr)+' → '+t.cur+' '+fmtFx(st.got)+(st.rate?' (avg 1 RM = '+fmtRate(st.rate)+')':''),t.cur+' cash left: '+fmtFx(st.cashLeft)];if(st.byCat.length){L.push('');st.byCat.forEach(([c,v])=>L.push('• '+catName(c)+': '+rm(v)))}L.push('','Tracked with Duit Desk');copyText(L.join('\n'))};

/* ---------- Quotes, invoices, receipts ---------- */
const KIND={quote:'Quote',invoice:'Invoice',receipt:'Receipt',delivery:'Delivery order',credit:'Credit note',po:'Purchase order'};const PFX={quote:'Q',invoice:'INV',receipt:'R',delivery:'DO',credit:'CN',po:'PO'};
const DICON={quote:'📝',invoice:'📄',receipt:'✅',delivery:'📦',credit:'↩️',po:'🛒'};const party=d=>get(d.kind==='po'?'suppliers':'customers',d.customer)||{};const KORDER=['quote','invoice','receipt','delivery','credit','po'];
function docTotals(d){const sub=r2((d.lines||[]).reduce((a,l)=>a+num(l.qty)*num(l.price),0));const disc=r2(d.discType==='pct'?sub*num(d.discount)/100:num(d.discount));const sst=r2((sub-disc)*num(d.sst)/100);const total=r2(sub-disc+sst);
 const paid=r2((d.payments||[]).reduce((a,p)=>a+num(p.amount),0));const credit=d.kind==='invoice'?r2(all('docs').filter(x=>x.kind==='credit'&&x.from===d.id).reduce((a,x)=>a+docTotals(x).total,0)):0;return{sub,disc,sst,total,paid,credit,bal:r2(total-paid-credit)}}
const STATUS={draft:['Draft','gr'],sent:['Sent','o'],accepted:['Accepted','g'],rejected:['Not taken','gr'],unpaid:['Unpaid','r'],partial:['Part paid','o'],paid:['Paid','g'],issued:['Issued','g'],delivered:['Delivered','g'],received:['Received','g'],refunded:['Refunded','g']};
function docRow(d){const t=docTotals(d);const st=STATUS[d.status]||['',''];let late='';if(d.kind==='invoice'&&(d.status==='unpaid'||d.status==='partial')&&d.due&&d.due<today())late=' · '+daysBetween(d.due,today())+' days late';
 return `<button class="li" data-a="nav" data-v="doc" data-id="${d.id}"><span class="ic">${DICON[d.kind]}</span><span style="flex:1;min-width:0"><div class="t">${esc(party(d).name||'No name')} · ${esc(d.no)}</div><div class="s"><span class="tag ${st[1]}">${st[0]}</span> ${nice(d.date)}${late}</div></span><span class="amt">${rm(d.kind==='invoice'&&d.status==='partial'?t.bal:t.total)}</span></button>`}
let docTab='quote';
VIEWS.docs=()=>{const list=all('docs').filter(d=>d.kind===docTab).sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no));
 const owed=all('docs').filter(d=>d.kind==='invoice'&&(d.status==='unpaid'||d.status==='partial')).reduce((s,d)=>s+docTotals(d).bal,0);
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Quotes & invoices</h1></div>
 ${owed?`<div class="card" style="margin-top:10px"><div class="xs mut">Customers owe you</div><b class="out" style="font-size:20px">${rm(owed)}</b></div>`:''}
 <div class="chips" style="margin:10px 0">${KORDER.map(k=>`<button class="chip${docTab===k?' on':''}" data-a="docTab" data-k="${k}">${DICON[k]} ${KIND[k]}s</button>`).join('')}</div>
 <div class="btns" style="margin-bottom:10px"><button class="btn gh sm" style="flex:1" data-a="stmtPick">📑 Customer statement</button><button class="btn gh sm" style="flex:1" data-a="nav" data-v="suppliers">🚚 Suppliers</button></div>
 <button class="btn pri full" style="margin-bottom:10px" data-a="newDoc" data-k="${docTab}">+ New ${KIND[docTab].toLowerCase()}</button>
 <div class="list">${list.length?list.map(docRow).join(''):`<div class="empty">No ${KIND[docTab].toLowerCase()}s yet.${({quote:' Make a quote, and when the customer says yes, turn it into an invoice with one tap.',delivery:' Make one from an invoice, or start a new one. The PDF has no prices and has a box for the customer to sign.',credit:' Make a credit note from an invoice when you give a discount after billing or take back goods. It lowers what the customer owes.',po:' Send a purchase order to your supplier. When the goods arrive, mark it received to add it to your costs.'})[docTab]||''}</div>`}</div>
 ${!prof().bizName?'<div class="banner">Add your business name, logo and bank details in <button class="btn sm" data-a="settings">Settings</button> so they show on your PDFs.</div>':''}`};
ACT.docTab=d=>{docTab=d.k;render()};
function nextNo(kind){const p=prof();const n=(p.next&&p.next[kind])||1;return PFX[kind]+'-'+String(n).padStart(4,'0')}
async function bumpNo(kind){const p={...prof()};p.next={...(p.next||{quote:1,invoice:1,receipt:1})};p.next[kind]=(p.next[kind]||1)+1;await save('profile',p)}
const NEWSTATUS={quote:'draft',invoice:'unpaid',receipt:'issued',delivery:'issued',credit:'issued',po:'sent'};
ACT.newDoc=d=>docSheet({kind:d.k,date:today(),lines:[{desc:'',qty:1,price:''}],sst:0,discount:'',discType:'amt',status:NEWSTATUS[d.k]});
function docSheet(d){const isNew=!d.id;const k=d.kind;if(!(d.lines&&d.lines.length))d.lines=[{desc:'',qty:1,price:''}];
 sheet((isNew?'New ':'Edit ')+KIND[k].toLowerCase(),`<form id="f-doc"><input type="hidden" id="d-id" value="${d.id||''}"><input type="hidden" id="d-kind" value="${k}"><input type="hidden" id="d-from" value="${esc(d.from||'')}">
 <div class="row"><div class="grow"><label class="f" for="d-cust">${k==='po'?'Supplier':'Customer'}</label><select class="inp" id="d-cust" required><option value="">Choose…</option>${all(k==='po'?'suppliers':'customers').sort((a,b)=>a.name.localeCompare(b.name)).map(c=>opt(c.id,c.name,d.customer)).join('')}</select></div><button type="button" class="btn sm" style="margin-top:26px" data-a="docNewCust">+ New</button></div>
 <div class="cols"><div><label class="f" for="d-date">Date</label><input class="inp" id="d-date" type="date" value="${esc(d.date)}"></div>
 ${['receipt','delivery','credit'].includes(k)?'':`<div><label class="f" for="d-due">${k==='quote'?'Valid until':k==='po'?'Deliver by':'Payment due'}</label><input class="inp" id="d-due" type="date" value="${esc(d.due||iso(new Date(Date.now()+(k==='quote'?14:7)*864e5)))}"></div>`}</div>
 <label class="f">Items</label><div id="d-lines">${(d.lines||[]).map(lineHtml).join('')}</div>
 <div class="btns"><button type="button" class="btn sm" data-a="docLine">+ Line</button>${all('items').length?`<select class="inp" style="flex:1;padding:7px" id="d-pick"><option value="">+ From products…</option>${all('items').sort((a,b)=>a.name.localeCompare(b.name)).map(i=>opt(i.id,i.name+' · '+rm(i.price),'')).join('')}</select>`:''}</div>
 <div class="cols"><div><label class="f" for="d-disc">Discount</label><div class="row"><input class="inp" id="d-disc" inputmode="decimal" value="${esc(d.discount||'')}" placeholder="0"><select class="inp" id="d-dtype" style="width:80px">${opt('amt','RM',d.discType)}${opt('pct','%',d.discType)}</select></div></div>
 <div><label class="f" for="d-sst">SST</label><select class="inp" id="d-sst">${opt(0,'No SST',d.sst)}${opt(6,'6%',d.sst)}${opt(8,'8%',d.sst)}</select></div></div>
 <label class="f" for="d-notes">Notes on the ${KIND[k].toLowerCase()}</label><textarea class="inp" id="d-notes" placeholder="${k==='quote'?'e.g. 50% deposit to confirm. Price includes delivery in Klang Valley.':'e.g. Thank you for your order!'}">${esc(d.notes||'')}</textarea>
 <div class="res" id="d-tot"></div>
 <button class="btn pri full" style="margin-top:14px">Save ${KIND[k].toLowerCase()}</button></form>`);docTotUi()}
const lineHtml=l=>`<div class="ln d-line"><input class="inp" data-dl="desc" value="${esc(l.desc)}" placeholder="Description"><div class="row" style="margin-top:6px"><input class="inp" data-dl="qty" inputmode="decimal" value="${esc(l.qty)}" placeholder="Qty" style="width:70px"><span class="mut">×</span><input class="inp grow" data-dl="price" inputmode="decimal" value="${esc(l.price)}" placeholder="Price RM"><input type="hidden" data-dl="cost" value="${esc(l.cost||'')}"><button type="button" class="x" data-a="docDelLine" aria-label="Remove line">✕</button></div></div>`;
function readDocForm(){const id=$('#d-id').value;const base=id?JSON.parse(JSON.stringify(get('docs',id))):{};
 const lines=$$('.d-line').map(r=>({desc:r.querySelector('[data-dl=desc]').value.trim(),qty:num(r.querySelector('[data-dl=qty]').value)||0,price:r2(num(r.querySelector('[data-dl=price]').value)),cost:num(r.querySelector('[data-dl=cost]').value)||0})).filter(l=>l.desc||l.price);
 return Object.assign(base,{id:id||undefined,kind:$('#d-kind').value,customer:$('#d-cust').value,from:$('#d-from').value||base.from||'',date:$('#d-date').value,due:$('#d-due')?$('#d-due').value:'',lines,discount:$('#d-disc').value,discType:$('#d-dtype').value,sst:+$('#d-sst').value,notes:$('#d-notes').value.trim()})}
function docTotUi(){const el=$('#d-tot');if(!el)return;const t=docTotals(readDocForm());el.innerHTML=`<div class="row sm"><span class="grow">Subtotal</span>${rm(t.sub)}</div>${t.disc?`<div class="row sm"><span class="grow">Discount</span>−${rm(t.disc)}</div>`:''}${t.sst?`<div class="row sm"><span class="grow">SST</span>${rm(t.sst)}</div>`:''}<div class="row"><b class="grow">Total</b><b class="big" style="font-size:20px">${rm(t.total)}</b></div>`}
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#f-doc'))docTotUi()});
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#f-doc'))docTotUi();if(e.target.id==='d-pick'&&e.target.value){const i=get('items',e.target.value);const rows=$$('.d-line');const blank=rows.find(r=>!r.querySelector('[data-dl=desc]').value&&!r.querySelector('[data-dl=price]').value);
 const h=lineHtml({desc:i.name,qty:1,price:i.price,cost:i.cost});if(blank)blank.outerHTML=h;else $('#d-lines').insertAdjacentHTML('beforeend',h);e.target.value='';docTotUi()}});
ACT.docLine=()=>{$('#d-lines').insertAdjacentHTML('beforeend',lineHtml({desc:'',qty:1,price:''}));const l=$$('.d-line [data-dl=desc]');l[l.length-1].focus()};
ACT.docDelLine=(d,el)=>{el.closest('.d-line').remove();docTotUi()};
ACT.docNewCust=()=>{const draft=readDocForm();(draft.kind==='po'?suppSheet:custSheet)({},c=>{draft.customer=c.id;docSheet(draft)})};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-doc')return;ev.preventDefault();const d=readDocForm();if(!d.customer){toast('Choose a customer.');return}if(!d.lines.length){toast('Add at least one item.');return}
 const isNew=!d.id;if(isNew){d.no=nextNo(d.kind);d.status=NEWSTATUS[d.kind];d.payments=[]}
 const saved=await save('docs',d);if(isNew)await bumpNo(d.kind);if(d.kind==='credit'&&d.from)await invoiceRestatus(d.from);closeSheet();toast(KIND[d.kind]+' '+saved.no+' saved.');go('doc',saved.id)});

VIEWS.doc=id=>{const d=get('docs',id);if(!d)return VIEWS.docs();const t=docTotals(d);const c=party(d);const st=STATUS[d.status]||['',''];const src=d.from?get('docs',d.from):null;const kids=all('docs').filter(x=>x.from===d.id);
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="docs">‹ All</button><h1 class="grow" style="margin:0 0 0 6px">${KIND[d.kind]} ${esc(d.no)}</h1><span class="tag ${st[1]}">${st[0]}</span></div>
 <div class="card" style="margin-top:10px"><div class="row"><div class="grow"><b>${esc(c.name||'')}</b><div class="xs mut">${esc(c.phone||'')}</div></div><div class="r xs mut">${nice(d.date)}${d.due?'<br>'+(d.kind==='quote'?'Valid until ':'Due ')+nice(d.due):''}</div></div>
 <table class="t" style="margin-top:8px"><tbody>${d.lines.map(l=>`<tr><td>${esc(l.desc)}<div class="xs mut">${esc(l.qty)} × ${rm(l.price)}</div></td><td class="r">${rm(num(l.qty)*num(l.price))}</td></tr>`).join('')}
 <tr><td class="mut">Subtotal</td><td class="r">${rm(t.sub)}</td></tr>${t.disc?`<tr><td class="mut">Discount</td><td class="r">−${rm(t.disc)}</td></tr>`:''}${t.sst?`<tr><td class="mut">SST ${d.sst}%</td><td class="r">${rm(t.sst)}</td></tr>`:''}
 <tr><td><b>Total</b></td><td class="r"><b>${rm(t.total)}</b></td></tr>${d.kind==='invoice'&&(t.paid||t.credit)?`${t.paid?`<tr><td class="mut">Paid</td><td class="r in">${rm(t.paid)}</td></tr>`:''}${t.credit?`<tr><td class="mut">Credit notes</td><td class="r in">−${rm(t.credit)}</td></tr>`:''}<tr><td><b>Balance</b></td><td class="r"><b>${rm(t.bal)}</b></td></tr>`:''}</tbody></table>
 ${d.notes?`<p class="sm mut">${esc(d.notes)}</p>`:''}</div>
 ${d.kind==='invoice'&&(d.payments||[]).length?`<h3>Payments</h3><div class="list">${d.payments.map(p=>`<div class="li"><span class="ic">💵</span><span style="flex:1">${nice(p.date)} · ${esc(acctName(p.acct))}</span><span class="amt in">${rm(p.amount)}</span></div>`).join('')}</div>`:''}
 <div class="btns" style="margin-bottom:8px"><button class="btn pri" style="flex:1" data-a="docPdf" data-id="${d.id}">📄 PDF</button><button class="btn" style="flex:1;background:#25D366;color:#fff" data-a="docWa" data-id="${d.id}">WhatsApp</button><button class="btn gh" data-a="editDoc" data-id="${d.id}">Edit</button></div>
 ${d.kind==='quote'?`<div class="btns" style="margin-bottom:8px">${d.status!=='accepted'?`<button class="btn y" style="flex:1" data-a="toInvoice" data-id="${d.id}">✓ Customer said yes → make invoice</button>`:''}${d.status==='draft'?`<button class="btn gh" data-a="docStatus" data-id="${d.id}" data-s="sent">Mark sent</button>`:''}${d.status!=='rejected'&&d.status!=='accepted'?`<button class="btn gh" data-a="docStatus" data-id="${d.id}" data-s="rejected">Not taken</button>`:''}</div>`:''}
 ${d.kind==='invoice'&&d.status!=='paid'?`<div class="btns" style="margin-bottom:8px"><button class="btn y" style="flex:1" data-a="docPay" data-id="${d.id}">💵 Record payment</button>${c.phone?`<button class="btn gh" data-a="docRemind" data-id="${d.id}">Send reminder</button>`:''}</div>`:''}
 ${d.kind==='invoice'?`<div class="btns" style="margin-bottom:8px"><button class="btn gh" style="flex:1" data-a="toDelivery" data-id="${d.id}">📦 Delivery order</button><button class="btn gh" style="flex:1" data-a="toCredit" data-id="${d.id}">↩️ Credit note</button></div>`:''}
 ${d.kind==='delivery'&&d.status!=='delivered'?`<button class="btn y full" style="margin-bottom:8px" data-a="docStatus" data-id="${d.id}" data-s="delivered">✓ Mark delivered</button>`:''}
 ${d.kind==='po'&&d.status!=='received'?`<button class="btn y full" style="margin-bottom:8px" data-a="poReceived" data-id="${d.id}">✓ Goods received → add to costs</button>`:''}
 ${d.kind==='credit'&&d.status!=='refunded'?`<button class="btn gh full" style="margin-bottom:8px" data-a="cnRefund" data-id="${d.id}">💸 I refunded this money to the customer</button>`:''}
 ${d.kind==='invoice'&&d.status==='paid'&&!kids.some(k=>k.kind==='receipt')?`<button class="btn y full" style="margin-bottom:8px" data-a="toReceipt" data-id="${d.id}">✅ Make receipt</button>`:''}
 ${src?`<p class="sm">Made from <button class="btn sm gh" data-a="nav" data-v="doc" data-id="${src.id}">${KIND[src.kind]} ${esc(src.no)}</button></p>`:''}${kids.map(k=>`<p class="sm">Turned into <button class="btn sm gh" data-a="nav" data-v="doc" data-id="${k.id}">${KIND[k.kind]} ${esc(k.no)}</button></p>`).join('')}
 <button class="btn red full" style="margin-top:10px" data-a="delDoc" data-id="${d.id}">Delete</button>`};
ACT.editDoc=d=>docSheet(JSON.parse(JSON.stringify(get('docs',d.id))));
ACT.docStatus=async d=>{const x={...get('docs',d.id),status:d.s};await save('docs',x);render()};
ACT.delDoc=async d=>{const x=get('docs',d.id);if(x.kind==='credit'&&x.from){const f=x.from;setTimeout(()=>invoiceRestatus(f),50)}if(!confirm('Delete '+KIND[x.kind].toLowerCase()+' '+x.no+'?'+((x.payments||[]).length?' Its payments stay in your money records.':'')))return;await del('docs',d.id);docTab=x.kind;go('docs')};
async function convert(src,kind){const d={kind,customer:src.customer,date:today(),lines:JSON.parse(JSON.stringify(src.lines)),discount:src.discount,discType:src.discType,sst:src.sst,notes:kind==='invoice'?'':kind==='delivery'?'Please check the items when you receive them.':'Thank you for your payment.',from:src.id,no:nextNo(kind),status:NEWSTATUS[kind],payments:[]};
 if(kind==='invoice')d.due=iso(new Date(Date.now()+7*864e5));if(kind==='receipt'){d.paidTotal=docTotals(src).paid}const s=await save('docs',d);await bumpNo(kind);return s}
ACT.toInvoice=async d=>{const q={...get('docs',d.id),status:'accepted'};await save('docs',q);const inv=await convert(q,'invoice');toast('Invoice '+inv.no+' made.');go('doc',inv.id)};
ACT.toReceipt=async d=>{const r=await convert(get('docs',d.id),'receipt');toast('Receipt '+r.no+' made.');go('doc',r.id)};
ACT.docPay=d=>{const x=get('docs',d.id);const t=docTotals(x);sheet('Record payment · '+x.no,`<form id="f-dpay"><input type="hidden" id="dp-id" value="${x.id}">
 <p class="sm mut" style="margin-top:0">Balance ${rm(t.bal)}. For a deposit, enter only the deposit amount. This also adds the money to your business sales.</p>
 <label class="f" for="dp-amt">Amount received (RM)</label><input class="inp big" id="dp-amt" inputmode="decimal" value="${t.bal}" autofocus required>
 <div class="cols"><div><label class="f" for="dp-date">Date</label><input class="inp" id="dp-date" type="date" value="${today()}"></div><div><label class="f" for="dp-acct">Paid into</label><select class="inp" id="dp-acct">${accts().map(a=>opt(a.id,a.name,(accts().find(a=>/bank/i.test(a.name))||{}).id)).join('')}</select></div></div>
 <button class="btn pri full" style="margin-top:16px">Save payment</button></form>`)};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-dpay')return;ev.preventDefault();const x=JSON.parse(JSON.stringify(get('docs',$('#dp-id').value)));const a=r2(num($('#dp-amt').value));if(!(a>0)){toast('Enter an amount.');return}
 const cs=cats('business','in');const e={id:rid(),pocket:'business',type:'in',amount:a,cat:(cs.find(c=>c.name==='Sales')||cs[0]||{}).id,date:$('#dp-date').value,acct:$('#dp-acct').value,note:'Payment for '+x.no,customer:x.customer,doc:x.id};
 x.payments=[...(x.payments||[]),{date:e.date,amount:a,acct:e.acct,entry:e.id}];const t=docTotals(x);x.status=t.bal<=0.004?'paid':'partial';
 await saveMany([['entries',e],['docs',x]]);closeSheet();toast(x.status==='paid'?'Fully paid. You can now make a receipt.':'Payment saved. Balance '+rm(t.bal)+'.');render()});
function docText(d){const t=docTotals(d);const p=prof();const c=party(d);const L=[`Hi ${c.name||''},`,'',`${KIND[d.kind]} ${d.no}${p.bizName?' from '+p.bizName:''}:`];if(d.kind==='delivery'){d.lines.forEach(l=>L.push(`• ${l.desc} x${l.qty}`));L.push('','Please check the items when you receive them.');if(d.notes)L.push(d.notes);L.push('','Thank you!'+(p.ownerName?' – '+p.ownerName:''));return L.join('\n')}
 d.lines.forEach(l=>L.push(`• ${l.desc} ${num(l.qty)!==1?'x'+l.qty+' ':''}${rm(num(l.qty)*num(l.price))}`));if(t.disc)L.push('Discount −'+rm(t.disc));if(t.sst)L.push('SST '+d.sst+'% '+rm(t.sst));L.push('*Total '+rm(t.total)+'*');
 if(d.kind==='invoice'){if(t.paid)L.push('Paid '+rm(t.paid)+', balance *'+rm(t.bal)+'*');if(d.due)L.push('Please pay by '+nice(d.due)+'.');if(p.bank)L.push('','Payment details:',p.bank)}
 if(d.kind==='quote'&&d.due)L.push('Valid until '+nice(d.due)+'.');if(d.kind==='po'&&d.due)L.push('Please deliver by '+nice(d.due)+'.');if(d.kind==='credit'){const f=get('docs',d.from);if(f)L.push('This credit is for invoice '+f.no+'.')}if(d.kind==='receipt')L.push('Received with thanks.');if(d.notes)L.push('',d.notes);L.push('','Thank you!'+(p.ownerName?' – '+p.ownerName:''));return L.join('\n')}
ACT.docWa=async d=>{const x=get('docs',d.id);const c=party(x);const text=docText(x);
 try{const blob=await docPdf(x);const ok=await shareFile(x.no+'.pdf',blob,text);if(ok){if(x.kind==='quote'&&x.status==='draft')await save('docs',{...x,status:'sent'});render();return}}catch(e){}
 window.open(c.phone?wa(c.phone,text):'https://wa.me/?text='+encodeURIComponent(text),'_blank');if(x.kind==='quote'&&x.status==='draft'){await save('docs',{...x,status:'sent'});render()}toast('PDF downloaded. Attach it in WhatsApp if you want.')};
ACT.docRemind=d=>{const x=get('docs',d.id);const c=party(x);const t=docTotals(x);const p=prof();
 const text=`Hi ${c.name}, a friendly reminder that invoice ${x.no} (${rm(t.bal)}) ${x.due&&x.due<today()?'was due on '+nice(x.due):'is due on '+nice(x.due)}.${p.bank?'\n\nPayment details:\n'+p.bank:''}\n\nThank you!${p.ownerName?' – '+p.ownerName:''}`;window.open(wa(c.phone,text),'_blank')};
ACT.docPdf=async d=>{const x=get('docs',d.id);try{const b=await docPdf(x);download(x.no+'.pdf',b)}catch(e){toast('Could not make the PDF. Check your internet and try again.')}};
async function docPdf(d){if(!window.jspdf)throw new Error('pdf');const{jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4'});const p=prof();const c=party(d);const t=docTotals(d);const noPrice=d.kind==='delivery';
 const W=210,M=16;let y=18;const blue=[0,119,182];
 if(p.logo){try{pdf.addImage(p.logo,'JPEG',M,y-4,22,22)}catch(e){}}const lx=p.logo?M+26:M;
 pdf.setFont('helvetica','bold');pdf.setFontSize(15);pdf.text(p.bizName||p.ownerName||'My business',lx,y+2);pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.setTextColor(90);
 const info=[p.ssm?'SSM '+p.ssm:'',p.address,[p.phone,p.email].filter(Boolean).join(' · '),p.sstNo?'SST No. '+p.sstNo:''].filter(Boolean).join('\n');pdf.text(pdf.splitTextToSize(info,95),lx,y+8);
 pdf.setTextColor(...blue);pdf.setFont('helvetica','bold');pdf.setFontSize(22);pdf.text(KIND[d.kind].toUpperCase(),W-M,y+3,{align:'right'});pdf.setFontSize(10);pdf.setTextColor(40);
 pdf.text(d.no,W-M,y+10,{align:'right'});pdf.setFont('helvetica','normal');pdf.text('Date: '+nice(d.date),W-M,y+15,{align:'right'});if(d.due&&d.kind!=='receipt')pdf.text((d.kind==='quote'?'Valid until: ':'Due: ')+nice(d.due),W-M,y+20,{align:'right'});
 y=52;pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.setTextColor(120);pdf.text(({receipt:'RECEIVED FROM',quote:'QUOTE FOR',delivery:'DELIVER TO',credit:'CREDIT TO',po:'SUPPLIER'})[d.kind]||'BILL TO',M,y);if(d.kind==='credit'||d.kind==='delivery'){const f=get('docs',d.from);if(f){pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.text('For '+KIND[f.kind].toLowerCase()+' '+f.no,W-M,y+6,{align:'right'});pdf.setFont('helvetica','bold')}}pdf.setTextColor(20);pdf.setFontSize(11);pdf.text(c.name||'',M,y+6);pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.text(pdf.splitTextToSize([c.address,c.phone,c.email].filter(Boolean).join('\n'),100),M,y+11);
 y=78;pdf.setFillColor(...blue);pdf.rect(M,y,W-2*M,8,'F');pdf.setTextColor(255);pdf.setFont('helvetica','bold');pdf.text('Description',M+2,y+5.5);if(noPrice){pdf.text('Qty',W-M-2,y+5.5,{align:'right'})}else{pdf.text('Qty',128,y+5.5,{align:'right'});pdf.text('Price (RM)',158,y+5.5,{align:'right'});pdf.text('Amount (RM)',W-M-2,y+5.5,{align:'right'})}
 y+=13;pdf.setTextColor(20);pdf.setFont('helvetica','normal');
 d.lines.forEach(l=>{const lines=pdf.splitTextToSize(l.desc||'',95);if(y+lines.length*5>265){pdf.addPage();y=20}pdf.text(lines,M+2,y);if(noPrice)pdf.text(String(l.qty),W-M-2,y,{align:'right'});else{pdf.text(String(l.qty),128,y,{align:'right'});pdf.text(fmt(l.price),158,y,{align:'right'});pdf.text(fmt(num(l.qty)*num(l.price)),W-M-2,y,{align:'right'})}y+=lines.length*5+2;pdf.setDrawColor(230);pdf.line(M,y-3,W-M,y-3)});
 y+=3;const tr=(l,v,b)=>{pdf.setFont('helvetica',b?'bold':'normal');pdf.setFontSize(b?11:10);pdf.text(l,150,y,{align:'right'});pdf.text(v,W-M-2,y,{align:'right'});y+=b?7:6};
 if(noPrice){y+=4;pdf.setDrawColor(150);pdf.rect(M,y,80,28);pdf.rect(W-M-80,y,80,28);pdf.setFontSize(8);pdf.setTextColor(110);pdf.text('Delivered by (name, signature, date)',M+2,y+25);pdf.text('Received in good order by (name, signature, date)',W-M-78,y+25);pdf.setTextColor(20);y+=36}else{
 tr('Subtotal',fmt(t.sub));if(t.disc)tr('Discount','-'+fmt(t.disc));if(t.sst)tr('SST '+d.sst+'%',fmt(t.sst));tr(d.kind==='credit'?'CREDIT (RM)':'TOTAL (RM)',fmt(t.total),1);
 if(d.kind==='invoice'&&(t.paid||t.credit)){if(t.paid)tr('Paid',fmt(t.paid));if(t.credit)tr('Credit notes','-'+fmt(t.credit));tr('BALANCE (RM)',fmt(t.bal),1)}}if(d.kind==='receipt'){tr('Amount received',fmt(d.paidTotal||t.total),1)}
 y+=4;pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.setTextColor(60);
 if(d.notes){pdf.setFont('helvetica','bold');pdf.text('Notes',M,y);pdf.setFont('helvetica','normal');const n=pdf.splitTextToSize(d.notes,W-2*M);pdf.text(n,M,y+5);y+=6+n.length*4.5}
 if(p.bank&&(d.kind==='invoice'||d.kind==='quote')){pdf.setFont('helvetica','bold');pdf.text('Payment details',M,y+2);pdf.setFont('helvetica','normal');const n=pdf.splitTextToSize(p.bank,W-2*M);pdf.text(n,M,y+7)}
 pdf.setFontSize(8);pdf.setTextColor(150);pdf.text(d.kind==='receipt'?'This is a computer-generated receipt.':'Thank you for your business.',M,287);pdf.text('Made with Duit Desk · kerjasenang.github.io',W-M,287,{align:'right'});
 return pdf.output('blob')}

/* ---------- more business documents: delivery orders, credit notes, purchase orders, statements ---------- */
async function invoiceRestatus(id){const inv=get('docs',id);if(!inv||inv.kind!=='invoice')return;const t=docTotals(inv);const s=t.bal<=0.004?'paid':(t.paid||t.credit)?'partial':'unpaid';if(s!==inv.status)await save('docs',{...inv,status:s})}
ACT.toDelivery=async d=>{const r=await convert(get('docs',d.id),'delivery');toast('Delivery order '+r.no+' made.');go('doc',r.id)};
ACT.toCredit=d=>{const inv=get('docs',d.id);const t=docTotals(inv);docSheet({kind:'credit',from:inv.id,customer:inv.customer,date:today(),lines:[{desc:'Credit for invoice '+inv.no,qty:1,price:''}],sst:inv.sst,discount:'',discType:'amt',notes:'Reason: ',status:'issued'});toast('Enter the amount to credit (balance '+rm(t.bal)+').')};
ACT.poReceived=d=>{const x=get('docs',d.id);const t=docTotals(x);const cs=cats('business','out');
 sheet('Goods received · '+x.no,`<form id="f-por"><input type="hidden" id="pr-id" value="${x.id}"><p class="sm mut" style="margin-top:0">This marks the purchase order received and adds the cost to your business spending.</p>
 <label class="f" for="pr-amt">Amount paid or owed to supplier (RM)</label><input class="inp big" id="pr-amt" inputmode="decimal" value="${t.total}" required>
 <div class="cols"><div><label class="f" for="pr-cat">Category</label><select class="inp" id="pr-cat">${cs.map(c=>opt(c.id,c.icon+' '+c.name,(cs.find(c=>/stock/i.test(c.name))||{}).id)).join('')}</select></div><div><label class="f" for="pr-acct">Paid from</label><select class="inp" id="pr-acct">${accts().map(a=>opt(a.id,a.name,'')).join('')}</select></div></div>
 <label class="f" for="pr-date">Date</label><input class="inp" id="pr-date" type="date" value="${today()}">
 <label class="row sm" style="margin-top:10px;gap:8px"><input type="checkbox" id="pr-skip"> Just mark received, don't add a cost yet</label>
 <button class="btn pri full" style="margin-top:14px">Save</button></form>`)};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-por')return;ev.preventDefault();const x={...get('docs',$('#pr-id').value),status:'received'};const list=[['docs',x]];
 if(!$('#pr-skip').checked){const a=r2(num($('#pr-amt').value));if(a>0){const e={id:rid(),pocket:'business',type:'out',amount:a,cat:$('#pr-cat').value,date:$('#pr-date').value,acct:$('#pr-acct').value,note:x.no+' · '+(party(x).name||'supplier'),doc:x.id};x.entry=e.id;list.push(['entries',e])}}
 await saveMany(list);closeSheet();toast('Marked received.');render()});
ACT.cnRefund=d=>{const x=get('docs',d.id);const t=docTotals(x);
 sheet('Refund · '+x.no,`<form id="f-ref"><input type="hidden" id="rf-id" value="${x.id}"><p class="sm mut" style="margin-top:0">Record money you paid back to the customer. It is taken off your business income.</p>
 <label class="f" for="rf-amt">Refund amount (RM)</label><input class="inp big" id="rf-amt" inputmode="decimal" value="${t.total}" required>
 <div class="cols"><div><label class="f" for="rf-date">Date</label><input class="inp" id="rf-date" type="date" value="${today()}"></div><div><label class="f" for="rf-acct">Paid from</label><select class="inp" id="rf-acct">${accts().map(a=>opt(a.id,a.name,'')).join('')}</select></div></div>
 <button class="btn pri full" style="margin-top:14px">Save refund</button></form>`)};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-ref')return;ev.preventDefault();const x={...get('docs',$('#rf-id').value),status:'refunded'};const a=r2(num($('#rf-amt').value));if(!(a>0)){toast('Enter an amount.');return}
 let c=all('categories').find(c=>c.pocket==='business'&&c.type==='out'&&c.name==='Refunds to customers');const list=[];if(!c){c={id:rid(),pocket:'business',type:'out',name:'Refunds to customers',icon:'💸',ord:50};list.push(['categories',c])}
 const e={id:rid(),pocket:'business',type:'out',amount:a,cat:c.id,date:$('#rf-date').value,acct:$('#rf-acct').value,note:'Refund '+x.no,customer:x.customer,doc:x.id};x.entry=e.id;list.push(['entries',e],['docs',x]);await saveMany(list);closeSheet();toast('Refund recorded.');render()});

/* suppliers */
VIEWS.suppliers=()=>{const list=all('suppliers').sort((a,b)=>a.name.localeCompare(b.name));const spent=id=>all('docs').filter(d=>d.kind==='po'&&d.customer===id).reduce((s,d)=>s+docTotals(d).total,0);
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Suppliers</h1><button class="btn sm pri" data-a="editSupp">+ Add</button></div>
 <div class="list" style="margin-top:10px">${list.length?list.map(c=>`<button class="li" data-a="editSupp" data-id="${c.id}"><span class="ic">🚚</span><span style="flex:1;min-width:0"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.phone||'No phone')}</div></span><span class="amt">${rm(spent(c.id))}</span></button>`).join(''):'<div class="empty">Add the shops and wholesalers you buy from, so you can send them purchase orders.</div>'}</div>
 <button class="btn gh full" data-a="newPo">🛒 New purchase order</button>`};
ACT.newPo=()=>{docTab='po';ACT.newDoc({k:'po'})};
let suppAfter=null;
function suppSheet(c,after){sheet(c.id?'Edit supplier':'New supplier',`<form id="f-supp"><input type="hidden" id="sp2-id" value="${c.id||''}">
 <label class="f" for="sp2-name">Name</label><input class="inp" id="sp2-name" value="${esc(c.name||'')}" required autofocus>
 <label class="f" for="sp2-phone">Phone (WhatsApp)</label><input class="inp" id="sp2-phone" type="tel" value="${esc(c.phone||'')}">
 <label class="f" for="sp2-email">Email</label><input class="inp" id="sp2-email" type="email" value="${esc(c.email||'')}">
 <label class="f" for="sp2-addr">Address</label><textarea class="inp" id="sp2-addr">${esc(c.address||'')}</textarea>
 <button class="btn pri full" style="margin-top:14px">Save</button>${c.id?`<div class="btns" style="margin-top:8px">${c.phone?`<a class="btn" style="flex:1;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="${wa(c.phone,'Hi ')}">WhatsApp</a>`:''}<button type="button" class="btn red" data-a="delSupp" data-id="${c.id}">Delete</button></div>`:''}</form>`);suppAfter=after||null}
ACT.editSupp=d=>suppSheet(d.id?{...get('suppliers',d.id)}:{});
ACT.delSupp=async d=>{if(!confirm('Delete this supplier?'))return;await del('suppliers',d.id);closeSheet();render()};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-supp')return;ev.preventDefault();const id=$('#sp2-id').value;const c=await save('suppliers',{...(id?get('suppliers',id):{}),id:id||undefined,name:$('#sp2-name').value.trim(),phone:$('#sp2-phone').value.trim(),email:$('#sp2-email').value.trim(),address:$('#sp2-addr').value.trim()});
 closeSheet();const cb=suppAfter;suppAfter=null;if(cb)cb(c);else render()});

/* statement of account */
let STM={from:''};
function stmtRows(cid){const rows=[];all('docs').filter(d=>d.customer===cid).forEach(d=>{if(d.kind==='invoice'){rows.push({date:d.date,desc:'Invoice '+d.no,dr:docTotals(d).total,cr:0,doc:d.id});(d.payments||[]).forEach(p=>rows.push({date:p.date,desc:'Payment for '+d.no,dr:0,cr:num(p.amount),doc:d.id}))}
  if(d.kind==='credit')rows.push({date:d.date,desc:'Credit note '+d.no,dr:0,cr:docTotals(d).total,doc:d.id});if(d.kind==='credit'&&d.status==='refunded'){const e=get('entries',d.entry);if(e)rows.push({date:e.date,desc:'Refund paid '+d.no,dr:num(e.amount),cr:0,doc:d.id})}});
 rows.sort((a,b)=>a.date.localeCompare(b.date)||(b.dr-a.dr));let bal=0,open=0;const out=[];rows.forEach(r=>{bal=r2(bal+r.dr-r.cr);if(STM.from&&r.date<STM.from){open=bal;return}out.push({...r,bal})});
 const age={cur:0,d30:0,d60:0,d90:0};all('docs').filter(d=>d.customer===cid&&d.kind==='invoice').forEach(d=>{const b=docTotals(d).bal;if(b<=0.004)return;const late=d.due?daysBetween(d.due,today()):0;if(late<=0)age.cur+=b;else if(late<=30)age.d30+=b;else if(late<=60)age.d60+=b;else age.d90+=b});
 return{rows:out,open,bal,age}}
ACT.stmtPick=()=>{const cs=all('customers').sort((a,b)=>a.name.localeCompare(b.name));if(!cs.length){toast('Add a customer first.');return}sheet('Customer statement',`<div class="list">${cs.map(c=>`<button class="li" data-a="stmtGo" data-id="${c.id}"><span class="ic">👤</span><span class="t" style="flex:1">${esc(c.name)}</span><span class="amt">${rm(stmtRows(c.id).bal)}</span></button>`).join('')}</div>`)};
ACT.stmtGo=d=>{closeSheet();go('statement',d.id)};
VIEWS.statement=cid=>{const c=get('customers',cid);if(!c)return VIEWS.docs();const s=stmtRows(cid);
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="docs">‹ Back</button><h1 class="grow" style="margin:0 0 0 6px">Statement · ${esc(c.name)}</h1></div>
 <div class="card" style="margin-top:10px"><div class="row"><div class="grow"><div class="xs mut">Balance owed</div><b style="font-size:22px" class="${s.bal>0?'out':''}">${rm(s.bal)}</b></div><div><label class="f" for="stm-from" style="margin-top:0">From date</label><input class="inp" id="stm-from" type="date" value="${esc(STM.from)}"></div></div>
 <div class="cols" style="grid-template-columns:repeat(4,1fr);margin-top:10px">${[['Not due',s.age.cur],['1-30 days',s.age.d30],['31-60 days',s.age.d60],['60+ days',s.age.d90]].map(([l,v])=>`<div><div class="xs mut">${l}</div><b class="sm ${v>0&&l!=='Not due'?'out':''}">${rm(v)}</b></div>`).join('')}</div></div>
 <div class="card"><table class="t"><thead><tr><th>Date</th><th>Details</th><th class="r">Charge</th><th class="r">Paid</th><th class="r">Balance</th></tr></thead><tbody>
 ${STM.from?`<tr><td class="xs">${nice(STM.from)}</td><td class="sm">Opening balance</td><td></td><td></td><td class="r sm">${rm(s.open)}</td></tr>`:''}
 ${s.rows.length?s.rows.map(r=>`<tr><td class="xs">${nice(r.date)}</td><td class="sm">${esc(r.desc)}</td><td class="r sm">${r.dr?fmt(r.dr):''}</td><td class="r sm in">${r.cr?fmt(r.cr):''}</td><td class="r sm b">${fmt(r.bal)}</td></tr>`).join(''):'<tr><td colspan="5" class="mut sm">No invoices for this customer yet.</td></tr>'}</tbody></table></div>
 <div class="btns"><button class="btn pri" style="flex:1" data-a="stmtPdf" data-id="${cid}">📄 PDF</button><button class="btn" style="flex:1;background:#25D366;color:#fff" data-a="stmtWa" data-id="${cid}">WhatsApp</button></div>`};
document.addEventListener('change',e=>{if(e.target.id==='stm-from'){STM.from=e.target.value;render()}});
function stmtText(cid){const c=get('customers',cid);const s=stmtRows(cid);const p=prof();const open=all('docs').filter(d=>d.customer===cid&&d.kind==='invoice'&&docTotals(d).bal>0.004);
 const L=[`Hi ${c.name},`,'',`Statement of account${p.bizName?' from '+p.bizName:''} as at ${nice(today())}:`];open.forEach(d=>L.push(`• ${d.no} (${nice(d.date)}) ${rm(docTotals(d).bal)}${d.due&&d.due<today()?' – '+daysBetween(d.due,today())+' days overdue':''}`));
 L.push('*Total owed: '+rm(s.bal)+'*');if(p.bank)L.push('','Payment details:',p.bank);L.push('','Thank you!'+(p.ownerName?' – '+p.ownerName:''));return L.join('\n')}
function stmtPdf(cid){const{jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4'});const p=prof();const c=get('customers',cid);const s=stmtRows(cid);const W=210,M=16;let y=18;
 if(p.logo){try{pdf.addImage(p.logo,'JPEG',M,y-4,22,22)}catch(e){}}const lx=p.logo?M+26:M;pdf.setFont('helvetica','bold');pdf.setFontSize(15);pdf.text(p.bizName||p.ownerName||'My business',lx,y+2);pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.setTextColor(90);pdf.text(pdf.splitTextToSize([p.ssm?'SSM '+p.ssm:'',p.address,[p.phone,p.email].filter(Boolean).join(' · ')].filter(Boolean).join('\n'),95),lx,y+8);
 pdf.setTextColor(0,119,182);pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.text('STATEMENT OF ACCOUNT',W-M,y+3,{align:'right'});pdf.setTextColor(40);pdf.setFontSize(10);pdf.setFont('helvetica','normal');pdf.text('As at '+nice(today()),W-M,y+10,{align:'right'});
 y=50;pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.setTextColor(120);pdf.text('CUSTOMER',M,y);pdf.setTextColor(20);pdf.setFontSize(11);pdf.text(c.name,M,y+6);pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.text(pdf.splitTextToSize([c.address,c.phone].filter(Boolean).join('\n'),100),M,y+11);
 y=74;pdf.setFillColor(0,119,182);pdf.rect(M,y,W-2*M,8,'F');pdf.setTextColor(255);pdf.setFont('helvetica','bold');[['Date',M+2,'left'],['Details',44,'left'],['Charge',136,'right'],['Paid',162,'right'],['Balance',W-M-2,'right']].forEach(([t,x,a])=>pdf.text(t,x,y+5.5,{align:a}));
 y+=13;pdf.setTextColor(20);pdf.setFont('helvetica','normal');const row=(d,t,dr,cr,b)=>{if(y>262){pdf.addPage();y=20}pdf.text(d,M+2,y);pdf.text(t.slice(0,46),44,y);pdf.text(dr,136,y,{align:'right'});pdf.text(cr,162,y,{align:'right'});pdf.text(b,W-M-2,y,{align:'right'});y+=6};
 if(STM.from)row(nice(STM.from),'Opening balance','','',fmt(s.open));s.rows.forEach(r=>row(nice(r.date),r.desc,r.dr?fmt(r.dr):'',r.cr?fmt(r.cr):'',fmt(r.bal)));
 y+=4;pdf.setFont('helvetica','bold');pdf.setFontSize(12);pdf.text('Balance owed: RM '+fmt(s.bal),W-M-2,y,{align:'right'});y+=10;pdf.setFontSize(9);
 const ag=[['Not due',s.age.cur],['1-30 days',s.age.d30],['31-60 days',s.age.d60],['Over 60 days',s.age.d90]];ag.forEach(([l,v],i)=>{const x=M+i*44;pdf.setFont('helvetica','normal');pdf.text(l,x,y);pdf.setFont('helvetica','bold');pdf.text('RM '+fmt(v),x,y+5)});
 if(p.bank){y+=16;pdf.setFont('helvetica','bold');pdf.text('Payment details',M,y);pdf.setFont('helvetica','normal');pdf.text(pdf.splitTextToSize(p.bank,W-2*M),M,y+5)}
 pdf.setFontSize(8);pdf.setTextColor(150);pdf.text('Made with Duit Desk · kerjasenang.github.io',W-M,287,{align:'right'});return pdf.output('blob')}
ACT.stmtPdf=d=>{if(!window.jspdf){toast('Still loading, try again.');return}download('statement-'+get('customers',d.id).name.replace(/\W+/g,'-')+'-'+today()+'.pdf',stmtPdf(d.id))};
ACT.stmtWa=async d=>{const c=get('customers',d.id);const text=stmtText(d.id);try{if(window.jspdf&&await shareFile('statement-'+today()+'.pdf',stmtPdf(d.id),text))return}catch(e){}window.open(c.phone?wa(c.phone,text):'https://wa.me/?text='+encodeURIComponent(text),'_blank')};

/* ---------- Receipts vault ---------- */
const RTAGS=['Tax relief','Company claim','Warranty','Business'];let rFilter={q:'',k:'',tag:''};
VIEWS.receipts=()=>{const p=S.pocket;let list=all('receipts').filter(r=>r.pocket===p);const months=[...new Set(list.map(r=>(r.date||'').slice(0,7)))].sort().reverse();
 if(rFilter.k)list=list.filter(r=>(r.date||'').startsWith(rFilter.k));if(rFilter.tag)list=list.filter(r=>(r.tags||[]).includes(rFilter.tag));
 if(rFilter.q){const q=rFilter.q.toLowerCase();list=list.filter(r=>[r.shop,r.note,catName(r.cat),String(r.amount)].join(' ').toLowerCase().includes(q))}
 list.sort((a,b)=>(b.date||'').localeCompare(a.date||''));const size=all('receipts').reduce((s,r)=>s+((r.file&&r.file.size)||0),0);
 const soon=all('receipts').filter(r=>r.warranty&&r.warranty>=today()&&daysBetween(today(),r.warranty)<=30);
 return `<div class="row"><button class="btn gh sm" data-a="nav" data-v="tools">‹ Tools</button><h1 class="grow" style="margin:0 0 0 6px">Receipts</h1><button class="btn sm pri" data-a="newReceipt">+ Add</button></div>
 ${soon.length?`<div class="banner" style="margin-top:10px">🛡️ Warranty ending soon: ${soon.map(r=>esc(r.shop||'item')+' ('+nice(r.warranty)+')').join(', ')}</div>`:''}
 <div class="row" style="margin:10px 0"><input class="inp grow" placeholder="Search shop, note, amount" value="${esc(rFilter.q)}" data-in="rq"><select class="inp" style="width:130px" data-ch="rk"><option value="">All months</option>${months.map(k=>opt(k,niceYM(k),rFilter.k)).join('')}</select></div>
 <div class="chips" style="margin-bottom:10px">${RTAGS.map(t=>`<button class="chip${rFilter.tag===t?' on':''}" data-a="rtag" data-t="${t}">${t}</button>`).join('')}</div>
 <div class="list" id="rlist">${list.length?list.map(r=>`<button class="li" data-a="openReceipt" data-id="${r.id}"><span class="thumb" data-thumb="${r.id}">${r.file&&r.file.type==='application/pdf'?'📄':'🧾'}</span><span style="flex:1;min-width:0"><div class="t">${esc(r.shop||'Receipt')}</div><div class="s">${nice(r.date)} · ${esc(catName(r.cat))}${(r.tags||[]).length?' · '+esc(r.tags.join(', ')):''}</div></span><span class="amt">${r.amount?rm(r.amount):''}</span></button>`).join(''):'<div class="empty">No receipts here yet. Snap a photo of a receipt or upload a PDF bill. LHDN expects records to be kept for 7 years, so they stay until you delete them.</div>'}</div>
 <div class="btns"><button class="btn gh" style="flex:1" data-a="receiptPdf">📄 Receipts report (PDF)</button></div>
 <p class="xs mut">Stored: ${(size/1048576).toFixed(1)} MB${S.mode==='local'?' on this phone':' in your account'}.</p>`};
AFTER.receipts=async()=>{for(const el of $$('[data-thumb]')){const r=get('receipts',el.dataset.thumb);if(r&&r.file&&/^image/.test(r.file.type)){const u=await fileUrl(r.file);if(u&&el.isConnected)el.innerHTML=`<img class="thumb" src="${u}" alt="">`}}};
ACT.rtag=d=>{rFilter.tag=rFilter.tag===d.t?'':d.t;render()};
function receiptSheet(r){const isNew=!r.id;const p=r.pocket||S.pocket;
 sheet(isNew?'Add receipt':'Receipt',`<form id="f-rec"><input type="hidden" id="r-id" value="${r.id||''}">
 ${isNew?`<label class="f" for="r-file">Photo or PDF</label><input class="inp" id="r-file" type="file" accept="image/*,application/pdf" required>`:`<div id="r-view" class="res" style="text-align:center">Loading…</div>`}
 <div class="cols"><div><label class="f" for="r-shop">Shop / from</label><input class="inp" id="r-shop" value="${esc(r.shop||'')}" placeholder="e.g. Tesco"></div><div><label class="f" for="r-amt">Amount (RM)</label><input class="inp" id="r-amt" inputmode="decimal" value="${esc(r.amount||'')}"></div>
 <div><label class="f" for="r-date">Date</label><input class="inp" id="r-date" type="date" value="${esc(r.date||today())}"></div><div><label class="f" for="r-pocket">Pocket</label><select class="inp" id="r-pocket">${opt('personal','Personal',p)}${opt('business','Business',p)}</select></div></div>
 <label class="f" for="r-cat">Category</label><select class="inp" id="r-cat">${['personal','business'].map(pk=>`<optgroup label="${pk==='personal'?'Personal':'Business'}">${cats(pk,'out').map(c=>opt(c.id,c.icon+' '+c.name,r.cat)).join('')}</optgroup>`).join('')}</select>
 <label class="f">Tags</label><div class="chips" id="r-tags">${RTAGS.map(t=>`<button type="button" class="chip${(r.tags||[]).includes(t)?' on':''}" data-a="rtagF" data-t="${t}">${t}</button>`).join('')}</div>
 <label class="f" for="r-war">Warranty ends (optional)</label><input class="inp" id="r-war" type="date" value="${esc(r.warranty||'')}">
 <label class="f" for="r-note">Note</label><input class="inp" id="r-note" value="${esc(r.note||'')}">
 ${isNew?`<label class="row sm" style="margin-top:12px;gap:8px"><input type="checkbox" id="r-entry" checked> Also add it to my spending</label>`:(r.entry&&get('entries',r.entry)?'<p class="sm">✓ Linked to a spending entry.</p>':`<label class="row sm" style="margin-top:12px;gap:8px"><input type="checkbox" id="r-entry"> Add it to my spending</label>`)}
 <button class="btn pri full" style="margin-top:14px">Save</button>
 ${isNew?'':`<div class="btns" style="margin-top:8px"><button type="button" class="btn gh" style="flex:1" data-a="dlReceipt" data-id="${r.id}">Download</button><button type="button" class="btn red" data-a="delReceipt" data-id="${r.id}">Delete</button></div>`}</form>`);
 if(!isNew)(async()=>{const u=await fileUrl(r.file);const v=$('#r-view');if(!v)return;v.innerHTML=!u?'File not found.':r.file.type==='application/pdf'?`<a class="btn" href="${u}" target="_blank" rel="noopener">Open PDF</a>`:`<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="Receipt" style="max-width:100%;max-height:340px;border-radius:8px"></a>`})()}
ACT.newReceipt=()=>receiptSheet({});ACT.openReceipt=d=>receiptSheet({...get('receipts',d.id)});ACT.viewReceipt=d=>receiptSheet({...get('receipts',d.id)});
ACT.rtagF=(d,el)=>el.classList.toggle('on');
ACT.dlReceipt=async d=>{const r=get('receipts',d.id);const b=await fileBlob(r.file);if(!b){toast('File not found.');return}download((r.date||'receipt')+'-'+(r.shop||'receipt').replace(/\W+/g,'-')+(r.file.type==='application/pdf'?'.pdf':'.jpg'),b)};
ACT.delReceipt=async d=>{if(!confirm('Delete this receipt for good?'))return;const r=get('receipts',d.id);await dropFile(r.file);if(r.entry){const e=get('entries',r.entry);if(e&&e.receipt===r.id){e.receipt=null;await save('entries',e)}}await del('receipts',d.id);closeSheet();render()};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-rec')return;ev.preventDefault();const id=$('#r-id').value;const r=id?{...get('receipts',id)}:{id:rid()};const btn=ev.target.querySelector('button.pri');btn.disabled=true;btn.textContent='Saving…';
 try{if(!id){const f=$('#r-file').files[0];if(!f)throw new Error('Choose a photo or PDF.');r.file=await putFile(r.id,f)}
  Object.assign(r,{shop:$('#r-shop').value.trim(),amount:r2(num($('#r-amt').value)),date:$('#r-date').value,pocket:$('#r-pocket').value,cat:$('#r-cat').value,tags:$$('#r-tags .chip.on').map(b=>b.dataset.t),warranty:$('#r-war').value,note:$('#r-note').value.trim()});
  const list=[];const ck=$('#r-entry');if(ck&&ck.checked&&r.amount>0&&!(r.entry&&get('entries',r.entry))){const c=get('categories',r.cat);const e={id:rid(),pocket:c?c.pocket:r.pocket,type:'out',amount:r.amount,cat:r.cat,date:r.date,acct:(accts()[0]||{}).id,note:r.shop,receipt:r.id};r.entry=e.id;list.push(['entries',e])}
  list.push(['receipts',r]);await saveMany(list);closeSheet();toast('Receipt saved.');render()}catch(x){btn.disabled=false;btn.textContent='Save';toast(x.message||'Could not save.')}});
ACT.receiptPdf=async()=>{let list=all('receipts').filter(r=>r.pocket===S.pocket);if(rFilter.k)list=list.filter(r=>(r.date||'').startsWith(rFilter.k));if(rFilter.tag)list=list.filter(r=>(r.tags||[]).includes(rFilter.tag));
 if(!list.length){toast('No receipts to put in the report.');return}if(!window.jspdf){toast('Still loading, try again.');return}toast('Making the PDF…');list.sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 const{jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4'});const tot=list.reduce((s,r)=>s+num(r.amount),0);
 pdf.setFont('helvetica','bold');pdf.setFontSize(16);pdf.text('Receipts report',16,20);pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.text([(prof().bizName||prof().ownerName||''),(S.pocket==='business'?'Business':'Personal')+(rFilter.k?' · '+niceYM(rFilter.k):'')+(rFilter.tag?' · '+rFilter.tag:''),list.length+' receipts · total RM '+fmt(tot)].filter(Boolean),16,28);
 let y=48;list.forEach(r=>{if(y>275){pdf.addPage();y=20}pdf.text(nice(r.date),16,y);pdf.text((r.shop||'Receipt').slice(0,40),48,y);pdf.text(catName(r.cat).slice(0,26),120,y);pdf.text(fmt(r.amount),194,y,{align:'right'});y+=6});
 for(const r of list){if(!r.file||!/^image/.test(r.file.type))continue;const b=await fileBlob(r.file);if(!b)continue;const du=await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(b)});
  const img=await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=du});if(!img)continue;pdf.addPage();pdf.setFontSize(10);pdf.text(nice(r.date)+' · '+(r.shop||'Receipt')+' · RM '+fmt(r.amount),16,16);
  const mw=178,mh=255;const sc=Math.min(mw/img.width,mh/img.height);try{pdf.addImage(du,'JPEG',16,22,img.width*sc,img.height*sc)}catch(e){}}
 download('receipts-'+(rFilter.k||'all')+'.pdf',pdf.output('blob'))};

/* ---------- Reports ---------- */
let RP={period:'month',k:thisYM(),y:String(new Date().getFullYear())};
function periodEntries(p){const l=pocketEntries(p);return RP.period==='month'?l.filter(e=>inMonth(e,RP.k)):l.filter(e=>(e.date||'').startsWith(RP.y))}
const periodLabel=()=>RP.period==='month'?niceYM(RP.k):'Year '+RP.y;
VIEWS.reports=()=>{const p=S.pocket,biz=p==='business';const list=periodEntries(p);const m=sums(list);
 const byCat=t=>{const o={};list.filter(e=>e.type===t).forEach(e=>{o[e.cat]=(o[e.cat]||0)+num(e.amount)});return Object.entries(o).sort((a,b)=>b[1]-a[1])};
 const outC=byCat('out'),inC=byCat('in');const maxO=outC.length?outC[0][1]:1;
 const months=RP.period==='year'?Array.from({length:12},(_,i)=>RP.y+'-'+pad(i+1)):Array.from({length:6},(_,i)=>addMonths(RP.k,i-5));
 const trend=months.map(k=>({k,...sums(pocketEntries(p).filter(e=>inMonth(e,k)))}));const maxT=Math.max(1,...trend.map(t=>Math.max(t.in,t.out)));
 const buds=all('budgets').filter(b=>b.pocket===p);
 const bills=all('bills').filter(b=>b.pocket===p);const billPaid=all('entries').filter(e=>e.bill&&e.pocket===p&&(RP.period==='month'?inMonth(e,RP.k):(e.date||'').startsWith(RP.y)));
 const ontime=billPaid.filter(e=>{const b=get('bills',e.bill);if(!b)return true;const k=Object.keys(b.paid||{}).find(k=>b.paid[k]===e.id);const due=k&&billDue(b,k);return !due||e.date<=due}).length;
 let sales='';if(biz){const byC={};list.filter(e=>e.type==='in'&&e.customer).forEach(e=>byC[e.customer]=(byC[e.customer]||0)+num(e.amount));const topC=Object.entries(byC).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const byI={};all('docs').filter(d=>d.kind==='invoice'&&(d.payments||[]).length).forEach(d=>{const t=docTotals(d);const share=t.total?t.paid/t.total:0;d.payments.forEach(pm=>{if(RP.period==='month'?pm.date.slice(0,7)!==RP.k:!pm.date.startsWith(RP.y))return;const f=t.total?pm.amount/t.total:0;d.lines.forEach(l=>{byI[l.desc]=(byI[l.desc]||0)+num(l.qty)*num(l.price)*f})})});
  const topI=Object.entries(byI).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const owed=all('docs').filter(d=>d.kind==='invoice'&&(d.status==='unpaid'||d.status==='partial'));
  sales=`<h2>Sales</h2><div class="card"><div class="cols"><div><h3 style="margin-top:0">Best customers</h3>${topC.length?topC.map(([c,v])=>`<div class="row sm"><span class="grow">${esc(custName(c))}</span><b>${rm(v)}</b></div>`).join(''):'<p class="sm mut">Link sales to customers to see this.</p>'}</div><div><h3 style="margin-top:0">Best products</h3>${topI.length?topI.map(([n,v])=>`<div class="row sm"><span class="grow">${esc(n)}</span><b>${rm(v)}</b></div>`).join(''):'<p class="sm mut">Comes from paid invoices.</p>'}</div></div>
  <h3>Unpaid invoices</h3>${owed.length?owed.map(d=>{const t=docTotals(d);return `<div class="row sm"><span class="grow">${esc(d.no)} · ${esc(custName(d.customer))}${d.due&&d.due<today()?' <span class="tag r">'+daysBetween(d.due,today())+'d late</span>':''}</span><b>${rm(t.bal)}</b></div>`}).join(''):'<p class="sm mut">Nobody owes you. 🎉</p>'}</div>`}
 const upcoming=[];if(RP.period==='month'&&RP.k===thisYM()){bills.forEach(b=>{const st=billState(b);if(st.n&&st.n.k===RP.k)upcoming.push(num(b.amount))});all('docs').filter(d=>d.kind==='invoice'&&(d.status==='unpaid'||d.status==='partial')).forEach(d=>{})}
 return `<h1>Reports</h1><div class="row" style="margin-bottom:10px"><div class="seg grow"><button data-a="rpP" data-p="month" class="${RP.period==='month'?'on':''}">Month</button><button data-a="rpP" data-p="year" class="${RP.period==='year'?'on':''}">Year</button></div>
 ${RP.period==='month'?`<button class="btn gh sm" data-a="rpK" data-k="${addMonths(RP.k,-1)}">‹</button><b style="min-width:76px;text-align:center">${niceYM(RP.k)}</b><button class="btn gh sm" data-a="rpK" data-k="${addMonths(RP.k,1)}">›</button>`:`<button class="btn gh sm" data-a="rpY" data-y="${+RP.y-1}">‹</button><b style="min-width:50px;text-align:center">${RP.y}</b><button class="btn gh sm" data-a="rpY" data-y="${+RP.y+1}">›</button>`}</div>
 <div class="card hero"><div class="lbl">${biz?'Profit and loss':'Summary'} · ${periodLabel()}</div><div class="big">${rm(m.net)}</div><div class="cols"><div class="stat"><span class="xs">${biz?'Sales & income':'Money in'}</span><b>${rm(m.in)}</b></div><div class="stat"><span class="xs">${biz?'Costs':'Spent'}</span><b>${rm(m.out)}</b></div></div>
 ${m.xin||m.xout?`<div class="xs" style="margin-top:8px;opacity:.9">${biz?'Owner pay out '+rm(m.xout)+' · put in '+rm(m.xin):'From business '+rm(m.xin)+' · put into business '+rm(m.xout)} (not counted in ${biz?'profit':'in/out'})</div>`:''}</div>
 <h2>${biz?'Costs':'Spending'} by category</h2><div class="card">${outC.length?outC.map(([c,v])=>`<div style="margin:7px 0"><div class="row sm"><span class="grow">${catIcon(c)} ${esc(catName(c))}</span><b>${rm(v)}</b><span class="xs mut" style="width:38px;text-align:right">${Math.round(v/m.out*100)}%</span></div><div class="bar"><i style="width:${v/maxO*100}%"></i></div></div>`).join(''):'<p class="sm mut">Nothing spent in this period.</p>'}</div>
 ${inC.length?`<h2>${biz?'Income':'Money in'} by category</h2><div class="card">${inC.map(([c,v])=>`<div class="row sm" style="margin:5px 0"><span class="grow">${catIcon(c)} ${esc(catName(c))}</span><b class="in">${rm(v)}</b></div>`).join('')}</div>`:''}
 <h2>${RP.period==='year'?'Month by month':'Last 6 months'}</h2><div class="card"><table class="t"><thead><tr><th>Month</th><th>In</th><th>Out</th><th class="r">${biz?'Profit':'Left'}</th></tr></thead><tbody>${trend.map(t=>`<tr><td class="sm">${MONTHS[+t.k.slice(5)-1]}</td><td style="width:32%"><div class="bar"><i class="g" style="width:${t.in/maxT*100}%"></i></div></td><td style="width:32%"><div class="bar"><i class="r" style="width:${t.out/maxT*100}%"></i></div></td><td class="r sm b ${t.net<0?'out':''}">${rm(t.net)}</td></tr>`).join('')}</tbody></table></div>
 ${buds.length&&RP.period==='month'?`<h2>Budget vs actual</h2><div class="card">${buds.map(b=>{const sp=list.filter(e=>e.cat===b.cat&&e.type==='out').reduce((s,e)=>s+num(e.amount),0);const pc=b.amount?sp/b.amount:0;return `<div style="margin:6px 0"><div class="row sm"><span class="grow">${esc(catName(b.cat))}</span><b class="${pc>1?'out':''}">${rm(sp)} / ${rm(b.amount)}</b></div><div class="bar"><i class="${pc>=1?'r':pc>=.8?'o':'g'}" style="width:${Math.min(100,pc*100)}%"></i></div></div>`}).join('')}</div>`:''}
 ${bills.length?`<h2>Bills</h2><div class="card"><div class="row sm"><span class="grow">Bills paid in ${periodLabel()}</span><b>${billPaid.length} · ${rm(billPaid.reduce((s,e)=>s+num(e.amount),0))}</b></div><div class="row sm"><span class="grow">Paid on time</span><b>${ontime} of ${billPaid.length}</b></div>${upcoming.length?`<div class="row sm"><span class="grow">Still to pay this month</span><b class="out">${rm(upcoming.reduce((a,b)=>a+b,0))}</b></div>`:''}</div>`:''}
 ${sales}
 <h2>Download</h2><div class="btns"><button class="btn pri" style="flex:1" data-a="rpPdf">📄 PDF report</button><button class="btn" style="flex:1" data-a="rpXls">📊 Excel</button></div><button class="btn gh full" style="margin-top:8px" data-a="rpShare">📋 Copy summary for WhatsApp</button>
 ${RP.period==='year'?'<p class="xs mut">Year report with tax relief and business totals can help with e-Filing. Duit Desk keeps records; it does not give tax advice.</p>':''}`};
ACT.rpP=d=>{RP.period=d.p;render()};ACT.rpK=d=>{RP.k=d.k;render()};ACT.rpY=d=>{RP.y=String(d.y);render()};
ACT.monthReport=d=>{localStorage.setItem('duit:monthnote',thisYM());RP.period='month';RP.k=d.k;go('reports')};
function rpSummary(){const L=['Duit Desk report · '+periodLabel()];['personal','business'].forEach(p=>{const m=sums(periodEntries(p));if(!m.in&&!m.out)return;L.push('',(p==='business'?'Business':'Personal')+':','Money in '+rm(m.in),'Money out '+rm(m.out),(p==='business'?'Profit ':'Left ')+rm(m.net))});return L.join('\n')}
ACT.rpShare=()=>copyText(rpSummary());
ACT.rpXls=async()=>{toast('Making the Excel file…');if(!window.XLSX){await new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/xlsx.full.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)}).catch(()=>{})}
 if(!window.XLSX){toast('Could not load Excel tool. Check your internet.');return}const wb=XLSX.utils.book_new();
 ['personal','business'].forEach(p=>{const rows=periodEntries(p).sort((a,b)=>a.date.localeCompare(b.date)).map(e=>({Date:e.date,Type:e.type==='in'?'In':e.type==='out'?'Out':'Move',Category:e.type==='xin'||e.type==='xout'?'Move between pockets':catName(e.cat),Note:e.note||'',Account:acctName(e.acct),Customer:custName(e.customer),'Amount (RM)':(e.type==='in'||e.type==='xin'?1:-1)*num(e.amount),Receipt:e.receipt?'Yes':''}));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{Note:'No entries'}]),p==='business'?'Business':'Personal')});
 const months=RP.period==='year'?Array.from({length:12},(_,i)=>RP.y+'-'+pad(i+1)):[RP.k];
 XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(months.map(k=>{const b=sums(pocketEntries('business').filter(e=>inMonth(e,k))),pp=sums(pocketEntries('personal').filter(e=>inMonth(e,k)));return{Month:niceYM(k),'Business sales':b.in,'Business costs':b.out,'Business profit':b.net,'Personal in':pp.in,'Personal out':pp.out}})),'Summary');
 const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});download('duit-desk-'+(RP.period==='month'?RP.k:RP.y)+'.xlsx',new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))};
ACT.rpPdf=()=>{if(!window.jspdf){toast('Still loading, try again.');return}const{jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4'});const p=prof();let y=20;
 pdf.setFont('helvetica','bold');pdf.setFontSize(17);pdf.text('Money report · '+periodLabel(),16,y);pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.setTextColor(100);pdf.text((p.bizName||p.ownerName||'')+'  ·  made '+nice(today()),16,y+7);pdf.setTextColor(20);y+=18;
 ['business','personal'].forEach(pk=>{const list=periodEntries(pk);const m=sums(list);if(!list.length)return;if(y>230){pdf.addPage();y=20}
  pdf.setFont('helvetica','bold');pdf.setFontSize(13);pdf.text(pk==='business'?'Business: profit and loss':'Personal',16,y);y+=7;pdf.setFontSize(10);pdf.setFont('helvetica','normal');
  [[pk==='business'?'Sales and income':'Money in',m.in],[pk==='business'?'Costs':'Money out',m.out],[pk==='business'?'Profit':'Left',m.net]].forEach(([l,v],i)=>{if(i===2)pdf.setFont('helvetica','bold');pdf.text(l,20,y);pdf.text('RM '+fmt(v),120,y,{align:'right'});y+=6});pdf.setFont('helvetica','normal');
  const o={};list.filter(e=>e.type==='out').forEach(e=>o[e.cat]=(o[e.cat]||0)+num(e.amount));const rows=Object.entries(o).sort((a,b)=>b[1]-a[1]);
  if(rows.length){y+=2;pdf.setFont('helvetica','bold');pdf.text(pk==='business'?'Costs by category':'Spending by category',20,y);pdf.setFont('helvetica','normal');y+=6;rows.forEach(([c,v])=>{if(y>280){pdf.addPage();y=20}pdf.text(catName(c),24,y);pdf.text('RM '+fmt(v),120,y,{align:'right'});pdf.text(Math.round(v/m.out*100)+'%',136,y,{align:'right'});y+=5.5})}y+=8});
 if(RP.period==='year'){if(y>220){pdf.addPage();y=20}pdf.setFont('helvetica','bold');pdf.setFontSize(12);pdf.text('Month by month (business)',16,y);y+=7;pdf.setFontSize(9);pdf.text('Month',20,y);pdf.text('Sales',80,y,{align:'right'});pdf.text('Costs',115,y,{align:'right'});pdf.text('Profit',150,y,{align:'right'});y+=5;pdf.setFont('helvetica','normal');
  for(let i=1;i<=12;i++){const k=RP.y+'-'+pad(i);const b=sums(pocketEntries('business').filter(e=>inMonth(e,k)));pdf.text(MONTHS[i-1],20,y);pdf.text(fmt(b.in),80,y,{align:'right'});pdf.text(fmt(b.out),115,y,{align:'right'});pdf.text(fmt(b.net),150,y,{align:'right'});y+=5}}
 pdf.setFontSize(8);pdf.setTextColor(150);pdf.text('Made with Duit Desk by Kerja Senang. Records only, not tax advice.',16,288);download('duit-desk-report-'+(RP.period==='month'?RP.k:RP.y)+'.pdf',pdf.output('blob'))};

/* ---------- Settings ---------- */
VIEWS.settings=()=>{const p=prof();const notif=('Notification' in window)?Notification.permission:'unsupported';
 return `<h1>Settings</h1>
 ${S.mode==='local'?`<div class="card"><b>Make a free account</b><p class="sm mut" style="margin:4px 0 10px">Right now your data is only on this phone. With an account it is saved online and you can use it on any phone or computer. What you added here will be copied in.</p><button class="btn pri full" data-a="toCloud">Create account / sign in</button></div>`:`<div class="card"><div class="xs mut">Signed in as</div><b>${esc(S.email)}</b>${S.pending.length?`<p class="xs" style="color:var(--o)">${S.pending.length} change(s) waiting to sync.</p>`:''}</div>`}
 <form id="f-prof" class="card"><h3 style="margin-top:0">Your business details (for quotes, invoices and receipts)</h3>
 <div class="row"><div class="thumb" style="width:64px;height:64px">${p.logo?`<img src="${p.logo}" alt="Logo" style="width:64px;height:64px;border-radius:8px;object-fit:contain">`:'🏷️'}</div><div class="grow"><label class="f" for="s-logo" style="margin-top:0">Logo</label><input class="inp" id="s-logo" type="file" accept="image/*"></div></div>
 <label class="f" for="s-biz">Business name</label><input class="inp" id="s-biz" value="${esc(p.bizName||'')}" placeholder="e.g. Kek Sedap by Aina">
 <div class="cols"><div><label class="f" for="s-own">Your name</label><input class="inp" id="s-own" value="${esc(p.ownerName||'')}"></div><div><label class="f" for="s-ssm">SSM no. (optional)</label><input class="inp" id="s-ssm" value="${esc(p.ssm||'')}"></div>
 <div><label class="f" for="s-ph">Phone</label><input class="inp" id="s-ph" type="tel" value="${esc(p.phone||'')}"></div><div><label class="f" for="s-em">Email</label><input class="inp" id="s-em" type="email" value="${esc(p.email||'')}"></div></div>
 <label class="f" for="s-addr">Address</label><textarea class="inp" id="s-addr">${esc(p.address||'')}</textarea>
 <label class="f" for="s-bank">Payment details on invoices</label><textarea class="inp" id="s-bank" placeholder="e.g. Maybank 1234 5678 9012 (Aina binti Ali) · DuitNow 012-345 6789">${esc(p.bank||'')}</textarea>
 <label class="f" for="s-sst">SST registration no. (only if registered)</label><input class="inp" id="s-sst" value="${esc(p.sstNo||'')}">
 <button class="btn pri full" style="margin-top:14px">Save details</button></form>
 <div class="card"><h3 style="margin-top:0">Reminders</h3><p class="sm mut">Phone notifications: <b>${notif==='granted'?'On':notif==='denied'?'Blocked in phone settings':notif==='unsupported'?'Not supported on this browser':'Off'}</b>. They show when you open Duit Desk. For reminders even when the app is closed, add your bills to your phone calendar.</p>
 <div class="btns">${notif!=='granted'&&notif!=='unsupported'?'<button class="btn pri" data-a="notifOn">Turn on</button>':''}<button class="btn" data-a="icsAll">📅 Add bills to calendar</button></div>
 <p class="xs mut">On iPhone, first tap Share → Add to Home Screen, then open Duit Desk from the home screen to allow notifications.</p></div>
 <div class="card"><h3 style="margin-top:0">Accounts (where money is kept)</h3><div class="list">${accts().map(a=>`<button class="li" data-a="editAcct" data-id="${a.id}"><span class="ic">${esc(a.icon||'💳')}</span><span class="grow t" style="flex:1">${esc(a.name)}</span><span class="amt">${rm(acctBal(a.id))}</span></button>`).join('')}</div><button class="btn sm" data-a="editAcct">+ Add account</button><p class="xs mut">Balance = money in minus money out recorded in Duit Desk.</p></div>
 <div class="card"><h3 style="margin-top:0">Categories</h3><div class="seg" style="margin-bottom:8px">${['personal','business'].map(pk=>`<button data-a="catPk" data-p="${pk}" class="${catPk===pk?'on':''}">${pk==='personal'?'Personal':'Business'}</button>`).join('')}</div>
 ${['out','in'].map(t=>`<div class="xs mut b" style="margin:6px 0">${t==='out'?'Money out':'Money in'}</div><div class="chips">${cats(catPk,t).map(c=>`<button class="chip" data-a="editCat" data-id="${c.id}">${c.icon} ${esc(c.name)}</button>`).join('')}<button class="chip" data-a="editCat" data-t="${t}">+ Add</button></div>`).join('')}</div>
 <div class="card"><h3 style="margin-top:0">Your data</h3><div class="btns"><button class="btn" data-a="backup">Download backup</button>${S.mode==='cloud'?'<button class="btn gh" data-a="signout">Sign out</button>':''}</div>
 <button class="btn red full" style="margin-top:10px" data-a="wipe">${S.mode==='cloud'?'Delete my account and data':'Delete all data on this phone'}</button></div>
 <p class="xs mut" style="text-align:center">Duit Desk by <a href="../">Kerja Senang</a> · free while in beta · <a href="../privacy.html">Privacy</a><br>Records only. Not financial or tax advice.</p>`};
let catPk='personal';ACT.catPk=d=>{catPk=d.p;render()};
const acctBal=id=>all('entries').filter(e=>e.acct===id).reduce((s,e)=>s+(e.type==='in'?1:e.type==='out'?-1:0)*num(e.amount),0);
ACT.settings=()=>go('settings');ACT.signout=()=>signOut();
ACT.toCloud=()=>{if(!sb){toast('Online accounts are not available yet.');return}S.mode=null;gate('up')};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-prof')return;ev.preventDefault();const p={...prof()};
 Object.assign(p,{bizName:$('#s-biz').value.trim(),ownerName:$('#s-own').value.trim(),ssm:$('#s-ssm').value.trim(),phone:$('#s-ph').value.trim(),email:$('#s-em').value.trim(),address:$('#s-addr').value.trim(),bank:$('#s-bank').value.trim(),sstNo:$('#s-sst').value.trim()});
 const f=$('#s-logo').files[0];if(f){try{const bmp=await createImageBitmap(f);const sc=Math.min(1,300/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);p.logo=c.toDataURL('image/jpeg',.85)}catch(e){toast('Could not read that logo picture.')}}
 await save('profile',p);toast('Saved.');render()});
ACT.editAcct=d=>{const a=d.id?get('accounts',d.id):{icon:'💳'};sheet(a.id?'Edit account':'New account',`<form id="f-acct"><input type="hidden" id="a-id" value="${a.id||''}"><label class="f" for="a-name">Name</label><input class="inp" id="a-name" value="${esc(a.name||'')}" placeholder="e.g. Maybank, GrabPay, CIMB credit card" required autofocus>
 <label class="f" for="a-icon">Icon</label><input class="inp" id="a-icon" value="${esc(a.icon||'💳')}" maxlength="4"><button class="btn pri full" style="margin-top:14px">Save</button>${a.id?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delAcct" data-id="${a.id}">Delete</button>`:''}</form>`)};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-acct')return;ev.preventDefault();const id=$('#a-id').value;await save('accounts',{...(id?get('accounts',id):{ord:accts().length}),id:id||undefined,name:$('#a-name').value.trim(),icon:$('#a-icon').value.trim()||'💳'});closeSheet();render()});
ACT.delAcct=async d=>{if(accts().length<2){toast('Keep at least one account.');return}if(!confirm('Delete this account? Entries stay, without an account name.'))return;await del('accounts',d.id);closeSheet();render()};
ACT.editCat=d=>{const c=d.id?get('categories',d.id):{pocket:catPk,type:d.t,icon:'📦'};sheet(c.id?'Edit category':'New category',`<form id="f-cat"><input type="hidden" id="k-id" value="${c.id||''}"><input type="hidden" id="k-p" value="${c.pocket}"><input type="hidden" id="k-t" value="${c.type}">
 <label class="f" for="k-name">Name</label><input class="inp" id="k-name" value="${esc(c.name||'')}" required autofocus><label class="f" for="k-icon">Icon (emoji)</label><input class="inp" id="k-icon" value="${esc(c.icon||'📦')}" maxlength="4">
 <button class="btn pri full" style="margin-top:14px">Save</button>${c.id?`<button type="button" class="btn red full" style="margin-top:8px" data-a="delCat" data-id="${c.id}">Delete</button>`:''}</form>`)};
document.addEventListener('submit',async ev=>{if(ev.target.id!=='f-cat')return;ev.preventDefault();const id=$('#k-id').value;await save('categories',{...(id?get('categories',id):{ord:99}),id:id||undefined,pocket:$('#k-p').value,type:$('#k-t').value,name:$('#k-name').value.trim(),icon:$('#k-icon').value.trim()||'📦'});closeSheet();render()});
ACT.delCat=async d=>{if(all('entries').some(e=>e.cat===d.id)&&!confirm('Some entries use this category. They will show as "Other". Delete?'))return;await del('categories',d.id);closeSheet();render()};
ACT.backup=()=>download('duit-desk-backup-'+today()+'.json',new Blob([JSON.stringify({app:'Duit Desk',made:new Date().toISOString(),data:S.data},null,1)],{type:'application/json'}));
ACT.wipe=async()=>{if(!confirm(S.mode==='cloud'?'Delete your Duit Desk account, records and receipt files? This cannot be undone.':'Delete all Duit Desk data on this phone? This cannot be undone.'))return;
 if(S.mode==='cloud'){try{const files=all('receipts').map(r=>r.file&&r.file.path).filter(Boolean);for(let i=0;i<files.length;i+=100)await sb.storage.from('duit-files').remove(files.slice(i,i+100));const r=await sb.rpc('duit_delete_my_account');if(r.error)throw r.error}catch(e){toast(sbErr(e));return}localStorage.removeItem(cacheKey());await sb.auth.signOut()}
 else{for(const r of all('receipts'))await dropFile(r.file);localStorage.removeItem(cacheKey())}localStorage.removeItem('duit:mode');S.mode=null;COLLS.forEach(c=>S.data[c]={});gate('in','Your data was deleted.')};

/* ---------- events ---------- */
ACT.nav=d=>go(d.v,d.id||d.k);ACT.close=()=>closeSheet();ACT.pocket=d=>{S.pocket=d.p;localStorage.setItem('duit:pocket',d.p);if(S.view==='entries')S.arg=null;render()};
ACT.gate=d=>gate(d.m);ACT.local=()=>startLocal();
ACT.forgot=async()=>{const em=($('#g-em')||{}).value;if(!em){$('#g-err').textContent='Type your email above first.';return}if(!sb)return;const r=await sb.auth.resetPasswordForEmail(em.trim(),{redirectTo:location.origin+location.pathname});$('#g-err').textContent=r.error?sbErr(r.error):'Check your email for a reset link.'};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const f=ACT[el.dataset.a];if(!f)return;if(el.tagName==='A')return;e.preventDefault();f({...el.dataset},el)});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.in==='rq'){rFilter.q=t.value;const pos=t.selectionStart;render();const n=$('[data-in="rq"]');if(n){n.focus();n.setSelectionRange(pos,pos)}}
 if(t.dataset.in==='filterEntries'){const q=t.value.toLowerCase();$$('#elist .li').forEach(li=>{li.style.display=li.textContent.toLowerCase().includes(q)?'':'none'})}});
document.addEventListener('change',e=>{if(e.target.dataset.ch==='rk'){rFilter.k=e.target.value;render()}});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(S.mode&&NAV.some(n=>n[0]===h)&&h!==S.view)go(h)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});

/* ---------- start ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
(async()=>{const isInvite=/type=invite/.test(location.hash);const isReset=isInvite||/type=recovery/.test(location.hash);
 if(sb){sb.auth.onAuthStateChange((ev)=>{if(ev==='PASSWORD_RECOVERY'||(isInvite&&ev==='SIGNED_IN'))gate('reset')});
  if(isReset)return;const{data}=await sb.auth.getSession();if(data.session){
  if(navigator.onLine){const u=await sb.auth.getUser();if(u.error&&u.error.status&&u.error.status<500){await sb.auth.signOut({scope:'local'}).catch(()=>{});localStorage.removeItem('duit-sb');gate('in');return}}
  startCloud(data.session.user);return}}
 if(localStorage.getItem('duit:mode')==='local'){startLocal();return}gate('in')})();
window.__duit={S,splitCalc,SP,CK,calcRes,docTotals,billState,billNext,sums};
})();
