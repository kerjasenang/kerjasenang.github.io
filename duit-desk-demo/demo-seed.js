window.DEMO_PREFIX='duitdemo';window.DEMO_REAL='/?want=Duit%20Desk#interest';
window.DEMO_BUILD=function(){var day=window.DEMO_DAY,now=Date.now();
var PC={out:[['Makan & drinks','🍜'],['Groceries','🛒'],['Petrol & tolls','⛽'],['Touch \'n Go','💳'],['Bills & utilities','💡'],['Phone & internet','📶'],['Loan & credit card','🏦'],['Insurance','🛡️'],['Family & kids','👨‍👩‍👧'],['Health','💊'],['Shopping','🛍️'],['Fun & holiday','🎉'],['Gifts & duit raya','🧧'],['Other','📦']],in:[['Salary','💼'],['Bonus & commission','⭐'],['Side income','🪙'],['Gift received','🎁'],['Other income','💰']]};
var BC={out:[['Stock & ingredients','🥚'],['Packaging','📦'],['Delivery & transport','🚚'],['Platform & payment fees','🧾'],['Rental','🏠'],['Utilities','💡'],['Ads & marketing','📣'],['Equipment & tools','🛠️'],['Staff & helpers','🧑‍🍳'],['Software & phone','📱'],['Other cost','➖']],in:[['Sales','💰'],['Service fees','🧰'],['Deposits received','📥'],['Other business income','➕']]};
var D={accounts:{},categories:{},entries:{},bills:{},budgets:{},customers:{},items:{},recipes:{},docs:{},receipts:{},profile:{},trips:{},suppliers:{}};
var n=0;[['personal',PC],['business',BC]].forEach(function(ps){['out','in'].forEach(function(t){ps[1][t].forEach(function(c,i){var id='cat'+(n++);D.categories[id]={id:id,pocket:ps[0],type:t,name:c[0],icon:c[1],ord:i}})})});
[['Cash','💵'],['Bank account','🏦'],['Touch \'n Go eWallet','📱']].forEach(function(a,i){D.accounts['ac'+i]={id:'ac'+i,name:a[0],icon:a[1],ord:i}});
function cat(p,t,re){for(var k in D.categories){var c=D.categories[k];if(c.pocket===p&&c.type===t&&re.test(c.name))return k}}
var i=0;function E(p,t,a,re,dd,note,ac){var id='e'+(i++);D.entries[id]={id:id,pocket:p,type:t,amount:a,cat:cat(p,t,re),date:day(dd),acct:'ac'+(ac||0),note:note,created:now,updated:now}}
E('personal','in',4200,/Salary/,-20,'Monthly salary',1);E('personal','out',18.5,/Makan/,0,'Lunch nasi kandar');E('personal','out',120,/Groceries/,-1,'Weekly groceries',1);
E('personal','out',60,/Petrol/,-2,'Petrol');E('personal','out',129,/Phone/,-5,'Home internet',1);E('personal','out',35,/Makan/,-3,'Dinner with family');
E('personal','out',89.9,/Shopping/,-6,'Shoes',1);E('personal','out',650,/Loan/,-8,'Car loan',1);E('personal','out',50,/Touch/,-4,'TNG reload',2);E('personal','out',42,/Health/,-9,'Clinic');
E('business','in',360,/Sales/,0,'4 cheesecakes for Aina',1);E('business','in',540,/Sales/,-2,'Tiramisu tray order',1);E('business','in',275,/Sales/,-5,'Cafe weekly order',1);E('business','in',150,/Deposits/,-1,'Deposit: birthday cake',1);
E('business','out',148.6,/Stock/,-1,'Cream cheese and eggs',0);E('business','out',42,/Packaging/,-3,'Cake boxes',0);E('business','out',25,/Delivery/,-2,'Lalamove delivery',2);E('business','out',30,/Ads/,-7,'Facebook boost',1);
var td=+day(0).slice(8);function B(id,name,icon,amt,d,re,v){var dd=Math.min(28,td+d);D.bills[id]={id:id,name:name,icon:icon,amount:amt,varies:!!v,freq:'monthly',day:dd,month:1,remind:3,pocket:'personal',acct:'ac1',cat:cat('personal','out',re),stmt:null,paid:{},start:day(0).slice(0,7),created:now,updated:now}}
B('b1','Electricity','💡',95,2,/Bills/,1);B('b2','Home internet','📶',129,5,/Phone/);B('b3','Car loan','🚗',650,9,/Loan/);B('b4','Credit card','💳',800,3,/Loan/,1);B('b5','Water','🚰',18,7,/Bills/,1);
D.customers.k1={id:'k1',name:'Aina Bakery Cafe',phone:'012-345 6789'};D.customers.k2={id:'k2',name:'Jason Lee',phone:'016-222 3344'};D.customers.k3={id:'k3',name:'Nurul Huda',phone:'013-998 1122'};
D.items.i1={id:'i1',name:'Burnt cheesecake 8"',price:85,cost:38};D.items.i2={id:'i2',name:'Tiramisu tray',price:120,cost:52};D.items.i3={id:'i3',name:'Cupcakes (box of 12)',price:48,cost:20};
function doc(id,kind,no,status,cust,dd,due,lines,notes){D.docs[id]={id:id,kind:kind,no:no,status:status,payments:[],customer:cust,date:day(dd),due:due===null?'':day(due),lines:lines,discount:'',discType:'amt',sst:0,notes:notes,created:now,updated:now}}
doc('d1','invoice','INV-0003','unpaid','k1',-3,4,[{desc:'Burnt cheesecake 8"',qty:3,price:85,cost:38},{desc:'Tiramisu tray',qty:1,price:120,cost:52}],'Thank you for your order!');
doc('d2','quote','QT-0005','sent','k2',-1,null,[{desc:'Birthday cake 9" with message',qty:1,price:150,cost:0},{desc:'Cupcakes (box of 12)',qty:2,price:48,cost:20}],'50% deposit to confirm.');
doc('d3','quote','QT-0004','draft','k3',0,null,[{desc:'Tiramisu tray',qty:2,price:120,cost:52}],'Delivery within Penang island included.');
D.profile.me={id:'me',bizName:'Demo Bakes',ownerName:'Demo User',phone:'012-000 0000',email:'',address:'Penang',bank:'',next:{quote:6,invoice:4,receipt:1},remindDays:3};
return D};
