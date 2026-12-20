'use strict';

// Only a top-level page at the canonical HTTPS origin can send anything.
// The picker and its samples never initialise paid traffic, even on production.
function paidTraffic(opening, sample, trackedTest = false) {
  const live = !sample && location.origin === 'https://theaiagencybuilder.com';
  if (!live && !trackedTest) return {live:false, log() {}, measure() {}};

  const relay = 'https://blake-discord-relay.vercel.app/api/';
  const variant = 'quiz-' + opening;
  // /register/ passes this ID to the same relay for browser / server deduplication.
  // Keep it stable on a retry after a timeout.
  const eventID = 'lead-'+crypto.randomUUID();
  const visitor = (() => {
    const id = crypto.randomUUID();
    try {
      const saved = localStorage.getItem('ab_vid');
      if (saved) return saved;
      localStorage.setItem('ab_vid',id);
    } catch {}
    return id;
  })();
  const tags = {};
  const url = new URL(location.href);
  for (const [key,value] of url.searchParams) {
    if (/^(utm_[a-z0-9_]+|fbclid|gclid|gbraid|wbraid|ttclid|msclkid|ad_id|adset_id|campaign_id)$/.test(key)) {
      tags[key] = value.slice(0,512);
    }
  }
  const storageKey = 'quiz.tags.'+opening;
  try {
    if (Object.keys(tags).length) sessionStorage.setItem(storageKey,JSON.stringify(tags));
    else Object.assign(tags,JSON.parse(sessionStorage.getItem(storageKey)));
  } catch {}

  // Same anonymous visitor convention as /go/. No contact data in analytics.
  const group = live ? 'paid' : url.searchParams.get('qa') === '1' ? 'quiz_qa' : 'quiz_test';
  const measured = new Set();
  let settings;
  async function measure(event) {
    if (measured.has(event)) return;
    measured.add(event);
    try {
      settings ||= configuration();
      const {write} = await settings;
      const row = {email:'ab-'+visitor, name:'', question:'ab_'+event, answer:group+':'+variant};
      const response = await write('waitlist_events',row);
      if (!response.ok) throw Error('Event rejected');
    } catch {
      settings = null;
      measured.delete(event);
      console.warn('Quiz tracking unavailable',event);
    }
  }
  if (trackedTest) {
    measure('page_view');
    return {live:false, log:measure, measure};
  }

  function script(src) {
    const el = document.createElement('script');
    el.async = true;
    el.src = src;
    document.head.appendChild(el);
  }
  script('https://app.usecortana.ai/api/hub/v1/cmvg29b6a0003na02hp89az20');
  const pixel = fetch(relay+'pixel-config').then(r=>r.json()).then(({pixelId})=>{
    if (!pixelId) return;
    if (!window.fbq) {
      const queue = function() {
        if (queue.callMethod) queue.callMethod.apply(queue,arguments);
        else queue.queue.push(arguments);
      };
      Object.assign(queue,{queue:[],push:queue,loaded:true,version:'2.0'});
      window.fbq = window._fbq = queue;
      script('https://connect.facebook.net/en_US/fbevents.js');
    }
    window.fbq('init',pixelId);
    window.fbq('track','PageView',{ab_test:'paid',ab_variant:variant});
    return window.fbq;
  }).catch(()=>null);

  function post(endpoint, payload, extraHeaders={}) {
    return fetch(endpoint,{
      method:'POST', headers:{'Content-Type':'application/json',...extraHeaders},
      body:JSON.stringify(payload),keepalive:true, signal:AbortSignal.timeout(15000)
    });
  }
  const logged = new Set();
  function log(event) {
    if (logged.has(event)) return;
    logged.add(event);
    measure(event);
    post(relay+'ab-event',{event,test:'paid',variant,visitor,path:location.pathname}).catch(()=>{});
  }
  log('page_view');

  // Use the same public application configuration as /go/. Read only the
  // form's literals. Never evaluate markup or scripts, or ship a second key.
  // Fail closed before accepting data if the paid handler changes shape.
  async function configuration() {
    const response = await fetch('/go/', {signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error('Paid form unavailable');
    const form = (await response.text()).split('id="mwrap"')[1];
    if (!form) throw Error('Paid form missing');
    const config = form.match(/var U="(https:\/\/[a-z0-9]+\.supabase\.co)", K="([\w.-]+)"/);
    const hooks = [...form.matchAll(/fetch\('(https:\/\/services\.leadconnectorhq\.com\/hooks\/[\w/-]+)'/g)].map(m=>m[1]);
    if (!config || (live && (hooks.length!==2 || !form.includes(relay+'create-lead')))) throw Error('Paid form changed');
    const headers = {apikey:config[2],Authorization:'Bearer '+config[2],Prefer:'return=minimal'};
    return {write:(table,data)=>post(config[1]+'/rest/v1/'+table,data,headers), hooks};
  }
  function tag(endpoint,fields) {
    fetch(endpoint,{method:'POST',mode:'no-cors',body:new URLSearchParams(fields),keepalive:true}).catch(()=>{});
  }

  async function submit(lead,quiz,sms) {
    const {name,email,phone,source} = lead;
    const {write,hooks} = await configuration();
    log('form_submit');
    const fields = {
      phone, ready_now:'yes', sms_consent:sms?'yes':'no', cost_ack:'yes',
      quiz:JSON.stringify({...quiz,visitor,variant,tags})
    };
    const waitlist = await write('waitlist',{name,email,source});
    if (!waitlist.ok && waitlist.status!==409) throw Error('Waitlist rejected');
    const events = await write('waitlist_events',Object.entries(fields).map(([question,answer])=>({name,email,question,answer})));
    if (!events.ok) throw Error('Answers rejected');

    // A waitlist conflict or a failed relay is never proof of a lead.
    const sourceUrl = new URL('/quiz/',location.origin);
    sourceUrl.search = new URLSearchParams({...tags,o:opening});
    const response = await post(relay+'create-lead',{
      ...lead,variant,visitor,event_id:eventID,source_url:sourceUrl.href,
      // Close "Page Version". The relay keeps quiz leads out of the /go split3 counts.
      page_version:opening === 5 ? 'quiz-A' : 'quiz-B'
    });
    if (!response.ok) throw Error('Lead rejected');
    // The relay's reply format isn't documented. Any 2xx counts unless it names a failure,
    // so a saved lead never sees an error and applies twice.
    const result = await response.json().catch(()=>null);
    if (result && (result.error || result.success===false || result.ok===false)) throw Error('Lead not confirmed');
    tag(hooks[0],{name,email,phone,source,tag:'organic-waitlist'});
    tag(hooks[1],{name,email,phone,tag:'applied-super-hot',event:'applied'});
    write('waitlist_events',{name,email,question:'landing_apply',answer:'1'}).catch(()=>{});
    try { localStorage.setItem('waitlist.joined','1'); } catch {}
    log('quiz_success');
    try {
      sessionStorage.setItem('quiz.pending',JSON.stringify({eventID,variant}));
    } catch {
      // If storage is blocked there is no token for /confirm-go/ to consume.
      const track = await Promise.race([pixel,new Promise(resolve=>setTimeout(resolve,1000))]);
      if (track) track('track','Lead',{ab_test:'paid',ab_variant:variant},{eventID});
    }
  }
  return {live, log, measure, submit};
}
