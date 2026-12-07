'use strict';
const { app, BrowserWindow, ipcMain, protocol, net, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { createConfigStore } = require('./config');

// Angular build output (see angular.json -> dist/managementfrontend/browser).
const DIST_DIR = path.join(__dirname, '..', 'dist', 'managementfrontend', 'browser');
const SCHEME = 'app';

// The UI is served from app://local/ so absolute paths (<base href="/">) and the Angular
// router work exactly as on the website; file:// would break both.
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

const isDev = !app.isPackaged && process.env.ELECTRON_DEV === '1';
const DEV_URL = 'http://localhost:4200';

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let mainWindow = null;

function registerAppProtocol() {
  protocol.handle(SCHEME, (request) => {
    const { pathname } = new URL(request.url);
    let rel = decodeURIComponent(pathname).replace(/^\/+/, '');
    let target = path.normalize(path.join(DIST_DIR, rel));
    // Block path traversal outside the dist folder.
    if (!target.startsWith(DIST_DIR)) return new Response('Forbidden', { status: 403 });
    // Unknown paths (client-side routes) fall back to index.html.
    if (!rel || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      target = path.join(DIST_DIR, 'index.html');
    }
    return net.fetch(pathToFileURL(target).toString());
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 1024,
    minHeight: 640,
    title: 'Dar ul Ziafat',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    backgroundColor: '#ffffff',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => (mainWindow = null));

  // External links open in the default browser, never inside the app window.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (e, url) => {
    const allowed = isDev ? url.startsWith(DEV_URL) : url.startsWith(`${SCHEME}://`);
    if (!allowed) {
      e.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  // Friendly page if the bundled UI is missing (build not run).
  if (!isDev && !fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    mainWindow.loadURL(
      'data:text/html,<h2 style="font-family:sans-serif">UI not built</h2><p style="font-family:sans-serif">Run <code>npm run build</code> first.</p>',
    );
    return;
  }
  mainWindow.loadURL(isDev ? DEV_URL : `${SCHEME}://local/`);
}

app.whenReady().then(() => {
  const store = createConfigStore(app.getPath('userData'));
  ipcMain.handle('config:get-api-url', () => store.getApiUrl());
  ipcMain.handle('config:set-api-url', (_e, url) => store.setApiUrl(url));

  Menu.setApplicationMenu(null);
  registerAppProtocol();
  createWindow();

  // `electron . --smoke-test` : load the UI, report, and exit (used for automated checks).
  if (process.argv.includes('--smoke-test')) {
    mainWindow.webContents.on('did-finish-load', async () => {
      await new Promise((r) => setTimeout(r, 2500));
      const info = await mainWindow.webContents.executeJavaScript(
        `({ url: location.href, title: document.title, bridge: typeof window.desktop,
            hasRoot: !!document.querySelector('app-root'), text: document.body.innerText.slice(0, 120) })`,
      );
      console.log('SMOKE ' + JSON.stringify(info));
      app.exit(0);
    });
    mainWindow.webContents.on('did-fail-load', (_e, code, desc) => {
      console.log('SMOKE FAIL ' + code + ' ' + desc);
      app.exit(1);
    });
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.on('window-all-closed', () => app.quit());
