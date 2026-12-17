/* Screenshot mode (Sarhan, 17 Dec 2026). Shared by /command-center/ and /command-center/hq/, fetched the first time the button is
   pressed. The card is painted at exactly 1080x1350 (4:5) or 1080x1920 (9:16) and shown as an image, so a screenshot is clean and
   "Save image" gives the exact Instagram size. It prints only what /api/cc2/shot sends: that answer is already limited by role. */
(function(){
'use strict';
var W=1080,P=84,BG='#0a0a0a',ACC='#32d09f',TXT='#ffffff',DIM='#bdbdbd',LINE='#2c2c2c',OFF='#3d3d3d';
var PERS=[['today','Today'],['yesterday','Yesterday'],['week','This week'],['month','This month'],['custom','Custom']];
var o=null,el=null,st={per:'today',fmt:'45',from:'',to:'',d:null,url:'',blob:null,seq:0},prevFocus=null,prevOver='';
function f(w,s){return w+' '+s+'px Archivo, Arial, sans-serif';}
function usd(n){return '$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});}
function dt(d,opt){return new Date(d+'T12:00:00Z').toLocaleDateString('en-US',Object.assign({timeZone:'UTC'},opt));}
function md(d){return dt(d,{month:'short',day:'numeric'});}
function dates(a,b){var y=b.slice(0,4);if(a===b)return md(a)+', '+y;return md(a)+(a.slice(0,4)===y?'':', '+a.slice(0,4))+' to '+md(b)+', '+y;}
function text(c,s,x,y,font,col,align,ls){c.font=font;c.fillStyle=col;c.textAlign=align||'left';c.textBaseline='alphabetic';if('letterSpacing' in c)c.letterSpacing=(ls||0)+'px';c.fillText(s,x,y);}
// biggest size that fits the width, pulled left so the first glyph lines up with the margin
function big(c,s,x,y,max,w,col){var z=max;if('letterSpacing' in c)c.letterSpacing='0px';for(;z>60;z-=2){c.font=f(900,z);if('letterSpacing' in c)c.letterSpacing=(-z*0.035)+'px';if(c.measureText(s).width<=w)break;}text(c,s,x-z*0.03,y,f(900,z),col,'left',-z*0.035);return z;}
function logo(c,x,y,s){ // same mark as the site header: green rounded chip "AI" + AGENCY
  var k=s/16,h=s*1.5;c.font=f(900,s);if('letterSpacing' in c)c.letterSpacing=(0.5*k)+'px';var w=c.measureText('AI').width+14*k,r=7*k;
  c.fillStyle=ACC;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fill();
  var b=y+h/2+s*0.35;text(c,'AI',x+7*k,b,f(900,s),'#04140f','left',0.5*k);text(c,'AGENCY',x+w+8*k,b,f(900,s),TXT,'left',0.5*k);
}
function rule(c,y){c.fillStyle=LINE;c.fillRect(P,y,W-2*P,2);}
function chart(c,series,from,to,top,bot){
  var n=series.length,one=from===to,w=W-2*P,base=bot-52,h=base-top,gap=n>60?2:n>20?7:n>10?12:20,bw=(w-gap*(n-1))/n,max=0,best=-1;
  series.forEach(function(r,i){if(r.revenue>max){max=r.revenue;best=i;}});
  var hi=one?n-1:best;
  series.forEach(function(r,i){
    var x=P+i*(bw+gap),bh=max?r.revenue/max*(h-54):0,on=!one||i===n-1;
    if(r.revenue>0)bh=Math.max(bh,5);
    c.fillStyle=on?ACC:OFF;c.fillRect(x,base-bh,bw,bh);
    if(i===hi&&r.revenue>0){var s=usd(r.revenue);c.font=f(700,30);if('letterSpacing' in c)c.letterSpacing='0px';var tw=c.measureText(s).width/2;text(c,s,Math.min(W-P-tw,Math.max(P+tw,x+bw/2)),base-bh-16,f(700,30),TXT,'center');}
  });
  c.fillStyle=OFF;c.fillRect(P,base,w,2);
  // under the bars: weekdays for a week, else dates spread evenly with the first and last always shown
  var m=n<=8?n:5;
  for(var j=0;j<m;j++){var i=m===1?0:Math.round(j*(n-1)/(m-1)),cx=P+i*(bw+gap)+bw/2,ends=n>8;
    text(c,n<=8?dt(series[i].date,{weekday:'short'}):md(series[i].date),ends&&j===0?P:ends&&j===m-1?W-P:cx,bot,f(700,28),one&&i===n-1?TXT:DIM,ends&&j===0?'left':ends&&j===m-1?'right':'center');}
}
function paint(d,fmt){
  var tall=fmt==='916',H=tall?1920:1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  var c=cv.getContext('2d'),k=d.card,y=tall?270:P,w=W-2*P,when=dates(d.from,d.to);   // 9:16 keeps clear of the bars Instagram puts over a story
  c.fillStyle=BG;c.fillRect(0,0,W,H);
  logo(c,P,y,46);
  if(k.series){
    var t=y+176;if(d.label){text(c,d.label,P,t,f(700,46),TXT);c.font=f(700,46);var lw=c.measureText(d.label).width;text(c,when,P+lw+24,t,f(500,46),DIM);}else text(c,when,P,t,f(700,46),TXT);
    big(c,usd(k.revenue),P,y+400,236,w,ACC);
    text(c,'Revenue logged',P,y+506,f(700,44),DIM);
    var s=k.sales.toLocaleString('en-US');text(c,s,P,y+616,f(900,84),TXT,'left',-2);c.font=f(900,84);var sw=c.measureText(s).width;text(c,k.sales===1?'sale':'sales',P+sw+18,y+616,f(700,44),DIM);
    rule(c,y+664);
    text(c,d.from===d.to?'Revenue by day, last 7 days':'Revenue by day',P,y+726,f(700,34),DIM);
    chart(c,k.series,d.from,d.to,y+746,tall?1620:H-P);
  }else{
    var g=tall?62:0;
    big(c,k.name,P,y+232,124,w,TXT);
    var t2=y+306;if(d.label){text(c,d.label,P,t2,f(700,44),TXT);var l2=c.measureText(d.label).width;text(c,when,P+l2+22,t2,f(500,44),DIM);}else text(c,when,P,t2,f(700,44),TXT);
    rule(c,y+372+g);
    text(c,'Earned',P,y+468+g,f(700,48),DIM);
    big(c,usd(k.earned),P,y+690+g,250,w,ACC);
    rule(c,y+772+g*2);
    text(c,k.sales===1?'Sale':'Sales',P,y+868+g*2,f(700,48),DIM);
    big(c,k.sales.toLocaleString('en-US'),P,y+1090+g*2,250,w,TXT);
  }
  return cv;
}
function css(){
  if(document.getElementById('shotCss'))return;var s=document.createElement('style');s.id='shotCss';
  s.textContent='#shot{position:fixed;inset:0;z-index:90;background:#000;display:flex;flex-direction:column;align-items:center}'+
  '#shot .sb{flex:none;width:100%;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;background:#111;border-bottom:1px solid #2c2c2c}'+
  '#shot .sb.bt{border-bottom:0;border-top:1px solid #2c2c2c;padding:10px 12px calc(10px + env(safe-area-inset-bottom))}'+
  '#shot button{background:transparent;border:1px solid #2c2c2c;border-radius:999px;color:#bdbdbd;font:700 13px Archivo,Arial,sans-serif;min-height:38px;padding:0 14px;cursor:pointer;white-space:nowrap}'+
  '#shot button:hover,#shot button:focus-visible{border-color:#32d09f;color:#fff;outline:none}#shot button.on,#shot button.go1{background:#32d09f;border-color:#32d09f;color:#04140f}#shot button:disabled{opacity:.45;cursor:default}'+
  '#shot .dt{display:flex;gap:8px;align-items:center;width:100%;justify-content:center;color:#8a8a8a;font:500 13px Archivo,Arial,sans-serif}#shot .dt input{background:#0a0a0a;border:1px solid #3d3d3d;border-radius:10px;color:#fff;font:500 16px Archivo,Arial,sans-serif;padding:8px 10px;color-scheme:dark;min-width:0;outline:none}#shot .dt input:focus{border-color:#32d09f}'+
  '#shot .st{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;padding:12px;color:#bdbdbd;font:500 15px Archivo,Arial,sans-serif;text-align:center;box-sizing:border-box}'+
  '#shot .st img{max-width:100%;max-height:100%;display:block;cursor:pointer;-webkit-touch-callout:default}'+
  '#shot.clean .sb{display:none}#shot.clean .st{padding:0}#shot.clean{background:#0a0a0a}'+
  '@media(max-width:600px){#shot .sb{gap:5px;padding-left:6px;padding-right:6px}#shot button{font-size:11.5px;padding:0 7px}}';
  document.head.appendChild(s);
}
function $(q){return el.querySelector(q);}
function ui(){
  Array.prototype.forEach.call(el.querySelectorAll('[data-p]'),function(b){var on=b.getAttribute('data-p')===st.per;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  Array.prototype.forEach.call(el.querySelectorAll('[data-f]'),function(b){var on=b.getAttribute('data-f')===st.fmt;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  $('.dt').style.display=st.per==='custom'?'flex':'none';$('#shSave').disabled=!st.blob;
}
function msg(t){drop();$('.st').textContent=t;ui();}
function drop(){if(st.url)URL.revokeObjectURL(st.url);st.url='';st.blob=null;}
function show(){
  var d=st.d,q=st.seq;if(!d)return;
  Promise.all([500,700,900].map(function(w){return document.fonts&&document.fonts.load?document.fonts.load(w+' 40px Archivo','AGENCY $0123456789'):null;})).catch(function(){}).then(function(){
    if(!el||q!==st.seq)return;
    paint(d,st.fmt).toBlob(function(b){
      if(!el||q!==st.seq||!b)return;drop();st.blob=b;st.url=URL.createObjectURL(b);
      var i=new Image(),k=d.card;i.alt=k.series?usd(k.revenue)+' revenue logged, '+k.sales+' sales, '+dates(d.from,d.to):k.name+', '+k.sales+' sales, '+usd(k.earned)+' earned, '+dates(d.from,d.to);
      i.src=st.url;i.onclick=function(){el.classList.toggle('clean');};i.id='shotImg';
      $('.st').textContent='';$('.st').appendChild(i);ui();
    },'image/png');
  });
}
function load(){
  var q=++st.seq,u=o.api+'/shot?p='+st.per+'&as='+encodeURIComponent(o.as);st.d=null;
  if(st.per==='custom'){if(!st.from||!st.to){msg('Pick a start and end date.');return;}if(st.from>st.to){msg('The start date is after the end date.');return;}u+='&from='+st.from+'&to='+st.to;}
  msg('Loading live numbers...');
  fetch(u,{headers:{Authorization:'Bearer '+o.token()},cache:'no-store'}).then(function(r){if(r.status===401){close();o.expired();return null;}return r.json();}).then(function(d){
    if(!d||!el||q!==st.seq)return;
    if(d.today){$('#shA').min=$('#shB').min=d.first;$('#shA').max=$('#shB').max=d.today;}
    if(!d.ok){msg(d.error||'Could not load.');return;}
    if(st.per!=='custom'){st.from=d.from;st.to=d.to;$('#shA').value=d.from;$('#shB').value=d.to;}
    st.d=d;show();
  }).catch(function(){if(el&&q===st.seq)msg('Could not reach the server. Try again.');});
}
function save(){
  if(!st.blob)return;var n='ai-agency-'+st.d.from+(st.d.to===st.d.from?'':'-to-'+st.d.to)+(st.fmt==='916'?'-story':'-post')+'.png',fl=null;
  try{fl=new File([st.blob],n,{type:'image/png'});}catch(e){}
  // phones: the share sheet has "Save Image" and Instagram in it; computers: a normal download
  if(fl&&navigator.canShare&&navigator.canShare({files:[fl]})&&window.matchMedia('(pointer:coarse)').matches){navigator.share({files:[fl]}).catch(function(){});return;}
  var a=document.createElement('a');a.href=st.url;a.download=n;document.body.appendChild(a);a.click();a.remove();
}
function key(e){if(e.key!=='Escape')return;e.stopPropagation();if(el.classList.contains('clean'))el.classList.remove('clean');else close();}
function close(){if(!el)return;st.seq++;drop();document.removeEventListener('keydown',key,true);el.remove();el=null;document.body.style.overflow=prevOver;if(prevFocus&&prevFocus.focus)try{prevFocus.focus();}catch(e){}}
// opts: {api, as, per, token:function, expired:function}
window.CCShot={open:function(opts){
  if(el)close();o=opts;css();st.per=opts.per||'today';if(opts.from&&opts.to){st.from=opts.from;st.to=opts.to;}st.d=null;prevFocus=document.activeElement;prevOver=document.body.style.overflow;document.body.style.overflow='hidden';
  el=document.createElement('div');el.id='shot';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Screenshot card');
  el.innerHTML='<div class="sb">'+PERS.map(function(x){return '<button type="button" data-p="'+x[0]+'">'+x[1]+'</button>';}).join('')+
    '<div class="dt"><input type="date" id="shA" aria-label="From"><span>to</span><input type="date" id="shB" aria-label="To"></div></div><div class="st" aria-live="polite"></div>'+
    '<div class="sb bt"><button type="button" data-f="45">Post 4:5</button><button type="button" data-f="916">Story 9:16</button><button type="button" id="shHide">Hide</button><button type="button" class="go1" id="shSave">Save image</button><button type="button" id="shX">Close</button></div>';
  document.body.appendChild(el);document.addEventListener('keydown',key,true);
  el.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-p')){st.per=b.getAttribute('data-p');load();}
    else if(b.hasAttribute('data-f')){st.fmt=b.getAttribute('data-f');ui();show();}
    else if(b.id==='shHide')el.classList.add('clean');else if(b.id==='shSave')save();else if(b.id==='shX')close();});
  ['shA','shB'].forEach(function(id){$('#'+id).onchange=function(){st.from=$('#shA').value;st.to=$('#shB').value;if(st.per==='custom')load();};});
  if(opts.from&&opts.to){$('#shA').value=opts.from;$('#shB').value=opts.to;}$('#shX').focus();load();
}};
})();
