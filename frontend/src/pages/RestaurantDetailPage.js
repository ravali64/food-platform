import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { restaurantAPI, reviewAPI } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const SpiceLevel = ({ level }) => {
  const labels = ['', '🌶 Mild', '🌶🌶 Medium', '🌶🌶🌶 Hot'];
  return <span style={{ fontSize: 11, color: '#e44d26' }}>{labels[level] || ''}</span>;
};

const MenuItem = ({ item, restaurantId, restaurantName }) => {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);

  const handleAdd = () => {
    setAdding(true);
    addItem(item, restaurantId, restaurantName);
    setTimeout(() => setAdding(false), 600);
  };

  return (
    <div style={menuStyles.item}>
      <div style={menuStyles.itemInfo}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>{item.isVeg ? '🟢' : '🔴'}</span>
          <h4 style={menuStyles.itemName}>{item.name}</h4>
          {item.isPopular && <span style={menuStyles.popularBadge}>🔥 Popular</span>}
        </div>
        <p style={menuStyles.itemDesc}>{item.description}</p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={menuStyles.price}>₹{item.price}</span>
          <SpiceLevel level={item.spiceLevel} />
          <span style={{ fontSize: 11, color: '#888' }}>⏱ {item.preparationTime} min</span>
        </div>
      </div>
      {item.image && (
        <img src={item.image} alt={item.name} style={menuStyles.itemImg}
          onError={(e) => { e.target.style.display = 'none'; }} />
      )}
      <button onClick={handleAdd} disabled={!item.isAvailable} style={adding ? menuStyles.addedBtn : menuStyles.addBtn}>
        {!item.isAvailable ? 'Unavailable' : adding ? '✓ Added' : '+ Add'}
      </button>
    </div>
  );
};

const RestaurantDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState({});
  const [reviews, setReviews] = useState([]);
  const [activeTab, setActiveTab] = useState('menu');
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [restRes, menuRes, revRes] = await Promise.all([
          restaurantAPI.getOne(id),
          restaurantAPI.getMenu(id),
          reviewAPI.getForRestaurant(id),
        ]);
        setRestaurant(restRes.data.data);
        setMenu(menuRes.data.data);
        setReviews(revRes.data.data);
        const cats = Object.keys(menuRes.data.data);
        if (cats.length) setActiveCategory(cats[0]);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  if (loading) return <div style={{ textAlign: 'center', padding: 60, fontSize: 18 }}>Loading...</div>;
  if (!restaurant) return <div style={{ textAlign: 'center', padding: 60 }}>Restaurant not found</div>;

  const categories = Object.keys(menu);

  return (
    <div style={detailStyles.page}>
      {/* Hero */}
      <div style={detailStyles.hero}>
        <img src={restaurant.coverImage || `https://picsum.photos/seed/${id}/1200/400`}
          alt={restaurant.name} style={detailStyles.heroImg}
          onError={(e) => { e.target.src = 'https://picsum.photos/1200/400'; }} />
        <div style={detailStyles.heroOverlay}>
          <div style={detailStyles.heroContent}>
            <h1 style={detailStyles.heroTitle}>{restaurant.name}</h1>
            <p style={detailStyles.heroCuisine}>{restaurant.cuisine?.join(' • ')}</p>
            <div style={detailStyles.heroMeta}>
              <span>⭐ {restaurant.avgRating?.toFixed(1)} ({restaurant.totalReviews} reviews)</span>
              <span>🕐 {restaurant.avgDeliveryTime} min</span>
              <span>₹{restaurant.deliveryFee} delivery</span>
              <span style={{ color: restaurant.isOpen ? '#4caf50' : '#e44d26' }}>
                {restaurant.isOpen ? '● Open' : '● Closed'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={detailStyles.tabBar}>
        {['menu', 'reviews', 'info'].map((t) => (
          <button key={t} onClick={() => setActiveTab(t)}
            style={{ ...detailStyles.tab, ...(activeTab === t ? detailStyles.tabActive : {}) }}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div style={detailStyles.body}>
        {/* Menu Tab */}
        {activeTab === 'menu' && (
          <div style={detailStyles.menuLayout}>
            {/* Category sidebar */}
            {categories.length > 1 && (
              <div style={detailStyles.catSidebar}>
                {categories.map((cat) => (
                  <button key={cat} onClick={() => setActiveCategory(cat)}
                    style={{ ...detailStyles.catBtn, ...(activeCategory === cat ? detailStyles.catBtnActive : {}) }}>
                    {cat} <span style={{ color: '#aaa', fontSize: 12 }}>({menu[cat].length})</span>
                  </button>
                ))}
              </div>
            )}
            <div style={{ flex: 1 }}>
              {(activeCategory ? [activeCategory] : categories).map((cat) => (
                <div key={cat}>
                  <h3 style={detailStyles.catHeading}>{cat}</h3>
                  {menu[cat].map((item) => (
                    <MenuItem key={item._id} item={item} restaurantId={id} restaurantName={restaurant.name} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews Tab */}
        {activeTab === 'reviews' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0 }}>Customer Reviews</h2>
              {isAuthenticated && (
                <button onClick={() => navigate('/review/new?restaurantId=' + id)} style={detailStyles.writeReviewBtn}>
                  ✍️ Write a Review
                </button>
              )}
            </div>
            {reviews.length === 0 ? (
              <p style={{ color: '#888' }}>No reviews yet. Be the first!</p>
            ) : reviews.map((rev) => (
              <div key={rev._id} style={detailStyles.reviewCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <strong>{rev.customer?.name}</strong>
                    <span style={detailStyles.badge}>{rev.customer?.reviewBadge}</span>
                  </div>
                  <div style={{ color: '#f59e0b' }}>{'★'.repeat(rev.overallRating)}{'☆'.repeat(5 - rev.overallRating)}</div>
                </div>
                {rev.title && <p style={{ fontWeight: 600, margin: '8px 0 4px' }}>{rev.title}</p>}
                <p style={{ color: '#555', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{rev.body}</p>
                {rev.autoTags?.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {rev.autoTags.map((t) => <span key={t} style={detailStyles.autoTag}>#{t}</span>)}
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#aaa', marginTop: 8 }}>
                  +{rev.pointsEarned} pts • {new Date(rev.createdAt).toLocaleDateString()}
                </div>
                {rev.merchantResponse && (
                  <div style={detailStyles.merchantReply}>
                    <strong>Owner's reply:</strong> {rev.merchantResponse.text}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Info Tab */}
        {activeTab === 'info' && (
          <div style={{ maxWidth: 600 }}>
            <h3>About {restaurant.name}</h3>
            <p style={{ color: '#555', lineHeight: 1.7 }}>{restaurant.description || 'No description available.'}</p>
            <h4>Address</h4>
            <p style={{ color: '#555' }}>
              {restaurant.address?.street}, {restaurant.address?.city}, {restaurant.address?.state} {restaurant.address?.zip}
            </p>
            {restaurant.acceptsReservations && (
              <div style={detailStyles.reservationBox}>
                <h4>📅 Table Reservations</h4>
                <p>This restaurant accepts table reservations.</p>
                <button onClick={() => navigate(`/reserve/${id}`)} style={detailStyles.writeReviewBtn}>
                  Make a Reservation
                </button>
              </div>
            )}
            {restaurant.upcomingEvents?.length > 0 && (
              <div>
                <h4>🎉 Upcoming Events</h4>
                {restaurant.upcomingEvents.map((ev, i) => (
                  <div key={i} style={detailStyles.eventCard}>
                    <strong>{ev.title}</strong>
                    <p style={{ color: '#555', fontSize: 13, margin: '4px 0' }}>{ev.description}</p>
                    <div style={{ fontSize: 13, color: '#888' }}>
                      📅 {new Date(ev.date).toLocaleDateString()} | ₹{ev.price} | {ev.maxCapacity - ev.registeredCount} seats left
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const menuStyles = {
  item: { display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0', borderBottom: '1px solid #f0f0f0' },
  itemInfo: { flex: 1 },
  itemName: { margin: 0, fontSize: 15, fontWeight: 600, color: '#1a1a1a' },
  itemDesc: { color: '#777', fontSize: 13, margin: '4px 0 6px', lineHeight: 1.5 },
  price: { fontWeight: 700, color: '#e44d26', fontSize: 16 },
  popularBadge: { background: '#fff3e0', color: '#e65100', fontSize: 11, padding: '2px 7px', borderRadius: 10 },
  itemImg: { width: 80, height: 80, objectFit: 'cover', borderRadius: 8 },
  addBtn: { padding: '8px 18px', background: '#e44d26', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700, minWidth: 70 },
  addedBtn: { padding: '8px 18px', background: '#4caf50', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, minWidth: 70 },
};

const detailStyles = {
  page: { maxWidth: 1100, margin: '0 auto', paddingBottom: 60 },
  hero: { position: 'relative', height: 280, overflow: 'hidden', borderRadius: '0 0 16px 16px' },
  heroImg: { width: '100%', height: '100%', objectFit: 'cover' },
  heroOverlay: { position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 50%)' },
  heroContent: { position: 'absolute', bottom: 24, left: 24, color: '#fff' },
  heroTitle: { fontSize: 32, fontWeight: 800, margin: '0 0 6px' },
  heroCuisine: { color: 'rgba(255,255,255,0.8)', margin: '0 0 10px', fontSize: 14 },
  heroMeta: { display: 'flex', gap: 20, fontSize: 14, flexWrap: 'wrap' },
  tabBar: { display: 'flex', gap: 4, padding: '16px 24px', borderBottom: '2px solid #f0f0f0' },
  tab: { padding: '9px 24px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 15, fontWeight: 500, color: '#888', borderRadius: '8px 8px 0 0' },
  tabActive: { color: '#e44d26', borderBottom: '2px solid #e44d26', fontWeight: 700 },
  body: { padding: '24px' },
  menuLayout: { display: 'flex', gap: 24 },
  catSidebar: { width: 180, flexShrink: 0 },
  catBtn: { display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, borderRadius: 8, marginBottom: 4, color: '#555' },
  catBtnActive: { background: '#fff0e8', color: '#e44d26', fontWeight: 700 },
  catHeading: { fontSize: 18, fontWeight: 700, color: '#1a1a1a', margin: '0 0 12px', paddingBottom: 8, borderBottom: '2px solid #f0f0f0' },
  reviewCard: { background: '#f9f9f9', borderRadius: 10, padding: '14px 16px', marginBottom: 12 },
  badge: { background: '#fff3e0', color: '#e65100', fontSize: 11, padding: '2px 8px', borderRadius: 10, marginLeft: 8 },
  autoTag: { background: '#e8f5e9', color: '#2e7d32', fontSize: 11, padding: '2px 8px', borderRadius: 10 },
  merchantReply: { background: '#f0f4ff', borderLeft: '3px solid #3f51b5', padding: '8px 12px', marginTop: 10, borderRadius: '0 8px 8px 0', fontSize: 13, color: '#3f51b5' },
  writeReviewBtn: { padding: '9px 20px', background: '#e44d26', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 },
  reservationBox: { background: '#f0f7ff', borderRadius: 10, padding: 16, marginTop: 16 },
  eventCard: { background: '#fff8f0', borderRadius: 10, padding: '12px 16px', marginBottom: 10, border: '1px solid #ffe0b2' },
};

export default RestaurantDetailPage;
