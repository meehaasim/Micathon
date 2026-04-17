import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { overdueSummary } from '../utils/tabLogic';
import Toast from '../components/Toast';

export default function Home() {
  const { customers, addTabEntry } = useStore();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [amount, setAmount] = useState('');
  const [toast, setToast] = useState('');

  const overdue = useMemo(() => overdueSummary(customers), [customers]);

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return customers.filter((c) => c.name.toLowerCase().includes(s)).slice(0, 8);
  }, [customers, q]);

  const showCreate = q.trim().length > 0 && matches.length === 0;

  const selected = customers.find((c) => c.id === selectedId) || null;

  function onAddToTab() {
    if (!selected) return;
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) {
      setToast('Enter a valid amount');
      return;
    }
    addTabEntry(selected.id, n);
    setToast(`Added Rs ${n.toLocaleString('en-IN')} to tab`);
    setAmount('');
    setSelectedId(null);
    setQ('');
  }

  return (
    <div className="page page--home">
      <header className="page-header">
        <h1 className="page-title">Add to tab</h1>
        <p className="page-sub">Search a customer and record udhaar</p>
      </header>

      {overdue.count > 0 && (
        <button
          type="button"
          className="alert-banner"
          onClick={() => navigate(`/tabs?overdue=1`)}
        >
          <span className="alert-banner__icon" aria-hidden>
            ⚠️
          </span>
          <span>
            {overdue.count} customer{overdue.count === 1 ? '' : 's'} overdue (30+ days)
          </span>
        </button>
      )}

      <div className="field-group">
        <label className="label" htmlFor="search">
          Search or add customer
        </label>
        <input
          id="search"
          className="input input--lg"
          placeholder="Search or add customer"
          value={q}
          autoComplete="off"
          onChange={(e) => {
            setQ(e.target.value);
            setSelectedId(null);
          }}
        />
      </div>

      {q.trim() && !selected && (
        <div className="panel panel--dropdown animate-in">
          {matches.map((c) => (
            <button
              key={c.id}
              type="button"
              className="list-row"
              onClick={() => {
                setSelectedId(c.id);
                setQ(c.name);
              }}
            >
              {c.name}
            </button>
          ))}
          {showCreate && (
            <Link className="list-row list-row--action" to={`/add?name=${encodeURIComponent(q.trim())}`}>
              Create new customer “{q.trim()}”
            </Link>
          )}
        </div>
      )}

      {selected && (
        <section className="card card--selected animate-in">
          <div className="selected-customer">
            <div>
              <div className="muted">Customer</div>
              <div className="selected-customer__name">{selected.name}</div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSelectedId(null)}>
              Change
            </button>
          </div>
          <label className="label" htmlFor="amt">
            Amount (Rs)
          </label>
          <input
            id="amt"
            className="input input--lg"
            inputMode="decimal"
            placeholder="e.g. 250"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <button type="button" className="btn btn--primary btn--block btn--xl" onClick={onAddToTab}>
            Add to Tab
          </button>
        </section>
      )}

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
