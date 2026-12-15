/**
 * @param {string} value
 * @returns {'windows' | 'macos' | 'linux' | null}
 */
function classify(value) {
  const source = value.toLowerCase();
  // Mac eerst, want "Darwin" bevat ook "win"
  if (/mac|darwin/.test(source)) {
    return 'macos';
  }
  if (/win/.test(source)) {
    return 'windows';
  }
  if (/linux|x11|cros|chrome os/.test(source)) {
    return 'linux';
  }
  return null;
}

/**
 * Bepaalt het besturingssysteem uit de browsergegevens
 * @param {{ userAgent?: string, platform?: string }} info
 * @returns {'windows' | 'macos' | 'linux' | null} null als de game er niet op draait, dan blijft Windows de standaard
 */
export function detectOs({ userAgent = '', platform = '' }) {
  // Telefoons en tablets eerst, want Android noemt zich ook Linux en een iPad noemt zich soms Mac
  if (/android|iphone|ipad|ipod/i.test(`${platform} ${userAgent}`)) {
    return null;
  }
  // Het platform is betrouwbaarder dan de user agent, die browsers vaak inkorten of nadoen
  return classify(platform) ?? classify(userAgent);
}

/**
 * Kiest de juiste macOS download op basis van de processorarchitectuur
 * @param {string | undefined} architecture waarde uit navigator.userAgentData, bijvoorbeeld arm of x86
 * @returns {'macos-arm64' | 'macos-x64'}
 */
export function macPlatformFor(architecture) {
  // De meeste Macs hebben tegenwoordig Apple Silicon, dus dat is de standaard als de browser het niet vertelt
  return architecture === 'x86' ? 'macos-x64' : 'macos-arm64';
}
