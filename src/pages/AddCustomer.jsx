import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import Toast from '../components/Toast';

export default function AddCustomer() {
  const { addCustomer } = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [name, setName] = useState(() => params.get('name') || '');
  const [phone, setPhone] = useState('');
  const [toast, setToast] = useState('');

  function onSubmit(e) {
    e.preventDefault();
    const n = name.trim();
    const p = phone.trim();
    if (!n || !p) {
      setToast('Enter name and phone');
      return;
    }
    addCustomer(n, p);
    setToast('Customer saved');
    setTimeout(() => navigate('/'), 500);
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1 className="page-title">New customer</h1>
        <p className="page-sub">Takes a few seconds</p>
      </header>

      <form className="card form-card" onSubmit={onSubmit}>
        <label className="label" htmlFor="nm">
          Name
        </label>
        <input
          id="nm"
          className="input input--lg"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
        <label className="label" htmlFor="ph">
          Phone
        </label>
        <input
          id="ph"
          className="input input--lg"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
        />
        <button type="submit" className="btn btn--primary btn--block btn--xl">
          Save customer
        </button>
        <Link to="/" className="btn btn--ghost btn--block">
          Cancel
        </Link>
      </form>

      <Toast message={toast} onDone={() => setToast('')} duration={1600} />
    </div>
  );
}
