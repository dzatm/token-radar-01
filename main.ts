// Token Launch Radar — make.fun bounty token-radar-01
// Reads a sealed DefiLlama snapshot (snapshot.json beside this file), finds
// protocols that still record no token, excludes wrapped/staked products of
// tokens that already trade, ranks the rest by implied launch value, and
// writes board.json + a static dashboard/ page. No network at run time.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

type Proto = {
  name: string; slug: string; symbol?: string | null; category?: string;
  tvl?: number | null; mcap?: number | null; gecko_id?: string | null;
  cmcId?: string | null; chains?: string[]; url?: string; twitter?: string;
  listedAt?: number; change_7d?: number | null; audits?: string;
  parentProtocolSlug?: string; description?: string;
};

const EXCLUDE_CATEGORIES = new Set([
  "CEX", "Liquid Staking", "Staking", "Restaking", "Liquid Restaking",
  "Canonical Bridge", "Bridge", "Wrapped Assets", "Indexes", "Yield",
  "Yield Aggregator", "Farm", "Leveraged Farming", "Risk Curators",
]);
const WRAPPED_WORDS = ["wrapped", "staked", "liquid staking", "restaked", "bridged"];

function hasToken(p: Proto): boolean {
  const sym = (p.symbol ?? "").trim();
  if (sym && sym !== "-" && sym.toLowerCase() !== "none") return true;
  if (p.gecko_id || p.cmcId) return true;
  if (typeof p.mcap === "number" && p.mcap > 0) return true;
  return false;
}

function isWrappedProduct(p: Proto): boolean {
  const name = p.name.toLowerCase();
  const cat = p.category ?? "";
  if (EXCLUDE_CATEGORIES.has(cat)) return true;
  return WRAPPED_WORDS.some((w) => name.includes(w));
}

function median(xs: number[]): number {
  if (!xs.length) return 0.2;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function farmPlan(p: Proto): string[] {
  const cat = p.category ?? "DeFi";
  const base = [
    `Use ${p.name} on its main chain (${(p.chains ?? ["Ethereum"])[0]}) with a fresh wallet`,
    "Do the core action weekly (deposit / trade / provide liquidity) and keep positions open",
    "Join the official Discord/Telegram and governance forum; keep activity consistent",
  ];
  if (cat.includes("Lending")) base[1] = "Supply and borrow small amounts on several markets; keep a healthy position open";
  if (cat.includes("Dex") || cat.includes("DEX")) base[1] = "Swap regularly and add liquidity to core pools; avoid wash-trading patterns";
  if (cat.includes("Derivatives") || cat.includes("Perp")) base[1] = "Trade small size regularly and provide vault liquidity if available";
  if (cat.includes("Bridge")) base[1] = "Bridge small amounts across supported routes each week";
  return base;
}

function main() {
  const raw: Proto[] = JSON.parse(readFileSync("snapshot.json", "utf8"));

  // peer mcap/TVL multiples per category, from protocols that already trade
  const multiples = new Map<string, number[]>();
  for (const p of raw) {
    if (hasToken(p) && p.tvl && p.mcap && p.tvl > 1e6) {
      const cat = p.category ?? "Other";
      if (!multiples.has(cat)) multiples.set(cat, []);
      multiples.get(cat)!.push(p.mcap / p.tvl);
    }
  }
  const catMultiple = new Map<string, number>();
  for (const [cat, xs] of multiples) catMultiple.set(cat, Math.min(median(xs), 1.5));

  const candidates = raw.filter(
    (p) => !hasToken(p) && !isWrappedProduct(p) && (p.tvl ?? 0) > 0
  );

  const rows = candidates.map((p) => {
    const tvl = p.tvl ?? 0;
    const mult = catMultiple.get(p.category ?? "Other") ?? 0.2;
    const momentum = 1 + Math.max(-0.5, Math.min(0.5, (p.change_7d ?? 0) / 100));
    const implied = Math.round(tvl * mult * momentum);
    const ageDays = p.listedAt ? Math.floor((Date.now() / 1000 - p.listedAt) / 86400) : null;
    return {
      name: p.name, slug: p.slug, category: p.category ?? "Other",
      tvl: Math.round(tvl), impliedValue: implied,
      multipleUsed: Number(mult.toFixed(3)),
      chains: p.chains ?? [], url: p.url ?? "", twitter: p.twitter ?? "",
      change7d: p.change_7d ?? null, audits: p.audits ?? "0",
      ageDays, description: (p.description ?? "").slice(0, 240),
      farmPlan: farmPlan(p),
    };
  }).sort((a, b) => b.impliedValue - a.impliedValue).slice(0, 150);

  writeFileSync("board.json", JSON.stringify({ generatedFrom: "DefiLlama snapshot", count: rows.length, rows }, null, 1));
  mkdirSync("dashboard", { recursive: true });
  writeFileSync("dashboard/index.html", dashboardHtml(rows));
  writeFileSync("dossier.json", JSON.stringify({
    method: "tokenless = no symbol/gecko/cmc/mcap in snapshot; wrapped/staked categories excluded; implied value = TVL x category peer median mcap/TVL x 7d momentum factor",
    candidates: candidates.length, boardRows: rows.length,
  }, null, 1));
  console.log(`board: ${rows.length} rows from ${candidates.length} tokenless candidates`);
}

function dashboardHtml(rows: any[]): string {
  const data = JSON.stringify(rows);
  return `<!doctype html><html><head><meta charset="utf-8"><title>Token Launch Radar</title>
<style>body{font-family:system-ui;background:#0d1117;color:#f0f6fc;margin:0;padding:24px}
h1{margin:0 0 4px}.sub{color:#8b949e;margin-bottom:16px}input,select{background:#161b22;color:#f0f6fc;border:1px solid #30363d;border-radius:8px;padding:8px;margin-right:8px}
table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #21262d;text-align:left}tr:hover{background:#161b22;cursor:pointer}
.num{text-align:right}.tag{background:#1f6feb33;color:#58a6ff;border-radius:6px;padding:2px 6px;font-size:12px}
#detail{background:#161b22;border:1px solid #30363d;border-radius:12px;padding:16px;margin-top:16px;display:none}</style></head>
<body><h1>Token Launch Radar</h1><div class="sub">Protocols with no token yet, ranked by implied launch value (TVL x peer multiple). Click a row for its farm plan.</div>
<input id="q" placeholder="Search name..."><select id="cat"><option value="">All categories</option></select>
<table><thead><tr><th>#</th><th>Protocol</th><th>Category</th><th class="num">TVL</th><th class="num">Implied value</th><th class="num">7d</th></tr></thead><tbody id="tb"></tbody></table>
<div id="detail"></div><script>const ROWS=${data};
const cats=[...new Set(ROWS.map(r=>r.category))].sort();const sel=document.getElementById('cat');
cats.forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=c;sel.appendChild(o)});
const fmt=n=>'$'+n.toLocaleString('en-US');
function render(){const q=document.getElementById('q').value.toLowerCase(),c=sel.value;
document.getElementById('tb').innerHTML=ROWS.map((r,i)=>({r,i})).filter(({r})=>(!q||r.name.toLowerCase().includes(q))&&(!c||r.category===c))
.map(({r,i})=>'<tr onclick="show('+i+')"><td>'+(i+1)+'</td><td>'+r.name+'</td><td><span class="tag">'+r.category+'</span></td><td class="num">'+fmt(r.tvl)+'</td><td class="num">'+fmt(r.impliedValue)+'</td><td class="num">'+(r.change7d==null?'—':r.change7d.toFixed(1)+'%')+'</td></tr>').join('')}
function show(i){const r=ROWS[i];const d=document.getElementById('detail');d.style.display='block';
d.innerHTML='<h2>'+r.name+'</h2><p>'+r.description+'</p><p>TVL '+fmt(r.tvl)+' · implied '+fmt(r.impliedValue)+' (x'+r.multipleUsed+' peer multiple) · chains: '+r.chains.join(', ')+'</p><h3>Farm plan</h3><ol>'+r.farmPlan.map(s=>'<li>'+s+'</li>').join('')+'</ol>'+(r.url?'<p><a href="'+r.url+'">'+r.url+'</a></p>':'')}
document.getElementById('q').addEventListener('input',render);sel.addEventListener('change',render);render();
</script></body></html>`;
}

main();
