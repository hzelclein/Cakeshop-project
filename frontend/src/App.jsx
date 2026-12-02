import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { StoreProvider } from './contexts/StoreContext';
import { NotificationProvider, useNotification } from './contexts/NotificationContext';
import ToastContainer from './ui/Toast';
import Navbar from './layouts/Navbar';
import AdminLayout from './layouts/AdminLayout';
import MainLayout from './layouts/MainLayout';
import Landing from './pages/Landing';
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import FAQ from './pages/FAQ';
import Shipping from './pages/Shipping';
import Returns from './pages/Returns';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLogin from './pages/AdminLogin';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import OrderDetail from './pages/OrderDetail';
import OrderHistory from './pages/OrderHistory';
import Dashboard from './pages/admin/Dashboard';
import ProductManagement from './pages/admin/ProductManagement';
import OrderManagement from './pages/admin/OrderManagement';
import ManualOrders from './pages/admin/ManualOrders';
import PaymentSettings from './pages/admin/PaymentSettings';
import PaymentProofVerification from './pages/admin/PaymentProofVerification';
import StoreSettings from './pages/admin/StoreSettings';
import BannerManagement from './pages/admin/BannerManagement';
import ProtectedRoute from './components/ProtectedRoute';

function ToastManager() {
  const { toasts, dismissToast } = useNotification();
  return <ToastContainer toasts={toasts} onDismiss={dismissToast} />;
}

function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <CartProvider>
          <NotificationProvider>
            <ToastManager />
            <Router>
            <Routes>
            {/* Public routes with MainLayout */}
            <Route path="/" element={<MainLayout fullWidth><Landing /></MainLayout>} />
            <Route path="/products" element={<MainLayout><Home /></MainLayout>} />
            <Route path="/about" element={<MainLayout><About /></MainLayout>} />
            <Route path="/contact" element={<MainLayout><Contact /></MainLayout>} />
            <Route path="/faq" element={<MainLayout><FAQ /></MainLayout>} />
            <Route path="/shipping" element={<MainLayout><Shipping /></MainLayout>} />
            <Route path="/returns" element={<MainLayout><Returns /></MainLayout>} />
            <Route path="/terms" element={<MainLayout><Terms /></MainLayout>} />
            <Route path="/privacy" element={<MainLayout><Privacy /></MainLayout>} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            
            {/* Protected user routes with MainLayout */}
            <Route path="/product/:id" element={<MainLayout><ProductDetail /></MainLayout>} />
            <Route path="/cart" element={<MainLayout><Cart /></MainLayout>} />
            <Route path="/order/:id" element={<MainLayout><OrderDetail /></MainLayout>} />
            <Route path="/order-history" element={<ProtectedRoute><MainLayout><OrderHistory /></MainLayout></ProtectedRoute>} />
            
            {/* Protected admin routes with AdminLayout */}
            <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminLayout /></ProtectedRoute>}>
              <Route index element={<Dashboard />} />
              <Route path="products" element={<ProductManagement />} />
              <Route path="orders" element={<OrderManagement />} />
              <Route path="manual-orders" element={<ManualOrders />} />
              <Route path="payment-settings" element={<PaymentSettings />} />
              <Route path="payment-proofs" element={<PaymentProofVerification />} />
              <Route path="store-settings" element={<StoreSettings />} />
              <Route path="banners" element={<BannerManagement />} />
            </Route>
            
            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
        </NotificationProvider>
        </CartProvider>
        </StoreProvider>
      </AuthProvider>
  );
}

export default App;
