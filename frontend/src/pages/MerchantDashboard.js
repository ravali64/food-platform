import React, { useState, useEffect, useCallback } from 'react';
import { orderAPI, restaurantAPI, menuAPI } from '../services/api';
import { getSocket, joinRestaurantRoom } from '../services/socket';

const STATUS_COLORS = {
  PENDING:  { bg:'#fffbeb', color:'#92400e', border:'#fcd34d' },
  ACCEPTED: { bg:'#eff6ff', color:'#1d4ed8', border:'#93c5fd' },
  PREPARING:{ bg:'#f5f3ff', color:'#5b21b6', border:'#c4b5fd' },
  READY:    { bg:'#ecfdf5', color:'#065f46', border:'#6ee7b7' },
  DELIVERED:{ bg:'#f0fdf4', color:'#15803d', border:'#86efac' },
  CANCELLED:{ bg:'#fef2f2', color:'#b91c1c', border:'#fca5a5' },
};

const StatCard = ({ icon, label, value, sub, color = '#e44d26' }) => (
  <div style={{ background:'#fff', borderRadius:12, padding:'20px 22px', boxShadow:'0 2px 10px rgba(0,0,0,0.07)' }}>
    <div style={{ fontSize:28, marginBottom:8 }}>{icon}</div>
    <div style={{ fontSize:28, fontWeight:900, color }}>{value}</div>
    <div style={{ fontSize:14, fontWeight:600, color:'#333', marginTop:2 }}>{label}</div>
    {sub && <div style={{ fontSize:12, color:'#888', marginTop:2 }}>{sub}</div>}
  </div>
);

const OrderCard = ({ order, onStatusUpdate }) => {
  const cfg = STATUS_COLORS[order.status] || STATUS_COLORS.PENDING;
  const NEXT = { PENDING:['ACCEPTED','REJECTED'], ACCEPTED:['PREPARING'], PREPARING:['READY'], READY:['OUT_FOR_DELIVERY'] };
  const nextStatuses = NEXT[order.status] || [];

  return (
    <div style={{ ...oc.card, borderLeft:`4px solid ${cfg.border}` }}>
      <div style={oc.top}>
        <div>
          <span style={oc.num}>#{order.orderNumber}</span>
          <div style={oc.customer}>{order.customer?.name} · {order.customer?.phone}</div>
        </div>
        <div style={{ ...oc.badge, background:cfg.bg, color:cfg.color }}>{order.status}</div>
      </div>
      <div style={oc.items}>
        {order.items.map((i,idx) => <span key={idx} style={oc.item}>{i.name} ×{i.quantity}</span>)}
      </div>
      <div style={oc.footer}>
        <strong style={{ color:'#e44d26' }}>₹{order.total}</strong>
        <span style={{ color:'#888', fontSize:12 }}>{order.paymentMethod}</span>
        <span style={{ color:'#aaa', fontSize:12 }}>{new Date(order.createdAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</span>
        <div style={{ display:'flex', gap:6, marginLeft:'auto' }}>
          {nextStatuses.map((st) => (
            <button key={st} onClick={() => onStatusUpdate(order._id, st)}
              style={{ ...oc.actionBtn, background: st === 'REJECTED' ? '#fee2e2' : '#e44d26', color: st === 'REJECTED' ? '#dc2626' : '#fff' }}>
              {st === 'REJECTED' ? '✕ Reject' : st === 'ACCEPTED' ? '✓ Accept' : st}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const oc = {
  card: { background:'#fff', borderRadius:10, padding:'14px 16px', marginBottom:10, boxShadow:'0 1px 6px rgba(0,0,0,0.06)' },
  top: { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 },
  num: { fontSize:12, fontWeight:600, color:'#888' },
  customer: { fontWeight:700, fontSize:15, color:'#1a1a1a', marginTop:2 },
  badge: { padding:'4px 10px', borderRadius:12, fontSize:12, fontWeight:600 },
  items: { display:'flex', gap:6, flexWrap:'wrap', marginBottom:10 },
  item: { background:'#f5f5f5', padding:'2px 8px', borderRadius:8, fontSize:12, color:'#444' },
  footer: { display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' },
  actionBtn: { padding:'6px 14px', border:'none', borderRadius:6, cursor:'pointer', fontSize:12, fontWeight:700 },
};

const MerchantDashboard = () => {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [restaurant, setRestaurant] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [menuItems, setMenuItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [newOrderAlert, setNewOrderAlert] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, restRes] = await Promise.all([
        orderAPI.getRestaurantStats(),
        restaurantAPI.getMine(),
      ]);
      setStats(statsRes.data.data);
      setRestaurant(restRes.data.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const { data } = await orderAPI.getRestaurantOrders({ status: statusFilter, limit: 30 });
      setOrders(data.data);
    } catch (err) { console.error(err); }
  }, [statusFilter]);

  const loadMenu = useCallback(async () => {
    if (!restaurant) return;
    try {
      const { data } = await restaurantAPI.getMenu(restaurant._id);
      setMenuItems(data.allItems || []);
    } catch (err) { console.error(err); }
  }, [restaurant]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { loadOrders(); }, [loadOrders]);
  useEffect(() => { if (activeTab === 'menu') loadMenu(); }, [activeTab, loadMenu]);

  // Socket: listen for new orders
  useEffect(() => {
    if (!restaurant) return;
    const socket = getSocket();
    joinRestaurantRoom(restaurant._id);
    socket.on('ORDER_CREATED', ({ order }) => {
      setNewOrderAlert(true);
      setOrders(prev => [order, ...prev]);
      setTimeout(() => setNewOrderAlert(false), 5000);
    });
    return () => socket.off('ORDER_CREATED');
  }, [restaurant]);

  const handleStatusUpdate = async (orderId, status) => {
    try {
      await orderAPI.updateStatus(orderId, { status });
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status } : o));
    } catch (err) { alert('Failed to update status'); }
  };

  const toggleMenuItem = async (itemId) => {
    try {
      await menuAPI.toggle(itemId);
      setMenuItems(prev => prev.map(i => i._id === itemId ? { ...i, isAvailable: !i.isAvailable } : i));
    } catch (err) { alert('Failed to toggle'); }
  };

  const toggleRestaurantOpen = async () => {
    try {
      await restaurantAPI.update(restaurant._id, { isOpen: !restaurant.isOpen });
      setRestaurant(prev => ({ ...prev, isOpen: !prev.isOpen }));
    } catch (err) { alert('Failed to update'); }
  };

  if (loading) return <div style={{ textAlign:'center', padding:60, fontSize:18 }}>Loading dashboard...</div>;

  return (
    <div style={d.page}>
      {/* Header */}
      <div style={d.header}>
        <div>
          <h1 style={d.heading}>{restaurant?.name || 'Merchant Dashboard'}</h1>
          <p style={{ color:'#888', margin:0 }}>{restaurant?.address?.city} · Merchant Portal</p>
        </div>
        <div style={{ display:'flex', gap:12, alignItems:'center' }}>
          {newOrderAlert && <div style={d.newOrderAlert}>🔔 New Order!</div>}
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <span style={{ fontSize:14, fontWeight:600 }}>Restaurant:</span>
            <button onClick={toggleRestaurantOpen}
              style={{ ...d.toggleBtn, background: restaurant?.isOpen ? '#22c55e' : '#6b7280' }}>
              {restaurant?.isOpen ? '● Open' : '● Closed'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={d.tabs}>
        {['overview','orders','menu'].map((t) => (
          <button key={t} onClick={() => setActiveTab(t)}
            style={{ ...d.tab, ...(activeTab===t ? d.tabActive : {}) }}>
            {t === 'overview' ? '📊 Overview' : t === 'orders' ? '📋 Orders' : '🍽️ Menu'}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && stats && (
        <div style={d.section}>
          <div style={d.statsGrid}>
            <StatCard icon="📦" label="Today's Orders" value={stats.today.orders} sub={`₹${stats.today.revenue} revenue`} />
            <StatCard icon="💰" label="This Month" value={`₹${stats.thisMonth.revenue}`} sub={`${stats.thisMonth.orders} orders`} color="#16a34a" />
            <StatCard icon="🚀" label="All Time Revenue" value={`₹${stats.allTime.revenue}`} sub={`${stats.allTime.orders} orders`} color="#7c3aed" />
            <StatCard icon="⭐" label="Avg Rating" value={stats.restaurantRating?.toFixed(1) || '—'} sub={`${stats.totalReviews} reviews`} color="#f59e0b" />
          </div>
          {stats.dailyRevenue?.length > 0 && (
            <div style={d.card}>
              <h3 style={d.cardTitle}>Revenue — Last 7 Days</h3>
              <div style={{ display:'flex', alignItems:'flex-end', gap:8, height:120 }}>
                {stats.dailyRevenue.map((day) => {
                  const maxVal = Math.max(...stats.dailyRevenue.map(d => d.revenue), 1);
                  const h = Math.max(8, (day.revenue / maxVal) * 100);
                  return (
                    <div key={day._id} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                      <div style={{ fontSize:10, color:'#888' }}>₹{day.revenue}</div>
                      <div style={{ width:'100%', height:`${h}%`, background:'linear-gradient(to top,#e44d26,#f97316)', borderRadius:'4px 4px 0 0' }} />
                      <div style={{ fontSize:10, color:'#aaa' }}>{day._id.slice(5)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Orders */}
      {activeTab === 'orders' && (
        <div style={d.section}>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:20 }}>
            {['PENDING','ACCEPTED','PREPARING','READY','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'].map((st) => (
              <button key={st} onClick={() => setStatusFilter(st)}
                style={{ ...d.filterChip, ...(statusFilter===st ? d.filterChipActive : {}) }}>
                {st === 'OUT_FOR_DELIVERY' ? 'OUT FOR DELIVERY' : st}
              </button>
            ))}
          </div>
          {orders.length === 0
            ? <div style={{ textAlign:'center', padding:40, color:'#888' }}>No {statusFilter.toLowerCase()} orders</div>
            : orders.map((o) => <OrderCard key={o._id} order={o} onStatusUpdate={handleStatusUpdate} />)
          }
        </div>
      )}

      {/* Menu Management */}
      {activeTab === 'menu' && (
        <div style={d.section}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
            <h3 style={{ margin:0 }}>Menu Items ({menuItems.length})</h3>
          </div>
          <div style={d.menuGrid}>
            {menuItems.map((item) => (
              <div key={item._id} style={{ ...d.menuCard, opacity: item.isAvailable ? 1 : 0.6 }}>
                <div style={d.menuCardTop}>
                  <span style={{ fontSize:14 }}>{item.isVeg ? '🟢' : '🔴'}</span>
                  <h4 style={{ margin:0, fontSize:14, fontWeight:700, flex:1 }}>{item.name}</h4>
                  <label style={d.toggle}>
                    <input type="checkbox" checked={item.isAvailable} onChange={() => toggleMenuItem(item._id)} style={{ display:'none' }} />
                    <div style={{ ...d.toggleTrack, background: item.isAvailable ? '#22c55e' : '#e5e7eb' }}>
                      <div style={{ ...d.toggleThumb, left: item.isAvailable ? 18 : 2 }} />
                    </div>
                  </label>
                </div>
                <div style={{ color:'#888', fontSize:12, margin:'4px 0' }}>{item.category}</div>
                <div style={{ fontWeight:700, color:'#e44d26' }}>₹{item.price}</div>
                {!item.isAvailable && <div style={d.unavailableTag}>UNAVAILABLE</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const d = {
  page: { maxWidth:1200, margin:'0 auto', padding:'24px 16px', paddingBottom:60 },
  header: { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24, flexWrap:'wrap', gap:12 },
  heading: { fontSize:28, fontWeight:900, margin:0 },
  newOrderAlert: { background:'#e44d26', color:'#fff', padding:'8px 16px', borderRadius:20, fontWeight:700, fontSize:14, animation:'pulse 1s infinite' },
  toggleBtn: { color:'#fff', border:'none', padding:'8px 18px', borderRadius:20, cursor:'pointer', fontWeight:700, fontSize:14 },
  tabs: { display:'flex', gap:4, marginBottom:24, borderBottom:'2px solid #f0f0f0', paddingBottom:0 },
  tab: { padding:'10px 22px', border:'none', background:'none', cursor:'pointer', fontSize:14, fontWeight:600, color:'#888', borderRadius:'8px 8px 0 0' },
  tabActive: { color:'#e44d26', borderBottom:'2px solid #e44d26', fontWeight:800 },
  section: {},
  statsGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:16, marginBottom:20 },
  card: { background:'#fff', borderRadius:12, padding:20, boxShadow:'0 2px 10px rgba(0,0,0,0.07)', marginBottom:16 },
  cardTitle: { margin:'0 0 16px', fontSize:16, fontWeight:700 },
  filterChip: { padding:'7px 14px', borderRadius:20, border:'1.5px solid #e0e0e0', background:'#fff', cursor:'pointer', fontSize:12, fontWeight:600 },
  filterChipActive: { background:'#e44d26', color:'#fff', borderColor:'#e44d26' },
  menuGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:14 },
  menuCard: { background:'#fff', borderRadius:10, padding:'14px', boxShadow:'0 1px 6px rgba(0,0,0,0.07)', position:'relative' },
  menuCardTop: { display:'flex', alignItems:'center', gap:8, marginBottom:4 },
  toggle: { cursor:'pointer' },
  toggleTrack: { width:38, height:22, borderRadius:11, position:'relative', transition:'background 0.2s' },
  toggleThumb: { position:'absolute', top:3, width:16, height:16, background:'#fff', borderRadius:'50%', transition:'left 0.2s' },
  unavailableTag: { position:'absolute', top:8, right:8, background:'#fee2e2', color:'#dc2626', fontSize:10, padding:'2px 6px', borderRadius:6, fontWeight:700 },
};

export default MerchantDashboard;
