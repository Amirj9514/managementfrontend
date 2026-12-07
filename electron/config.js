'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULT_API_URL = 'http://localhost:3000/api/v1';

/** Accepts http(s)://host[:port][/path]; trims trailing slashes. Throws on bad input. */
function normalizeUrl(raw) {
  const url = String(raw ?? '').trim().replace(/\/+$/, '');
  const m = /^https?:\/\/(.+)$/i.exec(url);
  if (!m) throw new Error('URL must start with http:// or https://');
  if (m[1].startsWith('/') || /\s/.test(m[1])) throw new Error('URL is not valid');
  return url;
}

function createConfigStore(dir) {
  const file = path.join(dir, 'config.json');
  return {
    file,
    getApiUrl() {
      try {
        return normalizeUrl(JSON.parse(fs.readFileSync(file, 'utf8')).api_url);
      } catch {
        return DEFAULT_API_URL;
      }
    },
    setApiUrl(raw) {
      const apiUrl = normalizeUrl(raw);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ api_url: apiUrl }, null, 2));
      return apiUrl;
    },
  };
}

module.exports = { DEFAULT_API_URL, normalizeUrl, createConfigStore };
