// DealHound: a Black Friday + Cyber Monday deal finder. The deals live in
// data.js, so the site needs no network to show them; each deal links out to
// its store. Routes:
//   #/            the board: search, category chips, store + discount filters, sort
//   #/deal/<id>   one deal, with its verdict explained
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals, categories, stores } from './data.js';
import { applyFilters, card, deal, list, missing, saved } from './views.js';

const app = document.getElementById('app');
const filters = { q: '', cat: 'All', store: 'All', min: 0, sort: 'discount' };
const usd0 = (n) => `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

function tickCountdown() {
  const el = document.getElementById('cd');
  if (!el) return;
  const end = new Date('2026-11-30T05:00:00Z').getTime();
  const ms = Math.max(0, end - Date.now());
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  el.textContent = `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | DealHound`;
    app.innerHTML = found ? deal(found, deals) : missing();
  } else {
    document.title = 'DealHound — Black Friday & Cyber Monday deal finder';
    app.innerHTML = list(deals, filters, categories, stores);
    const q = app.querySelector('#q');
    const shown = app.querySelector('.deals');
    const line = app.querySelector('.result-line');
    const refresh = () => {
      const shownDeals = applyFilters(deals, filters);
      const totalSave = shownDeals.reduce((s, d) => s + saved(d), 0);
      shown.innerHTML = shownDeals.length
        ? shownDeals.map(card).join('')
        : '<li class="empty">No deal matches those filters. Try clearing the search or lowering the discount bar.</li>';
      line.innerHTML = `<b>${shownDeals.length}</b> deal${shownDeals.length === 1 ? '' : 's'} shown · <b>${usd0(totalSave)}</b> combined savings`;
    };
    q.addEventListener('input', () => {
      filters.q = q.value;
      refresh();
    });
    app.querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        filters.cat = chip.dataset.cat;
        app.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === chip));
        refresh();
      });
    });
    app.querySelector('#store').addEventListener('change', (e) => {
      filters.store = e.target.value;
      refresh();
    });
    app.querySelector('#mind').addEventListener('change', (e) => {
      filters.min = Number(e.target.value);
      refresh();
    });
    app.querySelector('#sort').addEventListener('change', (e) => {
      filters.sort = e.target.value;
      refresh();
    });
    tickCountdown();
    setInterval(tickCountdown, 1000);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
