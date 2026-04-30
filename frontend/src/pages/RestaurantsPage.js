import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { restaurantAPI } from '../services/api';

const CUISINES = ['All', 'Indian', 'Chinese', 'Italian', 'Mexican', 'American', 'Japanese', 'Fast Food', 'Desserts'];

const StarRating = ({ rating }) => (
  <span style={{ color: '#f59e0b', fontWeight: 600, fontSize: 13 }}>
    {'★'.repeat(Math.round(rating))}{'☆'.repeat(5 - Math.round(rating))} {rating?.toFixed(1)}
  </span>
);

const RestaurantCard = ({ r }) => (
  <Link to={`/restaurants/${r._id}`} style={cardStyles.link}>
    <div style={cardStyles.card}>
      <div style={cardStyles.imgWrap}>
        <img
          src={r.coverImage || `https://picsum.photos/seed/${r._id}/400/220`}
          alt={r.name} style={cardStyles.img}
          onError={(e) => { e.target.src = 'https://picsum.photos/400/220'; }}
        />
        {!r.isOpen && <div style={cardStyles.closedBadge}>Closed</div>}
        {r.acceptsReservations && <div style={cardStyles.resBadge}>📅 Reservations</div>}
      </div>
      <div style={cardStyles.body}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <h3 style={cardStyles.name}>{r.name}</h3>
          <StarRating rating={r.avgRating} />
        </div>
        <p style={cardStyles.cuisine}>{r.cuisine?.join(' • ')}</p>
        <p style={cardStyles.desc}>{r.description}</p>
        <div style={cardStyles.meta}>
          <span>🕐 {r.avgDeliveryTime} min</span>
          <span>₹{r.deliveryFee} delivery</span>
          {r.distanceKm !== undefined && <span>📍 {r.distanceKm} km</span>}
          <span>Min ₹{r.minOrderAmount}</span>
        </div>
        {r.tags?.length > 0 && (
          <div style={cardStyles.tags}>
            {r.tags.slice(0, 3).map((t) => <span key={t} style={cardStyles.tag}>#{t}</span>)}
          </div>
        )}
      </div>
    </div>
  </Link>
);

const RestaurantsPage = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ cuisine: 'All', minRating: '', search: '', useGeo: false });
  const [userLocation, setUserLocation] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchRestaurants = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      const params = {
        page,
        limit: 9,
        ...(filters.cuisine !== 'All' && { cuisine: filters.cuisine }),
        ...(filters.minRating && { minRating: filters.minRating }),
        ...(filters.search && { search: filters.search }),
      };

      if (filters.useGeo && userLocation) {
        res = await restaurantAPI.getNearby({ ...params, lat: userLocation[0], lng: userLocation[1], maxDistance: 15000 });
      } else {
        res = await restaurantAPI.getAll(params);
      }
      setRestaurants(res.data.data);
      setTotalPages(res.data.pages || 1);
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  }, [filters, page, userLocation]);

  useEffect(() => { fetchRestaurants(); }, [fetchRestaurants]);

  const enableGeo = () => {
    if (!navigator.geolocation) return alert('Geolocation not supported');
    navigator.geolocation.getCurrentPosition(
      (pos) => { setUserLocation([pos.coords.latitude, pos.coords.longitude]); setFilters((f) => ({ ...f, useGeo: true })); },
      () => alert('Could not get location')
    );
  };

  return (
    <div style={pageStyles.page}>
      {/* Header */}
      <div style={pageStyles.header}>
        <h1 style={pageStyles.title}>Find Great Food</h1>
        <p style={pageStyles.subtitle}>Discover restaurants near you</p>
      </div>

      {/* Filters */}
      <div style={pageStyles.filters}>
        <input
          type="text" placeholder="🔍 Search restaurants..."
          style={pageStyles.searchInput}
          value={filters.search}
          onChange={(e) => { setFilters((f) => ({ ...f, search: e.target.value })); setPage(1); }}
        />
        <div style={pageStyles.cuisineRow}>
          {CUISINES.map((c) => (
            <button key={c}
              style={{ ...pageStyles.chip, ...(filters.cuisine === c ? pageStyles.chipActive : {}) }}
              onClick={() => { setFilters((f) => ({ ...f, cuisine: c })); setPage(1); }}>
              {c}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <select style={pageStyles.select} value={filters.minRating}
            onChange={(e) => { setFilters((f) => ({ ...f, minRating: e.target.value })); setPage(1); }}>
            <option value="">All ratings</option>
            <option value="4.5">4.5+ ⭐</option>
            <option value="4">4.0+ ⭐</option>
            <option value="3.5">3.5+ ⭐</option>
          </select>
          <button onClick={enableGeo} style={{ ...pageStyles.geoBtn, ...(filters.useGeo ? pageStyles.geoBtnActive : {}) }}>
            📍 {filters.useGeo ? 'Near Me (On)' : 'Near Me'}
          </button>
          {filters.useGeo && (
            <button onClick={() => setFilters((f) => ({ ...f, useGeo: false }))} style={pageStyles.clearBtn}>
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div style={pageStyles.loader}>Loading restaurants...</div>
      ) : restaurants.length === 0 ? (
        <div style={pageStyles.empty}>No restaurants found. Try different filters.</div>
      ) : (
        <>
          <div style={pageStyles.grid}>
            {restaurants.map((r) => <RestaurantCard key={r._id} r={r} />)}
          </div>
          {totalPages > 1 && (
            <div style={pageStyles.pagination}>
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={pageStyles.pageBtn}>← Prev</button>
              <span style={{ padding: '0 16px' }}>Page {page} of {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={pageStyles.pageBtn}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const cardStyles = {
  link: { textDecoration: 'none', color: 'inherit' },
  card: { background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer' },
  imgWrap: { position: 'relative', height: 180, overflow: 'hidden' },
  img: { width: '100%', height: '100%', objectFit: 'cover' },
  closedBadge: { position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,0.7)', color: '#fff', padding: '3px 10px', borderRadius: 12, fontSize: 12 },
  resBadge: { position: 'absolute', top: 8, right: 8, background: '#4caf50', color: '#fff', padding: '3px 10px', borderRadius: 12, fontSize: 11 },
  body: { padding: '14px 16px 16px' },
  name: { margin: 0, fontSize: 17, fontWeight: 700, color: '#1a1a1a' },
  cuisine: { color: '#888', fontSize: 13, margin: '4px 0 6px' },
  desc: { color: '#555', fontSize: 13, margin: '0 0 10px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  meta: { display: 'flex', gap: 12, fontSize: 12, color: '#666', flexWrap: 'wrap' },
  tags: { display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  tag: { background: '#fff0e8', color: '#e44d26', padding: '2px 8px', borderRadius: 10, fontSize: 11 },
};

const pageStyles = {
  page: { maxWidth: 1200, margin: '0 auto', padding: '24px 16px' },
  header: { textAlign: 'center', marginBottom: 28 },
  title: { fontSize: 36, fontWeight: 800, color: '#1a1a1a', margin: 0 },
  subtitle: { color: '#888', fontSize: 16, marginTop: 6 },
  filters: { background: '#fff', borderRadius: 12, padding: '20px', marginBottom: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', gap: 14 },
  searchInput: { width: '100%', padding: '12px 16px', border: '1.5px solid #e0e0e0', borderRadius: 8, fontSize: 15, outline: 'none', boxSizing: 'border-box' },
  cuisineRow: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  chip: { padding: '6px 14px', borderRadius: 20, border: '1.5px solid #e0e0e0', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500 },
  chipActive: { background: '#e44d26', color: '#fff', borderColor: '#e44d26' },
  select: { padding: '9px 14px', border: '1.5px solid #e0e0e0', borderRadius: 8, fontSize: 14, outline: 'none', background: '#fff' },
  geoBtn: { padding: '9px 16px', border: '1.5px solid #e0e0e0', borderRadius: 8, cursor: 'pointer', fontSize: 14, background: '#fff', fontWeight: 500 },
  geoBtnActive: { background: '#e44d26', color: '#fff', borderColor: '#e44d26' },
  clearBtn: { padding: '9px 12px', border: 'none', background: '#f5f5f5', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 },
  loader: { textAlign: 'center', padding: '60px', color: '#888', fontSize: 18 },
  empty: { textAlign: 'center', padding: '60px', color: '#888', fontSize: 16 },
  pagination: { display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: 32, gap: 8 },
  pageBtn: { padding: '9px 20px', border: '1.5px solid #e0e0e0', borderRadius: 8, cursor: 'pointer', background: '#fff', fontWeight: 500 },
};

export default RestaurantsPage;
