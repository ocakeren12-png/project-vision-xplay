const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { discoverLibrary } = require('../src/library');

test('application entry and renderer exist', () => {
  assert.equal(fs.existsSync(path.join(__dirname, '../src/main.js')), true);
  assert.equal(fs.existsSync(path.join(__dirname, '../renderer/index.html')), true);
});

test('original XPlay symbol assets exist', () => {
  assert.equal(fs.existsSync(path.join(__dirname, '../assets/xplay-symbol.svg')), true);
  assert.equal(fs.existsSync(path.join(__dirname, '../assets/xplay-full.svg')), true);
});

test('platform module identifiers are complete', () => {
  const html = fs.readFileSync(path.join(__dirname, '../renderer/app.js'), 'utf8');
  for (const platform of ['xbox', 'steam', 'epic', 'gog', 'ubisoft', 'ea']) {
    assert.match(html, new RegExp(platform));
  }
});

test('preload keeps Electron APIs context isolated', () => {
  const preload = fs.readFileSync(path.join(__dirname, '../src/preload.js'), 'utf8');
  assert.match(preload, /contextBridge/);
  assert.match(preload, /ipcRenderer/);
});

test('library only returns games present in real launcher manifests', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'xplay-library-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const steam = path.join(root, 'steam');
  const steamApps = path.join(steam, 'steamapps');
  const install = path.join(steamApps, 'common', 'Fixture Game');
  fs.mkdirSync(install, { recursive: true });
  fs.writeFileSync(path.join(steamApps, 'appmanifest_123.acf'),
    '"AppState" { "appid" "123" "name" "Fixture Steam Game" "installdir" "Fixture Game" }');

  const epic = path.join(root, 'epic-manifests');
  const epicInstall = path.join(root, 'epic-install');
  fs.mkdirSync(epic, { recursive: true });
  fs.mkdirSync(epicInstall);
  fs.writeFileSync(path.join(epic, 'fixture.item'), JSON.stringify({
    AppName: 'fixture-epic', DisplayName: 'Fixture Epic Game', InstallLocation: epicInstall
  }));

  const gog = path.join(root, 'GOG Games', 'Fixture GOG Game');
  fs.mkdirSync(gog, { recursive: true });
  fs.writeFileSync(path.join(gog, 'goggame-456.info'), JSON.stringify({ gameId: 456, name: 'Fixture GOG Game' }));

  const library = discoverLibrary({ roots: [steam], epicRoots: [epic], gogRoots: [path.join(root, 'GOG Games')] });
  assert.deepEqual(library.map(game => game.title).sort(), [
    'Fixture Epic Game', 'Fixture GOG Game', 'Fixture Steam Game'
  ]);
  assert.ok(library.every(game => game.installed && fs.existsSync(game.installPath)));
  assert.equal(library.find(game => game.platform === 'steam').launchTarget, 'steam://rungameid/123');
  assert.equal(library.find(game => game.platform === 'epic').launchTarget,
    'com.epicgames.launcher://apps/fixture-epic?action=launch&silent=true');
});

test('library ignores incomplete Epic manifests and missing game directories', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'xplay-epic-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'partial.item'), JSON.stringify({
    AppName: 'partial', DisplayName: 'Incomplete', InstallLocation: root, bIsIncomplete: true
  }));
  fs.writeFileSync(path.join(root, 'missing.item'), JSON.stringify({
    AppName: 'missing', DisplayName: 'Not installed', InstallLocation: path.join(root, 'no-game')
  }));
  assert.deepEqual(discoverLibrary({ roots: [], epicRoots: [root], gogRoots: [] }), []);
});
