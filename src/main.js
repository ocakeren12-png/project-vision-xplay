const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { discoverLibrary, steamRoots, epicManifestRoots, gogRoots } = require('./library');

const statePath = path.join(app.getPath('userData'), 'xplay-state.json');

if (process.getuid?.() === 0) {
  app.commandLine.appendSwitch('no-sandbox');
}

const defaultState = {
  accounts: {},
  lastSync: null,
  lastPlayed: {},
  modules: {
    xbox: { enabled: true, version: '1.0.0' },
    steam: { enabled: true, version: '1.0.0' },
    epic: { enabled: true, version: '1.0.0' },
    gog: { enabled: true, version: '1.0.0' },
    ubisoft: { enabled: true, version: '1.0.0' },
    ea: { enabled: true, version: '1.0.0' }
  }
};

function readState() {
  try {
    const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    const saved = parsed && typeof parsed === 'object' ? parsed : {};
    return {
      ...defaultState,
      ...saved,
      accounts: { ...defaultState.accounts, ...saved.accounts },
      lastPlayed: { ...defaultState.lastPlayed, ...saved.lastPlayed },
      modules: { ...defaultState.modules, ...saved.modules }
    };
  }
  catch { return structuredClone(defaultState); }
}

function writeState(state) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
  return state;
}

function detectPlatforms() {
  const home = os.homedir();
  const steam = steamRoots();
  const epic = epicManifestRoots().filter(candidate => fs.existsSync(candidate));
  const gog = gogRoots();
  const library = discoverLibrary();
  const candidates = {
    steam,
    epic,
    gog,
    ubisoft: [
      path.join(home, 'AppData/Local/Ubisoft Game Launcher'),
      path.join(home, 'Library/Application Support/Ubisoft Game Launcher'),
      path.join(home, '.local/share/Ubisoft Game Launcher')
    ].filter(fs.existsSync),
    ea: [
      path.join(home, 'AppData/Local/EA Desktop'),
      path.join(home, 'Library/Application Support/EA Desktop'),
      path.join(home, '.local/share/EA Desktop')
    ].filter(fs.existsSync),
    xbox: [
      path.join(home, 'XboxGames'), path.join(home, 'AppData/Local/Packages/Microsoft.GamingApp_8wekyb3d8bbwe'),
      path.join(home, 'Library/Application Support/Microsoft/Xbox')
    ].filter(fs.existsSync)
  };
  const result = {};
  for (const [name, pathsToCheck] of Object.entries(candidates)) {
    result[name] = {
      detected: pathsToCheck.length > 0,
      paths: pathsToCheck,
      gameCount: library.filter(game => game.platform === name).length
    };
  }
  return result;
}

async function launchGame(game) {
  const installed = discoverLibrary().find(candidate => candidate.id === game?.id);
  if (!installed) return { ok: false, error: 'This game is not present in the local installed-game manifests.' };
  const target = installed.launchTarget;
  if (!target) return { ok: false, error: 'No launch target is configured for this title.' };
  if (!/^(steam|com\.epicgames\.launcher|goggalaxy):\/\//.test(target)) {
    return { ok: false, error: 'The installed game has no supported official launcher target.' };
  }
  await shell.openExternal(target);
  const lastPlayed = new Date().toISOString();
  const state = readState();
  state.lastPlayed[installed.id] = lastPlayed;
  writeState(state);
  return { ok: true, launch: target, lastPlayed };
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1050,
    minHeight: 700,
    title: 'XPlay',
    backgroundColor: '#090b0a',
    icon: path.join(__dirname, '../assets/xplay-icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile(path.join(__dirname, '../renderer/index.html'));
  if (process.env.XPLAY_SCREENSHOT) {
    win.webContents.on('did-finish-load', async () => {
      await new Promise(resolve => setTimeout(resolve, 1500));
      const image = await win.webContents.capturePage();
      fs.mkdirSync(path.dirname(process.env.XPLAY_SCREENSHOT), { recursive: true });
      fs.writeFileSync(process.env.XPLAY_SCREENSHOT, image.toPNG());
      app.quit();
    });
  }
}

ipcMain.handle('xplay:get-state', () => readState());
ipcMain.handle('xplay:save-state', (_event, state) => writeState({ ...readState(), ...state }));
ipcMain.handle('xplay:detect-platforms', () => detectPlatforms());
ipcMain.handle('xplay:get-library', () => {
  const modules = readState().modules;
  return discoverLibrary().filter(game => modules[game.platform]?.enabled !== false);
});
ipcMain.handle('xplay:open-account-page', (_event, platform) => {
  const pages = {
    xbox: 'https://account.microsoft.com/',
    steam: 'https://store.steampowered.com/login/',
    epic: 'https://www.epicgames.com/id/login',
    gog: 'https://auth.gog.com/auth',
    ubisoft: 'https://account.ubisoft.com/',
    ea: 'https://myaccount.ea.com/'
  };
  if (!pages[platform]) throw new Error('Unsupported platform');
  return shell.openExternal(pages[platform]);
});
ipcMain.handle('xplay:open-store', (_event, platform) => {
  const pages = {
    xbox: 'https://www.xbox.com/games',
    steam: 'https://store.steampowered.com/',
    epic: 'https://store.epicgames.com/',
    gog: 'https://www.gog.com/',
    ubisoft: 'https://store.ubisoft.com/',
    ea: 'https://www.ea.com/games'
  };
  if (!pages[platform]) throw new Error('Unsupported platform');
  return shell.openExternal(pages[platform]);
});
ipcMain.handle('xplay:launch-game', (_event, game) => launchGame(game));

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
