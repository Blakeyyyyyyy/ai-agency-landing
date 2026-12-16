'use strict';
const reasons = [
  "Like Brez, it leaves one gap. You’ve got the tool. What do you sell?",
  "Like Helix, it matches a specific demo to what you already have.",
  "Like Noom, it opens with an easy choice. Get the exact words back.",
  "Start with a bad experience and pitch the fix.",
  "Let the owner try a demo as a customer.",
  "Find the first place a customer gets stuck.",
  "Answer a real objection on the spot.",
  "Start a conversation about a busy moment.",
  "Build a first pitch around what’s missing.",
  "Match one business headache to an offer.",
  "Rehearse a demo on a phone.",
  "Open a conversation without the jargon."
];
const path = location.protocol==='file:' ? '../index.html?o=' : '../?o=';
openings.forEach((opening,i) => {
  const link = document.createElement('a');
  link.href = path + (i+1);
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('aria-label', 'Try opening ' + (i+1) + '. ' + opening.slice(0,2).join(' '));
  link.innerHTML = '<h2>' + String(i+1).padStart(2,'0') + (i<3?' &nbsp;/&nbsp; Top pick':'') +
    '</h2><p>' + reasons[i] + '</p><div><iframe tabindex="-1" inert aria-hidden="true" title="Opening ' +
    (i+1) + '" src="' + path + (i+1)+'&amp;sample=1"></iframe></div>';
  document.querySelector('main').append(link);
});
