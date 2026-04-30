import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { orderAPI } from '../services/api';

const CartPage = () => {
  const { cart, updateQty, removeItem, clearCart, subtotal } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [address, setAddress] = useState({ street: '', city: '', state: '' });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const deliveryFee = 40;
  const taxes = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryFee + taxes;

  const handleCheckout = async () => {
    if (!isAuthenticated) return navigate('/login');
    if (!address.street || !address.city) return setError('Please enter delivery address');
    if (cart.items.length === 0) return setError('Cart is empty');
    setError(''); setLoading(true);

    try {
      const orderData = {
        restaurantId: cart.restaurantId,
        items: cart.items.map((i) => ({ menuItemId: i._id, quantity: i.quantity, addons: [] })),
        type: 'delivery',
        deliveryAddress: { ...address, location: { type: 'Point', coordinates: [78.4867, 17.385] } },
        paymentMethod,
      };
      const { data } = await orderAPI.create(orderData);
      clearCart();
      navigate(`/orders/${data.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
    } finally { setLoading(false); }
  };

  if (cart.items.length === 0) return (
    <div style={s.empty}>
      <div style={{ fontSize: 64 }}>🛒</div>
      <h2>Your cart is empty</h2>
      <p style={{ color: '#888' }}>Add items from a restaurant to get started</p>
      <button onClick={() => navigate('/restaurants')} style={s.browseBtn}>Browse Restaurants</button>
    </div>
  );

  return (
    <div style={s.page}>
      <h1 style={s.heading}>Your Cart</h1>
      <p style={{ color: '#888', marginTop: -8, marginBottom: 24 }}>From: <strong>{cart.restaurantName}</strong></p>

      <div style={s.layout}>
        {/* Cart Items */}
        <div style={s.itemsSection}>
          {cart.items.map((item) => (
            <div key={item._id} style={s.cartItem}>
              <div style={s.itemInfo}>
                <span style={{ fontSize: 14 }}>{item.isVeg ? '🟢' : '🔴'}</span>
                <div>
                  <div style={s.itemName}>{item.name}</div>
                  <div style={s.itemPrice}>₹{item.price} each</div>
                </div>
              </div>
              <div style={s.qtyControls}>
                <button onClick={() => updateQty(item._id, item.quantity - 1)} style={s.qtyBtn}>−</button>
                <span style={s.qty}>{item.quantity}</span>
                <button onClick={() => updateQty(item._id, item.quantity + 1)} style={s.qtyBtn}>+</button>
              </div>
              <div style={s.lineTotal}>₹{item.price * item.quantity}</div>
              <button onClick={() => removeItem(item._id)} style={s.removeBtn}>✕</button>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div style={s.summary}>
          <h3 style={s.summaryTitle}>Order Summary</h3>

          {/* Address */}
          <div style={s.section}>
            <h4 style={s.sectionTitle}>📍 Delivery Address</h4>
            {[['Street / Area', 'street'], ['City', 'city'], ['State', 'state']].map(([label, key]) => (
              <div key={key} style={{ marginBottom: 10 }}>
                <label style={s.label}>{label}</label>
                <input style={s.input} placeholder={label}
                  value={address[key]} onChange={(e) => setAddress({ ...address, [key]: e.target.value })} />
              </div>
            ))}
          </div>

          {/* Payment */}
          <div style={s.section}>
            <h4 style={s.sectionTitle}>💳 Payment Method</h4>
            {[['COD', 'Cash on Delivery'], ['UPI', 'UPI'], ['CARD', 'Card (Mock)']].map(([val, label]) => (
              <label key={val} style={s.radioLabel}>
                <input type="radio" value={val} checked={paymentMethod === val}
                  onChange={() => setPaymentMethod(val)} /> {label}
              </label>
            ))}
          </div>

          {/* Price breakdown */}
          <div style={s.priceBreakdown}>
            {[['Subtotal', subtotal], ['Delivery Fee', deliveryFee], ['GST (5%)', taxes]].map(([label, val]) => (
              <div key={label} style={s.priceRow}>
                <span>{label}</span><span>₹{val}</span>
              </div>
            ))}
            <div style={s.totalRow}><span>Total</span><span>₹{total}</span></div>
          </div>

          {error && <div style={s.error}>{error}</div>}
          <button onClick={handleCheckout} disabled={loading} style={s.checkoutBtn}>
            {loading ? 'Placing Order...' : `Place Order • ₹${total}`}
          </button>
        </div>
      </div>
    </div>
  );
};

const s = {
  page: { maxWidth: 1000, margin: '0 auto', padding: '24px 16px' },
  heading: { fontSize: 28, fontWeight: 800, margin: 0 },
  layout: { display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24, alignItems: 'start' },
  itemsSection: { background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  cartItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #f5f5f5' },
  itemInfo: { flex: 1, display: 'flex', gap: 10, alignItems: 'flex-start' },
  itemName: { fontWeight: 600, fontSize: 15, color: '#1a1a1a' },
  itemPrice: { color: '#888', fontSize: 13, marginTop: 2 },
  qtyControls: { display: 'flex', alignItems: 'center', gap: 8 },
  qtyBtn: { width: 30, height: 30, border: '1.5px solid #e44d26', background: '#fff', color: '#e44d26', borderRadius: 6, cursor: 'pointer', fontSize: 18, fontWeight: 700 },
  qty: { fontWeight: 700, minWidth: 24, textAlign: 'center' },
  lineTotal: { fontWeight: 700, color: '#1a1a1a', minWidth: 60, textAlign: 'right' },
  removeBtn: { color: '#ccc', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 },
  summary: { background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', position: 'sticky', top: 80 },
  summaryTitle: { margin: '0 0 16px', fontSize: 18, fontWeight: 700 },
  section: { marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid #f0f0f0' },
  sectionTitle: { fontSize: 14, fontWeight: 700, margin: '0 0 10px', color: '#333' },
  label: { display: 'block', fontSize: 12, color: '#888', marginBottom: 4 },
  input: { width: '100%', padding: '9px 12px', border: '1.5px solid #e0e0e0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box' },
  radioLabel: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, cursor: 'pointer', fontSize: 14 },
  priceBreakdown: { marginBottom: 16 },
  priceRow: { display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14, color: '#555' },
  totalRow: { display: 'flex', justifyContent: 'space-between', padding: '10px 0', fontSize: 17, fontWeight: 800, borderTop: '2px solid #f0f0f0', marginTop: 6 },
  error: { background: '#fff0f0', color: '#e44d26', padding: '10px', borderRadius: 8, marginBottom: 12, fontSize: 13 },
  checkoutBtn: { width: '100%', padding: 14, background: '#e44d26', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer' },
  empty: { textAlign: 'center', padding: '80px 24px', maxWidth: 400, margin: '0 auto' },
  browseBtn: { padding: '12px 28px', background: '#e44d26', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 16, fontWeight: 600, marginTop: 16 },
};

export default CartPage;
