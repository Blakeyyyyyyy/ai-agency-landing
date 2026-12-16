'use strict';

const WATCH_FRACTION = 0.80;
const VIDEO = 'oaxxctdtjw'; // /go/ Wistia media ID
// National number lengths from /go/.
const PLEN={'+1':[10,10],'+44':[9,11],'+61':[9,9],'+64':[7,11],'+353':[7,11],'+91':[10,10],'+92':[9,11],'+880':[8,11],'+63':[9,11],'+62':[8,13],'+60':[7,11],'+65':[8,8],'+27':[9,10],'+234':[8,11],'+254':[9,10],'+233':[9,10],'+971':[8,10],'+966':[8,10],'+49':[9,12],'+33':[9,9],'+31':[9,9],'+34':[9,9],'+39':[8,11],'+48':[9,9],'+55':[10,11],'+52':[10,10],'+81':[9,11],'+82':[8,11],'+94':[9,9],'+977':[9,11]};

const params = new URLSearchParams(location.search);
// paid.js writes the numeric opening to ?o= on the relay's source URL.
// Keep those links replayable, including dark variants 5 through 8.
const source = /^[1-8]$/.test(params.get('o')) ? Number(params.get('o')) : 1;
const headline = /^[1-4]$/.test(params.get('h')) ? Number(params.get('h')) : (source-1)%4 + 1;
// Legacy light links resolve to the same headline in the dark set.
const angle = headline + 4;
const sample = params.get('sample') === '1' || window.top !== window;
const paid = paidTraffic(angle, sample);
const businesses = [
  ['🔧','A plumber','Missed calls on jobs','when you’re on a job, who picks up the phone?', 'hear how an AI receptionist could take the next call'],
  ['💪','A gym owner','Missed calls during classes','who answers the phone while you’re coaching?', 'hear how AI could handle a call about a trial class'],
  ['🍕','A restaurant owner','Missed calls at dinner','who answers the phone in the middle of dinner service?', 'hear how AI could take a booking request for you'],
  ['🏡','A real estate agent','Missed calls at open homes','who answers the next buyer’s call while you’re showing a house?', 'hear how AI could take their details for you']
];
const steps = [
  ['Which sounds most like you?', [
    ['🛠️','I like making things'],['🗣️','I can talk to anyone'],['💡','I’m full of ideas'],['✅','I get things done']
  ]],
  ['What’s stopping you right now?', [
    ['🤷','I don’t know what to sell'],['💻','I’m not technical'],['😬','I hate pitching'],['🔁','I start things and stop']
  ]],
  ['Have you tried to make money online before?', [
    ['🌱','Never'],['🔄','Tried, it didn’t stick'],['📈','Had a few wins'],['💼','I already have clients']
  ]],
  ['Who’d you be most comfortable talking to?', businesses],
  ['How much time can you give it today?', [
    ['⏱️','15 minutes'],['☕','Half an hour'],['🕐','An hour'],['🚀','Two hours or more']
  ]],
  ['Last one. Are you 18 or over?', [['👍','Yes, I’m 18 or over'],['👋','I’m under 18']]]
];
const AGE = steps.length-1;
const key = 'jarvis-quiz-v7-' + angle + '-' + VIDEO + (paid.live ? '-live' : '-preview');
const main = document.querySelector('main');
const find = selector => main.querySelector(selector);
const fresh = () => ({answers:[], ranges:[], position:0, page:'intro'});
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
  if (window.top === window) {
    title.tabIndex = -1;
    title.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  document.title = title.textContent + ' · The AI Agency Builder';
}
const back = label => `<button type="button" class="back">← ${label}</button>`;
const arrow = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function intro() {
  const [first, focus, last = ''] = headlines[headline-1];
  const howTo = headline === 4;
  show('intro', `<div class="copy"><h1>${first} <mark>${focus}</mark> ${last}</h1>
    <p>${howTo ? 'Find out what to sell and who to pitch first.' : 'Take the 60-second test. Find out your type and your first move.'}</p></div>
    <div class="fan">
      <figure><img src="media/landscape-phone.jpg" alt="Fern & Stone landscaping website"><figcaption>Build it</figcaption></figure>
      <figure><img src="media/jarvis-wall.jpg" alt="Blake Stephens in front of the Jarvis wall"><figcaption>With Jarvis</figcaption></figure>
      <figure><img src="media/payments.png" alt="Successful client payments in Australian dollars"><figcaption>Get paid</figcaption></figure>
    </div>
    <div class="actions"><button class="primary">${howTo ? 'START NOW' : 'TAKE THE TEST'} ${arrow}</button>
    <footer>Payments shown are from Blake’s own clients. Your results will vary. 18+ only. No income is guaranteed. Course and setup are free. You pay the platform about US$50 a month. We may earn a commission.
    <div><a href="/privacy/" target="_blank" rel="noopener">Privacy Policy</a><a href="/terms/" target="_blank" rel="noopener">Terms</a></div></footer></div>`, 'intro');
  find('.primary').onclick = () => { paid.log('quiz_start'); quiz(0); };
}
function quiz(index = state.answers.length) {
  const previous = state.answers[index];
  state.answers.length = index;
  const choices = steps[index][1];
  show('quiz', `<div class="progress"><button class="back" aria-label="Back">${arrow}</button>
    <progress value="${index+1}" max="${steps.length}" aria-label="Question"></progress>
    <span id="step">${index+1}/${steps.length}</span></div>
    <h1 id="prompt" aria-describedby="step">${steps[index][0]}</h1>
    <div class="choices" role="group" aria-labelledby="prompt">
    ${choices.map(([emoji,label],i) => `<button aria-pressed="${previous===i}"><span aria-hidden="true">${emoji}</span>${label}</button>`).join('')}
    </div>`, 'question');
  find('.back').onclick = () => index ? quiz(index-1) : intro();
  main.querySelectorAll('.choices button').forEach((button,i) => {
    button.onclick = () => {
      state.answers.push(i);
      if (index===AGE && i===1) return underAge();
      if (state.answers.length === steps.length) return result();
      quiz();
    };
  });
}
function underAge() {
  show('age', `<h1>Thanks for checking.</h1><p>You need to be 18 or over to apply. Come back when you’re 18.</p>${back('Back')}`, 'notice');
  find('.back').onclick = () => quiz(AGE);
}
function match(answers = state.answers) {
  const [trait,blocker,experience,buyer,time] = answers;
  const [,owner,problem,ask,demo] = businesses[buyer];
  const service = 'An AI receptionist for ' + owner.toLowerCase();
  const [type,edge] = [
    ['a Builder','You like making things. That’s the part clients pay to see.'],
    ['a Closer','You can talk to people. That’s the half Jarvis can’t do for you.'],
    ['an Ideas Person','You spot what a business is missing. That’s your pitch.'],
    ['a Finisher','You follow through. That’s why clients stay.']
  ][trait];
  const obstacle = [
    `You haven’t picked one thing. Start with this: an AI receptionist for ${owner.toLowerCase()}.`,
    'You think you need to code. Tell Jarvis what you want in plain English.',
    'You hate pitching. Send one text. It’s written for you below.',
    'You start too big. Do the first move today and nothing else.'
  ][blocker];
  const history = [
    'First time? Good. Nothing to unlearn.',
    'Last time you did it alone. This time you’ve got Jarvis.',
    'You’ve made it work before. Do it again with one service.',
    'You’ve got clients already. Show one of them this first.'
  ][experience];
  const duration = ['15 minutes','30 minutes','1 hour','2+ hours'][time];
  const invitation = 'Want to ' + demo + '?';
  const question = ask[0].toUpperCase()+ask.slice(1);
  const channel = blocker === 2 ? 'text' : ['text','call','visit','text'][trait];
  const [method,label,message] = {
    text: ['Send a text','Text this', 'Hey, ' + ask + ' ' + invitation],
    call: ['Give them a call','Open the call with', 'Hi, have you got a sec? ' + question + ' ' + invitation],
    visit: ['Walk in and say hi','Say this in person', 'Hey, while I’m here, ' + ask + ' ' + invitation]
  }[channel];
  return {type, edge, obstacle, history, duration, method, label, message, service, problem};
}
function result() {
  const m = match();
  paid.log('quiz_finish');
  show('result', `<div class="eyebrow">Your result</div>
    <h1>You’re ${m.type}.</h1>
    <section><h2>Your edge</h2><p>${m.edge}</p></section>
    <section><h2>What’s stopping you</h2><p>${m.obstacle}</p><p class="history">${m.history}</p></section>
    <section class="move"><h2>Your first move · ${m.duration} today</h2>
      <blockquote><strong>${m.label}</strong> “${m.message}”</blockquote></section>
    <button class="primary">Watch the free training ${arrow}</button>${back('Edit answers')}`, 'result');
  find('.primary').onclick = training;
  find('.back').onclick = () => quiz(steps.length-1);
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
  show('video', `<h1>See how Jarvis works</h1>
    <video controls playsinline preload="metadata" poster="media/vsl-desk-169-soft.jpg" aria-label="Jarvis training" aria-describedby="instruction"></video>
    <div class="progress"><progress aria-label="Progress to unlock" value="0" max="${threshold}"></progress><span id="percent">0%</span></div>
    <p id="instruction" role="status">Your button unlocks at ${threshold}% watched.</p>
    <button class="primary" id="apply" hidden>Apply for free Jarvis + course ${arrow}</button>
    <button class="primary" id="retry" hidden>Reload video</button>
    ${back('Your result')}`, 'training');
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
    find('#percent').textContent = state.percent + '%';
    find('progress').value = Math.min(state.percent,threshold);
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

function eligible() {
  return state.answers.length === steps.length && state.answers[AGE] === 0 && state.percent >= WATCH_FRACTION*100;
}
function application() {
  if (!eligible()) return training();
  show('form', document.getElementById('application').innerHTML, 'application');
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
    if (send.disabled || !eligible()) return;
    validatePhone();
    name.oninput();
    email.oninput();
    if (!form.reportValidity()) return;
    if (!paid.live) {
      show('preview','<h1>Preview: nothing was sent</h1><p>No application was submitted.</p>'+back('Start again'),'notice');
      find('.back').onclick = () => { state = fresh(); intro(); };
      return;
    }
    const m = match(), label = send.textContent;
    const lead = {
      name:name.value.trim(), email:email.value.trim(), phone:cc.value + ' ' + phone.value.trim(),
      country:cc.selectedOptions[0].textContent.match(/([A-Z]{2})\s*\+/)?.[1] || cc.value,
      income:find('#mincome').value, source:'paid'
    };
    const [strength,blocker,experience,first,time,adult] = state.answers.map((i,k) => steps[k][1][i][1]);
    // Keep buyer, problem and channel in their existing reporting fields.
    // The last two are now recommendations, not additional questions.
    const quizData = {
      opening:angle, headline, look:'dark', adult, strength, blocker, experience, time,
      first, followUp:'Recommended problem', second:m.problem,
      type:m.type, channel:m.method, service:m.service, watched:state.percent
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

if (state.answers[AGE] === 1) underAge();
else if (state.page === 'intro' || state.page === 'preview') intro();
else if (state.answers.length < steps.length) quiz();
else if (state.page === 'form' && eligible()) application();
else if (state.page === 'video') training();
else result();
