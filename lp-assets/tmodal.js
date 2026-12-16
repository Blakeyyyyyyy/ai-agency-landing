/* "Hear It From Them" popup (Sarhan, 16 Dec 2026): clicking a testimonial opens it large in a centred
   popup and plays it with sound. Close button, click outside or Esc closes it and stops the video.
   Cards carry data-tmedia (a Wistia id) or data-timg (an image), so claim.js's inline Wistia players
   never mount on them. Videos play as a native <video> from the Wistia MP4 file so play() runs inside
   the tap itself (sound allowed on iOS); if the file URL is not known yet it falls back to the Wistia player.
   Separate from the claim form modal (#mwrap): own element, own Esc handler, higher z-index. */
(function(){
  var cards=[].slice.call(document.querySelectorAll('[data-tmedia],[data-timg]'));
  if(!cards.length) return;
  var mp4={};
  cards.forEach(function(c){
    var id=c.getAttribute('data-tmedia'); if(!id||mp4[id]) return;
    fetch('https://fast.wistia.com/embed/medias/'+id+'.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
      var v=d.media.assets.filter(function(a){ return a.type==='hd_mp4_video'&&a.url; })
        .concat(d.media.assets.filter(function(a){ return a.type==='md_mp4_video'&&a.url; }))[0];
      if(v) mp4[id]=v.url.replace(/\.bin$/,'.mp4');
    }).catch(function(){});
  });

  var wrap=document.createElement('div'); wrap.id='tmodal'; wrap.setAttribute('role','dialog'); wrap.setAttribute('aria-modal','true'); wrap.setAttribute('aria-label','Student testimonial');
  wrap.innerHTML='<div id="tmcap"></div><button id="tmx" type="button" aria-label="Close">&times;</button><div id="tmbox"></div>';
  document.body.appendChild(wrap);
  var box=wrap.querySelector('#tmbox'), cap=wrap.querySelector('#tmcap'), x=wrap.querySelector('#tmx');
  var prevOverflow='', lastCard=null;

  function stopAll(){
    [].forEach.call(document.querySelectorAll('wistia-player, video:not([loop])'),function(p){ try{ p.pause(); }catch(e){} });
  }
  function open(card){
    lastCard=card;
    var id=card.getAttribute('data-tmedia'), img=card.getAttribute('data-timg');
    stopAll();
    box.innerHTML=''; box.className='';
    cap.textContent=card.getAttribute('data-tcap')||'';
    if(img){
      box.className='img';
      var im=document.createElement('img'); im.src=img; im.alt=card.getAttribute('data-alt')||''; box.appendChild(im);
    } else {
      box.className=(parseFloat(card.getAttribute('data-aspect'))<1)?'port':'land';
      if(mp4[id]){
        var v=document.createElement('video');
        v.src=mp4[id]; v.controls=true; v.playsInline=true; v.setAttribute('playsinline',''); v.preload='auto';
        v.muted=false; v.volume=1;
        box.appendChild(v);
        var r=v.play(); if(r&&r.catch) r.catch(function(){});  // inside the click, so sound is allowed
      } else {
        if(!document.querySelector('script[src="https://fast.wistia.com/player.js"]')){ var s0=document.createElement('script'); s0.src='https://fast.wistia.com/player.js'; s0.async=true; document.head.appendChild(s0); }
        var p=document.createElement('wistia-player');
        p.setAttribute('media-id',id); p.setAttribute('player-color','32d09f'); p.setAttribute('autoplay','true'); p.setAttribute('silent-auto-play','false');
        box.appendChild(p);
        if(window.customElements) customElements.whenDefined('wistia-player').then(function(){ try{ p.muted=false; p.volume=1; var q=p.play(); if(q&&q.catch) q.catch(function(){}); }catch(e){} });
      }
    }
    prevOverflow=document.body.style.overflow;
    wrap.classList.add('on'); document.body.style.overflow='hidden';
    setTimeout(function(){ try{ x.focus({preventScroll:true}); }catch(e){} },30);
  }
  function close(){
    if(!wrap.classList.contains('on')) return;
    [].forEach.call(box.querySelectorAll('video, wistia-player'),function(v){ try{ v.pause(); }catch(e){} try{ if(v.tagName==='VIDEO'){ v.removeAttribute('src'); v.load(); } }catch(e){} });
    box.innerHTML='';
    wrap.classList.remove('on'); document.body.style.overflow=prevOverflow;
    if(lastCard){ try{ lastCard.focus({preventScroll:true}); }catch(e){} }
  }
  cards.forEach(function(c){
    c.addEventListener('click',function(e){ e.preventDefault(); open(c); });
    c.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); open(c); } });
  });
  x.addEventListener('click',close);
  wrap.addEventListener('click',function(e){ if(e.target===wrap) close(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
  window.tmodalClose=close;
})();
