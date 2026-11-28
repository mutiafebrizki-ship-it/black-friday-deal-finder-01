// HTML for every page, built from the deal data. Every value is escaped before
// it goes into the page.
//
// The "real deal?" verdict is computed from the discount depth alone, so it can
// never be hand-tuned to flatter a deal:
//   >= 50%  Real deal        (a genuinely deep cut)
//   >= 40%  Strong deal
//   >= 25%  Good deal
//   >= 15%  Decent deal
//   < 15%   Mild discount    (a sale in name more than in price)
// A deal the source explicitly called a lowest-ever price gets a "Lowest ever"
// flag on top of its verdict.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, '')}`;
export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const saved = (d) => d.was - d.price;

export function verdict(d) {
  const p = percentOff(d);
  if (p >= 50) return { label: 'Real deal', cls: 'v-real', why: `${p}% off — a genuinely deep cut, half price or better.` };
  if (p >= 40) return { label: 'Strong deal', cls: 'v-strong', why: `${p}% off — a big cut on a popular item.` };
  if (p >= 25) return { label: 'Good deal', cls: 'v-good', why: `${p}% off — a solid saving, worth a look.` };
  if (p >= 15) return { label: 'Decent deal', cls: 'v-decent', why: `${p}% off — a real saving, but not a blowout.` };
  return { label: 'Mild discount', cls: 'v-mild', why: `Only ${p}% off — a sale in name more than in price.` };
}

const day = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';

export function card(d) {
  const v = verdict(d);
  return `<li class="card">
  <a class="card-link" href="#/deal/${encodeURIComponent(d.id)}">
    <span class="card-top"><span class="cat">${escape(d.category)}</span><span class="pct">−${percentOff(d)}%</span></span>
    <span class="card-title">${escape(d.title)}</span>
    <span class="card-store">${escape(d.store)}</span>
    <span class="card-price"><b>${usd(d.price)}</b> <s>${usd(d.was)}</s></span>
    <span class="card-save">You save ${usd(saved(d))}</span>
    <span class="verdict ${v.cls}">${v.label}${d.low ? ' · lowest ever' : ''}</span>
  </a>
</li>`;
}

export function applyFilters(deals, f) {
  const q = f.q.trim().toLowerCase();
  let out = deals.filter(
    (d) =>
      (f.cat === 'All' || d.category === f.cat) &&
      (f.store === 'All' || d.store === f.store) &&
      (f.min === 0 || percentOff(d) >= f.min) &&
      (q === '' || `${d.title} ${d.store} ${d.category} ${d.blurb}`.toLowerCase().includes(q)),
  );
  const by = {
    discount: (a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a),
    price: (a, b) => a.price - b.price || percentOff(b) - percentOff(a),
    saving: (a, b) => saved(b) - saved(a) || percentOff(b) - percentOff(a),
    name: (a, b) => a.title.localeCompare(b.title),
  }[f.sort] || ((a, b) => percentOff(b) - percentOff(a));
  return out.sort(by);
}

export function list(deals, f, cats, stores) {
  const shown = applyFilters(deals, f);
  const totalSave = shown.reduce((s, d) => s + saved(d), 0);
  const chips = ['All', ...cats]
    .map((c) => `<button type="button" class="chip${f.cat === c ? ' on' : ''}" data-cat="${escape(c)}">${escape(c)}</button>`)
    .join('');
  const storeOpts = ['All', ...stores]
    .map((s) => `<option${f.store === s ? ' selected' : ''}>${escape(s)}</option>`)
    .join('');
  const rows = shown.length
    ? shown.map(card).join('')
    : '<li class="empty">No deal matches those filters. Try clearing the search or lowering the discount bar.</li>';
  return `<section class="hero">
  <p class="kicker">Black Friday · Cyber Monday · checked this morning</p>
  <h1>Every real deal,<br>one honest board.</h1>
  <p class="lede">36 Black Friday and Cyber Monday deals we read and priced ourselves on 28&nbsp;November&nbsp;2026 — no inflated “was” prices, no guesswork. Every deal carries its store, its sale price, its usual price, and the moment we checked it. The verdict on each card is computed from the discount alone.</p>
  <div class="stats">
    <div><b>${deals.length}</b><span>deals checked</span></div>
    <div><b>${stores.length}</b><span>stores</span></div>
    <div><b>${Math.max(...deals.map(percentOff))}%</b><span>biggest cut</span></div>
    <div><b>${usd(deals.reduce((s, d) => s + saved(d), 0))}</b><span>total savings</span></div>
  </div>
  <p class="countdown">Cyber Monday ends in <b id="cd">—</b></p>
</section>
<section class="controls" aria-label="Find a deal">
  <label class="search">Search deals <input id="q" type="search" placeholder="Try “OLED”, “Dyson”, “LEGO”…" value="${escape(f.q)}"></label>
  <div class="chips" role="group" aria-label="Category">${chips}</div>
  <div class="row">
    <label>Store <select id="store">${storeOpts}</select></label>
    <label>Discount <select id="mind">
      <option value="0"${f.min === 0 ? ' selected' : ''}>Any discount</option>
      <option value="25"${f.min === 25 ? ' selected' : ''}>25% off or more</option>
      <option value="40"${f.min === 40 ? ' selected' : ''}>40% off or more</option>
      <option value="50"${f.min === 50 ? ' selected' : ''}>50% off or more</option>
    </select></label>
    <label>Sort by <select id="sort">
      <option value="discount"${f.sort === 'discount' ? ' selected' : ''}>Biggest discount</option>
      <option value="saving"${f.sort === 'saving' ? ' selected' : ''}>Biggest saving ($)</option>
      <option value="price"${f.sort === 'price' ? ' selected' : ''}>Lowest price</option>
      <option value="name"${f.sort === 'name' ? ' selected' : ''}>Name A–Z</option>
    </select></label>
  </div>
</section>
<p class="result-line"><b>${shown.length}</b> deal${shown.length === 1 ? '' : 's'} shown · <b>${usd(totalSave)}</b> combined savings</p>
<ul class="deals">${rows}</ul>
<section class="how">
  <h2>How the “real deal?” verdict works</h2>
  <p>We take the sale price and the usual price the store itself lists, and the discount percentage decides the badge — nothing else. <b>50%+ is a Real deal, 40–49% Strong, 25–39% Good, 15–24% Decent, under 15% Mild.</b> A “lowest ever” flag is added only when the source that reported the price called it a record low. Prices were checked on 28 November 2026 and can move or sell out — always confirm the price at the store before you pay.</p>
</section>`;
}

export function deal(d, deals) {
  const v = verdict(d);
  const siblings = deals.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 4);
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <p class="kicker">${escape(d.category)} · ${escape(d.store)}</p>
  <h1>${escape(d.title)}</h1>
  <p class="blurb">${escape(d.blurb)}</p>
  <div class="pricebox">
    <div class="now"><span>Sale price</span><b>${usd(d.price)}</b></div>
    <div class="was"><span>Usual price</span><s>${usd(d.was)}</s></div>
    <div class="off"><span>Discount</span><b>−${percentOff(d)}%</b></div>
    <div class="save"><span>You save</span><b>${usd(saved(d))}</b></div>
  </div>
  <p class="verdict-line"><span class="verdict ${v.cls}">${v.label}${d.low ? ' · lowest ever' : ''}</span> ${escape(v.why)}${d.low ? ' The source that reported this price called it the lowest price it has ever seen.' : ''}</p>
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Price checked</dt><dd>${day(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="cta" href="${escape(d.url)}" rel="noopener" target="_blank">Find it at ${escape(d.store)} &rarr;</a></p>
  <p class="note">Prices move fast on Black Friday weekend — this was the price when we checked it. Confirm it at the store before you pay.</p>
  ${siblings.length ? `<h2>More ${escape(d.category)} deals</h2><ul class="deals">${siblings.map(card).join('')}</ul>` : ''}
</article>`;
}

export function missing() {
  return `<h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
