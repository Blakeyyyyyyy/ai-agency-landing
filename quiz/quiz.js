'use strict';

const WATCH_FRACTION = 0.80;
const VIDEO = 'oaxxctdtjw'; // /go/ Wistia media ID
// National number lengths from /go/.
const PLEN={'+1':[10,10],'+44':[9,11],'+61':[9,9],'+64':[7,11],'+353':[7,11],'+91':[10,10],'+92':[9,11],'+880':[8,11],'+63':[9,11],'+62':[8,13],'+60':[7,11],'+65':[8,8],'+27':[9,10],'+234':[8,11],'+254':[9,10],'+233':[9,10],'+971':[8,10],'+966':[8,10],'+49':[9,12],'+33':[9,9],'+31':[9,9],'+34':[9,9],'+39':[8,11],'+48':[9,9],'+55':[10,11],'+52':[10,10],'+81':[9,11],'+82':[8,11],'+94':[9,9],'+977':[9,11]};

const params = new URLSearchParams(location.search);
const angle = /^(?:[1-9]|1[0-2])$/.test(params.get('o')) ? Number(params.get('o')) : 1;
const [lead, gap, sub, prompt, choices] = openings[angle-1];
const sample = params.get('sample') === '1' || window.top !== window;
const paid = paidTraffic(angle, sample);
const buyers = ["A plumber","A gym owner","A real estate agent"];
const icons = [
  '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#075D47" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-3a8 8 0 0 1 6-8m4 0a8 8 0 0 1 6 8v3M10 10V4h4v6M2 16h20v3H2z"/></svg>',
  '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#075D47" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10v4m3-7v10m3-12v14m8-14v14m3-12v10m3-7v4M8 12h8"/></svg>',
  '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#075D47" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 11 12 3l10 8m-17-2v12h14V9m-9 12v-7h4v7"/></svg>'
];
const cases = [
  [
    {
      issue:'Calls go to voicemail', service:'An AI receptionist',
      why:'You picked missed calls. I’d show them what happens when they’re under a sink and the phone rings.',
      ask:'when you miss a call on a job, who rings the customer back?',
      offer:'hear how it’d answer for you',
      demo:'Call the demo about a leaking faucet. Have it take your ZIP code and number, then read both back.'
    },
    {
      issue:'It’s hard to request a quote', service:'A quote request website',
      why:'You picked quotes. I’d make it easy to show the plumber what’s broken before they call back.',
      ask:'how do customers show you what’s leaking before you drive out?',
      offer:'see a quote page that takes photos',
      demo:'Show a phone page with a photo upload, ZIP code and callback number. Walk through a mock request for a leaking faucet.'
    }
  ],
  [
    {
      issue:'Nobody picks up during class', service:'An AI receptionist',
      why:'You picked unanswered calls. I’d show how a new member can ask about a trial while the coach is teaching.',
      ask:'who answers questions about trials when you’re coaching?',
      offer:'hear AI handle a trial inquiry',
      demo:'Call the demo during a pretend class. Ask about beginner sessions and have it take a name and callback number.'
    },
    {
      issue:'It’s hard to book a trial', service:'A trial booking website',
      why:'You picked trial bookings. I’d put one clear way to try the gym right beside the class schedule.',
      ask:'can I try a class without having to DM you first?',
      offer:'see a trial booking page for your gym',
      demo:'Open a sample schedule on your phone. Pick a beginner class, tap “Try this class” and show a booking preview.'
    }
  ],
  [
    {
      issue:'Calls come in during showings', service:'An AI receptionist',
      why:'You picked calls during showings. I’d show the agent how to capture interest in another listing while they’re busy.',
      ask:'when you’re showing a house, who picks up the next buyer’s call?',
      offer:'hear how AI could take the details',
      demo:'Call about an open house. Have the demo take the listing address, a preferred viewing time and a callback number.'
    },
    {
      issue:'Photos don’t show the layout', service:'A property video walkthrough',
      why:'You picked the layout. I’d help buyers see how the rooms connect before they come over.',
      ask:'can buyers tell how the kitchen opens onto the living room from the photos?',
      offer:'see those rooms as a walkthrough',
      demo:'Use approved photos of adjoining rooms. Play them in walking order beside the floor plan so the agent can check the layout.'
    },
    {
      issue:'Buyers can’t request a showing', service:'A listing website',
      why:'You picked showing requests. I’d put the next step right under the listing photos.',
      ask:'how does a buyer request a showing from your listing?',
      offer:'see how I’d put that right under the photos',
      demo:'Open a sample listing on your phone. Tap “Request a showing”, pick a time and show the request preview.'
    }
  ]
];
const price = 'The course and Jarvis setup are free. You pay the platform about US$50 a month. We may earn a commission if you sign up.';
const owners = ['the plumber','the gym owner','the agent'];
const scenarios = cases.flatMap((group,buyer) => group.map(item => ({...item,buyer,owner:owners[buyer]})));
const calls = [0,2,4], pages = [1,3,6], byBusiness = [[0,1],[2,3],[4,5,6]];
const business = ['A plumbing business','A gym','A real estate office'];
const problems = ['What might cost them a job?', 'Where might they lose a new member?', 'What’s getting in the buyer’s way?'];
const pitchRoutes = [
  ['Who missed the call?',calls,business],
  ['What should a beginner be able to do?', [2,3], ['Ask a question during class','Book a trial online']],
  ['What’s missing from the listing?', [5,6], ['A feel for the layout','A way to request a showing']]
];
const demoRoutes = [
  ['What are they calling about?',calls,['A leaking faucet','A trial class','An open house']],
  ['What should they try to do?',pages,['Request a quote','Book a trial','Request a showing']],
  ['What should the video show?', [5,5],['How two rooms connect','The route from the front door']]
];
function followUp(first) {
  const issue = ids => ids.map(id => scenarios[id].issue);
  const pain = ['Which business is it?',calls,business];
  const website = ['What were you trying to book?', [3,6],['A trial class','A house viewing']];
  const video = ['What can’t you picture?', [5,5], ['The rooms side by side','The walk through the house']];
  switch (angle) {
    case 1: return [problems[first],byBusiness[first],issue(byBusiness[first])];
    case 2: return pitchRoutes[first];
    case 3: return ['Who are you reaching out to?',[0,3,5],buyers];
    case 4: return [pain,website,video][first];
    case 5: return demoRoutes[first];
    case 6: return [pain,['What’s holding up the quote?', [0,1], ['I got voicemail','I can’t send a photo']],['What happened?', [4,6], ['The agent didn’t pick up','There’s no request button']]][first];
    case 7: return ['Who’s on the other end?', [calls,pages,[1,3,5]][first],buyers];
    case 8: return ['What else is happening at the same time?',byBusiness[first],[
      ['The phone rings','Someone needs a quote'],
      ['A beginner calls','Someone wants to book a trial'],
      ['Another buyer calls','A buyer can’t picture the rooms','Someone wants a viewing']
    ][first]];
    case 9: return ['Who are you meeting?', [1,2,5],buyers];
    case 10: return ['What keeps coming up?',byBusiness[first],issue(byBusiness[first])];
    case 11: return [demoRoutes[0],demoRoutes[1],video][first];
    case 12: return ['What do you notice?',byBusiness[first],[
      ['The phone won’t stop ringing','They’re chasing photos for a quote'],
      ['A call goes to voicemail','Someone’s asking how to try a class'],
      ['The agent misses a call','The rooms look different online','A buyer wants a second look']
    ][first]];
  }
}
const age = ['Yes, I’m 18 or over','No, I’m under 18'];
const key = 'jarvis-quiz-v4-' + angle + '-' + VIDEO + (paid.live ? '-live' : '-preview');
const main = document.querySelector('main');
const find = selector => main.querySelector(selector);
const fresh = () => ({answers:[], ranges:[], position:0, page:'quiz'});
let state = fresh();
try { if (!sample) state = JSON.parse(sessionStorage.getItem(key)) || state; } catch {}
function save() {
  if (sample) return;
  try { sessionStorage.setItem(key, JSON.stringify(state)); } catch {}
}
let leave = () => {};
function show(page, html, css = '') {
  leave();
  leave = () => {};
  state.page = page;
  save();
  main.className = css;
  main.innerHTML = html;
  if (location.protocol === 'file:') {
    main.querySelectorAll('a[href^="/"]').forEach(link => {
      link.href = '..'+link.getAttribute('href')+'index.html';
    });
  }
  const title = find('h1');
  if (!sample) {
    title.tabIndex = -1;
    title.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  document.title = title.textContent + ' · The AI Agency Builder';
}
const back = label => `<button type="button" class="back">← ${label}</button>`;
const arrow = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22"><path d="M3 11h15m-7-7 7 7-7 7" stroke="#075D47" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const signal = '<div class="signal"><img src="signal.svg" alt="" width="342" height="76">Jarvis / AI assistant</div>';
const disclosure = '<footer>18+ · Free quiz, course and Jarvis setup. Setup requires a paid platform. We may earn a commission.<div><a href="/privacy/" target="_blank" rel="noopener">Privacy Policy</a><a href="/terms/" target="_blank" rel="noopener">Terms</a></div></footer>';
function quiz(index = state.answers.length) {
  const previous = state.answers[index];
  state.answers.length = index;
  const [next,, options] = index ? followUp(state.answers[0]) : [];
  const question = [prompt,next,'Are you 18 or over?'][index];
  const answers = [choices,options,age][index];
  const hint = ['', '', 'The course and setup call are for adults.'][index];
  const heading = index ? 'h1' : 'h2';
  const hero = `<div class="hero ${angle===1?'':'compact'}">${signal}<h1>${lead} <span>${gap}</span></h1><p>${sub}</p></div>`;
  show('quiz', `${index ? signal : hero}
    <div class="options"><div id="step" class="label">Jarvis asks · ${index+1} of 3</div>
    <${heading} id="prompt" aria-describedby="step">${question}</${heading}>
    ${hint?'<p>'+hint+'</p>':''}
    <div class="choices" role="group" aria-labelledby="prompt">
      ${answers.map((label,i) => `<button aria-pressed="${i === previous}">${!index && [1,10].includes(angle)? icons[i]:''}<span>${label}</span>${arrow}</button>`).join('')}
    </div>${index ? back('Back') : disclosure}</div>`, index ? 'question' : 'intro');
  if (index) find('.back').onclick = () => quiz(index-1);
  main.querySelectorAll('.choices button').forEach((button,i) => {
    button.onclick = () => {
      if (sample) return;
      state.answers.push(i);
      if (!index) paid.log('quiz_start');
      if (index === 2) return i === 1 ? underAge() : result();
      quiz();
    };
  });
}
function underAge() {
  show('age', `<h1>Thanks for checking.</h1><p>You need to be 18 or over to apply. We haven’t asked for any contact details.</p>${back('Back')}`);
  find('.back').onclick = () => quiz(2);
}
function match() {
  const [first, second] = state.answers;
  const [question,ids,options] = followUp(first);
  const id = ids[second];
  const item = scenarios[id];
  const service = item.service + ' for ' + buyers[item.buyer].toLowerCase();
  const offer = [
    'I’ll set up a receptionist that answers while you’re on a job and sends you the details for the callback.',
    'I’ll put a quote form on your site so you can see the leak before you drive out.',
    'I’ll set up a receptionist that handles trial enquiries while you coach.',
    'I’ll let people pick a class and request a trial right from your schedule.',
    'I’ll set up a receptionist that takes the next buyer’s details while you’re showing a home.',
    'I’ll turn your listing photos into a walkthrough so buyers can see how the rooms fit together.',
    'I’ll give buyers a way to request a viewing right under the listing photos.'
  ][id];
  const alternate = id===5 && second===1 && [4,5,11].includes(angle);
  const demo = alternate ? 'Open the floor plan. Play approved photos in order from the front door to the kitchen. Pause at each turn and check it against the plan.' : item.demo;
  const action = [
    'Put the call on speaker. Ask about a leaking faucet and listen for the callback details.',
    'Open the quote form. Tap “Add photo” and show the plumber what arrives with the request.',
    'Call on speaker. Ask about a beginner trial and listen for the follow-up question.',
    'Open the schedule. Pick a class. Tap “Try this class” and stop at the preview.',
    'Call on speaker and ask for a showing. Listen for the address and time to be read back.',
    alternate ? 'Swipe from the front door to the kitchen, one turn at a time.' : 'Swipe from the kitchen to the living room. Point out the connecting doorway.',
    'Open the listing. Scroll past the photos. Tap “Request a showing” and pick a time.'
  ][id];
  const ask = item.ask[0].toUpperCase()+item.ask.slice(1);
  const invitation = 'Want to '+item.offer+'?';
  const pitch = ask+' '+invitation;
  const scene = ['Outside the van','At the gym desk','At the open house'][first];
  const replies = ['I’ll keep it quick. '+ask, 'Perfect. '+ask, 'Easy. Before I send it, '+item.ask];
  const lines = ['Hey, '+item.ask+' '+invitation, 'Quick question, '+item.ask, 'Hey, just had a thought. '+ask+' I can send you a quick demo.'];
  const [label,title,body,detail,detailText] = [
    ['What I’d sell',service,item.why,'Pitch it',pitch],
    ['Your build brief',item.service,'Start with '+choices[first].toLowerCase()+'. '+demo,'Ask the owner',pitch],
    [['Text this','Open the call','Record this'][first],lines[first],service,'Show them',demo],
    ['What I’d pitch',offer,'The customer says “'+choices[first]+'.”','Show the fix',demo],
    ['Hand it over',action,service,'Then ask',ask],
    ['Fix this first · '+choices[first],item.issue,offer,'Test the fix',action],
    ['Your reply to '+choices[first],replies[first],'Let them answer. Then try this.','Your next line',offer+' '+invitation],
    ['Ask this first',ask,'Wait for their answer. If that’s a problem, show them how you’d fix it.','Your demo',demo],
    ['Your first pitch', [service,pitch,action][first], [offer,service,pitch][first], ['Say this','Show this','Offer this'][first], [pitch,demo,offer][first]],
    ['Your offer for '+item.owner,offer,item.issue+'. Here’s how to show the difference.','Try it together',action],
    ['Open '+choices[first],action,service,'Ask them',ask],
    [scene,'Hey, '+item.ask,'Give them a chance to tell you how they handle it now.','If it’s a headache',offer]
  ][angle-1];
  return {label,title,body,detail,detailText,service,question,answer:options[second]};
}
function result() {
  const m = match();
  paid.log('quiz_finish');
  show('result', `${signal}<div class="label">${m.label}</div>
    <h1>${m.title}</h1><p>${m.body}</p>
    <section><h2 class="label">${m.detail}</h2><blockquote>${m.detailText}</blockquote></section>
    ${state.answers[3] ? '<p class="note">'+timing()+'</p>' : ''}
    <button class="primary">Watch the free training →</button>${back('Edit answers')}`,'result');
  find('.primary').onclick = training;
  find('.back').onclick = () => quiz(3);
}
// Use the union of actual playback intervals. Neither a seek nor replaying a
// section increases coverage. Native played also works at different speeds.
function coverage(video) {
  const played = video.played;
  const intervals = state.ranges.slice();
  for (let i = 0; i < played.length; i++) intervals.push([played.start(i), played.end(i)]);
  const merged = [];
  for (const [start,end] of intervals.sort((a,b) => a[0]-b[0])) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1],end);
    else merged.push([start,end]);
  }
  state.ranges = merged;
  return merged.reduce((sum,[start,end]) => sum + end - start, 0) / video.duration;
}
function training() {
  const threshold = WATCH_FRACTION*100;
  show('video', `<div class="label">Free training</div><h1>See how Jarvis works</h1>
    <video controls playsinline preload="metadata" aria-label="Jarvis training" aria-describedby="instruction"></video>
    <div class="label" id="percent">0% watched</div>
    <p id="instruction" role="status">The application opens after you watch ${threshold}%. Skipped sections don’t count.</p>
    <button class="primary" id="apply" hidden>Apply for free Jarvis + course →</button>
    <button class="primary" id="retry" hidden>Reload video</button>
    <p class="note">${price}</p>${back('Your result')}`, 'training');
  const video = find('video'), apply = find('#apply'), retry = find('#retry'), status = find('#instruction');
  let timer;
  function unavailable() {
    if (!apply.hidden) return;
    status.textContent = 'The video didn’t load. Retry to continue from where you left off.';
    retry.hidden = false;
  }
  function waitForVideo() {
    clearTimeout(timer);
    timer = setTimeout(unavailable,15000);
  }
  function update() {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    const fraction = coverage(video);
    state.position = video.currentTime;
    state.percent = Math.min(100,Math.floor(fraction*100));
    find('#percent').textContent = state.percent + '% watched';
    if (fraction >= WATCH_FRACTION) {
      if (apply.hidden) paid.log("quiz_unlock");
      apply.hidden = false;
      retry.hidden = true;
      status.textContent = 'You can apply now.';
    } else if (video.ended) status.textContent = `Watch the missed sections to reach ${threshold}%. You can replay from the start.`;
    save();
  }
  video.onloadedmetadata = () => {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return unavailable();
    if (state.position && state.position < video.duration) video.currentTime = state.position;
    clearTimeout(timer);
    update();
  };
  video.oncanplay = video.onplaying = () => {
    clearTimeout(timer);
    if (!retry.hidden) status.textContent = `Watch ${threshold}% to apply.`;
    retry.hidden = true;
  };
  video.onwaiting = waitForVideo;
  video.onerror = unavailable;
  video.ontimeupdate = video.onpause = video.onended = update;
  window.addEventListener('pagehide', update);
  leave = () => {
    clearTimeout(timer);
    window.removeEventListener('pagehide', update);
    video.ontimeupdate = video.onpause = video.onended = video.onwaiting = video.onerror = video.onloadedmetadata = null;
    video.oncanplay = video.onplaying = null;
    video.pause();
    update();
    video.removeAttribute('src');
    video.load();
  };
  apply.onclick = () => { if (coverage(video) >= WATCH_FRACTION) application(); };
  retry.onclick = training;
  find('.back').onclick = result;
  waitForVideo();
  // A double-clicked Mac file is an offline review only. Never substitute
  // the offline cut on a hosted page.
  if (location.protocol === 'file:') {
    video.src = '../vsl/vsl.mp4';
    return;
  }
  // The same Wistia media as /go/, via its MP4 rendition. Native played
  // exposes exact unique intervals even when visitors scrub or change speed.
  const controller = new AbortController();
  const cleanup = leave;
  leave = () => { controller.abort(); cleanup(); };
  fetch('https://fast.wistia.com/embed/medias/'+VIDEO+'.json', {signal:controller.signal})
    .then(response => {
      if (!response.ok) throw Error('Video unavailable');
      return response.json();
    }).then(({media}) => {
      if (controller.signal.aborted) return;
      const mp4 = media.assets.filter(asset =>
        (asset.ext === 'mp4' || asset.contentType === 'video/mp4' || /(^|_)mp4_video$/.test(asset.type)) &&
        asset.type !== 'original' && asset.width > 0 && asset.url.startsWith('https://'));
      const target = innerWidth < 600 ? 960 : 1280;
      const rank = a => Math.abs(a.width-target);
      const file = mp4.sort((a,b)=>rank(a)-rank(b))[0];
      if (!file) throw Error('No MP4');
      const still = media.assets.find(a => a.type === 'still_image');
      if (still) video.poster = still.url.replace(/\.bin$/,'.jpg');
      video.src = file.url.replace(/\.bin$/,'.mp4');
    }).catch(() => { if (!controller.signal.aborted) unavailable(); });
}

function application() {
  if (state.answers[2] !== 0 || !(state.percent >= 80)) return training();
  show('form', document.getElementById('application').innerHTML);
  paid.log('modal_open');
  const form = find('form'), phone = find('#mphone'), cc = find('#mcc');
  const send = find('#msend'), backButton = find('.back'), error = find('#merr');
  find('#timing').textContent = 'Our team will call to help you set up Jarvis.';
  backButton.onclick = training;
  let picked = false;
  if (paid.live) fetch('https://ipwho.is/').then(r=>r.json()).then(data=>{
    if (picked || !cc.isConnected) return;
    const index = Array.from(cc.options).findIndex(o=>o.text.includes(' '+data.country_code+' +'));
    if (index >= 0) cc.selectedIndex = index;
  }).catch(()=>{});
  function validatePhone() {
    let digits = phone.value.replace(/\D/g,'').replace(/^0/,'');
    if (cc.value === '+1' && digits.length === 11) digits = digits.replace(/^1/,'');
    const [min,max] = PLEN[cc.value] || [7,15];
    phone.setCustomValidity(phone.value && (digits.length < min || digits.length > max || /[a-z]/i.test(phone.value))
      ? 'Check the number and country code.' : '');
  }
  phone.oninput = cc.onchange = () => { picked = true; validatePhone(); };
  const name = find('#mname'), email = find('#memail');
  name.oninput = () => name.setCustomValidity(name.value.trim().length < 2 ? 'Enter your full name.' : '');
  email.oninput = () => email.setCustomValidity(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim()) ? '' : 'Enter your email address.');
  form.onsubmit = async event => {
    event.preventDefault();
    if (send.disabled || state.answers[2] !== 0 || !(state.percent >= 80)) return;
    validatePhone();
    name.oninput();
    email.oninput();
    if (!form.reportValidity()) return;
    if (!paid.live) {
      show('preview','<h1>Preview: nothing was sent</h1><p>No application was submitted.</p>'+back('Start again'));
      find('.back').onclick = () => { state = fresh(); quiz(); };
      return;
    }
    const m = match(), label = send.textContent;
    const lead = {
      name:name.value.trim(), email:email.value.trim(), phone:cc.value + ' ' + phone.value.trim(),
      country:cc.selectedOptions[0].textContent.match(/([A-Z]{2})\s*\+/)?.[1] || cc.value,
      income:find('#mincome').value, source:'paid'
    };
    const quizData = {
      opening:angle, first:choices[state.answers[0]], followUp:m.question, second:m.answer,
      adult:age[0], service:m.service,
      watched:state.percent
    };
    send.disabled = backButton.disabled = true;
    send.textContent = 'One moment…';
    error.textContent = '';
    try {
      await paid.submit(lead,quizData,find('#msms').checked);
      state = fresh();
      save();
      location.replace('/confirm-go/');
    } catch {
      error.textContent = 'We couldn’t confirm your application. Please try again.';
      send.disabled = backButton.disabled = false;
      send.textContent = label;
    }
  };
}

if (sample) quiz(0);
else if (state.answers[2] === 1) underAge();
else if (state.answers.length !== 3) quiz();
else if (state.page === 'form' && state.percent >= 80) application();
else if (state.page === 'video') training();
else result();
