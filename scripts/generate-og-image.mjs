// Renders scripts/og-image.html into public/og-image.jpg (1200x630), the preview image used by
// LinkedIn, WhatsApp, X, etc. Needs Chrome or Edge (set CHROME_PATH if it is not found).
// Re-run with:  npm run og-image
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const browser = candidates.find((path) => existsSync(path));
if (!browser) {
  console.error('Chrome/Edge not found. Set CHROME_PATH to its executable.');
  process.exit(1);
}

const screenshot = resolve('public/og-image.tmp.png');
const output = resolve('public/og-image.jpg');
execFileSync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--allow-file-access-from-files',
  // Rendered at 2x and scaled down, so small text stays sharp.
  '--force-device-scale-factor=2',
  '--window-size=1200,630',
  '--virtual-time-budget=8000',
  `--screenshot=${screenshot}`,
  pathToFileURL(resolve('scripts/og-image.html')).href,
]);
// Baseline (not progressive) JPEG: LinkedIn showed the progressive one as its blurry first scan
// (sharp's mozjpeg preset forces progressive scans, so its options are set one by one).
// No chroma subsampling, so coloured text edges don't smear. After regenerating, bump the ?v= of
// og:image / twitter:image in src/index.html: LinkedIn caches images by URL.
await sharp(screenshot)
  .resize(1200, 630, { kernel: 'lanczos3' })
  .jpeg({ quality: 90, progressive: false, chromaSubsampling: '4:4:4', trellisQuantisation: true, overshootDeringing: true })
  .toFile(output);
rmSync(screenshot);
console.log(`og-image written to ${output}`);
