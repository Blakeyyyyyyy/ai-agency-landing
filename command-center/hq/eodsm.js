// HQ tab "EOD Report Sales Manager" (Ellis, for Blake, 18 Dec 2026). Ellis fills in one report per date, covering
// 12:00am to 9:00pm PT (Los Angeles) that date, the same evening (window changed 18 Dec 2026; older reports saved on the
// 4am-4am shift keep their numbers and show as such). Blake reads them. The server (relay api/cc2/lead/eodsm.js) decides who may open, read and save: everyone
// else gets 403 there, whatever this page shows. Numbers for a shift come from the same maths as the old EOD report.
(function(){
'use strict';
const H=window.HQX,$=H.$,esc=H.esc,API=H.API;
const E={list:null,me:null,day:'',nums:{},numsErr:{},loading:false,open:'',msg:'',bad:false,busy:false,res:'',dirty:false,form:{}};
const usd=n=>n==null||isNaN(n)?'-':'USD '+Math.round(Number(n)).toLocaleString('en-US');
const int=n=>n==null||n===''||isNaN(n)?'-':Math.round(Number(n)).toLocaleString('en-US');
const pday=d=>{try{return new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric',year:'numeric'});}catch(e){return d;}};
const when=iso=>{const t=Date.parse(iso);return isNaN(t)?'':new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});};
const WIN='12:00am to 9:00pm PT';
const winOf=r=>r&&r.window?WIN:'4am to 4am shift';
const card=(h,b,tag)=>'<div class="card" style="margin-bottom:16px"><h2>'+h+(tag?' <span class="tag">'+tag+'</span>':'')+'</h2>'+b+'</div>';
const stat=(k,v,s,acc)=>'<div class="stat"><div class="k">'+k+'</div><div class="v'+(acc?' acc':'')+'">'+v+'</div>'+(s?'<div class="s">'+s+'</div>':'')+'</div>';
const para=t=>esc(t).replace(/\n/g,'<br>');
// Per closer for the shift (18 Dec 2026, Ellis): closes, plan split, revenue (our cut), dials, not yet verified.
// Same logged sales as the totals, so the closes column adds up to the team total. Old reports have no list: section left out.
const PL=[['Builder Monthly','B. Monthly'],['Builder Yearly','B. Yearly'],['Starter Yearly','S. Yearly']];
function closerTable(L){
  if(!Array.isArray(L)||!L.length)return '';
  const other=L.some(o=>o.plans&&o.plans.Other>0),unv=L.some(o=>o.unverified!=null);
  const tot={closes:0,revenue:0,dials:0,unverified:0,plans:{}};
  let h='<div class="wrapx" style="margin-top:12px"><table class="tbl"><thead><tr><th>Closer</th><th class="num">Closes</th>'+PL.map(p=>'<th class="num" title="'+p[0]+'">'+p[1]+'</th>').join('')+(other?'<th class="num">Other</th>':'')+'<th class="num">Revenue</th><th class="num">Dials</th>'+(unv?'<th class="num" title="Logged but not yet Base44-verified">Unverified</th>':'')+'</tr></thead><tbody>';
  for(const o of L){
    const pl=o.plans||{};
    tot.closes+=o.closes||0;tot.revenue+=Number(o.revenue)||0;tot.dials+=o.dials||0;tot.unverified+=o.unverified||0;
    for(const k of [...PL.map(p=>p[0]),'Other'])tot.plans[k]=(tot.plans[k]||0)+(pl[k]||0);
    h+='<tr><td><b>'+esc(o.name)+'</b></td><td class="num'+(o.closes?' acc':'')+'"><b>'+int(o.closes)+'</b></td>'+PL.map(p=>'<td class="num">'+(pl[p[0]]?int(pl[p[0]]):'<span class="dim">0</span>')+'</td>').join('')+(other?'<td class="num">'+int(pl.Other||0)+'</td>':'')+'<td class="num">'+usd(o.revenue)+'</td><td class="num">'+int(o.dials)+'</td>'+(unv?'<td class="num">'+(o.unverified?int(o.unverified):'<span class="dim">0</span>')+'</td>':'')+'</tr>';
  }
  h+='<tr><td><b>Team</b></td><td class="num"><b>'+int(tot.closes)+'</b></td>'+PL.map(p=>'<td class="num"><b>'+int(tot.plans[p[0]])+'</b></td>').join('')+(other?'<td class="num"><b>'+int(tot.plans.Other)+'</b></td>':'')+'<td class="num"><b>'+usd(tot.revenue)+'</b></td><td class="num"><b>'+int(tot.dials)+'</b></td>'+(unv?'<td class="num"><b>'+int(tot.unverified)+'</b></td>':'')+'</tr>';
  return '<b style="display:block;margin-top:14px;color:var(--acc);font-size:12px;font-family:var(--mono)">BY CLOSER</b>'+h+'</tbody></table></div>'+dealLines(L);
}
// Deal lines per closer (18 Dec 2026, Ellis): one line per sale they closed that shift, from the same logged sales, so the
// lines always equal the closer's closes. Time is Los Angeles (when the #signups card was posted). Old reports have no deals.
const tLA=iso=>{const t=Date.parse(iso);return isNaN(t)?'':new Date(t).toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'})+' LA';};
const usd2=n=>{const v=Number(n);return isNaN(v)?'-':'USD '+v.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2});};
function dealLines(L){
  const C=L.filter(o=>Array.isArray(o.deals)&&o.deals.length);
  if(!C.length)return '';
  let h='<b style="display:block;margin-top:14px;color:var(--acc);font-size:12px;font-family:var(--mono)">DEALS BY CLOSER</b><div style="margin-top:6px">';
  for(const o of C){
    const n=o.deals.length,u=o.deals.filter(d=>d.unverified).length;
    h+='<details style="border-bottom:1px solid var(--line,rgba(127,127,127,.25));padding:6px 0"><summary style="cursor:pointer"><b>'+esc(o.name)+'</b> <span class="dim">'+n+' deal'+(n===1?'':'s')+', '+usd2(o.deals.reduce((s,d)=>s+(Number(d.revenue)||0),0))+(u?', '+u+' unverified':'')+'</span></summary><div style="padding:4px 0 2px 14px">';
    for(const d of o.deals){
      h+='<div style="display:flex;flex-wrap:wrap;gap:4px 12px;padding:3px 0;font-size:13px"><span style="min-width:120px"><b>'+esc(d.plan||'Other')+'</b></span><span class="num" style="min-width:80px">'+usd2(d.revenue)+'</span><span class="dim" style="min-width:76px">'+(d.at?esc(tLA(d.at)):'time n/a')+'</span>'+(d.first?'<span>'+esc(d.first)+'</span>':'')+(d.unverified?'<span class="tag" title="Logged but not yet Base44-verified">unverified</span>':'')+'</div>';
    }
    h+='</div></details>';
  }
  return h+'</div>';
}
function req(path,opt){
  const s=H.sess();if(!s){H.logout();return Promise.reject(new Error('login'));}
  opt=opt||{};opt.headers=Object.assign({Authorization:'Bearer '+s.token},opt.body?{'Content-Type':'application/json'}:{});
  return fetch(API+'/lead/eodsm?'+path+'&as='+encodeURIComponent(H.urlSlug()),opt).then(r=>{
    if(r.status===401){H.expired();throw new Error('login');}
    return r.json().then(d=>{if(r.status===403&&!opt.body){d.denied=true;}return d;});
  });
}
function cur(){return (E.list||[]).find(r=>r.day===E.day)||null;}
function load(){
  E.loading=true;
  return req('d=list').then(d=>{
    E.loading=false;
    if(d.denied){E.denied=true;render();return;}
    if(!d.ok){E.msg=d.error||'Could not load';E.bad=true;render();return;}
    E.list=d.reports;E.me=d.me;E.today=d.today;E.target=d.target;
    if(!E.day){E.day=d.defaultDay;pick(E.day);}
    render();
  }).catch(e=>{E.loading=false;if(e.message!=='login'){E.msg='Could not reach the server. Try again.';E.bad=true;render();}});
}
function numbers(day){
  if(E.nums[day]||E.nums[day]===0)return;
  E.nums[day]=0;delete E.numsErr[day];
  req('d=numbers&day='+day).then(d=>{
    if(d.ok){E.nums[day]=d.numbers;}else{delete E.nums[day];E.numsErr[day]=d.error||'Could not load the numbers';}
    if(E.day===day){if(!E.res&&d.ok&&!cur())E.res=d.numbers.hit?'HIT':'MISSED';render();}
  }).catch(()=>{delete E.nums[day];E.numsErr[day]='Could not reach the server.';if(E.day===day)render();});
}
function pick(day){
  E.day=day;E.msg='';E.dirty=false;const c=cur();
  E.form=c?{why:c.why,changes:c.changes,notes:c.notes}:{why:'',changes:'',notes:''};
  E.res=c?c.result:(E.nums[day]?(E.nums[day].hit?'HIT':'MISSED'):'');
  if(E.me&&E.me.canWrite)numbers(day);
}
function numsBlock(day){
  const n=E.nums[day];
  if(E.numsErr[day])return '<div class="msg bad">'+esc(E.numsErr[day])+' <button class="mk ln" type="button" data-eretry>Try again</button></div>';
  if(!n)return '<div class="skg"><div class="sk" style="height:84px"></div></div><div class="s" style="color:var(--mut);font-size:12px;margin-top:6px">Pulling the numbers for '+WIN+' from Close and the sheets (about 15 seconds)...</div>';
  const gap=n.revenue-n.target;
  let h='<div class="mgrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">'+
    stat('Revenue',usd(n.revenue),'of '+usd(n.target)+' target, '+(gap>=0?'over by '+usd(gap):'short by '+usd(-gap)),n.hit)+
    stat('Base44 (our cut)',usd(n.b44),int(n.closes)+' sale'+(n.closes===1?'':'s')+' logged')+
    stat('High ticket cash',usd(n.ht),n.htN?int(n.htN)+' payment'+(n.htN===1?'':'s'):'collected in the window')+
    stat('Closes',int(n.closes)+' <small style="font-size:14px;color:var(--mut)">of '+int(n.closeTarget)+'</small>','5 each for '+int(n.dialers)+' closer'+(n.dialers===1?'':'s')+' who dialed ('+int(n.roster)+' on roster)')+
    stat('Dials',int(n.dials),'7-day avg '+int(n.avg7.dials)+', same hours')+
    stat('Leads in',int(n.leads),n.avg7.leads==null?'':'7-day avg '+int(n.avg7.leads))+
    '</div>';
  h+='<div class="s" style="color:var(--mut);font-size:12px;margin-top:8px">From the numbers: <b style="color:'+(n.hit?'var(--acc)':'#fff')+'">'+(n.hit?'HIT':'MISSED')+'</b>. Closes 7-day avg '+int(n.avg7.closes)+'. '+(n.unverified?int(n.unverified)+' of the logged sales not yet Base44-verified. ':'')+(n.partial?'So far, window closes 9pm PT. ':'Window complete. ')+(n.noTime?int(n.noTime)+' sale'+(n.noTime===1?' has':'s have')+' no #signups card time, placed on '+(n.noTime===1?'its':'their')+' shift date. ':'')+(n.cardsErr?esc(n.cardsErr)+'. ':'')+(n.after9!=null?'Sales posted 9pm to midnight PT are in no report ('+int(n.after9)+' in the 7 days before this date).':'')+'</div>';
  h+=closerTable(n.byCloser);
  if((n.suggest.why||[]).length||(n.suggest.todo||[]).length)h+='<details style="margin-top:10px"><summary style="cursor:pointer;font-size:13px;color:var(--dim)">What the numbers point to (suggestion only)</summary><div style="font-size:13px;line-height:1.5;margin-top:8px;color:var(--dim)">'+
    (n.suggest.why.length?'<b style="color:#fff">Why</b><br>'+n.suggest.why.map(esc).join('<br>')+'<br>':'')+(n.suggest.todo.length?'<b style="color:#fff">Changes</b><br>'+n.suggest.todo.map(esc).join('<br>'):'')+'</div></details>';
  return h;
}
function formCard(){
  const c=cur(),f=E.form,max=E.today||'';
  let h='<form class="frm" id="eForm" novalidate>';
  h+='<label for="eDay">Report date</label><input class="fld" type="date" id="eDay" value="'+esc(E.day)+'" max="'+esc(max)+'">';
  h+='<div class="s" style="color:var(--mut);font-size:12px;margin-top:4px"><b style="color:#fff">'+(c&&!c.window?'Saved on the 4am to 4am shift, numbers kept as saved':WIN+' on this date')+'</b>. Fill it in that evening. '+(c?'Saved '+esc(when(c.updatedAt))+' by '+esc(c.updatedBy)+(c.edits?', edited '+c.edits+' time'+(c.edits===1?'':'s'):'')+'. Saving again updates it.':'No report saved for this date yet.')+'</div>';
  h+='<div style="margin-top:14px">'+numsBlock(E.day)+'</div>';
  h+='<label>Hit or missed</label><div class="pills" role="group" aria-label="Hit or missed"><button type="button" data-eres="HIT" class="'+(E.res==='HIT'?'on':'')+'">Hit</button><button type="button" data-eres="MISSED" class="'+(E.res==='MISSED'?'on':'')+'">Missed</button></div>';
  h+='<label for="eWhy">Why we hit or missed</label><textarea class="fld" rows="4" id="eWhy" data-ef="why">'+esc(f.why)+'</textarea>';
  h+='<label for="eChg">What changes tomorrow</label><textarea class="fld" rows="4" id="eChg" data-ef="changes">'+esc(f.changes)+'</textarea>';
  h+='<label for="eNotes">Notes (optional)</label><textarea class="fld" rows="3" id="eNotes" data-ef="notes">'+esc(f.notes)+'</textarea>';
  if(E.msg)h+='<div class="msg'+(E.bad?' bad':'')+'" role="status">'+esc(E.msg)+'</div>';
  h+='<div class="act"><button class="mk big" type="submit"'+(E.busy?' disabled':'')+'>'+(E.busy?'Saving...':c?'Save changes':'Save report')+'</button>'+(c?'<button class="mk ln" type="button" data-edel'+(E.busy?' disabled':'')+'>Delete</button>':'')+'</div>';
  return card('Fill in a day',h+'</form>',WIN);
}
function historyCard(){
  const L=E.list||[];
  if(!L.length)return card('Past reports','<div class="empty">No reports saved yet.</div>');
  let h='<div class="wrapx"><table class="tbl"><thead><tr><th>Date</th><th>Result</th><th class="num">Revenue</th><th class="num">Closes</th></tr></thead><tbody>';
  for(const r of L){
    const on=E.open===r.day;
    h+='<tr class="r click" data-eopen="'+esc(r.day)+'"><td><b>'+esc(pday(r.day))+'</b><br><span class="dim" style="font-size:11px">'+winOf(r)+'</span></td><td'+(r.result==='HIT'?' class="acc"':'')+'><b>'+esc(r.result)+'</b>'+(r.auto&&r.auto!==r.result?' <span class="dim" style="font-size:11px">(numbers said '+esc(r.auto)+')</span>':'')+'</td><td class="num">'+usd(r.revenue)+'</td><td class="num">'+int(r.closes)+(r.closeTarget!=null?' <span class="dim">/ '+int(r.closeTarget)+'</span>':'')+'</td></tr>';
    if(on)h+='<tr><td colspan="4" style="white-space:normal;padding:12px 8px 16px;line-height:1.5;font-size:14px">'+
      '<div class="s" style="color:var(--mut);font-size:12px;margin-bottom:8px">'+winOf(r)+'. Base44 '+usd(r.b44)+', high ticket cash '+usd(r.ht)+'. Dials '+int(r.dials)+', leads in '+int(r.leads)+', '+int(r.dialers)+' closers dialed. Saved '+esc(when(r.updatedAt))+' by '+esc(r.updatedBy)+(r.edits?', edited '+r.edits+'x':'')+'.</div>'+
      (Array.isArray(r.byCloser)&&r.byCloser.length?'<div style="margin-bottom:12px">'+closerTable(r.byCloser)+'</div>':'')+
      '<b style="color:var(--acc);font-size:12px;font-family:var(--mono)">WHY WE '+(r.result==='HIT'?'HIT':'MISSED')+'</b><div style="margin:2px 0 10px">'+para(r.why)+'</div>'+
      '<b style="color:var(--acc);font-size:12px;font-family:var(--mono)">WHAT CHANGES TOMORROW</b><div style="margin:2px 0 10px">'+para(r.changes)+'</div>'+
      (r.notes?'<b style="color:var(--acc);font-size:12px;font-family:var(--mono)">NOTES</b><div style="margin:2px 0 10px">'+para(r.notes)+'</div>':'')+
      (E.me&&E.me.canWrite?'<button class="mk ln" type="button" data-eedit="'+esc(r.day)+'">Edit this report</button>':'')+'</td></tr>';
  }
  return card('Past reports',h+'</tbody></table></div>','newest first, tap one to read it');
}
function render(){
  if(H.S.tab!=='eodsm')return;
  const b=$('body');b.className='';
  const a=document.activeElement,fid=a&&a.id&&b.contains(a)?a.id:'',ss=fid&&a.selectionStart!=null?[a.selectionStart,a.selectionEnd]:null;
  if(E.denied){b.innerHTML='<div class="skel">This page is only for Ellis and Blake.</div>';$('foot').textContent='';return;}
  if(!E.list){b.innerHTML=E.msg?'<div class="skel">'+esc(E.msg)+'</div>':'<div class="skg"><div class="sk" style="height:90px"></div><div class="sk" style="height:320px"></div></div>';$('foot').textContent='';return;}
  const last=E.list[0];
  let h='<div class="hero"><div><div class="hi">EOD Report Sales Manager <span class="dim" style="font-size:12px">'+WIN+'</span></div><div class="num txt">'+(last?esc(last.result)+' <small>'+esc(pday(last.day))+'</small>':'No reports yet')+'</div><div class="sub">'+(last?'Revenue <b>'+usd(last.revenue)+'</b> of '+usd(E.target)+', closes <b>'+int(last.closes)+'</b> of '+int(last.closeTarget)+'.':'Ellis fills in one report per day, '+WIN+'.')+'</div></div></div>';
  if(E.me&&E.me.canWrite)h+=formCard();
  h+=historyCard();
  b.innerHTML=h;
  $('foot').textContent='Visible to Ellis and Blake only'+(E.me&&E.me.canWrite?'':' · read only');
  if(fid){const x=$(fid);if(x){x.focus();if(ss)try{x.setSelectionRange(ss[0],ss[1]);}catch(e){}}}
}
function save(){
  if(E.busy)return;
  const c=cur();
  if(!E.res){E.msg='Pick Hit or Missed.';E.bad=true;render();return;}
  if(!E.form.why.trim()||!E.form.changes.trim()){E.msg='Fill in why we hit or missed and what changes tomorrow.';E.bad=true;render();return;}
  E.busy=true;E.msg='';render();
  req('x=1',{method:'POST',body:JSON.stringify({action:'save',day:E.day,result:E.res,why:E.form.why,changes:E.form.changes,notes:E.form.notes,base:c?c.updatedAt:''})}).then(d=>{
    E.busy=false;
    if(!d.ok){E.msg=d.error||'The save failed.';E.bad=true;render();return;}
    E.dirty=false;E.msg='Saved.';E.bad=false;E.open=E.day;
    const day=E.day;load().then(()=>{if(E.day===day){E.msg='Saved.';E.bad=false;render();}});
  }).catch(e=>{E.busy=false;if(e.message!=='login'){E.msg='Could not reach the server. Nothing was saved.';E.bad=true;render();}});
}
function del(){
  const c=cur();if(!c||E.busy)return;
  if(!confirm('Delete the report for '+pday(c.day)+'?'))return;
  E.busy=true;render();
  req('x=1',{method:'POST',body:JSON.stringify({action:'delete',day:c.day,base:c.updatedAt})}).then(d=>{
    E.busy=false;
    if(!d.ok){E.msg=d.error||'Delete failed.';E.bad=true;render();return;}
    load().then(()=>{pick(E.day);E.msg='Deleted.';E.bad=false;render();});
  }).catch(()=>{E.busy=false;E.msg='Could not reach the server.';E.bad=true;render();});
}
document.addEventListener('click',e=>{
  if(H.S.tab!=='eodsm')return;let el;
  if((el=e.target.closest('[data-eres]'))){E.res=el.getAttribute('data-eres');E.dirty=true;render();return;}
  if((el=e.target.closest('[data-eedit]'))){if(E.dirty&&!confirm('Drop the changes you have not saved?'))return;pick(el.getAttribute('data-eedit'));render();window.scrollTo({top:0,behavior:'smooth'});return;}
  if((el=e.target.closest('[data-eopen]'))){const d=el.getAttribute('data-eopen');E.open=E.open===d?'':d;render();return;}
  if(e.target.closest('[data-edel]')){del();return;}
  if(e.target.closest('[data-eretry]')){delete E.numsErr[E.day];numbers(E.day);render();return;}
});
document.addEventListener('input',e=>{
  if(H.S.tab!=='eodsm')return;const k=e.target.getAttribute&&e.target.getAttribute('data-ef');
  if(k){E.form[k]=e.target.value;E.dirty=true;}
});
document.addEventListener('change',e=>{
  if(H.S.tab!=='eodsm'||e.target.id!=='eDay')return;const v=e.target.value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||(E.today&&v>E.today)){e.target.value=E.day;return;}
  if(E.dirty&&!confirm('Drop the changes you have not saved?')){e.target.value=E.day;return;}
  pick(v);render();
});
document.addEventListener('submit',e=>{if(H.S.tab==='eodsm'&&e.target.id==='eForm'){e.preventDefault();save();}});
window.HQEod={open(){if(!E.list&&!E.loading)load();render();},render};
})();
