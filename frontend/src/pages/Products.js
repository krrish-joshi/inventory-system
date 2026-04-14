import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const INITIAL_FORM = {
  name: '', sku: '', category: '', description: '',
  quantity: '', price: '', costPrice: '', lowStockThreshold: 10, unit: 'pcs',
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;
      const res = await axios.get('/api/products', { params });
      setProducts(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    axios.get('/api/products/categories').then(res => setCategories(res.data.data));
  }, []);

  const openAdd = () => {
    setEditProduct(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (product) => {
    setEditProduct(product);
    setForm({
      name: product.name, sku: product.sku, category: product.category,
      description: product.description || '', quantity: product.quantity,
      price: product.price, costPrice: product.costPrice,
      lowStockThreshold: product.lowStockThreshold, unit: product.unit,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleFormChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      if (editProduct) {
        await axios.put(`/api/products/${editProduct._id}`, form);
        setSuccessMsg('Product updated!');
      } else {
        await axios.post('/api/products', form);
        setSuccessMsg('Product added!');
      }
      setShowModal(false);
      fetchProducts();
      axios.get('/api/products/categories').then(res => setCategories(res.data.data));
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Something went wrong.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await axios.delete(`/api/products/${id}`);
      setSuccessMsg('Product deleted.');
      fetchProducts();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete.');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Products</h1>
        <p>Manage your product catalog and inventory stock.</p>
      </div>

      <div className="page-content">
        {successMsg && <div className="alert alert-success">✓ {successMsg}</div>}

        <div className="table-container">
          <div className="table-header">
            <h3>All Products ({products.length})</h3>
            <div className="table-actions">
              <input
                className="search-input"
                placeholder="Search by name or SKU..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <select
                className="search-input"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                style={{ width: 140 }}
              >
                <option value="">All Categories</option>
                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              <button className="btn btn-primary" onClick={openAdd}>+ Add Product</button>
            </div>
          </div>

          {loading ? (
            <div className="loading">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <div className="icon">📦</div>
              <p>No products found. Add your first product!</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Stock</th>
                  <th>Cost Price</th>
                  <th>Sell Price</th>
                  <th>Margin</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p._id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.name}</div>
                      {p.description && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{p.description.slice(0, 40)}</div>}
                    </td>
                    <td><span className="mono" style={{ fontSize: 12 }}>{p.sku}</span></td>
                    <td><span className="badge badge-blue">{p.category}</span></td>
                    <td>
                      <span className={`mono ${p.isLowStock ? 'text-orange' : 'text-green'}`} style={{ fontWeight: 600 }}>
                        {p.quantity} {p.unit}
                      </span>
                    </td>
                    <td className="mono">₹{Number(p.costPrice).toLocaleString()}</td>
                    <td className="mono">₹{Number(p.price).toLocaleString()}</td>
                    <td>
                      <span className={p.profitMargin > 20 ? 'text-green' : 'text-orange'}>
                        {p.profitMargin}%
                      </span>
                    </td>
                    <td>
                      {p.isLowStock
                        ? <span className="badge badge-orange">⚠ Low Stock</span>
                        : <span className="badge badge-green">In Stock</span>
                      }
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => openEdit(p)}>Edit</button>
                        <button className="btn btn-danger" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => handleDelete(p._id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>{editProduct ? 'Edit Product' : 'Add New Product'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && <div className="alert alert-error">⚠️ {formError}</div>}
                <div className="grid-2">
                  <div className="form-group">
                    <label>Product Name *</label>
                    <input name="name" value={form.name} onChange={handleFormChange} placeholder="e.g. Cotton T-Shirt" required />
                  </div>
                  <div className="form-group">
                    <label>SKU *</label>
                    <input name="sku" value={form.sku} onChange={handleFormChange} placeholder="e.g. TSHIRT-001" required />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label>Category *</label>
                    <input name="category" value={form.category} onChange={handleFormChange} placeholder="e.g. Clothing" required />
                  </div>
                  <div className="form-group">
                    <label>Unit</label>
                    <select name="unit" value={form.unit} onChange={handleFormChange}>
                      {['pcs', 'kg', 'g', 'litre', 'ml', 'box', 'pack', 'dozen', 'meter'].map(u => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <input name="description" value={form.description} onChange={handleFormChange} placeholder="Optional product description" />
                </div>
                <div className="grid-3">
                  <div className="form-group">
                    <label>Cost Price (₹) *</label>
                    <input type="number" name="costPrice" value={form.costPrice} onChange={handleFormChange} placeholder="0" min="0" required />
                  </div>
                  <div className="form-group">
                    <label>Sell Price (₹) *</label>
                    <input type="number" name="price" value={form.price} onChange={handleFormChange} placeholder="0" min="0" required />
                  </div>
                  <div className="form-group">
                    <label>Quantity *</label>
                    <input type="number" name="quantity" value={form.quantity} onChange={handleFormChange} placeholder="0" min="0" required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Low Stock Alert Threshold</label>
                  <input type="number" name="lowStockThreshold" value={form.lowStockThreshold} onChange={handleFormChange} min="0" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={formLoading}>
                  {formLoading ? 'Saving...' : editProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
