import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/shared/Navbar';
import ProtectedRoute from './components/shared/ProtectedRoute';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RestaurantsPage from './pages/RestaurantsPage';
import RestaurantDetailPage from './pages/RestaurantDetailPage';
import CartPage from './pages/CartPage';
import OrdersPage from './pages/OrdersPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import ReviewPage from './pages/ReviewPage';
import MerchantDashboard from './pages/MerchantDashboard';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Navbar />
          <Routes>
            {/* Public */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/restaurants" element={<RestaurantsPage />} />
            <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />

            {/* Customer-only */}
            <Route path="/cart" element={
              <ProtectedRoute roles={['customer']}>
                <CartPage />
              </ProtectedRoute>
            } />
            <Route path="/orders" element={
              <ProtectedRoute roles={['customer']}>
                <OrdersPage />
              </ProtectedRoute>
            } />
            <Route path="/orders/:id" element={
              <ProtectedRoute>
                <OrderTrackingPage />
              </ProtectedRoute>
            } />
            <Route path="/review/new" element={
              <ProtectedRoute roles={['customer']}>
                <ReviewPage />
              </ProtectedRoute>
            } />

            {/* Merchant-only */}
            <Route path="/dashboard" element={
              <ProtectedRoute roles={['merchant']}>
                <MerchantDashboard />
              </ProtectedRoute>
            } />

            {/* 404 */}
            <Route path="*" element={
              <div style={{ textAlign:'center', padding:'80px 24px' }}>
                <div style={{ fontSize:64 }}>🍽️</div>
                <h2>Page Not Found</h2>
                <a href="/" style={{ color:'#e44d26' }}>Go Home</a>
              </div>
            } />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
