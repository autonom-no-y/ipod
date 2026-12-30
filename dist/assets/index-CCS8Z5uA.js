(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var e={artist:`Demo Artist`,slug:`demo-artist`,updated_at:`2026-12-28`,albums:[{album_title:`Demo Album`,album_id:`demo-album`,cover_url:void 0,tracks:[{track_number:1,title:`Demo track`,artist:`Demo Artist`,album:`Demo Album`,youtube_id:`dQw4w9WgXcQ`,duration_sec:213}]}]};async function t(e,t){let n=encodeURIComponent(`${e} ${t}`),r=await fetch(`https://itunes.apple.com/search?term=${n}&entity=album&limit=1`);if(!r.ok)return null;let i=(await r.json()).results?.[0]?.artworkUrl100;return i?i.replace(/100x100(?:bb)?/,`600x600`):null}var n=`infinite-ipod-audio-v1`;async function r(e){let t=await caches.open(n),r;try{if(!(r=await fetch(e,{mode:`cors`})).ok)throw Error(`HTTP ${r.status}`)}catch{r=await fetch(e,{mode:`no-cors`})}await t.put(e,r)}async function i(e){return!!await(await caches.open(n)).match(e)}async function a(){await caches.delete(n)}async function o(e){for(let t of e)await r(t)}var s=`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/`,c=[{artist:`Demo Artist`,slug:`demo-artist`,file:``}],l=new Map([[`demo-artist`,e]]),u=new Map,d=new Map,f=null,p=``,m=new Set,h=[],g=0,_=!1,v=null,y=null,b=null,x=!1,S=null;function C(){if(document.getElementById(`yt-api-script`))return;let e=document.createElement(`script`);e.id=`yt-api-script`,e.src=`https://www.youtube.com/iframe_api`,document.head.appendChild(e)}function w(e){x?(V.className=`visible`,b?b.loadVideoById(e):(V.innerHTML=`<div id="ytPlayerEl"></div><button id="ytClose">✕</button>`,document.getElementById(`ytClose`).addEventListener(`click`,T),b=new window.YT.Player(`ytPlayerEl`,{width:`100%`,height:`100%`,videoId:e,host:`https://www.youtube-nocookie.com`,playerVars:{autoplay:1,playsinline:1,rel:0},events:{onStateChange(e){e.data===window.YT.PlayerState.ENDED&&X(),e.data===window.YT.PlayerState.PLAYING&&(_=!0,z.textContent=`⏸`),e.data===window.YT.PlayerState.PAUSED&&(_=!1,z.textContent=`▶`)}}}))):(S=e,C())}function T(){b?.stopVideo(),b?.destroy(),b=null,V.className=``,V.innerHTML=``,_=!1,z.textContent=`▶`}function E(e){return e.artist??e.title??e.slug??`Unknown`}function D(e){return e.slug??(E(e).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-|-$/g,``)||`artist`)}function O(e){return e.replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e])}async function k(e){let t=await fetch(e);if(!t.ok)throw Error(`HTTP ${t.status}: ${e}`);return t.json()}function ee(e){if(!e||e.startsWith(`/`)||e.includes(`\\`)||e.split(`/`).includes(`..`))throw Error(`Invalid cartridge path.`);return`${s}${e}`}async function A(e,n,r){if(r)return r;let i=`${e}::${n}`;if(u.has(i))return u.get(i);let a=await t(e,n).catch(()=>null)??``;return u.set(i,a),a}function j(e,t){e&&t&&(e.innerHTML=`<img src="${O(t)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`)}function M(e){return[e.direct_audio,...e.audio_fallbacks??[]].filter(e=>!!e)}function N(e){document.getElementById(`message`).textContent=e}window.onYouTubeIframeAPIReady=()=>{x=!0,S&&=(w(S),null)},C(),document.querySelector(`#app`).innerHTML=`
<div class="library" id="library">
  <div class="lib-header">
    <div class="lib-header-row">
      <div><div class="subtitle">Infinite iPod</div><h1>Artists</h1></div>
      <button class="util-btn" id="utilBtn">⚙ Utility</button>
    </div>
    <div class="alpha-bar" id="alphaBar"></div>
  </div>
  <div id="message"></div>
  <div class="artist-list" id="artistList"></div>
</div>

<div class="now-bar" id="nowBar">
  <div class="now-bar-main">
    <div class="now-art" id="nowArt">♬</div>
    <div class="now-info">
      <strong id="nowTitle">Not playing</strong>
      <span id="nowSub">—</span>
    </div>
    <div class="now-controls">
      <button class="btn-prev" id="btnPrev" title="Previous">⏮</button>
      <button class="btn-playpause" id="btnPlay" title="Play/Pause">▶</button>
      <button class="btn-next" id="btnNext" title="Next">⏭</button>
    </div>
  </div>
  <div class="now-progress"><div class="now-progress-fill" id="progressFill"></div></div>
</div>

<div id="ytContainer" class=""></div>

<div class="util-panel" id="utilPanel">
  <div class="util-sheet">
    <h2>Utility</h2>
    <label style="margin-top:16px">Cache album audio
      <select id="albumSelect"></select>
    </label>
    <div class="util-row">
      <button id="cacheBtn">Cache album</button>
      <button id="clearBtn">Clear cache</button>
    </div>
    <button class="util-close" id="utilClose">Close</button>
  </div>
</div>
`;var P=document.getElementById(`artistList`),F=document.getElementById(`alphaBar`),I=document.getElementById(`nowArt`),L=document.getElementById(`nowTitle`),R=document.getElementById(`nowSub`),z=document.getElementById(`btnPlay`),B=document.getElementById(`progressFill`),V=document.getElementById(`ytContainer`),H=document.getElementById(`utilPanel`),U=document.getElementById(`albumSelect`);function W(){F.innerHTML=[`#`,...`ABCDEFGHIJKLMNOPQRSTUVWXYZ`].map(e=>`<button data-letter="${e}">${e}</button>`).join(``)}function G(){let e=[...c].sort((e,t)=>E(e).localeCompare(E(t))),t=new Map;for(let n of e){let e=/^[A-Z]/i.test(E(n))?E(n)[0].toUpperCase():`#`;t.has(e)||t.set(e,[]),t.get(e).push(n)}P.innerHTML=[...t.entries()].map(([e,t])=>`
    <div class="letter-group" id="letter-${e}">
      <div class="letter-heading">${e}</div>
      ${t.map(K).join(``)}
    </div>`).join(``),f&&f.disconnect(),f=new IntersectionObserver(e=>{for(let t of e){if(!t.isIntersecting)continue;let e=t.target;e.dataset.src&&(e.src=e.dataset.src,delete e.dataset.src),f.unobserve(e)}},{rootMargin:`200px`}),document.querySelectorAll(`.artist-avatar img[data-src]`).forEach(e=>{f.observe(e)})}function K(e){let t=D(e),n=E(e),r=l.get(t),i=p===t&&!!r,a=r?`${r.albums.length} album${r.albums.length===1?``:`s`}`:``,o=r?.albums[0],s=o?.cover_url??o?.artwork_url??d.get(t)??``,c=s?`<img data-src="${O(s)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:`♪`,u=i?`
    <div class="artist-panel">
      <div class="artist-actions">
        <button class="btn-play-all" data-play-artist="${t}">▶ Play All</button>
        <button class="btn-shuffle-all" data-shuffle-artist="${t}">⇄ Shuffle</button>
      </div>
      ${r.albums.map((e,n)=>function(e,t,n){let r=`${e}:${n}`,i=m.has(r),a=t.cover_url??t.artwork_url??``,o=a?`<img src="${O(a)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:8px">`:`♫`;a||A(l.get(e)?.artist??e,t.album_title,``).then(e=>{j(document.querySelector(`#album-${CSS.escape(r)} .album-art`),e)});let s=`${t.tracks.length} track${t.tracks.length===1?``:`s`}`,c=i?`
    <div class="album-panel">
      <div class="album-actions">
        <button class="btn-play-album" data-play-album="${e}:${n}">▶ Play Album</button>
        <button class="btn-shuffle-album" data-shuffle-album="${e}:${n}">⇄ Shuffle</button>
      </div>
      ${t.tracks.map((t,r)=>function(e,t,n,r){let i=y?.cartridgeSlug===e&&y.albumIndex===t&&y.trackIndex===n&&_,a=r.track_number??n+1,o=r.duration_sec?q(r.duration_sec):``;return`
    <button class="track-row${i?` playing`:``}" data-play-track="${e}:${t}:${n}">
      <span class="track-num">${i?`▶`:a}</span>
      <span class="track-info">
        <strong>${O(r.title)}</strong>
        ${o?`<span>${o}</span>`:``}
      </span>
      <span class="track-play-btn">${i?`▶`:`▷`}</span>
    </button>`}(e,n,r,t)).join(``)}
    </div>`:``;return`
    <div class="album-item${i?` open`:``}" id="album-${r}">
      <button class="album-row" data-album="${r}">
        <div class="album-art">${o}</div>
        <div class="album-row-info">
          <strong>${O(t.album_title)}</strong>
          <span>${s}</span>
        </div>
        <span class="album-row-chevron">›</span>
      </button>
      ${c}
    </div>`}(t,e,n)).join(``)}
    </div>`:``;return`
    <div class="artist-item${i?` open`:``}" id="artist-${t}">
      <button class="artist-row" data-artist="${t}">
        <div class="artist-avatar">${c}</div>
        <div class="artist-row-info">
          <strong>${O(n)}</strong>
          <span>${a}</span>
        </div>
        <span class="artist-row-chevron">›</span>
      </button>
      ${u}
    </div>`}function q(e){let t=Math.floor(e/60),n=e%60;return`${t}:${String(n).padStart(2,`0`)}`}function J(){if(!y){L.textContent=`Not playing`,R.textContent=`—`;return}let e=l.get(y.cartridgeSlug),t=e.albums[y.albumIndex],n=t.tracks[y.trackIndex];L.textContent=n.title,R.textContent=`${n.artist??t.artist??e.artist} · ${t.album_title}`,z.textContent=_?`⏸`:`▶`,I.innerHTML=`♬`;let r=n.artwork_url??t.cover_url??t.artwork_url??``,i=y;A(n.artist??e.artist,t.album_title,r).then(e=>{y===i&&j(I,e)})}async function Y(e){y=e,_=!0,J(),G();let t=l.get(e.cartridgeSlug).albums[e.albumIndex].tracks[e.trackIndex];v&&=(v.pause(),v.onended=null,null),V.className=``,V.innerHTML=``;for(let e of M(t)){let t=await i(e),n=new Audio(e);n.onended=()=>X(),n.ontimeupdate=()=>{n.duration&&(B.style.width=`${n.currentTime/n.duration*100}%`)};try{await n.play(),v=n,N(t?`Playing cached audio.`:`Playing.`);return}catch{}}t.youtube_id?(w(t.youtube_id),N(`Playing via YouTube.`)):(N(`No playable source.`),_=!1,J())}function X(){g<h.length-1?(g++,Y(h[g])):(_=!1,B.style.width=`0%`,J(),G())}function Z(e,t=!1){let n=l.get(e).albums.flatMap((t,n)=>t.tracks.map((t,r)=>({cartridgeSlug:e,albumIndex:n,trackIndex:r})));if(t)for(let e=n.length-1;e>0;e--){let t=Math.floor(Math.random()*(e+1));[n[e],n[t]]=[n[t],n[e]]}return n}function Q(e,t,n=!1){let r=l.get(e).albums[t].tracks.map((n,r)=>({cartridgeSlug:e,albumIndex:t,trackIndex:r}));if(n)for(let e=r.length-1;e>0;e--){let t=Math.floor(Math.random()*(e+1));[r[e],r[t]]=[r[t],r[e]]}return r}function $(e){h=e,g=0,Y(h[0])}async function te(e){if(p===e)p=``,G();else{if(p=e,!l.has(e)){let t=c.find(t=>D(t)===e);if(!t?.file){N(`Artist not loaded.`);return}N(`Loading ${E(t)}…`);try{let n=await k(ee(t.file));l.set(e,n),N(``)}catch(e){N(e instanceof Error?e.message:`Load failed.`),p=``,G();return}}G(),requestAnimationFrame(()=>document.getElementById(`artist-${e}`)?.scrollIntoView({behavior:`smooth`,block:`nearest`}))}}P.addEventListener(`click`,async e=>{let t=e.target.closest(`button`);if(t){if(t.dataset.artist)await te(t.dataset.artist);else if(t.dataset.album){let e=t.dataset.album;m.has(e)?m.delete(e):m.add(e),G(),requestAnimationFrame(()=>document.getElementById(`album-${e}`)?.scrollIntoView({behavior:`smooth`,block:`nearest`}))}else if(t.dataset.playTrack){let[e,n,r]=t.dataset.playTrack.split(`:`),i=Q(e,Number(n)),a=i.findIndex(e=>e.trackIndex===Number(r));h=i,g=a>=0?a:0,Y(h[g])}else if(t.dataset.playArtist)$(Z(t.dataset.playArtist));else if(t.dataset.shuffleArtist)$(Z(t.dataset.shuffleArtist,!0));else if(t.dataset.playAlbum){let[e,n]=t.dataset.playAlbum.split(`:`);$(Q(e,Number(n)))}else if(t.dataset.shuffleAlbum){let[e,n]=t.dataset.shuffleAlbum.split(`:`);$(Q(e,Number(n),!0))}}}),F.addEventListener(`click`,e=>{let t=e.target.closest(`button`);t?.dataset.letter&&document.getElementById(`letter-${t.dataset.letter}`)?.scrollIntoView({behavior:`smooth`,block:`start`})}),document.getElementById(`btnPlay`).addEventListener(`click`,()=>{y&&(v?(v.paused?(v.play(),_=!0):(v.pause(),_=!1),z.textContent=_?`⏸`:`▶`):b&&(b.getPlayerState()===window.YT.PlayerState.PLAYING?(b.pauseVideo(),_=!1):(b.playVideo(),_=!0),z.textContent=_?`⏸`:`▶`))}),document.getElementById(`btnPrev`).addEventListener(`click`,()=>{g>0&&(g--,Y(h[g]))}),document.getElementById(`btnNext`).addEventListener(`click`,()=>{g<h.length-1&&(g++,Y(h[g]))}),document.getElementById(`utilBtn`).addEventListener(`click`,()=>{(function(){if(!y)return;let e=l.get(y.cartridgeSlug);e&&(U.innerHTML=e.albums.map((e,t)=>`<option value="${t}">${O(e.album_title)}</option>`).join(``))})(),H.classList.add(`open`)}),document.getElementById(`utilClose`).addEventListener(`click`,()=>H.classList.remove(`open`)),H.addEventListener(`click`,e=>{e.target===H&&H.classList.remove(`open`)}),document.getElementById(`cacheBtn`).addEventListener(`click`,async()=>{if(!y){N(`Nothing playing.`);return}let e=l.get(y.cartridgeSlug),t=Number(U.value),n=e.albums[t].tracks.flatMap(M);if(!n.length)N(`No direct audio URLs.`);else try{await o(n),N(`Cached ${n.length} source(s).`)}catch(e){N(e instanceof Error?e.message:`Cache failed.`)}}),document.getElementById(`clearBtn`).addEventListener(`click`,async()=>{await a(),N(`Cache cleared.`)}),`serviceWorker`in navigator&&window.addEventListener(`load`,()=>navigator.serviceWorker.register(`/ipod/sw.js`).catch(()=>void 0)),W(),G(),J(),async function(){try{let e;try{e=await k(`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/manifest.json`)}catch{e=await k(`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json`)}let t=e.artists??e.cartridges;if(!Array.isArray(t))throw Error(`Manifest needs an artists array.`);(c=t).sort((e,t)=>E(e).localeCompare(E(t))),W(),G()}catch(e){N(e instanceof Error?e.message:`Could not load catalog.`),W(),G()}}(),async function(){try{let e=await k(`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/artist-avatars.json`);for(let[t,n]of Object.entries(e))d.set(t,n);G()}catch{}}();