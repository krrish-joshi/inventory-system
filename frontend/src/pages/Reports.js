import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const COLORS = ['#6c8fff','#3dd68c','#ffa94d','#ff6b6b','#b197fc','#74c0fc'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: 6 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>
            {p.name}: ₹{Number(p.value).toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Reports() {
  const [period, setPeriod] = useState('monthly');
  const [year, setYear] = useState(new Date().getFullYear());
  const [reportData, setReportData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [summary, setSummary] = useState({ revenue: 0, profit: 0, sales: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, [period, year]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/sales/report?period=${period}&year=${year}`);
      const { report, topProducts } = res.data.data;

      let formatted = [];
      if (period === 'monthly') {
        formatted = MONTHS.map((month, i) => {
          const found = report.find(r => r._id === i + 1);
          return { label: month, Revenue: found?.totalRevenue || 0, Profit: found?.totalProfit || 0, Sales: found?.salesCount || 0 };
        });
      } else if (period === 'daily') {
        formatted = report.map(r => ({
          label: r._id?.slice(5), Revenue: r.totalRevenue, Profit: r.totalProfit, Sales: r.salesCount
        }));
      } else {
        formatted = report.map(r => ({
          label: `W${r._id}`, Revenue: r.totalRevenue, Profit: r.totalProfit, Sales: r.salesCount
        }));
      }

      setReportData(formatted);
      setTopProducts(topProducts);
      setSummary({
        revenue: report.reduce((s, r) => s + r.totalRevenue, 0),
        profit: report.reduce((s, r) => s + r.totalProfit, 0),
        sales: report.reduce((s, r) => s + r.salesCount, 0),
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const profitMargin = summary.revenue > 0 ? ((summary.profit / summary.revenue) * 100).toFixed(1) : 0;

  return (
    <>
      <div className="page-header">
        <h1>Sales Reports</h1>
        <p>Analyse your revenue, profit and top-performing products.</p>
      </div>

      <div className="page-content">
        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20, alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>View by:</span>
          {['monthly', 'weekly', 'daily'].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className="btn"
              style={{
                padding: '7px 14px', fontSize: 13,
                background: period === p ? 'var(--accent)' : 'var(--bg-card)',
                color: period === p ? '#fff' : 'var(--text-secondary)',
                border: `1px solid ${period === p ? 'var(--accent)' : 'var(--border)'}`,
              }}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
          {period === 'monthly' && (
            <select
              value={year}
              onChange={e => setYear(e.target.value)}
              className="search-input"
              style={{ width: 100 }}
            >
              {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          )}
        </div>

        {/* Summary Cards */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
          <div className="stat-card">
            <div className="stat-card-top"><div className="stat-icon blue">💰</div></div>
            <div className="stat-value mono">₹{summary.revenue.toLocaleString('en-IN')}</div>
            <div className="stat-label">Total Revenue</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-top"><div className="stat-icon green">📈</div></div>
            <div className="stat-value mono">₹{summary.profit.toLocaleString('en-IN')}</div>
            <div className="stat-label">Total Profit</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-top"><div className="stat-icon purple">🛒</div></div>
            <div className="stat-value mono">{summary.sales}</div>
            <div className="stat-label">Total Transactions</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-top"><div className="stat-icon orange">%</div></div>
            <div className="stat-value mono">{profitMargin}%</div>
            <div className="stat-label">Profit Margin</div>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading report data...</div>
        ) : (
          <>
            {/* Bar Chart */}
            <div className="chart-card" style={{ marginBottom: 16 }}>
              <h3>Revenue vs Profit ({period})</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={reportData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Revenue" fill="#6c8fff" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Profit" fill="#3dd68c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Top Products */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="table-container">
                <div className="table-header"><h3>Top Selling Products</h3></div>
                {topProducts.length === 0 ? (
                  <div className="empty-state"><div className="icon">📦</div><p>No data yet</p></div>
                ) : (
                  <table>
                    <thead>
                      <tr><th>Product</th><th>Units Sold</th><th>Revenue</th></tr>
                    </thead>
                    <tbody>
                      {topProducts.map((p, i) => (
                        <tr key={i}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length] }} />
                              {p._id}
                            </div>
                          </td>
                          <td className="mono">{p.totalQuantity}</td>
                          <td className="mono text-green">₹{p.totalRevenue?.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="chart-card">
                <h3>Revenue Distribution</h3>
                {topProducts.length === 0 ? (
                  <div className="empty-state"><div className="icon">📊</div><p>No data yet</p></div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={topProducts.map(p => ({ name: p._id, value: p.totalRevenue }))}
                        cx="50%" cy="50%"
                        innerRadius={55} outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {topProducts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
