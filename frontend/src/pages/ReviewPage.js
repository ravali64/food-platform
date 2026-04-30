import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { reviewAPI, orderAPI } from '../services/api';

const StarPicker = ({ value, onChange, label }) => (
  <div style={{ marginBottom: 16 }}>
    <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6, color: '#333' }}>{label}</div>
    <div style={{ display: 'flex', gap: 6 }}>
      {[1,2,3,4,5].map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)}
          style={{ fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', padding: 2,
            color: n <= value ? '#f59e0b' : '#e5e7eb', transition: 'transform 0.1s' }}>
          ★
        </button>
      ))}
    </div>
  </div>
);

const ReviewPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const restaurantId = searchParams.get('restaurantId');

  const [suggestions, setSuggestions] = useState(null);
  const [order, setOrder] = useState(null);
  const [form, setForm] = useState({ overallRating: 0, foodRating: 0, serviceRating: 0, deliveryRating: 0, title: '', body: '' });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [wordCount, setWordCount] = useState(0);
  const [pointsPreview, setPointsPreview] = useState(0);

  useEffect(() => {
    if (restaurantId) reviewAPI.getSuggestions(restaurantId).then(({ data }) => setSuggestions(data.data)).catch(() => {});
    if (orderId) orderAPI.getOne(orderId).then(({ data }) => setOrder(data.data)).catch(() => {});
  }, [restaurantId, orderId]);

  const calcPreviewPoints = (body) => {
    const wc = body.trim().split(/\s+/).filter(Boolean).length;
    setWordCount(wc);
    let pts = 0;
    if (wc >= 10) pts += 5;
    if (wc >= 30) pts += 10;
    if (wc >= 60) pts += 15;
    if (wc >= 100) pts += 20;
    setPointsPreview(pts);
  };

  const handleBodyChange = (e) => {
    setForm({ ...form, body: e.target.value });
    calcPreviewPoints(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.overallRating === 0) return alert('Please give an overall rating');
    if (form.body.length < 10) return alert('Please write at least a short review');
    setLoading(true);
    try {
      const { data } = await reviewAPI.create({ ...form, orderId, images: [] });
      setSubmitted(data.gamification);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit review');
    } finally { setLoading(false); }
  };

  if (submitted) return (
    <div style={s.successPage}>
      <div style={s.successCard}>
        <div style={{ fontSize: 72 }}>🏅</div>
        <h2 style={{ fontSize: 26, fontWeight: 800, margin: '16px 0 8px' }}>Review Submitted!</h2>
        <p style={{ color: '#888', fontSize: 15 }}>{submitted.message}</p>
        <div style={s.pointsBox}>
          <div style={s.pointBig}>+{submitted.pointsEarned}</div>
          <div style={{ color: '#888', fontSize: 14 }}>points earned</div>
          <div style={s.badgePill}>{submitted.badge}</div>
          <div style={{ color: '#555', fontSize: 13 }}>Total: {submitted.totalPoints} pts</div>
        </div>
        <button onClick={() => navigate('/orders')} style={s.doneBtn}>Back to Orders</button>
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.container}>
        <h1 style={s.heading}>Write a Review</h1>
        {order && <p style={{ color: '#888', marginTop: -8 }}>Order #{order.orderNumber} · {order.restaurant?.name}</p>}

        <div style={s.layout}>
          {/* Form */}
          <form onSubmit={handleSubmit} style={s.form}>
            <div style={s.card}>
              <h3 style={s.sectionTitle}>⭐ Ratings</h3>
              <StarPicker label="Overall Rating *" value={form.overallRating} onChange={(v) => setForm({ ...form, overallRating: v })} />
              <StarPicker label="Food Quality" value={form.foodRating} onChange={(v) => setForm({ ...form, foodRating: v })} />
              <StarPicker label="Service" value={form.serviceRating} onChange={(v) => setForm({ ...form, serviceRating: v })} />
              <StarPicker label="Delivery" value={form.deliveryRating} onChange={(v) => setForm({ ...form, deliveryRating: v })} />
            </div>

            <div style={s.card}>
              <h3 style={s.sectionTitle}>✍️ Your Review</h3>
              <div style={s.field}>
                <label style={s.label}>Title (optional)</label>
                <input style={s.input} placeholder="Summarize your experience"
                  value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Review * <span style={{ color: '#888', fontWeight: 400 }}>({wordCount} words)</span></label>
                <textarea style={s.textarea} rows={5}
                  placeholder="Share your experience in detail to earn more points..."
                  value={form.body} onChange={handleBodyChange} />
              </div>

              {/* Points preview bar */}
              <div style={s.pointsPreview}>
                <div style={s.pointsLabel}>✨ Preview: you'll earn ~{pointsPreview} points</div>
                <div style={s.progressBar}>
                  <div style={{ ...s.progressFill, width: `${Math.min(100, (wordCount / 100) * 100)}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#bbb', marginTop: 4 }}>
                  <span>10 words = +5 pts</span><span>60 words = +15 pts</span><span>100 words = +20 pts</span>
                </div>
              </div>
            </div>

            <button type="submit" disabled={loading} style={s.submitBtn}>
              {loading ? 'Submitting...' : '📝 Submit Review'}
            </button>
          </form>

          {/* Suggestions Sidebar */}
          {suggestions && (
            <div style={s.sidebar}>
              <div style={s.card}>
                <h3 style={s.sectionTitle}>💡 Writing Tips</h3>
                {suggestions.prompts.map((p, i) => (
                  <div key={i} style={s.prompt} onClick={() => setForm({ ...form, body: form.body + (form.body ? ' ' : '') + p })}>
                    {p}
                  </div>
                ))}
              </div>
              <div style={s.card}>
                <h3 style={s.sectionTitle}>🔑 Keyword Suggestions</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {suggestions.keywords.map((kw) => (
                    <span key={kw} style={s.kwChip}
                      onClick={() => setForm({ ...form, body: form.body + (form.body ? ', ' : '') + kw })}>
                      + {kw}
                    </span>
                  ))}
                </div>
              </div>
              <div style={s.card}>
                <h3 style={s.sectionTitle}>🏆 Points Breakdown</h3>
                {Object.entries(suggestions.pointsBreakdown).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', color: '#555' }}>
                    <span>{k}</span><span style={{ fontWeight: 700, color: '#e44d26' }}>+{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const s = {
  page: { background: '#f8f9fa', minHeight: '100vh', padding: '24px 16px' },
  container: { maxWidth: 900, margin: '0 auto' },
  heading: { fontSize: 28, fontWeight: 800, margin: '0 0 4px' },
  layout: { display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, marginTop: 24, alignItems: 'start' },
  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  card: { background: '#fff', borderRadius: 12, padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' },
  sectionTitle: { margin: '0 0 14px', fontSize: 16, fontWeight: 700 },
  field: { marginBottom: 14 },
  label: { display: 'block', fontWeight: 600, marginBottom: 6, color: '#333', fontSize: 14 },
  input: { width: '100%', padding: '10px 14px', border: '1.5px solid #e0e0e0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box' },
  textarea: { width: '100%', padding: '10px 14px', border: '1.5px solid #e0e0e0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' },
  pointsPreview: { background: '#fff8f0', borderRadius: 8, padding: '12px 14px', marginTop: 12 },
  pointsLabel: { fontSize: 13, fontWeight: 600, color: '#e44d26', marginBottom: 6 },
  progressBar: { height: 6, background: '#f0e0d0', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', background: 'linear-gradient(90deg,#e44d26,#f59e0b)', borderRadius: 3, transition: 'width 0.3s' },
  submitBtn: { padding: '14px', background: 'linear-gradient(135deg,#e44d26,#c13a1a)', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer' },
  sidebar: { display: 'flex', flexDirection: 'column', gap: 14, position: 'sticky', top: 80 },
  prompt: { background: '#f9f9f9', border: '1px dashed #ddd', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: '#555', cursor: 'pointer', marginBottom: 8, lineHeight: 1.5 },
  kwChip: { background: '#fff0e8', color: '#e44d26', padding: '4px 12px', borderRadius: 16, fontSize: 12, cursor: 'pointer', fontWeight: 500 },
  successPage: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#fff8f0,#ffe0c8)' },
  successCard: { background: '#fff', borderRadius: 20, padding: '48px 40px', textAlign: 'center', maxWidth: 420, boxShadow: '0 12px 40px rgba(0,0,0,0.12)' },
  pointsBox: { background: '#fff8f0', borderRadius: 12, padding: '20px', margin: '20px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 },
  pointBig: { fontSize: 48, fontWeight: 900, color: '#e44d26', lineHeight: 1 },
  badgePill: { background: '#e44d26', color: '#fff', padding: '4px 20px', borderRadius: 20, fontSize: 13, fontWeight: 700, margin: '4px 0' },
  doneBtn: { padding: '12px 32px', background: '#e44d26', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer', marginTop: 8 },
};

export default ReviewPage;
