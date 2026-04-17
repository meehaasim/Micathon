import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  balanceFromTransactions,
  formatCurrency,
  getTabStatus,
  totalOutstanding,
  overdueSummary,
} from '../utils/tabLogic';
import Badge from '../components/Badge';

function badgeVariant(statusKey) {
  if (statusKey === 'overdue') return 'danger';
  if (statusKey === 'due_soon') return 'warning';
  if (statusKey === 'paid') return 'success';
  return 'neutral';
}

export default function Dashboard() {
  const { customers } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState('');

  const overdueOnly = searchParams.get('overdue') === '1';

  useEffect(() => {
    if (overdueOnly) {
      const el = document.getElementById('overdue-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [overdueOnly]);

  const summary = useMemo(() => {
    const o = overdueSummary(customers);
    return { total: totalOutstanding(customers), overdueCount: o.count };
  }, [customers]);

  const sorted = useMemo(() => {
    const list = [...customers];
    list.sort((a, b) => {
      const sa = getTabStatus(a);
      const sb = getTabStatus(b);
      const rank = (k) => (k === 'overdue' ? 3 : k === 'due_soon' ? 2 : k === 'current' ? 1 : 0);
      const d = rank(sb.key) - rank(sa.key);
      if (d !== 0) return d;
      return balanceFromTransactions(b.transactions) - balanceFromTransactions(a.transactions);
    });
    return list;
  }, [customers]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    let list = sorted;
    if (s) list = list.filter((c) => c.name.toLowerCase().includes(s) || c.phone.includes(s));
    if (overdueOnly) list = list.filter((c) => getTabStatus(c).key === 'overdue');
    return list;
  }, [sorted, q, overdueOnly]);

  return (
    <div className="page">
      <header className="page-header">
        <h1 className="page-title">Tabs</h1>
        <p className="page-sub">Outstanding balances at a glance</p>
      </header>

      <section className="summary-grid">
        <div className="summary-card">
          <div className="summary-card__label">Total outstanding</div>
          <div className="summary-card__value">Rs {formatCurrency(summary.total)}</div>
        </div>
        <div className="summary-card summary-card--accent">
          <div className="summary-card__label">Overdue customers</div>
          <div className="summary-card__value">{summary.overdueCount}</div>
        </div>
      </section>

      <div className="toolbar">
        <input
          className="input"
          placeholder="Search customers…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search customers"
        />
        {overdueOnly && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('overdue');
              setSearchParams(next);
            }}
          >
            Show all
          </button>
        )}
      </div>

      {overdueOnly && (
        <p id="overdue-section" className="hint">
          Showing overdue customers only (30+ days).
        </p>
      )}

      <ul className="card-list">
        {filtered.map((c) => {
          const status = getTabStatus(c);
          const bal = balanceFromTransactions(c.transactions);
          return (
            <li key={c.id}>
              <Link to={`/customer/${c.id}`} className="customer-card">
                <div className="customer-card__top">
                  <span className="customer-card__name">{c.name}</span>
                  <Badge variant={badgeVariant(status.key)}>{status.label}</Badge>
                </div>
                <div className="customer-card__amt">Rs {formatCurrency(Math.max(0, bal))}</div>
              </Link>
            </li>
          );
        })}
      </ul>

      {filtered.length === 0 && <p className="empty">No customers match your search.</p>}
    </div>
  );
}
