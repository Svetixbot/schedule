const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory data store: loan_id -> array of scheduled payments
const schedules = {
  'L001': [
    { date: '2026-03-01', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-02', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-03', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-04', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-05', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-06', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-07', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-08', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-09', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-10', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-11', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-12', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-13', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-14', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-15', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-16', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-17', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-18', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-19', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-20', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-21', amount: 1200.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-22', amount: 1200.00, status: 'upcoming' },
    { date: '2026-03-23', amount: 1200.00, status: 'upcoming' },
    { date: '2026-03-24', amount: 1200.00, status: 'upcoming' },
    { date: '2026-03-25', amount: 1200.00, status: 'upcoming' },
    { date: '2026-03-26', amount: 1200.00, status: 'upcoming' },
    { date: '2026-03-27', amount: 1200.00, status: 'upcoming' },
    { date: '2026-03-28', amount: 1200.00, status: 'upcoming' },
    { date: '2026-03-29', amount: 1200.00, status: 'upcoming' },
    { date: '2026-03-30', amount: 1200.00, status: 'upcoming' },
  ],
  'L002': [
    { date: '2026-03-18', amount: 850.50, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-19', amount: 850.50, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-20', amount: 850.50, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-21', amount: 850.50, status: 'upcoming' },
    { date: '2026-03-22', amount: 850.50, status: 'upcoming' },
  ],
  'L003': [
    { date: '2026-03-21', amount: 2000.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-22', amount: 2000.00, status: 'upcoming' },
    { date: '2026-03-23', amount: 2000.00, status: 'upcoming' },
  ],
  'L004': [
    { date: '2026-03-18', amount: 500.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-19', amount: 500.00, status: 'paid', reference: 'Direct Debit' },
    { date: '2026-03-20', amount: 500.00, status: 'upcoming' },
    { date: '2026-03-21', amount: 500.00, status: 'upcoming' },
    { date: '2026-03-22', amount: 500.00, status: 'upcoming' },
  ],
  'L005': [
    { date: '2026-03-22', amount: 3500.75, status: 'upcoming' },
    { date: '2026-03-23', amount: 3500.75, status: 'upcoming' },
    { date: '2026-03-24', amount: 3500.75, status: 'upcoming' },
  ],
};

// Total loan amounts — sum of all scheduled payments (paid + upcoming)
const loanTotals = {
  'L001': 36000.00,   // 30 × 1200
  'L002':  4252.50,   // 5 × 850.50
  'L003':  6000.00,   // 3 × 2000
  'L004':  2500.00,   // 5 × 500
  'L005': 10502.25,   // 3 × 3500.75
};

const STATUS_STYLE = {
  paid:     { color: '#2e7d32', bg: '#e8f5e9', label: 'Paid' },
  upcoming: { color: '#1565c0', bg: '#e3f2fd', label: 'Upcoming' },
};

function addDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function detectFrequency(unpaid) {
  if (unpaid.length < 2) return 'daily';
  const days = Math.round((new Date(unpaid[1].date) - new Date(unpaid[0].date)) / 86400000);
  if (days >= 28) return 'monthly';
  if (days >= 7)  return 'weekly';
  return 'daily';
}

function addByFrequency(dateStr, frequency) {
  const d = new Date(dateStr);
  if (frequency === 'monthly') d.setMonth(d.getMonth() + 1);
  else if (frequency === 'weekly') d.setDate(d.getDate() + 7);
  else d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function renderPage(loanId, payments, loanTotal) {
  const nextUnpaid  = payments.find(p => p.status !== 'paid');
  const unpaidRows  = payments.filter(p => p.status !== 'paid');
  const paidRows    = payments.filter(p => p.status === 'paid');
  const totalRemaining = unpaidRows.reduce((s, p) => s + p.amount, 0);
  const paidAmount     = paidRows.reduce((s, p) => s + p.amount, 0)
                       + unpaidRows.reduce((s, p) => s + (p.partialPaid || 0), 0);
  const currentAmount  = unpaidRows.length ? unpaidRows[0].amount : 0;
  const currentFrequency = detectFrequency(unpaidRows);
  const firstUnpaidDate = unpaidRows.length ? unpaidRows[0].date : null;

  const dateOptions = payments
    .filter(p => p.status !== 'paid')
    .map(p => `<option value="${p.date}"${p === nextUnpaid ? ' selected' : ''}>${p.date}</option>`)
    .join('');

  const rows = payments.map(p => {
    const s = STATUS_STYLE[p.status] || { color: '#333', bg: '#f5f5f5', label: p.status };
    return `
      <tr data-date="${p.date}">
        <td>${p.date}</td>
        <td>$${p.amount.toFixed(2)}</td>
        <td><span class="status-badge" data-status="${p.status}" style="padding:2px 10px;border-radius:12px;background:${s.bg};color:${s.color};font-size:0.85em;transition:background 0.6s,color 0.6s">${s.label}</span></td>
        <td style="color:#666;font-size:0.85em">${p.reference || ''}</td>
      </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Schedule — Loan ${loanId}</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 680px; margin: 48px auto; padding: 0 16px; color: #222; }
    h1 { font-size: 1.4rem; margin-bottom: 8px; }
    .loan-summary { display: flex; gap: 20px; margin-bottom: 16px; flex-wrap: wrap; }
    .loan-summary .stat { background: #f5f5f5; border-radius: 8px; padding: 8px 16px; font-size: 0.85rem; color: #555; }
    .loan-summary .stat strong { display: block; font-size: 1.05rem; color: #222; margin-top: 2px; }
    .loan-summary .stat strong { color: #222; }
    p.subtitle { color: #666; margin: 0 0 16px; font-size: 0.9rem; }
    .actions { display: flex; align-items: center; margin-bottom: 24px; gap: 10px; }
    .actions-primary { display: flex; gap: 10px; }
    .actions-sim { display: flex; gap: 8px; margin-left: auto; align-items: center; }
    .actions-sim-label { font-size: 0.72rem; color: #aaa; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap; }
    button { padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-size: 0.9rem; font-weight: 500; }
    .btn-adjust { background: #6a1b9a; color: #fff; }
    .btn-adjust:hover { background: #4a148c; }
    .btn-debit, .btn-deposit { background: transparent; border: 1.5px dashed #bbb; color: #888; font-size: 0.8rem; padding: 5px 11px; border-radius: 6px; }
    .btn-debit:hover { border-color: #1565c0; color: #1565c0; background: #f0f4ff; }
    .btn-deposit:hover { border-color: #2e7d32; color: #2e7d32; background: #f0fff3; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; border-bottom: 2px solid #e0e0e0; padding: 8px 12px; font-size: 0.85rem; color: #555; }
    td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; font-size: 0.95rem; }
    tr:last-child td { border-bottom: none; }

    @keyframes highlight-fade {
      0%   { background: #fff9c4; }
      100% { background: transparent; }
    }
    tr.highlighted { animation: highlight-fade 3s ease forwards; }

    /* Modal */
    .overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.4); align-items: center; justify-content: center; }
    .overlay.open { display: flex; }
    .modal { background: #fff; border-radius: 10px; padding: 28px 24px; min-width: 320px; box-shadow: 0 8px 32px rgba(0,0,0,0.18); }
    .modal h2 { margin: 0 0 16px; font-size: 1.1rem; }
    .modal label { display: block; font-size: 0.85rem; color: #555; margin-bottom: 4px; }
    .modal select, .modal input { width: 100%; padding: 8px 10px; border: 1px solid #ccc; border-radius: 6px; font-size: 0.95rem; box-sizing: border-box; margin-bottom: 20px; }
    .modal-actions { display: flex; gap: 8px; justify-content: flex-end; }
    .modal-actions button { min-width: 80px; }
    .btn-cancel { background: #f5f5f5; color: #333; }
    .btn-confirm { background: #1565c0; color: #fff; }
    .modal-wide { min-width: 480px; max-width: 560px; }
    .preview-box { background: #f9f9f9; border: 1px solid #e0e0e0; border-radius: 6px; padding: 12px 14px; margin-bottom: 20px; font-size: 0.85rem; }
    .preview-box .summary { display: flex; gap: 24px; margin-bottom: 10px; flex-wrap: wrap; }
    .preview-box .summary span { color: #555; }
    .preview-box .summary strong { color: #222; }
    .preview-box .change { color: #6a1b9a; font-weight: 600; }
    .preview-scroll { max-height: 220px; overflow-y: auto; }
    .preview-table { width: 100%; border-collapse: collapse; }
    .preview-table th { text-align: left; font-size: 0.8rem; color: #888; padding: 3px 6px; border-bottom: 1px solid #e0e0e0; position: sticky; top: 0; background: #f9f9f9; }
    .preview-table td { padding: 3px 6px; font-size: 0.82rem; color: #333; }
    .preview-table input { width: 100%; padding: 2px 5px; border: 1px solid #bbb; border-radius: 4px; font-size: 0.82rem; box-sizing: border-box; }
    .preview-table .btn-row-edit { background: none; border: none; cursor: pointer; color: #9c4dcc; font-size: 0.75rem; padding: 1px 5px; border-radius: 3px; }
    .preview-table .btn-row-edit:hover { background: #f3e5f5; }
    .preview-table .btn-row-save { background: none; border: none; cursor: pointer; color: #2e7d32; font-size: 0.8rem; padding: 1px 4px; }
    .preview-table .btn-row-cancel { background: none; border: none; cursor: pointer; color: #999; font-size: 0.8rem; padding: 1px 4px; }
    .preview-placeholder { color: #aaa; font-style: italic; text-align: center; padding: 8px 0; }
  </style>
</head>
<body>
  <h1>Payment Schedule &mdash; Loan ${loanId}</h1>
  <div class="loan-summary">
    <div class="stat"><span>Loan Total</span><strong>$${loanTotal.toFixed(2)}</strong></div>
    <div class="stat"><span>Paid</span><strong>$${paidAmount.toFixed(2)}</strong></div>
    <div class="stat"><span>Remaining</span><strong>$${totalRemaining.toFixed(2)}</strong></div>
  </div>

  <div class="actions">
    <div class="actions-primary">
      ${unpaidRows.length ? `<p style="margin:0 12px 0 0;font-size:0.85rem;color:#555;line-height:1.5">
        Next payment of <strong>$${unpaidRows[0].amount.toFixed(2)}</strong> on <strong>${unpaidRows[0].date}</strong>
        &nbsp;·&nbsp;
        Last payment of <strong>$${unpaidRows[unpaidRows.length - 1].amount.toFixed(2)}</strong> on <strong>${unpaidRows[unpaidRows.length - 1].date}</strong>
      </p>` : '<p style="margin:0 12px 0 0;font-size:0.85rem;color:#aaa">No upcoming payments</p>'}
      <button class="btn-adjust" onclick="openAdjust()">Adjust Schedule</button>
    </div>
    <div class="actions-sim">
      <span class="actions-sim-label">Simulate</span>
      <button class="btn-debit" onclick="openDebit()">Direct Debit</button>
      <button class="btn-deposit" onclick="openDeposit()">Deposit</button>
    </div>
  </div>

  <table>
    <thead><tr><th>Date</th><th>Amount</th><th>Status</th><th>Reference</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>

  <!-- Direct Debit Modal -->
  <div class="overlay" id="debitOverlay">
    <div class="modal">
      <h2>Simulate Direct Debit</h2>
      <label for="debitDate">Scheduled date</label>
      <select id="debitDate">${dateOptions}</select>
      <div class="modal-actions">
        <button class="btn-cancel" onclick="closeDebit()">Cancel</button>
        <button class="btn-confirm" onclick="confirmDebit()">Confirm</button>
      </div>
    </div>
  </div>

  <!-- Deposit Modal -->
  <div class="overlay" id="depositOverlay">
    <div class="modal">
      <h2>Simulate Deposit</h2>
      <label for="depositAmount">Amount ($) <span style="font-weight:400;color:#888">— remaining: $${totalRemaining.toFixed(2)}</span></label>
      <input type="number" id="depositAmount" min="0.01" max="${totalRemaining.toFixed(2)}" step="0.01" placeholder="0.00" />
      <div id="depositError" style="color:#c62828;font-size:0.82rem;margin-top:-14px;margin-bottom:12px;display:none"></div>
      <div class="modal-actions">
        <button class="btn-cancel" onclick="closeDeposit()">Cancel</button>
        <button class="btn-confirm" style="background:#2e7d32" onclick="confirmDeposit()">Confirm</button>
      </div>
    </div>
  </div>

  <!-- Adjust Schedule Modal -->
  <div class="overlay" id="adjustOverlay">
    <div class="modal modal-wide">
      <h2>Adjust Schedule</h2>
      <label for="adjustFrequency">Payment frequency</label>
      <select id="adjustFrequency">
        <option value="daily"${ currentFrequency === 'daily'   ? ' selected' : ''}>Once a day</option>
        <option value="weekly"${ currentFrequency === 'weekly'  ? ' selected' : ''}>Once a week</option>
        <option value="monthly"${currentFrequency === 'monthly' ? ' selected' : ''}>Once a month</option>
      </select>
      <label for="adjustAmount">New regular payment amount ($)</label>
      <input type="number" id="adjustAmount" min="1" step="0.01" placeholder="${currentAmount.toFixed(2)}" />
      <div class="preview-box" id="adjustPreview">
        <div class="preview-placeholder">Enter an amount to see the impact</div>
      </div>
      <div class="modal-actions">
        <button class="btn-cancel" onclick="closeAdjust()">Cancel</button>
        <button class="btn-confirm" style="background:#6a1b9a" onclick="confirmAdjust()">Apply</button>
      </div>
    </div>
  </div>

  <script>
    const LOAN_ID = '${loanId}';

    function openDebit()    { document.getElementById('debitOverlay').classList.add('open'); }
    function closeDebit()   { document.getElementById('debitOverlay').classList.remove('open'); }
    function openDeposit()  {
      document.getElementById('depositAmount').value = '';
      document.getElementById('depositError').style.display = 'none';
      document.getElementById('depositOverlay').classList.add('open');
    }
    function closeDeposit() { document.getElementById('depositOverlay').classList.remove('open'); }
    function openAdjust()   {
      document.getElementById('adjustAmount').value = SCHED.currentAmount.toFixed(2);
      document.getElementById('adjustFrequency').value = SCHED.currentFrequency;
      document.getElementById('adjustOverlay').classList.add('open');
      rebuildPreview();
    }
    function closeAdjust()  { document.getElementById('adjustOverlay').classList.remove('open'); }

    const SCHED = {
      totalRemaining:   ${totalRemaining.toFixed(2)},
      totalUnpaid:      ${totalRemaining.toFixed(2)},
      currentAmount:    ${currentAmount.toFixed(2)},
      currentFrequency: ${JSON.stringify(currentFrequency)},
      firstUnpaidDate:  ${JSON.stringify(firstUnpaidDate)},
      unpaidCount:      ${unpaidRows.length},
    };

    function addByFreqJS(dateStr, frequency) {
      const d = new Date(dateStr);
      if (frequency === 'monthly') d.setMonth(d.getMonth() + 1);
      else if (frequency === 'weekly') d.setDate(d.getDate() + 7);
      else d.setDate(d.getDate() + 1);
      return d.toISOString().slice(0, 10);
    }

    function computeNewSchedule(newAmount, frequency) {
      const total = SCHED.totalRemaining;
      const count = Math.floor(total / newAmount);
      const remainder = Math.round((total - count * newAmount) * 100) / 100;
      const rows = [];
      let date = SCHED.firstUnpaidDate;
      for (let i = 0; i < count; i++) {
        rows.push({ date, amount: newAmount });
        date = addByFreqJS(date, frequency);
      }
      if (remainder >= 0.01) rows.push({ date, amount: remainder });
      return rows;
    }

    const currentEnd = ${JSON.stringify(unpaidRows.length ? unpaidRows[unpaidRows.length - 1].date : null)};
    let previewRows = [];  // mutable preview state

    function rebuildPreview() {
      if (!SCHED.firstUnpaidDate) {
        document.getElementById('adjustPreview').innerHTML = '<div class="preview-placeholder">No upcoming payments to adjust</div>';
        return;
      }
      const amount    = parseFloat(document.getElementById('adjustAmount').value);
      const frequency = document.getElementById('adjustFrequency').value;
      if (!amount || amount <= 0) {
        document.getElementById('adjustPreview').innerHTML = '<div class="preview-placeholder">Enter an amount to see the impact</div>';
        return;
      }
      previewRows = computeNewSchedule(amount, frequency);
      renderPreviewTable();
    }

    function renderPreviewTable() {
      const rows      = previewRows;
      const countDiff = rows.length - SCHED.unpaidCount;
      const sign      = countDiff > 0 ? '+' : '';
      const endDate   = rows.length ? rows[rows.length - 1].date : '—';

      const tableRows = rows.map((r, i) =>
        '<tr id="prow-' + i + '">' +
          '<td>' + r.date + '</td>' +
          '<td>$' + r.amount.toFixed(2) + '</td>' +
          '<td><button class="btn-row-edit" onclick="startEdit(' + i + ')">Edit</button></td>' +
        '</tr>'
      ).join('');

      const previewTotal = rows.reduce((s, r) => s + r.amount, 0);
      const balanced = Math.abs(previewTotal - SCHED.totalUnpaid) <= 0.01;
      document.getElementById('adjustPreview').innerHTML =
        '<div class="summary">' +
          '<span>Payments: <strong>' + SCHED.unpaidCount + '</strong> → <strong class="change">' + rows.length + '</strong>' +
          (countDiff !== 0 ? ' <span class="change">(' + sign + countDiff + ')</span>' : '') + '</span>' +
          '<span>End date: <strong>' + (currentEnd || '—') + '</strong> → <strong class="change">' + endDate + '</strong></span>' +
          '<span style="margin-left:auto;font-weight:600;color:' + (balanced ? '#2e7d32' : '#c62828') + '">' +
            (balanced ? '✓ Balanced' : '⚠ Total: $' + previewTotal.toFixed(2) + ' / $' + SCHED.totalUnpaid.toFixed(2)) +
          '</span>' +
        '</div>' +
        '<div class="preview-scroll">' +
        '<table class="preview-table"><thead><tr><th>Date</th><th>Amount</th><th></th></tr></thead><tbody>' +
        tableRows + '</tbody></table></div>';
    }

    function startEdit(i) {
      const r = previewRows[i];
      const sumBefore = previewRows.slice(0, i).reduce((s, r) => s + r.amount, 0);
      const maxAmount = Math.round((SCHED.totalUnpaid - sumBefore) * 100) / 100;
      const tr = document.getElementById('prow-' + i);
      tr.innerHTML =
        '<td><input id="edit-date-' + i + '" type="date" value="' + r.date + '" /></td>' +
        '<td>' +
          '<input id="edit-amt-' + i + '" type="number" value="' + r.amount.toFixed(2) + '" min="0.01" max="' + maxAmount + '" step="0.01" style="width:90px" />' +
          '<div id="edit-err-' + i + '" style="color:#c62828;font-size:0.75rem;display:none">Max: $' + maxAmount.toFixed(2) + '</div>' +
        '</td>' +
        '<td>' +
          '<button class="btn-row-save" onclick="saveEdit(' + i + ')" title="Save">✓</button>' +
          '<button class="btn-row-cancel" onclick="renderPreviewTable()" title="Cancel">✗</button>' +
        '</td>';
      document.getElementById('edit-date-' + i).focus();
    }

    function saveEdit(i) {
      const date   = document.getElementById('edit-date-' + i).value;
      const amount = parseFloat(document.getElementById('edit-amt-' + i).value);
      if (!date || !amount || amount <= 0) { renderPreviewTable(); return; }

      const sumBefore = previewRows.slice(0, i).reduce((s, r) => s + r.amount, 0);
      const maxAmount = Math.round((SCHED.totalUnpaid - sumBefore) * 100) / 100;
      if (amount > maxAmount + 0.001) {
        const err = document.getElementById('edit-err-' + i);
        if (err) { err.style.display = 'block'; }
        return;
      }

      const deltaDays = Math.round((new Date(date) - new Date(previewRows[i].date)) / 86400000);
      previewRows[i] = { date, amount };

      // Shift all subsequent rows' dates by the same delta
      if (deltaDays !== 0) {
        for (let j = i + 1; j < previewRows.length; j++) {
          const d = new Date(previewRows[j].date);
          d.setDate(d.getDate() + deltaDays);
          previewRows[j].date = d.toISOString().slice(0, 10);
        }
      }

      // Redistribute remaining total across rows after i
      const sumUpTo     = previewRows.slice(0, i + 1).reduce((s, r) => s + r.amount, 0);
      const remaining   = Math.round((SCHED.totalUnpaid - sumUpTo) * 100) / 100;
      const afterRows   = previewRows.slice(i + 1);

      if (remaining <= 0 || afterRows.length === 0) {
        // Nothing left to distribute — trim trailing rows if over-allocated
        previewRows = previewRows.slice(0, i + 1);
        if (remaining < 0) previewRows[i].amount = Math.round((amount + remaining) * 100) / 100;
      } else {
        const perRow  = Math.floor(remaining / afterRows.length * 100) / 100;
        const lastAmt = Math.round((remaining - perRow * (afterRows.length - 1)) * 100) / 100;
        afterRows.forEach((r, j) => { r.amount = j === afterRows.length - 1 ? lastAmt : perRow; });
      }

      renderPreviewTable();
    }

    function onAdjustChange() { rebuildPreview(); }
    document.getElementById('adjustAmount').addEventListener('input', onAdjustChange);
    document.getElementById('adjustFrequency').addEventListener('change', onAdjustChange);

    async function confirmAdjust() {
      if (!previewRows.length) return;
      const res = await fetch('/api/adjust-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loan_id: LOAN_ID, customSchedule: previewRows }),
      });
      if (res.ok) location.reload();
      else closeAdjust();
    }

    async function confirmDebit() {
      const date = document.getElementById('debitDate').value;
      const res = await fetch('/api/direct-debit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loan_id: LOAN_ID, date }),
      });
      if (res.ok) {
        const params = new URLSearchParams(location.search);
        params.set('highlight', date);
        params.set('from', 'upcoming');
        location.search = params.toString();
      } else closeDebit();
    }

    async function confirmDeposit() {
      const amount = parseFloat(document.getElementById('depositAmount').value);
      const errEl  = document.getElementById('depositError');
      if (!amount || amount <= 0) {
        errEl.textContent = 'Please enter a valid amount.';
        errEl.style.display = 'block';
        return;
      }
      if (amount > SCHED.totalRemaining + 0.001) {
        errEl.textContent = 'Amount exceeds remaining balance of $' + SCHED.totalRemaining.toFixed(2) + '.';
        errEl.style.display = 'block';
        return;
      }
      errEl.style.display = 'none';
      const res = await fetch('/api/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loan_id: LOAN_ID, amount }),
      });
      if (res.ok) {
        const data = await res.json();
        const params = new URLSearchParams(location.search);
        if (data.paid.length)  params.set('paid', data.paid.join(','));
        if (data.partial)      params.set('partial', data.partial.date);
        location.search = params.toString();
      } else closeDeposit();
    }

    const statusStyles = {
      upcoming: { bg: '#e3f2fd', color: '#1565c0', label: 'Upcoming' },
      paid:     { bg: '#e8f5e9', color: '#2e7d32', label: 'Paid' },
    };

    function animateStatusTransition(row, fromStatus) {
      const badge = row.querySelector('.status-badge');
      if (!badge) return;
      const from = statusStyles[fromStatus];
      const to   = statusStyles[badge.dataset.status];
      if (!from || !to) return;
      badge.style.background = from.bg;
      badge.style.color      = from.color;
      badge.textContent      = from.label;
      setTimeout(() => {
        badge.style.background = to.bg;
        badge.style.color      = to.color;
        badge.textContent      = to.label;
      }, 1000);
    }

    function highlightRow(row) {
      row.classList.add('highlighted');
    }

    const urlParams  = new URLSearchParams(location.search);
    const highlight  = urlParams.get('highlight');  // single date (direct debit)
    const fromStatus = urlParams.get('from');
    const paidDates  = urlParams.get('paid');        // comma-separated (deposit)
    const partialDate = urlParams.get('partial');

    if (highlight) {
      const row = document.querySelector('tr[data-date="' + highlight + '"]');
      if (row) {
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        highlightRow(row);
        if (fromStatus) animateStatusTransition(row, fromStatus);
      }
    }

    if (paidDates || partialDate) {
      const allDates = [
        ...(paidDates ? paidDates.split(',') : []),
        ...(partialDate ? [partialDate] : []),
      ];

      // Scroll to first affected row
      const firstRow = document.querySelector('tr[data-date="' + allDates[0] + '"]');
      if (firstRow) firstRow.scrollIntoView({ behavior: 'smooth', block: 'center' });

      // Animate paid rows: upcoming -> paid
      if (paidDates) {
        paidDates.split(',').forEach(date => {
          const row = document.querySelector('tr[data-date="' + date + '"]');
          if (row) {
            highlightRow(row);
            animateStatusTransition(row, 'upcoming');
          }
        });
      }

      // Flash partial row (amount changed, status stays upcoming)
      if (partialDate) {
        const row = document.querySelector('tr[data-date="' + partialDate + '"]');
        if (row) highlightRow(row);
      }
    }

    // Clean up URL
    const clean = new URLSearchParams(location.search);
    ['highlight', 'from', 'paid', 'partial'].forEach(k => clean.delete(k));
    history.replaceState(null, '', '?' + clean.toString());

    // Close modal on overlay click
    document.getElementById('debitOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeDebit(); });
    document.getElementById('depositOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeDeposit(); });
    document.getElementById('adjustOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeAdjust(); });
  </script>
</body>
</html>`;
}

function renderNotFound(loanId) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Not Found</title>
  <style>body { font-family: system-ui, sans-serif; max-width: 640px; margin: 48px auto; padding: 0 16px; color: #222; }</style>
</head>
<body>
  <h1>Loan not found</h1>
  <p>No schedule found for loan ID <strong>${loanId || '(none provided)'}</strong>.</p>
</body>
</html>`;
}

app.get('/', (req, res) => {
  const loanId  = req.query.loan_id;
  const payments = loanId && schedules[loanId];

  if (!payments) {
    res.status(404).send(renderNotFound(loanId));
    return;
  }

  res.send(renderPage(loanId, payments, loanTotals[loanId]));
});

app.post('/api/direct-debit', (req, res) => {
  const { loan_id, date } = req.body;
  const payments = schedules[loan_id];

  if (!payments) return res.status(404).json({ error: 'Loan not found' });

  const payment = payments.find(p => p.date === date);
  if (!payment) return res.status(404).json({ error: 'Payment date not found' });

  payment.status = 'paid';
  payment.reference = 'Direct Debit';
  res.json({ ok: true });
});

app.post('/api/deposit', (req, res) => {
  const { loan_id, amount } = req.body;
  const payments = schedules[loan_id];
  if (!payments) return res.status(404).json({ error: 'Loan not found' });

  let remaining = amount;
  const paid = [];
  let partial = null;

  for (const p of payments) {
    if (p.status === 'paid' || remaining <= 0) continue;

    if (remaining >= p.amount) {
      remaining -= p.amount;
      p.status = 'paid';
      p.reference = 'Deposit $' + amount.toFixed(2);
      paid.push(p.date);
    } else {
      p.partialPaid = Math.round(((p.partialPaid || 0) + remaining) * 100) / 100;
      p.amount = Math.round((p.amount - remaining) * 100) / 100;
      p.reference = 'Partial cover by Deposit $' + amount.toFixed(2);
      partial = { date: p.date, newAmount: p.amount };
      remaining = 0;
    }
  }

  res.json({ ok: true, paid, partial });
});

app.post('/api/adjust-schedule', (req, res) => {
  const { loan_id, customSchedule } = req.body;
  const payments = schedules[loan_id];
  if (!payments) return res.status(404).json({ error: 'Loan not found' });

  const paidRows    = payments.filter(p => p.status === 'paid');
  const unpaidForVal = payments.filter(p => p.status !== 'paid');
  const paidTotal   = paidRows.reduce((s, p) => s + p.amount, 0)
                    + unpaidForVal.reduce((s, p) => s + (p.partialPaid || 0), 0);
  const loanTotal   = loanTotals[loan_id];
  const schedTotal  = customSchedule.reduce((s, r) => s + r.amount, 0);
  const expected    = Math.round((loanTotal - paidTotal) * 100) / 100;

  if (Math.abs(schedTotal - expected) > 0.01) {
    return res.status(400).json({
      error: `Schedule total $${schedTotal.toFixed(2)} does not match expected remaining $${expected.toFixed(2)}`,
    });
  }

  schedules[loan_id] = [
    ...paidRows,
    ...customSchedule.map(r => ({ date: r.date, amount: r.amount, status: 'upcoming' })),
  ];
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT}`);
  console.log(`Example: http://localhost:${PORT}/?loan_id=L001`);
});
