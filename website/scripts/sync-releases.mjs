// Maakt voor elke GitHub Release van de game een markdown bestand in de content collection
// Draait in de Pages workflow vlak voor de build, zodat er niets naar de GitHub spiegel gecommit hoeft te worden

import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  REPOSITORY,
  buildReleaseMarkdown,
  isValidVersion,
  normalizeVersion,
  parsePatchNotes,
  pickDownloads,
} from '../src/lib/releases.mjs';

const DEFAULT_OUT_DIR = fileURLToPath(new URL('../src/content/releases/', import.meta.url));
const API_URL = `https://api.github.com/repos/${REPOSITORY}/releases?per_page=100`;
const MAX_PAGES = 10;

/**
 * @typedef {{ tag_name: string, draft: boolean, prerelease: boolean, published_at: string | null, body: string | null, assets: import('../src/lib/releases.mjs').GitHubAsset[] }} GitHubRelease
 */

/**
 * Haalt alle releases op en volgt de paginering van de GitHub API
 * @param {typeof fetch} fetchImpl
 * @param {string | undefined} token
 * @returns {Promise<GitHubRelease[]>}
 */
export async function fetchReleases(fetchImpl, token) {
  /** @type {Record<string, string>} */
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'dungeongame-website-sync',
  };
  // Het token is alleen nodig voor een hogere rate limit en komt nooit in de gebouwde site terecht
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  /** @type {GitHubRelease[]} */
  const releases = [];
  /** @type {string | null} */
  let url = API_URL;
  for (let page = 0; url && page < MAX_PAGES; page++) {
    const response = await fetchImpl(url, { headers });
    if (!response.ok) {
      throw new Error(`GitHub API gaf status ${response.status} voor ${url}`);
    }
    releases.push(...(await response.json()));
    url = nextPageUrl(response.headers.get('link'));
  }
  return releases;
}

/**
 * @param {string | null} linkHeader
 * @returns {string | null}
 */
function nextPageUrl(linkHeader) {
  const match = /<([^>]+)>;\s*rel="next"/.exec(linkHeader ?? '');
  // Alleen de GitHub API volgen, nooit een willekeurige link uit een header
  return match && match[1].startsWith(`https://api.github.com/repos/${REPOSITORY}/releases`) ? match[1] : null;
}

/**
 * @param {{ fetchImpl?: typeof fetch, token?: string, outDir?: string, log?: (message: string) => void }} [options]
 * @returns {Promise<{ written: string[], skipped: string[] }>}
 */
export async function syncReleases({ fetchImpl = fetch, token, outDir = DEFAULT_OUT_DIR, log = console.log } = {}) {
  const releases = await fetchReleases(fetchImpl, token);
  await mkdir(outDir, { recursive: true });

  /** @type {string[]} */
  const written = [];
  /** @type {string[]} */
  const skipped = [];

  for (const release of releases) {
    // jDeploy maakt ook een prerelease "jdeploy" met metadata, die is geen speelbare versie
    if (release.draft || release.prerelease || !isValidVersion(release.tag_name) || !release.published_at) {
      continue;
    }
    const version = normalizeVersion(release.tag_name);
    const fileName = `v${version}.md`;
    const filePath = path.join(outDir, fileName);

    // Een handgeschreven bestand uit GitLab gaat altijd voor
    if (existsSync(filePath)) {
      skipped.push(fileName);
      continue;
    }

    const downloads = pickDownloads(release.assets ?? [], version);
    if (Object.keys(downloads).length === 0) {
      log(`Waarschuwing: v${version} heeft (nog) geen installatiebestanden, overgeslagen`);
      continue;
    }

    const markdown = buildReleaseMarkdown({
      version,
      date: release.published_at.slice(0, 10),
      downloads,
      notes: parsePatchNotes(release.body ?? ''),
    });
    await writeFile(filePath, markdown, 'utf8');
    written.push(fileName);
  }

  log(`Releases gegenereerd: ${written.join(', ') || 'geen'}`);
  log(`Bestaande bestanden behouden: ${skipped.join(', ') || 'geen'}`);
  return { written, skipped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  syncReleases({ token: process.env.GITHUB_TOKEN }).catch((error) => {
    console.error(`Releases synchroniseren mislukt: ${error.message}`);
    process.exitCode = 1;
  });
}
