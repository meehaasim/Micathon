const MS_PER_DAY = 86_400_000;

export function parseISODate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function daysBetween(from, to = new Date()) {
  const a = parseISODate(from);
  if (!a) return 0;
  const start = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.floor((end - start) / MS_PER_DAY);
}

/** Sum of amounts by kind */
export function balanceFromTransactions(transactions) {
  if (!transactions?.length) return 0;
  return transactions.reduce((sum, t) => {
    if (t.kind === 'payment') return sum - t.amount;
    return sum + t.amount;
  }, 0);
}

export function lastPaymentDate(transactions) {
  const payments = (transactions || []).filter((t) => t.kind === 'payment');
  if (!payments.length) return null;
  const latest = payments.reduce((best, t) => {
    const d = parseISODate(t.date);
    if (!d) return best;
    if (!best || d > best) return d;
    return best;
  }, null);
  return latest ? latest.toISOString() : null;
}

export function oldestAddDate(transactions) {
  const adds = (transactions || []).filter((t) => t.kind === 'add');
  if (!adds.length) return null;
  const oldest = adds.reduce((best, t) => {
    const d = parseISODate(t.date);
    if (!d) return best;
    if (!best || d < best) return d;
    return best;
  }, null);
  return oldest ? oldest.toISOString() : null;
}

/**
 * Status for dashboard / cards:
 * - paid: balance === 0
 * - overdue: balance > 0 && days since oldest add >= 30
 * - due_soon: balance > 0 && days in [21, 29]
 * - current: balance > 0 && days < 21 (still ok but has tab)
 */
export function getTabStatus(customer, now = new Date()) {
  const balance = balanceFromTransactions(customer.transactions);
  if (balance <= 0) {
    return { key: 'paid', balance, label: 'Recently paid', daysSinceOldestAdd: null };
  }
  const oldest = oldestAddDate(customer.transactions);
  const days = oldest ? daysBetween(oldest, now) : 0;
  if (days >= 30) {
    return { key: 'overdue', balance, label: 'Overdue (30+ days)', daysSinceOldestAdd: days };
  }
  if (days >= 21) {
    return { key: 'due_soon', balance, label: 'Due soon', daysSinceOldestAdd: days };
  }
  return { key: 'current', balance, label: 'Active tab', daysSinceOldestAdd: days };
}

export function isOverdueCustomer(customer, now = new Date()) {
  const s = getTabStatus(customer, now);
  return s.key === 'overdue';
}

export function overdueSummary(customers, now = new Date()) {
  const overdue = customers.filter((c) => isOverdueCustomer(c, now));
  const count = overdue.length;
  return { count, ids: overdue.map((c) => c.id) };
}

export function totalOutstanding(customers) {
  return customers.reduce((sum, c) => sum + Math.max(0, balanceFromTransactions(c.transactions)), 0);
}

export function formatCurrency(amount) {
  const n = Math.round(Number(amount) * 100) / 100;
  return n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function formatShortDate(iso) {
  const d = parseISODate(iso);
  if (!d) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function buildPaymentLink(phone, amount) {
  const raw = String(phone || '').replace(/\D/g, '');
  const amt = Math.max(0, Number(amount) || 0);
  return `pay?to=${encodeURIComponent(raw)}&amount=${encodeURIComponent(String(amt))}`;
}

export function buildWhatsAppPreview(amount, link) {
  return `Hi, your current tab is Rs ${formatCurrency(amount)}. Please pay here: ${link}`;
}
