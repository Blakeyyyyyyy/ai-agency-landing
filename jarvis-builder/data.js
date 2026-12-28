'use strict';
// Content for "JARVIS builds your first AI service" (service-build, v2 of service-match).
// Every business, name and price is an illustrative example and is labelled that way on the page.
// No results, earnings, testimonials or stats.
window.SB = (() => {
  // Small line icons (24px viewBox paths), drawn for this page.
  const ic = {
    wallet:'M4 7h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4zM16 13h.01M4 7l11-3v3',
    clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
    door:'M5 21V4h9l5 4v13M14 4v4h5M9 13h6',
    crown:'M4 18l2-10 4 4 2-6 2 6 4-4 2 10z',
    seed:'M12 21v-8M12 13c0-4 3-7 7-7 0 4-3 7-7 7zM12 15c0-3-2-5-6-5 0 3 2 5 6 5z',
    tag:'M3 12V4h8l10 10-8 8zM7.5 7.5h.01',
    headset:'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H5a1 1 0 0 1-1-1zM20 15h-3v5h2a1 1 0 0 0 1-1z',
    shop:'M4 9l1-5h14l1 5M4 9h16v11H4zM9 20v-6h6v6',
    moon:'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
    sun:'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    rocket:'M5 15c-1 1-2 4-2 6 2 0 5-1 6-2M9 15l-3-3c1-4 5-9 12-9 0 7-5 11-9 12zM14 10h.01',
    phoneoff:'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2zM16 3l5 5M21 3l-5 5',
    cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    receipt:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    chat:'M4 5h16v11H9l-5 4z',
    repeat:'M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3',
    walk:'M13 4a1.5 1.5 0 1 0 0 .01M10 21l2-6 3 3v3M9 11l3-3 3 3 3 1M12 8l-2 5',
    send:'M21 3 3 10l7 3 3 7z',
    megaphone:'M4 10v4h3l7 4V6l-7 4zM18 9a4 4 0 0 1 0 6',
    compass:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
    wrench:'M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0-2-2z',
    scissors:'M6 6a2.5 2.5 0 1 0 0 .01M6 18a2.5 2.5 0 1 0 0 .01M8 7.5 20 18M8 16.5 20 6',
    cup:'M5 8h11v6a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2',
    cross:'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
    dumbbell:'M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12',
    house:'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
    sparkle:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
    bills:'M4 6h16v12H4zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    heart:'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
    loop:'M12 4a8 8 0 1 1-7.7 6M4 4v6h6',
    flag:'M5 21V4M5 4h11l-2 4 2 4H5'
  };

  const q=(id,title,sub,...answers)=>({id,title,sub,kind:'list',answers:answers.map(([v,k,t,u=''])=>[v,k,t,u])});
  const questions=[
    q('goal','What would you like to <em>do with JARVIS?</em>','',['extra','wallet','Earn extra money after work'],['replace','door','Work toward replacing my paycheck'],['start','seed','Start my own business'],['grow','shop','Add a service to my business']),
    q('income','What’s your monthly <em>income goal?</em>','Pick the closest goal. Actual earnings vary.',['5','flag','$5k/mo'],['10','flag','$10k/mo'],['20','flag','$20k/mo'],['50','flag','$50k/mo+']),
    q('experience','Have you ever tried to <em>make money online?</em>','',['new','seed','No, this is my first time'],['looking','compass','I’ve looked into it'],['tried','rocket','I’ve tried, but haven’t made a sale'],['sold','wallet','Yes, I’ve made sales']),
    q('skill','How much have you <em>used AI?</em>','',['none','seed','Never tried it'],['basic','chat','I’ve asked it questions'],['often','sparkle','I use it every day'],['build','wrench','I’ve built something with it']),
    q('alias','What should we <em>call your AI?</em>','Keep JARVIS or give it your own name.'),
    q('when','When would you like {ai} to <em>look for businesses?</em>','A preference for your setup call.',['night','moon','While I sleep'],['day','sun','While I’m at work'],['manual','clock','When I ask']),
    q('industry','Who should {ai} <em>look for first?</em>','Choose a business to see how this works.',['gyms','dumbbell','A gym without a website'],['trades','headset','A plumber missing calls'],['auto','sparkle','Pick one for me']),
    q('style','What comes most <em>naturally to you?</em>','',['builder','wrench','Making things'],['closer','headset','Talking to people'],['ideas','sparkle','Coming up with ideas'],['solver','compass','Solving problems']),
    q('time','How much time could you <em>set aside each day?</em>','',['15','clock','15 minutes'],['30','clock','30 minutes'],['60','sun','An hour'],['more','rocket','More than an hour']),
    q('budget','Want us to set up <em>{ai} with you?</em>','Your setup call is free. Running JARVIS takes at least US$50/month in AI credits, paid directly to the platform. You won’t pay anything here.',['yes','headset','Yes, help me get set up','The US$50/month minimum works for me.'],['no','wallet','No, I can’t afford that right now'])
  ];
  return {ic,questions};
})();
