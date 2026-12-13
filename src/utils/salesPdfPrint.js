/**
 * salesPdfPrint.js — Clean A4 Print / Save-as-PDF sales report generator.
 *
 * Uses a temporary hidden iframe so browser native HarfBuzz shaping renders
 * Khmer Unicode (Kantumruy Pro) and English cleanly without server Chromium
 * dependencies or popup-blocker issues.
 */

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function formatRangeLabel(range, t) {
  if (!range || range.preset === 'all' || !range.start_date || !range.end_date) {
    return t('dateRange.all');
  }
  if (range.start_date === range.end_date) {
    return range.start_date;
  }
  return `${range.start_date} — ${range.end_date}`;
}

export function buildSalesReportPrintHtml(report, t) {
  const businessName = escapeHtml(report.business?.name || t('nav.myShop'));
  const rangeText = escapeHtml(formatRangeLabel(report.range, t));
  const presetLabel = escapeHtml(t(`dateRange.${report.range?.preset || 'today'}`));
  const generatedAt = escapeHtml(new Date(report.generated_at || Date.now()).toLocaleString());
  const statusFilter = escapeHtml(report.filters?.status || 'ALL');
  const s = report.summary || {};

  let liveScopeHtml = '';
  if (report.live_session) {
    const ls = report.live_session;
    const title = escapeHtml(ls.title || `${t('reports.liveSessionLabel')} #${ls.id}`);
    const pagePart = ls.page_name ? ` · ${escapeHtml(ls.page_name)}` : '';
    const startedStr = ls.started_at ? escapeHtml(new Date(ls.started_at).toLocaleString()) : '';
    const endedStr = ls.ended_at ? escapeHtml(new Date(ls.ended_at).toLocaleString()) : '';
    const timePart = startedStr ? ` · ${startedStr}${endedStr ? ` — ${endedStr}` : ` (${escapeHtml(t('live.liveNow'))})`}` : '';
    liveScopeHtml = `<div class="live-scope-pill"><strong>${escapeHtml(t('reports.liveSessionLabel'))}:</strong> ${title} (#${escapeHtml(ls.id)})${pagePart}${timePart}</div>`;
  } else if (report.filters?.live_only) {
    liveScopeHtml = `<div class="live-scope-pill"><strong>${escapeHtml(t('reports.liveSessionLabel'))}:</strong> ${escapeHtml(t('reports.liveSessionsOnlyOption'))}</div>`;
  }

  const dailyRows = (report.daily_breakdown || [])
    .map(
      (d) => `
      <tr>
        <td>${escapeHtml(d.date)}</td>
        <td class="num">${d.total_orders}</td>
        <td class="num">${d.confirmed_orders}</td>
        <td class="num">${d.new_orders}</td>
        <td class="num">${d.cancelled_orders}</td>
        <td class="num strong">${formatMoney(d.confirmed_revenue)}</td>
        <td class="num muted">${formatMoney(d.pending_revenue)}</td>
      </tr>`
    )
    .join('');

  const topProductRows = (report.top_products || [])
    .map(
      (p, idx) => `
      <tr>
        <td class="num">${idx + 1}</td>
        <td><code>${escapeHtml(p.product_code)}</code></td>
        <td>${escapeHtml(p.product_name || '—')}</td>
        <td class="num">${p.order_count}</td>
        <td class="num">${p.units_sold}</td>
        <td class="num strong">${formatMoney(p.revenue)}</td>
      </tr>`
    )
    .join('');

  const orderRows = (report.orders || [])
    .map(
      (o) => `
      <tr>
        <td>#${escapeHtml(o.id)}</td>
        <td>${escapeHtml(o.created_at)}</td>
        <td><span class="badge badge-${escapeHtml((o.status || '').toLowerCase())}">${escapeHtml(o.status)}</span></td>
        <td>
          <strong>${escapeHtml(o.customer_name || 'Customer')}</strong>
          ${o.customer_phone ? `<div class="sub">${escapeHtml(o.customer_phone)}</div>` : ''}
        </td>
        <td>${escapeHtml(o.items_summary || '—')}</td>
        <td class="num strong">${formatMoney(o.total)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(t('reports.title'))} — ${businessName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap');
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Plus Jakarta Sans', 'Kantumruy Pro', system-ui, -apple-system, sans-serif;
      color: #292524;
      margin: 0;
      padding: 0;
      font-size: 11.5px;
      line-height: 1.5;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #e11d48;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand { font-size: 11px; font-weight: 700; color: #e11d48; text-transform: uppercase; letter-spacing: 0.06em; }
    h1 { margin: 2px 0 4px; font-size: 20px; font-weight: 800; color: #1c1917; }
    .meta { text-align: right; font-size: 10.5px; color: #57534e; }
    .meta strong { color: #1c1917; }
    .live-scope-pill {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 9px;
      border-radius: 6px;
      background: #fff1f2;
      border: 1px solid #fecdd3;
      color: #9f1239;
      font-size: 10px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 18px;
    }
    .kpi {
      border: 1px solid #e7e0d6;
      border-radius: 8px;
      padding: 10px 12px;
      background: #fcfbf8;
    }
    .kpi-label { font-size: 10px; font-weight: 700; color: #78716c; text-transform: uppercase; }
    .kpi-val { font-size: 16px; font-weight: 800; color: #1c1917; margin-top: 3px; }
    .kpi-sub { font-size: 10px; color: #78716c; margin-top: 2px; }
    .kpi-val.green { color: #15803d; }
    h2 {
      font-size: 13px;
      font-weight: 700;
      margin: 16px 0 8px;
      color: #1c1917;
      border-left: 3px solid #e11d48;
      padding-left: 8px;
      page-break-after: avoid;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      font-size: 10.5px;
    }
    th, td {
      border-bottom: 1px solid #e7e0d6;
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #f5efe6;
      font-weight: 700;
      color: #44403c;
      font-size: 10px;
      text-transform: uppercase;
    }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .strong { font-weight: 700; }
    .muted { color: #78716c; }
    .sub { font-size: 9.5px; color: #78716c; }
    code {
      background: #fff1f2;
      color: #be123c;
      padding: 1px 5px;
      border-radius: 4px;
      font-weight: 700;
      font-size: 10px;
    }
    .badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 9999px;
      font-size: 9px;
      font-weight: 700;
    }
    .badge-confirmed { background: #ecfdf5; color: #15803d; }
    .badge-new { background: #fff1f2; color: #be123c; }
    .badge-cancelled { background: #fef2f2; color: #991b1b; }
    .empty { padding: 10px; color: #78716c; font-style: italic; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(t('brand.systemName'))}</div>
      <h1>${escapeHtml(t('reports.title'))} — ${businessName}</h1>
      <div class="sub">${escapeHtml(t('reports.periodLabel'))}: <strong>${presetLabel}</strong> (${rangeText}) · ${escapeHtml(t('common.status'))}: <strong>${statusFilter}</strong></div>
      ${liveScopeHtml}
    </div>
    <div class="meta">
      <div>${escapeHtml(t('reports.generatedAt'))}:</div>
      <div><strong>${generatedAt}</strong></div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="kpi-label">${escapeHtml(t('reports.confirmedSales'))}</div>
      <div class="kpi-val green">${formatMoney(s.confirmed_revenue)}</div>
      <div class="kpi-sub">${escapeHtml(t('reports.confirmedOrdersCount', { count: s.confirmed_orders || 0 }))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${escapeHtml(t('reports.pendingValue'))}</div>
      <div class="kpi-val">${formatMoney(s.pending_revenue)}</div>
      <div class="kpi-sub">${escapeHtml(t('reports.pendingOrdersCount', { count: s.new_orders || 0 }))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${escapeHtml(t('reports.cancelledValue'))}</div>
      <div class="kpi-val">${formatMoney(s.cancelled_revenue)}</div>
      <div class="kpi-sub">${escapeHtml(t('reports.cancelledOrdersCount', { count: s.cancelled_orders || 0 }))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${escapeHtml(t('reports.unitsAndAov'))}</div>
      <div class="kpi-val">${Number(s.units_sold || 0)}</div>
      <div class="kpi-sub">${escapeHtml(t('reports.avgOrderValue'))}: ${formatMoney(s.average_order_value)}</div>
    </div>
  </div>

  <h2>${escapeHtml(t('reports.dailyBreakdownTitle'))}</h2>
  ${dailyRows
    ? `<table>
        <thead>
          <tr>
            <th>${escapeHtml(t('reports.colDate'))}</th>
            <th class="num">${escapeHtml(t('reports.colTotalOrders'))}</th>
            <th class="num">${escapeHtml(t('orders.statusConfirmed'))}</th>
            <th class="num">${escapeHtml(t('orders.statusNew'))}</th>
            <th class="num">${escapeHtml(t('orders.statusCancelled'))}</th>
            <th class="num">${escapeHtml(t('reports.colConfirmedRevenue'))}</th>
            <th class="num">${escapeHtml(t('reports.colPendingValue'))}</th>
          </tr>
        </thead>
        <tbody>${dailyRows}</tbody>
      </table>`
    : `<div class="empty">${escapeHtml(t('reports.noDailyData'))}</div>`
  }

  <h2>${escapeHtml(t('reports.topProductsTitle'))}</h2>
  ${topProductRows
    ? `<table>
        <thead>
          <tr>
            <th class="num">#</th>
            <th>${escapeHtml(t('products.colCode'))}</th>
            <th>${escapeHtml(t('products.colName'))}</th>
            <th class="num">${escapeHtml(t('reports.colOrders'))}</th>
            <th class="num">${escapeHtml(t('reports.colUnitsSold'))}</th>
            <th class="num">${escapeHtml(t('reports.colRevenue'))}</th>
          </tr>
        </thead>
        <tbody>${topProductRows}</tbody>
      </table>`
    : `<div class="empty">${escapeHtml(t('reports.noTopProducts'))}</div>`
  }

  <h2>${escapeHtml(t('reports.ordersListTitle'))} (${(report.orders || []).length})</h2>
  ${orderRows
    ? `<table>
        <thead>
          <tr>
            <th>${escapeHtml(t('orders.colOrder'))}</th>
            <th>${escapeHtml(t('reports.colDate'))}</th>
            <th>${escapeHtml(t('orders.colStatus'))}</th>
            <th>${escapeHtml(t('orders.colCustomer'))}</th>
            <th>${escapeHtml(t('orders.colItems'))}</th>
            <th class="num">${escapeHtml(t('orders.colTotal'))}</th>
          </tr>
        </thead>
        <tbody>${orderRows}</tbody>
      </table>`
    : `<div class="empty">${escapeHtml(t('reports.noOrdersInPeriod'))}</div>`
  }
</body>
</html>`;
}

export async function printSalesReportPdf(report, t) {
  const html = buildSalesReportPrintHtml(report, t);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      throw new Error('Could not initialize print frame.');
    }

    doc.open();
    doc.write(html);
    doc.close();

    if (doc.fonts?.ready) {
      await Promise.race([
        doc.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    }

    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  } finally {
    cleanup();
  }
}
