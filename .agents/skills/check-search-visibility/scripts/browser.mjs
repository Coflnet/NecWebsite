import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const providers = {
  google: {
    home: 'https://www.google.com/',
    input: 'textarea[name=q], input[name=q]',
    results: '#search a:has(h3:visible)',
  },
  perplexity: {
    home: 'https://www.perplexity.ai/',
    input: '[role=textbox][contenteditable=true], textarea',
    results: 'main .prose',
  },
};

export function launchBrowser() {
  // Keep the disposable browser profile off the workstation's memory-backed /tmp.
  if (tmpdir() === '/tmp') {
    process.env.TMPDIR = join(homedir(), '.cache', 'search-visibility');
    mkdirSync(process.env.TMPDIR, { recursive: true });
  }
  return chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    headless: false,
    chromiumSandbox: true,
  });
}

// Let the user handle verification in this window. Never submit the question twice.
async function waitForVisible(locator, description) {
  try {
    await locator.first().waitFor({ timeout: 10000 });
  } catch (error) {
    if (error.name !== 'TimeoutError') throw error;
    console.error(`Waiting for ${description}. Check the visible window for verification or consent (90 seconds).`);
    await locator.first().waitFor({ timeout: 90000 });
  }
}

async function links(locator) {
  return locator.evaluateAll(anchors => anchors.map(a => {
    const title = (a.querySelector('h3') ?? a).innerText.trim();
    const url = new URL(a.href);
    // Opaque Google redirects can carry per-session parameters.
    if (url.origin === 'https://www.google.com' && ['/goto', '/url'].includes(url.pathname)) {
      const destination = url.searchParams.get('url') || url.searchParams.get('q');
      if (/^https?:\/\//i.test(destination)) return { title, url: destination };
      return { title, url: null, displayed: a.querySelector('cite')?.innerText };
    }
    return { title, url: url.href };
  }));
}

async function readGoogle(page) {
  const root = page.locator('#main, main, #search').first();
  // The overview can still be rendering after the first web links are visible.
  const pending = root.getByText(/^(thinking|searching|Denkprozess läuft|Ich denke noch etwas länger nach)[.…]*$/i);
  const overviewPending = await pending.first().waitFor({ state: 'hidden', timeout: 15000 })
    .then(() => false, () => true);
  return {
    displayedQuery: await page.locator(providers.google.input).first().inputValue(),
    overviewPending,
    renderedText: await root.innerText(),
    // These are candidates. Check groups, ads and summaries before assigning positions.
    headings: await links(page.locator(providers.google.results)),
  };
}

async function readPerplexity(page, answer) {
  // A response can appear while it is still streaming.
  let previous;
  let stable = 0;
  for (let i = 0; i < 90; i++) {
    const prose = (await answer.allInnerTexts()).join('\n').trim();
    const stop = page.getByRole('button', { name: /^(stop|stop generating|anhalten|stoppen)$/i });
    stable = prose && prose === previous && !await stop.first().isVisible() ? stable + 1 : 0;
    if (stable >= 3) {
      if (/^(please )?(sign up|log in|sign in) (and repeat|to continue|to ask|to get)|^(you('ve| have) reached (your|the) .*limit|too many requests)/i.test(prose)) {
        throw new Error('Perplexity requires an account or has reached a usage limit.');
      }
      const inlineLinks = await links(answer.locator('a[href]:visible'));
      return { answer: prose, inlineLinks };
    }
    previous = prose;
    await delay(1000);
  }
  throw new Error('The answer did not finish.');
}

export async function collect(page, provider, question) {
  const config = providers[provider];
  const observation = { provider, question, date: new Date().toISOString(), submitted: false };
  page.setDefaultTimeout(10000);
  try {
    await page.goto(config.home, { waitUntil: 'domcontentloaded', timeout: 30000 });
    observation.locale = await page.evaluate(() => navigator.language);
    const input = page.locator(config.input).filter({ visible: true }).first();
    await waitForVisible(input, 'the question box');
    const decline = page.getByRole('button', {
      name: /^(Alle ablehnen|Reject all|Only necessary|Nur notwendige)$/i,
    }).first();
    await decline.click({ timeout: 3000 }).catch(error => {
      if (error.name !== 'TimeoutError') throw error;
    });
    await input.fill(question);
    await input.press('Enter');
    observation.submitted = true;

    const result = page.locator(config.results).filter({ visible: true });
    await waitForVisible(result, 'results');
    const evidence = provider === 'google' ? await readGoogle(page) : await readPerplexity(page, result);
    return { ...observation, status: 'review', ...evidence };
  } catch (error) {
    const blocked = page.url().includes('/sorry/') ||
      await page.getByText(/unusual traffic|ungewöhnlichen Datenverkehr|verify you are human/i).first().isVisible().catch(() => false);
    return { ...observation, status: 'unavailable', reason: blocked ? 'Verification required' : error.message.split('\n')[0] };
  }
}

async function main([provider, question, ...extra]) {
  if (!Object.hasOwn(providers, provider) || !question?.trim() || extra.length) {
    throw new Error('Usage: browser.mjs <google|perplexity> "exact question"');
  }
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ viewport: null });
    const result = await collect(page, provider, question);
    console.log(JSON.stringify(result, null, 2));
    if (result.status === 'unavailable') process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
