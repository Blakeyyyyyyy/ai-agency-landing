// Use direct media URLs. Relative paths resolve beside this file on all three pages.
// Leave url empty for the Jarvis overview or written answers only.
const films = {
  welcome: {url: '', poster: '', captions: ''},
  tour:    {url: '', poster: '', captions: ''},
  catch:   {url: '', poster: '', captions: ''},
  cost:    {url: '', poster: '', captions: ''},
  payday:  {url: '', poster: '', captions: ''},
  tech:    {url: '', poster: '', captions: ''},
};

const mediaURL = path => new URL(path, import.meta.url).href;
for (const [name, film] of Object.entries(films)) {
  if (!film.url.trim()) continue;
  const welcome = name === 'welcome';
  const slot = document.getElementById(welcome ? 'welcome-film' : name);
  const video = document.createElement('video');
  video.controls = video.playsInline = true;
  video.preload = film.poster ? 'none' : 'metadata';
  video.className = name === 'tour' ? 'landscape' : 'portrait';
  video.setAttribute('aria-label', slot.querySelector('figcaption, summary').firstChild.textContent.trim());
  if (film.poster) video.poster = mediaURL(film.poster);
  if (film.captions) {
    const track = document.createElement('track');
    track.kind = 'captions';
    track.srclang = 'en';
    track.label = 'English';
    track.src = mediaURL(film.captions);
    video.append(track);
  }
  if (welcome) {
    const original = slot.querySelector('video');
    const duration = slot.querySelector('time');
    const estimate = document.createElement('span');
    estimate.textContent = 'About 1 min';
    duration.replaceWith(estimate);
    original.replaceWith(video);
    video.addEventListener('error', () => {
      video.closest('.player').replaceWith(original);
      estimate.replaceWith(duration);
      enhance(original);
    }, {once: true});
  } else {
    slot.append(video);
    slot.hidden = false;
    video.addEventListener('error', () => {
      if (name === 'tour') slot.hidden = true;
      video.closest('.player').remove();
    }, {once: true});
  }
  video.src = mediaURL(film.url);
}

function enhance(video) {
  video.addEventListener('play', () => {
    for (const other of document.querySelectorAll('.player video')) if (other !== video) other.pause();
  });
  const details = video.closest('details');
  details?.addEventListener('toggle', () => {
    if (!details.open) video.pause();
  });

  const player = document.createElement('div');
  player.className = 'player';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'poster';
  const title = video.getAttribute('aria-label') || video.closest('figure').querySelector('figcaption').firstChild.textContent.trim();
  button.setAttribute('aria-label', 'Play ' + title + ' with sound');
  if (video.classList.contains('portrait') || !video.poster) {
    const prompt = document.createElement('span');
    prompt.textContent = 'Play with sound';
    button.append(prompt);
  }
  if (video.dataset.wistia && video.poster) {
    const cover = document.createElement('img');
    cover.alt = '';
    cover.src = video.poster;
    button.prepend(cover);
  }
  video.before(player);
  player.append(video, button);
  video.controls = false;

  function showControls() {
    video.controls = true;
    button.hidden = true;
  }
  button.addEventListener('click', () => {
    const hosted = player.querySelector('wistia-player');
    if (hosted) {
      button.hidden = true;
      hosted.focus({preventScroll: true});
      // Fall back to the captioned clip if the hosted player cannot start.
      const failed = () => hosted.dispatchEvent(new Event('error'));
      try {
        Promise.resolve(hosted.play()).catch(failed);
      } catch {
        failed();
      }
      return;
    }
    showControls();
    video.muted = false;
    video.focus({preventScroll: true});
    video.play().catch(showControls);
  });
  video.addEventListener('play', showControls);
}
document.querySelectorAll('video').forEach(enhance);
