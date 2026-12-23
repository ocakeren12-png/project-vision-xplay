const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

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
