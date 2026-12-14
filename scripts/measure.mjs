import { chromium } from '@playwright/test';

const origin = process.env.OURO_URL ?? 'http://127.0.0.1:4173';
const executablePath = process.env.PW_CHROMIUM_EXECUTABLE;
const configurations = [
  {name:'desktop',viewport:{width:1280,height:800}},
  {name:'phone-emulated',viewport:{width:360,height:640},isMobile:true,hasTouch:true}
];
const browser = await chromium.launch({executablePath,headless:process.env.OURO_HEADED !== '1'});
try {
  for (const {name,...configuration} of configurations) {
    const context = await browser.newContext(configuration);
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      if (process.env.OURO_THROTTLE === '1') {
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:500000,uploadThroughput:125000});
      }
      const loadSnapshot = () => page.evaluate(() => ({
        elapsedMs: Math.round(performance.now()),
        firstContentfulPaintMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0),
        transferredBytes: performance.getEntriesByType('resource').reduce((sum, resource) => sum + (resource.transferSize ?? 0),0)
      }));
      await page.goto(origin,{waitUntil:'domcontentloaded'});
      const startButton = page.locator('#menu-start');
      await startButton.waitFor({timeout:25000});
      const menu = await loadSnapshot();
      const startBoard = performance.now();
      await startButton.click();
      await page.locator('#game[data-ready=true]').waitFor({timeout:25000});
      await page.locator('#roll:enabled').waitFor({timeout:10000});
      const board = await loadSnapshot();
      const initial = {
        menuReadyMs:menu.elapsedMs,
        firstContentfulPaintMs:menu.firstContentfulPaintMs,
        menuResourceBytes:menu.transferredBytes,
        boardReadyMs:board.elapsedMs,
        startToBoardMs:Math.round(performance.now()-startBoard),
        boardResourceBytes:board.transferredBytes
      };
      await page.locator('#roll').click();
      const measured = page.evaluate(async () => {
        const frames = [];
        const start = performance.now();
        let prior = await new Promise(requestAnimationFrame);
        while (performance.now() - start < 1800) {
          const next = await new Promise(requestAnimationFrame);
          frames.push(next-prior);
          prior = next;
        }
        frames.sort((a,b) => a-b);
        const percentile = p => Math.round(frames[Math.floor(p*(frames.length-1))] * 10) / 10;
        return {frames:frames.length,medianFrameMs:percentile(.5),p95FrameMs:percentile(.95)};
      });
      const startRoll = performance.now();
      await page.locator('#keep').click();
      await page.locator('#action[data-phase=board] #roll').waitFor({timeout:20000});
      const rollMs = Math.round(performance.now() - startRoll);
      console.log(JSON.stringify({device:name,throttled:process.env.OURO_THROTTLE === '1',...initial,...await measured,rollAnimationAndAutomationMs:rollMs,total:await page.locator('#total').textContent(),errors}));
      if (errors.length) process.exitCode = 1;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
