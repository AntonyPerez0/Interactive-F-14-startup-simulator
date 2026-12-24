/* The app icons, the tab icon and the picture that goes with a shared link, drawn from
   the dial and the lettering of the site.

       node tools/make-brand.mjs        needs Playwright, and Pillow for the .ico

   Everything under /assets is cached for good, so a picture that changes needs a new
   name: change V, and the names in index.html, manifest.webmanifest and build-pages.mjs. */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const V = 2;
const root = new URL('../', import.meta.url), at = rel => fileURLToPath(new URL(rel, root));
const data = (rel, type) => `data:${type};base64,` + readFileSync(at(rel)).toString('base64');

/* A dial of `n` marks with the needle on the one after `done`, filling `r` of a box 64 across. */
function face(n, done, r, deep) {
  let svg = '';
  const slot = 2 * Math.PI / n, half = (slot - .2) / 2, R = r - deep / 2, xy = a => `${(32 + R * Math.sin(a)).toFixed(2)} ${(32 - R * Math.cos(a)).toFixed(2)}`;
  for (let i = 0; i < n; i++)
    svg += `<path d="M${xy(i * slot - half)}A${R} ${R} 0 0 1 ${xy(i * slot + half)}" fill="none" stroke="${i < done ? '#5fcf90' : i === done ? '#f5b32e' : '#59636e'}" stroke-width="${deep}"/>`;
  const k = r / 28;
  return svg + `<path d="M32 ${32 - 17 * k}l${4.6 * k} ${18.500 * k}a${4.6 * k} ${4.6 * k} 0 0 1-${9.2 * k} 0z" fill="#f5b32e" transform="rotate(${done * 360 / n} 32 32)"/>`;
}
const icon = (r, round = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${round}" fill="#12161d"/>${face(8, 5, r, r * .23)}</svg>`;

const card = `<style>
  @font-face{font-family:SG;src:url(${data('assets/fonts/science-gothic.woff2', 'font/woff2')});font-weight:400 700}
  @font-face{font-family:AR;src:url(${data('assets/fonts/archivo.woff2', 'font/woff2')});font-weight:400 700}
  body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;color:#f8f2e8;font-family:AR}
  .sky{position:absolute;inset:0;width:1200px;height:675px}
  .dark{position:absolute;inset:0;background:linear-gradient(0deg,rgb(18 22 29/.95) 0,rgb(18 22 29/.7) 34%,rgb(18 22 29/0) 68%),linear-gradient(90deg,rgb(18 22 29/.6) 0,rgb(18 22 29/0) 50%)}
  b,h1{font-family:SG;text-transform:uppercase;margin:0}
  b{position:absolute;left:64px;top:52px;font-size:38px;letter-spacing:-.01em} b i{font-style:normal;font-weight:400}
  span{position:absolute;left:65px;top:104px;font-size:24px}
  h1{position:absolute;left:62px;bottom:140px;font-size:55px;white-space:nowrap;line-height:1.02;font-weight:600;letter-spacing:-.03em}
  p{position:absolute;left:146px;bottom:51px;margin:0;font-size:25px;line-height:1.3;color:#e6dfd3}
  .dial{position:absolute;left:62px;bottom:48px;width:68px;height:68px}
  .mark{position:absolute;right:60px;top:50px;width:104px}</style>
  <img class="sky" src="${data('assets/ext/f14b-sky.jpg', 'image/jpeg')}"><div class="dark"></div>
  <b>Sortie<i>Prep</i></b><span>DCS cockpit trainer</span><img class="mark" src="${data('assets/brand/vwa-144.png', 'image/png')}">
  <h1>Learn the switches<br>before you burn the fuel</h1>
  <svg class="dial" viewBox="0 0 64 64">${face(12, 8, 32, 6)}</svg>
  <p>Real cockpit photos. The aircraft simulated underneath,<br>so each step ticks itself off when the jet gets there.</p>`;

const { chromium } = createRequire('/')('playwright');
const browser = await chromium.launch(), page = await browser.newPage();
const shoot = async (html, w, h, path, more = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path, ...more });
};
const png = (svg, size, path) => shoot(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`, size, size, path, { omitBackground: true });
// .jpeg and not .jpg, which the offline copy would take along: the site itself never shows it
await shoot(card, 1200, 630, at(`assets/brand/og-card-${V}.jpeg`), { type: 'jpeg', quality: 86 });
await png(icon(26), 192, at(`assets/icons/dial${V}-192.png`));
await png(icon(26), 512, at(`assets/icons/dial${V}-512.png`));
await png(icon(21), 512, at(`assets/icons/dial${V}-maskable-512.png`));      // a phone may cut it to a circle
await png(icon(25), 180, at(`assets/icons/dial${V}-apple.png`));
await png(icon(28.5, 12), 32, at(`assets/icons/dial${V}-32.png`));
await png(icon(28.5, 12), 16, at(`assets/icons/dial${V}-16.png`));
await png(icon(28.5, 12), 48, at('favicon-48.tmp.png'));
await browser.close();
writeFileSync(at('favicon.svg'), icon(28.5, 12) + '\n');
execFileSync('python3', ['-c', `
from PIL import Image
big = Image.open(${JSON.stringify(at('favicon-48.tmp.png'))})
small = [Image.open(${JSON.stringify(at('assets/icons/dial' + V + '-'))} + s + '.png') for s in ('32', '16')]
big.save(${JSON.stringify(at('favicon.ico'))}, sizes=[(48, 48), (32, 32), (16, 16)], append_images=small)`]);
rmSync(at('favicon-48.tmp.png'));
