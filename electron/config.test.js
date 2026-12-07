'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { normalizeUrl, createConfigStore, DEFAULT_API_URL } = require('./config');

test('normalizeUrl trims and strips trailing slashes', () => {
  assert.strictEqual(normalizeUrl(' http://10.0.0.5:3000/api/v1/ '), 'http://10.0.0.5:3000/api/v1');
});

test('normalizeUrl rejects bad input', () => {
  for (const bad of ['localhost:3000', 'http://', 'ftp://x', 'http://a b', '', undefined]) {
    assert.throws(() => normalizeUrl(bad), bad);
  }
});

test('store returns default, then persists and reloads', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cfg-'));
  const store = createConfigStore(dir);
  assert.strictEqual(store.getApiUrl(), DEFAULT_API_URL);
  assert.strictEqual(store.setApiUrl('https://example.com/api/v1/'), 'https://example.com/api/v1');
  assert.strictEqual(createConfigStore(dir).getApiUrl(), 'https://example.com/api/v1');
});

test('corrupt config falls back to default', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cfg-'));
  fs.writeFileSync(path.join(dir, 'config.json'), '{not json');
  assert.strictEqual(createConfigStore(dir).getApiUrl(), DEFAULT_API_URL);
});
