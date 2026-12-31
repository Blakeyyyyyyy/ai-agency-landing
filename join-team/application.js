import { growth } from './growth.js';
import { production } from './domain.js';

const byId = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const campaign = params.get('utm_campaign');
const market = campaign === 'hiring-br' ? 'BR' : campaign === 'hiring-us' ? 'US' : '';
const isPaidSocial = params.get('utm_source') === 'meta' && params.get('utm_medium') === 'paid_social';
const role = document.querySelector('main').dataset.role;
byId('brazil').hidden = role !== 'creative' && market !== 'BR';
byId('growth').textContent = growth.from + ' to ' + growth.to;

// Keep only a recognised creative ID, placement and click time. Never save answers.
function attribution() {
  const key = 'hiring.paidClick.' + role;
  const ad = params.get('utm_content');
  const pattern = role === 'developer' ? /^DEV-0[123]-(feed|story)$/ : /^CD-0[123]-(feed|story)$/;
  const valid = click => typeof click?.ad === 'string' && pattern.test(click.ad)
    && (click.market === 'BR' || (role === 'developer' && click.market === 'US'));
  const tagged = {ad, market, time: Date.now()};
  if (params.has('role') && params.get('role') !== role) return null;
  if (isPaidSocial && valid(tagged)) {
    try { localStorage.setItem(key, JSON.stringify(tagged)); } catch {}
    return tagged;
  }
  if (params.has('utm_campaign')) return null;
  try {
    const click = JSON.parse(localStorage.getItem(key));
    if (valid(click) && Number.isFinite(click.time)) {
      if (Date.now() - click.time < 7 * 86400000) return click;
      localStorage.removeItem(key);
    }
  } catch {}
  return null;
}

function enable(form) {
  let current = 0;
  const steps = [...form.querySelectorAll('section')];
  const back = form.querySelector('.back');
  const next = byId('next');
  const error = byId('error');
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

  steps.forEach(() => form.querySelector('.steps').append(document.createElement('i')));
  const click = production ? attribution() : null;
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
    if (market && (role === 'developer' || market === 'BR')) body.set('market', market);
    const age = click && Date.now() - click.time;
    if (click && age >= 0 && age < 7 * 86400000) {
      const [prefix, id, placement] = click.ad.split('-');
      body.set('ad', prefix + '-' + id);
      body.set('market', click.market);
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

const notice = byId('notice');

async function start() {
  notice.textContent = 'Loading application…';
  try {
    const [source, terms] = await Promise.all(['/join-team/', '/join-team/terms.json'].map(
      path => fetch(path, {cache: 'no-store', credentials: 'omit'})
    ));
    if (!source.ok || !terms.ok) throw Error();
    const pay = (await terms.json())[role].trim();
    byId('pay').textContent = pay;
    byId('pay').hidden = !pay;

    // Only import the static application. Never insert the chooser's scripts.
    const template = document.createElement('template');
    template.innerHTML = await source.text();
    const form = template.content.querySelector('#application');
    // Netlify injects this on deploy. Fail closed if the form wasn't detected.
    if (production && form.elements.namedItem('form-name')?.value !== form.getAttribute('name')) {
      notice.textContent = 'The application form is unavailable. Please try again later.';
      return;
    }
    form.elements.namedItem('role').value = role;
    const creative = role === 'creative';
    form.querySelector('h2').textContent = creative
      ? 'What’s the best ad or campaign you’ve made?' : 'What’s the best thing you’ve built?';
    form.elements.build.closest('label').firstChild.textContent = creative
      ? 'Ad or campaign link anyone can open' : 'Demo link anyone can open';
    form.elements.impact.closest('label').firstChild.textContent = creative
      ? 'What was your idea and why did it work?' : 'What does it do? One or two lines.';
    if (creative) {
      const options = ['Creative direction', 'Copywriting', 'AI production', 'Paid media'];
      form.querySelectorAll('[name=skills]').forEach((field, i) => {
        field.value = options[i];
        field.nextSibling.textContent = options[i];
      });
    }
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    form.elements.start_date.min = today.toISOString().slice(0, 10);
    document.querySelector('.application-area').append(form);
    enable(form);
  } catch {
    notice.textContent = 'We couldn’t load the application. Please refresh and try again.';
  }
}

start();
