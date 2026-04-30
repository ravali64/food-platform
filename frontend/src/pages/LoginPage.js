import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'merchant' ? '/dashboard' : '/restaurants');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.icon}>🍜</div>
          <h1 style={styles.title}>Welcome Back</h1>
          <p style={styles.subtitle}>Sign in to continue</p>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              type="email" required style={styles.input}
              placeholder="your@email.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password" required style={styles.input}
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <button type="submit" disabled={loading} style={styles.btn}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={styles.hint}>
          <strong>Demo accounts:</strong><br />
          customer@test.com / password123<br />
          merchant1@test.com / password123
        </div>

        <p style={{ textAlign: 'center', marginTop: 16 }}>
          Don't have an account? <Link to="/register" style={{ color: '#e44d26' }}>Register</Link>
        </p>
      </div>
    </div>
  );
};

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #fff8f0 0%, #ffe0c8 100%)' },
  card: { background: '#fff', borderRadius: 16, padding: '40px', width: '100%', maxWidth: 420, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' },
  header: { textAlign: 'center', marginBottom: 28 },
  icon: { fontSize: 48 },
  title: { fontSize: 28, fontWeight: 700, color: '#1a1a1a', margin: '8px 0 4px' },
  subtitle: { color: '#888', fontSize: 15 },
  error: { background: '#fff0f0', color: '#e44d26', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 14 },
  field: { marginBottom: 16 },
  label: { display: 'block', fontWeight: 600, marginBottom: 6, color: '#333', fontSize: 14 },
  input: { width: '100%', padding: '11px 14px', border: '1.5px solid #e0e0e0', borderRadius: 8, fontSize: 15, outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' },
  btn: { width: '100%', padding: '13px', background: '#e44d26', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer', marginTop: 8 },
  hint: { background: '#f9f9f9', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#666', marginTop: 16, lineHeight: 1.7 },
};

export default LoginPage;
