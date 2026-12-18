// Run before Netlify inserts its feedback drawer. A third-party frame has no
// place on the application or receipt, even in a deploy preview.
if (location.hostname.startsWith('deploy-preview-') && location.hostname.endsWith('.netlify.app')) {
  try {
    sessionStorage.setItem('ntl-drawer-initial-state', 'hidden');
  } catch { /* The frame policy still blocks the drawer when storage is disabled. */ }
}
