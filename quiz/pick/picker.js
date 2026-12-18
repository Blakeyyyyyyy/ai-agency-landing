'use strict';

const base = location.protocol === 'file:' ? '../index.html' : '../';
headlines.forEach((parts, i) => {
  const link = document.createElement('a');
  const title = 'Opening ' + (i+1);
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
