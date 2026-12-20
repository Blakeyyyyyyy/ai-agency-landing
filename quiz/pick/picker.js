'use strict';

const base = location.protocol === 'file:' ? '../index.html' : '../';
headlines.forEach((parts, i) => {
  const link = document.createElement('a');
  const title = ['A · First service', 'B · JARVIS'][i];
  link.href = base + '?h=' + (i+1) + '&look=dark&sample=1';
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('aria-label', title + '. ' + parts.join(' '));
  link.innerHTML = '<h2>' + title + ' ↗</h2><div><iframe tabindex="-1" inert aria-hidden="true"></iframe></div>';
  const frame = link.querySelector('iframe');
  frame.title = title;
  frame.src = link.href;
  document.querySelector('main').append(link);
});

for (const [step,label] of Object.entries({prepare:'Quiz finish',ready:'Your plan',video:'Training',eligibility:'18+ check',form:'Application',confirmation:'Confirmation'})) {
  const a = document.createElement('a');
  a.href = step === 'confirmation' ? '../../confirm-go/index.html?review=1' : base+'?sample=1&h=1&review='+step;
  a.textContent = label;
  document.querySelector('nav').append(a);
}
