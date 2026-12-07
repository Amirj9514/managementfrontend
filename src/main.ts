import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { loadDesktopConfig } from './app/core/desktop/desktop-config';

// In the Windows (Electron) app, read the saved backend URL first; no-op in a browser.
loadDesktopConfig()
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err) => console.error(err));
