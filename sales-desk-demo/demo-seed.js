window.DEMO_PREFIX='salesdemo';window.DEMO_REAL='/?want=Sales%20Desk#interest';
window.DEMO_BUILD=function(){var day=window.DEMO_DAY,T=day(0),now=Date.now();
var cars={c1:{id:'c1',title:'Hatchback 1.3 Standard',price:52800,insIncl:true,fuel:'ice',cc:'1300',body:'saloon'},
 c2:{id:'c2',title:'Sedan 1.5 Premium',price:79800,insIncl:true,fuel:'ice',cc:'1500',body:'saloon'},
 c3:{id:'c3',title:'SUV 1.5T Flagship',price:123800,insIncl:true,fuel:'ice',cc:'1500',body:'nonsaloon'},
 c4:{id:'c4',title:'MPV 1.5 Executive',price:98800,insIncl:true,fuel:'ice',cc:'1500',body:'nonsaloon'},
 c5:{id:'c5',title:'EV Crossover Long Range',price:155800,insIncl:true,fuel:'ev',cc:'',kw:'150',body:'nonsaloon'}};
function C(id,name,phone,car,stage,heat,source,x){x=x||{};var age=x.age||5,sd={new:day(-age)};sd[stage]=day(-(x.sd||1));
 var o={id:id,name:name,phone:phone,car:car,stage:stage,heat:heat,source:source,pay:x.pay||'loan',createdDay:day(-age),stageDates:sd,log:[{d:new Date(now-age*864e5).toISOString(),t:'Added ('+source+')',k:'stage'}],created:now-age*864e5,updated:now-age*1e6};
 for(var k in x)if(k!=='age'&&k!=='sd')o[k]=x[k];return o}
var list=[C('u1','Aisyah Rahman','012-345 6789','Sedan 1.5 Premium','quoted','hot','Facebook',{budget:'1200',area:'Bayan Lepas',notes:'Wants white. Husband to test drive on Saturday.'}),
 C('u2','Daniel Tan','016-422 1180','SUV 1.5T Flagship','testdrive','hot','Walk-in',{age:3,tradeCar:'Myvi 2015'}),
 C('u3','Kavitha Nair','017-551 2093','Hatchback 1.3 Standard','contacted','warm','TikTok',{age:2}),
 C('u4','Lim Wei Jie','019-480 7731','EV Crossover Long Range','loan','warm','Referral',{age:12}),
 C('u5','Mohd Faizal','013-270 9945','Sedan 1.5 Premium','booked','hot','Roadshow',{age:9}),
 C('u6','Siti Nurhaliza','011-2345 6612','Hatchback 1.3 Standard','new','warm','WhatsApp',{age:1}),
 C('u7','Ravi Chandran','012-701 4456','MPV 1.5 Executive','approved','hot','Call',{age:15}),
 C('u8','Chong Mei Ling','016-330 9087','SUV 1.5T Flagship','lost','cold','Instagram',{age:20,lostReason:'Bought another brand'}),
 C('u9','Ong Chee Keong','012-889 1023','SUV 1.5T Flagship','delivered','','Repeat customer',{age:40,delivered:day(-30),regDate:day(-30),pay:'cash'}),
 C('u10','Priya Devi','014-660 3381','Sedan 1.5 Premium','delivered','','Referral',{age:60,delivered:day(-26),regDate:day(-26)})];
var customers={};list.forEach(function(c){customers[c.id]=c});
var tasks={};[['t1','u1',day(-1),'Follow up on the quotation'],['t2','u2',T,'Follow up after test drive','10:30'],['t3','u3',T,'Send brochure and price'],['t4','u4',day(1),'Check loan status with the bank'],['t5','u6',day(2),'First follow-up'],['t6','u5',day(4),'Confirm delivery date'],['t7','u7',day(3),'Book delivery slot']].forEach(function(a){tasks[a[0]]={id:a[0],cid:a[1],due:a[2],note:a[3],time:a[4]||'',done:false,created:now,updated:now}});
var quotes={q1:{id:'q1',customerId:'u1',date:T,title:'Sedan 1.5 Premium',created:now},q2:{id:'q2',customerId:'u5',date:day(-3),title:'Sedan 1.5 Premium',created:now},q3:{id:'q3',customerId:'u7',date:day(-6),title:'MPV 1.5 Executive',created:now}};
var profile={me:{id:'me',name:'Demo Advisor',phone:'012-000 0000',company:'Demo Motors Bayan Lepas',target:8}};
return {customers:customers,tasks:tasks,quotes:quotes,cars:cars,templates:{},profile:profile}};
