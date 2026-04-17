import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { useStore } from '../context/StoreContext';
import {
  balanceFromTransactions,
  buildPaymentLink,
  buildWhatsAppPreview,
  formatCurrency,
  formatShortDate,
  getTabStatus,
  isOverdueCustomer,
  lastPaymentDate,
} from '../utils/tabLogic';
import Badge from '../components/Badge';
import Toast from '../components/Toast';

function badgeVariant(statusKey) {
  if (statusKey === 'overdue') return 'danger';
  if (statusKey === 'due_soon') return 'warning';
  if (statusKey === 'paid') return 'success';
  return 'neutral';
}

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { customers, markPaid } = useStore();
  const customer = customers.find((c) => c.id === id);

  const [toast, setToast] = useState('');
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrBusy, setQrBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const balance = customer ? balanceFromTransactions(customer.transactions) : 0;
  const status = customer ? getTabStatus(customer) : null;
  const lastPay = customer ? lastPaymentDate(customer.transactions) : null;
  const overdue = customer ? isOverdueCustomer(customer) : false;

  const paymentLink = useMemo(() => {
    if (!customer) return '';
    return buildPaymentLink(customer.phone, Math.max(0, balance));
  }, [customer, balance]);

  const whatsappText = useMemo(() => {
    if (!customer) return '';
    return buildWhatsAppPreview(balance, paymentLink);
  }, [customer, balance, paymentLink]);

  const sortedTx = useMemo(() => {
    if (!customer) return [];
    return [...customer.transactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [customer]);

  async function openQr() {
    if (balance <= 0) {
      setToast('No outstanding amount');
      return;
    }
    if (!paymentLink) return;
    setQrOpen(true);
    setQrBusy(true);
    try {
      const url = await QRCode.toDataURL(paymentLink, {
        width: 280,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      setQrDataUrl(url);
    } catch {
      setToast('Could not create QR');
    } finally {
      setQrBusy(false);
    }
  }

  async function copyLink() {
    if (balance <= 0) {
      setToast('No outstanding amount');
      return;
    }
    try {
      await navigator.clipboard.writeText(paymentLink);
      setToast('Link copied. Ready to send via WhatsApp');
      setPreviewOpen(true);
    } catch {
      setToast('Copy failed — select and copy manually');
    }
  }

  function onMarkPaid() {
    if (!customer || balance <= 0) return;
    markPaid(customer.id);
    setToast(`Marked Rs ${formatCurrency(balance)} as paid (cash)`);
  }

  function onRemind() {
    setToast('Reminder queued (demo) — use Copy link to send now');
  }

  if (!customer) {
    return (
      <div className="page">
        <p className="empty">Customer not found.</p>
        <Link to="/tabs" className="btn btn--primary btn--block">
          Back to tabs
        </Link>
      </div>
    );
  }

  return (
    <div className="page page--detail">
      <div className="detail-topbar">
        <button type="button" className="btn btn--ghost detail-back" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <Link to="/tabs" className="muted link-inline">
          All tabs
        </Link>
      </div>

      <header className="page-header page-header--compact">
        <div className="detail-title-row">
          <h1 className="page-title">{customer.name}</h1>
          {status && <Badge variant={badgeVariant(status.key)}>{status.label}</Badge>}
        </div>
        <p className="detail-meta">
          <span>{customer.phone}</span>
        </p>
      </header>

      <section className="card hero-card">
        <div className="hero-stat">
          <div className="muted">Outstanding</div>
          <div className="hero-stat__value">Rs {formatCurrency(Math.max(0, balance))}</div>
        </div>
        <div className="hero-stat">
          <div className="muted">Last payment</div>
          <div className="hero-stat__sub">{lastPay ? formatShortDate(lastPay) : '—'}</div>
        </div>
      </section>

      {overdue && (
        <button type="button" className="btn btn--outline btn--block btn--remind" onClick={onRemind}>
          Remind now
        </button>
      )}

      <section className="card">
        <h2 className="section-title">Transactions</h2>
        <ul className="receipt-list">
          {sortedTx.map((t) => (
            <li key={t.id} className="receipt-row">
              <div>
                <span className={t.kind === 'payment' ? 'receipt-row__neg' : 'receipt-row__pos'}>
                  {t.kind === 'payment' ? '−' : '+'} Rs {formatCurrency(t.amount)}
                </span>
                <span className="muted receipt-row__meta">
                  {' '}
                  — {t.kind === 'payment' ? 'Paid' : 'Added'} on {formatShortDate(t.date)}
                </span>
              </div>
            </li>
          ))}
        </ul>
        {sortedTx.length === 0 && <p className="empty">No entries yet.</p>}
      </section>

      <div className="action-stack">
        <button
          type="button"
          className="btn btn--primary btn--block btn--xl"
          disabled={balance <= 0}
          onClick={onMarkPaid}
        >
          Mark as Paid (Cash)
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--block btn--xl"
          disabled={balance <= 0}
          onClick={openQr}
        >
          Generate QR Code
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--block btn--xl"
          disabled={balance <= 0}
          onClick={copyLink}
        >
          Copy Payment Link
        </button>
      </div>

      {qrOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Payment QR">
          <div className="modal">
            <div className="modal__header">
              <h3 className="modal__title">Scan to pay</h3>
              <button type="button" className="modal__close" onClick={() => setQrOpen(false)} aria-label="Close">
                ×
              </button>
            </div>
            <div className="modal__body modal__body--center">
              {qrBusy && <p className="muted">Creating QR…</p>}
              {!qrBusy && qrDataUrl && <img src={qrDataUrl} alt="Payment QR code" className="qr-img" />}
              <p className="mono muted break-all">{paymentLink}</p>
            </div>
          </div>
        </div>
      )}

      {previewOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Message preview">
          <div className="modal">
            <div className="modal__header">
              <h3 className="modal__title">WhatsApp preview</h3>
              <button type="button" className="modal__close" onClick={() => setPreviewOpen(false)} aria-label="Close">
                ×
              </button>
            </div>
            <div className="modal__body">
              <pre className="preview-box">{whatsappText}</pre>
              <button
                type="button"
                className="btn btn--primary btn--block"
                onClick={() => setPreviewOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
