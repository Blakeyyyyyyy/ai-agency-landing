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
let current = 0;
byId('brazil').hidden = market !== 'BR';
byId('growth').textContent = growth.from + ' to ' + growth.to;
const skills = [...form.querySelectorAll('input[name="skills"]')];
const selectedSkills = () => skills.filter(field => field.checked);
for (const skill of skills) {
  skill.addEventListener('change', () => {
    skills[0].setCustomValidity('');
    if (selectedSkills().length > 2) {
      skill.checked = false;
      error.textContent = 'Pick up to two. Deselect one to change your picks.';
      error.hidden = false;
    } else {
      error.hidden = true;
    }
  });
}

// Keep only a recognised creative ID, placement and click time. Never save answers.
function attribution() {
  const key = 'hiring.paidClick.' + role;
  const ad = params.get('utm_content');
  const specialist = /^H-(US|BR)(18|19|2[0-3])-(feed|story)$/;
  const previous = /^H-((US|BR)((0[1-9]|10|1[4-7])-feed|(0[1278]|1[46])-story|07-video)|BRR0[145]-feed)$/;
  const valid = value => typeof value === 'string' && (specialist.test(value) || previous.test(value));
  // Earlier ads for other roles reused IDs. Ignore links explicitly tagged for them.
  if (params.has('role') && params.get('role') !== role) {
    // Pre-open-call specialist links used the original coach tag.
    if (params.get('role') !== 'coach' || /^H-(US|BR)2[1-3]-/.test(ad)) return null;
  }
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
  if (steps[index].contains(skills[0])) {
    const count = selectedSkills().length;
    if (count < 1 || count > 2) {
      if (current !== index) show(index);
      skills[0].setCustomValidity('Pick one or two skills.');
      skills[0].reportValidity();
      return false;
    }
  }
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
    // Preserve both choices in a single Netlify CSV column.
    body.set('skills', body.getAll('skills').join(', '));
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
    const {ote, qualification} = (await response.json())[role];
    if (!ote.trim() || !qualification.trim()) throw Error();
    byId('pay').querySelector('strong').textContent = ote;
    byId('pay').querySelector('span').textContent = qualification;
    byId('pay').hidden = false;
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

start();
