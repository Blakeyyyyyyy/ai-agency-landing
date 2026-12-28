'use strict';
function showConfirmation(root,service,preview) {
  const local = /\/(JARVIS|Discover|Free-course-C)\.html$/i.test(location.pathname);
  const target = new URL(local?'Confirmation.html':'confirm/index.html', location.href);
  if (preview) target.searchParams.set('review','1');
  target.hash = service;
  location.replace(target.href);
}
