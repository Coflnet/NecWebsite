import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { build } from 'astro';

const outDir = await mkdtemp(path.join(tmpdir(), 'november-guides-'));
before(() => build({ outDir, logLevel: 'silent' }));
after(() => rm(outDir, { recursive: true, force: true }));

const page = (slug) => readFile(path.join(outDir, `${slug}.html`), 'utf8');
const report = 'hypixel-skyblock-0-27-3-update';

test('the guide total excludes archives and the month links and timeline include November', async () => {
  const index = await page('guides');
  const cards = index.match(/<article class="article-card">/g);
  assert.equal(Number(index.match(/<h1>(\d+) /)[1]), cards.length);
  const months = [...index.matchAll(/href="\/guides\/(october|november|december)-2026"/g)];
  const order = ['october', 'november', 'december'];
  assert.deepEqual(months.map((match) => match[1]), [...order, ...order]);
  assert.ok(index.includes(`href="/guides/${report}"`));
});

test('November links both neighbouring months and both reports', async () => {
  const october = await page('guides/october-2026');
  const november = await page('guides/november-2026');
  const december = await page('guides/december-2026');
  assert.ok(october.includes('href="/guides/september-2026">Previous month · September 2026</a>'));
  assert.ok(october.includes('href="/guides/november-2026">Next month · November 2026</a>'));
  assert.ok(november.includes('href="/guides/october-2026">Previous month · October 2026</a>'));
  assert.ok(november.includes('href="/guides/december-2026">Next month · December 2026</a>'));
  assert.ok(december.includes('href="/guides/november-2026">Previous month · November 2026</a>'));
  assert.ok(november.includes('href="/guides/money-making-methods-ranked"'));
  assert.ok(november.includes(`href="/guides/${report}"`));
});

test('the November rankings flag both patches and the affected mining and fishing ranks', async () => {
  const rankings = await page('guides/money-making-methods-ranked');
  assert.ok(rankings.includes('"datePublished":"2026-11-16","dateModified":"2026-12-12"'));
  const notice = rankings.match(/<div class="note">([\s\S]*?)<\/div>/)[1];
  assert.ok(notice.includes('November 17'));
  assert.ok(notice.includes(`href="/guides/${report}"`));
  assert.ok(notice.includes('href="/guides/hypixel-skyblock-0-28-0-update"'));
  for (const change of ['December 8', 'Tier V Sven', 'Flint Mining (rank 6)', 'Mithril Mining (rank 15)', 'Water Fishing (rank 12)']) {
    assert.ok(notice.includes(change), change);
  }
});

test('the December publication distinguishes November quotes from the 0.28.0 market', async () => {
  const article = await page(`guides/${report}`);
  assert.ok(article.includes(`<img src="/static/guides/${report}.webp"`));
  assert.ok(article.includes('"datePublished":"2026-12-12","dateModified":"2026-12-12"'));
  for (const slug of ['guides', 'guides/november-2026']) {
    const listing = await page(slug);
    assert.match(listing, /2026-12-12 • Market Watch<\/span>\s*<h[23]><a href="\/guides\/hypixel-skyblock-0-27-3-update"/);
  }
  const warning = article.match(/<div class="note warning">([\s\S]*?)<\/div>/)[1];
  assert.match(warning, /November 16–20, 2026.*December 8.*Tier V Sven.*Wolf Slayer/s);
  assert.match(warning, /median instant-sell.*Wolf Tooth.*50\.1%.*December 7.*December 9/s);
  assert.ok(warning.includes('href="/market-updates/0-28-0#what-shifted"'));
  assert.ok((await page('market-updates/0-28-0')).includes('id="what-shifted"'));
});

test('the report shows net sale proceeds and links the relevant price and refund evidence', async () => {
  const article = await page(`guides/${report}`);
  assert.equal(article.match(/6,103 coins/g).length, 2);
  assert.match(article, /61\.8 coins per slice.*6,103 coins.*1\.25% instant-sell tax.*8,000 coins.*1,897 more/);
  assert.match(article, /Where it goes wrong.*When it stops working.*Read next/s);
  assert.match(article, /refund arrives on login.*SkyBlock XP.*Jacobus#Dialogue.*Jacobus#History/);
  const intro = article.split('<h2')[0];
  assert.ok(intro.includes('href="https://sky.coflnet.com/item/WOLF_TOOTH">Wolf Teeth</a>'));
  assert.ok(intro.includes('href="https://sky.coflnet.com/item/ENCHANTED_MELON">Enchanted Melon Slices</a>'));
});
