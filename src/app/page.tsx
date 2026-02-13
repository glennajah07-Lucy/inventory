'use client';

import { useEffect, useState } from 'react';
import {
  Package,
  ArrowDownCircle,
  ArrowUpCircle,
  Repeat,
  Trash2,
  Tags,
  MapPin,
  AlertTriangle,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { useSettings } from '@/context/SettingsContext';

interface LowStockItem {
  id: number;
  code: string;
  name: string;
  quantity: number;
  unit: string;
}

interface DashboardData {
  totalStok: number;
  barangMasuk: number;
  barangKeluar: number;
  lowStockCount: number;
  lowStockItems: LowStockItem[];
  totalCategories: number;
  totalLocations: number;
  byCondition: { condition: string; count: number }[];
  byCategory: { name: string; count: number; total_qty: number }[];
  byLocation: { name: string; count: number; total_qty: number }[];
  recentTransactions: {
    id: number;
    item_name: string;
    item_code: string;
    type: string;
    quantity: number;
    date: string;
    notes: string;
  }[];
  transactionChart: {
    label: string;
    masuk: number;
    keluar: number;
  }[];
}

const conditionLabels: Record<string, string> = {
  baik: 'Baik',
  rusak_ringan: 'Rusak Ringan',
  rusak_berat: 'Rusak Berat',
  dalam_perbaikan: 'Dalam Perbaikan',
};

const typeIcons: Record<string, React.ReactNode> = {
  masuk: <ArrowDownCircle size={18} />,
  keluar: <ArrowUpCircle size={18} />,
  pindah: <Repeat size={18} />,
  hapus: <Trash2 size={18} />,
};

const barColors = ['blue', 'green', 'purple', 'orange'];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { getSetting, formatDate, formatCurrency } = useSettings();
  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!data) {
    return <div className="empty-state"><p className="empty-state-text">Gagal memuat data dashboard</p></div>;
  }

  const maxCatQty = Math.max(...(data.byCategory.map((c) => c.total_qty)), 1);
  const maxLocQty = Math.max(...(data.byLocation.map((c) => c.total_qty)), 1);

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Ringkasan inventory barang perbankan</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-card-header">
            <div className="stat-card-icon blue"><Package size={22} /></div>
          </div>
          <div className="stat-card-value">{data.totalStok.toLocaleString()}</div>
          <div className="stat-card-label">Total Stok Barang</div>
        </div>
        <div className="stat-card green">
          <div className="stat-card-header">
            <div className="stat-card-icon green"><ArrowDownCircle size={22} /></div>
          </div>
          <div className="stat-card-value">{data.barangMasuk.toLocaleString()}</div>
          <div className="stat-card-label">Barang Masuk (Bulan Ini)</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-card-header">
            <div className="stat-card-icon purple"><ArrowUpCircle size={22} /></div>
          </div>
          <div className="stat-card-value">{data.barangKeluar.toLocaleString()}</div>
          <div className="stat-card-label">Barang Keluar (Bulan Ini)</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-card-header">
            <div className="stat-card-icon orange"><AlertTriangle size={22} /></div>
          </div>
          <div className="stat-card-value">{data.lowStockCount}</div>
          <div className="stat-card-label">Stok Rendah (&lt;5)</div>
          {data.lowStockItems.length > 0 && (
            <div style={{ marginTop: 12, borderTop: '1px solid var(--border-color)', paddingTop: 10 }}>
              {data.lowStockItems.map(item => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, padding: '4px 0', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>{item.code}</span>
                    <span>{item.name}</span>
                  </span>
                  <span style={{ fontWeight: 700, color: item.quantity <= 2 ? 'var(--accent-red)' : 'var(--accent-orange)' }}>
                    {item.quantity} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="content-grid">
        {/* By Category */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Barang per Kategori</span>
          </div>
          <div className="chart-bar-container">
            {data.byCategory.map((c, i) => (
              <div key={c.name} className="chart-bar-item">
                <span className="chart-bar-label">{c.name}</span>
                <div className="chart-bar-track">
                  <div
                    className={`chart-bar-fill ${barColors[i % barColors.length]}`}
                    style={{ width: `${(c.total_qty / maxCatQty) * 100}%` }}
                  />
                </div>
                <span className="chart-bar-value">{c.total_qty}</span>
              </div>
            ))}
          </div>
        </div>

        {/* By Location */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Barang per Lokasi</span>
          </div>
          <div className="chart-bar-container">
            {data.byLocation.map((l, i) => (
              <div key={l.name} className="chart-bar-item">
                <span className="chart-bar-label">{l.name}</span>
                <div className="chart-bar-track">
                  <div
                    className={`chart-bar-fill ${barColors[i % barColors.length]}`}
                    style={{ width: `${(l.total_qty / maxLocQty) * 100}%` }}
                  />
                </div>
                <span className="chart-bar-value">{l.total_qty}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Condition summary */}
      <div className="card" style={{ marginBottom: 32 }}>
        <div className="card-header">
          <span className="card-title">Status Kondisi Barang</span>
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {data.byCondition.map((c) => (
            <div key={c.condition} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={`badge badge-${c.condition}`}>{conditionLabels[c.condition] || c.condition}</span>
              <span style={{ fontWeight: 700, fontSize: 18 }}>{c.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction Chart */}
      <div className="card" style={{ marginBottom: 32 }}>
        <div className="card-header">
          <span className="card-title">Grafik Transaksi (7 Hari Terakhir)</span>
        </div>
        <div style={{ width: '100%', height: 300, marginTop: 12 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.transactionChart} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis
                dataKey="label"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: 'rgba(15, 23, 42, 0.95)',
                  border: '1px solid rgba(99, 102, 241, 0.3)',
                  borderRadius: 10,
                  fontSize: 13,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                }}
                itemStyle={{ color: '#e2e8f0' }}
                labelStyle={{ color: '#e2e8f0', fontWeight: 600, marginBottom: 4 }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                formatter={(value: string) => (
                  <span style={{ color: '#94a3b8', fontSize: 12 }}>{value === 'masuk' ? 'Barang Masuk' : 'Barang Keluar'}</span>
                )}
              />
              <Bar dataKey="masuk" name="masuk" fill="#10b981" radius={[4, 4, 0, 0]} barSize={24} />
              <Bar dataKey="keluar" name="keluar" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent transactions */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Transaksi Terbaru</span>
        </div>
        <div className="transaction-list">
          {data.recentTransactions.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-text">Belum ada transaksi</p>
            </div>
          ) : (
            data.recentTransactions.map((t) => (
              <div key={t.id} className="transaction-item">
                <div className={`transaction-icon ${t.type}`}>
                  {typeIcons[t.type]}
                </div>
                <div className="transaction-info">
                  <div className="transaction-info-name">{t.item_name}</div>
                  <div className="transaction-info-code">{t.item_code} • {t.notes}</div>
                </div>
                <div className="transaction-meta">
                  <div className={`transaction-meta-qty ${t.type}`}>
                    {t.type === 'masuk' ? '+' : '-'}{t.quantity}
                  </div>
                  <div className="transaction-meta-date">{formatDate(t.date)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
