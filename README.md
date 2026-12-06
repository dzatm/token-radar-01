# Token Launch Radar

Entry for make.fun bounty **token-radar-01** ("Build the best token launch radar").

`main.ts` (Node 22, no dependencies) reads a sealed snapshot embedded in the file (zlib+base64) of
every protocol DefiLlama tracks — and:

1. Keeps protocols that still record **no token** (no symbol, no CoinGecko/CoinMarketCap
   id, no market cap in the snapshot).
2. Drops wrapped/staked products of tokens that already trade (liquid staking,
   restaking, bridges, wrapped assets, risk curators, CEXs, …).
3. Ranks the rest by **implied launch value** = TVL × the median mcap/TVL multiple
   of already-tokenized peers in the same category × a 7-day momentum factor.
4. Writes `board.json` (150 rows, each with implied value and a farm plan),
   `dossier.json`, and a static `dashboard/index.html` (board, per-protocol detail
   view, category + text filters; renders with no network).

Run: `node main.ts`

Method note: implied value is an estimate for ranking, not a price prediction.
Farm plans are generic activity checklists per category, not financial advice.

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/dzatm/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/dzatm/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
