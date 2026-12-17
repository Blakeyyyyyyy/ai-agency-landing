/* Leadership HQ, the More menu (Sarhan, 17 Dec 2026). Loaded only when More is opened.
   Every view here comes from the old Command Center; the maths is the old page's own, noted per function.
   Data and saves: /api/cc2/lead/more (leadership session checked on the server). */
(function(){
'use strict';
const H=window.HQX,{S,$,esc,money,num,table,tip,hbars,cu,pl,shortDay,prettyDay,addDay,API}=H;
const VER_FROM='2026-12-01',ACC='#32d09f',PEN='#e2e2e2',NO='#707070';
const RANGES=[['today','Today'],['yesterday','Yesterday'],['this_week','This week'],['last_week','Last week'],['this_month','This month'],['last_month','Last month'],['q1','Q1'],['q2','Q2'],['q3','Q3'],['q4','Q4'],['ytd','Year to date'],['all_time','All time'],['custom','Custom dates']];
const PAGES=[
 ['sales','Sales','Revenue, sales, plans and leaderboard for any dates',['base'],1],
 ['tracker','Closer tracker','Dials, convos, close rates and a ranking you can weight',['base','calls'],1],
 ['eod','EOD reports','Read, add, fix or delete Base44 Closer reports',['base'],1],
 ['ht','High ticket','Pipeline, month target, call reports and agreements',['ht'],1],
 ['forms','High ticket forms','End of call report, closer EOD, send an agreement',['base']],
 ['verify','Verify purchases','Match or reject Base44 purchases with no closer link',['ver','base'],1],
 ['disc','Discrepancies','Logged sales against what Base44 verified',['disc'],1],
 ['enroll','Enrollments','Students and their payment plans',['base']],
 ['src','Lead source','Paid against organic: leads, closes, revenue',['src'],1],
 ['ab','Split test','Landing page A against B',['ab'],1],
 ['con','Constraint detail','First call speed, flags and high ticket, per closer',['con']],
 ['hts','Closer call stats','Show, offer and close rates from closer daily reports',['base'],1],
 ['settings','Settings','Team names, packages, plan prices, Discord links',['base']]];
const M={tries:{},page:'',d:{},at:{},err:{},fly:{},per:get('per')||'this_month',cs:get('cs')||'',ce:get('ce')||'',sub:{},msg:'',bad:false,dirty:false,ed:null,all:{},sel:{},lb:{tracker:{c:['closes','rev','closeR'],w:[40,20,40]},hts:{c:['cl','cv','clR'],w:[40,20,40]}},vf:{rep:'',status:'',q:''},days:7,set:null,con:'yesterday',how:false};
function get(k){try{return sessionStorage.getItem('cc2_hqm_'+k);}catch(e){return '';}}
function put(k,v){try{sessionStorage.setItem('cc2_hqm_'+k,v);}catch(e){}}

// ---------- dates (old db(); the only change: weeks run Monday to Sunday like the rest of HQ, the old page started on Sunday) ----------
const LA=(o)=>Object.fromEntries(new Intl.DateTimeFormat('en-CA',Object.assign({timeZone:'America/Los_Angeles',hourCycle:'h23'},o)).formatToParts(new Date()).map(x=>[x.type,x.value]));
function sd(){const p=LA({year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit'}),d=p.year+'-'+p.month+'-'+p.day;return Number(p.hour)>=4?d:addDay(d,-1);}
const td=()=>new Date(Date.now()-4*3600e3).toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});
function mondayOf(d){const w=(new Date(d+'T12:00:00Z').getUTCDay()+6)%7;return addDay(d,-w);}
function db(){
  const t=sd(),y=+t.slice(0,4),m0=t.slice(0,8)+'01',l=(RANGES.find(r=>r[0]===M.per)||RANGES[4])[1];
  const R={today:[t,t],yesterday:[addDay(t,-1),addDay(t,-1)],this_week:[mondayOf(t),t],last_week:[addDay(mondayOf(t),-7),addDay(mondayOf(t),-1)],this_month:[m0,t],last_month:[addDay(m0,-1).slice(0,8)+'01',addDay(m0,-1)],
    q1:[y+'-01-01',y+'-03-31'],q2:[y+'-04-01',y+'-06-30'],q3:[y+'-07-01',y+'-09-30'],q4:[y+'-10-01',y+'-12-31'],ytd:[y+'-01-01',t],all_time:['2020-01-01',t],custom:[M.cs||t,M.ce||t]}[M.per]||[m0,t];
  return {s:R[0],e:R[1],l};
}
const inR=d=>{const b=db();return d>=b.s&&d<=b.e;};
function normDate(v){if(!v)return '';const s=String(v);if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const d=new Date(s);return isNaN(d)?s:d.toISOString().slice(0,10);}
const pct1=n=>(isNaN(n)||!isFinite(n)?'0%':(n*100).toFixed(1)+'%');
const sum=(a,f)=>a.reduce((s,r)=>s+(Number(r[f])||0),0);

// ---------- old maths ----------
const B=()=>M.d.base;
function vOnlyRows(rows){const left=Object.assign({},(B().vs||{}).notCounted||{});const plan=r=>String(r.product||'').replace(/^Base44\s+/i,'');   // old vOnlyRows
  return rows.filter(r=>{if((r.date||'')<VER_FROM)return true;const k=(r.repName||'')+'|'+r.date+'|'+plan(r);if(left[k]>0){left[k]--;return false;}return true;});}
const commOf=r=>{const c=r.commission!=null&&r.commission!==''?Number(r.commission):(B().cfg.commissionByPlan||{})[(r.product||'').replace('Base44 ','')];return c!=null?Number(c):0;};
function signupMetrics(rows){   // old signupMetrics
  const byRep={};rows.forEach(r=>{const k=r.repName||'Unclaimed',x=byRep[k]||(byRep[k]={count:0,revenue:0,commission:0,m:0,y:0});x.count++;x.revenue+=Number(r.revenue)||0;x.commission+=commOf(r);if(/monthly/i.test(r.product||''))x.m++;else x.y++;});
  return {count:rows.length,revenue:sum(rows,'revenue'),commission:Object.values(byRep).reduce((s,x)=>s+x.commission,0),byRep};}
function netPayable(b,rows){const V=B().vs;if(!V)return null;const pre=rows.filter(r=>r.date<VER_FROM).reduce((a,r)=>a+(Number(r.commission)||0),0);return pre+Object.entries(V.payByDay||{}).reduce((a,[d,v])=>d>=b.s&&d<=b.e?a+v.payable:a,0);}   // old vNetPayable
function vRevenue(b){const V=B().vs;return V?Object.entries(V.verifiedRevenueByDay||{}).reduce((a,[d,v])=>d>=b.s&&d<=b.e?a+v:a,0):null;}
function tracked(){const c=B().cfg,f=(c.formerSetters||[]).filter(n=>!c.setters.includes(n)&&(B().setter_reports.some(r=>r.setterName===n&&inR(r.date))||B().call_reports.some(r=>r.setterName===n&&inR(r.date))));return c.setters.concat(f);}
function trackerData(){   // old setterTrackerData
  const CA=(M.d.calls||{}).rows||[];
  return tracked().map(name=>{
    const ca=CA.filter(r=>r.setter===name&&inR(r.date)),sr=B().setter_reports.filter(r=>inR(r.date)&&r.setterName===name),days=new Set(ca.map(r=>r.date)),eod=sr.filter(r=>!days.has(String(r.date).slice(0,10)));
    const t=sum(ca,'dials')+sum(eod,'totalDials'),ud=sum(ca,'unique')+sum(eod,'uniqueLeadsDialed'),pu=sum(ca,'pickups')+sum(eod,'pickUps'),co=sum(ca,'convos'),hrs=sum(ca,'mins')/60;
    const sg=B().signups.filter(r=>inR(r.date)&&r.repName===name),closes=sg.length,yearly=sg.filter(r=>/yearly/i.test(String(r.product))).length,rev=sum(sg,'revenue'),comm=sum(sg,'commission');
    return rates({name,td:t,ud,pu,co,hrs,closes,monthly:closes-yearly,yearly,rev,comm});});}
function rates(x){const q=(a,b)=>b>0?a/b:0;return Object.assign(x,{d2pu:q(x.pu,x.td),pu2co:q(x.co,x.pu),closeR:q(x.closes,x.co),d2cl:q(x.closes,x.td),u2cl:q(x.closes,x.ud),revPerConvo:q(x.rev,x.co),revPerDial:q(x.rev,x.td)});}
function callStats(cr){   // old salesMetrics / closerLeaderboardData
  const s=f=>sum(cr,f),q=(a,b)=>b>0?a/b:0,sc=s('scheduledCalls'),cf=s('confirmedCalls'),lc=s('ssTaken'),of=s('offers'),cl=s('closes'),dep=s('deposit'),re=s('rescheduled'),clL=s('cancelledLead'),clS=s('cancelledSetter'),gh=s('ghosted'),ca=s('cashCollected'),rc=s('recurringCash'),cv=s('contractValue'),tc=ca+rc,rev=cv||ca;
  return {sc,cf,lc,of,cl,dep,re,clL,clS,gh,ns:clL+clS+re+gh,ca,rc,cv,tc,rev,newRev:cv,newCash:ca,showP:q(lc,sc),offerP:q(of,lc),ofCommitP:q(dep+cl,of),ofCloseP:q(cl,of),callCommitP:q(dep+cl,lc),callCloseP:q(cl,lc),clR:q(cl,lc),b2c:q(cl,sc),tcPct:q(tc,cv),collOffer:q(tc,of),collCall:q(tc,lc),revOffer:q(rev,of),revCall:q(rev,lc),aov:q(ca,cl),cashBkd:q(ca,sc),cashOffer:q(ca,of),revPerOffer:q(rev,of),cashCollPct:q(ca,cv),cashLive:q(ca,lc),revLive:q(rev,lc),reR:q(re,sc),clLR:q(clL,sc),csSR:q(clS,sc),ghR:q(gh,sc)};}
const TC=[['closes','Closes'],['yearly','Yearly'],['monthly','Monthly'],['td','Total dials'],['ud','Unique leads'],['pu','Pick ups'],['co','Conversations'],['hrs','Talk time (hrs)','h'],['rev','Revenue','$'],['comm','Commission','$'],['revPerConvo','Revenue / convo','$'],['revPerDial','Revenue / dial','$'],['closeR','Close rate per convo','%'],['d2pu','Dials to pick up','%'],['pu2co','Pick up to convo','%'],['d2cl','Dials to close','%'],['u2cl','Unique to close','%']];
const HC=[['sc','Calls booked'],['cf','Confirmed'],['lc','Calls taken'],['re','Rescheduled'],['clL','Cancelled (lead)'],['clS','Cancelled (booker)'],['gh','Ghosted'],['ns','No shows'],['of','Offers'],['dep','Deposits'],['cl','Closes'],['tc','Total collected','$'],['cv','Total revenue','$'],['newCash','New cash','$'],['aov','Cash / close','$'],['cashBkd','Cash / booked','$'],['cashLive','Cash / live call','$'],['revLive','Revenue / live call','$'],['cashOffer','Cash / offer','$'],['revPerOffer','Revenue / offer','$'],['collOffer','Collected / offer','$'],['collCall','Collected / call','$'],['showP','Show rate','%'],['offerP','Offer rate','%'],['ofCommitP','Offer commitment','%'],['ofCloseP','Offer close','%'],['callCommitP','Call commitment','%'],['callCloseP','Call close','%'],['tcPct','Total collected %','%'],['cashCollPct','Cash collected %','%'],['clR','Close rate','%'],['reR','Reschedule rate','%'],['clLR','Cancel rate (lead)','%'],['csSR','Cancel rate (booker)','%'],['ghR','Ghost rate','%']];
const fmtK=(k,v)=>k==='$'?money(v):k==='%'?pct1(v):k==='h'?(v||0).toFixed(1):num(v||0);

// ---------- page parts ----------
const stat=(k,v,s,acc)=>'<div class="stat"><div class="k">'+k+'</div><div class="v'+(acc?' acc':'')+'">'+v+'</div>'+(s?'<div class="s">'+s+'</div>':'')+'</div>';
const quad=a=>'<div class="quad">'+a.join('')+'</div>';
const card=(h,b,tag)=>'<div class="card" style="margin-bottom:16px"><h2>'+h+(tag?' <span class="tag">'+tag+'</span>':'')+'</h2>'+b+'</div>';
const hero=(hi,n,sub,side)=>'<div class="hero"><div><div class="hi">'+hi+'</div><div class="num acc">'+n+'</div><div class="sub">'+sub+'</div></div>'+(side?'<div class="side">'+side+'</div>':'')+'</div>';
const empty=t=>'<div class="empty">'+t+'</div>';
const dash='<span class="dim">-</span>',z=v=>v?num(v):dash;
const subs=(key,list)=>{const cur=M.sub[key]||list[0][0];return '<div class="chips" style="margin-bottom:16px">'+list.map(x=>'<button type="button" data-msub="'+key+'|'+x[0]+'" class="'+(cur===x[0]?'on':'')+'">'+x[1]+'</button>').join('')+'</div>';};
const more=(key,n,lim)=>n>lim?'<button class="more" type="button" data-mall="'+key+'">'+(M.all[key]?'Show the latest '+lim:'Show all '+n)+'</button>':'';
const lim=(key,n)=>({limit:n,all:!!M.all[key]});
function rangeBar(){const b=db();return '<div class="dr2"><select class="fld" id="mPer" aria-label="Dates">'+RANGES.map(r=>'<option value="'+r[0]+'"'+(M.per===r[0]?' selected':'')+'>'+r[1]+'</option>').join('')+'</select>'+
  (M.per==='custom'?'<input class="fld" type="date" id="mFrom" aria-label="From" value="'+esc(M.cs)+'"><span>to</span><input class="fld" type="date" id="mTo" aria-label="To" value="'+esc(M.ce)+'">':'<span>'+(M.per==='all_time'?'everything to '+esc(shortDay(b.e)):b.s===b.e?esc(prettyDay(b.s)):esc(shortDay(b.s))+' to '+esc(shortDay(b.e)))+'</span>')+'</div>';}
function pickBar(key,names){const sel=M.sel[key]||names;return '<div class="chips"><button type="button" data-mpick="'+key+'|*" class="'+(names.every(n=>sel.includes(n))?'on':'')+'">All</button>'+names.map(n=>'<button type="button" data-mpick="'+key+'|'+esc(n)+'" class="'+(sel.includes(n)?'on':'')+'">'+esc(n)+'</button>').join('')+'</div>';}
const picked=(key,names)=>{const s=M.sel[key];return s?names.filter(n=>s.includes(n)):names;};
// weighted ranking (old renderSetterTracker / renderLeaderboard): rank each of 3 numbers, overall = weighted average of the ranks
function lboard(key,data,cols){
  const L=M.lb[key],w=L.w,wt=w[0]+w[1]+w[2]||100,def=k=>cols.find(c=>c[0]===k)||cols[0];
  const rank=k=>{const o=data.map((c,i)=>({i,v:c[k]||0})).sort((a,b)=>b.v-a.v),r=[];o.forEach((s,n)=>r[s.i]=n+1);return r;};
  const R=L.c.map(rank),ov=data.map((_,i)=>({i,v:R[0][i]*w[0]/wt+R[1][i]*w[1]/wt+R[2][i]*w[2]/wt})).sort((a,b)=>a.v-b.v),fin=[];ov.forEach((o,n)=>fin[o.i]=n+1);
  const rows=data.map((d,i)=>({name:d.name,d,r:[R[0][i],R[1][i],R[2][i]],all:fin[i]})).sort((a,b)=>a.all-b.all);
  return '<div class="dr2 lbw">'+[0,1,2].map(i=>'<span class="lbp"><select class="fld" data-lbc="'+key+'|'+i+'" aria-label="Number '+(i+1)+'">'+cols.map(c=>'<option value="'+c[0]+'"'+(c[0]===L.c[i]?' selected':'')+'>'+c[1]+'</option>').join('')+'</select><input class="fld" type="number" min="0" max="100" data-lbw="'+key+'|'+i+'" aria-label="Weight '+(i+1)+'" value="'+w[i]+'"> %</span>').join('')+'</div>'+
    (w[0]+w[1]+w[2]!==100?'<div class="note" style="margin:-4px 0 12px;color:#fff">Weights add up to '+(w[0]+w[1]+w[2])+'%, they should add up to 100%.</div>':'')+
    table('lb_'+key,[{k:'all',l:'#',f:r=>'<b'+(r.all===1?' class="acc"':'')+'>'+r.all+'</b>'},{k:'name',l:'Closer',f:r=>'<b>'+esc(r.name)+'</b>'}].concat([0,1,2].map(i=>{const c=def(L.c[i]);return {k:'c'+i,l:esc(c[1]),num:true,v:r=>r.d[c[0]]||0,f:r=>fmtK(c[2],r.d[c[0]]||0)+' <span class="dim">#'+r.r[i]+'</span>'};})),rows,{tight:true});}
// form fields
function F(l,n,type,val,o){o=o||{};const a=' name="'+n+'" id="m_'+n+'"'+(o.req?' required':'');
  if(o.opts)return '<div><label for="m_'+n+'">'+l+'</label><select class="fld"'+a+'>'+(o.blank?'<option value="">'+o.blank+'</option>':'')+o.opts.map(x=>'<option'+(String(x)===String(val)?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></div>';
  if(type==='area')return '<div class="w2"><label for="m_'+n+'">'+l+'</label><textarea class="fld" rows="3"'+a+' placeholder="'+esc(o.ph||'')+'">'+esc(val)+'</textarea></div>';
  return '<div'+(o.wide?' class="w2"':'')+'><label for="m_'+n+'">'+l+'</label><input class="fld" autocomplete="off" type="'+(type==='num'?'text':type)+'"'+(type==='num'?' inputmode="decimal"':'')+a+' value="'+esc(val==null?'':val)+'" placeholder="'+esc(o.ph||'')+'"></div>';}
const form=(id,title,body,btn,tag,cancel)=>card(title,'<form class="frm mf" data-mform="'+id+'" novalidate><div class="fg">'+body+'</div><div class="msg bad hide" data-ferr></div><div class="act"><button class="mk big" type="submit">'+btn+'</button>'+(cancel?'<button class="mk ln big" type="button" data-mcancel>Cancel</button>':'')+'</div></form>',tag);
const vals=f=>{const o={};Array.prototype.forEach.call(f.elements,e=>{if(e.name)o[e.name]=e.type==='checkbox'?(e.checked?'Yes':'No'):e.value.trim();});return o;};

// ---------- views ----------
const V={};
V.sales=function(){
  const b=db(),all=B().signups,rows=all.filter(r=>inR(r.date)),m=signupMetrics(rows),np=netPayable(b,rows),plans={};
  rows.forEach(r=>{const p=(r.product||'').replace('Base44 ','')||'No plan';(plans[p]||(plans[p]={n:0,v:0})).n++;plans[p].v+=Number(r.revenue)||0;});
  const sub=M.sub.sales||'sum',lb=(rs)=>{const x=signupMetrics(vOnlyRows(rs)).byRep;return Object.keys(x).map(k=>Object.assign({rep:k},x[k])).sort((p,q)=>q.revenue-p.revenue);};
  const cols=[{k:'rep',l:'Closer',f:r=>'<b>'+esc(r.rep)+'</b>'},{k:'count',l:'Sales',num:true},{k:'m',l:'Monthly',num:true,hm:true},{k:'y',l:'Yearly',num:true,hm:true},{k:'revenue',l:'Revenue',num:true,f:r=>money(r.revenue)},{k:'commission',l:'Commission',num:true,f:r=>money(r.commission,2)}];
  let h=subs('sales',[['sum','Summary'],['weeks','Pay weeks'],['list','Every sale']]);
  if(sub==='weeks'){
    const W={};all.forEach(r=>{if(r.date)(W[mondayOf(r.date)]||(W[mondayOf(r.date)]=[])).push(r);});   // old weeklyMetrics
    const ks=Object.keys(W).sort().reverse(),show=M.all.weeks?ks:ks.slice(0,6);
    return h+show.map(k=>{const x=signupMetrics(W[k]);return card(esc(shortDay(k))+' to '+esc(shortDay(addDay(k,6))),table('wk'+k,cols,Object.keys(x.byRep).map(n=>Object.assign({rep:n},x.byRep[n])).sort((p,q)=>q.commission-p.commission),{tight:true}),pl(x.count,'sale')+' · '+money(x.revenue)+' · '+money(x.commission,2)+' commission');}).join('')+more('weeks',ks.length,6)+'<div class="note">Logged sales by Monday to Sunday week. What is actually owed is on Payouts.</div>';
  }
  h+=rangeBar();
  const sc=[{k:'date',l:'Day',f:r=>esc(r.date?shortDay(r.date):'-')},{k:'leadName',l:'Lead',f:r=>'<b>'+esc(r.leadName)+'</b>'},{k:'repName',l:'Closer'},{k:'product',l:'Plan',hm:true},{k:'revenue',l:'Revenue',num:true,v:r=>Number(r.revenue)||0,f:r=>money(r.revenue)}];
  if(sub==='list')return h+card('Sales',rows.length?table('mday',sc,rows,Object.assign({def:{k:'date',d:-1},tight:true},lim('list',50)))+more('list',rows.length,50):empty('No sales in these dates.'),pl(rows.length,'sale'));
  h+=hero(esc(b.l)+' · revenue',cu('ms_r',m.revenue,'money'),'<b>'+pl(m.count,'sale')+'</b> logged',stat('Average sale',m.count?money(m.revenue/m.count):'$0')+stat('Commission owed',np==null?'-':money(np,2),money(m.commission,2)+' logged'));
  const pk=Object.keys(plans).sort((a,c)=>plans[c].n-plans[a].n);
  if(pk.length)h+=card('By plan',hbars(pk.map(p=>({name:p.replace('Builder ','B. ').replace('Starter ','S. '),parts:[[plans[p].n,ACC]],value:plans[p].n+' <small>'+money(plans[p].v)+'</small>',tip:{t:p,rows:[[ACC,plans[p].n,'sales'],[PEN,money(plans[p].v),'revenue']]}}))));
  const R=lb(rows),A=lb(all);
  h+=card('Closers, '+esc(b.l.toLowerCase()),R.length?table('mlb',cols,R,{tight:true}):empty('No sales in these dates.'),'Base44 verified only from Dec 1');
  h+=card('Closers, all time',table('mlba',cols,A,{tight:true}),'Base44 verified only from Dec 1');
  return h+'<div class="note">Commission owed = commission on sales Base44 verified in these dates (sales before Dec 1 as logged). Bonuses and what was already paid are on Payouts.</div>';
};
V.tracker=function(){
  const all=trackerData(),names=all.map(d=>d.name),sub=M.sub.tracker||'team',sel=picked('tracker',names),data=all.filter(d=>sel.includes(d.name));
  let h=subs('tracker',[['team','Team'],['rank','Ranking']])+rangeBar();
  if(sub==='rank')return h+card('Ranking',lboard('tracker',all,TC),'pick 3 numbers and their weight')+'<div class="note">1 is best. Overall blends the three ranks by weight.</div>';
  const T=rates(['td','ud','pu','co','hrs','closes','monthly','yearly','rev','comm'].reduce((o,k)=>(o[k]=sum(data,k),o),{}));
  h+=pickBar('tracker',names);if(!data.length)return h+empty('Pick at least one closer.');
  h+=hero('Closes',cu('mt_c',T.closes),'<b>'+pct1(T.closeR)+'</b> of conversations turn into a sale',stat('Revenue',money(T.rev))+stat('Commission',money(T.comm,2)));
  h+=quad([stat('Dials',num(T.td)),stat('Unique leads',num(T.ud)),stat('Pick ups',num(T.pu),pct1(T.d2pu)+' of dials'),stat('Conversations',num(T.co),pct1(T.pu2co)+' of pick ups'),stat('Talk time',T.hrs.toFixed(1)+'h'),stat('Monthly / yearly',T.monthly+' / '+T.yearly),stat('Dials to close',pct1(T.d2cl),pct1(T.u2cl)+' of unique leads'),stat('Average sale',T.closes?money(T.rev/T.closes):'$0',money(T.revPerConvo)+' a convo · '+money(T.revPerDial)+' a dial')]);
  h+=card('By closer',table('mtr',[{k:'name',l:'Closer',f:r=>'<b>'+esc(r.name)+'</b>'},{k:'td',l:'Dials',num:true,f:r=>num(r.td)},{k:'ud',l:'Unique',num:true,hm:true,f:r=>num(r.ud)},{k:'pu',l:'Pick ups',num:true,hm:true,f:r=>num(r.pu)},{k:'co',l:'Convos',num:true,f:r=>num(r.co)},{k:'hrs',l:'Talk',num:true,hm:true,f:r=>r.hrs.toFixed(1)+'h'},{k:'closes',l:'Closes',num:true,f:r=>'<b>'+r.closes+'</b>'},{k:'closeR',l:'Close %',num:true,f:r=>pct1(r.closeR)},{k:'rev',l:'Revenue',num:true,f:r=>money(r.rev)},{k:'comm',l:'Comm.',num:true,hm:true,f:r=>money(r.comm,2)}],data,{tight:true}));
  return h+'<div class="note">Calls come from Close (pick up 5s+, conversation 60s+), sales from logged sales. A day with no Close record uses the closer\'s own EOD report.</div>';
};
V.eod=function(){
  const R=B().setter_reports.filter(r=>r.setterName),ed=M.ed,c=B().cfg,names=tracked(),sel=picked('eod',names);
  const rows=R.filter(r=>inR(r.date)&&sel.includes(r.setterName)).sort((a,b)=>String(b.date).localeCompare(String(a.date))||b._rowIndex-a._rowIndex);
  let h='';
  if(ed||M.sub.eod==='add'){const e=ed||{},o=e.setterName&&!c.setters.includes(e.setterName)?[e.setterName].concat(c.setters):c.setters,n=v=>v==null||v===''?0:v;
    h+=form('eod',ed?'Edit report':'Add a report',F('Base44 Closer','setterName','',e.setterName||'',{opts:o,blank:'Pick a name'})+F('Work date','date','date',e.date||td())+'<div class="w2"><label class="ck"><input type="checkbox" name="didntWorkToday" id="m_nowork"'+(e.didntWorkToday==='Yes'?' checked':'')+'> Did not work this day</label></div>'+
      F('Total dials','totalDials','num',n(e.totalDials))+F('Unique leads dialed','uniqueLeadsDialed','num',n(e.uniqueLeadsDialed))+F('Pick ups','pickUps','num',n(e.pickUps))+'<div></div>'+F('Monthly sales','base44MonthlySales','num',n(e.base44MonthlySales))+F('Yearly sales','base44YearlySales','num',n(e.base44YearlySales))+
      '<div class="w2 note" id="m_auto" style="margin:0"></div>'+F('1 win for the day','winForTheDay','text',e.winForTheDay,{wide:1})+F('1 improvement','improvementForNextDay','text',e.improvementForNextDay,{wide:1}),ed?'Check and update':'Check and submit',ed?esc(e.setterName+', '+prettyDay(e.date)):'posts to the EOD channel',1);
  }else h+='<div class="bar2"><span></span><button class="mk" type="button" data-madd="eod">Add a report</button></div>';
  h+=rangeBar()+pickBar('eod',names);
  h+=card('Submitted reports',rows.length?table('meod',[{k:'date',l:'Day',f:r=>esc(shortDay(r.date))},{k:'setterName',l:'Closer',f:r=>'<b>'+esc(r.setterName)+'</b>'+(r.didntWorkToday==='Yes'?'<div class="why">day off</div>':'')},{k:'totalDials',l:'Dials',num:true,f:r=>num(r.totalDials)},{k:'uniqueLeadsDialed',l:'Unique',num:true,hm:true,f:r=>num(r.uniqueLeadsDialed)},{k:'pickUps',l:'Pick ups',num:true,hm:true,f:r=>num(r.pickUps)},{k:'s',l:'Mo / Yr',num:true,hm:true,v:r=>Number(r.totalLTSalesAuto)||0,f:r=>esc(r.base44MonthlySales||0)+' / '+esc(r.base44YearlySales||0)},{k:'totalLTSalesAuto',l:'Sales',num:true,f:r=>num(r.totalLTSalesAuto)},{k:'ltRevenueAuto',l:'Revenue',num:true,hm:true,f:r=>money(Number(r.ltRevenueAuto)||0)},{k:'w',l:'Win / improvement',nosort:true,hm:true,f:r=>'<div class="why" style="color:#fff">'+esc(r.winForTheDay)+'</div><div class="why">'+esc(r.improvementForNextDay)+'</div>'},
    {k:'x',l:'',nosort:true,num:true,f:r=>'<button class="mk ln" type="button" data-mact="eodedit|'+r._rowIndex+'">Edit</button> <button class="mk ln" type="button" data-mact="eoddel|'+r._rowIndex+'">Delete</button>'}],rows,Object.assign({tight:true},lim('eod',30)))+more('eod',rows.length,30):empty('No reports in these dates.'),pl(rows.length,'report'));
  return h;
};
// old renderHT, renderAgrList, renderHtReports
const HT_TARGET=500000,HT_RATES={Noah:0.10};   // Saad offboarded, removed 17 Dec 2026 (his past deals stay in the tables); Angelo has no rate set on purpose
const shiftOf=iso=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit'}).formatToParts(new Date(iso)).map(x=>[x.type,x.value])),d=p.year+'-'+p.month+'-'+p.day;return Number(p.hour)>=4?d:addDay(d,-1);};
function htCalc(D){
  const all=((D.stats||{}).rows||[]).map(r=>Object.assign({},r,{cd:r.created?shiftOf(r.created):'',wd:r.won?shiftOf(r.won):''})),ir=all.filter(r=>inR(r.cd)),st=(D.stats||{}).stages||[];
  const order=st.length?st.map(x=>x.label):['Webinar Registered','Applied','Call Booked','No Show','Showed - Pitched','Follow Up','Won - High Ticket','Downsell - Base44','DQ','Lost / Unqualified'],cnt={};order.forEach(l=>cnt[l]=0);ir.forEach(r=>{cnt[r.stage]=(cnt[r.stage]||0)+1;});
  const idx=l=>order.indexOf(l),reached=l=>ir.filter(r=>{const i=idx(r.stage);return r.type!=='active'?(i>=0&&idx(l)<=idx('Showed - Pitched')):i>=idx(l);}).length;
  const won=all.filter(r=>r.stage==='Won - High Ticket'&&r.wd&&inR(r.wd)),down=all.filter(r=>r.stage==='Downsell - Base44'&&r.wd&&inR(r.wd)),ym=sd().slice(0,7),month=all.filter(r=>r.stage==='Won - High Ticket'&&(r.wd||'').startsWith(ym)).reduce((t,r)=>t+(r.value||0),0);
  const showed=reached('Showed - Pitched'),booked=reached('Call Booked'),regs=ir.length,owners={};won.forEach(r=>{const o=r.owner||'Unassigned',x=owners[o]||(owners[o]={o,n:0,v:0});x.n++;x.v+=r.value||0;});
  return {all,order,cnt,won,down,month,rev:won.reduce((t,r)=>t+(r.value||0),0),pipe:all.filter(r=>r.type==='active'&&idx(r.stage)>=idx('Call Booked')).reduce((t,r)=>t+(r.value||0),0),regs,booked,showed,closeRate:showed?won.length/showed:0,showRate:booked?showed/booked:0,bookRate:regs?booked/regs:0,paid:ir.filter(r=>r.source==='Paid').length,org:ir.filter(r=>r.source!=='Paid').length,prior:ir.filter(r=>r.prior).length,owners:Object.values(owners)};}
V.ht=function(){
  const D=M.d.ht,sub=M.sub.ht||'pipe',p0=x=>(x*100).toFixed(0)+'%';
  let h='<div class="bar2" style="margin-bottom:0">'+subs('ht',[['pipe','Pipeline'],['calls','Call reports'],['eods','Closer EODs'],['agr','Agreements']])+'<a class="mk" style="text-decoration:none;margin-bottom:16px" href="#more/forms">Fill in a form</a></div>';
  if(D.missing&&D.missing.length)h+='<div class="note" style="margin:0 0 12px">Missing right now: '+esc(D.missing.join(', '))+'</div>';
  if(sub==='pipe'&&!D.stats)return h+empty('Close did not answer, so the pipeline cannot be shown right now. Tap Refresh in a minute.');
  if(sub==='pipe'){
    if(D.stats.unread)h+='<div class="note" style="margin:0 0 12px">'+pl(D.stats.unread,'lead')+' could not be read in Close, so paid, organic and Base44 before may be slightly off.</div>';
    const x=htCalc(D),pc=Math.min(100,x.month/HT_TARGET*100);
    h+=rangeBar()+hero('High ticket revenue',cu('mh_r',x.rev,'money'),'<b>'+pl(x.won.length,'close')+'</b> · '+pl(x.down.length,'Base44 downsell'),stat('Open pipeline',money(x.pipe),'call booked or later')+stat('Close rate',p0(x.closeRate),'of calls that showed'));
    h+=card('This month against '+money(HT_TARGET),'<div class="row" style="border:0;padding-top:0"><b>'+money(x.month)+'</b><span>'+pc.toFixed(1)+'%</span></div><div class="bar" style="margin-top:4px"><div data-w="'+pc+'"></div></div>');
    h+=quad([stat('Registered',num(x.regs),x.paid+' paid · '+x.org+' organic'),stat('Register to booked',p0(x.bookRate)),stat('Show rate',p0(x.showRate)),stat('Base44 before',num(x.prior),'contacted before in Base44')]);
    h+=card('Where they are now',hbars(x.order.map(l=>({name:l.replace('Webinar ','').replace('Won - ','Won ').replace('Downsell - ','Downsell ').replace('Showed - ',''),parts:[[x.cnt[l]||0,l==='Won - High Ticket'?ACC:'#9a9a9a']],value:num(x.cnt[l]||0),tip:{t:l,rows:[[ACC,x.cnt[l]||0,'created in these dates']]}}))),'created in these dates');
    h+=card('High ticket closers',x.owners.length?table('mho',[{k:'o',l:'Closer',f:r=>'<b>'+esc(r.o)+'</b>'},{k:'n',l:'Closes',num:true},{k:'v',l:'Revenue',num:true,f:r=>money(r.v)},{k:'c',l:'Commission',num:true,v:r=>r.v*(HT_RATES[r.o]||0),f:r=>HT_RATES[r.o]!=null?money(r.v*HT_RATES[r.o])+' <span class="dim">'+Math.round(HT_RATES[r.o]*100)+'%</span>':(B().cfg.closers||[]).includes(r.o)?'<span class="dim">rate not set</span>':dash}],x.owners,{def:{k:'v',d:-1}}):empty('No high ticket closes in these dates.'));
    const li=x.all.slice().sort((a,c)=>(c.updated||'').localeCompare(a.updated||'')).slice(0,150);
    return h+card('All opportunities',li.length?table('mhl',[{k:'cd',l:'Created',f:r=>esc(r.cd?shortDay(r.cd):'-')},{k:'name',l:'Name',f:r=>'<a href="https://app.close.com/lead/'+esc(r.lead_id)+'/" target="_blank" rel="noopener"><b>'+esc(r.name)+'</b></a>'},{k:'stage',l:'Stage'},{k:'owner',l:'Owner',hm:true},{k:'source',l:'Source',hm:true,f:r=>esc(r.source||'-')},{k:'prior',l:'Base44 history',hm:true,f:r=>r.prior?esc(r.prior):dash},{k:'value',l:'Value',num:true,f:r=>money(r.value||0)}],li,Object.assign({tight:true},lim('hl',40)))+more('hl',li.length,40):empty('None yet.'),'latest activity first');
  }
  if(sub==='agr'){const by={};((D.agreements||{}).rows||[]).forEach(r=>{const x=by[r['Agreement ID']]||(by[r['Agreement ID']]={});if(r.Status==='Sent')x.sent=r;if(r.Status==='Signed')x.signed=r;});
    const L=Object.values(by).filter(x=>x.sent||x.signed).map(x=>{const r=x.sent||x.signed;return {at:r.At||'',c:r.Client,e:r.Email,t:r['Total USD'],i:r.Instalments,cl:(x.sent||{}).Closer||'',s:x.signed?(x.signed.At||'').slice(0,10):''};});
    return h+card('Client agreements',L.length?table('mag',[{k:'at',l:'Sent',f:r=>esc(r.at?shortDay(r.at):'-')},{k:'c',l:'Client',f:r=>'<b>'+esc(r.c)+'</b><div class="why">'+esc(r.e)+'</div>'},{k:'t',l:'Total',num:true,v:r=>Number(r.t)||0,f:r=>money(Number(r.t)||0)},{k:'i',l:'Payments',num:true,hm:true},{k:'cl',l:'Closer',hm:true},{k:'s',l:'Status',f:r=>r.s?'<span class="st ok">Signed '+esc(shortDay(r.s))+'</span>':'<span class="st pend">Waiting</span>'}],L,{def:{k:'at',d:-1}}):empty('No agreements sent yet.'));}
  const C=(D.reports||{}).call||[],E=(D.reports||{}).eod||[];
  if(sub==='eods')return h+card('Closer EODs',E.length?table('mhe',[{k:'date',l:'Day',f:r=>esc(shortD(r.date))},{k:'closerName',l:'Closer',f:r=>'<b>'+esc(r.closerName)+'</b>'}].concat([['booked','On calendar'],['showed','Showed'],['noShows','No-shows',1],['offers','Offers'],['closes','Closes'],['cash','Cash',1,1],['contract','Contract',1,1]].map(c=>({k:c[0],l:c[1],num:true,hm:!!c[2],v:r=>Number(r[c[0]])||0,f:r=>c[3]?money(Number(r[c[0]])||0):esc(r[c[0]])})),[{k:'blockers',l:'Wins / blockers',nosort:true,hm:true,f:r=>'<div class="why" style="color:#fff">'+esc(r.wins)+'</div><div class="why">'+esc(r.blockers)+'</div>'}]),E.slice().reverse(),{tight:true}):empty('No closer EODs yet.'));
  const ob={};C.forEach(r=>{if(r.objection&&r.objection!=='None')ob[r.objection]=(ob[r.objection]||0)+1;});const top=Object.entries(ob).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]+' ('+x[1]+')').join(', ')||'none yet';
  return h+quad([stat('Calls reported',C.length),stat('Offers made',C.filter(r=>r.offerMade==='Yes').length),stat('Closed',C.filter(r=>r.dealClosed==='Yes').length,'',1),stat('Cash on calls',money(Math.round(C.reduce((t,r)=>t+(parseFloat(r.cash)||0),0))))])+
    card('End of call reports',C.length?table('mhc',[{k:'date',l:'Day',f:r=>esc(shortD(r.date))},{k:'leadName',l:'Lead',f:r=>'<b>'+esc(r.leadName)+'</b><div class="why">'+esc(r.leadEmail)+'</div><div class="why">'+esc(r.notes)+'</div>'},{k:'closerName',l:'Closer',hm:true},{k:'setterName',l:'Booked by',hm:true},{k:'dealClosed',l:'Closed',f:r=>r.dealClosed==='Yes'?'<span class="st ok">Yes</span>':'<span class="st no">No</span>'},{k:'offerMade',l:'Offer',hm:true},{k:'score',l:'Score',num:true,hm:true},{k:'objection',l:'Objection',hm:true},{k:'cash',l:'Cash',num:true,v:r=>parseFloat(r.cash)||0,f:r=>money(parseFloat(r.cash)||0)},{k:'nextStep',l:'Next step',nosort:true,hm:true,f:r=>'<div class="why" style="color:#fff">'+esc(r.nextStep)+'</div><div class="why">'+esc(r.followUp)+'</div>'},{k:'fathom',l:'Call',nosort:true,f:r=>/^https?:/.test(r.fathom||'')?'<a class="acc" href="'+esc(r.fathom)+'" target="_blank" rel="noopener">Watch</a>':dash}],C.slice().reverse(),{tight:true}):empty('No end of call reports yet.'),'top objections: '+esc(top));
};
const shortD=d=>/^\d{4}-\d{2}-\d{2}/.test(d||'')?shortDay(d):String(d||'-');
V.forms=function(){
  if(window.CC_FORM){M.sub.forms=window.CC_FORM;window.CC_FORM='';}   // #eoc / #eod / #agreement links from the old page
  const c=B().cfg,cl=(c.closers||[]).filter(x=>x&&x!=='Saad'&&x!=='Closer 1'),sub=M.sub.forms||'call',cut=new Date(Date.now()-21*864e5).toISOString().slice(0,10);
  const by=['Self-booked (no Base44 closer)'].concat([...new Set(B().signups.filter(r=>(r.date||'')>=cut).map(r=>(r.repName||'').trim()).filter(x=>x&&!/^(blake|setter leads)/i.test(x)))].sort(),['Other']);   // old htrSetters
  const h=subs('forms',[['call','End of call report'],['eod','Closer EOD'],['agr','Send an agreement']]);
  if(sub==='eod')return h+form('hteod','Closer EOD',F('Date','date','date',td())+F('Closer','closerName','',cl[0]||'',{opts:cl})+[['Calls on calendar','booked'],['Calls showed','showed'],['No-shows','noShows'],['Rescheduled','rescheduled'],['Offers made','offers'],['Closes','closes'],['Deposits','deposits'],['Follow-ups booked','followUps'],['Cash collected (USD)','cash'],['Contract value (USD)','contract']].map(x=>F(x[0],x[1],'num','0')).join('')+F('Wins, what went well','wins','area','')+F('Blockers, what to fix','blockers','area',''),'Check and submit','one per closer at the end of each day');
  if(sub==='agr')return h+form('agr','Send an agreement',F('Client full name','name','text','')+F('Client email (same as in Close)','email','email','')+F('Total program price (USD)','total','num','7500')+F('Number of payments','instalments','','3',{opts:['1','2','3','4','5','6']})+F('Closer','closer','',cl[0]||'',{opts:cl}),'Check and send','the client gets an email from Blake with a link to sign');
  return h+form('htcall','End of call report',F('Lead name','leadName','text','')+F('Lead email','leadEmail','email','')+F('Deal closed?','dealClosed','','No',{opts:['No','Yes']})+F('Closer','closerName','',cl[0]||'',{opts:cl})+F('Booked by','setterName','',by[0],{opts:by})+F('Source','source','','Masterclass',{opts:['Masterclass','Paid ads','Organic','Base44 closer booked','Referral','Other']})+F('Date call taken','date','date',td())+F('Call type','callType','','Initial Sales Call',{opts:['Initial Sales Call','Follow-up']})+F('Offer made?','offerMade','','Yes',{opts:['Yes','No']})+F('Qualification score (1-5)','score','','3',{opts:['1','2','3','4','5']})+F('Main objection','objection','','None',{opts:['None','Money','Logistical','Spouse','Timing','Trust','Other']})+F('Cash collected on the call (USD)','cash','num','0')+F('Notes on this lead','notes','area','',{ph:'What happened on the call, where they are at, what the next person needs to know'})+F('Next step','nextStep','text','')+F('Follow-up date','followUp','date','')+F('Fathom link of the call','fathom','url','',{wide:1,ph:'https://'}),'Check and submit','saves here, on the lead in Close and in Discord');
};
// old renderVerification (leadership), its Overview, Sales and Unattributed tabs on one page
const laT=iso=>new Date(iso).toLocaleString('en-US',{timeZone:'America/Los_Angeles',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' LA';
function vTot(rs){const t={logged:0,verified:0,pending:0,notVerified:0,atStake:0,unlogged:0};rs.forEach(r=>{if(r.unlogged){t.unlogged++;return;}t.logged++;if(r.status==='Verified'||r.approved)t.verified++;else if(r.status==='Pending')t.pending++;else{t.notVerified++;t.atStake+=r.commission;}});return t;}
function vDetail(r){const pend=r.status==='Pending'?(r.loggedAt?'logged '+laT(r.loggedAt):'logged on the '+r.date+' shift')+', 8 days end '+laT(r.deadline):'';
  return [pend,r.planDiffers?'Logged '+r.loggedPlan+', Base44 verified '+r.verifiedPlan+', commission paid '+money(r.payable,2):'',r.status==='Pending'?'':r.why,r.confidence?'match: '+r.confidence:'',r.purchaseAt?'bought '+laT(r.purchaseAt)+(r.purchaseCountry?', '+r.purchaseCountry:''):''].filter(Boolean).join(' · ');}
const vTag=s=>s==='Verified'||s==='Approved'?'<span class="st ok">'+s+'</span>':s==='Pending'?'<span class="st pend">Pending</span>':'<span class="st no">'+esc(s)+'</span>';
V.verify=function(){
  const D=M.d.ver,sub=M.sub.verify||'un',un=(D.unattributed||[]).filter(u=>inR(u.date)),open=un.filter(u=>!u.decision&&!u.reversed).length,rows=D.rows.filter(r=>inR(r.date));
  let h=subs('verify',[['un','No closer link ('+open+' to decide)'],['sum','By dates'],['sales','Find a sale']])+rangeBar();
  if(sub==='un'){
    if(!un.length)return h+empty('Every purchase in these dates has a closer link.');
    return h+un.slice().sort((a,b)=>b.at.localeCompare(a.at)).map(u=>card(esc(laT(u.at)),'<div class="row" style="border:0;padding-top:0"><div><b>'+esc(u.plan)+'</b> <span>'+esc(u.country||'no country')+' · link on purchase: '+esc(u.shared||'none')+'</span></div>'+(u.reversed?'<span class="st no">Reversed</span>':u.decision?vTag(u.decision.action==='approve'?'Approved':'Rejected'):'<span class="st pend">Open</span>')+'</div>'+
      (u.decision?'<div class="note" style="margin-top:0">'+esc(u.decision.by)+': '+esc(u.decision.reason)+'</div>':u.reversed?'':(u.matches||[]).map(m=>'<div class="row"><div><b style="display:block">'+esc(m.lead)+'</b><span>'+esc(m.rep)+' · '+esc(m.status)+' · '+(m.loggedAt?'logged '+esc(laT(m.loggedAt)):'logged on the '+esc(shortDay(m.date))+' shift')+' · '+(m.dtMin<60?m.dtMin+' min':Math.round(m.dtMin/6)/10+' h')+' from purchase</span></div><button class="mk" type="button" data-mact="link|'+esc(u.key)+'|'+esc(m.key)+'">Credit this sale</button></div>').join('')+((u.matches||[]).length?'':'<div class="empty">No logged sale matches.</div>')+
        '<div class="act"><button class="mk ln" type="button" data-mact="approve|'+esc(u.key)+'">Credit a closer</button><button class="mk ln" type="button" data-mact="reject|'+esc(u.key)+'">Reject</button></div>'))).join('')+
      '<div class="note">Base44 verified these, but no closer\'s link was on the purchase. Nobody is paid unless you credit it. A possible match is a Pending or Not verified sale with the same plan and country, logged within 24 hours.</div>';
  }
  const t=vTot(rows);
  if(sub==='sum'){
    const b=db(),vr=vRevenue(b),lr=signupMetrics(B().signups.filter(r=>inR(r.date))).revenue,by={};rows.forEach(r=>(by[r.rep]||(by[r.rep]=[])).push(r));
    const R=Object.keys(by).map(rep=>{const x=vTot(by[rep]);return Object.assign({rep,p:x.logged?x.verified/x.logged:0},x);}).sort((a,c)=>c.p-a.p||c.verified-a.verified);
    h+=hero('Verified',cu('mv_v',t.verified)+'<small>of '+t.logged+'</small>',(t.logged?Math.round(t.verified/t.logged*100):0)+'% of logged sales'+(t.unlogged?' · <b>'+t.unlogged+'</b> verified but never logged':''),stat('Pending',t.pending)+stat('Not verified',t.notVerified,money(t.atStake,2)+' commission at stake'));
    h+=quad([stat('Verified revenue',vr==null?'-':money(vr)),stat('Logged revenue',money(lr)),stat('Verified / logged',vr==null||!lr?'-':Math.round(vr/lr*100)+'%')]);
    h+=card('By closer',R.length?table('mvr',[{k:'rep',l:'Closer',f:r=>'<b>'+esc(r.rep)+'</b>'},{k:'logged',l:'Logged',num:true},{k:'verified',l:'Verified',num:true,f:r=>'<span class="acc">'+r.verified+'</span>'},{k:'unlogged',l:'Not logged',num:true,hm:true,f:r=>z(r.unlogged)},{k:'pending',l:'Pending',num:true,f:r=>z(r.pending)},{k:'notVerified',l:'Not verified',num:true,f:r=>z(r.notVerified)},{k:'atStake',l:'At stake',num:true,hm:true,f:r=>r.atStake?money(r.atStake,2):dash},{k:'p',l:'Verified %',num:true,f:r=>r.logged?Math.round(r.p*100)+'%':'-'}],R,{tight:true}):empty('No sales in these dates.'));
    return h+card('How this works','<div class="note" style="margin:0">Commission is paid only on sales Base44 verifies on the closer\'s own link. Pending = waiting for Base44, up to 8 days. Not verified = nothing from Base44 after 8 days, or Base44 reversed it. If a payment arrives late, the sale turns Verified by itself and is paid in the week it arrived. A verified sale the closer forgot to log is still paid. Daily bonuses count logged closes and are kept. Base44 sends no customer name, so purchases are matched by link, day, plan and country.</div>');
  }
  const f=M.vf,reps=[...new Set(D.rows.map(r=>r.rep))].sort(),st=r=>r.approved?'Approved':r.status;
  const L=rows.filter(r=>(!f.rep||r.rep===f.rep)&&(!f.status||st(r)===f.status)&&(!f.q||String(r.lead).toLowerCase().includes(f.q.toLowerCase())));
  h+='<div class="dr2"><select class="fld" data-vf="rep" aria-label="Closer"><option value="">All closers</option>'+reps.map(r=>'<option'+(r===f.rep?' selected':'')+'>'+esc(r)+'</option>').join('')+'</select><select class="fld" data-vf="status" aria-label="Status"><option value="">All statuses</option>'+['Verified','Pending','Not verified'].map(r=>'<option'+(r===f.status?' selected':'')+'>'+r+'</option>').join('')+'</select><input class="fld" type="search" data-vf="q" placeholder="Search a lead" aria-label="Search a lead" value="'+esc(f.q)+'"></div>';
  return h+card('Sales',L.length?table('mvs',[{k:'date',l:'Day',f:r=>esc(shortDay(r.date))},{k:'lead',l:'Lead',f:r=>'<b>'+esc(r.lead)+'</b><div class="why">'+esc(vDetail(r))+'</div>'},{k:'rep',l:'Closer'},{k:'plan',l:'Plan',hm:true},{k:'commission',l:'Commission',num:true,hm:true,f:r=>money(r.commission,2)},{k:'status',l:'Status',v:st,f:r=>vTag(st(r))}],L,Object.assign({def:{k:'date',d:-1},tight:true},lim('vs',60)))+more('vs',L.length,60):empty('No sales match.'),pl(L.length,'sale'));
};
V.disc=function(){   // old renderDisc
  const by={};M.d.disc.rows.filter(r=>inR(r.day)).forEach(r=>{const a=by[r.rep]||(by[r.rep]={rep:r.rep,claimed:0,net:0,reversed:0,pend:0,nv:0,unl:0,plan:0,partial:false});a.claimed+=r.claimed;a.net+=r.net;a.reversed+=r.reversed;a.pend+=r.pending||0;a.nv+=r.notVerified||0;a.unl+=r.unlogged||0;if(r.planMismatch)a.plan++;if(r.status==='partial')a.partial=true;});
  const un=by.Unattributed;delete by.Unattributed;const L=Object.values(by).sort((a,c)=>c.nv-a.nv||c.pend-a.pend||c.claimed-a.claimed),T=k=>sum(L,k);
  return rangeBar()+hero('Not verified',cu('md_n',T('nv'))+'<small>of '+T('claimed')+' logged</small>',pl(T('pend'),'sale')+' still waiting on Base44',stat('Verified',T('net'),'',1)+stat('Verified, not logged',T('unl')))+
    card('By closer',L.length?table('mdi',[{k:'rep',l:'Closer',f:r=>'<b>'+esc(r.rep)+'</b>'+(r.partial?'<div class="why">includes part of Nov 10</div>':'')},{k:'claimed',l:'Logged',num:true,f:r=>z(r.claimed)},{k:'net',l:'Verified',num:true,f:r=>z(r.net)},{k:'reversed',l:'Reversed',num:true,hm:true,f:r=>z(r.reversed)},{k:'pend',l:'Pending',num:true,f:r=>z(r.pend)},{k:'nv',l:'Not verified',num:true,f:r=>r.nv?'<b>'+r.nv+'</b>':dash},{k:'unl',l:'Not logged',num:true,hm:true,f:r=>z(r.unl)},{k:'plan',l:'Wrong plan days',num:true,hm:true,f:r=>z(r.plan)}],L,{tight:true,foot:'<tr><td>Total</td><td class="num">'+T('claimed')+'</td><td class="num">'+T('net')+'</td><td class="num hm">'+T('reversed')+'</td><td class="num">'+T('pend')+'</td><td class="num">'+T('nv')+'</td><td class="num hm">'+T('unl')+'</td><td class="num hm"></td></tr>'}):empty('Nothing in these dates.'))+
    (un?'<div class="note" style="margin:0 0 10px">'+pl(un.net,'verified purchase')+' had no closer link'+(un.reversed?', '+un.reversed+' reversed':'')+'. <a class="acc" href="#more/verify">Decide on them</a></div>':'')+'<div class="note">Pending = logged, still inside its 8 days. Not verified = 8 days with nothing from Base44, or reversed. Not logged = Base44 credited the closer, they never logged it. Before Dec 1 there was no waiting window. Data starts Nov 10.</div>';
};
V.enroll=function(){   // old renderEnroll
  const E=B().enrollments,t=td(),due=[],over=[],up=[],ed=M.ed,act=e=>e.active==='TRUE'||e.active===true;
  E.forEach(e=>{if(act(e))[['P1',e.p1Due,e.p1Amt,e.p1Status],['P2',e.p2Due,e.p2Amt,e.p2Status],['P3',e.p3Due,e.p3Amt,e.p3Status]].forEach(([l,d0,a,st])=>{const d=normDate(d0);if(!d||(st||'Unpaid')==='Paid')return;const x={n:e.name,p:l,a:Number(a)||0,d};if(d===t)due.push(x);else if(d<t)over.push(x);else{x.df=Math.round((Date.parse(d)-Date.parse(t))/864e5);if(M.days===0||x.df<=M.days)up.push(x);}});});
  const list=(a,s)=>a.map((p,i)=>'<div class="row"'+(i?'':' style="border-top:0"')+'><div><b>'+esc(p.n)+'</b> <span>'+p.p+' · '+esc(shortDay(p.d))+(p.df?' · in '+pl(p.df,'day'):'')+'</span></div><b>'+money(p.a)+'</b></div>').join('')||empty(s);
  let h='';
  if(ed||M.sub.enroll==='add'){const e=ed||{},n=v=>v==null||v===''?0:v,st=['Unpaid','Paid','Defaulted'];
    h+=form('enroll',ed?'Edit enrollment':'New enrollment',F('Name','name','text',e.name)+F('Date joined','dateJoined','date',normDate(e.dateJoined)||td())+F('Contract (USD)','contractValue','num',n(e.contractValue))+F('Cash on the call (USD)','ccOnSalesCall','num',n(e.ccOnSalesCall))+F('Duration (weeks)','duration','num',e.duration||26)+F('Payment plan','paymentPlan','',e.paymentPlan||'Triple-Split',{opts:['PIF','Double-Split','Triple-Split']})+[1,2,3].map(i=>'<div class="w2 f3">'+F('Payment '+i+' (USD)','p'+i+'Amt','num',n(e['p'+i+'Amt']))+F('Due','p'+i+'Due','date',normDate(e['p'+i+'Due']))+F('Status','p'+i+'Status','',e['p'+i+'Status']||'Unpaid',{opts:st})+'</div>').join('')+(ed?F('Active','active','',act(e)?'TRUE':'FALSE',{opts:['TRUE','FALSE']}):''),ed?'Check and update':'Check and save','',1);
  }else h+='<div class="bar2"><span></span><button class="mk" type="button" data-madd="enroll">Add an enrollment</button></div>';
  if(!E.length)return h+card('Students',empty('No enrollments in the sheet yet.'));
  h+='<div class="grid">'+card('Overdue',list(over,'Nothing overdue.'),money(over.reduce((s,p)=>s+p.a,0)))+card('Due today',list(due,'Nothing due today.'),money(due.reduce((s,p)=>s+p.a,0)))+'</div>';
  h+=card('Coming up','<div class="chips">'+[7,14,30,60,0].map(d=>'<button type="button" data-mdays="'+d+'" class="'+(M.days===d?'on':'')+'">'+(d?d+' days':'All')+'</button>').join('')+'</div>'+list(up.sort((a,b)=>a.df-b.df),'Nothing coming up.'),money(up.reduce((s,p)=>s+p.a,0)));
  const pay=i=>({k:'p'+i,l:'P'+i,hm:true,v:e=>Number(e['p'+i+'Amt'])||0,f:e=>money(Number(e['p'+i+'Amt'])||0)+' <button class="st" type="button" data-mact="pay|'+e._rowIndex+'|p'+i+'Status">'+esc(e['p'+i+'Status']||'Unpaid')+'</button>'});
  return h+card('Students',table('men',[{k:'active',l:'Status',v:e=>act(e)?0:1,f:e=>'<button class="st '+(act(e)?'okl':'')+'" type="button" data-mact="active|'+e._rowIndex+'">'+(act(e)?'Active':'Inactive')+'</button>'},{k:'name',l:'Name',f:e=>'<b>'+esc(e.name)+'</b><div class="why">joined '+esc(shortD(normDate(e.dateJoined)))+'</div>'},{k:'contractValue',l:'Contract',num:true,v:e=>Number(e.contractValue)||0,f:e=>money(Number(e.contractValue)||0)},{k:'ccOnSalesCall',l:'On call',num:true,hm:true,f:e=>money(Number(e.ccOnSalesCall)||0)},{k:'paymentPlan',l:'Plan',hm:true},pay(1),pay(2),pay(3),{k:'rem',l:'Remaining',num:true,v:e=>(Number(e.contractValue)||0)-(Number(e.ccOnSalesCall)||0),f:e=>money((Number(e.contractValue)||0)-(Number(e.ccOnSalesCall)||0))},{k:'x',l:'',nosort:true,num:true,f:e=>'<button class="mk ln" type="button" data-mact="enredit|'+e._rowIndex+'">Edit</button> <button class="mk ln" type="button" data-mact="enrdel|'+e._rowIndex+'">Delete</button>'}],E,{tight:true}),'tap a status to change it');
};
V.src=function(){   // old renderLeadSource
  const by={};(M.d[key('src')].rows||[]).forEach(x=>by[x.source]=x);
  return rangeBar()+[['paid','Paid ads (/go)'],['organic','Organic (home page)'],['unknown','No page recorded']].map(([k,l])=>{const d=by[k]||{leads:0,closes:0,revenue:0};return card(l,quad([stat('Leads',num(d.leads)),stat('Closes',num(d.closes)),stat('Close rate',(d.leads?Math.round(d.closes/d.leads*1e4)/100:0)+'%','',k==='paid'),stat('Revenue',money(Math.round(d.revenue||0)))]));}).join('')+'<div class="note">Leads created in these dates, and how many of those have a won sale. Source is the Lead Source field in Close.</div>';
};
V.ab=function(){   // old renderAbTest
  const rows=M.d[key('ab')].rows||[],names={organic:'Organic: / (A) against /v2/ (B)',paid:'Paid: /go (A) against /go-v2/ (B)'},tests=['organic','paid'].concat([...new Set(rows.map(r=>r.test))].filter(t=>!names[t]));
  return rangeBar()+tests.map(t=>{const R=rows.filter(x=>x.test===t),vs=names[t]?['A','B']:R.map(x=>x.variant),L=vs.map(v=>R.find(y=>y.variant===v)||{variant:v,visitors:0,modalOpens:0,registrations:0,regRate:0}),best=Math.max.apply(null,L.map(x=>x.regRate));
    return card(esc(names[t]||t),table('mab'+t,[{k:'variant',l:'Page',f:r=>'<b>'+esc(r.variant)+'</b>'},{k:'visitors',l:'Visitors',num:true,f:r=>num(r.visitors)},{k:'modalOpens',l:'Form opens',num:true,hm:true,f:r=>num(r.modalOpens)},{k:'registrations',l:'Registered',num:true,f:r=>num(r.registrations)},{k:'regRate',l:'Rate',num:true,f:r=>'<b'+(best&&r.regRate===best?' class="acc"':'')+'>'+r.regRate+'%</b>'}],L));}).join('')+'<div class="note">Days here are Brisbane days (AEST). Rate = registered / visitors.</div>';
};
V.con=function(){   // the parts of the old Constraints card the main tab leaves out
  const R=M.d[key('con')].report,mins=m=>m==null?'-':m<60?Math.round(m)+'m':Math.floor(m/60)+'h '+String(Math.round(m%60)).padStart(2,'0')+'m',bar='<div class="chips" style="margin-bottom:16px">'+[['today','Today so far'],['yesterday','Yesterday']].map(x=>'<button type="button" data-mcon="'+x[0]+'" class="'+(M.con===x[0]?'on':'')+'">'+x[1]+'</button>').join('')+'</div>';
  if(!R)return bar+empty('The constraint report is not available right now.');
  const T=R.today,A=R.bench,h=R.ht||{},sh=(h.shows||{}).today||{};
  return bar+quad([stat('Meta spend',money(Math.round(T.spendUsd)),'avg '+money(Math.round(A.spendUsd||0))),stat('Cortana leads',num(T.cortana),'avg '+num(A.cortana)),stat('First call',mins(T.speedMed),'avg '+mins(A.speedMed)),stat('Verified revenue',money(T.verifiedUsd),'avg '+money(Math.round(A.verifiedUsd||0)))])+
    card('Base44 Closers',table('mco',[{k:'name',l:'Closer',f:r=>'<b>'+esc(r.name)+'</b>'},{k:'grade',l:'Grade',v:r=>r.any?r.grade:'Z',f:r=>r.any?'<b>'+esc(r.grade)+'</b>':'<span class="dim">no activity</span>'},{k:'dials',l:'Dials',num:true,f:r=>num(r.dials)},{k:'claimed',l:'Claimed',num:true,f:r=>num(r.claimed)},{k:'speedMed',l:'First dial',num:true,f:r=>mins(r.speedMed)},{k:'verified',l:'Verified',num:true},{k:'flags',l:'Flag',nosort:true,hm:true,f:r=>(r.flags||[]).length?'<div class="why" style="color:#fff">'+r.flags.map(f=>esc(f.text)).join('<br>')+'</div>':dash}],R.reps,{tight:true}),'team: '+num(R.teamTotals.dials)+' dials, '+R.teamTotals.pending+' pending ('+money(R.teamTotals.pendingUsd)+')')+
    card('High ticket',quad([stat('Calls booked',h.booked==null?'-':h.booked,'avg '+(h.benchBooked==null?'-':h.benchBooked.toFixed(1))),stat('On the calendar',h.onCal==null?'-':h.onCal),stat('Showed',sh.showed+sh.noShow?sh.showed+' of '+(sh.showed+sh.noShow):'-',sh.showed+sh.noShow?'':'not recorded'),stat('Closed',h.closed==null?'-':h.closed,money(h.cashUsd||0)+' Whop cash')]))+'<div class="note">A 150+ dials, B 112 to 149, C 75 to 111, D under 75. Averages are the 7 days before.</div>';
};
V.hts=function(){   // old Sales Tracker: Sales Stats + Leaderboard, from the closer_reports sheet tab
  const all=B().closer_reports.filter(r=>inR(normDate(r.date))),names=[...new Set(B().cfg.closers.concat(B().closer_reports.map(r=>r.closerName)))].filter(Boolean),sel=picked('hts',names),sub=M.sub.hts||'stats';
  if(!B().closer_reports.length)return card('Closer call stats',empty('No closer daily reports in this sheet tab, so there is nothing to count. High ticket closers report through High ticket forms, and those numbers are under High ticket.'));
  let h=subs('hts',[['stats','Stats'],['rank','Ranking']])+rangeBar();
  if(sub==='rank')return h+card('Ranking',lboard('hts',names.map(n=>Object.assign({name:n},callStats(all.filter(r=>r.closerName===n)))),HC),'pick 3 numbers and their weight');
  const s=callStats(all.filter(r=>sel.includes(r.closerName)));
  return h+pickBar('hts',names)+hero('Total collected',money(s.tc),'<b>'+pl(s.cl,'close')+'</b> from '+pl(s.lc,'live call'),stat('New revenue',money(s.newRev))+stat('New cash',money(s.newCash)))+card('All numbers','<div class="mgrid">'+HC.concat([['b2c','Booked to close','%']]).map(c=>'<div class="row"><span>'+c[1]+'</span><b>'+fmtK(c[2],s[c[0]])+'</b></div>').join('')+'</div>');
};
V.settings=function(){
  const c=B().cfg,st=M.set||(M.set=JSON.parse(JSON.stringify({closers:c.closers,setters:c.setters,packages:c.packages,rev:c.revenueByPlan,com:c.commissionByPlan})));
  const list=(k,l,add)=>'<label>'+l+'</label>'+st[k].map((n,i)=>'<div class="lr"><input class="fld" data-slist="'+k+'|'+i+'" aria-label="'+l+' '+(i+1)+'" value="'+esc(n)+'">'+(st[k].length>1?'<button class="mk ln" type="button" data-sdel="'+k+'|'+i+'">Remove</button>':'')+'</div>').join('')+'<button class="mk ln" type="button" data-sadd="'+k+'">'+add+'</button>';
  let h=card('Team and packages','<form class="frm" data-mform="team" novalidate>'+list('setters','Base44 Closers','Add a Base44 Closer')+list('closers','Closers (high ticket)','Add a closer')+list('packages','Packages','Add a package')+'<div class="msg bad hide" data-ferr></div><div class="act"><button class="mk big" type="submit">Check and save</button></div></form>','names in every form and tracker');
  h+=card('Revenue and commission per plan','<form class="frm" data-mform="plans" novalidate><div class="wrapx"><table class="tbl"><thead><tr><th>Plan</th><th class="num">Revenue</th><th class="num">Commission</th></tr></thead><tbody>'+Object.keys(st.rev).map(p=>'<tr><td><b>'+esc(p)+'</b></td><td class="num"><input class="fld pn" inputmode="decimal" data-splan="rev|'+esc(p)+'" aria-label="'+esc(p)+' revenue" value="'+esc(st.rev[p])+'"></td><td class="num"><input class="fld pn" inputmode="decimal" data-splan="com|'+esc(p)+'" aria-label="'+esc(p)+' commission" value="'+esc(st.com[p]==null?0:st.com[p])+'"></td></tr>').join('')+'</tbody></table></div><div class="msg bad hide" data-ferr></div><div class="act"><button class="mk big" type="submit">Check and save</button></div></form>','new sales only, logged sales keep their amount');
  h+=card('Discord links','<form class="frm mf" data-mform="discord" novalidate><div class="fg">'+[['setterEOD','Base44 Closer EOD reports'],['closerEOD','Closer EOD reports'],['callReports','Call reports'],['dealClosed','Deal closed']].map(x=>F(x[1]+(c.discord[x[0]]?' (set)':' (not set)'),x[0],'url','',{ph:'Paste a new webhook link to '+(c.discord[x[0]]?'replace it':'set it')})).join('')+'</div><div class="msg bad hide" data-ferr></div><div class="act"><button class="mk big" type="submit">Check and save</button></div></form>','saved for the old report forms');
  return h+'<div class="note">EOD reports, call reports and agreements already post to Discord without these links. Every save asks first and keeps a copy of the old settings.</div>';
};

// ---------- loading ----------
function key(d){const b=db();if(d==='src')return 'src_'+b.s+'_'+b.e;if(d==='ab')return 'ab_'+(M.per==='all_time'?'':b.s+'_'+b.e);if(d==='con')return 'con_'+M.con;return d;}
function url(d){const as='&as='+encodeURIComponent(H.urlSlug()),b=db();if(d==='con')return API+'/lead/tab?tab=constraints&which='+M.con+as;return API+'/lead/more?d='+d+as+(d==='src'||(d==='ab'&&M.per!=='all_time')?'&from='+b.s+'&to='+b.e:'');}
function call(u,body){const s=H.sess();if(!s){H.logout();return Promise.reject(new Error('login'));}
  return fetch(u,{method:body?'POST':'GET',headers:Object.assign({Authorization:'Bearer '+s.token},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined}).then(r=>{if(r.status===401){H.expired();throw new Error('login');}return r.json();});}
const tidy=(d,v)=>{if(d==='base'){v.signups.forEach(r=>{r.date=normDate(r.date);});v.setter_reports.forEach(r=>{r.date=normDate(r.date);});}return v;};
// saved copies from the server (see boot() in index.html): put = one of them arrived, got = all of them are in
function put2(k,v,at){if(k==='src'||k==='ab'){M.d[v.key]=v.data;M.at[v.key]=at;return;}if(M.at[k]&&M.at[k]>at)return;M.d[k]=tidy(k,v);M.at[k]=at;M.fresh=true;}
function got(){M.booted=true;const r=M.fresh;M.fresh=false;if(S.tab!=='more'||!page()||M.dirty||S.pay)return;ensure(false);if(r)render();}
function load(d,quiet){const k=key(d);if(M.fly[k])return M.fly[k];delete M.err[k];
  return M.fly[k]=call(url(d)).then(x=>{if(!x.ok)throw new Error(x.error||'Could not load');
    M.d[k]=tidy(d,x.data);if(x.at&&S.mAt)S.mAt[d]=x.at;M.at[k]=Date.now();M.tries[k]=0;}).catch(e=>{if(e.message==='login')return;if(!M.d[k]&&(M.tries[k]=(M.tries[k]||0)+1)<3){delete M.fly[k];return new Promise(ok=>setTimeout(ok,4000)).then(()=>load(d,quiet));}M.tries[k]=0;if(!quiet||!M.d[k])M.err[k]=e.message==='Failed to fetch'?'Could not reach the server.':e.message;}).then(()=>{delete M.fly[k];const P=page();if(S.tab==='more'&&P&&P[3].some(x=>key(x)===k)&&!(M.dirty||S.pay))render();});}
const page=()=>PAGES.find(p=>p[0]===M.page);
function ensure(force){const P=page();if(P)P[3].forEach(d=>{const k=key(d);if(d==='con'&&S.data['constraints_'+M.con]){M.d[k]=S.data['constraints_'+M.con];M.at[k]=S.atLocal['constraints_'+M.con]||0;}if(!force&&!M.d[k]&&!M.booted&&S.bootMore)return;const old=Date.now()-(M.at[k]||0);if(!M.d[k]||force||old>(d==='src'||d==='ab'||d==='ht'?900000:d==='con'?600000:240000))load(d,!!M.d[k]);});}

function render(){
  const body=$('body'),P=page();M.ready='';H.hideTip();
  if(!P){body.innerHTML='<div class="mtiles">'+PAGES.map(p=>'<a class="card mt" href="#more/'+p[0]+'"><b>'+p[1]+'</b><span>'+p[2]+'</span></a>').join('')+'</div>';body.className='enter';$('foot').textContent='';document.body.setAttribute('data-loaded','more');return;}
  const ks=P[3].map(key),miss=ks.filter(k=>!M.d[k]),err=ks.map(k=>M.err[k]).filter(Boolean)[0];
  let h='<div class="mhead"><a class="btn" href="#more">More</a><h1>'+P[1]+'</h1><button class="btn" type="button" data-mref>'+(ks.some(k=>M.fly[k])&&!miss.length?'Refreshing':'Refresh')+'</button></div>';
  if(M.msg)h+='<div class="mmsg'+(M.bad?' bad':'')+'" role="status">'+esc(M.msg)+'</div>';
  if(miss.length){h+=(P[4]?rangeBar():'')+(err&&!miss.some(k=>M.fly[k])?empty(esc(err)+' <button class="mk ln" type="button" data-mref>Try again</button>'):(M.page==='src'?'<div class="skel" style="padding:0 0 14px">Counting leads in Close, this can take up to a minute. Very long ranges take a few minutes.</div>':M.page==='con'?'<div class="skel" style="padding:0 0 14px">The constraint report can take up to a minute the first time.</div>':'')+'<div class="skg">'+[90,84,220].map(x=>'<div class="sk" style="height:'+x+'px"></div>').join('')+'</div>');}
  else{try{h+=V[M.page]();}catch(e){console.error(e);h+=empty('This view could not be drawn. Refresh and try again.');}}
  body.innerHTML=h;body.className='';H.animateNums(body,'more_'+M.page);H.settle(body);S.seen['more_'+M.page]=true;auto();
  if(!miss.length){document.body.setAttribute('data-loaded','more_'+M.page);$('foot').textContent='Updated '+new Date(Math.min.apply(null,ks.map(k=>M.at[k]))).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · leadership only';}else{document.body.removeAttribute('data-loaded');$('foot').textContent='';}
}
function open(p){p=PAGES.some(x=>x[0]===p)?p:'';if(p!==M.page){M.page=p;M.msg='';M.ed=null;M.dirty=false;M.set=null;M.sub.eod=M.sub.enroll='';window.scrollTo(0,0);}
  if(p==='con'&&!M.picked)M.con=H.early()?'yesterday':'today';
  if(p)ensure(false);render();}

// ---------- confirm step: nothing is sent before the second, separate button ----------
function ask(o){S.drawer='ask';S.pay={busy:false};M.q=o;H.hideTip();$('drawer').classList.remove('hide');paintAsk('');$('drawerIn').scrollTop=0;}
function paintAsk(err,again){const o=M.q;$('drawerIn').className='in';$('drawerIn').innerHTML='<div class="dh"><div><h3 style="font-size:26px">'+esc(o.title)+'</h3>'+(o.big?'<div class="s" style="font-size:15px;color:'+(o.off?'#fff':'var(--acc)')+'">'+esc(o.big)+'</div>':'')+'</div><button class="btn" type="button" data-dx>Close</button></div>'+(o.off?'<div class="frm"><div class="wn" style="margin:0 0 14px;color:#fff">'+esc(o.off)+'</div></div>':'')+
  '<form class="card frm" id="askForm">'+(o.lines||[]).map((l,i)=>'<div class="row"'+(i?'':' style="border-top:0;padding-top:0"')+'><span>'+esc(l[0])+'</span><b style="text-align:right;overflow-wrap:anywhere">'+esc(l[1])+'</b></div>').join('')+(o.extra||'')+(o.warn?'<div class="wn">'+esc(o.warn)+'</div>':'')+'<div class="msg bad'+(err?'':' hide')+'" id="askMsg" role="alert">'+esc(err)+'</div><div class="act"><button class="mk big" type="submit">'+esc(again?'Save it anyway':o.yes)+'</button></div><div class="act" style="margin-top:8px"><button class="mk ln big" type="button" data-dx>'+(o.no||'Go back')+'</button></div></form>';M.again=!!again;}
function send(b,reload){
  const f=$('askForm'),x=S.pay,ex=vals(f);if(x.busy)return;x.busy=true;$('askMsg').classList.add('hide');
  Array.prototype.forEach.call(f.querySelectorAll('button,input,select'),e=>e.disabled=true);f.querySelector('[type=submit]').textContent='Saving...';
  const done=(ok,msg,d)=>{x.busy=false;if(!ok){paintAsk(msg,d&&d.dup);return;}
    H.closeDrawer();M.msg=msg;M.bad=false;M.ed=null;M.dirty=false;M.set=null;M.sub.eod=M.sub.enroll='';if(M.page==='verify'){H.saved();H.dropData('verification');H.dropData('payouts');H.dropData('period_');S.warmed=false;}render();window.scrollTo(0,0);(reload||['base']).forEach(k=>load(k,true));};
  call(API+'/lead/more?as='+encodeURIComponent(H.urlSlug()),Object.assign({},b,ex,M.again?{sure:true}:{})).then(d=>done(!!d.ok,d.ok?d.message:(d.error||'Nothing was saved.'),d)).catch(()=>done(false,'Lost the connection before the server answered. Refresh and check before trying again.'));
}
$('drawerIn').addEventListener('submit',e=>{if(e.target.id!=='askForm')return;e.preventDefault();const o=M.q;if(o.check){const m=o.check(vals(e.target));if(m){$('askMsg').textContent=m;$('askMsg').classList.remove('hide');return;}}send(o.body,o.reload);});

const row=(tab,i)=>B()[tab].find(r=>r._rowIndex===Number(i));
const offDay=d=>d!==td()?'This is not today\'s shift day ('+prettyDay(td())+'). Is the date right?':'';
const N=v=>Number(v)||0;
const SUBMIT={
  eod(d){const need=[['setterName','Base44 Closer'],['date','Work date'],['totalDials','Total dials'],['uniqueLeadsDialed','Unique leads dialed'],['pickUps','Pick ups'],['base44MonthlySales','Monthly sales'],['base44YearlySales','Yearly sales'],['winForTheDay','Win for the day'],['improvementForNextDay','Improvement']].find(x=>!d[x[0]]);
    if(need)return '"'+need[1]+'" is required.';if(N(d.totalDials)<N(d.uniqueLeadsDialed))return 'Total dials cannot be less than unique leads dialed.';
    ask({title:M.ed?'Update this report?':'Submit this report?',big:prettyDay(d.date),off:offDay(d.date),lines:[['Base44 Closer',d.setterName],['Did not work',d.didntWorkToday],['Total dials',N(d.totalDials)],['Unique leads',N(d.uniqueLeadsDialed)],['Pick ups',N(d.pickUps)],['Monthly sales',N(d.base44MonthlySales)],['Yearly sales',N(d.base44YearlySales)],['Win',d.winForTheDay],['Improvement',d.improvementForNextDay]],yes:M.ed?'Yes, update it':'Yes, submit it',body:{action:'eod_save',data:d,row:M.ed?M.ed._rowIndex:undefined,sig:M.ed?M.ed._sig:undefined}});},
  enroll(d){if(!d.name)return '"Name" is required.';ask({title:M.ed?'Update '+d.name+'?':'Add '+d.name+'?',lines:[['Joined',d.dateJoined],['Contract',money(N(d.contractValue))],['Cash on the call',money(N(d.ccOnSalesCall))],['Plan',d.paymentPlan]].concat([1,2,3].map(i=>['Payment '+i,money(N(d['p'+i+'Amt']))+(d['p'+i+'Due']?' due '+d['p'+i+'Due']:'')+', '+d['p'+i+'Status']])),yes:'Yes, save it',body:{action:'enroll_save',data:d,row:M.ed?M.ed._rowIndex:undefined,sig:M.ed?M.ed._sig:undefined}});},
  htcall(d){const need=[['leadName','Lead name'],['leadEmail','Lead email'],['date','Date call taken'],['notes','Notes on this lead'],['nextStep','Next step'],['fathom','Fathom link']].find(x=>!d[x[0]]);if(need)return '"'+need[1]+'" is required.';
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.leadEmail))return 'Lead email does not look right.';if(!/^https?:\/\//i.test(d.fathom))return 'Fathom link should start with https://';
    ask({title:'Submit this call report?',big:prettyDay(d.date),lines:[['Lead',d.leadName+', '+d.leadEmail],['Deal closed',d.dealClosed],['Closer',d.closerName],['Booked by',d.setterName],['Offer made',d.offerMade],['Cash',money(N(d.cash))],['Next step',d.nextStep]],warn:'It is added to the lead in Close and posted in Discord.',yes:'Yes, submit it',reload:['ht'],body:{action:'ht_call',data:d}});},
  hteod(d){if(!d.date||!d.closerName)return 'Date and closer are required.';if(N(d.showed)>N(d.booked))return 'Calls showed cannot be more than calls on calendar.';if(N(d.closes)>N(d.offers))return 'Closes cannot be more than offers made.';
    ask({title:'Submit this closer EOD?',big:prettyDay(d.date),off:offDay(d.date),lines:[['Closer',d.closerName],['Calls on calendar',d.booked],['Showed',d.showed],['No-shows',d.noShows],['Rescheduled',d.rescheduled],['Offers',d.offers],['Closes',d.closes],['Deposits',d.deposits],['Cash collected',money(N(d.cash))],['Contract value',money(N(d.contract))]],yes:'Yes, submit it',reload:['ht'],body:{action:'ht_eod',data:d}});},
  agr(d){d.total=d.total.replace(/[^\d.]/g,'');if(d.name.length<2||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)||!(N(d.total)>0))return 'Name, email and total are required.';
    ask({title:'Send the agreement to '+d.name+'?',lines:[['Email',d.email],['Total',money(N(d.total))],['Payments',d.instalments],['Closer',d.closer]],warn:'The client gets the email straight away. This cannot be undone.',yes:'Yes, send it',reload:['ht'],body:{action:'agreement',data:d}});},
  team(){const c=B().cfg,w=M.set,diff=(k,l)=>{const a=c[k],b=w[k].map(x=>x.trim()).filter(Boolean),o=[],add=b.filter(x=>!a.includes(x)),rem=a.filter(x=>!b.includes(x));if(add.length)o.push([l+' added',add.join(', ')]);if(rem.length)o.push([l+' removed',rem.join(', ')]);if(!add.length&&!rem.length&&a.join('|')!==b.join('|'))o.push([l,'order changed']);return o;};
    const L=diff('setters','Base44 Closers').concat(diff('closers','Closers'),diff('packages','Packages'));if(!L.length)return 'Nothing changed.';
    ask({title:'Save the team lists?',lines:L,warn:'Daily jobs use these names too, for example who is expected to file an EOD.',yes:'Yes, save',body:{action:'set_team',setters:w.setters,closers:w.closers,packages:w.packages,was:{setters:c.setters,closers:c.closers,packages:c.packages}}});},
  plans(){const c=B().cfg,w=M.set,L=[];for(const p in w.rev){for(const [a,o,l] of [[w.rev,c.revenueByPlan,'revenue'],[w.com,c.commissionByPlan,'commission']]){if(String(a[p]).trim()===''||!isFinite(Number(a[p]))||Number(a[p])<0)return 'Check the '+l+' for '+p+'.';if(Number(a[p])!==Number(o[p]||0))L.push([p+' '+l,money(Number(o[p]||0),2)+' to '+money(Number(a[p]),2)]);}}
    if(!L.length)return 'Nothing changed.';ask({title:'Change plan amounts?',lines:L,warn:'New sales use these amounts from now on. This changes what closers earn.',yes:'Yes, change them',body:{action:'set_plans',revenueByPlan:w.rev,commissionByPlan:w.com,was:{revenueByPlan:c.revenueByPlan,commissionByPlan:c.commissionByPlan}}});},
  discord(d){const k=Object.keys(d).filter(x=>d[x]);if(!k.length)return 'Paste at least one link.';if(k.some(x=>!/^https:\/\/(\w+\.)?discord(app)?\.com\/api\/webhooks\//.test(d[x])))return 'That is not a Discord webhook link.';ask({title:'Save Discord links?',lines:k.map(x=>[{setterEOD:'Base44 Closer EOD reports',closerEOD:'Closer EOD reports',callReports:'Call reports',dealClosed:'Deal closed'}[x],'new link']),yes:'Yes, save',body:{action:'set_discord',discord:d}});}
};
const DO={
  eodedit(i){M.ed=row('setter_reports',i);M.msg='';render();window.scrollTo({top:0,behavior:'smooth'});},
  eoddel(i){const r=row('setter_reports',i);ask({title:'Delete this report?',big:prettyDay(r.date),lines:[['Base44 Closer',r.setterName],['Dials',r.totalDials],['Sales',r.totalLTSalesAuto]],warn:'It is removed from the sheet. A copy is kept in the HQ log.',yes:'Yes, delete it',body:{action:'eod_del',row:r._rowIndex,sig:r._sig}});},
  enredit(i){M.ed=row('enrollments',i);M.msg='';render();window.scrollTo({top:0,behavior:'smooth'});},
  enrdel(i){const r=row('enrollments',i);ask({title:'Delete '+r.name+'?',lines:[['Contract',money(N(r.contractValue))]],warn:'It is removed from the sheet. A copy is kept in the HQ log.',yes:'Yes, delete it',body:{action:'enroll_del',row:r._rowIndex,sig:r._sig}});},
  active(i){const r=row('enrollments',i),on=r.active==='TRUE'||r.active===true;ask({title:'Set '+r.name+' to '+(on?'inactive':'active')+'?',yes:'Yes',body:{action:'enroll_set',row:r._rowIndex,sig:r._sig,field:'active',value:on?'FALSE':'TRUE'}});},
  pay(i,f){const r=row('enrollments',i),c=r[f]||'Unpaid',nx=c==='Unpaid'?'Paid':c==='Paid'?'Defaulted':'Unpaid';ask({title:r.name+': payment '+f.charAt(1),lines:[['Now',c],['Change to',nx]],yes:'Yes, set to '+nx,body:{action:'enroll_set',row:r._rowIndex,sig:r._sig,field:f,value:nx}});},
  link(k,s){const u=M.d.ver.unattributed.find(x=>x.key===k),m=u.matches.find(x=>x.key===s);ask({title:'Credit this purchase to '+m.lead+'?',lines:[['Base44 Closer',m.rep],['Plan',u.plan],['Bought',laT(u.at)]],warn:'The sale becomes Verified and its commission becomes payable.',yes:'Yes, credit it',reload:['ver','base'],body:{action:'link',key:k,saleKey:s}});},
  approve(k){const u=M.d.ver.unattributed.find(x=>x.key===k);ask({title:'Credit a closer',lines:[['Plan',u.plan],['Bought',laT(u.at)]],extra:F('Base44 Closer','assignTo','','',{opts:M.d.ver.team.filter(n=>n!=='Saad'),blank:'Pick a name'})+F('Reason','reason','text',''),warn:'That closer is paid the commission for this purchase.',yes:'Yes, credit them',check:v=>!v.assignTo?'Pick the Base44 Closer.':!v.reason?'A reason is required.':'',reload:['ver','base'],body:{action:'approve',key:k}});},
  reject(k){const u=M.d.ver.unattributed.find(x=>x.key===k);ask({title:'Reject this purchase?',lines:[['Plan',u.plan],['Bought',laT(u.at)]],extra:F('Reason','reason','text',''),warn:'Nobody is paid for it.',yes:'Yes, reject it',check:v=>!v.reason?'A reason is required.':'',reload:['ver','base'],body:{action:'reject',key:k}});}
};
// old updateB44Auto / toggleNoWork
function auto(){const f=document.querySelector('[data-mform="eod"]');if(!f)return;const e=f.elements,off=e.didntWorkToday.checked;['totalDials','uniqueLeadsDialed','pickUps','base44MonthlySales','base44YearlySales'].forEach(k=>{e[k].disabled=off;if(off)e[k].value=0;});
  const m=N(e.base44MonthlySales.value),y=N(e.base44YearlySales.value),R=B().cfg.revenueByPlan||{};$('m_auto').textContent='Total '+(m+y)+' sales'+(R['Builder Monthly']&&R['Builder Yearly']?', '+money(m*R['Builder Monthly']+y*R['Builder Yearly'])+' revenue':'');}

const body=$('body'),on=(t,s)=>t.closest&&t.closest('['+s+']');
body.addEventListener('submit',e=>{const f=e.target,k=f.getAttribute('data-mform');if(!k)return;e.preventDefault();const er=f.querySelector('[data-ferr]'),m=SUBMIT[k](vals(f));er.textContent=m||'';er.classList.toggle('hide',!m);});
let vq=null;
body.addEventListener('input',e=>{if(S.tab!=='more')return;const t=e.target;if(t.form&&t.form.hasAttribute('data-mform'))M.dirty=true;
  if(t.form&&t.form.getAttribute('data-mform')==='eod')auto();
  let a;if((a=t.getAttribute('data-slist'))){a=a.split('|');M.set[a[0]][+a[1]]=t.value;}
  if((a=t.getAttribute('data-splan'))){a=a.split('|');M.set[a[0]][a[1]]=t.value;}
  if(t.getAttribute('data-vf')==='q'){M.vf.q=t.value;clearTimeout(vq);vq=setTimeout(()=>{render();const x=body.querySelector('[data-vf="q"]');if(x){x.focus();x.setSelectionRange(x.value.length,x.value.length);}},250);}});
body.addEventListener('change',e=>{if(S.tab!=='more')return;const t=e.target;let a;
  const re=()=>{if(!M.dirty||confirm('Leave the form? What you typed is lost.')){M.dirty=false;M.ed=null;M.sub.eod='';ensure(false);render();}else render2(t);};
  if(t.id==='mPer'){M.prev=M.per;M.per=t.value;if(M.per==='custom'&&!M.cs){M.cs=sd().slice(0,8)+'01';M.ce=sd();}put('per',M.per);put('cs',M.cs);put('ce',M.ce);re();return;}
  if(t.id==='mFrom'||t.id==='mTo'){if(!t.value)return;M[t.id==='mFrom'?'cs':'ce']=t.value;put('cs',M.cs);put('ce',M.ce);re();return;}
  if((a=t.getAttribute('data-lbc'))){a=a.split('|');M.lb[a[0]].c[+a[1]]=t.value;render();return;}
  if((a=t.getAttribute('data-lbw'))){a=a.split('|');M.lb[a[0]].w[+a[1]]=Number(t.value)||0;render();return;}
  if((a=t.getAttribute('data-vf'))&&a!=='q'){M.vf[a]=t.value;render();}});
function render2(t){if(t.id==='mPer'&&M.prev){M.per=M.prev;put('per',M.per);t.value=M.per;}}
body.addEventListener('click',e=>{if(S.tab!=='more')return;const t=e.target;let el,a;
  if((el=on(t,'data-mref'))){M.msg='';ensure(true);render();return;}
  if((el=on(t,'data-msub'))){a=el.getAttribute('data-msub').split('|');M.sub[a[0]]=a[1];M.msg='';M.dirty=false;render();return;}
  if((el=on(t,'data-mall'))){a=el.getAttribute('data-mall');M.all[a]=!M.all[a];render();return;}
  if((el=on(t,'data-mpick'))){a=el.getAttribute('data-mpick').split('|');const names=a[0]==='hts'?[...new Set(B().cfg.closers.concat(B().closer_reports.map(r=>r.closerName)))]:tracked();let s=(M.sel[a[0]]||names).slice();if(a[1]==='*')s=names.every(n=>s.includes(n))?[]:null;else if(s.includes(a[1]))s=s.length===names.length?[a[1]]:s.filter(n=>n!==a[1]);else s.push(a[1]);M.sel[a[0]]=s;render();return;}
  if((el=on(t,'data-madd'))){M.sub[el.getAttribute('data-madd')]='add';M.ed=null;M.msg='';render();return;}
  if(on(t,'data-mcancel')){M.ed=null;M.sub.eod=M.sub.enroll='';M.dirty=false;render();return;}
  if((el=on(t,'data-mdays'))){M.days=+el.getAttribute('data-mdays');render();return;}
  if((el=on(t,'data-mcon'))){M.picked=true;M.con=el.getAttribute('data-mcon');ensure(false);render();return;}
  if((el=on(t,'data-sadd'))){a=el.getAttribute('data-sadd');M.set[a].push('');M.dirty=true;render();const L=body.querySelectorAll('[data-slist^="'+a+'|"]');L[L.length-1].focus();return;}
  if((el=on(t,'data-sdel'))){a=el.getAttribute('data-sdel').split('|');M.set[a[0]].splice(+a[1],1);M.dirty=true;render();return;}
  if((el=on(t,'data-mact'))){const s=el.getAttribute('data-mact'),i=s.indexOf('|'),k=s.slice(0,i);a=s.slice(i+1);if(k==='link'){const j=a.indexOf('|',a.indexOf('|')+1);DO.link(a.slice(0,j),a.slice(j+1));}else if(k==='approve'||k==='reject')DO[k](a);else DO[k].apply(null,a.split('|'));return;}
});
// background preload after the HQ tabs: the one set most More pages read. The others (Close, Google heavy) load when opened.
window.HQMore={open,put:put2,got,render:()=>{if(!M.dirty)render();},tick:()=>{if(!M.dirty&&!S.pay&&page()&&M.page!=='src')ensure(false);},_m:M,_v:{signupMetrics:r=>signupMetrics(r),trackerData,htCalc,db,netPayable,vOnlyRows,callStats,vTot,key}};
})();
