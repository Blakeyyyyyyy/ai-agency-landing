// Only the two confirmation routes load this module. The standalone preview stays offline.
// Keep local captioned media usable if a content blocker stops the Wistia scripts.
const clips = [...document.querySelectorAll('video[data-wistia]')];
const players = new Set();

function pauseOthers(current) {
  for (const player of players) if (player !== current) player.pause?.();
  if (players.has(current)) {
    for (const video of document.querySelectorAll('.player video')) video.pause();
  }
}

document.addEventListener('play', event => {
  if (event.target.matches('.player video')) pauseOthers(event.target);
}, true);

for (const video of clips) {
  const id = video.dataset.wistia;
  const script = document.createElement('script');
  script.type = 'module';
  script.src = 'https://fast.wistia.com/embed/' + id + '.js';
  script.onload = async () => {
    await customElements.whenDefined('wistia-player');
    // Never interrupt someone who already started the local clip.
    if (!video.paused || video.played.length || video.currentTime) return;
    const fallback = video.closest('.player') || video;
    const player = document.createElement('wistia-player');
    player.setAttribute('media-id', id);
    player.setAttribute('aspect', '1.7778');
    player.setAttribute('player-color', '32d09f');
    player.setAttribute('preload', 'none');
    for (const attr of ['aria-label', 'aria-labelledby']) {
      if (video.hasAttribute(attr)) player.setAttribute(attr, video.getAttribute(attr));
    }
    player.addEventListener('play', () => pauseOthers(player));
    const faq = video.closest('details');
    function pauseHidden() { if (!faq.open) player.pause?.(); }
    faq?.addEventListener('toggle', pauseHidden);
    player.addEventListener('error', () => {
      faq?.removeEventListener('toggle', pauseHidden);
      players.delete(player);
      player.replaceWith(fallback);
    }, {once:true});
    players.add(player);
    fallback.replaceWith(player);
  };
  document.head.appendChild(script);
}
