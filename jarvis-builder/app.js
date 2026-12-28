'use strict';
(() => {
  const {ic, questions} = window.SB;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const params = new URLSearchParams(location.search);
  const FAST = params.has('fast') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon = (k, size = 22, color = '#7ee8c4') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ic[k] || ic.sparkle}" stroke="${color}" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const arrow = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="#7ee8c4" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const cta = (label, id = '') => `<button class="cta" type="button"${id ? ` id="${id}"` : ''}><span><b>${esc(label)}</b><i>${arrow}</i></span></button>`;

  const stage = $('#stage'), backBtn = $('#back'), dotsEl = $('#dots'), statusText = $('#statustext');

  const flow=['hero','q:goal','q:income','q:experience','q:skill','intro','q:alias','q:when','q:industry','q:style','q:time','reveal','lesson','pitch','proof','offer','q:budget','capture','success'];
  const noBack=new Set(['hero','success']),auto=new Set();
  const qById = Object.fromEntries(questions.map(q => [q.id, q]));
  const state = {i:0, history:[], answers:{}, ranked:null, pick:null, biz:'', demoUsed:false, result:null};
  window.__sb = state; // test hook (read-only use)

  const ans = id => state.answers[id];
  const label = id => { const q = qById[id], a = q && q.answers && q.answers.find(x => x[0] === ans(id)); return a ? a[2] : ''; };
  const ai=()=>esc(ans('alias')||'JARVIS');
  const type=()=>({builder:['The Builder'],ideas:['The Ideas Person'],closer:['The Closer'],solver:['The Problem Solver']})[ans('style')];
  const calls=()=>ans('services')==='calls';
  const business=()=>calls()?'a plumber':'a gym';
  const job=()=>[null,calls()?'An AI voice receptionist':'A website'];
  const selected=()=>[ans('services')];
  const gym=`<div class="gym"><header><span>APEX / FIT</span><span>AUSTIN, TX</span></header><strong>Train with us.</strong><span>Choose a class ↓</span></div>`;
  const wave=`<div class="wave" aria-hidden="true">${Array.from({length:34},(_,i)=>'<i style="height:'+Math.round(8+Math.abs(Math.cos(i*.38)*Math.sin(i*7))*45)+'px"></i>').join('')}</div>`;
  const goButton=(s,name)=>{s.insertAdjacentHTML('beforeend',cta(name,'go'));$('#go',s).onclick=next};
  const sample=()=>calls()?'Apex Plumbing':'Apex Fit';
  const rows=items=>'<ol class="brief jobs">'+items.map(([title,detail])=>`<li><div><strong>${title}</strong><span>${detail}</span></div></li>`).join('')+'</ol>';
  // ---------- navigation ----------
  function go(i, dir = 1) { if (dir > 0) state.history.push(state.i); state.i = i; render(dir); }
  const next = () => go(state.i + 1);
  window.__sbGo = i => go(i); // test hook
  backBtn.onclick = () => {
    let prev = state.history.pop();
    while (prev !== undefined && auto.has(flow[prev])) prev = state.history.pop();
    if (prev === undefined) return;
    state.i = prev; render(-1);
  };

  const DOTS = 28;
  dotsEl.innerHTML = '<i></i>'.repeat(DOTS);
  function chrome(id) {
    const pct = state.i<0?100:Math.min(100,Math.round(state.i / flow.indexOf('success') * 100));
    const lit = state.i<0?DOTS:id === 'hero' ? -1 : Math.max(1, Math.round(pct / 100 * DOTS));
    dotsEl.classList.toggle('ambient', id === 'hero');
    $$('i', dotsEl).forEach((d, n) => { d.classList.toggle('on', n < lit); if (id === 'hero') d.style.animationDelay = (-(n * 137) % 3600) + 'ms'; });
    statusText.textContent=id==='hero'?'Start':id==='success'?'Complete':id==='dq'?'Paused':id==='capture'?'Call request':pct+'%';
    backBtn.hidden = noBack.has(id) || state.history.length === 0;
  }

  function render(dir = 1) {
    const id = state.i===-1?'dq':flow[state.i];
    const s = document.createElement('section');
    s.className = 'screen' + (dir < 0 ? ' back-anim' : '');
    s.dataset.screen = id;
    if(id.startsWith('q:')){
      const q=qById[id.slice(2)];
      if(screens[q.id]) screens[q.id](s,q); else question(s,q);
    }else screens[id](s);
    $$('audio',stage).forEach(a=>a.pause());
    stage.replaceChildren(s);
    chrome(id);
    const h = $('h1,h2', s); if (h && state.i > 0) { h.tabIndex = -1; h.focus({preventScroll:true}); }
    window.scrollTo({top:0, behavior:'instant'});
  }

  // ---------- questions ----------
  function qhead(q) {
    const n = questions.findIndex(x=>x.id===q.id) + 1;
    return `<svg class="qicon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#32d09f" stroke-width="2"/><circle cx="20" cy="20" r="10" fill="none" stroke="#7ee8c4" stroke-width="2"/><circle cx="20" cy="20" r="4" fill="#7ee8c4"/></svg>
      <span class="badge qcount">${n<=4?'About you · '+n+' of 4':n<=9?'Your setup · '+(n-4)+' of 5':'Platform cost'}</span><h2>${q.title.replace("{ai}",ai())}</h2><p class="sub">${esc(q.sub)}</p>`;
  }
  function choose(s, q, v, delay = 300) {
    if (s.dataset.locked) return; s.dataset.locked = '1';
    state.answers[q.id]=v;
    if(['industry','style','skill','goal'].includes(q.id)) delete state.answers.services;
    Lead.track('SB_Answer', {question:q.id, answer:v});
    setTimeout(()=>{if(!s.isConnected)return;
      if(q.id==='budget'&&v==='no')go(-1);
      
      else next()}, FAST ? 60 : delay);
  }
  function question(s, q) {
    s.innerHTML = qhead(q) + `<div class="answers ${q.kind}" role="group" aria-label="${esc(q.title.replace(/<[^>]+>/g, ''))}">${q.answers.map(([v, k, t, sub]) =>
      `<button type="button" class="answer" data-v="${v}" aria-pressed="${ans(q.id) === v}"><span class="ai">${icon(k, q.kind === 'chips' ? 19 : 22)}</span><span class="tx"><b>${esc(t)}</b><small>${esc(sub)}</small></span><span class="rad" aria-hidden="true"></span></button>`).join('')}</div>
      ${q.fine ? `<p class="fine">${esc(q.fine)}</p>` : ''}`;
    $$('.answer', s).forEach(b => b.onclick = () => {
      $$('.answer', s).forEach(x => x.setAttribute('aria-pressed', x === b));
      choose(s, q, b.dataset.v);
    });
  }
  function mountShowcase(root){
    const slides=[
      ['Finds You', 'Customers', '#83ffda', '#164c41', '<circle cx="84" cy="59" r="52"/><circle cx="84" cy="59" r="35"/><circle cx="84" cy="59" r="18"/><path d="M84 59L127 29A52 52 0 0 1 136 59Z" fill="currentColor" opacity=".35"/><path d="M84 59L127 29"/>', '<circle cx="52" cy="44" r="8" opacity=".2" fill="currentColor"/><circle cx="52" cy="44" r="3.5" fill="currentColor"/><circle cx="115" cy="78" r="8" opacity=".2" fill="currentColor"/><circle cx="115" cy="78" r="3.5" fill="currentColor"/><circle cx="84" cy="59" r="8" opacity=".2" fill="currentColor"/><circle cx="84" cy="59" r="3.5" fill="currentColor"/><circle cx="101" cy="38" r="8" opacity=".2" fill="currentColor"/><circle cx="101" cy="38" r="3.5" fill="currentColor"/>'],
      ['Figures Out', 'What to Sell', '#c4aaff', '#392657', '<rect x="29" y="16" width="109" height="84" rx="12"/><path d="M44 36h55M44 55h30M44 75h20" stroke-width="6"/>', '<circle cx="103" cy="66" r="24" fill="#26193c"/><path d="M120 83l20 20M94 66l6 6 13-14" stroke-width="5"/>'],
      ['Builds It', 'For You', '#93caff', '#183762', '<rect x="19" y="14" width="130" height="91" rx="10"/><path d="M19 34h130M30 24h1M38 24h1M46 24h1"/><rect x="30" y="46" width="50" height="46" rx="5" fill="currentColor" opacity=".4"/>', '<path d="M93 49h40M93 60h29M93 85h17" stroke-width="6"/><path d="M115 71l27 11-11 4-4 12Z" fill="currentColor"/>'],
      ['Writes Your', 'Sales Pitch', '#ffc78f', '#593623', '<path d="M32 18h104q10 0 10 10v49q0 10-10 10H65l-22 15V87H32q-10 0-10-10V28q0-10 10-10Z"/>', '<path d="M39 38h85M39 53h65M39 68h34" stroke-width="6"/><path d="M83 61v14"/>'],
      ['Helps Book', 'Meetings', '#ffafc5', '#552237', '<rect x="30" y="16" width="108" height="88" rx="12"/><path d="M30 39h108M56 9v16M112 9v16"/><path d="M48 57h4m15 0h4m15 0h4M48 77h4m15 0h4" stroke-width="6"/>', '<circle cx="117" cy="79" r="24" fill="#391828"/><path d="M106 79l8 8 15-17" stroke-width="5"/>']
    ];
    root.innerHTML=`<div class="carousel" role="group" aria-label="What JARVIS does">${slides.map(([a,b,tint,bg,base,detail],i)=>`
      <button type="button" class="cv" aria-label="${a} ${b}" style="--tint:${tint};--shade:${bg}">
        <span class="k">JARVIS / 0${i+1}</span><span class="title">${a}<br>${b}</span>
        <svg aria-hidden="true" viewBox="0 0 168 118" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${base}<g class="detail">${detail}</g></svg>
      </button>`).join('')}</div><div class="dotsnav">${slides.map(([a,b])=>`<button type="button" aria-label="Show ${a} ${b}"></button>`).join('')}</div>`;
    const track=$('.carousel',root),cards=$$('.cv',root),dots=$$('.dotsnav button',root);
    let active=0,start=null,timer;
    const stop=()=>clearInterval(timer);
    function show(i){
      active=(i+cards.length)%cards.length;
      cards.forEach((c,n)=>{
        const offset=(n-active+7)%5-2;
        c.style.setProperty('--pos',offset);
        c.style.setProperty('--depth',Math.abs(offset));
        c.style.zIndex=3-Math.abs(offset);
        c.tabIndex=n===active?0:-1;
        c.setAttribute('aria-current',n===active);
        dots[n].setAttribute('aria-current',n===active);
      });
    }
    show(0);
    if(!FAST) timer=setInterval(()=>{
      if(!root.isConnected)stop();
      else if(!document.hidden&&!root.matches(':hover'))show(active+1);
    },2000);
    root.onfocusin=stop;
    root.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();stop();show(active+(e.key==="ArrowLeft"?-1:1));dots[active].focus();
      }
    };
    dots.forEach((d,i)=>d.onclick=()=>{stop();show(i)});
    track.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      stop();start=e.clientX;track.setPointerCapture(e.pointerId);
    };
    track.onpointercancel=()=>{start=null};
    track.onpointerup=e=>{
      if(start===null||!e.isPrimary)return;
      const drag=e.clientX-start;start=null;
      if(Math.abs(drag)>24)return show(active-Math.sign(drag));
      const target=cards.indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest('.cv'));
      if(target>=0)show(target===active?active+1:target);
    };
    cards.forEach(c=>c.onclick=e=>{if(!e.detail){stop();show(active+1);cards[active].focus()}});
  }
  const screens = {
    hero(s) {
      const explore = params.get('angle') === 'discover';
      const title = explore ? 'What Could You Sell <span class="grad">With JARVIS?</span>' : 'Build Your Own <span class="grad">JARVIS AI</span>';
      const sub = explore
        ? 'Answer a few questions to see which service to try first, who might pay for it and what your AI assistant could build for them.'
        : 'Your personal AI that finds potential customers, figures out what to sell them and builds it for you.';
      s.innerHTML=`<span class="badge"><i></i>Answer the questions in under 60 seconds</span>
      <h1>${title}</h1>
      <p class="sub">${sub}</p>
      <div id="car" style="width:100%"></div>
      ${cta(explore ? 'Show me what I could sell' : 'Start building my JARVIS','start')}
      <p class="note"><strong>Run JARVIS from your phone. No laptop needed.</strong><br>Free setup call.<br>Requires <strong>at least US$50/month</strong> in AI credits.</p>`;
      mountShowcase($('#car',s));
      $('#start', s).onclick = () => { Lead.track('SB_Start'); next(); };
    },



    intro(s){
      s.innerHTML=`<span class="badge">How you make money</span><h2>You sell the service.<br><em>JARVIS does the heavy lifting.</em></h2>
      ${rows([['Finds potential customers','Looks for local businesses with a problem.'],['Figures out what to sell','A website or an AI voice receptionist.'],['Builds a demo','And drafts the message to the owner.']])}
      <p class="sub">You show the owner. If they want it, you can charge them to set it up.</p><p class="pass">“That’s exactly why I built JARVIS.” — Blake</p>`;
      goButton(s,'I want JARVIS to do this for me');
    },
    alias(s,q){
      s.innerHTML=qhead(q)+`<form id="namer"><label class="f">Assistant name<input id="alias" maxlength="20" value="${ai()}" autocomplete="off"></label>${cta('Use this name','go')}</form>`;
      $('#go',s).type='submit';
      $('#namer',s).onsubmit=e=>{e.preventDefault();choose(s,q,$('#alias',s).value.trim()||'JARVIS')};
    },
    reveal(s){
      state.answers.services ||= ans('industry')==='trades'||(ans('industry')==='auto'&&['closer','solver'].includes(ans('style')))?'calls':'web';
      s.innerHTML=`<span class="badge">Your type · ${type()[0]}</span><h2>${ans('experience')==='sold'?'Your next service':'Your first service'}<br><em>${job()[1]} for ${business()}</em></h2>
      <div class="brief"><b>Example business · ${sample()}</b><p>${calls()?'The plumber’s under a sink. A new customer calls. If nobody picks up, they’ll probably call the next plumber.':'The gym posts classes on Instagram. To try one, you have to message the owner and wait for a reply.'}</p><b>What ${ai()} can build</b><p>${calls()?'An AI that answers, checks the schedule and books the job while the plumber keeps working.':'A website where a new member can pick a class while the gym is closed.'}</p></div>`;
      goButton(s,calls()?'Hear the receptionist':'Open the website');
      s.insertAdjacentHTML('beforeend','<button class="alt" id="another">Show me the other service</button>');
      $('#another',s).onclick=()=>{state.answers.services=calls()?'web':'calls';render()};
    },
    lesson(s){
      s.innerHTML=`<span class="badge">Interactive example · ${sample()}</span><h2>${calls()?'Book a plumber <em>by phone.</em>':'Book a <em>trial class.</em>'}</h2>
      <div class="demo27">${calls()?`<div class="voice27">${wave}<b>“Thanks for calling Apex Plumbing, how can I help today?”</b><audio controls preload="none" src="retell-0.mp3"></audio><small>Retell AI demo · Pick a reason for calling</small></div>`:gym}
      <div class="choices27">${(calls()?['My faucet is leaking','I need a new water heater']:['Friday · 7 AM Strength','Saturday · 9 AM Pilates']).map(x=>`<button type="button" data-try>${x}</button>`).join('')}</div>
      <div id="result" aria-live="polite"></div></div><p class="note">Simulation only. No call, booking or message is sent.</p>`;
      const result=$('#result',s);
      $$('[data-try]',s).forEach(b=>b.onclick=()=>{
        $$('audio',s).forEach(a=>a.pause());
        $('#go',s)?.remove();
        const finish=time=>{
          result.innerHTML=`<strong>${calls()?'Booked on the plumber’s calendar':'Trial added to the gym calendar'}</strong><br>${b.textContent}${time?' · '+time:''}`;
          goButton(s,'See how I could sell this');
          $('#go',s).scrollIntoView({block:'nearest'});
        };
        if(!calls())return finish('');
        result.innerHTML='What time suits you best?<audio controls src="retell-1.mp3"></audio><div class="choices27"><button>Today at 2 PM</button><button>Today at 3 PM</button><button>Today at 4 PM</button><button>Tomorrow at 7 AM</button></div>';
        $('audio',result).play().catch(()=>{});
        $$('button',result).forEach(x=>x.onclick=()=>{$('audio',result).pause();finish(x.textContent)});
        result.scrollIntoView({block:'nearest'});
      });
    },
    pitch(s){
      s.innerHTML=`<span class="badge">${ai()} · Sample draft</span><h2>${ai()} wrote <em>your first message.</em></h2>
      <div class="brief"><b>To the owner of ${sample()}</b><p>${calls()?'Hey! I built an AI receptionist for Apex Plumbing. While you’re on a job, it answers the phone and books the next one right on your calendar. Want to try it?':'Hey! I saw you take trial bookings by DM. I made a website where people can pick a class and book right from your Instagram bio. Want to try it?'}</p></div>
      <p class="sub">If the owner says yes, ${ai()} can help you book a call to show them the demo. You charge for ${calls()?'setting up their receptionist':'launching their website'}.</p>`;
      goButton(s,'See what other people have sold using JARVIS');
    },
    proof(s){
      const items=[['arne1.png','Arne reports signing his first client for a landscaping website','First website · €2,350'],['arne2.png','Arne reports selling another website','Another website · €1,750']];
      s.innerHTML=`<span class="badge">Shared by Arne</span><h2>Arne sold a website.<br><em>Then he sold another.</em></h2><div class="proof27">${items.map(([id,alt,title])=>`<button type="button" aria-label="Enlarge screenshot. ${alt}"><b>${id.startsWith('arne')?'Arne · ':''}${title}</b><img src="${id}" alt="${alt}"></button>`).join('')}</div><p class="note">Self-reported sales. Individual results vary.</p><dialog><button class="alt">Close</button><img alt=""></dialog>`;
      const dialog=$('dialog',s);$('.alt',dialog).onclick=()=>dialog.close();
      $$('.proof27 button',s).forEach(b=>b.onclick=()=>{const img=$('img',b);$('img',dialog).src=img.src;$('img',dialog).alt=img.alt;dialog.showModal()});
      goButton(s,'See what I get');
    },
    offer(s){
      s.innerHTML=`<span class="badge">Your setup · ${ai()}</span><h2>Here’s what <em>you get.</em></h2>
      ${rows([['Your own AI assistant',label('when')+' · Look for '+(calls()?'plumbers missing calls':'gyms without websites')+'.'],['Your first pitch','JARVIS drafts a message you can send to the owner.'],['A free setup call',ans('skill')==='none'?'We’ll guide you from your very first prompt.':'We’ll help you set up your AI and try your first request.']])}
      <details class="pass"><summary>My first day · ${label('time')}</summary><p>${label('goal')} · ${label('income')} goal</p><p>${ai()}, find ${business()} that needs ${calls()?'someone to answer missed calls':'a website'}. Build a demo and draft a message to the owner.</p></details><p class="sub"><strong>Why is it free?</strong><br>The AI platform pays us for eligible signups. You pay the platform for credits.</p>`;
      goButton(s,'See the cost of credits');
    },
    dq(s){
      s.innerHTML=`<span class="badge">Setup paused</span><h2>Come back when it <em>fits your budget.</em></h2><p class="sub">JARVIS requires at least US$50/month in AI credits. You haven’t been charged and no call has been requested.</p>${cta('Change my answer','change')}`;
      $('#change',s).onclick=()=>backBtn.click();
    },
    capture(s){
      if(ans('budget')!=='yes')return screens.dq(s);
      state.pick=selected()[0];state.ranked=selected();
      s.innerHTML=`<span class="badge">Get access</span><h2>Where can we send <em>your access?</em></h2><p class="sub">We’ll call you to set up ${ai()}. Wait for our call before creating an account.</p><div class="pass">${type()[0]} · ${job()[1]} for ${business()}</div>`;
      s.append($('#capture-tpl').content.cloneNode(true));
      Lead.track('SB_FormOpen');
      form(s);

    },
    success(s){
      showConfirmation(s,state.pick,true);
    }
  };
  const lengths = {'+1':[10,10],'+44':[9,11],'+61':[9,9],'+64':[7,11],'+353':[7,11],'+91':[10,10],'+92':[9,11],'+880':[8,11],'+63':[9,11],'+62':[8,13],'+60':[7,11],'+65':[8,8],'+27':[9,10],'+234':[8,11],'+254':[9,10],'+233':[9,10],'+971':[8,10],'+966':[8,10],'+49':[9,12],'+33':[9,9],'+31':[9,9],'+34':[9,9],'+39':[8,11],'+48':[9,9],'+55':[10,11],'+52':[10,10],'+81':[9,11],'+82':[8,11],'+94':[9,9],'+977':[9,11]};
  function form(s) {
    const f = $('#lead', s), btn = $('button[type=submit]', f), btnLabel = $('b', btn), err = $('#error', f), el = f.elements;
    const bad = (input, msg) => { input.setAttribute('aria-invalid', 'true'); err.textContent = msg; input.focus(); return false; };
    f.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
    f.addEventListener('change', e => e.target.removeAttribute('aria-invalid'));
    f.addEventListener('submit', async e => {
      e.preventDefault(); if (btn.disabled) return; err.textContent = ''; $$('[aria-invalid]', f).forEach(x => x.removeAttribute('aria-invalid'));
      const name = el.name.value.trim(), email = el.email.value.trim().toLowerCase();
      if (name.length < 2) return bad(el.name, 'Add your first name.');
      if (!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)) return bad(el.email, 'Check your email address.');
      const cc = el.prefix.value; let local = el.phone.value.replace(/[\s().-]/g, '');
      if (local.startsWith(cc)) local = local.slice(cc.length);
      if (cc !== '+39') local = local.replace(/^0/, '');
      if (cc === '+1' && local.length === 11 && local.startsWith('1')) local = local.slice(1);
      const [min, max] = lengths[cc] || [7, 15];
      if (local.length < min || local.length > max || !/^\d+$/.test(local) || cc.length + local.length > 16 || (cc === '+1' && !/^[2-9]\d{9}$/.test(local)))
        return bad(el.phone, 'Check the country code and phone number.');
      if (!el.cost.checked) return bad(el.cost, 'Tick the box to confirm you understand you’ll need at least US$50/month in AI credits.');
      if (!el.call.checked) return bad(el.call, 'Tick the box to request your setup call.');
      backBtn.disabled = true; btn.disabled = true; btnLabel.textContent = 'Saving…';
      try {
        state.result = await Lead.submit({name, email, phone:cc + ' ' + local, country:el.prefix.selectedOptions[0].dataset.country,
          sms:el.sms.checked ? 'yes' : 'no', call:el.call.checked ? 'yes' : 'no',
          costText:$('#cost-copy', f).textContent, callText:$('#call-copy', f).textContent, smsText:$('#sms-copy', f).textContent},
          {...state.answers, work_style:type()[0], business_name:state.biz || null}, {primary:state.pick, alts:(state.ranked || []).filter(x => x !== state.pick).slice(0, 2)});
        Lead.track('SB_Lead', {service:state.pick});
        if (state.result.target) { location.replace(state.result.target); return; }
        next();
      } catch {
        err.textContent = 'We couldn’t save that. Check your connection and try again.';
        backBtn.disabled = false; btn.disabled = false; btnLabel.textContent = 'Try again';
      }
    });
  }

  render();
})();
