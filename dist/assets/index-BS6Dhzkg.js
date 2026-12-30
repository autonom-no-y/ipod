(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var e={artist:`Demo Artist`,slug:`demo-artist`,updated_at:`2026-12-28`,albums:[{album_title:`Demo Album`,album_id:`demo-album`,cover_url:void 0,tracks:[{track_number:1,title:`Demo track`,artist:`Demo Artist`,album:`Demo Album`,youtube_id:`dQw4w9WgXcQ`,duration_sec:213}]}]};async function t(e,t){let n=encodeURIComponent(`${e} ${t}`),r=await fetch(`https://itunes.apple.com/search?term=${n}&entity=album&limit=1`);if(!r.ok)return null;let i=(await r.json()).results?.[0]?.artworkUrl100;return i?i.replace(/100x100(?:bb)?/,`600x600`):null}async function n(e,t){let n=encodeURIComponent(`release:"${t}" AND artist:"${e}"`),r=await fetch(`https://musicbrainz.org/ws/2/release/?query=${n}&limit=1&fmt=json`,{headers:{"User-Agent":`InfiniteIPod/1.0 (https://github.com/autonom-no-y/ipod-json)`}});if(!r.ok)return null;let i=(await r.json()).releases?.[0]?.id;if(!i)return null;let a=await fetch(`https://coverartarchive.org/release/${i}/front-500`);return a.ok?a.url:null}async function r(e,r){return await t(e,r).catch(()=>null)||n(e,r).catch(()=>null)}var i=`infinite-ipod-audio-v1`;async function a(e){let t=await caches.open(i),n;try{if(!(n=await fetch(e,{mode:`cors`})).ok)throw Error(`HTTP ${n.status}`)}catch{n=await fetch(e,{mode:`no-cors`})}await t.put(e,n)}async function o(e){return!!await(await caches.open(i)).match(e)}async function s(){await caches.delete(i)}async function c(e){for(let t of e)await a(t)}var l=`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/`,u=[{artist:`Demo Artist`,slug:`demo-artist`,file:``}],d=new Map([[`demo-artist`,e]]),f=new Map,p=``,m=new Set,h=[],g=0,_=!1,v=null,y=null;function b(e){return e.artist??e.title??e.slug??`Unknown`}function x(e){return e.slug??S(b(e))}function S(e){return e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-|-$/g,``)||`artist`}function C(e){return e.replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e])}async function w(e){let t=await fetch(e);if(!t.ok)throw Error(`HTTP ${t.status}: ${e}`);return t.json()}function T(e){if(!e||e.startsWith(`/`)||e.includes(`\\`)||e.split(`/`).includes(`..`))throw Error(`Invalid cartridge path.`);return`${l}${e}`}async function E(e,t,n){if(n)return n;let i=`${e}::${t}`;if(f.has(i))return f.get(i);let a=await r(e,t).catch(()=>null)??``;return f.set(i,a),a}function D(e,t){e&&t&&(e.innerHTML=`<img src="${C(t)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`)}function O(e){return[e.direct_audio,...e.audio_fallbacks??[]].filter(e=>!!e)}function k(e){document.getElementById(`message`).textContent=e}document.querySelector(`#app`).innerHTML=`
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
    <label>Load artist JSON file<input id="fileInput" type="file" accept=".json,application/json" /></label>
    <label>Or paste JSON<textarea id="jsonInput" rows="6" placeholder='{"artist":"...","albums":[]}'></textarea></label>
    <div class="util-row"><button class="btn-accent" id="loadJsonBtn">Load JSON</button></div>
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
`;var A=document.getElementById(`artistList`),j=document.getElementById(`alphaBar`),M=document.getElementById(`nowArt`),N=document.getElementById(`nowTitle`),P=document.getElementById(`nowSub`),F=document.getElementById(`btnPlay`),I=document.getElementById(`progressFill`),L=document.getElementById(`ytContainer`),R=document.getElementById(`utilPanel`),z=document.getElementById(`albumSelect`);function B(){j.innerHTML=[`#`,...`ABCDEFGHIJKLMNOPQRSTUVWXYZ`].map(e=>`<button data-letter="${e}">${e}</button>`).join(``)}function V(){let e=[...u].sort((e,t)=>b(e).localeCompare(b(t))),t=new Map;for(let n of e){let e=/^[A-Z]/i.test(b(n))?b(n)[0].toUpperCase():`#`;t.has(e)||t.set(e,[]),t.get(e).push(n)}A.innerHTML=[...t.entries()].map(([e,t])=>`
    <div class="letter-group" id="letter-${e}">
      <div class="letter-heading">${e}</div>
      ${t.map(H).join(``)}
    </div>`).join(``)}function H(e){let t=x(e),n=b(e),r=d.get(t),i=p===t&&!!r,a=r?`${r.albums.length} album${r.albums.length===1?``:`s`}`:``,o=r?.albums[0],s=o?.cover_url??o?.artwork_url??``,c=s?`<img src="${C(s)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:`♪`;!s&&o&&r&&E(r.artist,o.album_title,``).then(e=>{D(document.querySelector(`#artist-${t} .artist-avatar`),e)});let l=i?`
    <div class="artist-panel">
      <div class="artist-actions">
        <button class="btn-play-all" data-play-artist="${t}">▶ Play All</button>
        <button class="btn-shuffle-all" data-shuffle-artist="${t}">⇄ Shuffle</button>
      </div>
      ${r.albums.map((e,n)=>function(e,t,n){let r=`${e}:${n}`,i=m.has(r),a=t.cover_url??t.artwork_url??``,o=a?`<img src="${C(a)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:8px">`:`♫`;a||E(d.get(e)?.artist??e,t.album_title,``).then(e=>{D(document.querySelector(`#album-${CSS.escape(r)} .album-art`),e)});let s=`${t.tracks.length} track${t.tracks.length===1?``:`s`}`,c=i?`
    <div class="album-panel">
      <div class="album-actions">
        <button class="btn-play-album" data-play-album="${e}:${n}">▶ Play Album</button>
        <button class="btn-shuffle-album" data-shuffle-album="${e}:${n}">⇄ Shuffle</button>
      </div>
      ${t.tracks.map((t,r)=>function(e,t,n,r){let i=y?.cartridgeSlug===e&&y.albumIndex===t&&y.trackIndex===n&&_,a=r.track_number??n+1,o=r.duration_sec?U(r.duration_sec):``;return`
    <button class="track-row${i?` playing`:``}" data-play-track="${e}:${t}:${n}">
      <span class="track-num">${i?`▶`:a}</span>
      <span class="track-info">
        <strong>${C(r.title)}</strong>
        ${o?`<span>${o}</span>`:``}
      </span>
      <span class="track-play-btn">${i?`▶`:`▷`}</span>
    </button>`}(e,n,r,t)).join(``)}
    </div>`:``;return`
    <div class="album-item${i?` open`:``}" id="album-${r}">
      <button class="album-row" data-album="${r}">
        <div class="album-art">${o}</div>
        <div class="album-row-info">
          <strong>${C(t.album_title)}</strong>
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
          <strong>${C(n)}</strong>
          <span>${a}</span>
        </div>
        <span class="artist-row-chevron">›</span>
      </button>
      ${l}
    </div>`}function U(e){let t=Math.floor(e/60),n=e%60;return`${t}:${String(n).padStart(2,`0`)}`}function W(){if(!y){N.textContent=`Not playing`,P.textContent=`—`;return}let e=d.get(y.cartridgeSlug),t=e.albums[y.albumIndex],n=t.tracks[y.trackIndex];N.textContent=n.title,P.textContent=`${n.artist??t.artist??e.artist} · ${t.album_title}`,F.textContent=_?`⏸`:`▶`,M.innerHTML=`♬`;let r=n.artwork_url??t.cover_url??t.artwork_url??``,i=y;E(n.artist??e.artist,t.album_title,r).then(e=>{y===i&&D(M,e)})}async function G(e){y=e,_=!0,W(),V();let t=d.get(e.cartridgeSlug).albums[e.albumIndex].tracks[e.trackIndex];v&&=(v.pause(),v.onended=null,null),L.className=``,L.innerHTML=``;for(let e of O(t)){let t=await o(e),n=new Audio(e);n.onended=()=>K(),n.ontimeupdate=()=>{n.duration&&(I.style.width=`${n.currentTime/n.duration*100}%`)};try{await n.play(),v=n,k(t?`Playing cached audio.`:`Playing.`);return}catch{}}t.youtube_id?(L.className=`visible`,L.innerHTML=`
      <button id="ytClose" style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,.7);color:#fff;border-radius:50%;width:22px;height:22px;font-size:12px;display:grid;place-items:center;z-index:1">✕</button>
      <iframe src="https://www.youtube-nocookie.com/embed/${t.youtube_id}?autoplay=1&playsinline=1&rel=0"
        allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen
        style="width:100%;height:100%;border:0;border-radius:10px"></iframe>`,document.getElementById(`ytClose`)?.addEventListener(`click`,()=>{L.className=``,L.innerHTML=``}),k(`Playing via YouTube.`)):(k(`No playable source.`),_=!1,W())}function K(){g<h.length-1?(g++,G(h[g])):(_=!1,I.style.width=`0%`,W(),V())}function q(e,t=!1){let n=d.get(e).albums.flatMap((t,n)=>t.tracks.map((t,r)=>({cartridgeSlug:e,albumIndex:n,trackIndex:r})));if(t)for(let e=n.length-1;e>0;e--){let t=Math.floor(Math.random()*(e+1));[n[e],n[t]]=[n[t],n[e]]}return n}function J(e,t,n=!1){let r=d.get(e).albums[t].tracks.map((n,r)=>({cartridgeSlug:e,albumIndex:t,trackIndex:r}));if(n)for(let e=r.length-1;e>0;e--){let t=Math.floor(Math.random()*(e+1));[r[e],r[t]]=[r[t],r[e]]}return r}function Y(e){h=e,g=0,G(h[0])}async function X(e){if(p===e)p=``,V();else{if(p=e,!d.has(e)){let t=u.find(t=>x(t)===e);if(!t?.file){k(`Artist not loaded.`);return}k(`Loading ${b(t)}…`);try{let n=await w(T(t.file));d.set(e,n),k(``)}catch(e){k(e instanceof Error?e.message:`Load failed.`),p=``,V();return}}V(),requestAnimationFrame(()=>document.getElementById(`artist-${e}`)?.scrollIntoView({behavior:`smooth`,block:`nearest`}))}}function Z(e){if(typeof e.artist!=`string`||!Array.isArray(e.albums)||!e.albums.length)throw Error(`Cartridge needs artist and non-empty albums.`);let t=e.slug||S(e.artist),n={...e,slug:t};d.set(t,n),u.find(e=>x(e)===t)||(u.push({artist:n.artist,slug:t,file:``}),u.sort((e,t)=>b(e).localeCompare(b(t)))),p=t,V()}A.addEventListener(`click`,async e=>{let t=e.target.closest(`button`);if(t){if(t.dataset.artist)await X(t.dataset.artist);else if(t.dataset.album){let e=t.dataset.album;m.has(e)?m.delete(e):m.add(e),V(),requestAnimationFrame(()=>document.getElementById(`album-${e}`)?.scrollIntoView({behavior:`smooth`,block:`nearest`}))}else if(t.dataset.playTrack){let[e,n,r]=t.dataset.playTrack.split(`:`),i=J(e,Number(n)),a=i.findIndex(e=>e.trackIndex===Number(r));h=i,g=a>=0?a:0,G(h[g])}else if(t.dataset.playArtist)Y(q(t.dataset.playArtist));else if(t.dataset.shuffleArtist)Y(q(t.dataset.shuffleArtist,!0));else if(t.dataset.playAlbum){let[e,n]=t.dataset.playAlbum.split(`:`);Y(J(e,Number(n)))}else if(t.dataset.shuffleAlbum){let[e,n]=t.dataset.shuffleAlbum.split(`:`);Y(J(e,Number(n),!0))}}}),j.addEventListener(`click`,e=>{let t=e.target.closest(`button`);t?.dataset.letter&&document.getElementById(`letter-${t.dataset.letter}`)?.scrollIntoView({behavior:`smooth`,block:`start`})}),document.getElementById(`btnPlay`).addEventListener(`click`,()=>{y&&v&&(v.paused?(v.play(),_=!0):(v.pause(),_=!1),F.textContent=_?`⏸`:`▶`)}),document.getElementById(`btnPrev`).addEventListener(`click`,()=>{g>0&&(g--,G(h[g]))}),document.getElementById(`btnNext`).addEventListener(`click`,()=>{g<h.length-1&&(g++,G(h[g]))}),document.getElementById(`utilBtn`).addEventListener(`click`,()=>{(function(){if(!y)return;let e=d.get(y.cartridgeSlug);e&&(z.innerHTML=e.albums.map((e,t)=>`<option value="${t}">${C(e.album_title)}</option>`).join(``))})(),R.classList.add(`open`)}),document.getElementById(`utilClose`).addEventListener(`click`,()=>R.classList.remove(`open`)),R.addEventListener(`click`,e=>{e.target===R&&R.classList.remove(`open`)}),document.getElementById(`fileInput`).addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{Z(JSON.parse(await t.text())),k(`Loaded ${t.name}.`)}catch(e){k(e instanceof Error?e.message:`Load failed.`)}}),document.getElementById(`loadJsonBtn`).addEventListener(`click`,()=>{try{Z(JSON.parse(document.getElementById(`jsonInput`).value)),k(`Loaded JSON.`)}catch(e){k(e instanceof Error?e.message:`Invalid JSON.`)}}),document.getElementById(`cacheBtn`).addEventListener(`click`,async()=>{if(!y){k(`Nothing playing.`);return}let e=d.get(y.cartridgeSlug),t=Number(z.value),n=e.albums[t].tracks.flatMap(O);if(!n.length)k(`No direct audio URLs.`);else try{await c(n),k(`Cached ${n.length} source(s).`)}catch(e){k(e instanceof Error?e.message:`Cache failed.`)}}),document.getElementById(`clearBtn`).addEventListener(`click`,async()=>{await s(),k(`Cache cleared.`)}),`serviceWorker`in navigator&&window.addEventListener(`load`,()=>navigator.serviceWorker.register(`/ipod/sw.js`).catch(()=>void 0)),B(),V(),W(),async function(){try{let e;try{e=await w(`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/manifest.json`)}catch{e=await w(`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json`)}let t=e.artists??e.cartridges;if(!Array.isArray(t))throw Error(`Manifest needs an artists array.`);(u=t).sort((e,t)=>b(e).localeCompare(b(t))),B(),V()}catch(e){k(e instanceof Error?e.message:`Could not load catalog.`),B(),V()}}();