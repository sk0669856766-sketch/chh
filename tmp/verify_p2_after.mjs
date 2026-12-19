import { chromium } from '/usr/local/share/bun-global/node_modules/playwright/index.mjs';

const ARTIFACT_DIR = '/app/applet/.aistudio/artifacts/brain/1ed8c5e1-31cc-40b9-92c3-daadf9c16360';
const CHROMIUM_PATH = '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

const FIGHTERS = [
  'bjp',
  'congress',
  'cockroach',
  'jhadu',
  'samosa',
  'wifi',
  'pangu',
  'doublefire',
  'tattiman',
  'sukhaman',
];

const MULTI_ANGLE_FIGHTERS = new Set([
  'bjp',
  'pangu',
  'cockroach',
  'samosa',
  'jhadu',
  'sukhaman',
]);

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROMIUM_PATH,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
    ],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    console.log('1. goto');
    await page.goto('http://127.0.0.1:3000', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(800);

    console.log('2. enter hub');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);

    console.log('3. open store');
    await page.getByRole('button', { name: /Store/i }).first().click({ timeout: 8000 });
    await page.waitForSelector('select[aria-label="Select preview fighter"]', { timeout: 10000 });
    await page.waitForTimeout(800);

    // Capture all 10 fighters (Front, plus Side & Rear on key silhouettes)
    for (const id of FIGHTERS) {
      console.log('4. fighter:', id);
      await page.selectOption('select[aria-label="Select preview fighter"]', id, { timeout: 5000 });
      await page.waitForTimeout(450);
      await page.getByRole('button', { name: 'Front', exact: true }).click({ timeout: 5000 });
      await page.waitForTimeout(1650);
      await page.screenshot({ path: `${ARTIFACT_DIR}/p2_after_${id}.png` });

      if (MULTI_ANGLE_FIGHTERS.has(id)) {
        await page.getByRole('button', { name: 'Side', exact: true }).click({ timeout: 5000 });
        await page.waitForTimeout(1050);
        await page.screenshot({ path: `${ARTIFACT_DIR}/p2_after_${id}_side.png` });

        await page.getByRole('button', { name: 'Rear', exact: true }).click({ timeout: 5000 });
        await page.waitForTimeout(1050);
        await page.screenshot({ path: `${ARTIFACT_DIR}/p2_after_${id}_rear.png` });
      }
    }

    console.log('5. back to hub');
    await page.getByRole('button', { name: /Back/i }).first().click({ timeout: 5000 });
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /1v1 vs CPU/i }).first().click({ timeout: 5000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${ARTIFACT_DIR}/p2_after_select.png` });

    console.log('6. start fight');
    await page.getByRole('button', { name: /FIGHT|Start|Clash/i }).last().click({ timeout: 5000 });
    await page.waitForFunction(() => !document.body.innerText.includes('ROUND 1'), { timeout: 18000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${ARTIFACT_DIR}/p2_after_arena_desktop.png` });

    console.log('7. strike & block');
    await page.keyboard.down('d');
    await page.waitForTimeout(650);
    await page.keyboard.up('d');
    await page.keyboard.down('g');
    await page.waitForTimeout(220);
    await page.screenshot({ path: `${ARTIFACT_DIR}/p2_after_arena_strike.png` });
    await page.keyboard.up('g');
    await page.waitForTimeout(400);

    await page.keyboard.down('s');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${ARTIFACT_DIR}/p2_after_arena_block.png` });
    await page.keyboard.up('s');

    await context.close();

    console.log('8. mobile arena');
    const mContext = await browser.newContext({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    });
    const mPage = await mContext.newPage();
    mPage.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`mobile:${msg.text()}`);
    });
    mPage.on('pageerror', (err) => {
      pageErrors.push(`mobile:${err.message}`);
    });
    mPage.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        failedRequests.push(`mobile:${res.status()} ${res.url()}`);
      }
    });

    await mPage.goto('http://127.0.0.1:3000', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await mPage.waitForTimeout(700);
    await mPage.keyboard.press('Enter');
    await mPage.waitForTimeout(500);
    await mPage.getByRole('button', { name: /1v1 vs CPU/i }).first().click({ timeout: 5000 });
    await mPage.waitForTimeout(800);
    await mPage.getByRole('button', { name: /FIGHT|Start|Clash/i }).last().click({ timeout: 5000 });
    await mPage.waitForFunction(() => !document.body.innerText.includes('ROUND 1'), { timeout: 18000 });
    await mPage.waitForTimeout(700);
    await mPage.screenshot({ path: `${ARTIFACT_DIR}/p2_after_arena_mobile.png` });
    await mContext.close();

    console.log('CONSOLE_ERRORS:', JSON.stringify(consoleErrors));
    console.log('PAGE_ERRORS:', JSON.stringify(pageErrors));
    console.log('FAILED_REQUESTS:', JSON.stringify(failedRequests));
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
