// Run explicitly with npm run test:visibility:browser on a graphical desktop.
// All requests are intercepted so these tests never submit a live search.
import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { collect, launchBrowser } from '../.agents/skills/check-search-visibility/scripts/browser.mjs';

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => browser?.close());

const question = 'Where is "C++" & 50% #1? Größe + %2B';

async function observe(t, provider, response) {
  const page = await browser.newPage();
  t.after(() => page.close());
  const input = provider === 'google'
    ? '<textarea name="q"></textarea>'
    : '<div role="textbox" contenteditable="true"></div>';
  await page.route('**/*', route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: `<button onclick="this.remove()">Only necessary</button>
      ${input}
      <main></main>
      <script>
        const box = document.querySelector('textarea, [role=textbox]');
        window.submissions = [];
        box.onkeydown = event => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          window.submissions.push(box.value ?? box.innerText);
          const main = document.querySelector('main');
          main.innerHTML = ${JSON.stringify(response)};
        };
      </script>`,
  }));
  const result = await collect(page, provider, question);
  assert.deepEqual(await page.evaluate(() => window.submissions), [question]);
  return result;
}

test('Google preserves the query, visible heading order and context for review', async t => {
  const result = await observe(t, 'google', `
    <aside>Sponsored</aside>
    <div id="search">
      <a href="https://first.example/"><h3>First</h3></a>
      <a href="https://hidden.example/" hidden><h3>Hidden</h3></a>
      <a href="/url?q=https%3A%2F%2Fsecond.example%2F"><h3>Second</h3></a>
      <a href="/goto?url=opaque"><h3>Third</h3><cite>example.org › ...</cite></a>
    </div>`);
  assert.equal(result.status, 'review');
  assert.equal(result.displayedQuery, question);
  assert.match(result.renderedText, /Sponsored/);
  assert.deepEqual(result.headings, [
    { title: 'First', url: 'https://first.example/' },
    { title: 'Second', url: 'https://second.example/' },
    { title: 'Third', url: null, displayed: 'example.org › ...' },
  ]);
});

test('Perplexity captures answer text and links separately from suggested questions', async t => {
  const result = await observe(t, 'perplexity', `
    <div class="prose">Try <a href="https://source.example/">this guide</a>.</div>
    <a href="https://more.example/">Ask a follow-up</a>`);
  assert.equal(result.status, 'review');
  assert.equal(result.answer, 'Try this guide.');
  assert.deepEqual(result.inlineLinks, [{ title: 'this guide', url: 'https://source.example/' }]);
});

test('a sign-up request inside the answer area is unavailable', async t => {
  const result = await observe(t, 'perplexity', '<div class="prose">Sign up and repeat your request.</div>');
  assert.equal(result.status, 'unavailable');
  assert.equal(result.submitted, true);
  assert.equal(result.answer, undefined);
});
