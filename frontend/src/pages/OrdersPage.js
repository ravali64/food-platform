import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderAPI } from '../services/api';

const STATUS_CONFIG = {
  PENDING:          { color: '#f59e0b', bg: '#fffbeb', icon: '⏳', label: 'Pending'          },
  ACCEPTED:         { color: '#3b82f6', bg: '#eff6ff', icon: '✅', label: 'Accepted'         },
  PREPARING:        { color: '#8b5cf6', bg: '#f5f3ff', icon: '👨‍🍳', label: 'Preparing'       },
  READY:            { color: '#10b981', bg: '#ecfdf5', icon: '✔️', label: 'Ready'            },
  OUT_FOR_DELIVERY: { color: '#e44d26', bg: '#fff5f0', icon: '🛵', label: 'On the way'       },
  DELIVERED:        { color: '#22c55e', bg: '#f0fdf4', icon: '🎉', label: 'Delivered'        },
  CANCELLED:        { color: '#6b7280', bg: '#f9fafb', icon: '✕',  label: 'Cancelled'        },
  REJECTED:         { color: '#ef4444', bg: '#fef2f2', icon: '✕',  label: 'Rejected'         },
};

const OrderCard = ({ order }) => {
  const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
  return (
    <Link to={`/orders/${order._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div style={s.card}>
        <div style={s.cardTop}>
          <div>
            <div style={s.orderNum}>#{order.orderNumber}</div>
            <div style={s.restName}>{order.restaurant?.name}</div>
          </div>
          <div style={{ ...s.statusBadge, color: cfg.color, background: cfg.bg }}>
            {cfg.icon} {cfg.label}
          </div>
        </div>
        <div style={s.items}>
          {order.items.slice(0, 3).map((i, idx) => (
            <span key={idx} style={s.item}>{i.name} x{i.quantity}</span>
          ))}
          {order.items.length > 3 && <span style={s.item}>+{order.items.length - 3} more</span>}
        </div>
        <div style={s.cardBottom}>
          <span style={s.total}>₹{order.total}</span>
          <span style={s.date}>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <span style={s.trackLink}>View Details →</span>
        </div>
        {order.status === 'DELIVERED' && !order.hasReview && (
          <div style={s.reviewPrompt}>⭐ Rate this order and earn points!</div>
        )}
      </div>
    </Link>
  );
};

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await orderAPI.getMy({ page, limit: 10 });
        setOrders(data.data);
        setTotalPages(data.pages || 1);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    load();
  }, [page]);

  return (
    <div style={s.page}>
      <h1 style={s.heading}>My Orders</h1>
      {loading ? (
        <div style={s.loader}>Loading your orders...</div>
      ) : orders.length === 0 ? (
        <div style={s.empty}>
          <div style={{ fontSize: 56 }}>🍽️</div>
          <h3>No orders yet</h3>
          <p style={{ color: '#888' }}>Your order history will appear here</p>
          <Link to="/restaurants" style={s.browseBtn}>Order Now</Link>
        </div>
      ) : (
        <>
          <div style={s.list}>
            {orders.map((o) => <OrderCard key={o._id} order={o} />)}
          </div>
          {totalPages > 1 && (
            <div style={s.pagination}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={s.pageBtn}>← Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={s.pageBtn}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const s = {
  page: { maxWidth: 750, margin: '0 auto', padding: '24px 16px' },
  heading: { fontSize: 28, fontWeight: 800, margin: '0 0 24px' },
  list: { display: 'flex', flexDirection: 'column', gap: 14 },
  card: { background: '#fff', borderRadius: 12, padding: '18px 20px', boxShadow: '0 2px 10px rgba(0,0,0,0.07)', cursor: 'pointer', transition: 'box-shadow 0.2s' },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  orderNum: { fontSize: 13, color: '#888', fontWeight: 600 },
  restName: { fontSize: 17, fontWeight: 700, color: '#1a1a1a', marginTop: 2 },
  statusBadge: { padding: '5px 12px', borderRadius: 20, fontSize: 13, fontWeight: 600 },
  items: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 },
  item: { background: '#f5f5f5', padding: '3px 10px', borderRadius: 10, fontSize: 13, color: '#444' },
  cardBottom: { display: 'flex', gap: 16, alignItems: 'center', fontSize: 13 },
  total: { fontWeight: 800, color: '#1a1a1a', fontSize: 16 },
  date: { color: '#999' },
  trackLink: { marginLeft: 'auto', color: '#e44d26', fontWeight: 600 },
  reviewPrompt: { background: '#fffbeb', color: '#92400e', padding: '6px 12px', borderRadius: 8, fontSize: 12, marginTop: 10, fontWeight: 500 },
  loader: { textAlign: 'center', padding: 60, color: '#888' },
  empty: { textAlign: 'center', padding: '60px 24px' },
  browseBtn: { display: 'inline-block', marginTop: 16, padding: '11px 28px', background: '#e44d26', color: '#fff', borderRadius: 8, textDecoration: 'none', fontWeight: 700 },
  pagination: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 28 },
  pageBtn: { padding: '9px 20px', border: '1.5px solid #e0e0e0', borderRadius: 8, cursor: 'pointer', background: '#fff', fontWeight: 500 },
};

export default OrdersPage;
