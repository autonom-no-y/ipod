(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var e={cartridge_title:`Demo cartridge`,artist:`Demo Artist`,albums:[{album_title:`Demo Album`,artist:`Demo Artist`,tracks:[{track_number:1,title:`Demo track`,artist:`Demo Artist`,album:`Demo Album`,youtube_id:`dQw4w9WgXcQ`,duration_sec:213}]}]};async function t(e,t){let n=encodeURIComponent(`${e} ${t}`),r=await fetch(`https://itunes.apple.com/search?term=${n}&entity=album&limit=1`);if(!r.ok)throw Error(`Artwork lookup failed (${r.status})`);let i=(await r.json()).results?.[0]?.artworkUrl100;return i?i.replace(/100x100(?:bb)?/,`600x600`):null}var n=`infinite-ipod-audio-v1`;async function r(e){let t=await caches.open(n),r;try{if(!(r=await fetch(e,{mode:`cors`})).ok)throw Error(`HTTP ${r.status}`)}catch{r=await fetch(e,{mode:`no-cors`})}await t.put(e,r)}async function i(e){return!!await(await caches.open(n)).match(e)}async function a(){await caches.delete(n)}async function o(e){for(let t of e)await r(t)}var s=document.querySelector(`#app`),c=e,l=0,u=0,d=null;s.innerHTML=`
  <main class="shell">
    <section class="ipod">
      <div class="screen">
        <div class="status"><span>Infinite iPod</span><span id="network">online</span></div>
        <div class="screen-content">
          <div id="artwork" class="artwork">♬</div>
          <div class="now">
            <span id="albumLabel"></span>
            <strong id="trackLabel"></strong>
            <span id="artistLabel"></span>
            <button id="playButton" class="play">▶ Play</button>
          </div>
        </div>
        <div id="youtube" class="youtube"></div>
      </div>
      <div class="wheel" id="wheel">
        <button class="menu" data-action="menu">MENU</button>
        <button class="prev" data-action="prev">◀◀</button>
        <button class="next" data-action="next">▶▶</button>
        <button class="playpause" data-action="playpause">▶▮▮</button>
        <button class="center" data-action="select">SELECT</button>
      </div>
    </section>
    <aside class="panel">
      <h1>Infinite iPod</h1>
      <p>Load a JSON cartridge, choose an album, then tap play. YouTube stays visible. Direct audio URLs can be cached offline.</p>
      <label>Load JSON cartridge <input id="file" type="file" accept=".json,application/json" /></label>
      <label>Or paste JSON <textarea id="json" rows="8" placeholder='{"albums":[...]}'></textarea></label>
      <button id="loadJson">Load pasted JSON</button>
      <label>Album <select id="albumSelect"></select></label>
      <label>Track <select id="trackSelect"></select></label>
      <div class="actions">
        <button id="cacheAlbum">Cache direct audio album</button>
        <button id="clearCache">Clear audio cache</button>
      </div>
      <div id="message" role="status"></div>
    </aside>
  </main>
`;var f=document.querySelector(`#albumSelect`),p=document.querySelector(`#trackSelect`),m=document.querySelector(`#message`),h=document.querySelector(`#trackLabel`),g=document.querySelector(`#albumLabel`),_=document.querySelector(`#artistLabel`),v=document.querySelector(`#artwork`),y=document.querySelector(`#youtube`),b=document.querySelector(`#network`);function x(){return c.albums[l]}function S(){return x().tracks[u]}function C(e){m.textContent=e}function w(){f.innerHTML=c.albums.map((e,t)=>`<option value="${t}">${e.album_title}</option>`).join(``),f.value=String(l),T(),E()}function T(){p.innerHTML=x().tracks.map((e,t)=>`<option value="${t}">${e.track_number??t+1}. ${e.title}</option>`).join(``),p.value=String(u)}function E(){let e=x(),n=S();h.textContent=n.title,g.textContent=e.album_title,_.textContent=n.artist??e.artist??c.artist??``,v.textContent=`♬`,v.style.backgroundImage=``;let r=n.artwork_url??e.artwork_url;r?v.style.backgroundImage=`url("${r}")`:t(_.textContent??``,e.album_title).then(e=>{e&&S()===n&&(v.style.backgroundImage=`url("${e}")`)}).catch(()=>void 0),y.classList.remove(`visible`),y.innerHTML=``}function D(e){if(!Array.isArray(e.albums)||e.albums.length===0)throw Error(`Cartridge needs a non-empty albums array.`);c=e,u=l=0,w()}function O(e){return[e.direct_audio,...e.audio_fallbacks??[]].filter(e=>!!e)}async function k(e){for(let t of O(e)){let e=await i(t),n=d??new Audio;n.src=t;try{return await n.play(),d=n,C(e?`Playing cached direct audio.`:`Playing direct audio.`),!0}catch{}}return!1}async function A(){let e=S();d&&!d.paused&&d.pause(),await k(e)||function(e){e.youtube_id&&(y.classList.add(`visible`),y.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${e.youtube_id}?autoplay=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`,C(`Playing visible YouTube embed.`))}(e)}function j(){b.textContent=navigator.onLine?`online`:`offline`}document.querySelector(`#wheel`).addEventListener(`click`,e=>{let t=e.target.closest(`button`);if(!t)return;let n=t.dataset.action;n===`next`&&function(){let e=x();u<e.tracks.length-1?u+=1:l<c.albums.length-1?(l+=1,u=0):u=l=0,f.value=String(l),T(),p.value=String(u),E()}(),n===`prev`&&(u>0?--u:l>0&&(--l,u=x().tracks.length-1),f.value=String(l),T(),p.value=String(u),E()),(n===`playpause`||n===`select`)&&A(),n===`menu`&&document.querySelector(`.panel`).classList.toggle(`open`)}),document.querySelector(`#playButton`).addEventListener(`click`,()=>void A()),f.addEventListener(`change`,()=>{l=Number(f.value),u=0,T(),p.value=`0`,E()}),p.addEventListener(`change`,()=>{u=Number(p.value),E()}),document.querySelector(`#file`).addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{D(JSON.parse(await t.text())),C(`Loaded ${t.name}.`)}catch(e){C(e instanceof Error?e.message:`Could not load JSON.`)}}),document.querySelector(`#loadJson`).addEventListener(`click`,()=>{try{D(JSON.parse(document.querySelector(`#json`).value)),C(`Loaded pasted JSON.`)}catch(e){C(e instanceof Error?e.message:`Invalid JSON.`)}}),document.querySelector(`#cacheAlbum`).addEventListener(`click`,async()=>{let e=x().tracks.flatMap(O);if(e.length===0)C(`This album has no direct audio URLs.`);else{C(`Caching direct audio...`);try{await o(e),C(`Cached ${e.length} direct audio source(s).`)}catch(e){C(e instanceof Error?e.message:`Cache failed.`)}}}),document.querySelector(`#clearCache`).addEventListener(`click`,async()=>{await a(),C(`Audio cache cleared.`)}),window.addEventListener(`online`,j),window.addEventListener(`offline`,j),`serviceWorker`in navigator&&window.addEventListener(`load`,()=>{navigator.serviceWorker.register(`/sw.js`).catch(()=>void 0)}),w(),j();