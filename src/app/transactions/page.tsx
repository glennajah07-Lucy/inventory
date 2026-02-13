'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, X, ArrowDownCircle, ArrowUpCircle, Repeat, Trash2 } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';

interface Item { id: number; code: string; name: string; }
interface Transaction {
    id: number;
    item_id: number;
    item_name: string;
    item_code: string;
    type: string;
    quantity: number;
    notes: string;
    date: string;
}

const typeLabels: Record<string, string> = {
    masuk: 'Masuk',
    keluar: 'Keluar',
    pindah: 'Pindah',
    hapus: 'Hapus',
};

const typeIcons: Record<string, React.ReactNode> = {
    masuk: <ArrowDownCircle size={16} />,
    keluar: <ArrowUpCircle size={16} />,
    pindah: <Repeat size={16} />,
    hapus: <Trash2 size={16} />,
};

export default function TransactionsPage() {
    const { formatDate } = useSettings();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [items, setItems] = useState<Item[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterType, setFilterType] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState({ item_id: 0, type: 'masuk', quantity: 1, notes: '', date: '' });
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);

    const showToast = (msg: string, type: string) => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3000);
    };

    const fetchTransactions = useCallback(() => {
        const params = new URLSearchParams();
        if (filterType) params.set('type', filterType);
        fetch(`/api/transactions?${params}`)
            .then(r => r.json())
            .then(d => { setTransactions(d); setLoading(false); })
            .catch(() => setLoading(false));
    }, [filterType]);

    useEffect(() => {
        fetch('/api/items').then(r => r.json()).then(setItems).catch(() => { });
    }, []);

    useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

    const openAdd = () => {
        setForm({ item_id: 0, type: 'masuk', quantity: 1, notes: '', date: new Date().toISOString().split('T')[0] });
        setModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.item_id) { showToast('Pilih barang terlebih dahulu', 'error'); return; }
        try {
            const res = await fetch('/api/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            if (!res.ok) throw new Error('Gagal menyimpan');
            showToast('Transaksi berhasil dicatat', 'success');
            setModalOpen(false);
            fetchTransactions();
        } catch {
            showToast('Gagal menyimpan transaksi', 'error');
        }
    };

    return (
        <>
            {toast && (
                <div className="toast-container">
                    <div className={`toast toast-${toast.type}`}>{toast.msg}</div>
                </div>
            )}

            <div className="page-header">
                <div className="page-header-actions">
                    <div>
                        <h2>Riwayat Transaksi</h2>
                        <p>Catat dan lihat riwayat transaksi barang</p>
                    </div>
                    <button className="btn btn-primary" onClick={openAdd}>
                        <Plus size={18} /> Tambah Transaksi
                    </button>
                </div>
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
                <div className="filter-bar">
                    <select className="form-select" value={filterType} onChange={e => setFilterType(e.target.value)}>
                        <option value="">Semua Tipe</option>
                        {Object.entries(typeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                </div>
            </div>

            <div className="card">
                {loading ? (
                    <div className="loading"><div className="spinner"></div></div>
                ) : (
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Tanggal</th>
                                    <th>Kode</th>
                                    <th>Nama Barang</th>
                                    <th>Tipe</th>
                                    <th>Qty</th>
                                    <th>Catatan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.length === 0 ? (
                                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Tidak ada data transaksi</td></tr>
                                ) : (
                                    transactions.map(t => (
                                        <tr key={t.id}>
                                            <td>{formatDate(t.date)}</td>
                                            <td style={{ fontWeight: 600, color: 'var(--accent-blue)' }}>{t.item_code}</td>
                                            <td style={{ color: 'var(--text-primary)' }}>{t.item_name}</td>
                                            <td>
                                                <span className={`badge badge-${t.type}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                                    {typeIcons[t.type]} {typeLabels[t.type]}
                                                </span>
                                            </td>
                                            <td style={{ fontWeight: 600 }}>
                                                <span className={`transaction-meta-qty ${t.type}`}>
                                                    {t.type === 'masuk' ? '+' : '-'}{t.quantity}
                                                </span>
                                            </td>
                                            <td>{t.notes || '-'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {modalOpen && (
                <div className="modal-overlay" onClick={() => setModalOpen(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <span className="modal-title">Tambah Transaksi Baru</span>
                            <button className="modal-close" onClick={() => setModalOpen(false)}><X size={16} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">Barang *</label>
                                    <select className="form-select" required value={form.item_id} onChange={e => setForm({ ...form, item_id: parseInt(e.target.value) })}>
                                        <option value={0}>Pilih Barang</option>
                                        {items.map(item => <option key={item.id} value={item.id}>[{item.code}] {item.name}</option>)}
                                    </select>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Tipe Transaksi *</label>
                                        <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                                            {Object.entries(typeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Kuantitas *</label>
                                        <input className="form-input" type="number" min={1} required value={form.quantity} onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 1 })} />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Tanggal</label>
                                    <input className="form-input" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Catatan</label>
                                    <textarea className="form-textarea" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan transaksi..."></textarea>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Batal</button>
                                <button type="submit" className="btn btn-primary">Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
