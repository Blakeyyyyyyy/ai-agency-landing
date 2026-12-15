// Native controls and the entire page remain available without JavaScript.
const videos = document.querySelectorAll('video');
for (const video of videos) {
  video.addEventListener('play', () => {
    for (const other of videos) if (other !== video) other.pause();
  });

  const details = video.closest('details');
  if (details) {
    details.addEventListener('toggle', () => {
      if (!details.open) video.pause();
    });
    continue;
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'poster';
  const caption = document.getElementById(video.getAttribute('aria-labelledby'));
  button.setAttribute('aria-label', 'Play ' + caption.textContent.trim());
  const player = document.createElement('div');
  player.className = 'player';
  video.before(player);
  player.append(video, button);
  video.controls = false;

  function showControls() {
    video.controls = true;
    button.hidden = true;
  }
  button.addEventListener('click', async () => {
    showControls();
    video.focus({preventScroll: true});
    try {
      await video.play();
    } catch {
      // If the browser blocks autoplay, its own play button is still available.
    }
  });
  video.addEventListener('play', showControls);
  video.addEventListener('error', () => {
    showControls();
    const message = document.createElement('p');
    message.setAttribute('role', 'status');
    message.textContent = 'Video unavailable. You can still take the call.';
    player.after(message);
  }, {once: true});
}
