// Career Path: loads each sport, plays a full game, checks clue unlocks, persistence, daily determinism, archive and the share image.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'); const outDir = process.argv[2] || path.join(require('os').tmpdir(), 'career-shots'); fs.mkdirSync(outDir, { recursive: true });
let failed = 0; const check = (n, ok, d = '') => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? ' — ' + d : '')); };
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SEED = { mlb: 1101, nfl: 2303, nba: 3707 };
function answer(d, key, n) { const L = d.pool.length, a = [...Array(L).keys()], r = mulberry(SEED[key]); for (let i = L - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return d.pool[a[(n - 1) % L]]; }
const server = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); s.end(); } else { s.writeHead(200, { 'content-type': f.endsWith('.json') ? 'application/json' : 'text/html' }); s.end(b); } }); });
(async () => {
  await new Promise(r => server.listen(0, r)); const base = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch();
  for (const key of ['mlb', 'nfl', 'nba']) {
    const d = JSON.parse(fs.readFileSync(path.join(root, 'data/career/' + key + '.json'), 'utf8'));
    const ctx = await browser.newContext({ viewport: { width: 420, height: 900 } }); await ctx.route(/fonts\.g|supabase\.co/, r => r.abort());
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({ time: new Date('2026-11-24T12:00:00-08:00') }); // puzzle #2
    await page.goto(base + 'career.html?sport=' + key); await page.waitForSelector('#career li');
    const ans = answer(d, key, 2), name = d.n[ans.i];
    check(`[${key}] every puzzle has at least 3 stops`, d.pool.every(p => p.s.length >= 3 && p.s.length <= 12));
    check(`[${key}] career rows match the answer's stints`, (await page.locator('#career li').count()) === ans.s.length, ans.s.length + ' stops');
    check(`[${key}] name and years are hidden at the start`, !(await page.textContent('body')).includes(name) && (await page.locator('.yr.hid').count()) === ans.s.length);
    // three wrong guesses unlock clues one by one
    const wrong = d.pool.filter(p => p.i !== ans.i).slice(0, 3).map(p => d.n[p.i]);
    for (let k = 0; k < 3; k++) {
      await page.fill('#q', wrong[k]); await page.locator('#sugg li', { hasText: wrong[k] }).first().click();
      await page.waitForFunction(n => document.querySelectorAll('#glist li').length === n, k + 1);
    }
    check(`[${key}] 3 misses unlock years, seasons and name length`, (await page.locator('.yr.hid').count()) === 0 && (await page.textContent('#clues')).includes('Debut') && (await page.textContent('#mask')).includes('_'));
    check(`[${key}] answer still hidden after 3 misses`, !(await page.textContent('body')).includes(name));
    await page.reload(); await page.waitForSelector('#career li');
    check(`[${key}] progress survives a reload`, (await page.locator('#glist li').count()) === 3);
    // duplicate guess is not accepted twice
    await page.fill('#q', wrong[0]); check(`[${key}] an already-guessed player is not offered again`, (await page.locator('#sugg li', { hasText: wrong[0] }).count()) === 0);
    await page.fill('#q', name); await page.locator('#sugg li', { hasText: name }).first().click();
    await page.waitForSelector('#result:not([hidden])');
    check(`[${key}] correct guess wins in 4`, (await page.textContent('#rh')).includes('4 guesses') && (await page.textContent('#ra')).startsWith(name.split(' ')[0]));
    await page.screenshot({ path: path.join(outDir, key + '-won.png'), fullPage: true });
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bImg')]);
    const out = path.join(outDir, key + '-share.png'); await dl.saveAs(out); const buf = fs.readFileSync(out);
    check(`[${key}] share image is a 1080x1080 PNG`, buf.readUInt32BE(16) === 1080 && buf.readUInt32BE(20) === 1080 && buf.length > 15000, buf.length + ' bytes');
    // next day: a different player, the old day is marked and shows the finished view
    await page.clock.setSystemTime(new Date('2026-11-25T12:00:00-08:00')); await page.reload(); await page.waitForSelector('#career li');
    const ans3 = answer(d, key, 3);
    check(`[${key}] next day has a different puzzle`, ans3.i !== ans.i && (await page.locator('#career li').count()) === ans3.s.length);
    const opt = await page.locator('#day option[value="2026-11-24"]').textContent();
    check(`[${key}] menu marks the played day`, /✓ 4\/6/.test(opt), opt);
    await page.selectOption('#day', '2026-11-24'); await page.waitForSelector('#result:not([hidden])');
    check(`[${key}] played day is final (no guess box, answer shown)`, !(await page.locator('#play').isVisible()) && (await page.textContent('#ra')).startsWith(name.split(' ')[0]));
    // lose a day: six misses
    await page.selectOption('#day', '2026-11-25');
    const bad = d.pool.filter(p => p.i !== ans3.i).slice(10, 16).map(p => d.n[p.i]);
    for (let k = 0; k < 6; k++) { await page.fill('#q', bad[k]); await page.locator('#sugg li', { hasText: bad[k] }).first().click(); await page.waitForFunction(n => document.querySelectorAll('#glist li').length === n, k + 1); }
    check(`[${key}] six misses ends the game and reveals the answer`, (await page.textContent('#rh')).includes('Not this time') && (await page.textContent('#ra')).startsWith(d.n[ans3.i].split(' ')[0]));
    check(`[${key}] no JS errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close(); console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
