import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: 6 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>
            {p.name}: ₹{p.value?.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recentSales, setRecentSales] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [statsRes, salesRes, reportRes] = await Promise.all([
        axios.get('/api/dashboard/stats'),
        axios.get('/api/dashboard/recent-sales'),
        axios.get('/api/sales/report?period=monthly'),
      ]);
      setStats(statsRes.data.data);
      setRecentSales(salesRes.data.data);

      // Format chart data
      const report = reportRes.data.data.report;
      const formatted = MONTHS.map((month, i) => {
        const found = report.find(r => r._id === i + 1);
        return {
          month,
          Revenue: found?.totalRevenue || 0,
          Profit: found?.totalProfit || 0,
        };
      });
      setChartData(formatted);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  const statCards = [
    { icon: '📦', label: 'Total Products', value: stats?.totalProducts || 0, color: 'blue', prefix: '' },
    { icon: '💰', label: "Today's Revenue", value: stats?.todayRevenue || 0, color: 'green', prefix: '₹' },
    { icon: '📈', label: 'Monthly Revenue', value: stats?.monthRevenue || 0, color: 'blue', prefix: '₹' },
    { icon: '🏦', label: 'Monthly Profit', value: stats?.monthProfit || 0, color: 'purple', prefix: '₹' },
    { icon: '🗄️', label: 'Inventory Value', value: stats?.totalInventoryValue || 0, color: 'orange', prefix: '₹' },
    { icon: '⚠️', label: 'Low Stock Items', value: stats?.lowStockProducts || 0, color: 'red', prefix: '' },
  ];

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Welcome back! Here's what's happening with your inventory.</p>
      </div>

      <div className="page-content">
        {stats?.lowStockProducts > 0 && (
          <div className="low-stock-banner">
            <span className="alert-icon">⚠️</span>
            <div>
              <h4>{stats.lowStockProducts} item{stats.lowStockProducts > 1 ? 's are' : ' is'} running low on stock</h4>
              <p>Restock soon to avoid stockouts.</p>
            </div>
          </div>
        )}

        {/* Stat Cards */}
        <div className="stats-grid">
          {statCards.map((card, i) => (
            <div className="stat-card" key={i}>
              <div className="stat-card-top">
                <div className={`stat-icon ${card.color}`}>{card.icon}</div>
                <span className="stat-change neutral">Live</span>
              </div>
              <div className="stat-value mono">
                {card.prefix}{typeof card.value === 'number' && card.prefix === '₹'
                  ? card.value.toLocaleString('en-IN')
                  : card.value}
              </div>
              <div className="stat-label">{card.label}</div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="charts-grid">
          <div className="chart-card">
            <h3>Revenue & Profit — {new Date().getFullYear()}</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6c8fff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6c8fff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3dd68c" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3dd68c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="Revenue" stroke="#6c8fff" strokeWidth={2} fill="url(#colorRev)" />
                <Area type="monotone" dataKey="Profit" stroke="#3dd68c" strokeWidth={2} fill="url(#colorProfit)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Recent Sales */}
          <div className="chart-card">
            <h3>Recent Sales</h3>
            {recentSales.length === 0 ? (
              <div className="empty-state"><div className="icon">🛒</div><p>No sales yet</p></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recentSales.map((sale) => (
                  <div key={sale._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{sale.customerName}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {new Date(sale.saleDate).toLocaleDateString('en-IN')} · {sale.items?.length} item{sale.items?.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="text-green mono" style={{ fontSize: 14, fontWeight: 600 }}>₹{sale.totalAmount?.toLocaleString()}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sale.paymentMethod}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
