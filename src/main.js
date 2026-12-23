const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { exec } = require('child_process');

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
  try { return { ...defaultState, ...JSON.parse(fs.readFileSync(statePath, 'utf8')) }; }
  catch { return structuredClone(defaultState); }
}

function writeState(state) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
  return state;
}

function findExisting(paths) {
  return paths.map(p => p.replace('%USERPROFILE%', os.homedir())).find(p => fs.existsSync(p));
}

function detectPlatforms() {
  const home = os.homedir();
  const candidates = {
    steam: [
      path.join(home, '.steam/steam'), path.join(home, '.local/share/Steam'),
      path.join(home, 'Library/Application Support/Steam'), path.join(home, 'AppData/Local/Steam')
    ],
    epic: [
      path.join(home, '.config/legendary'), path.join(home, 'AppData/Local/EpicGamesLauncher/Saved'),
      path.join(home, 'Library/Application Support/Epic')
    ],
    gog: [
      path.join(home, 'AppData/Local/GOG.com/Galaxy'), path.join(home, 'Library/Application Support/GOG.com/Galaxy')
    ],
    ubisoft: [
      path.join(home, 'AppData/Local/Ubisoft'), path.join(home, 'Library/Application Support/Ubisoft')
    ],
    ea: [
      path.join(home, 'AppData/Local/Electronic Arts'), path.join(home, 'Library/Application Support/Electronic Arts')
    ],
    xbox: [
      path.join(home, 'XboxGames'), path.join(home, 'AppData/Local/Packages'),
      path.join(home, 'Library/Application Support/Microsoft/Xbox')
    ]
  };
  const result = {};
  for (const [name, pathsToCheck] of Object.entries(candidates)) {
    const found = findExisting(pathsToCheck);
    result[name] = { detected: Boolean(found), path: found || null };
  }
  return result;
}

async function launchGame(game) {
  const state = readState();
  state.lastPlayed[game.id] = new Date().toISOString();
  writeState(state);
  const target = game.launchTarget;
  if (!target) return { ok: false, error: 'No launch target is configured for this title.' };
  if (game.platform === 'steam' && /^([0-9]+)$/.test(target)) {
    const url = `steam://rungameid/${target}`;
    await shell.openExternal(url);
    return { ok: true, launch: url };
  }
  if (fs.existsSync(target)) {
    const child = require('child_process').spawn(target, [], { detached: true, stdio: 'ignore', shell: process.platform === 'win32' });
    child.unref();
    return { ok: true, launch: target };
  }
  await shell.openExternal(target);
  return { ok: true, launch: target };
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
ipcMain.handle('xplay:connect-account', (_event, platform) => {
  const state = readState();
  state.accounts[platform] = {
    connected: false,
    pending: true,
    method: 'Official OAuth/browser sign-in',
    updatedAt: new Date().toISOString()
  };
  writeState(state);
  return state;
});
ipcMain.handle('xplay:disconnect-account', (_event, platform) => {
  const state = readState();
  delete state.accounts[platform];
  writeState(state);
  return state;
});
ipcMain.handle('xplay:launch-game', (_event, game) => launchGame(game));
ipcMain.handle('xplay:check-online', async (_event, platform) => {
  const endpoints = {
    xbox: 'https://www.xbox.com',
    steam: 'https://store.steampowered.com',
    epic: 'https://store.epicgames.com',
    gog: 'https://www.gog.com',
    ubisoft: 'https://www.ubisoft.com',
    ea: 'https://www.ea.com'
  };
  try {
    const response = await fetch(endpoints[platform] || endpoints.steam, { method: 'HEAD' });
    return { ok: response.ok, status: response.status };
  } catch (error) {
    return { ok: false, error: error.message };
  }
});
ipcMain.handle('xplay:open-external', (_event, url) => shell.openExternal(url));

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
