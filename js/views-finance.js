/* =====================================================================
   NEXA — Views: Financial Dashboard, Reports, Invoices & Receipts
   ===================================================================== */

/* ------------------------------ FINANCE ------------------------------ */
Views.finance = async (root) => {
  const sales = await Store.sales();
  const expenses = await DB.all('expenses');
  const custs = await Store.customers();
  const sups = await Store.suppliers();
  const payments = await DB.all('payments');

  const gross = sales.reduce((s, x) => s + x.total, 0);
  const cogs = sales.reduce((s, x) => s + (x.cost || 0), 0);
  const exp = expenses.reduce((s, x) => s + x.amount, 0);
  const grossProfit = gross - cogs;
  const net = grossProfit - exp;
  const custDebt = custs.reduce((s, c) => s + (c.debt || 0), 0);
  const supDebt = sups.reduce((s, x) => s + (x.debt || 0), 0);
  const drawer = await DB.setting('drawer') || { opening: 0 };
  const cashSales = sales.filter((s) => s.pay === 'Cash' && UI.isToday(s.ts)).reduce((a, s) => a + s.total, 0);
  const cashExp = expenses.filter((e) => e.pay === 'Cash' && UI.isToday(e.ts)).reduce((a, e) => a + e.amount, 0);
  const cashInDrawer = (drawer.opening || 0) + cashSales - cashExp;

  // payment method split (net of refunds; clamp so the donut can't draw a negative slice)
  const byPay = {}; sales.forEach((s) => byPay[s.pay] = (byPay[s.pay] || 0) + s.total);
  const payColors = { Cash: '#22C55E', Card: '#2F6BFF', Split: '#3FD8FF', Debt: '#FF8A3D' };
  const donutParts = Object.entries(byPay).map(([k, v]) => ({ l: k, v: Math.max(0, v), c: payColors[k] || '#7D90B3' }));

  // monthly cashflow
  const months = {};
  sales.forEach((s) => { const k = new Date(s.ts).toLocaleString(undefined, { month: 'short' }); months[k] = months[k] || { in: 0, out: 0 }; months[k].in += s.total; });
  expenses.forEach((e) => { const k = new Date(e.ts).toLocaleString(undefined, { month: 'short' }); months[k] = months[k] || { in: 0, out: 0 }; months[k].out += e.amount; });

  root.innerHTML = `
    <div class="page-head"><div><h1>Financial Center</h1><div class="sub">Profit & loss, cash flow, debts and balances</div></div>
      <div class="row"><button class="btn ghost" id="mngDrawer">🪙 Cash Drawer</button><a class="btn primary" href="#/reports">📊 Full Reports</a></div></div>

    <div class="stats" style="margin-bottom:16px">
      <div class="stat"><div class="ico g">💰</div><div class="label">Gross Revenue</div><div class="value mono">${UI.money(gross)}</div></div>
      <div class="stat"><div class="ico">📦</div><div class="label">Cost of Goods</div><div class="value mono">${UI.money(cogs)}</div></div>
      <div class="stat"><div class="ico c">📈</div><div class="label">Gross Profit</div><div class="value mono">${UI.money(grossProfit)}</div></div>
      <div class="stat"><div class="ico ${net >= 0 ? 'g' : 'r'}">🏆</div><div class="label">Net Profit</div><div class="value mono ${net >= 0 ? 'text-green' : 'text-red'}">${UI.money(net)}</div></div>
    </div>

    <div class="grid" style="grid-template-columns:1.4fr 1fr">
      <div class="card"><div class="card-head"><h3>Profit & Loss Statement</h3><span class="badge blue">All-time</span></div>
        <div class="kv"><span class="k">Sales income</span><b class="v mono">${UI.money(gross)}</b></div>
        <div class="kv"><span class="k">− Cost of goods sold</span><b class="v mono text-red">${UI.money(cogs)}</b></div>
        <div class="kv"><span class="k" style="font-weight:700">= Gross profit</span><b class="v mono text-green">${UI.money(grossProfit)}</b></div>
        <div class="kv"><span class="k">− Operating expenses</span><b class="v mono text-red">${UI.money(exp)}</b></div>
        <div class="kv"><span class="k" style="font-weight:800;color:var(--text);font-size:15px">= Net profit</span><b class="v mono" style="font-size:19px;color:${net >= 0 ? 'var(--green)' : 'var(--red)'}">${UI.money(net)}</b></div>
        <div class="tiny muted" style="margin-top:8px">Net margin: ${gross ? (net / gross * 100).toFixed(1) : 0}%</div>
      </div>
      <div class="card"><div class="card-head"><h3>Payment Methods</h3></div>
        <div class="row" style="gap:20px;align-items:center;flex-wrap:wrap">${UI.donut(donutParts.length ? donutParts : [{ l: '-', v: 1, c: '#e2e8f0' }])}
          <div class="grow">${donutParts.map((p) => `<div class="row between" style="margin:6px 0"><span class="row" style="gap:8px"><span style="width:10px;height:10px;border-radius:3px;background:${p.c}"></span>${p.l}</span><b class="mono">${UI.money(p.v)}</b></div>`).join('')}</div></div>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:1fr 1fr 1fr;margin-top:18px">
      <div class="card"><div class="section-title">Cash Drawer</div>
        <div class="kv"><span class="k">Opening balance</span><b class="v mono">${UI.money(drawer.opening || 0)}</b></div>
        <div class="kv"><span class="k">＋ Cash sales</span><b class="v mono text-green">${UI.money(cashSales)}</b></div>
        <div class="kv"><span class="k">− Cash expenses</span><b class="v mono text-red">${UI.money(cashExp)}</b></div>
        <div class="kv"><span class="k" style="font-weight:800">Expected in drawer</span><b class="v mono" style="font-size:16px">${UI.money(cashInDrawer)}</b></div>
      </div>
      <div class="card"><div class="section-title">Receivables (Customer debt)</div>
        <div class="value mono" style="font-size:26px;font-weight:800;color:var(--orange)">${UI.money(custDebt)}</div>
        <div class="tiny muted">Owed to you by ${custs.filter((c) => c.debt > 0).length} customers</div>
        <a class="btn ghost sm block" href="#/customers" style="margin-top:12px">Manage debts →</a></div>
      <div class="card"><div class="section-title">Payables (Supplier debt)</div>
        <div class="value mono" style="font-size:26px;font-weight:800;color:var(--red)">${UI.money(supDebt)}</div>
        <div class="tiny muted">You owe ${sups.filter((s) => s.debt > 0).length} suppliers</div>
        <a class="btn ghost sm block" href="#/suppliers" style="margin-top:12px">Manage payables →</a></div>
    </div>

    <div class="card" style="margin-top:18px"><div class="card-head"><h3>Monthly Cash Flow</h3></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Month</th><th class="right">Cash In</th><th class="right">Cash Out</th><th class="right">Net</th></tr></thead>
      <tbody>${Object.entries(months).map(([m, v]) => `<tr><td><b>${m}</b></td><td class="right mono text-green">${UI.money(v.in)}</td><td class="right mono text-red">${UI.money(v.out)}</td><td class="right mono"><b>${UI.money(v.in - v.out)}</b></td></tr>`).join('')}</tbody></table></div></div>`;

  root.querySelector('#mngDrawer').onclick = () => {
    UI.modal({
      title: 'Cash Drawer', body: `<div class="form-grid">
        <div class="field"><label>Opening balance</label><input class="input mono" id="dr_open" type="number" value="${drawer.opening || 0}"></div>
        <div class="field"><label>Expected closing</label><input class="input mono" value="${cashInDrawer.toFixed(2)}" readonly></div></div>
        <p class="tiny muted">Set the cash you start the day with. Nexa tracks cash in/out automatically.</p>`,
      footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="dr_ok">Save</button>`
    });
    document.getElementById('dr_ok').onclick = async () => { await DB.setting('drawer', { opening: +document.getElementById('dr_open').value || 0, ts: Date.now() }); UI.close(); UI.toast('Drawer updated'); Views.finance(root); };
  };
};

/* ------------------------------ REPORTS ------------------------------ */
Views.reports = async (root) => {
  const allSales = await Store.sales();
  const allExpenses = await DB.all('expenses');

  const PRESETS = [
    ['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'],
    ['month', 'This month'], ['lastmonth', 'Last month'], ['year', 'This year'], ['all', 'All time']
  ];
  let preset = '30d';
  let { from, to } = rangeOf(preset);
  let tab = 'sales';

  root.innerHTML = `
    <div class="page-head"><div><h1>Reports</h1><div class="sub">Sales, products, staff and profit analytics</div></div>
      <div class="row"><button class="btn ghost" id="expPDF">📄 Export PDF</button><button class="btn ghost" id="expCSV">📊 Export CSV</button></div></div>

    <div class="card no-print" style="padding:14px 16px;margin-bottom:16px">
      <div class="row wrap between" style="gap:12px">
        <div class="row wrap" style="gap:6px" id="rangeChips">
          ${PRESETS.map(([k, l]) => `<div class="chip sm ${k === preset ? 'active' : ''}" data-r="${k}">${l}</div>`).join('')}
        </div>
        <div class="row" style="gap:8px">
          <input type="date" class="input" id="dFrom" style="width:auto;padding:8px 10px">
          <span class="muted">→</span>
          <input type="date" class="input" id="dTo" style="width:auto;padding:8px 10px">
          <button class="btn primary sm" id="applyRange">Apply</button>
        </div>
      </div>
      <div class="tiny muted" id="rangeSummary" style="margin-top:10px"></div>
    </div>

    <div class="tabs" id="repTabs">
      ${[['sales', 'Sales'], ['products', 'Products'], ['staff', 'Cashiers'], ['profit', 'Profit & Expenses']]
        .map(([k, l]) => `<div class="tab ${k === tab ? 'active' : ''}" data-t="${k}">${l}</div>`).join('')}
    </div>
    <div id="repBody"></div>`;

  const b = root.querySelector('#repBody');
  const fromIn = root.querySelector('#dFrom');
  const toIn = root.querySelector('#dTo');

  const render = () => {
    // ---- filter everything to the active range (inclusive of both end days) ----
    const inRange = (ts) => (from == null || ts >= from) && (to == null || ts <= to);
    const sales = allSales.filter((s) => inRange(s.ts));
    const expenses = allExpenses.filter((e) => inRange(e.ts));

    const isSale = (s) => s.type !== 'refund';
    const totalRev = sales.reduce((a, x) => a + x.total, 0);     // net of refunds
    const totalProfit = sales.reduce((a, x) => a + x.profit, 0); // net of refunds
    const refundTotal = sales.filter((s) => s.type === 'refund').reduce((a, s) => a - s.total, 0); // positive
    const refundCount = sales.filter((s) => s.type === 'refund').length;
    const orderCount = sales.filter(isSale).length;

    // Long ranges are grouped by month so a year doesn't render 365 rows/points.
    const spanDays = from != null && to != null ? (to - from) / 86400000 : Infinity;
    const byMonth = spanDays > 62;
    const keyOf = (ts) => (byMonth ? UI.monthKey(ts) : UI.dayKey(ts));
    const labelOf = (k) => (byMonth
      ? UI.parseDayKey(k + '-01').toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
      : UI.fmtDate(k));

    const buckets = {};
    sales.forEach((s) => {
      const k = keyOf(s.ts);
      buckets[k] = buckets[k] || { total: 0, profit: 0, count: 0 };
      buckets[k].total += s.total; buckets[k].profit += s.profit; if (isSale(s)) buckets[k].count++;
    });
    const asc = Object.entries(buckets).sort((a, x) => a[0].localeCompare(x[0]));
    const chartData = asc.slice(-14).map(([k, v]) => ({ l: byMonth ? k.slice(5) : k.slice(5), v: v.total }));
    const rows = [...asc].reverse();

    const prodQty = {}; const prodRev = {};
    sales.forEach((s) => s.items.forEach((i) => {
      prodQty[i.name] = (prodQty[i.name] || 0) + i.qty;
      prodRev[i.name] = (prodRev[i.name] || 0) + i.price * i.qty;
    }));
    const top = Object.entries(prodQty).map(([name, qty]) => ({ name, qty, rev: prodRev[name] })).sort((a, x) => x.qty - a.qty);
    const slow = [...top].reverse().slice(0, 5);

    const byCashier = {};
    sales.forEach((s) => { byCashier[s.cashier] = byCashier[s.cashier] || { count: 0, total: 0 }; if (isSale(s)) byCashier[s.cashier].count++; byCashier[s.cashier].total += s.total; });

    // ---- range summary line ----
    const label = (PRESETS.find(([k]) => k === preset) || [null, 'Custom range'])[1];
    root.querySelector('#rangeSummary').innerHTML = sales.length || expenses.length
      ? `<b>${label}</b> · ${from == null ? 'all dates' : UI.fmtDate(from) + ' → ' + UI.fmtDate(to)}
         · ${orderCount} invoice${orderCount === 1 ? '' : 's'}${refundCount ? ` · ${refundCount} refund${refundCount === 1 ? '' : 's'}` : ''} · ${expenses.length} expense${expenses.length === 1 ? '' : 's'}
         · grouped by ${byMonth ? 'month' : 'day'}`
      : `<b>${label}</b> · ${from == null ? 'all dates' : UI.fmtDate(from) + ' → ' + UI.fmtDate(to)} · no records in this range`;

    const empty = (what) => `<div class="card" style="text-align:center;padding:48px 20px">
      <div style="font-size:34px">📭</div>
      <h3 style="margin-top:10px">No ${what} in this range</h3>
      <p class="muted tiny" style="margin-top:6px">Try a wider date range, or pick “All time”.</p></div>`;

    const panels = {
      sales: () => !sales.length ? empty('sales') : `
        <div class="card" style="margin-bottom:16px"><div class="card-head"><h3>Revenue Trend</h3><span class="badge blue">by ${byMonth ? 'month' : 'day'}</span></div>${UI.lineChart(chartData)}</div>
        <div class="card pad0"><div class="card-head" style="padding:18px 20px 4px"><h3>${byMonth ? 'Monthly' : 'Daily'} Sales Report</h3><span class="badge green">${UI.money(totalRev)} total</span></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>${byMonth ? 'Month' : 'Date'}</th><th class="right">Orders</th><th class="right">Revenue</th><th class="right">Profit</th><th class="right">Avg Ticket</th></tr></thead>
        <tbody>${rows.map(([d, v]) => `<tr><td><b>${labelOf(d)}</b></td><td class="right mono">${v.count}</td><td class="right mono">${UI.money(v.total)}</td><td class="right mono text-green">${UI.money(v.profit)}</td><td class="right mono muted">${UI.money(v.count ? v.total / v.count : 0)}</td></tr>`).join('')}</tbody></table></div></div>`,

      products: () => !sales.length ? empty('product sales') : `
        <div class="grid" style="grid-template-columns:1fr 1fr"><div class="card"><div class="card-head"><h3>🔥 Best Sellers</h3></div>${UI.bars(top.slice(0, 8).map((t) => ({ l: t.name, v: t.qty })), (v) => v + ' pcs')}</div>
        <div class="card"><div class="card-head"><h3>🐌 Slow Movers</h3></div>${UI.bars(slow.map((t) => ({ l: t.name, v: t.qty })), (v) => v + ' pcs')}</div></div>
        <div class="card pad0" style="margin-top:16px"><div class="card-head" style="padding:18px 20px 4px"><h3>Product Sales Report</h3><span class="badge blue">${top.length} products</span></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Product</th><th class="right">Units Sold</th><th class="right">Revenue</th></tr></thead>
        <tbody>${top.map((t) => `<tr><td><b>${UI.esc(t.name)}</b></td><td class="right mono">${t.qty}</td><td class="right mono">${UI.money(t.rev)}</td></tr>`).join('')}</tbody></table></div></div>`,

      staff: () => !sales.length ? empty('cashier activity') : `
        <div class="card pad0"><div class="card-head" style="padding:18px 20px 4px"><h3>Cashier Performance</h3></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Cashier</th><th class="right">Orders</th><th class="right">Total Sales</th><th class="right">Avg Ticket</th></tr></thead>
        <tbody>${Object.entries(byCashier).sort((a, x) => x[1].total - a[1].total).map(([n, v], i) => `<tr><td><div class="row"><div class="avatar" style="width:32px;height:32px;font-size:12px">${n.split(' ').map((x) => x[0]).join('').slice(0, 2)}</div><b>${UI.esc(n)}</b>${i === 0 ? '<span class="badge green">Top</span>' : ''}</div></td><td class="right mono">${v.count}</td><td class="right mono">${UI.money(v.total)}</td><td class="right mono muted">${UI.money(v.count ? v.total / v.count : 0)}</td></tr>`).join('')}</tbody></table></div></div>`,

      profit: () => {
        const totalExp = expenses.reduce((a, e) => a + e.amount, 0);
        const byCat = {}; expenses.forEach((e) => byCat[e.category] = (byCat[e.category] || 0) + e.amount);
        const catRows = Object.entries(byCat).sort((a, x) => x[1] - a[1]).map(([l, v]) => ({ l, v }));
        return `<div class="stats" style="margin-bottom:16px">
          <div class="stat"><div class="ico g">💰</div><div class="label">Net Revenue</div><div class="value mono">${UI.money(totalRev)}</div>${refundTotal ? `<div class="delta text-red">after ${UI.money(refundTotal)} refunds</div>` : ''}</div>
          <div class="stat"><div class="ico c">📈</div><div class="label">Gross Profit</div><div class="value mono">${UI.money(totalProfit)}</div></div>
          <div class="stat"><div class="ico o">🧾</div><div class="label">Expenses</div><div class="value mono">${UI.money(totalExp)}</div></div>
          <div class="stat"><div class="ico ${totalProfit - totalExp >= 0 ? 'g' : 'r'}">🏆</div><div class="label">Net Profit</div><div class="value mono ${totalProfit - totalExp >= 0 ? 'text-green' : 'text-red'}">${UI.money(totalProfit - totalExp)}</div></div></div>
          <div class="grid" style="grid-template-columns:1fr 1fr">
            <div class="card"><div class="card-head"><h3>Expenses by Category</h3></div>
            ${catRows.length ? UI.bars(catRows) : '<div class="muted tiny">No expenses in this range</div>'}</div>
            <div class="card"><div class="card-head"><h3>Refunds</h3>${refundCount ? `<span class="badge orange">${refundCount}</span>` : ''}</div>
            ${refundCount ? `<div class="value mono" style="font-size:24px;font-weight:800;color:var(--red)">− ${UI.money(refundTotal)}</div>
              <div class="tiny muted">${refundCount} refund${refundCount === 1 ? '' : 's'} across ${orderCount} sale${orderCount === 1 ? '' : 's'} in this range</div>`
            : '<div class="muted tiny">No refunds in this range 👍</div>'}</div>
          </div>`;
      }
    };
    b.innerHTML = panels[tab]();
  };

  const syncInputs = () => {
    fromIn.value = from == null ? '' : UI.dayKey(from);
    toIn.value = to == null ? '' : UI.dayKey(to);
  };

  const setPreset = (k) => {
    preset = k; ({ from, to } = rangeOf(k));
    root.querySelectorAll('#rangeChips .chip').forEach((c) => c.classList.toggle('active', c.dataset.r === k));
    syncInputs(); render();
  };

  root.querySelector('#rangeChips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-r]'); if (!c) return; setPreset(c.dataset.r);
  });

  root.querySelector('#applyRange').onclick = () => {
    if (!fromIn.value && !toIn.value) return UI.toast('Pick a start and end date', 'warn');
    let f = fromIn.value ? UI.startOfDay(fromIn.value) : null;
    let t = toIn.value ? UI.endOfDay(toIn.value) : null;
    if (f != null && t != null && f > t) { [f, t] = [UI.startOfDay(toIn.value), UI.endOfDay(fromIn.value)]; UI.toast('Dates were swapped into order', 'info'); }
    from = f; to = t; preset = 'custom';
    root.querySelectorAll('#rangeChips .chip').forEach((c) => c.classList.remove('active'));
    syncInputs(); render();
  };

  root.querySelector('#repTabs').addEventListener('click', (e) => {
    const t = e.target.closest('.tab'); if (!t) return;
    root.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
    t.classList.add('active'); tab = t.dataset.t; render();
  });

  root.querySelector('#expCSV').onclick = () => {
    const inRange = (ts) => (from == null || ts >= from) && (to == null || ts <= to);
    exportCSV(allSales.filter((s) => inRange(s.ts)), from, to);
  };
  root.querySelector('#expPDF').onclick = () => { UI.toast('Opening print dialog for PDF…', 'info'); setTimeout(() => window.print(), 400); };

  syncInputs();
  render();
};

/* Resolve a preset key into an inclusive local-time [from, to] range.
   `all` returns nulls, meaning "don't filter". */
function rangeOf(key) {
  const now = new Date();
  const sod = (d) => UI.startOfDay(d.getTime());
  const eod = (d) => UI.endOfDay(d.getTime());
  const shift = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
  switch (key) {
    case 'today': return { from: sod(now), to: eod(now) };
    case 'yesterday': return { from: sod(shift(-1)), to: eod(shift(-1)) };
    case '7d': return { from: sod(shift(-6)), to: eod(now) };
    case '30d': return { from: sod(shift(-29)), to: eod(now) };
    case 'month': return { from: sod(new Date(now.getFullYear(), now.getMonth(), 1)), to: eod(now) };
    case 'lastmonth': return {
      from: sod(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      to: eod(new Date(now.getFullYear(), now.getMonth(), 0)) // day 0 = last day of previous month
    };
    case 'year': return { from: sod(new Date(now.getFullYear(), 0, 1)), to: eod(now) };
    case 'all':
    default: return { from: null, to: null };
  }
}

function exportCSV(sales, from, to) {
  if (!sales.length) return UI.toast('Nothing to export in this range', 'warn');
  const rows = [['Invoice', 'Date', 'Cashier', 'Customer', 'Payment', 'Subtotal', 'Discount', 'Total', 'Profit']];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`; // names may contain commas
  sales.sort((a, b) => a.ts - b.ts).forEach((s) => rows.push(
    [s.no, new Date(s.ts).toLocaleString(), s.cashier, s.customer, s.pay, s.subtotal, s.discount, s.total, s.profit].map(q)
  ));
  const csv = rows.map((r) => r.join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }); // BOM so Excel reads UTF-8
  const tag = from == null ? 'all-time' : `${UI.dayKey(from)}_to_${UI.dayKey(to)}`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nexa-sales-${tag}.csv`; a.click();
  UI.toast(`Exported ${sales.length} invoices`);
}

/* ------------------------------ INVOICES ------------------------------ */
Views.invoices = async (root) => {
  const sales = (await Store.sales()).sort((a, b) => b.ts - a.ts);
  const store = await DB.setting('store');
  root.innerHTML = `
    <div class="page-head"><div><h1>Invoices & Receipts</h1><div class="sub">${sales.length} invoices · thermal & A4 printing</div></div></div>
    <div class="card pad0"><div class="row between" style="padding:16px 18px">
      <div class="search" style="flex:1;max-width:320px;display:flex;gap:8px;align-items:center;background:var(--surface-2);border:1px solid var(--border);border-radius:999px;padding:9px 14px"><span>🔎</span><input id="invSearch" placeholder="Search invoice #, cashier…" style="border:none;background:transparent;outline:none;width:100%"></div>
    </div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Invoice #</th><th>Date & Time</th><th>Cashier</th><th>Customer</th><th>Items</th><th>Payment</th><th class="right">Total</th><th></th></tr></thead>
    <tbody id="invBody"></tbody></table></div></div>`;

  const canRefund = App.canEdit('pos'); // whoever can sell can refund
  const body = root.querySelector('#invBody');
  const draw = (list) => {
    body.innerHTML = list.map((s) => {
      const refund = s.type === 'refund';
      return `<tr><td><b>${refund ? 'R' : '#'}${s.no}</b>${refund ? `<div class="tiny muted">vs #${s.refundOf}</div>` : ''}</td>
        <td class="muted">${UI.fmtDT(s.ts)}</td><td>${UI.esc(s.cashier)}</td><td>${UI.esc(s.customer)}</td>
        <td class="mono">${Math.abs(s.items.reduce((a, i) => a + i.qty, 0))}</td>
        <td>${refund ? '<span class="badge orange">Refund</span>' : `<span class="badge gray">${s.pay}</span>`}</td>
        <td class="right mono"><b class="${refund ? 'text-red' : ''}">${UI.money(s.total)}</b></td>
        <td class="row" style="gap:4px"><button class="btn sm ghost" data-view="${s.id}">View</button>${!refund && canRefund ? `<button class="btn sm ghost" data-refund="${s.id}">Refund</button>` : ''}</td></tr>`;
    }).join('');
    body.querySelectorAll('[data-view]').forEach((btn) => btn.onclick = () => showReceipt(sales.find((x) => x.id === btn.dataset.view), store));
    body.querySelectorAll('[data-refund]').forEach((btn) => btn.onclick = () => refundModal(root, sales.find((x) => x.id === btn.dataset.refund), () => Views.invoices(root)));
  };
  draw(sales.slice(0, 60));
  root.querySelector('#invSearch').oninput = (e) => { const q = e.target.value.toLowerCase(); draw(sales.filter((s) => ('#' + s.no).includes(q) || s.cashier.toLowerCase().includes(q) || s.customer.toLowerCase().includes(q)).slice(0, 60)); };
};
