import assert from 'node:assert/strict';
import test from 'node:test';
import { score, searchUrls } from '../.agents/skills/check-search-visibility/scripts/visibility.mjs';

const target = 'https://notenoughcoins.net/guides';
const aliases = ['NotEnoughCoins', 'NEC'];

test('both search URLs round-trip a literal query exactly once', () => {
  const question = '  site:example.org "C++" & 50% #1? Größe + %2B  ';
  const urls = searchUrls(question);
  for (const engine of ['bing', 'google']) {
    const url = new URL(urls[engine]);
    assert.equal(url.origin + url.pathname, `https://www.${engine}.com/search`);
    assert.deepEqual([...url.searchParams], [['q', question]]);
  }
  assert.throws(() => searchUrls('   '));
});

test('Minecraft and related words do not trigger the NEC acronym', () => {
  const prose = 'Minecraft, necessary, ÉNEC, NEC2, other_NotEnoughCoins';
  assert.deepEqual(score({ target, aliases, prose }).mentionCandidates, []);
  assert.deepEqual(score({ target, aliases, prose: 'NotEnoughCoins (nec).' }).mentionCandidates, aliases);
});

test('brand aliases are literal, including punctuation', () => {
  const aliases = ['Tool+', 'a.b'];
  const prose = 'An axb guide mentions Tool+.';
  assert.deepEqual(score({ target, aliases, prose }).mentionCandidates, ['Tool+']);
});

test('organic positions preserve repeated hits and meaningful URL differences', () => {
  const organic = [
    target + '/first-50m-coins-guide',
    target + '?utm_source=test&gclid=abc#months',
    'https://blog.notenoughcoins.net/guides',
    target + '?page=2',
    target,
  ];
  assert.deepEqual(score({ target, organic }).organic, {
    depth: 5, exactPage: [2, 5], otherOnDomain: [1, 3, 4],
  });
});

test('tracking parameters do not change the encoding of an otherwise matching query', () => {
  const page = target + '?q=first%20coins';
  const organic = [page + '&utm_source=bing', target + '?q=more%20coins'];
  assert.deepEqual(score({ target: page, organic }).organic.exactPage, [1]);
});

test('a provider ignoring a replay site filter cannot supply a position', () => {
  const expectedHost = 'youtube.com';
  const video = 'https://www.youtube.com/watch?v=abc';
  assert.throws(() => score({ target, expectedHost, organic: [video, target] }), /outside/);
  assert.equal(score({ target, expectedHost, organic: [video] }).organic.depth, 1);
});

test('misleading hosts and redirect parameters are external even in a short sample', () => {
  const organic = [
    'https://fakenotenoughcoins.net/guides',
    'https://notenoughcoins.net.example.org/',
    'https://example.org/?next=' + target,
  ];
  assert.deepEqual(score({ target, organic }).organic, {
    depth: 3, exactPage: [], otherOnDomain: [],
  });
});

test('a citation alone supplies neither a prose mention nor an organic position', () => {
  const citations = [target, target + '/a', 'https://example.org/'];
  const result = score({ target, aliases, prose: 'See the linked guides.', citations });
  assert.equal(result.organic, null);
  assert.deepEqual(result.mentionCandidates, []);
  assert.deepEqual(result.citations.map(item => item.match), ['exactPage', 'otherOnDomain', 'external']);
});

test('missing evidence stays unmeasured, distinct from a visible answer without links', () => {
  assert.deepEqual(score({ target, organic: [], aliases }), {
    organic: null, mentionCandidates: null, citations: null,
  });
  assert.deepEqual(score({ target, prose: 'No links.', citations: [] }).citations, []);
});

test('invalid destinations fail rather than being scored as misses', () => {
  assert.throws(() => score({ target, organic: ['unknown'] }));
  assert.throws(() => score({ target, citations: ['mailto:test@example.org'] }));
});
