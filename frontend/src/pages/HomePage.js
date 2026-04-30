import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const HomePage = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={s.page}>
      {/* Hero */}
      <div style={s.hero}>
        <div style={s.heroContent}>
          <h1 style={s.heroTitle}>
            Discover. Order.<br />Enjoy.
          </h1>
          <p style={s.heroSub}>
            Food delivery, table reservations & event discovery — all in one place.
          </p>
          <div style={s.heroBtns}>
            <button onClick={() => navigate('/restaurants')} style={s.primaryBtn}>
              🍜 Find Restaurants
            </button>
            {!isAuthenticated && (
              <Link to="/register" style={s.secondaryBtn}>Get Started Free</Link>
            )}
            {isAuthenticated && user?.role === 'merchant' && (
              <Link to="/dashboard" style={s.secondaryBtn}>Merchant Dashboard</Link>
            )}
          </div>
        </div>
        <div style={s.heroEmoji}>🍜🍕🍣</div>
      </div>

      {/* Features */}
      <div style={s.section}>
        <h2 style={s.sectionTitle}>Everything in One Platform</h2>
        <div style={s.featureGrid}>
          {[
            { icon:'🛵', title:'Fast Delivery', desc:'Real-time tracking with live GPS. Know exactly where your food is.' },
            { icon:'📅', title:'Table Reservations', desc:'Book your favourite restaurant table in seconds.' },
            { icon:'🎉', title:'Events & Experiences', desc:'Discover food events, festivals, and special dining experiences.' },
            { icon:'🏅', title:'Earn Reward Points', desc:'Write reviews, earn points and unlock exclusive foodie badges.' },
            { icon:'📍', title:'Discover Nearby', desc:'Geolocation-powered search finds the best spots around you.' },
            { icon:'💳', title:'Multiple Payments', desc:'Pay by UPI, card, or cash — completely your choice.' },
          ].map((f) => (
            <div key={f.title} style={s.featureCard}>
              <div style={s.featureIcon}>{f.icon}</div>
              <h3 style={s.featureTitle}>{f.title}</h3>
              <p style={s.featureDesc}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div style={s.cta}>
        <h2 style={s.ctaTitle}>Ready to get started?</h2>
        <p style={s.ctaSub}>Join thousands of food lovers today</p>
        <div style={{ display:'flex', gap:16, justifyContent:'center', flexWrap:'wrap' }}>
          {!isAuthenticated
            ? <><Link to="/register" style={s.ctaBtn}>Sign Up Free</Link>
                <Link to="/login" style={s.ctaBtnOutline}>Login</Link></>
            : <Link to="/restaurants" style={s.ctaBtn}>Browse Restaurants</Link>
          }
        </div>
      </div>
    </div>
  );
};

const s = {
  page: { maxWidth:1200, margin:'0 auto' },
  hero: { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'60px 24px', background:'linear-gradient(135deg,#fff8f0 0%,#fff 100%)', borderRadius:'0 0 24px 24px', flexWrap:'wrap', gap:32 },
  heroContent: { flex:1, minWidth:280 },
  heroTitle: { fontSize:52, fontWeight:900, lineHeight:1.1, margin:'0 0 16px', color:'#1a1a1a' },
  heroSub: { fontSize:18, color:'#666', marginBottom:32, lineHeight:1.6 },
  heroBtns: { display:'flex', gap:16, flexWrap:'wrap' },
  primaryBtn: { padding:'14px 32px', background:'linear-gradient(135deg,#e44d26,#c13a1a)', color:'#fff', border:'none', borderRadius:10, fontSize:16, fontWeight:700, cursor:'pointer' },
  secondaryBtn: { padding:'14px 28px', background:'#fff', border:'2px solid #e44d26', color:'#e44d26', borderRadius:10, fontSize:16, fontWeight:700, textDecoration:'none', display:'inline-flex', alignItems:'center' },
  heroEmoji: { fontSize:80, letterSpacing:8 },
  section: { padding:'56px 24px' },
  sectionTitle: { fontSize:32, fontWeight:800, textAlign:'center', margin:'0 0 36px', color:'#1a1a1a' },
  featureGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:20 },
  featureCard: { background:'#fff', borderRadius:14, padding:'24px', boxShadow:'0 2px 12px rgba(0,0,0,0.07)', transition:'transform 0.2s' },
  featureIcon: { fontSize:40, marginBottom:14 },
  featureTitle: { fontSize:18, fontWeight:700, margin:'0 0 8px', color:'#1a1a1a' },
  featureDesc: { color:'#666', fontSize:14, lineHeight:1.6, margin:0 },
  cta: { background:'linear-gradient(135deg,#e44d26,#c13a1a)', padding:'60px 24px', textAlign:'center', borderRadius:20, margin:'0 24px 60px' },
  ctaTitle: { color:'#fff', fontSize:34, fontWeight:800, margin:'0 0 10px' },
  ctaSub: { color:'rgba(255,255,255,0.85)', fontSize:16, marginBottom:32 },
  ctaBtn: { padding:'14px 36px', background:'#fff', color:'#e44d26', borderRadius:10, fontWeight:800, textDecoration:'none', fontSize:16 },
  ctaBtnOutline: { padding:'14px 30px', border:'2px solid rgba(255,255,255,0.8)', color:'#fff', borderRadius:10, fontWeight:700, textDecoration:'none', fontSize:16 },
};

export default HomePage;
