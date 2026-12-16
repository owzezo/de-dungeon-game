import { detectOs, macPlatformFor } from '../lib/detect-os.mjs';
import type { Os } from '../lib/types';

const OS_NAMES: Record<Os, string> = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
const DEFAULT_PLATFORM: Record<Os, string> = { windows: 'windows', macos: 'macos-arm64', linux: 'linux' };

function showWindowForOs(os: Os): void {
  document.querySelectorAll<HTMLElement>('[data-os-show]').forEach((element) => {
    element.hidden = element.dataset.osShow !== os;
  });
}

function updateDownloadButton(os: Os, platform: string): void {
  const button = document.querySelector<HTMLAnchorElement>('[data-download-button]');
  if (!button) {
    return;
  }
  let downloads: Record<string, string>;
  try {
    downloads = JSON.parse(button.dataset.downloads ?? '{}');
  } catch (error) {
    // De knop blijft dan gewoon naar de Windows download wijzen
    console.error('Downloadgegevens konden niet gelezen worden', error);
    return;
  }
  const url = downloads[platform];
  if (!url) {
    return;
  }
  button.href = url;
  const osName = button.querySelector('[data-os-name]');
  if (osName) {
    osName.textContent = OS_NAMES[os];
  }
}

function setupInstallTabs(initialOs: Os): void {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[role="tab"][data-os]'));
  const panel = document.getElementById('install-steps');
  if (tabs.length === 0 || !panel) {
    return;
  }

  const selectTab = (tab: HTMLButtonElement, moveFocus: boolean): void => {
    for (const candidate of tabs) {
      const selected = candidate === tab;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', tab.id);
    panel.querySelectorAll<HTMLElement>('[data-step-os]').forEach((step) => {
      step.hidden = step.dataset.stepOs !== tab.dataset.os;
    });
    if (moveFocus) {
      tab.focus();
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab, false));
    // Pijltjestoetsen volgens het WAI-ARIA tabs patroon
    tab.addEventListener('keydown', (event) => {
      const targets: Record<string, number> = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (event.key in targets) {
        event.preventDefault();
        selectTab(tabs[targets[event.key]], true);
      }
    });
  });

  const initialTab = tabs.find((tab) => tab.dataset.os === initialOs) ?? tabs[0];
  selectTab(initialTab, false);
}

// Zonder JavaScript staan alle patch notes open, met JavaScript worden het uitklapbare panelen
function setupPatchNoteToggles(): void {
  document.querySelectorAll<HTMLAnchorElement>('[data-notes-toggle]').forEach((link) => {
    const panel = document.getElementById(link.dataset.notesToggle ?? '');
    if (!panel) {
      return;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'link-button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', panel.id);
    button.append(...Array.from(link.childNodes));
    link.replaceWith(button);
    panel.hidden = true;

    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
    });
  });
}

interface UserAgentDataLike {
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string }>;
}

function init(): void {
  const userAgentData = (navigator as Navigator & { userAgentData?: UserAgentDataLike }).userAgentData;
  const os: Os =
    detectOs({ userAgent: navigator.userAgent, platform: userAgentData?.platform ?? navigator.platform }) ?? 'windows';

  showWindowForOs(os);
  updateDownloadButton(os, DEFAULT_PLATFORM[os]);
  setupInstallTabs(os);
  setupPatchNoteToggles();

  // Alleen Chromium browsers vertellen of een Mac Apple Silicon of Intel heeft
  if (os === 'macos' && userAgentData?.getHighEntropyValues) {
    userAgentData
      .getHighEntropyValues(['architecture'])
      .then(({ architecture }) => updateDownloadButton(os, macPlatformFor(architecture)))
      .catch((error: unknown) => console.warn('Architectuur onbekend, Apple Silicon blijft de standaard', error));
  }
}

init();
