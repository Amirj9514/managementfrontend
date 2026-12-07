# Management Frontend (Web + Windows Desktop)

Angular 20 + PrimeNG UI for the Dar ul Ziafat management system. The **same code** runs as:

* a **website** (`ng serve`, Docker/nginx), and
* a **Windows desktop app** (Electron) - code in [`electron/`](electron/). No separate project.

Backend: `../managementBackend` (REST API, unchanged).

```
managementfrontend/
+-- src/                    Angular app (shared by web and desktop)
|   +-- app/core/desktop/   bridge to Electron (backend URL); no-op in a browser
+-- electron/
|   +-- main.js             window, app:// protocol serving the built UI, IPC
|   +-- preload.js          safe bridge exposed as window.desktop
|   +-- config.js           backend-URL validation + config.json storage
|   +-- config.test.js      unit tests
+-- build/icon.ico|png      app icon
+-- release/                installers (generated, git-ignored)
```

## Prerequisites
Node.js 20+ and npm. Nothing else (no Rust / C++ tools).

## Install
```powershell
npm install        # .npmrc sets legacy-peer-deps (required by @ng-icons)
```

## Website
```powershell
npm start          # http://localhost:4200  (API: http://localhost:3001/api/v1, see src/environments)
npm run build      # production build -> dist/managementfrontend/browser
```

## Windows desktop app
Start the backend first (`cd ..\managementBackend; npm run dev` -> http://localhost:3000).

| Command | What it does |
|---------|--------------|
| `npm run electron` | Builds the UI, opens it in the desktop window |
| `npm run electron:dev` | Dev mode: `ng serve` + window with live reload |
| `npm run dist` | Builds installers in `release/` |
| `npm run electron:test` | Unit tests for the Electron config code |
| `npm run electron:smoke` | Headless-style check that the built UI loads in Electron |

`npm run dist` produces:
* `release\Dar ul Ziafat Management-Setup-<version>.exe` (installer; choose install folder)
* `Dar ul Ziafat Management-Portable-<version>.exe` (no install)

## Backend address
Default `http://localhost:3000/api/v1`. On the **login screen** click **Server settings**, enter the
full API URL (e.g. `http://192.168.1.20:3000/api/v1`) and **Save server**. It is validated and stored in
`%APPDATA%\management-frontend\config.json` (`{ "api_url": "..." }`) and survives restarts.
The backend already allows CORS, so no backend change is needed.

## How it works
See [docs/DESKTOP.md](docs/DESKTOP.md).

## Troubleshooting
| Symptom | Fix |
|---------|-----|
| "UI not built" in window | Run `npm run build:web` (or use `npm run electron`) |
| Login fails / network error | Backend not running or wrong URL: use **Server settings** |
| `npm install` ERESOLVE | Keep `.npmrc` (`legacy-peer-deps=true`) |
| Fonts differ offline | *Plus Jakarta Sans* comes from Google Fonts; falls back to a system font offline |
| Second launch does nothing | Single-instance lock: the existing window is focused instead |
