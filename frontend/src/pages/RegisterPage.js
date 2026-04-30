import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await register(form);
      navigate(user.role === 'merchant' ? '/dashboard' : '/restaurants');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const s = {
    page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #fff8f0 0%, #ffe0c8 100%)' },
    card: { background: '#fff', borderRadius: 16, padding: '40px', width: '100%', maxWidth: 440, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' },
    title: { fontSize: 26, fontWeight: 700, color: '#1a1a1a', margin: '8px 0 4px', textAlign: 'center' },
    error: { background: '#fff0f0', color: '#e44d26', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 14 },
    field: { marginBottom: 14 },
    label: { display: 'block', fontWeight: 600, marginBottom: 5, color: '#333', fontSize: 14 },
    input: { width: '100%', padding: '11px 14px', border: '1.5px solid #e0e0e0', borderRadius: 8, fontSize: 15, outline: 'none', boxSizing: 'border-box' },
    select: { width: '100%', padding: '11px 14px', border: '1.5px solid #e0e0e0', borderRadius: 8, fontSize: 15, outline: 'none', boxSizing: 'border-box', background: '#fff' },
    btn: { width: '100%', padding: '13px', background: '#e44d26', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer', marginTop: 8 },
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 40 }}>🍜</div>
          <h1 style={s.title}>Create Account</h1>
        </div>
        {error && <div style={s.error}>{error}</div>}
        <form onSubmit={handleSubmit}>
          {[['Name', 'name', 'text', 'Your full name'], ['Email', 'email', 'email', 'your@email.com'], ['Phone', 'phone', 'tel', '+91 9876543210']].map(([label, key, type, ph]) => (
            <div key={key} style={s.field}>
              <label style={s.label}>{label}</label>
              <input type={type} placeholder={ph} required={key !== 'phone'} style={s.input}
                value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </div>
          ))}
          <div style={s.field}>
            <label style={s.label}>Password</label>
            <input type="password" placeholder="Min 6 characters" required minLength={6} style={s.input}
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div style={s.field}>
            <label style={s.label}>I am a</label>
            <select style={s.select} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="customer">Customer</option>
              <option value="merchant">Restaurant Owner / Merchant</option>
              <option value="courier">Delivery Partner</option>
            </select>
          </div>
          <button type="submit" disabled={loading} style={s.btn}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 16 }}>
          Already have an account? <Link to="/login" style={{ color: '#e44d26' }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
