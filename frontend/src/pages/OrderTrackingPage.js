import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { orderAPI } from '../services/api';
import { getSocket, joinOrderRoom, startCourierSimulation } from '../services/socket';

const STATUS_STEPS = ['PENDING', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const STATUS_INFO = {
  PENDING:          { icon: '⏳', label: 'Order Placed',      desc: 'Waiting for restaurant to accept' },
  ACCEPTED:         { icon: '✅', label: 'Order Accepted',    desc: 'Restaurant confirmed your order'   },
  PREPARING:        { icon: '👨‍🍳', label: 'Preparing',       desc: 'Chef is cooking your food'         },
  READY:            { icon: '📦', label: 'Ready',             desc: 'Order packed and ready'            },
  OUT_FOR_DELIVERY: { icon: '🛵', label: 'On the Way',        desc: 'Courier is heading to you'         },
  DELIVERED:        { icon: '🎉', label: 'Delivered!',        desc: 'Enjoy your meal!'                  },
  CANCELLED:        { icon: '✕',  label: 'Cancelled',         desc: 'Order was cancelled'               },
  REJECTED:         { icon: '✕',  label: 'Rejected',          desc: 'Restaurant rejected the order'     },
};

const TrackingStep = ({ status, currentStatus }) => {
  const stepIdx = STATUS_STEPS.indexOf(status);
  const currIdx = STATUS_STEPS.indexOf(currentStatus);
  const isDone = currIdx > stepIdx;
  const isActive = currIdx === stepIdx;
  const info = STATUS_INFO[status];

  return (
    <div style={ts.step}>
      <div style={{ ...ts.circle, ...(isDone ? ts.done : isActive ? ts.active : ts.future) }}>
        {isDone ? '✓' : info?.icon}
      </div>
      <div style={ts.stepInfo}>
        <div style={{ ...ts.stepLabel, color: isActive || isDone ? '#1a1a1a' : '#bbb' }}>{info?.label}</div>
        {isActive && <div style={ts.stepDesc}>{info?.desc}</div>}
      </div>
      {stepIdx < STATUS_STEPS.length - 1 && (
        <div style={{ ...ts.line, background: isDone ? '#22c55e' : '#e5e7eb' }} />
      )}
    </div>
  );
};

const ts = {
  step: { display: 'flex', alignItems: 'flex-start', gap: 14, position: 'relative', paddingBottom: 28 },
  circle: { width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0, fontWeight: 700 },
  done: { background: '#22c55e', color: '#fff', fontSize: 18 },
  active: { background: '#e44d26', color: '#fff', animation: 'pulse 2s infinite' },
  future: { background: '#f3f4f6', color: '#9ca3af' },
  stepInfo: { paddingTop: 8 },
  stepLabel: { fontWeight: 700, fontSize: 15 },
  stepDesc: { color: '#888', fontSize: 13, marginTop: 2 },
  line: { position: 'absolute', left: 21, top: 44, width: 2, height: 'calc(100% - 16px)', borderRadius: 2 },
};

const OrderTrackingPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [courierCoords, setCourierCoords] = useState(null);
  const [messages, setMessages] = useState([]);
  const [liveStatus, setLiveStatus] = useState(null);

  const fetchOrder = useCallback(async () => {
    try {
      const { data } = await orderAPI.getOne(id);
      setOrder(data.data);
      setLiveStatus(data.data.status);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => {
    fetchOrder();

    const socket = getSocket();
    joinOrderRoom(id);

    socket.on('ORDER_UPDATED', ({ orderId, status }) => {
      if (orderId === id || orderId?.toString() === id) {
        setLiveStatus(status);
        setOrder(prev => prev ? { ...prev, status } : prev);
      }
    });

    socket.on('LOCATION_UPDATE', ({ coordinates }) => {
      setCourierCoords(coordinates);
    });

    socket.on('ORDER_MESSAGE', ({ message, from }) => {
      setMessages(prev => [...prev, { message, from, time: new Date() }]);
    });

    return () => {
      socket.off('ORDER_UPDATED');
      socket.off('LOCATION_UPDATE');
      socket.off('ORDER_MESSAGE');
    };
  }, [id, fetchOrder]);

  const simulateCourierTracking = () => {
    if (!order) return;
    // Demo: simulate courier from restaurant to delivery address
    const start = order.restaurant?.location?.coordinates || [78.487, 17.385];
    const end = order.deliveryAddress?.location?.coordinates || [78.477, 17.443];
    startCourierSimulation(id, start, end);
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 60, fontSize: 18 }}>Loading order...</div>;
  if (!order) return <div style={{ textAlign: 'center', padding: 60 }}>Order not found</div>;

  const currentStatus = liveStatus || order.status;
  const cfg = STATUS_INFO[currentStatus] || STATUS_INFO.PENDING;
  const isActive = !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(currentStatus);

  return (
    <div style={pg.page}>
      {/* Status Hero */}
      <div style={{ ...pg.hero, background: currentStatus === 'DELIVERED' ? 'linear-gradient(135deg,#22c55e,#16a34a)' : currentStatus === 'CANCELLED' ? '#6b7280' : 'linear-gradient(135deg,#e44d26,#c13a1a)' }}>
        <div style={pg.heroIcon}>{cfg.icon}</div>
        <h1 style={pg.heroTitle}>{cfg.label}</h1>
        <p style={pg.heroDesc}>{cfg.desc}</p>
        <div style={pg.orderNum}>Order #{order.orderNumber}</div>
        {isActive && (
          <div style={pg.eta}>
            Estimated delivery by {order.estimatedDelivery
              ? new Date(order.estimatedDelivery).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
              : 'calculating...'}
          </div>
        )}
      </div>

      <div style={pg.body}>
        {/* Tracking Steps */}
        {!['CANCELLED', 'REJECTED'].includes(currentStatus) && (
          <div style={pg.card}>
            <h3 style={pg.cardTitle}>Order Progress</h3>
            <div style={{ paddingTop: 8 }}>
              {STATUS_STEPS.map((s) => <TrackingStep key={s} status={s} currentStatus={currentStatus} />)}
            </div>
          </div>
        )}

        {/* Courier Tracking Panel */}
        {(currentStatus === 'OUT_FOR_DELIVERY') && (
          <div style={pg.card}>
            <h3 style={pg.cardTitle}>🛵 Live Courier Tracking</h3>
            {courierCoords ? (
              <div style={pg.coords}>
                Courier at: [{courierCoords[1]?.toFixed(5)}, {courierCoords[0]?.toFixed(5)}]
                <div style={pg.liveIndicator}><span style={pg.liveDot} />LIVE</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ color: '#888', fontSize: 14, margin: 0 }}>Waiting for courier location updates...</p>
                <button onClick={simulateCourierTracking} style={pg.simBtn}>
                  🎬 Simulate Courier Route (Demo)
                </button>
              </div>
            )}
          </div>
        )}

        {/* Order Summary */}
        <div style={pg.card}>
          <h3 style={pg.cardTitle}>Order Summary</h3>
          <div style={pg.restInfo}>
            <strong>{order.restaurant?.name}</strong>
            <span style={{ color: '#888', fontSize: 13 }}>{order.restaurant?.address?.city}</span>
          </div>
          {order.items.map((item, i) => (
            <div key={i} style={pg.orderItem}>
              <span>{item.name} × {item.quantity}</span>
              <span style={{ fontWeight: 600 }}>₹{item.subtotal}</span>
            </div>
          ))}
          <div style={pg.divider} />
          {[['Subtotal', order.subtotal], ['Delivery Fee', order.deliveryFee], ['GST', order.taxes]].map(([l, v]) => (
            <div key={l} style={pg.priceRow}><span>{l}</span><span>₹{v}</span></div>
          ))}
          <div style={pg.totalRow}><strong>Total</strong><strong>₹{order.total}</strong></div>
          <div style={pg.paymentBadge}>
            {order.paymentMethod} • {order.paymentStatus}
          </div>
        </div>

        {/* Status History */}
        <div style={pg.card}>
          <h3 style={pg.cardTitle}>Timeline</h3>
          {order.statusHistory?.slice().reverse().map((h, i) => (
            <div key={i} style={pg.historyItem}>
              <div style={pg.historyDot} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{STATUS_INFO[h.status]?.label || h.status}</div>
                <div style={{ color: '#888', fontSize: 12 }}>{h.note}</div>
                <div style={{ color: '#bbb', fontSize: 11 }}>{new Date(h.timestamp).toLocaleString('en-IN')}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {currentStatus === 'DELIVERED' && !order.hasReview && (
            <button onClick={() => navigate(`/review/new?orderId=${order._id}&restaurantId=${order.restaurant?._id}`)} style={pg.reviewBtn}>
              ⭐ Write a Review & Earn Points
            </button>
          )}
          <button onClick={() => navigate('/orders')} style={pg.backBtn}>← All Orders</button>
          <button onClick={() => navigate('/restaurants')} style={pg.backBtn}>Order Again</button>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{box-shadow:0 0 0 0 rgba(228,77,38,0.4)} 50%{box-shadow:0 0 0 10px rgba(228,77,38,0)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
      `}</style>
    </div>
  );
};

const pg = {
  page: { maxWidth: 680, margin: '0 auto', paddingBottom: 60 },
  hero: { borderRadius: '0 0 20px 20px', padding: '36px 24px 32px', textAlign: 'center', color: '#fff' },
  heroIcon: { fontSize: 56, marginBottom: 8 },
  heroTitle: { fontSize: 28, fontWeight: 800, margin: '0 0 6px' },
  heroDesc: { color: 'rgba(255,255,255,0.85)', fontSize: 15, margin: 0 },
  orderNum: { marginTop: 12, background: 'rgba(255,255,255,0.15)', display: 'inline-block', padding: '4px 16px', borderRadius: 20, fontSize: 13, fontWeight: 600 },
  eta: { marginTop: 8, fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  body: { padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 16 },
  card: { background: '#fff', borderRadius: 12, padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.07)' },
  cardTitle: { margin: '0 0 16px', fontSize: 16, fontWeight: 700, color: '#1a1a1a' },
  restInfo: { display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid #f0f0f0' },
  orderItem: { display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14, color: '#444' },
  divider: { borderTop: '1px solid #f0f0f0', margin: '10px 0' },
  priceRow: { display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#777', padding: '3px 0' },
  totalRow: { display: 'flex', justifyContent: 'space-between', fontSize: 16, padding: '10px 0 6px', borderTop: '2px solid #f0f0f0', marginTop: 6 },
  paymentBadge: { fontSize: 12, color: '#888', marginTop: 6 },
  historyItem: { display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid #f9f9f9', alignItems: 'flex-start' },
  historyDot: { width: 10, height: 10, borderRadius: '50%', background: '#e44d26', marginTop: 4, flexShrink: 0 },
  coords: { background: '#f0fdf4', padding: '12px 16px', borderRadius: 8, fontFamily: 'monospace', fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  liveIndicator: { display: 'flex', alignItems: 'center', gap: 6, color: '#22c55e', fontWeight: 700, fontSize: 12 },
  liveDot: { width: 8, height: 8, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'blink 1.2s infinite' },
  simBtn: { padding: '10px 18px', background: '#e44d26', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 14, alignSelf: 'flex-start' },
  reviewBtn: { padding: '12px 24px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 15 },
  backBtn: { padding: '12px 20px', background: '#f3f4f6', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 14, color: '#374151' },
};

export default OrderTrackingPage;
