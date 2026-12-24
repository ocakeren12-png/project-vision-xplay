const fs = require('fs');
const path = require('path');
const os = require('os');

const isDirectory = value => {
  try { return fs.statSync(value).isDirectory(); } catch { return false; }
};

const readText = file => {
  try { return fs.readFileSync(file, 'utf8'); } catch { return ''; }
};

function unique(values) {
  return [...new Set(values.filter(Boolean).map(value => path.resolve(value)))];
}

function steamRoots(env = process.env, home = os.homedir(), platform = process.platform) {
  const roots = [
    env.STEAM_DIR,
    env.STEAM_PATH,
    platform === 'win32' && env['ProgramFiles(x86)'] && path.join(env['ProgramFiles(x86)'], 'Steam'),
    platform === 'win32' && env.ProgramFiles && path.join(env.ProgramFiles, 'Steam'),
    platform === 'darwin' && path.join(home, 'Library/Application Support/Steam'),
    platform === 'linux' && path.join(home, '.steam/steam'),
    platform === 'linux' && path.join(home, '.local/share/Steam')
  ];
  return unique(roots.filter(isDirectory));
}

function parseSteamLibraries(root) {
  const steamapps = path.join(root, 'steamapps');
  const folders = [steamapps];
  const data = readText(path.join(steamapps, 'libraryfolders.vdf'));
  for (const match of data.matchAll(/"path"\s*"((?:[^"\\]|\\.)*)"/g)) {
    const libraryPath = match[1].replace(/\\\\/g, '\\').replace(/\\"/g, '"');
    folders.push(path.join(libraryPath, 'steamapps'));
  }
  return unique(folders.filter(isDirectory));
}

function parseAcf(text) {
  const result = {};
  for (const key of ['appid', 'name', 'installdir']) {
    const match = text.match(new RegExp(`"${key}"\\s+"((?:[^"\\\\]|\\\\.)*)"`));
    if (match) result[key] = match[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return result;
}

function scanSteam(roots) {
  const games = [];
  for (const root of roots) {
    for (const steamapps of parseSteamLibraries(root)) {
      let manifests = [];
      try { manifests = fs.readdirSync(steamapps).filter(name => /^appmanifest_\d+\.acf$/i.test(name)); } catch {}
      for (const file of manifests) {
        const info = parseAcf(readText(path.join(steamapps, file)));
        if (!info.appid || !info.name || !info.installdir) continue;
        const installPath = path.join(steamapps, 'common', info.installdir);
        if (!isDirectory(installPath)) continue;
        games.push({
          id: `steam-${info.appid}`, title: info.name, platform: 'steam',
          appId: info.appid, installed: true, installPath,
          launchTarget: `steam://rungameid/${info.appid}`,
          art: `https://cdn.cloudflare.steamstatic.com/steam/apps/${info.appid}/header.jpg`,
          access: 'Installed locally'
        });
      }
    }
  }
  return games;
}

function epicManifestRoots(env = process.env, home = os.homedir(), platform = process.platform) {
  return unique([
    env.PROGRAMDATA && path.join(env.PROGRAMDATA, 'Epic/EpicGamesLauncher/Data/Manifests'),
    env.ProgramData && path.join(env.ProgramData, 'Epic/EpicGamesLauncher/Data/Manifests'),
    platform === 'darwin' && path.join(home, 'Library/Application Support/Epic/EpicGamesLauncher/Data/Manifests'),
    platform === 'linux' && path.join(home, '.config/legendary'),
    platform === 'linux' && path.join(home, '.config/legendary/installed.json')
  ]);
}

function scanEpic(roots) {
  const games = [];
  for (const root of roots) {
    const legendaryFile = path.basename(root) === 'installed.json' ? root : path.join(root, 'installed.json');
    try {
      const installed = JSON.parse(fs.readFileSync(legendaryFile, 'utf8'));
      for (const [appName, entry] of Object.entries(installed)) {
        const installPath = entry.install_path || entry.installation_path;
        if (!installPath || !isDirectory(installPath)) continue;
        games.push({
          id: `epic-${appName}`, title: entry.title || entry.app_title || appName,
          platform: 'epic', appId: appName, installed: true, installPath,
          launchTarget: `com.epicgames.launcher://apps/${encodeURIComponent(appName)}?action=launch&silent=true`,
          art: entry.art_cover || null, access: 'Installed locally'
        });
      }
    } catch {}
    if (!isDirectory(root)) continue;
    let files = [];
    try { files = fs.readdirSync(root).filter(name => name.endsWith('.item')); } catch {}
    for (const file of files) {
      try {
        const item = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
        const installPath = item.InstallLocation;
        const appName = item.AppName || item.CatalogItemId;
        if (!installPath || !appName || item.bIsIncomplete || !isDirectory(installPath)) continue;
        games.push({
          id: `epic-${appName}`, title: item.DisplayName || appName,
          platform: 'epic', appId: appName, installed: true, installPath,
          launchTarget: `com.epicgames.launcher://apps/${encodeURIComponent(appName)}?action=launch&silent=true`,
          art: item.Launcher?.SocialImage || item.Launcher?.SmallImage || null,
          access: 'Installed locally'
        });
      } catch {}
    }
  }
  return games;
}

function walkFiles(directory, depth, predicate, output, budget) {
  if (depth < 0 || output.length >= budget || !isDirectory(directory)) return;
  let entries = [];
  try { entries = fs.readdirSync(directory, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    if (output.length >= budget) break;
    const fullPath = path.join(directory, entry.name);
    if (entry.isFile() && predicate(entry.name)) output.push(fullPath);
    else if (entry.isDirectory() && !entry.name.startsWith('.')) walkFiles(fullPath, depth - 1, predicate, output, budget);
  }
}

function scanGog(roots) {
  const games = [];
  const files = [];
  for (const root of roots) walkFiles(root, 3, name => /^goggame-\d+\.info$/i.test(name), files, 500);
  for (const file of files) {
    try {
      const info = JSON.parse(fs.readFileSync(file, 'utf8'));
      const installPath = path.dirname(file);
      const productId = String(info.gameId || path.basename(file).match(/\d+/)?.[0] || '');
      if (!productId || !isDirectory(installPath)) continue;
      games.push({
        id: `gog-${productId}`, title: info.name || info.title || `GOG game ${productId}`,
        platform: 'gog', appId: productId, installed: true, installPath,
        launchTarget: `goggalaxy://openGame?gameId=${encodeURIComponent(productId)}`,
        access: 'Installed locally'
      });
    } catch {}
  }
  return games;
}

function gogRoots(env = process.env, home = os.homedir(), platform = process.platform) {
  return unique([
    env.GOG_GAMES_PATH,
    platform === 'win32' && env['ProgramFiles(x86)'] && path.join(env['ProgramFiles(x86)'], 'GOG Galaxy/Games'),
    platform === 'win32' && env.ProgramFiles && path.join(env.ProgramFiles, 'GOG Galaxy/Games'),
    platform === 'darwin' && path.join(home, 'Applications'),
    platform === 'linux' && path.join(home, 'GOG Games')
  ].filter(isDirectory));
}

function discoverLibrary(options = {}) {
  const roots = options.roots || steamRoots();
  const result = [
    ...scanSteam(roots),
    ...scanEpic(options.epicRoots || epicManifestRoots()),
    ...scanGog(options.gogRoots || gogRoots())
  ];
  const seen = new Set();
  return result.filter(game => {
    if (seen.has(game.id)) return false;
    seen.add(game.id);
    return true;
  });
}

module.exports = {
  discoverLibrary,
  parseAcf,
  parseSteamLibraries,
  scanSteam,
  scanEpic,
  scanGog,
  steamRoots,
  epicManifestRoots,
  gogRoots
};
