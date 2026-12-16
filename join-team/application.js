import { growth } from './growth.js';

const byId = id => document.getElementById(id);
const form = document.querySelector('form');
const steps = [...form.querySelectorAll('section')];
const back = form.querySelector('.back');
const next = byId('next');
const notice = byId('notice');
const error = byId('error');
let current = 0;
const progress = form.querySelector('.steps');
steps.forEach(() => progress.append(document.createElement('i')));
byId('brazil').hidden = new URLSearchParams(location.search).get('utm_campaign') !== 'hiring-br';

for (const el of document.querySelectorAll('[data-stat]')) {
  el.textContent = growth[el.dataset.stat];
}
byId('growth').hidden = document.querySelector('.stats').hidden = false;

// Keep only a recognised creative ID, placement and click time. Never save answers.
function attribution() {
  const key = 'hiring.paidClick';
  const params = new URLSearchParams(location.search);
  const ad = params.get('utm_content');
  const valid = value => typeof value === 'string' &&
    /^H-((US|BR)0([1-6]-feed|[12]-story)|BRR0[145]-feed)$/.test(value);
  if (params.get('utm_source') === 'meta' && params.get('utm_medium') === 'paid_social' &&
      valid(ad) && params.get('utm_campaign') === 'hiring-' + ad.slice(2,4).toLowerCase()) {
    const click = {ad, time: Date.now()};
    try { localStorage.setItem(key, JSON.stringify(click)); } catch {}
    return click;
  }
  try {
    const click = JSON.parse(localStorage.getItem(key));
    if (valid(click?.ad) && Number.isFinite(click.time)) {
      if (Date.now() - click.time < 7 * 86400000) return click;
      localStorage.removeItem(key);
    }
  } catch {}
  return null;
}

function show(index, focus = true) {
  current = index;
  error.hidden = true;
  steps.forEach((step, i) => { step.hidden = i !== index; });
  form.querySelector('.step').textContent =
    'Step ' + (index + 1) + ' of ' + steps.length + ' / ' + steps[index].dataset.step;
  form.querySelectorAll('.steps i').forEach((el, i) => el.classList.toggle('filled', i <= index));
  back.hidden = index === 0;
  next.textContent = index === steps.length - 1 ? 'Submit application' : 'Continue →';
  if (focus) focusStep();
}

function focusStep() {
  const heading = steps[current].querySelector('h2');
  heading.tabIndex = -1;
  heading.focus({preventScroll: true});
  form.scrollIntoView({block: 'start'});
}

function validate(index) {
  for (const field of steps[index].querySelectorAll('[required]')) {
    field.setCustomValidity('');
    if (!field.value.trim()) field.setCustomValidity('Please add an answer.');
    if (field.type === 'url') {
      try {
        const url = new URL(field.value);
        if (!/^https?:$/.test(url.protocol) || !url.hostname || url.username || url.password) throw Error();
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
    const body = new URLSearchParams(new FormData(form));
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
      try { sessionStorage.setItem('hiring.submitted', String(Date.now())); } catch {}
      location.replace(form.action);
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
  byId('state').textContent = 'Now hiring';
  byId('apply').onclick = focusStep;
  byId('apply').hidden = form.hidden = false;
}

async function start() {
  notice.textContent = 'Not ready. Applications are closed while we confirm pay, currency and call times.';
  try {
    const response = await fetch('/join-team/terms.json', {cache: 'no-store', credentials: 'omit'});
    if (!response.ok) throw Error();
    const {payLine, currency, callTimes} = await response.json();
    if (![payLine, currency, callTimes].every(value => typeof value === 'string' && value.trim()) ||
        !/^[A-Z]{3}$/.test(currency)) return;
    // Netlify injects this field at deploy time only when form detection succeeds.
    if (form.elements.namedItem('form-name')?.value !== form.getAttribute('name')) {
      notice.textContent = 'Not ready. The application form is not connected yet.';
      return;
    }
    byId('terms').textContent = byId('pay').textContent = `Pay (${currency}) · ${payLine.trim()}`;
    byId('schedule').textContent = byId('calls').textContent = 'Live calls · ' + callTimes.trim();
    byId('details').hidden = false;
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    form.elements.start_date.min = today.toISOString().slice(0, 10);
    enable(attribution());
  } catch {
    notice.textContent = 'Not ready. We couldn’t load the role details. Please try again later.';
  }
}

start();
