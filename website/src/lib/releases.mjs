// Gedeelde logica voor releases: de site en het sync script gebruiken dit allebei

export const REPOSITORY = 'owzezo/de-dungeon-game';

// Alleen downloads uit onze eigen GitHub Releases mogen op de site komen
export const DOWNLOAD_URL_PREFIX = `https://github.com/${REPOSITORY}/releases/download/`;

/** Volgorde waarin de downloads overal op de site staan */
export const PLATFORMS = /** @type {const} */ (['windows', 'windows-arm64', 'macos-arm64', 'macos-x64', 'linux', 'linux-arm64']);

/** @type {Record<string, string>} */
export const PLATFORM_LABELS = {
  windows: 'Windows',
  'windows-arm64': 'Windows (ARM64)',
  'macos-arm64': 'macOS (Apple Silicon)',
  'macos-x64': 'macOS (Intel)',
  linux: 'Linux',
  'linux-arm64': 'Linux (ARM64)',
};

export const SECTION_KEYS = /** @type {const} */ (['nieuw', 'verbeterd', 'opgelost']);

/** @type {Record<string, string>} */
export const SECTION_LABELS = {
  nieuw: 'Nieuw',
  verbeterd: 'Verbeterd',
  opgelost: 'Opgelost',
};

const VERSION_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)$/;
const SHA256_PATTERN = /^[a-f0-9]{64}$/;

/**
 * Haalt de "v" weg zodat "v1.2.0" en "1.2.0" hetzelfde zijn
 * @param {string} version
 * @returns {string}
 */
export function normalizeVersion(version) {
  const match = VERSION_PATTERN.exec(String(version).trim());
  if (!match) {
    throw new Error(`Ongeldig versienummer "${version}", verwacht bijvoorbeeld 1.2.0`);
  }
  return `${Number(match[1])}.${Number(match[2])}.${Number(match[3])}`;
}

/**
 * @param {string} version
 * @returns {boolean}
 */
export function isValidVersion(version) {
  return VERSION_PATTERN.test(String(version).trim());
}

/**
 * Vergelijkt per onderdeel als getal, zodat 1.10.0 na 1.9.0 komt
 * @param {string} a
 * @param {string} b
 * @returns {number} negatief als a ouder is dan b
 */
export function compareVersions(a, b) {
  const partsA = normalizeVersion(a).split('.').map(Number);
  const partsB = normalizeVersion(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (partsA[i] !== partsB[i]) {
      return partsA[i] - partsB[i];
    }
  }
  return 0;
}

/**
 * Nieuwste versie eerst, zonder de invoer aan te passen
 * @template {{ version: string }} T
 * @param {T[]} releases
 * @returns {T[]}
 */
export function sortReleasesNewestFirst(releases) {
  return [...releases].sort((a, b) => compareVersions(b.version, a.version));
}

/**
 * @param {string} hash
 * @returns {boolean}
 */
export function isValidSha256(hash) {
  return SHA256_PATTERN.test(hash);
}

/**
 * Controleert of een downloadlink echt naar een asset van deze versie in onze eigen repo wijst
 * @param {string} url
 * @param {string} version
 * @returns {boolean}
 */
export function isAllowedDownloadUrl(url, version) {
  if (!isValidVersion(version)) {
    return false;
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    // Geen geldige URL betekent ook geen toegestane downloadlink
    return false;
  }
  // new URL lost "../" al op, dus een vergelijking op de volledige href vangt ook path traversal af
  const expectedPrefix = `${DOWNLOAD_URL_PREFIX}v${normalizeVersion(version)}/`;
  const fileName = parsed.href.slice(expectedPrefix.length);
  return (
    parsed.href === url &&
    parsed.href.startsWith(expectedPrefix) &&
    parsed.search === '' &&
    parsed.hash === '' &&
    fileName.length > 0 &&
    !fileName.includes('/')
  );
}

/**
 * Leest de koppen Nieuw, Verbeterd en Opgelost uit markdown en geeft per kop de opsommingstekens terug
 * @param {string | undefined} markdown
 * @returns {{ nieuw: string[], verbeterd: string[], opgelost: string[] }}
 */
export function parsePatchNotes(markdown) {
  /** @type {{ nieuw: string[], verbeterd: string[], opgelost: string[] }} */
  const notes = { nieuw: [], verbeterd: [], opgelost: [] };
  /** @type {string[] | null} */
  let current = null;

  for (const rawLine of String(markdown ?? '').split(/\r?\n/)) {
    const line = rawLine.trim();
    const heading = /^#{1,6}\s+(.+?)\s*#*$/.exec(line);
    if (heading) {
      const key = heading[1].trim().toLowerCase();
      // Onbekende koppen sluiten de vorige sectie af, zodat losse tekst niet in de verkeerde lijst komt
      current = key === 'nieuw' || key === 'verbeterd' || key === 'opgelost' ? notes[key] : null;
      continue;
    }
    const bullet = /^[-*+]\s+(.+)$/.exec(line);
    if (current && bullet) {
      current.push(bullet[1].trim());
    }
  }
  return notes;
}

/**
 * Zet patch notes terug om naar de vaste markdown opbouw
 * @param {{ nieuw: string[], verbeterd: string[], opgelost: string[] }} notes
 * @returns {string}
 */
export function formatPatchNotes(notes) {
  return SECTION_KEYS.map((key) => {
    const items = notes[key].map((item) => `- ${item}`).join('\n');
    return items ? `## ${SECTION_LABELS[key]}\n\n${items}\n` : `## ${SECTION_LABELS[key]}\n`;
  }).join('\n');
}

// jDeploy zet het platform en de architectuur in de bestandsnaam, bijvoorbeeld De.Dungeon.Game.Installer-win-x64-1.0.1_26HQ.exe
const ASSET_PATTERNS = {
  windows: /-win-x64-[^/]*\.exe$/i,
  'windows-arm64': /-win-arm64-[^/]*\.exe$/i,
  // De dmg komt uit onze eigen workflowstap, oudere releases hebben alleen de tgz
  'macos-arm64': [/-mac-arm64-[^/]*\.dmg$/i, /-mac-arm64-[^/]*\.tgz$/i],
  'macos-x64': [/-mac-x64-[^/]*\.dmg$/i, /-mac-x64-[^/]*\.tgz$/i],
  linux: /-linux-x64-[^/]*\.tar\.gz$/i,
  'linux-arm64': /-linux-arm64-[^/]*\.tar\.gz$/i,
};

/**
 * @typedef {{ name: string, browser_download_url: string, digest?: string | null }} GitHubAsset
 * @typedef {{ url: string, sha256?: string }} Download
 */

/**
 * Kiest per platform het juiste installatiebestand uit de assets van een GitHub Release
 * @param {GitHubAsset[]} assets
 * @param {string} version
 * @returns {Partial<Record<string, Download>>}
 */
export function pickDownloads(assets, version) {
  /** @type {Partial<Record<string, Download>>} */
  const downloads = {};
  for (const platform of PLATFORMS) {
    const patterns = [ASSET_PATTERNS[platform]].flat();
    const asset = patterns.map((pattern) => assets.find((candidate) => pattern.test(candidate.name))).find(Boolean);
    if (!asset || !isAllowedDownloadUrl(asset.browser_download_url, version)) {
      continue;
    }
    /** @type {Download} */
    const download = { url: asset.browser_download_url };
    // GitHub geeft de checksum als "sha256:<hex>", oudere releases hebben soms geen digest
    const sha256 = asset.digest?.startsWith('sha256:') ? asset.digest.slice('sha256:'.length) : undefined;
    if (sha256 && isValidSha256(sha256)) {
      download.sha256 = sha256;
    }
    downloads[platform] = download;
  }
  return downloads;
}

/**
 * Maakt de inhoud van een releasebestand voor de content collection
 * @param {{ version: string, date: string, downloads: Partial<Record<string, Download>>, notes: { nieuw: string[], verbeterd: string[], opgelost: string[] } }} release
 * @returns {string}
 */
export function buildReleaseMarkdown({ version, date, downloads, notes }) {
  const lines = [
    '---',
    `# Automatisch gegenereerd uit GitHub Release v${normalizeVersion(version)}`,
    `version: ${JSON.stringify(normalizeVersion(version))}`,
    `date: ${date}`,
    'downloads:',
  ];
  for (const platform of PLATFORMS) {
    const download = downloads[platform];
    if (!download) {
      continue;
    }
    lines.push(`  ${platform}:`);
    // JSON strings zijn geldige YAML, zo hoeven we niet zelf te escapen
    lines.push(`    url: ${JSON.stringify(download.url)}`);
    if (download.sha256) {
      lines.push(`    sha256: ${JSON.stringify(download.sha256)}`);
    }
  }
  lines.push('---', '', formatPatchNotes(notes));
  return lines.join('\n');
}

/**
 * Datum zoals spelers hem lezen, bijvoorbeeld 15 december 2026
 * @param {Date} date
 * @returns {string}
 */
export function formatDate(date) {
  return new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

/**
 * Datum voor het datetime attribuut van een time element
 * @param {Date} date
 * @returns {string}
 */
export function toIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Geldige id voor een anker, bijvoorbeeld notes-v1-0-1
 * @param {string} version
 * @returns {string}
 */
export function versionAnchor(version) {
  return `notes-v${normalizeVersion(version).replaceAll('.', '-')}`;
}
