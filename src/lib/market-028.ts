export const markets = ['Mining', 'Wolf Slayer', 'Fishing', 'Pets'] as const;

export const watchlist = [
  { tag: 'ENCHANTED_GOLD', name: 'Enchanted Gold Ingot', market: 'Mining' },
  { tag: 'ENCHANTED_GOLD_BLOCK', name: 'Enchanted Gold Block', market: 'Mining' },
  { tag: 'ENCHANTED_IRON', name: 'Enchanted Iron Ingot', market: 'Mining' },
  { tag: 'ENCHANTED_QUARTZ', name: 'Enchanted Nether Quartz', market: 'Mining' },
  { tag: 'ENCHANTED_REDSTONE', name: 'Enchanted Redstone Dust', market: 'Mining' },
  { tag: 'ENCHANTED_LAPIS_LAZULI', name: 'Enchanted Lapis Lazuli', market: 'Mining' },
  { tag: 'ENCHANTED_COPPER_INGOT', name: 'Enchanted Copper Ingot', market: 'Mining', added: true },
  { tag: 'WOLF_TOOTH', name: 'Wolf Tooth', market: 'Wolf Slayer' },
  { tag: 'GOLDEN_TOOTH', name: 'Golden Tooth', market: 'Wolf Slayer' },
  { tag: 'SHARD_PACKMASTER', name: 'Packmaster Shard', market: 'Wolf Slayer', added: true },
  { tag: 'SVEN_FRAGMENT', name: 'Sven Fragment', market: 'Wolf Slayer', added: true },
  { tag: 'WEAK_WOLF_CATALYST', name: 'Weak Wolf Catalyst', market: 'Wolf Slayer' },
  { tag: 'ENCHANTED_RAW_FISH', name: 'Enchanted Raw Cod', market: 'Fishing' },
  { tag: 'GLISTENING_SCALE', name: 'Glistening Scale', market: 'Fishing', added: true },
  { tag: 'HYDRA_HEART', name: 'Hydra Heart', market: 'Fishing', added: true },
  { tag: 'GEMSTONE_MIXTURE', name: 'Gemstone Mixture', market: 'Pets' },
  { tag: 'SUMMONING_EYE', name: 'Summoning Eye', market: 'Pets' },
] as const;

type DailyPrice = { price: number; samples: number };
export type BazaarQuote = { buyPrice: number; sellPrice: number; timeStamp: string };
export type MarketSnapshot = { before: DailyPrice | null; after: DailyPrice | null; quote: BazaarQuote | null };

const coinFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const percentFormat = new Intl.NumberFormat('en-US', {
  style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export const formatCoins = (value: number | null | undefined) => value == null ? '—' : coinFormat.format(value);
export const formatPercent = (change: number) => percentFormat.format(change);
export const utcTimestamp = (value: string) => /(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? value : `${value}Z`;
export const formatQuoteDate = (value: string) => `${dateFormat.format(new Date(utcTimestamp(value)))} UTC`;

export function priceChange({ before, after }: MarketSnapshot) {
  if (!before || !after || before.samples < 6 || after.samples < 6) return null;
  return after.price / before.price - 1;
}

export function goldenToothTrade(quotes: ReadonlyMap<string, BazaarQuote>) {
  const gold = quotes.get('ENCHANTED_GOLD');
  const teeth = quotes.get('WOLF_TOOTH');
  const output = quotes.get('GOLDEN_TOOTH');
  if (!gold?.buyPrice || !teeth?.buyPrice || !output?.sellPrice) return null;

  const quoteTimes = [gold, teeth, output].map((quote) => Date.parse(utcTimestamp(quote.timeStamp)));
  if (Math.max(...quoteTimes) - Math.min(...quoteTimes) > 5 * 60_000) return null;

  const cost = gold.buyPrice * 32 + teeth.buyPrice * 128;
  const proceeds = output.sellPrice * (1 - 0.0125);
  return { cost, proceeds, net: proceeds - cost };
}
