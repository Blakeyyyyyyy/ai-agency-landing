import { growth } from './growth.js';
import { production } from './domain.js';

const byId = id => document.getElementById(id);
const form = byId('application');
const role = form.elements.namedItem('role').value;
const steps = [...form.querySelectorAll('section')];
const back = form.querySelector('.back');
const next = byId('next');
const notice = byId('notice');
const error = byId('error');
const params = new URLSearchParams(location.search);
const campaign = params.get('utm_campaign');
const market = campaign === 'hiring-br' ? 'BR' : campaign === 'hiring-us' ? 'US' : '';
const isPaidSocial = params.get('utm_source') === 'meta' && params.get('utm_medium') === 'paid_social';
// Some Feed IDs also belong to editor ads. Only match the current coach link, never a saved click.
const crackedCoachAd = /^H-US(18|19|20)-(feed|story)$/;
let current = 0;
if (role === 'coach') {
  if (isPaidSocial && market === 'US' && params.get('role') === 'coach' && crackedCoachAd.test(params.get('utm_content'))) {
    document.querySelector('h1').textContent = 'Are you cracked at AI?';
  }
  byId('brazil').hidden = market !== 'BR';
  byId('growth').textContent = growth.from + ' to ' + growth.to + ' in ' + growth.period;
  byId('reps').textContent = growth.reps;
}

// Keep only a recognised creative ID, placement and click time. Never save answers.
function attribution() {
  const key = 'hiring.paidClick.' + role;
  const ad = params.get('utm_content');
  const ads = {
    coach: /^H-((US|BR)((0[1-9]|10|1[4-7])-feed|(0[1278]|1[46])-story|07-video)|BRR0[145]-feed)$/,
    sales: /^(H-US(1[123]-feed|11-story)|S-US(1[4-7]-feed|1[46]-story))$/,
    onboarding: /^H-US(1[456]-feed|14-story)$/,
    editor: /^H-US(1[789]-feed|17-story)$/
  };
  const valid = value => typeof value === 'string' &&
    (ads[role].test(value) || (role === 'coach' && crackedCoachAd.test(value)));
  if (isPaidSocial && valid(ad) && market === ad.slice(2,4)) {
    const click = {ad, time: Date.now()};
    try { localStorage.setItem(key, JSON.stringify(click)); } catch {}
    return click;
  }
  if (params.has('utm_campaign')) return null;
  try {
    const click = JSON.parse(localStorage.getItem(key));
    if (valid(click?.ad) && Number.isFinite(click.time)) {
      if (Date.now() - click.time < 7 * 86400000) return click;
      localStorage.removeItem(key);
    }
  } catch {}
  return null;
}

function focusStep() {
  const heading = steps[current].querySelector('h2');
  heading.tabIndex = -1;
  heading.focus({preventScroll: true});
  form.scrollIntoView({block: 'start'});
}

function show(index, focus = true) {
  current = index;
  error.hidden = true;
  steps.forEach((step, i) => { step.hidden = i !== index; });
  const pad = n => String(n).padStart(2, '0');
  byId('count').textContent = pad(index + 1) + ' / ' + pad(steps.length);
  form.querySelectorAll('.steps i').forEach((el, i) => el.classList.toggle('filled', i <= index));
  back.hidden = index === 0;
  next.textContent = index === steps.length - 1 ? 'Submit application' : 'Continue';
  if (focus) focusStep();
}

function validate(index) {
  for (const field of steps[index].querySelectorAll('[required]')) {
    field.setCustomValidity('');
    if (!field.value.trim() && field.type !== 'radio') field.setCustomValidity('Please add an answer.');
    if (field.type === 'url') {
      try {
        const url = new URL(field.value);
        if (!/^https?:$/.test(url.protocol) || !url.hostname || /\s/.test(field.value) || url.username || url.password) throw Error();
      } catch {
        field.setCustomValidity('Use a web link starting with https:// or http:// without login details.');
      }
    }
    if (!field.checkValidity()) {
      if (current !== index) show(index);
      field.reportValidity();
      return false;
    }
  }
  return true;
}

function enable(click) {
  back.onclick = () => show(current - 1);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (next.disabled || form.hidden) return;
    error.hidden = true;
    if (current < steps.length - 1) {
      if (validate(current)) show(current + 1);
      return;
    }
    // Hidden steps stay enabled so FormData includes every answer.
    for (let i = 0; i < steps.length; i++) if (!validate(i)) return;
    if (!production) {
      form.reset();
      location.replace('/join-team/done/');
      return;
    }

    const body = new URLSearchParams(new FormData(form));
    body.set('role', role);
    if (market) body.set('market', market);
    const age = click && Date.now() - click.time;
    if (click && age >= 0 && age < 7 * 86400000) {
      const [prefix, id, placement] = click.ad.split('-');
      body.set('ad', prefix + '-' + id);
      body.set('market', id.slice(0,2));
      body.set('placement', placement);
    }

    next.disabled = back.disabled = true;
    next.textContent = 'Submitting…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      if (body.get('bot-field')) throw Error();
      const response = await fetch(form.action, {
        method: 'POST', body, mode: 'same-origin', credentials: 'omit', signal: controller.signal
      });
      if (!response.ok) throw Error();
      form.reset();
      // The receipt consumes this once. Never store form fields or block on tracking.
      let receipt = form.action;
      try {
        sessionStorage.setItem('hiring.submitted', String(Date.now()));
      } catch {
        // With storage blocked, still show confirmation. No tracking in this case.
        receipt += '#sent';
      }
      location.replace(receipt);
    } catch {
      next.disabled = back.disabled = false;
      next.textContent = 'Try again';
      error.textContent = 'We couldn’t confirm your submission. Your answers are still here. Check your connection and try again.';
      error.hidden = false;
      error.scrollIntoView({block: 'center'});
    } finally {
      clearTimeout(timeout);
    }
  });
  show(0, false);
  notice.hidden = true;
  byId('preview').hidden = production;
  byId('apply').onclick = focusStep;
  byId('apply').hidden = form.hidden = false;
}

async function start() {
  notice.textContent = 'Loading application…';
  try {
    const response = await fetch('/join-team/terms.json', {cache: 'no-store', credentials: 'omit'});
    if (!response.ok) throw Error();
    const {payLine, callTimes} = (await response.json())[role];
    if (role === 'coach') {
      if (!payLine.trim() || !callTimes.trim()) throw Error();
      byId('schedule').textContent = callTimes + '. Tell us which times work for you.';
    }
    if (payLine.trim()) {
      const pay = byId('pay');
      pay.textContent = payLine;
      pay.hidden = false;
    }
    // Netlify injects this on deploy. Fail closed if the form wasn't detected.
    if (production && form.elements.namedItem('form-name')?.value !== form.getAttribute('name')) {
      notice.textContent = 'The application form is unavailable. Please try again later.';
      return;
    }
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    form.elements.start_date.min = today.toISOString().slice(0, 10);
    steps.forEach(() => form.querySelector('.steps').append(document.createElement('i')));
    enable(production ? attribution() : null);
  } catch {
    notice.textContent = 'We couldn’t load the application. Please refresh and try again.';
  }
}

// Paid links share /join-team/. Keep the original tags on the dedicated sales form.
if (role === 'coach' && params.get('role') === 'sales') {
  location.replace('/jobs/sales/' + location.search);
} else {
  start();
}
