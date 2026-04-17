import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { balanceFromTransactions } from '../utils/tabLogic';

const STORAGE_KEY = 'udhaar-shop-v1';

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { customers: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.customers)) return { customers: [] };
    return { customers: parsed.customers };
  } catch {
    return { customers: [] };
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return action.payload;
    case 'ADD_CUSTOMER': {
      const c = {
        id: uid(),
        name: action.name.trim(),
        phone: String(action.phone).trim(),
        transactions: [],
      };
      return { ...state, customers: [c, ...state.customers] };
    }
    case 'ADD_TAB_ENTRY': {
      const { customerId, amount } = action;
      const entry = {
        id: uid(),
        kind: 'add',
        amount: Math.max(0, Number(amount) || 0),
        date: new Date().toISOString(),
      };
      return {
        ...state,
        customers: state.customers.map((c) =>
          c.id === customerId ? { ...c, transactions: [entry, ...c.transactions] } : c
        ),
      };
    }
    case 'MARK_PAID': {
      const { customerId } = action;
      const customer = state.customers.find((c) => c.id === customerId);
      if (!customer) return state;
      const bal = balanceFromTransactions(customer.transactions);
      if (bal <= 0) return state;
      const payment = {
        id: uid(),
        kind: 'payment',
        amount: bal,
        date: new Date().toISOString(),
      };
      return {
        ...state,
        customers: state.customers.map((c) =>
          c.id === customerId ? { ...c, transactions: [payment, ...c.transactions] } : c
        ),
      };
    }
    default:
      return state;
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  const addCustomer = useCallback((name, phone) => {
    dispatch({ type: 'ADD_CUSTOMER', name, phone });
  }, []);

  const addTabEntry = useCallback((customerId, amount) => {
    dispatch({ type: 'ADD_TAB_ENTRY', customerId, amount });
  }, []);

  const markPaid = useCallback((customerId) => {
    dispatch({ type: 'MARK_PAID', customerId });
  }, []);

  const value = useMemo(
    () => ({
      customers: state.customers,
      addCustomer,
      addTabEntry,
      markPaid,
    }),
    [state.customers, addCustomer, addTabEntry, markPaid]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
