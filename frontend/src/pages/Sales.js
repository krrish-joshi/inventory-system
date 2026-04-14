import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function Sales() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');
  const [recentSales, setRecentSales] = useState([]);

  useEffect(() => {
    fetchProducts();
    fetchRecentSales();
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      setFilteredProducts(
        products.filter(p =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.sku.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    } else {
      setFilteredProducts([]);
    }
  }, [searchQuery, products]);

  const fetchProducts = async () => {
    const res = await axios.get('/api/products?limit=100');
    setProducts(res.data.data);
  };

  const fetchRecentSales = async () => {
    const res = await axios.get('/api/sales?limit=10');
    setRecentSales(res.data.data);
  };

  const addToCart = (product) => {
    const existing = cart.find(i => i.productId === product._id);
    if (existing) {
      if (existing.quantity >= product.quantity) return alert(`Only ${product.quantity} in stock!`);
      setCart(cart.map(i => i.productId === product._id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      if (product.quantity === 0) return alert('Out of stock!');
      setCart([...cart, {
        productId: product._id,
        name: product.name,
        price: product.price,
        stock: product.quantity,
        quantity: 1,
      }]);
    }
    setSearchQuery('');
    setFilteredProducts([]);
  };

  const updateQty = (productId, qty) => {
    if (qty < 1) return removeFromCart(productId);
    const item = cart.find(i => i.productId === productId);
    if (qty > item.stock) return alert(`Only ${item.stock} in stock!`);
    setCart(cart.map(i => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const removeFromCart = (productId) => setCart(cart.filter(i => i.productId !== productId));

  const totalAmount = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handleSubmit = async () => {
    if (cart.length === 0) return setError('Add at least one product to the cart.');
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('/api/sales', {
        items: cart.map(i => ({ productId: i.productId, quantity: i.quantity })),
        customerName,
        paymentMethod,
        notes,
      });
      setSuccess(res.data.data);
      setCart([]);
      setCustomerName('');
      setNotes('');
      fetchProducts();
      fetchRecentSales();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record sale.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>New Sale</h1>
        <p>Record a sale and auto-update inventory.</p>
      </div>

      <div className="page-content">
        {success && (
          <div className="alert alert-success" style={{ marginBottom: 20 }}>
            ✓ Sale recorded! Invoice: <strong className="mono">{success.invoiceNumber}</strong> — Total: ₹{success.totalAmount?.toLocaleString()} — Profit: ₹{success.profit?.toLocaleString()}
            <button onClick={() => setSuccess(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-green)' }}>×</button>
          </div>
        )}
        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 16, alignItems: 'start' }}>
          {/* Left: Product Search + Cart */}
          <div>
            {/* Search */}
            <div className="table-container" style={{ marginBottom: 16 }}>
              <div className="table-header">
                <h3>Add Products</h3>
              </div>
              <div style={{ padding: '16px 20px', position: 'relative' }}>
                <input
                  className="search-input"
                  style={{ width: '100%' }}
                  placeholder="Search product by name or SKU..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                {filteredProducts.length > 0 && (
                  <div style={{
                    position: 'absolute', top: 60, left: 20, right: 20,
                    background: 'var(--bg-card)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)', zIndex: 50, maxHeight: 240, overflowY: 'auto',
                    boxShadow: 'var(--shadow-lg)'
                  }}>
                    {filteredProducts.map(p => (
                      <div
                        key={p._id}
                        onClick={() => addToCart(p)}
                        style={{
                          padding: '10px 14px', cursor: 'pointer', display: 'flex',
                          justifyContent: 'space-between', borderBottom: '1px solid var(--border)',
                          transition: 'background 0.15s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 500 }}>{p.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.sku} · {p.quantity} {p.unit} left</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="mono text-green" style={{ fontWeight: 600 }}>₹{p.price}</div>
                          {p.isLowStock && <span className="badge badge-orange" style={{ fontSize: 10 }}>Low</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Cart */}
            <div className="table-container">
              <div className="table-header">
                <h3>Cart ({cart.length} item{cart.length !== 1 ? 's' : ''})</h3>
              </div>
              {cart.length === 0 ? (
                <div className="empty-state"><div className="icon">🛒</div><p>Search and add products above</p></div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Price</th>
                      <th>Qty</th>
                      <th>Subtotal</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map(item => (
                      <tr key={item.productId}>
                        <td style={{ fontWeight: 500 }}>{item.name}</td>
                        <td className="mono">₹{item.price.toLocaleString()}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button onClick={() => updateQty(item.productId, item.quantity - 1)}
                              style={{ width: 26, height: 26, background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-primary)', cursor: 'pointer', fontSize: 14 }}>−</button>
                            <span className="mono" style={{ minWidth: 24, textAlign: 'center' }}>{item.quantity}</span>
                            <button onClick={() => updateQty(item.productId, item.quantity + 1)}
                              style={{ width: 26, height: 26, background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-primary)', cursor: 'pointer', fontSize: 14 }}>+</button>
                          </div>
                        </td>
                        <td className="mono text-green" style={{ fontWeight: 600 }}>₹{(item.price * item.quantity).toLocaleString()}</td>
                        <td>
                          <button className="btn btn-danger" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => removeFromCart(item.productId)}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Right: Checkout Panel */}
          <div className="table-container">
            <div className="table-header"><h3>Checkout</h3></div>
            <div style={{ padding: '20px' }}>
              <div className="form-group">
                <label>Customer Name</label>
                <input value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Walk-in Customer" />
              </div>
              <div className="form-group">
                <label>Payment Method</label>
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                  <option value="cash">💵 Cash</option>
                  <option value="card">💳 Card</option>
                  <option value="upi">📱 UPI</option>
                  <option value="credit">📋 Credit</option>
                </select>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional note..." />
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 14, color: 'var(--text-secondary)' }}>
                  <span>Items</span><span>{cart.reduce((s, i) => s + i.quantity, 0)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 20 }}>
                  <span>Total</span>
                  <span className="mono text-green">₹{totalAmount.toLocaleString()}</span>
                </div>
                <button className="btn btn-success btn-full" onClick={handleSubmit} disabled={loading || cart.length === 0}>
                  {loading ? 'Processing...' : '✓ Complete Sale'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Sales */}
        <div className="table-container" style={{ marginTop: 24 }}>
          <div className="table-header"><h3>Recent Transactions</h3></div>
          {recentSales.length === 0 ? (
            <div className="empty-state"><div className="icon">📋</div><p>No sales yet</p></div>
          ) : (
            <table>
              <thead>
                <tr><th>Invoice</th><th>Customer</th><th>Items</th><th>Amount</th><th>Profit</th><th>Payment</th><th>Date</th></tr>
              </thead>
              <tbody>
                {recentSales.map(sale => (
                  <tr key={sale._id}>
                    <td><span className="mono badge badge-blue" style={{ fontSize: 11 }}>{sale.invoiceNumber}</span></td>
                    <td>{sale.customerName}</td>
                    <td>{sale.items?.length}</td>
                    <td className="mono" style={{ fontWeight: 600 }}>₹{sale.totalAmount?.toLocaleString()}</td>
                    <td className="mono text-green">₹{sale.profit?.toLocaleString()}</td>
                    <td><span className="badge badge-purple">{sale.paymentMethod}</span></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{new Date(sale.saleDate).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
