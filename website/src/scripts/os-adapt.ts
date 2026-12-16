import { detectOs, macPlatformFor } from '../lib/detect-os.mjs';
import type { Os } from '../lib/types';

const OS_NAMES: Record<Os, string> = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
const DEFAULT_PLATFORM: Record<Os, string> = { windows: 'windows', macos: 'macos-arm64', linux: 'linux' };

// De kaart van het eigen systeem springt eruit bij Installeren
function markCurrentSystem(os: Os): void {
  document.querySelectorAll<HTMLElement>('[data-system-os]').forEach((card) => {
    const current = card.dataset.systemOs === os;
    card.classList.toggle('current', current);
    const badge = card.querySelector<HTMLElement>('[data-yours]');
    if (badge) {
      badge.hidden = !current;
    }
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
  const detected = detectOs({ userAgent: navigator.userAgent, platform: userAgentData?.platform ?? navigator.platform });
  const os: Os = detected ?? 'windows';

  updateDownloadButton(os, DEFAULT_PLATFORM[os]);
  // Alleen markeren als we het systeem echt herkennen, niet bij de standaard
  if (detected) {
    markCurrentSystem(detected);
  }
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
