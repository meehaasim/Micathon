import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import CustomerDetail from './pages/CustomerDetail';
import AddCustomer from './pages/AddCustomer';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="tabs" element={<Dashboard />} />
        <Route path="customer/:id" element={<CustomerDetail />} />
        <Route path="add" element={<AddCustomer />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
