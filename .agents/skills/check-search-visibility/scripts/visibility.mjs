import { readFileSync } from 'node:fs';

export function searchUrls(question) {
  if (!question?.trim()) throw new Error('Provide the literal question.');
  const query = new URLSearchParams({ q: question });
  return {
    bing: `https://www.bing.com/search?${query}`,
    google: `https://www.google.com/search?${query}`,
  };
}

function pageUrl(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Expected a web URL.');
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_.+|gclid|fbclid)$/i.test(key)) url.searchParams.delete(key);
  }
  // Deleting a tracking parameter re-encodes spaces as '+'. Normalize both sides.
  url.search = url.searchParams.toString();
  return url;
}

function onDomain(url, host) {
  return url.hostname === host || url.hostname.endsWith(`.${host}`);
}

// Prose must exclude link destinations and source lists. Ambiguous names need review.
function mentionedAliases(prose, aliases) {
  if (!prose?.trim() || !aliases?.length) return null;
  const word = String.raw`[\p{L}\p{M}\p{N}_]`;
  return aliases.filter(alias => {
    if (!alias.trim()) throw new Error('Empty brand alias.');
    return new RegExp(`(?<!${word})${RegExp.escape(alias)}(?!${word})`, 'iu').test(prose);
  });
}

export function score({ target, aliases, organic, expectedHost, prose, citations }) {
  const page = pageUrl(target);
  function classify(url) {
    if (url.href === page.href) return 'exactPage';
    return onDomain(url, page.hostname) ? 'otherOnDomain' : 'external';
  }

  // Positions are defined only for a contiguous list starting at organic result 1.
  const positions = { exactPage: [], otherOnDomain: [] };
  organic?.forEach((link, index) => {
    const url = pageUrl(link);
    if (expectedHost && !onDomain(url, expectedHost.toLowerCase())) {
      throw new Error(`Organic result ${index + 1} is outside ${expectedHost}. Verify the replay.`);
    }
    positions[classify(url)]?.push(index + 1);
  });

  return {
    organic: organic?.length ? { depth: organic.length, ...positions } : null,
    mentionCandidates: mentionedAliases(prose, aliases),
    citations: citations?.map(url => ({ url, match: classify(pageUrl(url)) })) ?? null,
  };
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    if (args.length > 1) throw new Error('Pass one quoted question or pipe a JSON observation.');
    const result = args.length ? searchUrls(args[0]) : score(JSON.parse(readFileSync(0, 'utf8')));
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
