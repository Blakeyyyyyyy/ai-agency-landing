/* Claim form + tracking for the /v12 and /v13 paid pages (Sarhan, 16 Dec 2026).
   Copied from /go (go/index.html) so a lead from these pages is wired exactly like a /go lead:
   Supabase waitlist + waitlist_events, the two LeadConnector webhooks, Close via the relay's
   create-lead (which also posts the Discord card), then /confirm-go/ (Lead pixel fires there once).
   Additions, nothing removed:
     - page_version ('v12' / 'v13', from window.LP_VERSION) and cost_ack ('yes') go to create-lead,
       which writes them to Close "Page Version" and "Platform Cost Ack (50/mo)".
     - the split3 page_view event so a per-version report can count visitors.
     - v12 has the form inline in the page, v13 opens the /go modal. Same field ids as /go.
     - a first + last name pair is joined into the one name /go sends.
   Event logging only runs on the live domain (window.LP_LIVE), so Netlify previews stay out of the
   sheet, Supabase events and the pixel. Form submits still go through on previews. */
(function(){
  var U="https://klyiqncsgxcrbdgonaaj.supabase.co", K="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtseWlxbmNzZ3hjcmJkZ29uYWFqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0MjkxMTQsImV4cCI6MjA5MTAwNTExNH0.WuM-vY6LBoNF2XiQJG2YX5CDOa-AWVGlhobfeuBOLl8";
  var RELAY='https://blake-discord-relay.vercel.app';
  var PV=window.LP_VERSION||'';
  var LIVE=!!window.LP_LIVE;

  // ---- A/B + split event log (same shape as /go's abLog) ----
  var vid; try{ vid=localStorage.getItem('ab_vid'); if(!vid){ vid=Math.random().toString(36).slice(2)+Date.now().toString(36); localStorage.setItem('ab_vid',vid); } }catch(e){ vid='anon-'+Date.now(); }
  window.AB_VISITOR=vid;
  function post(test,variant,event){
    try{ fetch(RELAY+'/api/ab-event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:event,test:test,variant:variant,visitor:vid,path:location.pathname}),keepalive:true}).catch(function(){}); }catch(e){}
  }
  window.abLog=function(event){
    var ab=window.AB; if(!ab||window.AB_REDIRECT||!LIVE) return;
    post(ab.test,ab.variant,event);
    try{ fetch(U+'/rest/v1/waitlist_events',{method:'POST',headers:{'Content-Type':'application/json','apikey':K,'Authorization':'Bearer '+K,'Prefer':'return=minimal'},body:JSON.stringify({email:'ab-'+vid,name:'',question:'ab_'+event,answer:ab.test+':'+ab.variant}),keepalive:true}).catch(function(){}); }catch(e){}
    if(PV) post('split3',PV.toUpperCase(),event);
  };
  window.abLog('page_view');

  // ---- paid traffic tagging: persist src=paid + UTM/fbclid, pass them to /register (as /go) ----
  (function(){
    var KEYS=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid'];
    var q; try{ q=new URLSearchParams(location.search); }catch(e){ q=new URLSearchParams(''); }
    function put(k,v){ try{ sessionStorage.setItem(k,v); }catch(e){} try{ localStorage.setItem(k,v); }catch(e){} }
    function get(k){ var v=null; try{ v=sessionStorage.getItem(k); }catch(e){} if(!v){ try{ v=localStorage.getItem(k); }catch(e){} } return v; }
    put('src','paid');
    KEYS.forEach(function(k){ var v=q.get(k); if(v) put(k,v); });
    var out=new URLSearchParams(); out.set('src','paid');
    KEYS.forEach(function(k){ var v=get(k); if(v) out.set(k,v); });
    var qs='?'+out.toString();
    var links=document.querySelectorAll('a[href^="/register/"]');
    for(var i=0;i<links.length;i++){ links[i].setAttribute('href','/register/'+qs); }
  })();

  var w=document.getElementById('mwrap');          // v13: modal (as /go)
  var inline=document.getElementById('claimform'); // v12: form in the page
  var err=document.getElementById('merr'), send=document.getElementById('msend');
  if(!send) return;
  var LBL=send.textContent;
  function src(){ return 'paid'; } // paid-traffic page, always Paid (as /go)
  function firstField(){ return document.getElementById('mfirst')||document.getElementById('mname'); }
  function openM(e){
    if(e) e.preventDefault();
    if(window.abLog) window.abLog('modal_open');
    if(w){ w.classList.add('on'); document.body.style.overflow='hidden'; setTimeout(function(){ firstField().focus(); },80); return; }
    if(inline){
      inline.scrollIntoView({behavior:'smooth',block:'start'});
      setTimeout(function(){ try{ firstField().focus({preventScroll:true}); }catch(x){ firstField().focus(); } },450);
    }
  }
  function closeM(){ if(!w) return; w.classList.remove('on'); document.body.style.overflow=''; }
  var links=document.querySelectorAll('a[href^="/register/"]');
  for(var i=0;i<links.length;i++){ links[i].addEventListener('click', openM); }
  if(w){
    document.getElementById('mx').addEventListener('click', closeM);
    w.addEventListener('click', function(e){ if(e.target===w) closeM(); });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape' && w.classList.contains('on')) closeM(); });
  }
  if(inline){
    // first interaction with the inline form counts as the modal_open /go logs
    var opened=false; inline.addEventListener('focusin',function(){ if(!opened){ opened=true; if(window.abLog) window.abLog('modal_open'); } });
  }
  function ev(email,name,q,a){
    try{ fetch(U+'/rest/v1/waitlist_events',{method:'POST',
      headers:{'Content-Type':'application/json','apikey':K,'Authorization':'Bearer '+K,'Prefer':'return=minimal'},
      body:JSON.stringify({email:email,name:name,question:q,answer:a}),keepalive:true}).catch(function(){}); }catch(e){}
  }
  function fullName(){
    var f=document.getElementById('mfirst'), l=document.getElementById('mlast');
    if(f) return (f.value.trim()+' '+(l?l.value.trim():'')).trim();
    return document.getElementById('mname').value.trim();
  }
  send.addEventListener('click', function(){
    var name=fullName();
    var email=document.getElementById('memail').value.trim();
    var cc=document.getElementById('mcc').value.trim();
    var ph=document.getElementById('mphone').value.trim();
    var sms=document.getElementById('msms').checked;
    var cost=document.getElementById('mcost').checked;
    var income=document.getElementById('mincome').value;
    err.textContent='';
    if(name.length<2){ err.textContent='Please enter your full name.'; return; }
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ err.textContent='Please enter a valid email address.'; return; }
    var pdig=ph.replace(/\D/g,''); if(pdig.charAt(0)==='0') pdig=pdig.slice(1);
    if(cc==='+1'&&pdig.length===11&&pdig.charAt(0)==='1') pdig=pdig.slice(1);
    var PLEN={'+1':[10,10],'+44':[9,11],'+61':[9,9],'+64':[7,11],'+353':[7,11],'+91':[10,10],'+92':[9,11],'+880':[8,11],'+63':[9,11],'+62':[8,13],'+60':[7,11],'+65':[8,8],'+27':[9,10],'+234':[8,11],'+254':[9,10],'+233':[9,10],'+971':[8,10],'+966':[8,10],'+49':[9,12],'+33':[9,9],'+31':[9,9],'+34':[9,9],'+39':[8,11],'+48':[9,9],'+55':[10,11],'+52':[10,10],'+81':[9,11],'+82':[8,11],'+94':[9,9],'+977':[9,11]};
    var pr=PLEN[cc]||[7,15];
    if(pdig.length<pr[0]||pdig.length>pr[1]){ err.textContent=(cc==='+61'&&pdig.length===10)?'That looks like a US or Canada number. Change the country to US +1 (or CA +1) and try again.':'That number does not look right for the country you picked. Please check it - this is how we call you to unlock your Jarvis.'; return; }
    if(!income){ err.textContent="Please select your income range"; return; }
    if(!cost){ err.textContent='Please confirm you understand the $50 a month platform cost.'; return; }
    if(window.abLog) window.abLog('form_submit');
    send.disabled=true; send.textContent='One moment...';
    fetch(U+'/rest/v1/waitlist',{method:'POST',
      headers:{'Content-Type':'application/json','apikey':K,'Authorization':'Bearer '+K,'Prefer':'return=minimal'},
      body:JSON.stringify({name:name,email:email,source:src()})
    }).then(function(r){
      if(r.ok||r.status===201||r.status===204||r.status===409){
        try{fetch('https://services.leadconnectorhq.com/hooks/5ScFByVzgeiOD3WsNptM/webhook-trigger/d6fb8bfa-6adb-4806-afbb-5546034c0b54',{method:'POST',mode:'no-cors',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'name='+encodeURIComponent(name)+'&email='+encodeURIComponent(email)+'&phone='+encodeURIComponent(cc+' '+ph)+'&source='+encodeURIComponent(src())+'&tag=organic-waitlist',keepalive:true}).catch(function(){});}catch(e){}
        // Close is the system of record: create the lead there immediately (as /go), plus the page version.
        try{
          var mccEl = document.getElementById('mcc');
          var mccOpt = mccEl && mccEl.selectedOptions && mccEl.selectedOptions[0];
          var isoMatch = mccOpt && /([A-Z]{2})\s*\+\d/.exec(mccOpt.textContent);
          var ccName = isoMatch ? isoMatch[1] : cc;
          fetch(RELAY+'/api/create-lead',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({name:name,email:email,phone:cc+' '+ph,country:ccName,source:src(),income:income,variant:(window.AB&&AB.variant)||'',visitor:window.AB_VISITOR||'',page_version:PV,cost_ack:cost?'yes':'no'}),keepalive:true}).catch(function(){});
        }catch(e){}
        ev(email,name,'phone',cc+' '+ph);
        ev(email,name,'sms_consent',sms?'yes':'no');
        ev(email,name,'cost_ack','yes');
        ev(email,name,'income',income);
        if(PV) ev(email,name,'page_version',PV);
        try{ localStorage.setItem('waitlist.joined','1'); }catch(e){}
        /* Every claim on the landing = HOT (as /go) */
        try{fetch('https://services.leadconnectorhq.com/hooks/5ScFByVzgeiOD3WsNptM/webhook-trigger/07916f6a-a599-47d5-b495-878b9f239cee',{method:'POST',mode:'no-cors',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'name='+encodeURIComponent(name)+'&email='+encodeURIComponent(email)+'&phone='+encodeURIComponent(cc+' '+ph)+'&tag=applied-super-hot&event=applied',keepalive:true}).catch(function(){});}catch(e){} ev(email,name,'landing_apply','1');
        try{localStorage.setItem('lead.pending',Date.now().toString(36)+Math.random().toString(36).slice(2,8));}catch(e){} location.href='/confirm-go/'; // one-shot token: confirm page fires Lead once per submit
      } else { send.disabled=false; send.textContent=LBL; err.textContent='Something went wrong. Please try again.'; }
    }).catch(function(){ send.disabled=false; send.textContent=LBL; err.textContent='Network problem. Please try again.'; });
  });

  // ---- live phone check as they type (as /go) ----
  (function(){
    var pin=document.getElementById('mphone'), ccsel=document.getElementById('mcc'), hint=document.getElementById('mphonehint');
    if(!pin||!ccsel||!hint) return;
    var DEF=hint.textContent, DEFCOL=hint.style.color||'#32d09f';
    var PLEN={'+1':[10,10],'+44':[9,11],'+61':[9,9],'+64':[7,11],'+353':[7,11],'+91':[10,10],'+92':[9,11],'+880':[8,11],'+63':[9,11],'+62':[8,13],'+60':[7,11],'+65':[8,8],'+27':[9,10],'+234':[8,11],'+254':[9,10],'+233':[9,10],'+971':[8,10],'+966':[8,10],'+49':[9,12],'+33':[9,9],'+31':[9,9],'+34':[9,9],'+39':[8,11],'+48':[9,9],'+55':[10,11],'+52':[10,10],'+81':[9,11],'+82':[8,11],'+94':[9,9],'+977':[9,11]};
    function check(){
      var cc=ccsel.value.trim(), raw=pin.value.trim();
      if(!raw){ hint.textContent=DEF; hint.style.color=DEFCOL; return; }
      var d=raw.replace(/\D/g,''); if(d.charAt(0)==='0') d=d.slice(1);
      if(cc==='+1'&&d.length===11&&d.charAt(0)==='1') d=d.slice(1);
      var r=PLEN[cc]||[7,15];
      if(d.length>=r[0]&&d.length<=r[1]){ hint.textContent='✓ Number looks good'; hint.style.color='#32d09f'; }
      else if(d.length<r[0]){ hint.textContent='That looks too short for the country you picked - check your number.'; hint.style.color='#e0a800'; }
      else { hint.textContent=(cc==='+61'&&d.length===10)?'That looks like a US or Canada number - change the country to US +1.':'That looks like too many digits for the country you picked - check your number.'; hint.style.color='#e0a800'; }
    }
    pin.addEventListener('input',check);
    ccsel.addEventListener('change',check);
  })();

  // ---- location-aware country default (as /go) ----
  (function(){
    var sel=document.getElementById('mcc'); if(!sel) return;
    var userPicked=false;
    sel.addEventListener('change',function(){ userPicked=true; });
    var ISO={US:'+1',CA:'+1',GB:'+44',UK:'+44',AU:'+61',NZ:'+64',IE:'+353',AE:'+971',AR:'+54',AT:'+43',BD:'+880',BE:'+32',BG:'+359',BR:'+55',BH:'+973',BO:'+591',KH:'+855',CL:'+56',CN:'+86',CO:'+57',CR:'+506',CI:'+225',CY:'+357',CZ:'+420',DK:'+45',DZ:'+213',EC:'+593',EG:'+20',EE:'+372',FI:'+358',FR:'+33',GE:'+995',DE:'+49',GH:'+233',GR:'+30',HK:'+852',HR:'+385',HU:'+36',IS:'+354',IN:'+91',ID:'+62',IQ:'+964',IL:'+972',IT:'+39',JP:'+81',JO:'+962',KZ:'+7',KE:'+254',KW:'+965',LV:'+371',LB:'+961',LT:'+370',LU:'+352',MO:'+853',MY:'+60',MV:'+960',MT:'+356',MX:'+52',MA:'+212',MM:'+95',NP:'+977',NL:'+31',NG:'+234',NO:'+47',OM:'+968',PK:'+92',PA:'+507',PY:'+595',PE:'+51',PH:'+63',PL:'+48',PT:'+351',QA:'+974',RO:'+40',RU:'+7',RW:'+250',SA:'+966',SN:'+221',RS:'+381',SG:'+65',SK:'+421',SI:'+386',ZA:'+27',KR:'+82',ES:'+34',LK:'+94',SE:'+46',CH:'+41',TW:'+886',TZ:'+255',TH:'+66',TN:'+216',TR:'+90',UG:'+256',UA:'+380',UY:'+598',UZ:'+998',VE:'+58',VN:'+84',ZM:'+260'};
    try{
      fetch('https://ipwho.is/').then(function(r){return r.json();}).then(function(d){
        if(!d||userPicked) return;
        var code=ISO[((d.country_code||'')+'').toUpperCase()] || (d.calling_code?('+'+(''+d.calling_code).replace(/\D/g,'')):'');
        if(!code) return;
        for(var i=0;i<sel.options.length;i++){ if(sel.options[i].value===code){ sel.selectedIndex=i; break; } }
      }).catch(function(){});
    }catch(e){}
  })();

  // ---- returning waitlist lead: APPLY mode (as /go) ----
  (function(){
    var returning=false, lead={};
    try{ if((new URLSearchParams(location.search)).get('from')==='waitlist') returning=true; }catch(e){}
    try{ var raw=localStorage.getItem('wl.lead'); if(raw){ lead=JSON.parse(raw); returning=true; } }catch(e){}
    if(!returning) return;
    window.APPLY_MODE=true; window.APPLY_LEAD=lead;
    ev(lead.email || 'waitlist-visitor', lead.name||'', 'landing_land', '1');
    try{
      var parts=(lead.name||'').trim().split(/\s+/);
      if(lead.name){
        if(document.getElementById('mfirst')){ document.getElementById('mfirst').value=parts.shift()||''; if(document.getElementById('mlast')) document.getElementById('mlast').value=parts.join(' '); }
        else document.getElementById('mname').value=lead.name;
      }
      if(lead.email) document.getElementById('memail').value=lead.email;
      if(lead.phone){ var ph=lead.phone.replace(/^\+\d+\s*/,''); document.getElementById('mphone').value=ph.trim(); }
      document.getElementById('mcost').checked=true;
      send.textContent='Claim my spot →'; LBL='Claim my spot →';
    }catch(e){}
  })();
})();

// ---- Wistia lazy players: VSL frame + testimonial cards (same player setup as /go) ----
(function(){
  function load(id){
    if(!document.querySelector('script[src="https://fast.wistia.com/player.js"]')){
      var s0=document.createElement('script'); s0.src='https://fast.wistia.com/player.js'; s0.async=true; document.head.appendChild(s0);
    }
    if(!document.querySelector('script[data-wid="'+id+'"]')){
      var s1=document.createElement('script'); s1.src='https://fast.wistia.com/embed/'+id+'.js'; s1.async=true; s1.type='module'; s1.setAttribute('data-wid',id); document.head.appendChild(s1);
    }
  }
  var players=[];
  // Player sits on top of the poster box (box keeps its size); the play button stays until it plays.
  function mount(box){
    var p=box.querySelector('wistia-player'); if(p) return p;
    var id=box.getAttribute('data-media'); load(id);
    p=document.createElement('wistia-player');
    p.setAttribute('media-id',id); p.setAttribute('aspect',box.getAttribute('data-aspect')); p.setAttribute('player-color','32d09f');
    p.setAttribute('big-play-button','false'); p.setAttribute('controls-visible-on-load','false');
    if(!box.classList.contains('vsl')) p.setAttribute('autoplay','false');
    p.addEventListener('play',function(){ box.classList.add('playing'); players.forEach(function(o){ if(o!==p){ try{ o.pause(); }catch(e){} } }); });
    (box.querySelector('.wbox')||box).appendChild(p); players.push(p);
    return p;
  }
  function play(box){
    var p=mount(box), tries=0;
    function go(){ try{ var r=p.play(); if(r&&r.catch) r.catch(function(){}); }catch(e){} }
    function check(){ tries++; if(box.classList.contains('playing')||tries>8) return; go(); setTimeout(check,900); }
    if(window.customElements) customElements.whenDefined('wistia-player').then(function(){ setTimeout(check,60); }); else check();
  }
  var boxes=[].slice.call(document.querySelectorAll('[data-media]'));
  boxes.forEach(function(box){ box.addEventListener('click',function(){ play(box); }); });
  // As /go: get the players ready shortly before they scroll into view, so a tap plays straight away.
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ mount(e.target); io.unobserve(e.target); } }); },{rootMargin:'300px'});
    boxes.forEach(function(b){ if(!b.classList.contains('vsl')) io.observe(b); }); // VSL mounts on click only, as /go (its Wistia settings autoplay)
  }
  // Posters follow the current Wistia thumbnail (as /go): read live from the media JSON.
  [].forEach.call(document.querySelectorAll('[data-poster-media]'),function(el){
    var id=el.getAttribute('data-poster-media'), size=el.getAttribute('data-poster-size')||'1280x720';
    fetch('https://fast.wistia.com/embed/medias/'+id+'.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
      var a=d.media.assets.filter(function(x){ return x.type==='still_image'; })[0];
      el.style.backgroundImage='url("'+a.url.replace(/\.bin$/,'.jpg')+'?image_crop_resized='+size+'")';
    }).catch(function(){ el.style.backgroundImage='url("https://fast.wistia.com/embed/medias/'+id+'/swatch")'; });
  });
  // Native <video> demo players: tap to play with sound, pause others.
  [].forEach.call(document.querySelectorAll('.demo-video'),function(wrap){
    var v=wrap.querySelector('video'), b=wrap.querySelector('.vt-play');
    function play(){ wrap.classList.add('playing'); v.controls=true; v.muted=false; var r=v.play(); if(r&&r.catch) r.catch(function(){}); players.forEach(function(o){ try{ o.pause(); }catch(e){} }); }
    if(b) b.addEventListener('click',play);
  });
  // Sticky bottom bar: show once the hero CTA area has scrolled away.
  var bar=document.getElementById('stickybar'), mark=document.getElementById('stickymark');
  if(bar&&mark&&'IntersectionObserver' in window){
    new IntersectionObserver(function(es){ es.forEach(function(e){ bar.classList.toggle('on',!e.isIntersecting && e.boundingClientRect.top<0); }); }).observe(mark);
  }
  // FAQ: one open at a time
  [].forEach.call(document.querySelectorAll('details[data-acc]'),function(d,i,all){
    d.addEventListener('toggle',function(){ if(d.open) [].forEach.call(document.querySelectorAll('details[data-acc="'+d.getAttribute('data-acc')+'"]'),function(o){ if(o!==d) o.open=false; }); });
  });
})();
