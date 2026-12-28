// Films the site being used, frame by frame, so the motion is smooth on any machine.
// Writes docs/film/laptop.mp4, phone.mp4 and opening.gif. Needs ffmpeg. Run: npm run film
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '../..');
const out = path.join(root, 'docs/film');
const FPS = 25;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const film = async (name, options, act) => {
    const dir = path.join(root, '.film', name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage(options);
    await p.clock.install({ time: new Date('2026-12-28T09:00:00Z') });
    await p.goto('file://' + path.join(root, 'apps/web/dist/spanda.html'));
    await p.clock.pauseAt(new Date('2026-12-28T09:00:01Z')).catch(() => {});
    for (let i = 0; i < 40 && !(await p.locator('.look__hit').count()); i++) await p.waitForTimeout(100);
    await p.evaluate(() => {
      const dot = document.createElement('div');
      dot.id = 'dot';
      dot.style.cssText = 'position:fixed;left:-60px;top:0;width:22px;height:22px;margin:-11px;border-radius:50%;background:#f2f1de;border:2px solid #4a1c12;z-index:99;pointer-events:none';
      document.body.append(dot);
    });
    let n = 0;
    const frame = async () => {
      await p.clock.runFor(1000 / FPS);
      await p.screenshot({ path: path.join(dir, `${String(n++).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 90 });
    };
    const wait = async (s) => { for (let i = 0; i < s * FPS; i++) await frame(); };
    let at = [-40, 400];
    const to = async (x, y, s) => {
      const from = at;
      const steps = Math.round(s * FPS);
      for (let i = 1; i <= steps; i++) {
        const e = 0.5 - Math.cos((Math.PI * i) / steps) / 2;
        at = [from[0] + (x - from[0]) * e, from[1] + (y - from[1]) * e];
        await p.evaluate(([x, y]) => { const d = document.getElementById('dot').style; d.left = x + 'px'; d.top = y + 'px'; }, at);
        await p.mouse.move(...at);
        await frame();
      }
    };
    const scroll = async (selector, s, block = 'start') => {
      const [a, z] = await p.evaluate(([q, block]) => {
        const r = document.querySelector(q).getBoundingClientRect();
        return [scrollY, scrollY + r.top - (block === 'center' ? (innerHeight - r.height) / 2 : block === 'end' ? innerHeight - r.height : 0)];
      }, [selector, block]);
      const steps = Math.round(s * FPS);
      for (let i = 1; i <= steps; i++) {
        const e = 0.5 - Math.cos((Math.PI * i) / steps) / 2;
        await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), a + (z - a) * e);
        await frame();
      }
    };
    const by = async (distance, s) => {
      const steps = Math.round(s * FPS);
      for (let i = 0; i < steps; i++) { await p.evaluate((d) => scrollBy({ top: d, behavior: 'instant' }), distance / steps); await frame(); }
    };
    const middle = async (selector, i = 0) => {
      const r = await p.locator(selector).nth(i).boundingBox();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };
    const tap = async (selector, i) => {
      const [x, y] = await middle(selector, i);
      await p.touchscreen.tap(x, y);
    };
    await act({ wait, by, to, scroll, middle, tap });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-movflags', '+faststart', path.join(out, `${name}.mp4`)]);
    console.log(name, (n / FPS).toFixed(1) + 's');
  };
  await Promise.all([
    film('opening', { viewport: { width: 1280, height: 800 } }, async (f) => {
      await f.wait(3.4);
      for (const i of [0, 3, 4, 5]) { await f.to(...(await f.middle('.look', i)), 0.6); await f.wait(0.9); }
      await f.to(500, 420, 0.5);
      await f.wait(0.9);
    }),
    film('laptop', { viewport: { width: 1280, height: 800 } }, async (f) => {
      await f.wait(3);
      for (const i of [3, 5]) { await f.to(...(await f.middle('.look', i)), 0.5); await f.wait(0.9); }
      await f.to(-40, 440, 0.4);
      await f.scroll('.between--pulse', 1.6, 'center');
      await f.scroll('.promise', 0.9); await f.scroll('.promise', 3, 'end'); await f.wait(0.6);
      await f.scroll('.say', 1.4, 'center'); await f.scroll('.quote', 2.2, 'center'); await f.wait(0.3);
      await f.scroll('.years', 1.4); await f.scroll('.years', 3.4, 'end');
    }),
    film('laptop-2', { viewport: { width: 1280, height: 800 } }, async (f) => {
      await f.scroll('.work__title', 0.1, 'center'); await f.wait(0.6);
      await f.by(3300, 6.5);
      await f.scroll('.podcast', 1.2);
      await f.scroll('.episode--lead', 1, 'center');
      await f.to(...(await f.middle('.cover', 0)), 0.8); await f.wait(1); await f.to(-40, 440, 0.5);
      await f.scroll('.between--braid', 1.8, 'center'); await f.wait(0.4);
      await f.scroll('.questions', 1.4, 'center'); await f.wait(0.4);
      for (const i of [1, 3, 5, 8]) { await f.to(...(await f.middle('.petal', i)), 0.45); await f.wait(0.5); }
      await f.to(-40, 440, 0.4);
      await f.scroll('.ruthu', 1.6); await f.wait(0.7);
      await f.scroll('.between--moons', 1.6, 'center'); await f.wait(0.4);
      await f.scroll('.conference', 1, 'center'); await f.wait(0.8);
      await f.scroll('.foot', 1.4, 'end'); await f.wait(1);
    }),
    film('phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async (f) => {
      await f.wait(3);
      await f.scroll('.looks', 0.7);
      for (const i of [2, 5]) { await f.tap('.look', i); await f.wait(1); }
      await f.scroll('.promise', 1.6); await f.scroll('.promise', 2.4, 'end');
      await f.scroll('.say', 1.4, 'center'); await f.scroll('.quote', 1.8, 'center');
      await f.scroll('.years', 1.2); await f.scroll('.years', 2.6, 'end');
      await f.by(4300, 5.5);
      await f.scroll('.questions', 2.4, 'center'); await f.tap('.petal', 3); await f.wait(0.9);
      await f.scroll('.ruthu', 1.4); await f.scroll('.conference', 2.2, 'center'); await f.wait(0.8);
    }),
  ]);
  await b.close();
  // The laptop film is made in two halves at once, then joined.
  const list = path.join(root, '.film/list.txt');
  fs.writeFileSync(list, ['laptop', 'laptop-2'].map((n) => `file '${path.join(out, n)}.mp4'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(root, '.film/joined.mp4')]);
  fs.copyFileSync(path.join(root, '.film/joined.mp4'), path.join(out, 'laptop.mp4'));
  fs.rmSync(path.join(out, 'laptop-2.mp4'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(out, 'opening.mp4'), '-vf', 'fps=14,scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', path.join(out, 'opening.gif')]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '6.5', '-t', '17', '-i', path.join(out, 'laptop.mp4'), '-vf', 'fps=10,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=5', path.join(out, 'scrolling.gif')]);
  fs.rmSync(path.join(root, '.film'), { recursive: true, force: true });
})();
