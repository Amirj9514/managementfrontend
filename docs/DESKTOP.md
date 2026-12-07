# Desktop (Electron) architecture

```
Electron main process (electron/main.js)
 |- registers app:// protocol -> serves dist/managementfrontend/browser (SPA fallback to index.html)
 |- IPC: config:get-api-url / config:set-api-url  -> electron/config.js -> userData/config.json
 `- BrowserWindow (contextIsolation, sandbox, no nodeIntegration)
        preload.js exposes window.desktop.{getApiUrl,setApiUrl}
        Angular app (same as website) -> HTTP + JSON (Bearer JWT) -> managementBackend
```

* **Startup:** `src/main.ts` calls `loadDesktopConfig()`, which sets `environment.apiUrl` from the saved
  value, then bootstraps Angular. All API services read `environment.apiUrl` per request. In a browser
  `window.desktop` is undefined, so web behaviour (`/api/v1` via nginx) is unchanged.
* **Why `app://`:** the router and `<base href="/">` need real absolute URLs; `file://` breaks them.
* **Security:** UI has no Node access; only the two IPC calls above. External links open in the default
  browser. Navigation away from the app is blocked. Path traversal in the protocol handler is rejected.
  Single-instance lock prevents duplicate windows.
* **Session:** JWT lives in `sessionStorage` as on the website (cleared when the app closes).
* **Packaging:** electron-builder config is in `package.json` -> `build`.
