import type { AppDefinition, DesktopAPI, DesktopIcon } from '../types';

export function launchApp(app: AppDefinition, api: DesktopAPI) {
  if (app.onLaunch) app.onLaunch();
  else api.openApp(app.id);
}

/** Parameterized icons open their specific document, even in a routed app. */
export function openDesktopIcon(
  icon: DesktopIcon,
  apps: AppDefinition[],
  api: DesktopAPI,
) {
  if (icon.onOpen) return icon.onOpen();
  if (!icon.appId) return;
  if (icon.params && Object.keys(icon.params).length) {
    api.openApp(icon.appId, icon.params);
    return;
  }
  const app = apps.find((candidate) => candidate.id === icon.appId);
  if (app) launchApp(app, api);
}
