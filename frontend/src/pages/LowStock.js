import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function LowStock() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restockModal, setRestockModal] = useState(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockLoading, setRestockLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchLowStock();
  }, []);

  const fetchLowStock = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/products/low-stock');
      setItems(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRestock = async () => {
    if (!restockQty || isNaN(restockQty) || Number(restockQty) <= 0) {
      return alert('Enter a valid quantity.');
    }
    setRestockLoading(true);
    try {
      await axios.patch(`/api/products/${restockModal._id}/stock`, {
        adjustment: Number(restockQty),
        type: 'add',
      });
      setSuccessMsg(`✓ Restocked ${restockModal.name} by ${restockQty} ${restockModal.unit}`);
      setRestockModal(null);
      setRestockQty('');
      fetchLowStock();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'Restock failed.');
    } finally {
      setRestockLoading(false);
    }
  };

  const urgencyLevel = (item) => {
    if (item.quantity === 0) return { label: 'Out of Stock', class: 'badge-red', priority: 3 };
    if (item.quantity <= Math.floor(item.lowStockThreshold * 0.3)) return { label: 'Critical', class: 'badge-red', priority: 2 };
    return { label: 'Low Stock', class: 'badge-orange', priority: 1 };
  };

  const sorted = [...items].sort((a, b) => urgencyLevel(b).priority - urgencyLevel(a).priority);
  const outOfStock = items.filter(i => i.quantity === 0).length;
  const critical = items.filter(i => i.quantity > 0 && i.quantity <= Math.floor(i.lowStockThreshold * 0.3)).length;

  return (
    <>
      <div className="page-header">
        <h1>Low Stock Alerts</h1>
        <p>Monitor and restock items before they run out.</p>
      </div>

      <div className="page-content">
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        {/* Summary Banners */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          <div className="stat-card" style={{ borderColor: items.length > 0 ? 'rgba(255,169,77,0.3)' : 'var(--border)' }}>
            <div className="stat-card-top"><div className="stat-icon orange">⚠️</div></div>
            <div className="stat-value mono">{items.length}</div>
            <div className="stat-label">Total Alerts</div>
          </div>
          <div className="stat-card" style={{ borderColor: critical > 0 ? 'rgba(255,107,107,0.3)' : 'var(--border)' }}>
            <div className="stat-card-top"><div className="stat-icon red">🔴</div></div>
            <div className="stat-value mono">{critical}</div>
            <div className="stat-label">Critical (≤30% threshold)</div>
          </div>
          <div className="stat-card" style={{ borderColor: outOfStock > 0 ? 'rgba(255,107,107,0.5)' : 'var(--border)' }}>
            <div className="stat-card-top"><div className="stat-icon red">❌</div></div>
            <div className="stat-value mono">{outOfStock}</div>
            <div className="stat-label">Out of Stock</div>
          </div>
        </div>

        <div className="table-container">
          <div className="table-header">
            <h3>Items Requiring Attention</h3>
            <button className="btn btn-secondary" onClick={fetchLowStock}>↻ Refresh</button>
          </div>

          {loading ? (
            <div className="loading">Checking stock levels...</div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <div className="icon">✅</div>
              <p>All items are well-stocked! No alerts at this time.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Current Stock</th>
                  <th>Threshold</th>
                  <th>Deficit</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map(item => {
                  const urgency = urgencyLevel(item);
                  const deficit = Math.max(0, item.lowStockThreshold - item.quantity);
                  const stockPct = item.lowStockThreshold > 0
                    ? Math.min(100, (item.quantity / item.lowStockThreshold) * 100)
                    : 100;

                  return (
                    <tr key={item._id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{item.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.sku}</div>
                      </td>
                      <td><span className="badge badge-blue">{item.category}</span></td>
                      <td>
                        <div>
                          <span className={`mono ${item.quantity === 0 ? 'text-red' : 'text-orange'}`} style={{ fontWeight: 700, fontSize: 16 }}>
                            {item.quantity}
                          </span>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>{item.unit}</span>
                        </div>
                        {/* Stock bar */}
                        <div style={{ width: 80, height: 4, background: 'var(--bg-hover)', borderRadius: 2, marginTop: 5 }}>
                          <div style={{
                            width: `${stockPct}%`, height: '100%',
                            background: item.quantity === 0 ? 'var(--accent-red)' : 'var(--accent-orange)',
                            borderRadius: 2, transition: 'width 0.3s',
                          }} />
                        </div>
                      </td>
                      <td className="mono">{item.lowStockThreshold} {item.unit}</td>
                      <td>
                        <span className="text-red mono" style={{ fontWeight: 500 }}>−{deficit} {item.unit}</span>
                      </td>
                      <td><span className={`badge ${urgency.class}`}>{urgency.label}</span></td>
                      <td>
                        <button
                          className="btn btn-primary"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          onClick={() => { setRestockModal(item); setRestockQty(''); }}
                        >
                          + Restock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Restock Modal */}
      {restockModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setRestockModal(null)}>
          <div className="modal" style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3>Restock — {restockModal.name}</h3>
              <button className="modal-close" onClick={() => setRestockModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', padding: '12px 16px', marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Current Stock</span>
                  <span className={`mono ${restockModal.quantity === 0 ? 'text-red' : 'text-orange'}`} style={{ fontWeight: 600 }}>
                    {restockModal.quantity} {restockModal.unit}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Threshold</span>
                  <span className="mono">{restockModal.lowStockThreshold} {restockModal.unit}</span>
                </div>
              </div>
              <div className="form-group">
                <label>Quantity to Add ({restockModal.unit})</label>
                <input
                  type="number"
                  min="1"
                  value={restockQty}
                  onChange={e => setRestockQty(e.target.value)}
                  placeholder={`Suggested: ${restockModal.lowStockThreshold - restockModal.quantity + 10}`}
                  autoFocus
                />
              </div>
              {restockQty && (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  New stock will be: <strong className="mono text-green">{restockModal.quantity + Number(restockQty)} {restockModal.unit}</strong>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRestockModal(null)}>Cancel</button>
              <button className="btn btn-success" onClick={handleRestock} disabled={restockLoading}>
                {restockLoading ? 'Updating...' : '✓ Confirm Restock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
