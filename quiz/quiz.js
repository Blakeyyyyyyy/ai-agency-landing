'use strict';

const WATCH_FRACTION = 0.80;
const VIDEO = 'oaxxctdtjw'; // /go/ Wistia media ID
// National number lengths from /go/.
const PLEN={'+1':[10,10],'+44':[9,11],'+61':[9,9],'+64':[7,11],'+353':[7,11],'+91':[10,10],'+92':[9,11],'+880':[8,11],'+63':[9,11],'+62':[8,13],'+60':[7,11],'+65':[8,8],'+27':[9,10],'+234':[8,11],'+254':[9,10],'+233':[9,10],'+971':[8,10],'+966':[8,10],'+49':[9,12],'+33':[9,9],'+31':[9,9],'+34':[9,9],'+39':[8,11],'+48':[9,9],'+55':[10,11],'+52':[10,10],'+81':[9,11],'+82':[8,11],'+94':[9,9],'+977':[9,11]};

const params = new URLSearchParams(location.search);
const sample = params.get('sample') === '1' || window.top !== window ||
  /^[12]$/.test(params.get('h')) || /^[56]$/.test(params.get('o'));
const headline = chooseHeadline(params, sample);
// Keep the relay's dark opening IDs. Only unforced traffic enters the test.
const angle = headline + 4;
const paid = paidTraffic(angle, sample);
const steps = [
  ['Ready to answer 7 quick questions?', [
    ['✅','Yes, let’s go'],['👀','No, I’m just curious']
  ]],
  ['If you could change ONE thing about your life right now, what would it be?', [
    ['💰','Make more money'],['🌍','Work from anywhere'],['🕐','Have more time to myself'],['🚀','Become my own boss'],['👨‍👩‍👦','Provide more for my family']
  ]],
  ['Have you ever tried making money online before?', [['✅','Yes'],['❌','No']]],
  ['What’s been holding you back from building your own business?', [
    ['😵‍💫','I don’t know where to start'],['💻','I’m not technical enough'],['💸','I don’t have much money'],['⏰','I don’t have enough time'],['😬','I’m scared of failing'],['📞','I don’t know how to get clients']
  ]],
  ['Which of these sounds most like you?', [
    ['🎨','I’m creative and love building things'],['🗣️','I could talk to absolutely anyone'],['🧠','I’m constantly coming up with ideas'],['🔍','I love figuring out how things work']
  ]],
  ['Imagine you had your own JARVIS working for you 24/7. What would you get him to do first?', [
    ['🔎','Find businesses that need my help'],['🖥️','Build websites for businesses'],['📞','Create AI receptionists'],['🤝','Help me land paying clients']
  ]],
  ['How much time could you realistically give to building something of your own?', [
    ['⚡','15–30 minutes a day'],['🔥','1–2 hours a day'],['💪','2–4 hours a day'],['🚀','I’d go all in']
  ]],
  ['If we showed you what to sell, who to sell it to and gave you the AI to help build it, would you be ready to start?', [
    ['✅','Absolutely'],['🤔','I’d need to see how it works first'],['❌','Not right now']
  ]]
];
const key = 'jarvis-quiz-fit-vs-demand-v3-' + angle + '-' + VIDEO + (paid.live ? '-live' : '-preview');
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
  show('intro', `<div class="copy"><h1>${first} <mark>${focus}</mark> ${last}</h1>
    <p>Take the quiz to see where I’d start and unlock my free training.</p></div>
    <div class="fan">
      <figure><img src="media/landscape-phone.jpg" alt="Fern & Stone landscaping website"><figcaption>Build it</figcaption></figure>
      <figure><img src="media/jarvis-wall.jpg" alt="Blake Stephens in front of the Jarvis wall"><figcaption>With Jarvis</figcaption></figure>
      <figure><img src="media/payments.png" alt="Successful client payments in Australian dollars"><figcaption>Get paid</figcaption></figure>
    </div>
    <div class="actions"><button class="primary">START NOW ${arrow}</button>
    <footer>Payments shown are from Blake’s own clients. Your results will vary. 18+ only. No income is guaranteed. Course and setup are free. You pay the platform about US$50 a month. We may earn a commission.
    <div><a href="/privacy/" target="_blank" rel="noopener">Privacy Policy</a><a href="/terms/" target="_blank" rel="noopener">Terms</a></div></footer></div>`, 'intro');
  find('.primary').onclick = () => { paid.log('quiz_start'); quiz(0); };
}
function quiz(index) {
  state.index = index;
  const multi = index === 3;
  const selected = new Set(multi ? state.answers[index] : [state.answers[index]]);
  const [prompt, choices] = steps[index];
  const note = index === 0 ? '🎁 Get my free training at the end of the quiz.'
    : index === 1 && state.answers[0] === 1 ? 'Just curious? No worries. You can watch the training without applying.' : '';
  show('quiz', `<div class="progress"><button class="back" aria-label="Back">${arrow}</button>
    <progress value="${index+1}" max="${steps.length}" aria-label="Question"></progress>
    <span id="step">${index+1}/${steps.length}</span></div>
    ${note ? `<p class="note">${note}</p>` : ''}
    <h1 id="prompt" aria-describedby="step">${prompt}</h1>
    ${multi ? '<p class="note">Select all that apply.</p>' : ''}
    <div class="choices" role="group" aria-labelledby="prompt">
    ${choices.map(([emoji,label],i) => `<button aria-pressed="${selected.has(i)}"><span aria-hidden="true">${emoji}</span>${label}</button>`).join('')}
    </div>${multi ? `<button class="primary" ${selected.size ? '' : 'disabled'}>Continue ${arrow}</button>` : ''}`, 'question' + (multi ? ' multi' : ''));
  find('.back').onclick = () => index ? quiz(index-1) : intro();
  if (multi) find('.primary').onclick = () => quiz(index+1);
  main.querySelectorAll('.choices button').forEach((button,i) => {
    button.onclick = () => {
      if (multi) {
        if (!selected.delete(i)) selected.add(i);
        button.setAttribute('aria-pressed', selected.has(i));
        state.answers[index] = [...selected];
        find('.primary').disabled = !selected.size;
        return save();
      }
      state.answers[index] = i;
      if (index === steps.length-1) return prepare();
      quiz(index+1);
    };
  });
}
function ageGate() {
  show('eligibility', `<h1>Are you 18 or over?</h1><div class="choices"><button>Yes, I’m 18 or over</button><button>I’m under 18</button></div>${back('Training')}`, 'question');
  find('.back').onclick = training;
  find('.choices button').onclick = () => { state.adult = true; application(); };
  find('.choices button:last-child').onclick = () => { state.adult = false; underAge(); };
}
function underAge() {
  show('age', `<h1>Thanks for checking.</h1><p>You need to be 18 or over to apply.</p>${back('Back')}`, 'notice');
  find('.back').onclick = ageGate;
}
function match() {
  const [,,,,trait,task] = state.answers;
  const website = task === 1 || (task !== 2 && [0,2].includes(trait));
  const [service,buyer,problem] = website
    ? ['AI Website Agency','Local gyms','Someone wants to try a class, but there’s no way to book one on their phone.']
    : ['AI Receptionist Agency','Local plumbers','A pipe bursts. The plumber’s on a job and misses the call. The customer rings the next plumber.'];
  const type = ['The Builder','The Closer','The Ideas Person','The Problem Solver'][trait];
  return {service,buyer,problem,type,method:trait===1?'Call':'Text'};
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
function prepare() {
  const beats = ['Checking your answers…','Picking your first service…','Getting your training ready…'];
  let i = 0;
  show('prepare', `<h1>Putting your plan together</h1><progress max="3" value="1" aria-label="Preparing training"></progress><p role="status">${beats[0]}</p>`, 'notice preparing');
  const timer = setInterval(() => {
    if (++i === beats.length) return ready();
    find('progress').value = i+1;
    find('p').textContent = beats[i];
  }, 600);
  leave = () => clearInterval(timer);
}
function ready() {
  if (!state.finished) { paid.log('quiz_finish'); state.finished = true; }
  const website = match().service === 'AI Website Agency';
  const service = website ? 'a website' : 'an AI receptionist';
  const reason = [1,2].includes(state.answers[5])
    ? (website ? 'You picked websites.' : 'You picked AI receptionists.')
    : ['You like building things.', 'You’re comfortable talking to anyone.', 'You’re full of ideas.', 'You love figuring out how things work.'][state.answers[4]];
  show('ready', `<div class="eyebrow">✓ Quiz complete</div>
    <h1>Your free AI training is ready</h1>
    <p>${reason} Here’s where I’d start.</p>
    <div class="path">
      <div><small>First step</small>Build a demo with JARVIS</div>
      <svg aria-hidden="true" viewBox="0 0 302 78"><path d="M8 70 C160 70 135 9 292 9" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="8" cy="70" r="6" fill="white"/><circle cx="292" cy="9" r="7" fill="currentColor"/></svg>
      <div><small>Your goal</small>Sell ${service} to a local business</div>
    </div>
    <button class="primary">Unlock my free training ${arrow}</button>${back('Edit answers')}`, 'ready');
  find('.primary').onclick = training;
  find('.back').onclick = () => quiz(steps.length-1);
}
function training() {
  const hint = '👀 Keep watching. Your access button unlocks during the video.';
  show('video', `<h1>Watch this video to unlock <span>free JARVIS setup</span></h1>
    <video controls playsinline preload="metadata" poster="media/vsl-desk-169-soft.jpg" aria-label="JARVIS training" aria-describedby="instruction"></video>
    <p id="instruction" role="status">${hint}</p>
    <button class="primary" id="apply" hidden>Get free access ${arrow}</button>
    <button class="primary" id="retry" hidden>Reload video</button>`, 'training');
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
    if (fraction >= WATCH_FRACTION) {
      if (apply.hidden && !state.unlocked) {
        paid.log('quiz_unlock');
        state.unlocked = true;
      }
      apply.hidden = false;
      retry.hidden = true;
      status.hidden = true;
    } else if (video.ended) {
      status.textContent = 'Replay the parts you skipped to unlock access.';
    }
    save();
  }
  video.onloadedmetadata = () => {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return unavailable();
    if (video.videoHeight > video.videoWidth) video.classList.add('portrait');
    if (state.position && state.position < video.duration) video.currentTime = state.position;
    clearTimeout(timer);
    update();
  };
  video.oncanplay = video.onplaying = () => {
    clearTimeout(timer);
    status.textContent = hint;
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
  apply.onclick = () => { if (coverage(video) >= WATCH_FRACTION) ageGate(); };
  retry.onclick = training;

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
  return state.answers.length === steps.length && state.adult === true && state.answers[3]?.length > 0 && state.percent >= WATCH_FRACTION*100;
}
function application() {
  if (!eligible()) return training();
  show('form', document.getElementById('application').innerHTML, 'application');
  paid.log('modal_open');
  if (!paid.live) find('#msend').textContent = 'Preview confirmation →';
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
      location.assign('../confirm-go/index.html?review=1');
      return;
    }
    const m = match(), label = send.textContent;
    const lead = {
      name:name.value.trim(), email:email.value.trim(), phone:cc.value + ' ' + phone.value.trim(),
      country:cc.selectedOptions[0].textContent.match(/([A-Z]{2})\s*\+/)?.[1] || cc.value,
      income:find('#mincome').value, source:'paid'
    };
    const [commitment,goal,experience,blocker,strength,task,time,readiness] = state.answers.map((answer,k) =>
      [answer].flat().map(i => steps[k][1][i][1]).join(', '));
    const quizData = {
      opening:angle, headline, look:'dark', adult:'Yes, I’m 18 or over', strength, blocker, experience, time,
      commitment, goal, task, readiness, first:m.buyer, followUp:'Recommended problem', second:m.problem,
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

if (!paid.live && sample && ['prepare','ready','video','eligibility','form'].includes(params.get('review'))) {
  state.answers = [0,0,1,[0],0,1,1,0];
  const screen = params.get('review');
  if (['eligibility','form'].includes(screen)) state.percent = 80;
  if (screen === 'form') state.adult = true;
  ({prepare,ready,video:training,eligibility:ageGate,form:application})[screen]();
} else if (state.page === 'prepare' || state.page === 'ready') ready();
else if (state.page === 'age') underAge();
else if (state.page === 'intro' || state.page === 'preview') intro();
else if (state.page === 'quiz') quiz(state.index);
else if (state.page === 'eligibility') ageGate();
else if (state.page === 'form' && eligible()) application();
else training();
