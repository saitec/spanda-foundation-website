// Takes the pictures in docs/screens from the one-file build, scrolling as a person would.
// Run: npm run screens
const { chromium } = require('playwright');
const path = require('path');
const out = (n) => path.join(__dirname, '../../docs/screens', n + '.jpg');
// Name, section, and how far through it to stop (0 its top, 1 its end), or 'mid' to centre it.
const stops = [
  ['01-opening', '.top', 0], ['02-pulse', '.between--pulse', 'mid'], ['03-window', '.promise', 0.06], ['04-promise', '.promise', 1],
  ['05-began', '.say', 'mid'], ['06-quote', '.quote', 'mid'], ['07-years', '.years', 0.62], ['08-work', '.work__title', 'mid'],
  ['09-policy', '.panel:nth-of-type(1)', 'sheet'], ['10-research', '.panel:nth-of-type(2)', 'sheet'], ['11-people', '.panel:nth-of-type(3)', 'sheet'], ['12-share', '.panel:nth-of-type(4)', 'sheet'],
  ['13-podcast', '.podcast', 0], ['14-braid', '.between--braid', 'mid'], ['15-questions', '.questions', 'mid'], ['16-ruthu-taare', '.ruthu', 0.5],
  ['17-moons', '.between--moons', 'mid'], ['18-conference', '.conference', 'mid'], ['19-sources', '.sources', 'mid'], ['20-foot', '.foot', 1],
];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const url = 'file://' + path.join(__dirname, '../../apps/web/dist/spanda.html');
  const take = async (kind, options, part) => {
    const p = await b.newPage({ deviceScaleFactor: 2, ...options });
    p.on('pageerror', (e) => console.log(kind, e.message));
    await p.goto(url);
    await p.waitForTimeout(part.some(([n]) => n === '01-opening') ? 6000 : 1500);
    for (const [name, q, stop] of part) {
      await p.evaluate(([q, stop]) => {
        const el = document.querySelector(q);
        let y = 0;
        for (let e = el; e; e = e.offsetParent) y += e.offsetTop;
        if (stop === 'sheet') { // sheets stick, so work out where each one lands
          const all = [...document.querySelectorAll('.panel')];
          const title = document.querySelector('.work__title').getBoundingClientRect();
          y = scrollY + title.bottom + all.slice(0, all.indexOf(el)).reduce((s, e) => s + e.offsetHeight, 0) - all.indexOf(el) * parseFloat(getComputedStyle(all[1]).marginTop) * -1;
        } else if (stop === 'mid') y += (el.offsetHeight - innerHeight) / 2;
        else y += (el.offsetHeight - innerHeight) * stop;
        scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      }, [q, stop]);
      await p.waitForTimeout(1700);
      await p.screenshot({ path: out(kind + name), type: 'jpeg', quality: 84 });
    }
    await p.close();
  };
  const share = async () => {
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.goto(url);
    await p.waitForTimeout(6000);
    await p.screenshot({ path: path.join(__dirname, '../../apps/web/site/img/share.jpg'), type: 'jpeg', quality: 86 });
  };
  const laptop = { viewport: { width: 1440, height: 900 } };
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const half = [stops.slice(0, 10), stops.slice(10)];
  await Promise.all([...half.map((h) => take('', laptop, h)), ...half.map((h) => take('phone-', phone, h)), share()]);
  await b.close();
})();
