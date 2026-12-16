import { production } from '../domain.js';

// Only the clean receipt loads the pixel. Consume the flag before any async work.
async function countApplication() {
  const result = document.getElementById('result');
  const message = document.getElementById('message');
  if (!production) {
    result.textContent = 'Preview: nothing was sent';
    message.textContent = 'This is the end of the practice application.';
    return;
  }
  const key = 'hiring.submitted';
  let submitted;
  try {
    submitted = Number(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
  } catch { /* Storage may be disabled. */ }
  const age = Date.now() - submitted;
  const fresh = submitted && age >= 0 && age <= 60000 && !location.search && !location.hash;
  if (!fresh && !history.state?.sent && location.hash !== '#sent') return;
  history.replaceState({sent: true}, '', location.pathname);

  result.textContent = 'Application sent.';
  message.textContent = 'Thanks for showing us your work. Keep your link available while we review it. If you make the shortlist, we’ll contact you about the next step.';

  if (!fresh) return;

  // Honour the site's pixel switch. No application fields, URL tags or identity data.
  const config = await fetch('https://blake-discord-relay.vercel.app/api/pixel-config', {
    credentials: 'omit', referrerPolicy: 'no-referrer'
  });
  if (!config.ok) return;
  const {pixelId} = await config.json();
  if (!/^\d{5,20}$/.test(pixelId)) return;

  const script = document.createElement('script');
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  script.referrerPolicy = 'no-referrer';
  const fbq = window.fbq = window._fbq = function () {
    if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
    else fbq.queue.push(arguments);
  };
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq('set', 'autoConfig', false, String(pixelId));
  fbq('init', String(pixelId));
  fbq('trackSingleCustom', String(pixelId), 'HiringApplication');
  document.head.append(script);
}

// A blocked pixel must never turn a successful application into a retry.
countApplication().catch(() => {});
