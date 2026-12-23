const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];

const platformNames = { xbox:'Xbox', steam:'Steam', epic:'Epic', gog:'GOG', ubisoft:'Ubisoft', ea:'EA App' };
const platformShort = { xbox:'X', steam:'STEAM', epic:'EPIC', gog:'GOG', ubisoft:'UPLAY', ea:'EA' };

const games = [
  { id:'forza-horizon-5', title:'Forza Horizon 5', platform:'xbox', type:'Owned', access:'Game Pass', installed:true, year:'2021', genre:'Racing', online:'Multiplayer', art:'https://store-images.s-microsoft.com/image/apps.29269.13510798887688398.6ffb6d1f-9ce2-4e77-8f04-4e20b6d62f6e.79d8a6e4-e9c3-47fa-8e7a-741fe8c40a7e', launchTarget:'ms-xbox://' },
  { id:'halo-infinite', title:'Halo Infinite', platform:'xbox', type:'Owned', access:'Owned', installed:true, year:'2021', genre:'Action', online:'Multiplayer', art:'https://store-images.s-microsoft.com/image/apps.21545.13727851868390641.3a66fe2e-77a7-45cd-a4e1-2e4b2a0b3e11.99a4dca7-66bb-4e40-9d14-69cc5e4b5d2c', launchTarget:'ms-xbox://' },
  { id:'cyberpunk', title:'Cyberpunk 2077', platform:'gog', type:'Owned', access:'Owned', installed:true, year:'2020', genre:'RPG', online:'Single player', art:'https://cdn.cloudflare.steamstatic.com/steam/apps/1091500/header.jpg', launchTarget:'goggalaxy://openGame?productId=1423049311' },
  { id:'elden-ring', title:'ELDEN RING', platform:'steam', type:'Owned', access:'Owned', installed:true, year:'2022', genre:'Action RPG', online:'Co-op', art:'https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/header.jpg', launchTarget:'1245620' },
  { id:'baldurs-gate', title:"Baldur's Gate 3", platform:'steam', type:'Owned', access:'Owned', installed:false, year:'2023', genre:'RPG', online:'Co-op', art:'https://cdn.cloudflare.steamstatic.com/steam/apps/1086940/header.jpg', launchTarget:'1086940' },
  { id:'hades', title:'Hades', platform:'epic', type:'Owned', access:'Owned', installed:true, year:'2020', genre:'Rogue-like', online:'Single player', art:'https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/header.jpg', launchTarget:'com.epicgames.launcher://apps/min' },
  { id:'star-wars-outlaws', title:'Star Wars Outlaws', platform:'ubisoft', type:'Subscription', access:'Ubisoft+', installed:false, year:'2024', genre:'Action', online:'Online', art:'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=1000&q=85', launchTarget:'uplay://launch/6350/0' },
  { id:'fc-25', title:'EA SPORTS FC 25', platform:'ea', type:'Subscription', access:'EA Play', installed:false, year:'2024', genre:'Sports', online:'Multiplayer', art:'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1000&q=85', launchTarget:'origin://launchgame' },
  { id:'ac-mirage', title:"Assassin's Creed Mirage", platform:'ubisoft', type:'Owned', access:'Owned', installed:true, year:'2023', genre:'Action', online:'Single player', art:'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1000&q=85', launchTarget:'uplay://launch/6352/0' },
  { id:'witcher-3', title:'The Witcher 3', platform:'gog', type:'Owned', access:'Owned', installed:true, year:'2015', genre:'RPG', online:'Single player', art:'https://cdn.cloudflare.steamstatic.com/steam/apps/292030/header.jpg', launchTarget:'goggalaxy://openGame?productId=1207664643' },
  { id:'dead-space', title:'Dead Space', platform:'ea', type:'Owned', access:'Owned', installed:false, year:'2023', genre:'Survival', online:'Single player', art:'https://cdn.cloudflare.steamstatic.com/steam/apps/1693980/header.jpg', launchTarget:'origin://launchgame' },
  { id:'control', title:'Control Ultimate Edition', platform:'epic', type:'Owned', access:'Owned', installed:false, year:'2019', genre:'Action', online:'Single player', art:'https://cdn.cloudflare.steamstatic.com/steam/apps/870780/header.jpg', launchTarget:'com.epicgames.launcher://apps/Control' }
];

let state = null;
let activePlatform = 'all';
let activeSearch = '';
let viewMode = 'grid';

function fallbackArt(game) {
  const colors = ['#315b43','#3b5e73','#6b4a32','#523a63','#2f4f45','#714146'];
  const c = colors[game.title.length % colors.length];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="${c}"/><circle cx="610" cy="120" r="230" fill="#fff" opacity=".04"/><text x="55" y="430" fill="#fff" font-family="Arial" font-size="56" font-weight="700">${game.title}</text></svg>`)}`;
}

function imgFor(game) {
  return game.art || fallbackArt(game);
}

function toast(message) {
  const el=$('#toast'); el.textContent=message; el.classList.add('show');
  clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2600);
}

function getFiltered() {
  return games.filter(g => (activePlatform==='all'||g.platform===activePlatform) && (!activeSearch||g.title.toLowerCase().includes(activeSearch)));
}

function card(game) {
  return `<button class="game-card" data-game="${game.id}">
    <div class="cover"><img src="${imgFor(game)}" alt="${game.title}" onerror="this.src='${fallbackArt(game)}'"><span class="platform-mark ${game.platform}">${platformShort[game.platform]}</span><span class="play-hover">▶</span></div>
    <div class="card-info"><div><strong>${game.title}</strong><small>${game.genre} · ${game.installed?'Installed':'Not installed'}</small></div>${game.access.includes('Pass')||game.access.includes('Play')||game.access.includes('Ubisoft')?`<small class="access">${game.access}</small>`:''}</div>
  </button>`;
}

function renderLibrary() {
  $('#eyebrow').textContent='XPLAY LIBRARY'; $('#page-title').textContent='My games';
  const featured=games.find(g=>g.id==='forza-horizon-5');
  const filtered=getFiltered();
  $('#content').innerHTML=`
    ${activePlatform==='all'&&!activeSearch?`<section class="hero-row">
      <button class="hero" data-game="${featured.id}"><img src="${imgFor(featured)}" alt=""><div class="hero-copy"><small>CONTINUE PLAYING</small><h2>${featured.title}</h2><span class="primary">▶ &nbsp; Play now</span></div></button>
      <aside class="hero-side"><span class="status-pill">ALL SYSTEMS READY</span><h3>Platform sync</h3><p>Detected services and local installations are unified in one library.</p></aside>
    </section>`:''}
    <div class="library-toolbar">
      ${[['all','All'],['xbox','Xbox'],['steam','Steam'],['epic','Epic'],['gog','GOG'],['ubisoft','Ubisoft'],['ea','EA App']].map(([id,label])=>`<button class="chip ${activePlatform===id?'active':''}" data-platform="${id}">${label}</button>`).join('')}
      <div class="toolbar-right"><button class="view-btn ${viewMode==='grid'?'active':''}" data-view="grid">▦</button><button class="view-btn ${viewMode==='compact'?'active':''}" data-view="compact">☷</button></div>
    </div>
    <div class="section-title"><h2>${activePlatform==='all'?'All games':platformNames[activePlatform]}</h2><span>${filtered.length} titles</span></div>
    <div class="game-grid">${filtered.map(card).join('')}</div>`;
  bindCards();
}

function renderAccounts() {
  $('#eyebrow').textContent='CONNECTED SERVICES'; $('#page-title').textContent='Accounts';
  const detected=window.__detected||{};
  $('#content').innerHTML=`<div class="accounts-grid">${Object.keys(platformNames).map(id=>{const account=state.accounts[id];return `<div class="account-card"><div class="platform-logo ${id}">${platformShort[id]}</div><div class="account-main"><strong>${platformNames[id]}</strong><small>${account?.connected?'Connected':account?.pending?'Browser sign-in pending':detected[id]?.detected?'Application detected · Account not connected':'Not connected'}</small></div><button class="connect ${account?.connected?'active':''}" data-connect="${id}">${account?.connected?'Disconnect':'Connect'}</button></div>`}).join('')}</div>`;
  $$('[data-connect]').forEach(btn=>btn.onclick=async()=>{
    const id=btn.dataset.connect;
    if(state.accounts[id]?.connected) state=await window.xplay.disconnectAccount(id);
    else {
      state=await window.xplay.connectAccount(id);
      toast(`${platformNames[id]}: official sign-in requested`);
    }
    updateAccountCount(); renderAccounts();
  });
}

function renderStore() {
  $('#eyebrow').textContent='XPLAY DISCOVER'; $('#page-title').textContent='Applications';
  $('#content').innerHTML=`<div class="store-grid">${games.slice(0,9).map(g=>`<button class="store-card" data-game="${g.id}"><img src="${imgFor(g)}" alt=""><div class="store-copy"><strong>${g.title}</strong><small>${g.platform==='xbox'?'Xbox':'Available through '+platformNames[g.platform]}</small></div></button>`).join('')}</div>`;
  bindCards();
}

function renderModules() {
  $('#eyebrow').textContent='INTEGRATION CORE'; $('#page-title').textContent='Modules';
  $('#content').innerHTML=`<div class="modules-grid">${Object.keys(platformNames).map(id=>{const mod=state.modules[id];return `<div class="module-card"><div class="platform-logo">${platformShort[id]}</div><div class="account-main"><strong>${platformNames[id]} integration</strong><small>Platform module · v${mod?.version||'1.0.0'} · Official/local detection</small></div><button class="toggle ${mod?.enabled?'on':''}" data-module="${id}" aria-label="Toggle ${platformNames[id]}"></button></div>`}).join('')}</div>`;
  $$('[data-module]').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.module;state.modules[id].enabled=!state.modules[id].enabled;btn.classList.toggle('on');window.xplay.saveState(state);toast(`${platformNames[id]} module ${state.modules[id].enabled?'enabled':'disabled'}`)});
}

function renderSettings() {
  $('#eyebrow').textContent='PREFERENCES'; $('#page-title').textContent='Settings';
  $('#content').innerHTML=`<div class="settings-list">
    <div class="setting-card"><div><strong>Launch behavior</strong><small>Choose how XPlay handles game launch requests</small></div><select class="select" id="launch-mode"><option>Native launcher</option><option>Ask every time</option><option>Compatibility layer</option></select></div>
    <div class="setting-card"><div><strong>Compatibility</strong><small>Detect Wine and Proton on Linux</small></div><select class="select" id="compat-mode"><option>Auto detect</option><option>Proton</option><option>Wine</option><option>Native only</option></select></div>
    <div class="setting-card"><div><strong>Library sync</strong><small>Refresh locally detected installations</small></div><button class="connect" id="settings-sync">Sync now</button></div>
  </div>`;
  $('#settings-sync').onclick=syncPlatforms;
  $('#launch-mode').onchange=e=>{localStorage.setItem('xplay-launch-mode',e.target.value);toast('Launch preference saved')};
  $('#compat-mode').onchange=e=>{localStorage.setItem('xplay-compat-mode',e.target.value);toast('Compatibility preference saved')};
}

function openGame(game) {
  $('#dialog-content').innerHTML=`<div class="detail-hero"><img src="${imgFor(game)}" alt=""><button class="dialog-close" id="dialog-close" aria-label="Close">×</button><div class="detail-copy"><small class="${game.platform}">${platformNames[game.platform].toUpperCase()} · ${game.year}</small><h2>${game.title}</h2><button class="primary" id="play-detail">${game.installed?'▶  Play':'View in launcher'}</button></div></div><div class="detail-meta"><div><small>Access</small><strong>${game.access}</strong></div><div><small>Genre</small><strong>${game.genre}</strong></div><div><small>Online</small><strong>${game.online}</strong></div></div>`;
  $('#game-dialog').showModal();
  $('#dialog-content .dialog-close').onclick=()=>$('#game-dialog').close();
  $('#play-detail').onclick=async()=>{
    const result=await window.xplay.launchGame(game);
    toast(result.ok?'Launch request sent':'No launch target is configured');
  };
}

function bindCards() { $$('[data-game]').forEach(el=>el.onclick=()=>openGame(games.find(g=>g.id===el.dataset.game))); }

async function syncPlatforms() {
  $('#sync-btn').style.transform='rotate(180deg)';
  window.__detected=await window.xplay.detectPlatforms();
  state.lastSync=new Date().toISOString(); await window.xplay.saveState(state);
  setTimeout(()=>{$('#sync-btn').style.transform='';toast('Library synchronized')},350);
}

function updateAccountCount(){ $('#account-count').textContent=Object.values(state.accounts).filter(a=>a.connected||a.pending).length||0; }

async function init() {
  state=await window.xplay.getState();
  window.__detected=await window.xplay.detectPlatforms();
  updateAccountCount();
  renderLibrary();
  $$('.nav-item').forEach(btn=>btn.onclick=()=>navigate(btn.dataset.page));
  $$('.brand').forEach(btn=>btn.onclick=()=>navigate(btn.dataset.page));
  $$('.profile').forEach(btn=>btn.onclick=()=>navigate(btn.dataset.page));
  $('#search').oninput=e=>{activeSearch=e.target.value.trim().toLowerCase();renderLibrary()};
  $('#sync-btn').onclick=syncPlatforms;
  $('#dialog-close')?.addEventListener('click',()=>$('#game-dialog').close());
  $('#game-dialog').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
  $('#content').addEventListener('click',e=>{
    const chip=e.target.closest('[data-platform]');
    if(chip){activePlatform=chip.dataset.platform;renderLibrary();return}
    const view=e.target.closest('[data-view]');
    if(view){viewMode=view.dataset.view;document.documentElement.dataset.view=viewMode;renderLibrary()}
  });
}

function navigate(page) {
  $$('.nav-item').forEach(btn=>btn.classList.toggle('active',btn.dataset.page===page));
  if(page==='library')renderLibrary();
  if(page==='store')renderStore();
  if(page==='accounts')renderAccounts();
  if(page==='modules')renderModules();
  if(page==='settings')renderSettings();
}

init();
