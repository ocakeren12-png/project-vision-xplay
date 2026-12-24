const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];

const platformNames = { xbox:'Xbox', steam:'Steam', epic:'Epic', gog:'GOG', ubisoft:'Ubisoft', ea:'EA App' };
const platformShort = { xbox:'X', steam:'STEAM', epic:'EPIC', gog:'GOG', ubisoft:'UPLAY', ea:'EA' };

let state = null;
let games = [];
let activePlatform = 'all';
let activeSearch = '';
let viewMode = 'grid';

function fallbackArt(game) {
  const colors = ['#315b43','#3b5e73','#6b4a32','#523a63','#2f4f45','#714146'];
  const c = colors[game.title.length % colors.length];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="${c}"/><circle cx="610" cy="120" r="230" fill="#fff" opacity=".04"/><text x="55" y="430" fill="#fff" font-family="Arial" font-size="56" font-weight="700">${game.title}</text></svg>`)}`;
}

function imgFor(game) {
  return typeof game.art === 'string' && /^https:\/\//.test(game.art) ? game.art : fallbackArt(game);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
}

function toast(message) {
  const el=$('#toast'); el.textContent=message; el.classList.add('show');
  clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2600);
}

function getFiltered() {
  return games.filter(g => (activePlatform==='all'||g.platform===activePlatform) && (!activeSearch||g.title.toLowerCase().includes(activeSearch)));
}

function card(game) {
  const lastPlayed=state.lastPlayed[game.id];
  return `<button class="game-card" data-game="${escapeHtml(game.id)}">
    <div class="cover"><img src="${imgFor(game)}" alt="${escapeHtml(game.title)}" onerror="this.src='${fallbackArt(game)}'"><span class="platform-mark ${game.platform}">${platformShort[game.platform]}</span><span class="play-hover">▶</span></div>
    <div class="card-info"><div><strong>${escapeHtml(game.title)}</strong><small>${lastPlayed?`Last launched ${new Date(lastPlayed).toLocaleDateString()}`:`${escapeHtml(game.platform)} · Installed locally`}</small></div></div>
  </button>`;
}

function renderLibrary() {
  $('#eyebrow').textContent='XPLAY LIBRARY'; $('#page-title').textContent='My games';
  const featured=games[0];
  const filtered=getFiltered();
  $('#content').innerHTML=`
    ${featured&&activePlatform==='all'&&!activeSearch?`<section class="hero-row">
      <button class="hero" data-game="${escapeHtml(featured.id)}"><img src="${imgFor(featured)}" alt=""><div class="hero-copy"><small>INSTALLED LOCALLY</small><h2>${escapeHtml(featured.title)}</h2><span class="primary">▶ &nbsp; Open game</span></div></button>
      <aside class="hero-side"><span class="status-pill">${games.length} LOCAL INSTALL${games.length===1?'':'S'}</span><h3>Installed games</h3><p>Titles discovered from local launcher manifests. Accounts and ownership are not inferred.</p></aside>
    </section>`:''}
    <div class="library-toolbar">
      ${[['all','All'],['xbox','Xbox'],['steam','Steam'],['epic','Epic'],['gog','GOG'],['ubisoft','Ubisoft'],['ea','EA App']].map(([id,label])=>`<button class="chip ${activePlatform===id?'active':''}" data-platform="${id}">${label}</button>`).join('')}
      <div class="toolbar-right"><button class="view-btn ${viewMode==='grid'?'active':''}" data-view="grid">▦</button><button class="view-btn ${viewMode==='compact'?'active':''}" data-view="compact">☷</button></div>
    </div>
    <div class="section-title"><h2>${activePlatform==='all'?'All games':platformNames[activePlatform]}</h2><span>${filtered.length} titles</span></div>
    ${filtered.length?`<div class="game-grid">${filtered.map(card).join('')}</div>`:`<div class="empty-state"><h2>No installed games found</h2><p>XPlay reads local Steam, Epic/Legendary and GOG game manifests. Install a supported launcher game, then sync again. No sample games are shown.</p><button class="connect" id="empty-sync">Scan launchers</button></div>`}`;
  bindCards();
  $('#empty-sync')?.addEventListener('click',syncPlatforms);
}

function renderAccounts() {
  $('#eyebrow').textContent='OFFICIAL LAUNCHERS'; $('#page-title').textContent='Accounts';
  const detected=window.__detected||{};
  $('#content').innerHTML=`<div class="empty-state account-note"><h2>Launcher accounts stay with their official apps</h2><p>XPlay does not collect passwords or claim to authenticate your accounts. Open the provider's sign-in page, then use its official launcher to manage sessions.</p></div><div class="accounts-grid">${Object.keys(platformNames).map(id=>`<div class="account-card"><div class="platform-logo ${id}">${platformShort[id]}</div><div class="account-main"><strong>${platformNames[id]}</strong><small>${detected[id]?.detected?'Launcher/data found locally':'Not detected on this device'} · Not authenticated by XPlay</small></div><button class="connect" data-account-page="${id}">Official sign-in</button></div>`).join('')}</div>`;
  $$('[data-account-page]').forEach(btn=>btn.onclick=async()=>{
    await window.xplay.openAccountPage(btn.dataset.accountPage);
    toast(`Opened ${platformNames[btn.dataset.accountPage]} official sign-in`);
  });
}

function renderStore() {
  $('#eyebrow').textContent='OFFICIAL STOREFRONTS'; $('#page-title').textContent='Discover';
  const links={xbox:'https://www.xbox.com/games',steam:'https://store.steampowered.com/',epic:'https://store.epicgames.com/',gog:'https://www.gog.com/',ubisoft:'https://store.ubisoft.com/',ea:'https://www.ea.com/games'};
  $('#content').innerHTML=`<div class="empty-state account-note"><h2>Browse official catalogs</h2><p>These links open each publisher's own storefront. XPlay does not offer a purchase or download service.</p></div><div class="accounts-grid">${Object.keys(platformNames).map(id=>`<div class="account-card"><div class="platform-logo ${id}">${platformShort[id]}</div><div class="account-main"><strong>${platformNames[id]}</strong><small>${window.__detected?.[id]?.detected?'Detected locally':'Not detected locally'}</small></div><button class="connect" data-store="${id}">Open store</button></div>`).join('')}</div>`;
  $$('[data-store]').forEach(btn=>btn.onclick=()=>window.xplay.openStore(btn.dataset.store));
}

function renderModules() {
  $('#eyebrow').textContent='INTEGRATION CORE'; $('#page-title').textContent='Modules';
  $('#content').innerHTML=`<div class="modules-grid">${Object.keys(platformNames).map(id=>{const mod=state.modules[id];return `<div class="module-card"><div class="platform-logo">${platformShort[id]}</div><div class="account-main"><strong>${platformNames[id]}</strong><small>${id==='steam'?'Installed-library manifest scanner':id==='epic'?'Epic/Legendary manifest scanner':id==='gog'?'GOG local manifest scanner':'Detection only; no library adapter'} · v${mod?.version||'1.0.0'}</small></div><button class="toggle ${mod?.enabled?'on':''}" data-module="${id}" aria-label="Toggle ${platformNames[id]}"></button></div>`}).join('')}</div>`;
  $$('[data-module]').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.module;state.modules[id].enabled=!state.modules[id].enabled;btn.classList.toggle('on');window.xplay.saveState(state);toast(`${platformNames[id]} module ${state.modules[id].enabled?'enabled':'disabled'}`)});
}

function renderSettings() {
  $('#eyebrow').textContent='DEVICE STATUS'; $('#page-title').textContent='Settings';
  const detected=Object.entries(window.__detected||{}).filter(([,service])=>service.detected);
  $('#content').innerHTML=`<div class="settings-list">
    <div class="setting-card"><div><strong>Operating system</strong><small>XPlay runtime platform</small></div><span>${escapeHtml(window.xplay.platform)}</span></div>
    <div class="setting-card"><div><strong>Installed game manifests</strong><small>Steam, Epic/Legendary and GOG adapters</small></div><span>${games.length} found</span></div>
    <div class="setting-card"><div><strong>Detected launcher data</strong><small>${detected.map(([id])=>platformNames[id]).join(', ')||'No supported launcher data found'}</small></div><span>${detected.length} services</span></div>
    <div class="setting-card"><div><strong>Refresh local library</strong><small>Read launcher manifests again; no accounts contacted</small></div><button class="connect" id="settings-sync">Scan now</button></div>
  </div>`;
  $('#settings-sync').onclick=syncPlatforms;
}

function openGame(game) {
  $('#dialog-content').innerHTML=`<div class="detail-hero"><img src="${imgFor(game)}" alt=""><button class="dialog-close" id="dialog-close" aria-label="Close">×</button><div class="detail-copy"><small class="${game.platform}">${platformNames[game.platform].toUpperCase()} · LOCAL INSTALL</small><h2>${escapeHtml(game.title)}</h2><button class="primary" id="play-detail" ${game.launchTarget?'':'disabled'}>${game.launchTarget?'▶  Launch via official client':'No supported launcher target'}</button></div></div><div class="detail-meta"><div><small>Installation</small><strong>${escapeHtml(game.installPath)}</strong></div><div><small>Platform</small><strong>${platformNames[game.platform]}</strong></div><div><small>Account status</small><strong>Not verified by XPlay</strong></div></div>`;
  $('#game-dialog').showModal();
  $('#dialog-content .dialog-close').onclick=()=>$('#game-dialog').close();
  $('#play-detail').onclick=async()=>{
    try {
      const result=await window.xplay.launchGame(game);
      if(result.ok)state.lastPlayed[game.id]=result.lastPlayed;
      toast(result.ok?'Handed off to the official launcher':result.error);
    } catch(error) {
      toast(`Could not open the launcher: ${error.message}`);
    }
  };
}

function bindCards() { $$('[data-game]').forEach(el=>el.onclick=()=>openGame(games.find(g=>g.id===el.dataset.game))); }

async function syncPlatforms() {
  const syncButton=$('#sync-btn');
  if(syncButton)syncButton.style.transform='rotate(180deg)';
  try {
    [window.__detected,games]=await Promise.all([window.xplay.detectPlatforms(),window.xplay.getLibrary()]);
    games.sort((a,b)=>(state.lastPlayed[b.id]||'').localeCompare(state.lastPlayed[a.id]||''));
    state.lastSync=new Date().toISOString();
    await window.xplay.saveState(state);
    updateAccountCount();
    navigate('library');
    toast(`Found ${games.length} locally installed game${games.length===1?'':'s'}`);
  } catch(error) {
    toast(`Library scan failed: ${error.message}`);
  } finally {
    if(syncButton)syncButton.style.transform='';
  }
}

function updateAccountCount(){ $('#account-count').textContent=Object.values(window.__detected||{}).filter(service=>service.detected).length; }

async function init() {
  state=await window.xplay.getState();
  [window.__detected,games]=await Promise.all([window.xplay.detectPlatforms(),window.xplay.getLibrary()]);
  games.sort((a,b)=>(state.lastPlayed[b.id]||'').localeCompare(state.lastPlayed[a.id]||''));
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
