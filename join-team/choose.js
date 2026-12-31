const query = new URLSearchParams(location.search);
document.getElementById('brazil').hidden = query.get('utm_campaign') !== 'hiring-br';
for (const link of document.querySelectorAll('nav a')) {
  const url = new URL(link.href);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'role']) {
    if (query.has(key)) url.searchParams.set(key, query.get(key));
  }
  link.href = url;
}
