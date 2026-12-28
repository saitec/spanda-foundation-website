// Opens the site the way visitors do and fails with one plain sentence per problem.
// Run: npm run check
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const site = path.join(__dirname, '../../apps/web/dist');
const one = path.join(__dirname, '../../apps/web/dist/spanda.html');
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' };
const problems = [];
const fail = (ok, words) => ok || problems.push(words);

// Served under a sub-path, because that is where GitHub Pages would put it.
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split('?')[0]).replace(/^\/spanda\//, '') || 'index.html';
  const file = path.join(site, name);
  if (!req.url.startsWith('/spanda/') || !file.startsWith(site) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'text/plain' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((done) => server.listen(0, done));
  const url = `http://localhost:${server.address().port}/spanda/`;
  const gl = ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ args: gl });
  const blind = await chromium.launch({ args: ['--disable-gpu', '--disable-3d-apis'] });

  const open = async (name, address, options, b = browser) => {
    const page = await b.newPage(options);
    page.on('pageerror', (e) => fail(false, `${name}: the page threw "${e.message}"`));
    page.on('response', (r) => r.status() >= 400 && fail(false, `${name}: ${r.url()} is missing`));
    await page.goto(address);
    await page.waitForSelector('.look__hit', { timeout: 15000 }).catch(() => fail(false, `${name}: the lookbook never started`));
    return page;
  };
  const pressed = (page) => page.evaluate(() => [...document.querySelectorAll('.look__hit')].map((b) => b.getAttribute('aria-pressed') === 'true'));

  const widths = [360, 390, 768, 1024, 1440, 1920].map(async (width) => {
    const page = await open(`${width}px`, url, { viewport: { width, height: 860 } });
    const found = await page.evaluate(() => {
      const wide = document.documentElement.scrollWidth - innerWidth;
      const small = [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 15).map((e) => e.textContent.trim().slice(0, 30));
      const spill = [...document.querySelectorAll('.look__card')].filter((c) => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent);
      const dead = [...document.querySelectorAll('a[href^="#"]')].filter((a) => !document.querySelector(a.getAttribute('href'))).map((a) => a.textContent);
      const noAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).length;
      return { wide, small, spill, dead, noAlt };
    });
    fail(found.wide <= 0, `${width}px: the page scrolls sideways by ${found.wide}px`);
    fail(!found.small.length, `${width}px: text under 15px: ${found.small.join(' | ')}`);
    fail(!found.spill.length, `${width}px: words do not fit their card: ${found.spill.join(' | ')}`);
    fail(!found.dead.length, `${width}px: links to nowhere: ${found.dead.join(' | ')}`);
    fail(!found.noAlt, `${width}px: ${found.noAlt} pictures have no alt text`);
    await page.close();
  });

  const keyboard = async () => {
    const page = await open('keyboard', url, { viewport: { width: 1280, height: 860 } });
    await page.locator('.lookbook .link').focus();
    await page.keyboard.press('Tab');
    fail((await pressed(page))[0], 'keyboard: Tab does not open the first card');
    await page.keyboard.press('Tab');
    const now = await pressed(page);
    fail(!now[0] && now[1], 'keyboard: the next Tab does not move on to the next card');
    await page.keyboard.press('Enter');
    fail(!(await pressed(page))[1], 'keyboard: Enter does not close the card');
  };
  const touch = async () => {
    const page = await open('touch', url, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await page.locator('.look').nth(3).tap();
    fail((await pressed(page)).join() === 'false,false,false,true,false,false', 'touch: a tap does not open just that card');
    await page.locator('.look').nth(3).tap();
    fail(!(await pressed(page))[3], 'touch: a second tap does not close it');
  };
  const toys = async () => {
    const page = await open('toys', url, { viewport: { width: 1280, height: 860 } });
    await page.locator('.years').scrollIntoViewIfNeeded();
    await page.locator('.years__range').focus();
    await page.keyboard.press('Home');
    fail((await page.locator('.years__say').innerText()).includes('35'), 'years: the first year does not say when perimenopause can start');
    await page.keyboard.press('End');
    fail((await page.locator('.years__age').textContent()) === '80', 'years: the End key does not reach 80');
    const petals = page.locator('.petal');
    await page.evaluate(() => scrollTo({ top: document.querySelector('.questions').getBoundingClientRect().top + scrollY, behavior: 'instant' }));
    await page.waitForTimeout(900);
    const low = await page.locator('.questions__list li:visible a').evaluate((a) => a.getBoundingClientRect().bottom - innerHeight);
    fail(low <= 0, `flower: the question is ${Math.round(low)}px below the screen while you pick a petal`);
    fail((await petals.count()) === 9, 'flower: there should be nine petals');
    for (let i = 0; i < 9; i++) {
      await petals.nth(i).focus();
      await page.keyboard.press('Enter');
      const now = await page.locator('.questions__list li:visible').allInnerTexts();
      fail(now.length === 1 && now[0].startsWith(await petals.nth(i).getAttribute('aria-label')), `flower: petal ${i + 1} shows the wrong question`);
    }
  };
  // Scroll the whole way: nothing may stay hidden behind an animation.
  const scrolled = [390, 1440].map(async (width) => {
    const page = await open(`scroll ${width}`, url, { viewport: { width, height: 860 } });
    const end = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < end; y += 500) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y);
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(1800);
    const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-rise], .w, .promise__line > *')].filter((e) => getComputedStyle(e).opacity < 0.99).map((e) => e.textContent.trim().slice(0, 40)));
    fail(!hidden.length, `scroll ${width}: still hidden at the end: ${hidden.join(' | ')}`);
  });
  const still = async () => {
    const page = await open('less motion', url, { viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
    await page.waitForTimeout(500);
    fail((await pressed(page)).join() === 'false,true,false,false,false,false', 'less motion: only the 46 card should be open at once');
    fail(await page.evaluate(() => !document.documentElement.classList.contains('moving') && [...document.querySelectorAll('[data-rise], .w')].every((e) => getComputedStyle(e).opacity === '1')), 'less motion: something is waiting for an animation');
  };
  const noWebgl = async () => {
    const page = await open('no WebGL', url, { viewport: { width: 1280, height: 860 } }, blind);
    fail((await page.locator('canvas').count()) === 0, 'no WebGL: this browser drew a canvas, so the test proves nothing');
    await page.locator('.look').first().hover();
    await page.waitForTimeout(700);
    const clip = await page.locator('.look__card').first().evaluate((c) => getComputedStyle(c).clipPath);
    fail(/^inset\(0(px|%)?\)$/.test(clip), `no WebGL: the card stays hidden (${clip})`);
  };
  const noScript = async () => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto(url);
    fail(await page.getByText('Around the age women in India reach menopause.').count(), 'no script: the facts are not in the page');
  };
  const oneFile = async () => {
    const page = await open('one file', `file://${one}`, { viewport: { width: 1280, height: 860 } });
    fail((await page.locator('canvas').count()) === 6, 'one file: the effect is not drawing');
    const outside = await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => !r.name.startsWith('data:')).map((r) => r.name));
    fail(!outside.length, `one file: it still loads ${outside.join(', ')}`);
  };
  const after = async () => {
    const page = await browser.newPage();
    await page.clock.install({ time: new Date('2027-02-01T00:00:00Z') });
    await page.goto(url);
    await page.waitForFunction(() => document.documentElement.classList.contains('js'));
    fail(!(await page.getByText('Register for free').count()), 'after the conference: the page still asks people to register');
  };
  await Promise.all([...widths, ...scrolled, keyboard(), touch(), toys(), still(), noWebgl(), noScript(), oneFile(), after()]);

  const first = ['index.html', 'css/site.css', 'js/gsap.min.js', 'js/main.js', 'js/shadow.js', 'js/reach.js', 'js/motion.js', 'js/scenes.js', 'fonts/Manrope.woff2', 'fonts/EBGaramond-Italic.woff2', ...fs.readdirSync(path.join(site, 'img')).filter((f) => f.startsWith('look-')).map((f) => `img/${f}`)];
  const kb = Math.round(first.reduce((sum, f) => sum + fs.statSync(path.join(site, f)).size, 0) / 1024);
  fail(kb < 750, `weight: the opening is ${kb} KB, over the 750 KB limit`);
  const words = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  fail(!/\u2014/.test(words), 'words: there is an em dash');

  await Promise.all([browser.close(), blind.close()]);
  server.close();
  problems.forEach((p) => console.log(`FAIL  ${p}`));
  console.log(problems.length ? `${problems.length} to fix` : `All good. The opening weighs ${kb} KB.`);
  process.exit(problems.length ? 1 : 0);
})();
