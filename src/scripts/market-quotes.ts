import { formatCoins, formatQuoteDate, goldenToothTrade, utcTimestamp, type BazaarQuote } from '../lib/market-028';

const controls = document.querySelector<HTMLElement>('[data-market-controls]')!;
const filter = document.querySelector<HTMLSelectElement>('#market-filter')!;
const refresh = controls.querySelector<HTMLButtonElement>('[data-refresh]')!;
const status = document.querySelector<HTMLElement>('[data-quote-status]')!;
const rows = [...document.querySelectorAll<HTMLTableRowElement>('[data-item]')];
const quotes = new Map<string, BazaarQuote>();
for (const row of rows) {
  if (row.dataset.quote) quotes.set(row.dataset.item!, JSON.parse(row.dataset.quote));
}

controls.hidden = false;

filter.addEventListener('change', () => {
  for (const row of rows) {
    row.hidden = filter.value !== '' && row.dataset.market !== filter.value;
  }
});

for (const link of document.querySelectorAll<HTMLAnchorElement>('.launch-moves a')) {
  link.addEventListener('click', () => {
    filter.value = '';
    filter.dispatchEvent(new Event('change'));
  });
}

function renderQuote(row: HTMLTableRowElement, quote: BazaarQuote) {
  row.querySelector('[data-buy]')!.textContent = formatCoins(quote.buyPrice || null);
  row.querySelector('[data-sell]')!.textContent = formatCoins(quote.sellPrice || null);
  const time = row.querySelector<HTMLTimeElement>('[data-quote-time]')!;
  time.dateTime = utcTimestamp(quote.timeStamp);
  time.textContent = formatQuoteDate(quote.timeStamp);
}

function renderTrade() {
  const trade = goldenToothTrade(quotes);
  const craft = document.querySelector('[data-craft]')!;
  craft.querySelector('[data-cost]')!.textContent = formatCoins(trade?.cost);
  craft.querySelector('[data-proceeds]')!.textContent = formatCoins(trade?.proceeds);
  const net = craft.querySelector('[data-net]')!;
  net.textContent = formatCoins(trade?.net);
  net.classList.toggle('positive', !!trade && trade.net > 0);
  net.classList.toggle('negative', !!trade && trade.net < 0);
  document.querySelector<HTMLElement>('[data-craft-note]')!.hidden = trade !== null;
}

refresh.addEventListener('click', async () => {
  refresh.disabled = true;
  status.hidden = false;
  status.textContent = 'Fetching Bazaar quotes from SkyCofl…';
  let received = 0;
  let failures = 0;

  for (const [index, row] of rows.entries()) {
    const tag = row.dataset.item!;
    try {
      const response = await fetch(`https://sky.coflnet.com/api/bazaar/${tag}/snapshot`, {
        signal: AbortSignal.timeout(6000),
      });
      if (response.status === 429) break;
      if (!response.ok) throw new Error('SkyCofl quote unavailable');
      const quote = await response.json();
      if (quote.productId !== tag || !Number.isFinite(quote.buyPrice) || quote.buyPrice < 0 ||
          !Number.isFinite(quote.sellPrice) || quote.sellPrice < 0 || typeof quote.timeStamp !== 'string' ||
          !Number.isFinite(Date.parse(utcTimestamp(quote.timeStamp)))) {
        throw new Error('Invalid SkyCofl quote');
      }
      const previous = quotes.get(tag);
      if (!previous || Date.parse(utcTimestamp(quote.timeStamp)) >= Date.parse(utcTimestamp(previous.timeStamp))) {
        quotes.set(tag, quote);
        renderQuote(row, quote);
        if (tag === 'ENCHANTED_GOLD' || tag === 'WOLF_TOOTH' || tag === 'GOLDEN_TOOTH') renderTrade();
      }
      received++;
      failures = 0;
    } catch {
      if (++failures === 3) break;
    }
    if (index < rows.length - 1) await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  if (received === rows.length) {
    status.textContent = 'Quote refresh complete. Each row shows the quote time.';
  } else if (received > 0) {
    status.textContent = `Received ${received} of ${rows.length} quotes. Other rows show their last available quote.`;
  } else {
    status.textContent = 'SkyCofl quotes are temporarily unavailable. Showing the saved quotes.';
  }
  refresh.disabled = false;
});
