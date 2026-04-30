import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.logo}>🍜 FoodPlatform</Link>

      <div style={styles.links}>
        <Link to="/restaurants" style={styles.link}>Restaurants</Link>
        {isAuthenticated && user?.role === 'merchant' && (
          <Link to="/dashboard" style={styles.link}>Dashboard</Link>
        )}
        {isAuthenticated && user?.role === 'customer' && (
          <>
            <Link to="/orders" style={styles.link}>My Orders</Link>
            <Link to="/cart" style={{ ...styles.link, ...styles.cartBtn }}>
              🛒 Cart {totalItems > 0 && <span style={styles.badge}>{totalItems}</span>}
            </Link>
          </>
        )}
        {isAuthenticated ? (
          <div style={styles.userMenu}>
            <button onClick={() => setMenuOpen(!menuOpen)} style={styles.userBtn}>
              {user?.name?.split(' ')[0]} ▾
            </button>
            {menuOpen && (
              <div style={styles.dropdown}>
                <div style={styles.dropdownItem}>{user?.email}</div>
                <div style={styles.dropdownItem}>🏅 {user?.reviewBadge}</div>
                <hr style={{ margin: '4px 0' }} />
                <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link to="/login" style={styles.link}>Login</Link>
            <Link to="/register" style={{ ...styles.link, ...styles.registerBtn }}>Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

const styles = {
  nav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 24px', background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', position: 'sticky', top: 0, zIndex: 100 },
  logo: { fontSize: 22, fontWeight: 700, color: '#e44d26', textDecoration: 'none' },
  links: { display: 'flex', alignItems: 'center', gap: 16 },
  link: { color: '#333', textDecoration: 'none', fontWeight: 500, fontSize: 15 },
  cartBtn: { position: 'relative', background: '#fff8f0', padding: '6px 14px', borderRadius: 20 },
  badge: { background: '#e44d26', color: '#fff', borderRadius: '50%', padding: '2px 6px', fontSize: 11, marginLeft: 4 },
  registerBtn: { background: '#e44d26', color: '#fff', padding: '7px 16px', borderRadius: 20 },
  userMenu: { position: 'relative' },
  userBtn: { background: 'none', border: '1px solid #ddd', borderRadius: 20, padding: '6px 14px', cursor: 'pointer', fontWeight: 500 },
  dropdown: { position: 'absolute', right: 0, top: 40, background: '#fff', border: '1px solid #eee', borderRadius: 8, padding: 8, minWidth: 180, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', zIndex: 200 },
  dropdownItem: { padding: '6px 8px', fontSize: 13, color: '#555' },
  logoutBtn: { width: '100%', background: '#fff0f0', border: 'none', color: '#e44d26', padding: '8px', cursor: 'pointer', borderRadius: 6, fontWeight: 600 },
};

export default Navbar;
