import type { DesktopAPI } from '../platinum';

export interface DesktopBridge {
  getDesktop: () => DesktopAPI | null;
  setDesktop: (api: DesktopAPI | null) => void;
  openExternal: (url: string) => void;
  factoryReset: () => void;
  setFactoryResetHandler: (handler: () => void) => void;
}

let currentDesktop: DesktopAPI | null = null;
let resetHandler: (() => void) | null = null;

export const desktopBridge: DesktopBridge = {
  getDesktop: () => currentDesktop,
  setDesktop: (api) => {
    currentDesktop = api;
  },
  openExternal: (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  },
  factoryReset: () => {
    resetHandler?.();
  },
  setFactoryResetHandler: (handler) => {
    resetHandler = handler;
  },
};
