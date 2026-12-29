(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var e={artist:`Demo Artist`,slug:`demo-artist`,updated_at:`2026-12-28`,albums:[{album_title:`Demo Album`,album_id:`demo-album`,cover_url:void 0,tracks:[{track_number:1,title:`Demo track`,artist:`Demo Artist`,album:`Demo Album`,youtube_id:`dQw4w9WgXcQ`,duration_sec:213}]}]};async function t(e,t){let n=encodeURIComponent(`${e} ${t}`),r=await fetch(`https://itunes.apple.com/search?term=${n}&entity=album&limit=1`);if(!r.ok)throw Error(`Artwork lookup failed (${r.status})`);let i=(await r.json()).results?.[0]?.artworkUrl100;return i?i.replace(/100x100(?:bb)?/,`600x600`):null}var n=`infinite-ipod-audio-v1`;async function r(e){let t=await caches.open(n),r;try{if(!(r=await fetch(e,{mode:`cors`})).ok)throw Error(`HTTP ${r.status}`)}catch{r=await fetch(e,{mode:`no-cors`})}await t.put(e,r)}async function i(e){return!!await(await caches.open(n)).match(e)}async function a(){await caches.delete(n)}async function o(e){for(let t of e)await r(t)}var s=`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/`,c=[{artist:`Demo Artist`,slug:`demo-artist`,file:``}],l=new Map([[`demo-artist`,e]]),u=``,d=new Set,f=[],p=0,m=!1,h=null,g=null;function _(e){return e.artist??e.title??e.slug??`Unknown`}function v(e){return e.slug??y(_(e))}function y(e){return e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-|-$/g,``)||`artist`}function b(e){return e.replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e])}async function x(e){let t=await fetch(e);if(!t.ok)throw Error(`HTTP ${t.status}: ${e}`);return t.json()}function S(e){if(!e||e.startsWith(`/`)||e.includes(`\\`)||e.split(`/`).includes(`..`))throw Error(`Invalid cartridge path.`);return`${s}${e}`}function C(e){return[e.direct_audio,...e.audio_fallbacks??[]].filter(e=>!!e)}function w(e){document.getElementById(`message`).textContent=e}document.querySelector(`#app`).innerHTML=`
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
`;var T=document.getElementById(`artistList`),E=document.getElementById(`alphaBar`),D=document.getElementById(`nowArt`),O=document.getElementById(`nowTitle`),k=document.getElementById(`nowSub`),A=document.getElementById(`btnPlay`),j=document.getElementById(`progressFill`),M=document.getElementById(`ytContainer`),N=document.getElementById(`utilPanel`),P=document.getElementById(`albumSelect`);function F(){E.innerHTML=[`#`,...`ABCDEFGHIJKLMNOPQRSTUVWXYZ`].map(e=>`<button data-letter="${e}">${e}</button>`).join(``)}function I(){let e=[...c].sort((e,t)=>_(e).localeCompare(_(t))),t=new Map;for(let n of e){let e=/^[A-Z]/i.test(_(n))?_(n)[0].toUpperCase():`#`;t.has(e)||t.set(e,[]),t.get(e).push(n)}T.innerHTML=[...t.entries()].map(([e,t])=>`
    <div class="letter-group" id="letter-${e}">
      <div class="letter-heading">${e}</div>
      ${t.map(L).join(``)}
    </div>`).join(``)}function L(e){let t=v(e),n=_(e),r=l.get(t),i=u===t&&!!r,a=r?`${r.albums.length} album${r.albums.length===1?``:`s`}`:``,o=r?.albums[0]?.cover_url??r?.albums[0]?.artwork_url??``,s=o?`<img src="${b(o)}" alt="" loading="lazy">`:`♪`,c=i?`
    <div class="artist-panel">
      <div class="artist-actions">
        <button class="btn-play-all" data-play-artist="${t}">▶ Play All</button>
        <button class="btn-shuffle-all" data-shuffle-artist="${t}">⇄ Shuffle</button>
      </div>
      ${r.albums.map((e,n)=>function(e,t,n){let r=`${e}:${n}`,i=d.has(r),a=t.cover_url??t.artwork_url??``,o=a?`<img src="${b(a)}" alt="" loading="lazy">`:`♫`,s=`${t.tracks.length} track${t.tracks.length===1?``:`s`}`,c=i?`
    <div class="album-panel">
      <div class="album-actions">
        <button class="btn-play-album" data-play-album="${e}:${n}">▶ Play Album</button>
        <button class="btn-shuffle-album" data-shuffle-album="${e}:${n}">⇄ Shuffle</button>
      </div>
      ${t.tracks.map((t,r)=>function(e,t,n,r){let i=g?.cartridgeSlug===e&&g.albumIndex===t&&g.trackIndex===n&&m,a=r.track_number??n+1,o=r.duration_sec?R(r.duration_sec):``;return`
    <button class="track-row${i?` playing`:``}" data-play-track="${e}:${t}:${n}">
      <span class="track-num">${i?`▶`:a}</span>
      <span class="track-info">
        <strong>${b(r.title)}</strong>
        ${o?`<span>${o}</span>`:``}
      </span>
      <span class="track-play-btn">${i?`▶`:`▷`}</span>
    </button>`}(e,n,r,t)).join(``)}
    </div>`:``;return`
    <div class="album-item${i?` open`:``}" id="album-${r}">
      <button class="album-row" data-album="${r}">
        <div class="album-art">${o}</div>
        <div class="album-row-info">
          <strong>${b(t.album_title)}</strong>
          <span>${s}</span>
        </div>
        <span class="album-row-chevron">›</span>
      </button>
      ${c}
    </div>`}(t,e,n)).join(``)}
    </div>`:``;return`
    <div class="artist-item${i?` open`:``}" id="artist-${t}">
      <button class="artist-row" data-artist="${t}">
        <div class="artist-avatar">${s}</div>
        <div class="artist-row-info">
          <strong>${b(n)}</strong>
          <span>${a}</span>
        </div>
        <span class="artist-row-chevron">›</span>
      </button>
      ${c}
    </div>`}function R(e){let t=Math.floor(e/60),n=e%60;return`${t}:${String(n).padStart(2,`0`)}`}function z(){if(!g){O.textContent=`Not playing`,k.textContent=`—`;return}let e=l.get(g.cartridgeSlug),n=e.albums[g.albumIndex],r=n.tracks[g.trackIndex];O.textContent=r.title,k.textContent=`${r.artist??n.artist??e.artist} · ${n.album_title}`,A.textContent=m?`⏸`:`▶`,D.innerHTML=`♬`;let i=r.artwork_url??n.cover_url??n.artwork_url??``;i?D.innerHTML=`<img src="${b(i)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:8px">`:t(r.artist??e.artist,n.album_title).then(e=>{e&&g?.trackIndex===g?.trackIndex&&(D.innerHTML=`<img src="${b(e)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:8px">`)}).catch(()=>void 0)}async function B(e){g=e,m=!0,z(),I();let t=l.get(e.cartridgeSlug).albums[e.albumIndex].tracks[e.trackIndex];h&&=(h.pause(),h.onended=null,null),M.className=``,M.innerHTML=``;for(let e of C(t)){let t=await i(e),n=new Audio(e);n.onended=()=>V(),n.ontimeupdate=()=>{n.duration&&(j.style.width=`${n.currentTime/n.duration*100}%`)};try{await n.play(),h=n,w(t?`Playing cached audio.`:`Playing.`);return}catch{}}t.youtube_id?(M.className=`visible`,M.innerHTML=`
      <button id="ytClose" style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,.7);color:#fff;border-radius:50%;width:22px;height:22px;font-size:12px;display:grid;place-items:center;z-index:1">✕</button>
      <iframe src="https://www.youtube-nocookie.com/embed/${t.youtube_id}?autoplay=1&playsinline=1&rel=0"
        allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen
        style="width:100%;height:100%;border:0;border-radius:10px"></iframe>`,document.getElementById(`ytClose`)?.addEventListener(`click`,()=>{M.className=``,M.innerHTML=``}),w(`Playing via YouTube.`)):(w(`No playable source.`),m=!1,z())}function V(){p<f.length-1?(p++,B(f[p])):(m=!1,j.style.width=`0%`,z(),I())}function H(e,t=!1){let n=l.get(e).albums.flatMap((t,n)=>t.tracks.map((t,r)=>({cartridgeSlug:e,albumIndex:n,trackIndex:r})));if(t)for(let e=n.length-1;e>0;e--){let t=Math.floor(Math.random()*(e+1));[n[e],n[t]]=[n[t],n[e]]}return n}function U(e,t,n=!1){let r=l.get(e).albums[t].tracks.map((n,r)=>({cartridgeSlug:e,albumIndex:t,trackIndex:r}));if(n)for(let e=r.length-1;e>0;e--){let t=Math.floor(Math.random()*(e+1));[r[e],r[t]]=[r[t],r[e]]}return r}function W(e){f=e,p=0,B(f[0])}async function G(e){if(u===e)u=``,I();else{if(u=e,!l.has(e)){let t=c.find(t=>v(t)===e);if(!t?.file){w(`Artist not loaded.`);return}w(`Loading ${_(t)}…`);try{let n=await x(S(t.file));l.set(e,n),w(``)}catch(e){w(e instanceof Error?e.message:`Load failed.`),u=``,I();return}}I(),requestAnimationFrame(()=>document.getElementById(`artist-${e}`)?.scrollIntoView({behavior:`smooth`,block:`nearest`}))}}function K(e){if(typeof e.artist!=`string`||!Array.isArray(e.albums)||!e.albums.length)throw Error(`Cartridge needs artist and non-empty albums.`);let t=e.slug||y(e.artist),n={...e,slug:t};l.set(t,n),c.find(e=>v(e)===t)||(c.push({artist:n.artist,slug:t,file:``}),c.sort((e,t)=>_(e).localeCompare(_(t)))),u=t,I()}T.addEventListener(`click`,async e=>{let t=e.target.closest(`button`);if(t){if(t.dataset.artist)await G(t.dataset.artist);else if(t.dataset.album){let e=t.dataset.album;d.has(e)?d.delete(e):d.add(e),I(),requestAnimationFrame(()=>document.getElementById(`album-${e}`)?.scrollIntoView({behavior:`smooth`,block:`nearest`}))}else if(t.dataset.playTrack){let[e,n,r]=t.dataset.playTrack.split(`:`),i=U(e,Number(n)),a=i.findIndex(e=>e.trackIndex===Number(r));f=i,p=a>=0?a:0,B(f[p])}else if(t.dataset.playArtist)W(H(t.dataset.playArtist));else if(t.dataset.shuffleArtist)W(H(t.dataset.shuffleArtist,!0));else if(t.dataset.playAlbum){let[e,n]=t.dataset.playAlbum.split(`:`);W(U(e,Number(n)))}else if(t.dataset.shuffleAlbum){let[e,n]=t.dataset.shuffleAlbum.split(`:`);W(U(e,Number(n),!0))}}}),E.addEventListener(`click`,e=>{let t=e.target.closest(`button`);t?.dataset.letter&&document.getElementById(`letter-${t.dataset.letter}`)?.scrollIntoView({behavior:`smooth`,block:`start`})}),document.getElementById(`btnPlay`).addEventListener(`click`,()=>{g&&h&&(h.paused?(h.play(),m=!0):(h.pause(),m=!1),A.textContent=m?`⏸`:`▶`)}),document.getElementById(`btnPrev`).addEventListener(`click`,()=>{p>0&&(p--,B(f[p]))}),document.getElementById(`btnNext`).addEventListener(`click`,()=>{p<f.length-1&&(p++,B(f[p]))}),document.getElementById(`utilBtn`).addEventListener(`click`,()=>{(function(){if(!g)return;let e=l.get(g.cartridgeSlug);e&&(P.innerHTML=e.albums.map((e,t)=>`<option value="${t}">${b(e.album_title)}</option>`).join(``))})(),N.classList.add(`open`)}),document.getElementById(`utilClose`).addEventListener(`click`,()=>N.classList.remove(`open`)),N.addEventListener(`click`,e=>{e.target===N&&N.classList.remove(`open`)}),document.getElementById(`fileInput`).addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{K(JSON.parse(await t.text())),w(`Loaded ${t.name}.`)}catch(e){w(e instanceof Error?e.message:`Load failed.`)}}),document.getElementById(`loadJsonBtn`).addEventListener(`click`,()=>{try{K(JSON.parse(document.getElementById(`jsonInput`).value)),w(`Loaded JSON.`)}catch(e){w(e instanceof Error?e.message:`Invalid JSON.`)}}),document.getElementById(`cacheBtn`).addEventListener(`click`,async()=>{if(!g){w(`Nothing playing.`);return}let e=l.get(g.cartridgeSlug),t=Number(P.value),n=e.albums[t].tracks.flatMap(C);if(!n.length)w(`No direct audio URLs.`);else try{await o(n),w(`Cached ${n.length} source(s).`)}catch(e){w(e instanceof Error?e.message:`Cache failed.`)}}),document.getElementById(`clearBtn`).addEventListener(`click`,async()=>{await a(),w(`Cache cleared.`)}),`serviceWorker`in navigator&&window.addEventListener(`load`,()=>navigator.serviceWorker.register(`/ipod/sw.js`).catch(()=>void 0)),F(),I(),z(),async function(){try{let e;try{e=await x(`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/manifest.json`)}catch{e=await x(`https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json`)}let t=e.artists??e.cartridges;if(!Array.isArray(t))throw Error(`Manifest needs an artists array.`);(c=t).sort((e,t)=>_(e).localeCompare(_(t))),F(),I()}catch(e){w(e instanceof Error?e.message:`Could not load catalog.`),F(),I()}}();